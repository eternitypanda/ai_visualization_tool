import { getAppConfig } from '@/lib/config'
import { AppError } from '@/lib/errors'
import type { GeminiImageResult } from '@/types/api'
import { buildGeminiPrompt } from '@/services/ai/buildGeminiPrompt'

function getMockImageResult(): GeminiImageResult {
  return {
    image_url: 'https://via.placeholder.com/800x1200?text=Mock+Visualization',
    image_generation_status: 'success',
    image_generation_error: null,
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

async function generateImageMock(geminiPrompt: string): Promise<GeminiImageResult> {
  console.log('[gemini] start mock image generation', {
    geminiPromptLength: geminiPrompt.length,
  })

  if (!geminiPrompt.trim()) {
    console.log('[gemini] failed: empty gemini prompt')
    throw new AppError('SCHEMA_ERROR', 'gemini received empty gemini prompt')
  }

  const result = getMockImageResult()

  console.log('[gemini] mock image generation success', {
    imageUrl: result.image_url,
  })

  return result
}

function parseGeminiImageResult(json: {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string
        inlineData?: {
          mimeType?: string
          data?: string
        }
      }>
    }
  }>
}): GeminiImageResult {
  const parts = json.candidates?.[0]?.content?.parts ?? []
  const inlineImagePart = parts.find((part) => part.inlineData?.data)
  const inlineData = inlineImagePart?.inlineData

  if (inlineData?.data) {
    const mimeType = inlineData.mimeType ?? 'image/png'

    return {
      image_url: `data:${mimeType};base64,${inlineData.data}`,
      image_generation_status: 'success',
      image_generation_error: null,
    }
  }

  const textPart = parts.find((part) => typeof part.text === 'string' && part.text.trim())

  if (textPart?.text) {
    const textResult = textPart.text.trim()

    if (textResult.startsWith('http://') || textResult.startsWith('https://')) {
      return {
        image_url: textResult,
        image_generation_status: 'success',
        image_generation_error: null,
      }
    }
  }

  throw new AppError(
    'THIRD_PARTY_RESPONSE_ERROR',
    'Gemini did not return a usable image_url or image data',
  )
}

async function generateImageReal(geminiPrompt: string): Promise<GeminiImageResult> {
  console.log('[gemini] start real image generation', {
    geminiPromptLength: geminiPrompt.length,
  })

  if (!geminiPrompt.trim()) {
    console.log('[gemini] failed: empty gemini prompt')
    throw new AppError('SCHEMA_ERROR', 'gemini received empty gemini prompt')
  }

  const config = getAppConfig()
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${config.gemini.model}:generateContent?key=${config.gemini.apiKey}`
  const timeout = createTimeoutSignal(config.gemini.timeoutMs)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: geminiPrompt,
              },
            ],
          },
        ],
      }),
      signal: timeout.signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.log('[gemini] API request failed', {
        status: response.status,
        errorText,
      })
      throw new AppError(
        'NETWORK_ERROR',
        `Gemini API request failed with status ${response.status}`,
      )
    }

    const json = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string
            inlineData?: {
              mimeType?: string
              data?: string
            }
          }>
        }
      }>
    }

    const result = parseGeminiImageResult(json)

    if (!result.image_url || typeof result.image_url !== 'string') {
      throw new AppError(
        'THIRD_PARTY_RESPONSE_ERROR',
        'Gemini returned an invalid image_url',
      )
    }

    console.log('[gemini] real image generation success', {
      hasImageUrl: true,
    })

    return result
  } catch (error) {
    if (error instanceof AppError) {
      console.log('[gemini] real image generation error', {
        type: error.type,
        message: error.message,
      })
      throw error
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      console.log('[gemini] real image generation timeout')
      throw new AppError('TIMEOUT_ERROR', 'Gemini request timed out')
    }

    console.log('[gemini] real image generation network error', error)
    throw new AppError('NETWORK_ERROR', 'Gemini network request failed')
  } finally {
    timeout.clear()
  }
}

export async function generateImage(finalPrompt: string): Promise<GeminiImageResult & { gemini_prompt: string }> {
  const config = getAppConfig()
  const geminiPrompt = buildGeminiPrompt(finalPrompt)

  console.log('[gemini] prompt prepared', {
    geminiPromptLength: geminiPrompt.length,
  })

  const result = config.useMockGemini
    ? await generateImageMock(geminiPrompt)
    : await generateImageReal(geminiPrompt)

  return {
    ...result,
    gemini_prompt: geminiPrompt,
  }
}
