import type {
  DeepseekVisualAnalysis,
  DocumentType,
  VisualStructureItem,
} from '@/schemas/deepseek'

export type AnalyzeInputMode = 'text' | 'file' | 'url'
export type VisualType = 'infographic' | 'flowchart' | 'mindmap'
export type ArticleType = DocumentType
export type OutputLanguage = 'auto' | 'zh' | 'en'
export type LanguagePreference = 'same_as_source' | 'zh' | 'en'

export interface LanguagePolicy {
  analysis_language: LanguagePreference
  image_text_language: LanguagePreference
  final_prompt_language: 'en'
}

export type AnalyzeAndGenerateRequest =
  | {
      input_mode: 'text'
      text: string
      output_language?: OutputLanguage
    }
  | {
      input_mode: 'url'
      url: string
      output_language?: OutputLanguage
    }

export type { DeepseekVisualAnalysis, DocumentType, VisualStructureItem }

export interface ParsedTextResult {
  source_type: AnalyzeInputMode
  raw_text: string
}

export interface CleanedTextResult {
  clean_text: string
}

export interface GeminiImageResult {
  image_url: string | null
  image_generation_status: 'success' | 'failed'
  image_generation_error: string | null
}

export interface AnalyzeAndGenerateResponse {
  success: boolean
  data: {
    analysis: DeepseekVisualAnalysis
    editedAnalysis: DeepseekVisualAnalysis
    geminiPrompt: string
    editedGeminiPrompt: string
    image_url: string | null
    image_generation_status: 'success' | 'failed'
    image_generation_error: string | null
    title: string
    summary: string
    core_points: string[]
    visual_type: VisualType
    language_policy: LanguagePolicy
  }
  debug?: {
    visual_type: VisualType
    document_type: DocumentType
    visual_structure: VisualStructureItem[]
    final_prompt: string
    raw_analysis_json: DeepseekVisualAnalysis
    image_generation_status: 'success' | 'failed'
    image_generation_error: string | null
    system_prompt: string
    user_prompt: string
    visual_strategy: string
    prompt_version: string
    language_policy: LanguagePolicy
  }
}
