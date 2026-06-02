import type { DeepseekVisualAnalysis, VisualStructureItem } from '@/schemas/deepseek'
import type { LanguagePolicy } from '@/types/api'

export const IMAGE_PROMPT_VERSION = 'image-prompt-v3.0.0'

type AnalysisResult = Pick<
  DeepseekVisualAnalysis,
  'document_type' | 'visual_type' | 'title' | 'one_sentence_summary' | 'core_points' | 'visual_structure' | 'final_prompt'
>

function formatStructureItem(item: VisualStructureItem, index: number) {
  return `${index + 1}. ${item.label}: ${item.content}${
    item.importance ? ` (importance: ${item.importance})` : ''
  }`
}

function getVisibleTextLanguageInstruction(policy: LanguagePolicy) {
  if (policy.image_text_language === 'zh') {
    return 'All visible text in the image should be in Simplified Chinese.'
  }

  if (policy.image_text_language === 'en') {
    return 'All visible text in the image should be in English.'
  }

  return 'All visible text in the image should use the dominant language of the source document.'
}

export function buildImagePrompt(analysis: AnalysisResult, languagePolicy: LanguagePolicy) {
  const structureText = analysis.visual_structure
    .map((item, index) => formatStructureItem(item, index))
    .join('\n')

  const corePointsText = analysis.core_points
    .map((point, index) => `${index + 1}. ${point}`)
    .join('\n')

  return `
Create a professional ${analysis.visual_type} based on the following document analysis.

TITLE:
${analysis.title}

SUMMARY:
${analysis.one_sentence_summary}

CORE POINTS:
${corePointsText}

VISUAL STRUCTURE:
${structureText}

LANGUAGE REQUIREMENTS:
- The image generation prompt is written in English.
- ${getVisibleTextLanguageInstruction(languagePolicy)}

DESIGN DIRECTION:
Create a clean, modern, professional information visualization.
The design should help users quickly understand the document's key ideas and structure.

LAYOUT REQUIREMENTS:
- Use a clear visual hierarchy.
- Make the title prominent.
- Organize content into readable sections.
- Use balanced spacing.
- Use clean typography.
- Keep text concise and legible.
- Avoid overcrowding.
- Make the reading order obvious.
- Use a neutral or light background.
- Use subtle visual emphasis for important sections.

STYLE REQUIREMENTS:
- Modern editorial design.
- Professional knowledge visualization.
- Minimal decoration.
- High readability.
- Suitable for business, learning, or knowledge sharing.

DO NOT CREATE:
- artistic poster
- fantasy illustration
- cartoon image
- 3D render
- decorative artwork
- cluttered layout
- text-heavy poster
- random icons unrelated to the content

The final image should look like a polished AI-generated knowledge visualization product output.
`.trim()
}

export function getImagePromptMetadata() {
  return {
    prompt_version: IMAGE_PROMPT_VERSION,
  }
}
