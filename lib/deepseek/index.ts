import { getAppConfig } from '@/lib/config'
import { AppError } from '@/lib/errors'
import { buildAnalysisUserPrompt } from '@/lib/prompts/analysisUserPrompt'
import { getAnalysisSystemPrompt } from '@/lib/prompts/analysisSystemPrompt'
import { buildImagePrompt } from '@/lib/prompts/imagePromptBuilder'
import { DeepseekVisualAnalysisSchema, type DeepseekVisualAnalysis } from '@/schemas/deepseek'
import type { LanguagePolicy } from '@/types/api'

const DEEPSEEK_MAX_INPUT_CHARS = 1200
const DEEPSEEK_MAX_RETRIES = 2
const DEEPSEEK_RETRY_DELAY_MS = 1200

function getMockAnalysisResult(): DeepseekVisualAnalysis {
  return {
    document_type: 'method',
    visual_type: 'flowchart',
    title: '文章解析到生图链路的结构化升级方案',
    one_sentence_summary: '该方案将文档内容转化为稳定的结构化分析，并用模板化提示词提升可视化生成质量。',
    core_points: [
      '分析输出需要稳定为可解析 JSON，减少模型自由发挥带来的不确定性。',
      'Prompt 系统应拆分为系统角色、用户任务、视觉策略和图像提示词构建器。',
      'Gemini 生图失败不应阻断主流程，用户仍可复制 final_prompt 继续生成。',
      '前端结果页应呈现为 AI 工作成果，并允许用户编辑中间结果。',
    ],
    visual_structure: [
      {
        label: 'Input Processing',
        content: 'User content is parsed and cleaned before AI analysis.',
        importance: 'medium',
      },
      {
        label: 'Structured Analysis',
        content: 'DeepSeek converts clean text into title, summary, core points, and visual modules.',
        importance: 'high',
      },
      {
        label: 'Prompt Building',
        content: 'A deterministic image prompt builder creates the final visualization prompt.',
        importance: 'high',
      },
      {
        label: 'Fallback Experience',
        content: 'If image generation fails, the product still returns the complete visualization plan.',
        importance: 'medium',
      },
    ],
    final_prompt:
      'Create a professional flowchart based on a document-to-visualization workflow, with clear hierarchy, readable typography, structured modules, and minimal decoration.',
  }
}

function normalizeAnalysisFinalPrompt(analysis: DeepseekVisualAnalysis, languagePolicy: LanguagePolicy): DeepseekVisualAnalysis {
  const finalPrompt = buildImagePrompt(analysis, languagePolicy)

  return {
    ...analysis,
    final_prompt: finalPrompt,
  }
}

function parseDeepseekContent(content: string, languagePolicy: LanguagePolicy): DeepseekVisualAnalysis {
  console.log('[deepseek] raw response length', content.length)

  let parsed: unknown
  const trimmedContent = content.trim()
  const withoutFences = trimmedContent
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  const normalizedJsonText = (() => {
    const startIndex = withoutFences.indexOf('{')
    const endIndex = withoutFences.lastIndexOf('}')

    if (startIndex >= 0 && endIndex > startIndex) {
      return withoutFences.slice(startIndex, endIndex + 1)
    }

    return withoutFences
  })()

  try {
    parsed = JSON.parse(normalizedJsonText)
    console.log('[deepseek] json parse success')
  } catch (error) {
    console.log('[deepseek] json parse fail', error)
    throw new AppError('invalid_json', 'DeepSeek returned invalid JSON')
  }

  try {
    const result = DeepseekVisualAnalysisSchema.parse(parsed)

    console.log('[deepseek] schema validate success', {
      visualType: result.visual_type,
      corePointsCount: result.core_points.length,
      visualStructureCount: result.visual_structure.length,
    })

    const finalResult = normalizeAnalysisFinalPrompt(result, languagePolicy)

    console.log('[deepseek] final prompt normalized', {
      finalPromptLength: finalResult.final_prompt.length,
    })

    return finalResult
  } catch (error) {
    console.log('[deepseek] schema validate fail', error)
    throw new AppError('invalid_schema', 'DeepSeek returned JSON that does not match the required schema')
  }
}

function createTimeoutSignal(timeoutMs: number) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeoutId),
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function normalizeDeepseekInput(text: string) {
  if (text.length <= DEEPSEEK_MAX_INPUT_CHARS) {
    return {
      value: text,
      truncated: false,
    }
  }

  const headLength = Math.floor(DEEPSEEK_MAX_INPUT_CHARS * 0.8)
  const tailLength = DEEPSEEK_MAX_INPUT_CHARS - headLength
  const head = text.slice(0, headLength).trimEnd()
  const tail = text.slice(-tailLength).trimStart()
  const value = `${head}\n\n[...content truncated for model timeout safety...]\n\n${tail}`

  return {
    value,
    truncated: true,
  }
}

