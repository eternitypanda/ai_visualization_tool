import { AppError } from '@/lib/errors'

export interface AppConfig {
  useMockAi: boolean
  useMockDeepseek: boolean
  useMockGemini: boolean
  deepseek: {
    apiKey: string
    baseUrl: string
    model: string
    timeoutMs: number
  }
  gemini: {
    apiKey: string
    model: string
    timeoutMs: number
  }
}

function readEnv(name: string) {
  return process.env[name]?.trim() ?? ''
}

function readBooleanEnv(name: string, fallback: boolean) {
  const value = readEnv(name)

  if (!value) {
    return fallback
  }

  return value !== 'false'
}

function readTimeout(name: string, fallback: number) {
  const rawValue = readEnv(name)

  if (!rawValue) {
    return fallback
  }

  const parsedValue = Number(rawValue)

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new AppError('CONFIG_ERROR', `${name} must be a positive number`)
  }

  return parsedValue
}

export function getAppConfig(): AppConfig {
  const useMockAi = readBooleanEnv('USE_MOCK_AI', true)
  const useMockDeepseek = readBooleanEnv('USE_MOCK_DEEPSEEK', useMockAi)
  const useMockGemini = readBooleanEnv('USE_MOCK_GEMINI', useMockAi)

  const config: AppConfig = {
    useMockAi,
    useMockDeepseek,
    useMockGemini,
    deepseek: {
      apiKey: readEnv('DEEPSEEK_API_KEY'),
      baseUrl: readEnv('DEEPSEEK_BASE_URL') || 'https://api.deepseek.com',
      model: readEnv('DEEPSEEK_MODEL') || 'deepseek-chat',
      timeoutMs: readTimeout('DEEPSEEK_TIMEOUT_MS', 30000),
    },
    gemini: {
      apiKey: readEnv('GEMINI_API_KEY'),
      model: readEnv('GEMINI_MODEL') || 'gemini-2.0-flash-preview-image-generation',
      timeoutMs: readTimeout('GEMINI_TIMEOUT_MS', 45000),
    },
  }

  const missingVariables: string[] = []

  if (!config.useMockDeepseek) {
    if (!config.deepseek.apiKey) {
      missingVariables.push('DEEPSEEK_API_KEY')
    }

    if (!config.deepseek.baseUrl) {
      missingVariables.push('DEEPSEEK_BASE_URL')
    }

    if (!config.deepseek.model) {
      missingVariables.push('DEEPSEEK_MODEL')
    }
  }

  if (!config.useMockGemini) {
    if (!config.gemini.apiKey) {
      missingVariables.push('GEMINI_API_KEY')
    }

    if (!config.gemini.model) {
      missingVariables.push('GEMINI_MODEL')
    }
  }

  if (missingVariables.length > 0) {
    throw new AppError(
      'CONFIG_ERROR',
      `AI configuration error: missing required environment variables: ${missingVariables.join(', ')}`,
    )
  }

  return config
}
