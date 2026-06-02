import { NextResponse } from 'next/server'
import { cleanRawText } from '@/lib/cleaner'
import { getAppConfig } from '@/lib/config'
import { analyzeWithDeepseek } from '@/lib/deepseek'
import { getErrorDetails } from '@/lib/errors'
import { generateImage } from '@/lib/gemini'
import { parseTextInput, parseUploadedFile, parseUrlInput } from '@/lib/parser'
import { getAnalysisSystemPrompt } from '@/lib/prompts/analysisSystemPrompt'
import { buildAnalysisUserPrompt } from '@/lib/prompts/analysisUserPrompt'
import { getVisualStrategy, VISUAL_STRATEGY_VERSION } from '@/lib/prompts/visualStrategies'
import { IMAGE_PROMPT_VERSION } from '@/lib/prompts/imagePromptBuilder'
import type { AnalyzeAndGenerateResponse, GeminiImageResult, LanguagePolicy, OutputLanguage } from '@/types/api'

const GEMINI_NON_BLOCKING_TIMEOUT_MS = 12000

type GeminiRouteResult = GeminiImageResult & { gemini_prompt: string }

function buildLanguagePolicy(outputLanguage: OutputLanguage = 'auto'): LanguagePolicy {
  const language = outputLanguage === 'auto' ? 'same_as_source' : outputLanguage

  return {
    analysis_language: language,
    image_text_language: language,
    final_prompt_language: 'en',
  }
}

function createGeminiFallback(finalPrompt: string, message: string): GeminiRouteResult {
  return {
    image_url: null,
    image_generation_status: 'failed',
    image_generation_error: message,
    gemini_prompt: finalPrompt,
  }
}

async function generateImageWithoutBlockingMainResult(finalPrompt: string): Promise<GeminiRouteResult> {
  const geminiTask = generateImage(finalPrompt)
    .then((image) => image)
    .catch((error) => {
      const errorDetails = getErrorDetails(error)
      console.log('[route] gemini failed but analysis result will be returned', errorDetails)
      return createGeminiFallback(finalPrompt, errorDetails.message)
    })

  const timeoutTask = new Promise<GeminiRouteResult>((resolve) => {
    setTimeout(() => {
      resolve(
        createGeminiFallback(
          finalPrompt,
          'Gemini image generation is still processing or timed out. DeepSeek analysis was returned without waiting for the image.',
        ),
      )
    }, GEMINI_NON_BLOCKING_TIMEOUT_MS)
  })

  return Promise.race([geminiTask, timeoutTask])
}

export async function POST(request: Request) {
  console.log('[route] analyze-and-generate request received')

  try {
    const config = getAppConfig()
    console.log('[route] runtime mode', {
      useMockAi: config.useMockAi,
    })

    const contentType = request.headers.get('content-type') ?? ''
    let parsed
    let outputLanguage: OutputLanguage = 'auto'

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const inputMode = formData.get('input_mode')
      const file = formData.get('file')

      const formDataOutputLanguage = formData.get('output_language')
      if (formDataOutputLanguage === 'zh' || formDataOutputLanguage === 'en') {
        outputLanguage = formDataOutputLanguage
      }

      if (inputMode !== 'file') {
        console.log('[route] failed at input validation: unsupported multipart input mode', inputMode)
        return NextResponse.json(
          {
            success: false,
            error: 'multipart requests must use file input mode',
          },
          { status: 400 },
        )
      }

      if (!(file instanceof File)) {
        console.log('[route] failed at input validation: missing file')
        return NextResponse.json(
          {
            success: false,
            error: 'file is required',
          },
          { status: 400 },
        )
      }

      console.log('[route] stage: parser')
      parsed = await parseUploadedFile(file)
    } else {
      const payload = (await request.json().catch(() => null)) as {
        input_mode?: unknown
        text?: unknown
        url?: unknown
        output_language?: unknown
      } | null

      const inputMode = payload?.input_mode
      const text = typeof payload?.text === 'string' ? payload.text.trim() : ''
      const url = typeof payload?.url === 'string' ? payload.url.trim() : ''
      if (payload?.output_language === 'zh' || payload?.output_language === 'en') {
        outputLanguage = payload.output_language
      }

      if (inputMode !== 'text' && inputMode !== 'url') {
        console.log('[route] failed at input validation: unsupported input mode', inputMode)
        return NextResponse.json(
          {
            success: false,
            error: 'only text, url, or file input is supported',
          },
          { status: 400 },
        )
      }

      if (inputMode === 'text') {
        if (!text) {
          console.log('[route] failed at input validation: empty text')
          return NextResponse.json(
            {
              success: false,
              error: 'text is required',
            },
            { status: 400 },
          )
        }

        console.log('[route] stage: parser')
        parsed = await parseTextInput(text)
      } else {
        if (!url) {
          console.log('[route] failed at input validation: empty URL')
          return NextResponse.json(
            {
              success: false,
              error: 'url is required',
            },
            { status: 400 },
          )
        }

        console.log('[route] stage: parser')
        parsed = await parseUrlInput(url)
      }
    }

    const languagePolicy = buildLanguagePolicy(outputLanguage)
    console.log('[route] language policy', languagePolicy)

    console.log('[route] stage: cleaner')
    const cleaned = await cleanRawText(parsed.raw_text)
    console.log('[route] clean text length', cleaned.clean_text.length)

    console.log('[route] stage: deepseek')
    const analysis = await analyzeWithDeepseek(cleaned.clean_text, languagePolicy)
    console.log('[route] deepseek success', {
      visualType: analysis.visual_type,
      corePointsCount: analysis.core_points.length,
      visualStructureCount: analysis.visual_structure.length,
    })

    console.log('[route] stage: gemini optional')
    const image = await generateImageWithoutBlockingMainResult(analysis.final_prompt)
    console.log('[route] gemini optional completed', {
      hasImageUrl: Boolean(image.image_url),
      status: image.image_generation_status,
      geminiPromptLength: image.gemini_prompt.length,
    })

    const response: AnalyzeAndGenerateResponse = {
      success: true,
      data: {
        analysis,
        editedAnalysis: analysis,
        geminiPrompt: image.gemini_prompt,
        editedGeminiPrompt: image.gemini_prompt,
        image_url: image.image_url,
        image_generation_status: image.image_generation_status,
        image_generation_error: image.image_generation_error,
        title: analysis.title,
        summary: analysis.one_sentence_summary,
        core_points: analysis.core_points,
        visual_type: analysis.visual_type,
        language_policy: languagePolicy,
      },
      debug: {
        visual_type: analysis.visual_type,
        document_type: analysis.document_type,
        visual_structure: analysis.visual_structure,
        final_prompt: analysis.final_prompt,
        raw_analysis_json: analysis,
        image_generation_status: image.image_generation_status,
        image_generation_error: image.image_generation_error,
        system_prompt: getAnalysisSystemPrompt(),
        user_prompt: buildAnalysisUserPrompt(cleaned.clean_text, languagePolicy),
        visual_strategy: getVisualStrategy(analysis.visual_type),
        prompt_version: `${VISUAL_STRATEGY_VERSION}; ${IMAGE_PROMPT_VERSION}`,
        language_policy: languagePolicy,
      },
    }

    console.log('[route] pipeline success', {
      title: response.data.title,
      visualType: response.data.visual_type,
    })

    return NextResponse.json(response)
  } catch (error) {
    const errorDetails = getErrorDetails(error)

    console.log('[route] pipeline error', errorDetails)

    return NextResponse.json(
      {
        success: false,
        error: errorDetails.message,
        error_type: errorDetails.type,
      },
      { status: 500 },
    )
  }
}