async function requestDeepseek(
  endpoint: string,
  apiKey: string,
  model: string,
  timeoutMs: number,
  cleanText: string,
  languagePolicy: LanguagePolicy,
) {
  const timeout = createTimeoutSignal(timeoutMs)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content: getAnalysisSystemPrompt(),
          },
          {
            role: 'user',
            content: buildAnalysisUserPrompt(cleanText, languagePolicy),
          },
        ],
      }),
      signal: timeout.signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.log('[deepseek] API request failed', {
        status: response.status,
        errorText,
      })
      throw new AppError(
        'NETWORK_ERROR',
        `DeepSeek API request failed with status ${response.status}`,
      )
    }

    const json = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string
        }
      }>
    }

    const content = json.choices?.[0]?.message?.content

    if (!content) {
      console.log('[deepseek] failed: empty content from API')
      throw new AppError(
        'THIRD_PARTY_RESPONSE_ERROR',
        'DeepSeek returned empty content',
      )
    }

    return parseDeepseekContent(content, languagePolicy)
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AppError('TIMEOUT_ERROR', 'DeepSeek request timed out')
    }

    const networkMessage = error instanceof Error ? error.message : 'Unknown network error'
    const networkCause = error instanceof Error && 'cause' in error ? error.cause : undefined

    console.log('[deepseek] network request failed', {
      message: networkMessage,
      cause: networkCause,
    })

    throw new AppError('NETWORK_ERROR', `DeepSeek network request failed: ${networkMessage}`)
  } finally {
    timeout.clear()
  }
}

async function analyzeWithDeepseekMock(cleanText: string, languagePolicy: LanguagePolicy): Promise<DeepseekVisualAnalysis> {
  console.log('[deepseek] start mock analysis', {
    cleanTextLength: cleanText.length,
  })

  if (!cleanText.trim()) {
    console.log('[deepseek] failed: empty clean text')
    throw new AppError('SCHEMA_ERROR', 'deepseek received empty clean text')
  }

  const result = getMockAnalysisResult()

  console.log('[deepseek] mock analysis success', {
    visualType: result.visual_type,
    corePointsCount: result.core_points.length,
    visualStructureCount: result.visual_structure.length,
  })

  return normalizeAnalysisFinalPrompt(result, languagePolicy)
}

async function analyzeWithDeepseekReal(cleanText: string, languagePolicy: LanguagePolicy): Promise<DeepseekVisualAnalysis> {
  console.log('[deepseek] start real analysis', {
    cleanTextLength: cleanText.length,
  })

  if (!cleanText.trim()) {
    console.log('[deepseek] failed: empty clean text')
    throw new AppError('SCHEMA_ERROR', 'deepseek received empty clean text')
  }

  const config = getAppConfig()
  const endpoint = `${config.deepseek.baseUrl.replace(/\/$/, '')}/chat/completions`
  const normalizedInput = normalizeDeepseekInput(cleanText)

  console.log('[deepseek] normalized input', {
    originalLength: cleanText.length,
    normalizedLength: normalizedInput.value.length,
    truncated: normalizedInput.truncated,
  })

  let lastRetryableError: AppError | null = null

  for (let attempt = 1; attempt <= DEEPSEEK_MAX_RETRIES + 1; attempt += 1) {
    try {
      console.log('[deepseek] real analysis attempt', {
        attempt,
        totalAttempts: DEEPSEEK_MAX_RETRIES + 1,
      })

      const result = await requestDeepseek(
        endpoint,
        config.deepseek.apiKey,
        config.deepseek.model,
        config.deepseek.timeoutMs,
        normalizedInput.value,
        languagePolicy,
      )

      console.log('[deepseek] real analysis success', {
        visualType: result.visual_type,
        corePointsCount: result.core_points.length,
        visualStructureCount: result.visual_structure.length,
        attempt,
      })

      return result
    } catch (error) {
      const appError =
        error instanceof AppError
          ? error
          : new AppError('NETWORK_ERROR', 'DeepSeek network request failed')

      console.log('[deepseek] real analysis error', {
        type: appError.type,
        message: appError.message,
        attempt,
      })

      const isRetryable =
        appError.type === 'TIMEOUT_ERROR' || appError.type === 'NETWORK_ERROR'

      if (!isRetryable || attempt > DEEPSEEK_MAX_RETRIES) {
        if (appError.type === 'TIMEOUT_ERROR' || lastRetryableError?.type === 'TIMEOUT_ERROR') {
          throw new AppError(
            'TIMEOUT_ERROR',
            'DeepSeek request timed out after retries. Try shorter text or retry later.',
          )
        }
        throw appError
      }

      lastRetryableError = appError
      await sleep(DEEPSEEK_RETRY_DELAY_MS * attempt)
    }
  }

  throw new AppError('TIMEOUT_ERROR', 'DeepSeek request timed out after retries')
}

export async function analyzeWithDeepseek(cleanText: string, languagePolicy: LanguagePolicy): Promise<DeepseekVisualAnalysis> {
  const config = getAppConfig()

  if (config.useMockDeepseek) {
    return analyzeWithDeepseekMock(cleanText, languagePolicy)
  }

  return analyzeWithDeepseekReal(cleanText, languagePolicy)
}
