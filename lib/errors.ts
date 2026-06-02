export type AppErrorType =
  | 'CONFIG_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'SCHEMA_ERROR'
  | 'THIRD_PARTY_RESPONSE_ERROR'
  | 'invalid_json'
  | 'invalid_schema'

export class AppError extends Error {
  type: AppErrorType

  constructor(type: AppErrorType, message: string) {
    super(message)
    this.name = 'AppError'
    this.type = type
  }
}

export function getErrorDetails(error: unknown) {
  if (error instanceof AppError) {
    return {
      type: error.type,
      message: error.message,
    }
  }

  if (error instanceof Error) {
    return {
      type: 'UNKNOWN_ERROR',
      message: error.message,
    }
  }

  return {
    type: 'UNKNOWN_ERROR',
    message: 'internal server error',
  }
}
