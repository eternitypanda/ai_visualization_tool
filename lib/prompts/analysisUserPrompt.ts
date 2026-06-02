import { getVisualStrategy, type VisualType } from './visualStrategies'
import type { LanguagePolicy } from '@/types/api'

function escapePromptText(text: string) {
  return text.replace(/```/g, "'''").trim()
}

function getLanguageInstruction(policy: LanguagePolicy) {
  const analysisLanguage = policy.analysis_language === 'same_as_source'
    ? 'the dominant language of the source document'
    : policy.analysis_language === 'zh'
      ? 'Simplified Chinese'
      : 'English'
  const imageTextLanguage = policy.image_text_language === 'same_as_source'
    ? 'the dominant language of the source document'
    : policy.image_text_language === 'zh'
      ? 'Simplified Chinese'
      : 'English'

  return `Language requirements:
- First detect the dominant language of the source document.
- Write title, one_sentence_summary, core_points, and visual_structure in ${analysisLanguage}.
- final_prompt must always be written in English.
- In final_prompt, explicitly specify that all visible text in the generated image should be in ${imageTextLanguage}.
- Do not mix languages unless the source document itself is meaningfully mixed.`
}

export function buildAnalysisUserPrompt(cleanText: string, languagePolicy: LanguagePolicy) {
  const safeText = escapePromptText(cleanText)

  return `
Analyze the following document content and convert it into a structured visualization plan.

DOCUMENT CONTENT:
"""
${safeText}
"""

Your task is to produce a structured analysis that can be displayed in a product UI and used to generate a visual infographic, flowchart, or mindmap.

Step 1: Identify document type

Choose exactly one document_type:

- "knowledge": educational or knowledge-based content
- "method": step-by-step method, framework, tutorial, or process
- "explainer": content explaining a concept, trend, or idea
- "report": analytical report, business report, market report, or summary
- "research": research paper, academic content, experiment, study, or technical paper
- "business": product memo, strategy memo, business analysis, or decision document
- "note": informal notes, meeting notes, learning notes, or rough collected thoughts

Step 2: Choose visualization type

Choose exactly one visual_type:

- "infographic"
  Use for summaries, reports, explanations, insights, business content, article-like content, or content with several parallel key points.

- "flowchart"
  Use for processes, workflows, step-by-step instructions, methods, systems, causal chains, or decision paths.

- "mindmap"
  Use for knowledge systems, concepts with branches, learning notes, research concepts, or multi-topic content.

Step 3: Extract the core meaning

Create:
- a clear title
- a one-sentence summary
- 3 to 5 core points
- 3 to 6 visual structure modules

Rules for title:
- Must be specific.
- Must reflect the document's central topic.
- Avoid generic titles such as "Document Summary" or "Overview".

Rules for summary:
- One sentence only.
- No more than 35 words.
- Must capture the main insight or purpose of the document.

Rules for core_points:
- 3 to 5 items.
- Each item should be concise.
- Each item should contain one key idea.
- Avoid repetition.
- Avoid vague statements.
- Do not include unsupported claims.

Rules for visual_structure:
- 3 to 6 modules.
- Each module must be visually usable.
- Each module must have a short label and a concise content description.
- Each module should represent a distinct section of the visual.
- The order should follow the logical flow of the document.
- Use "importance" to indicate visual priority.

Step 4: Generate final_prompt

The final_prompt will be used by an image generation model.

The final_prompt must:
- be written in English
- clearly state the selected visual_type
- include the title
- include the visual structure modules
- describe the layout
- describe hierarchy
- describe spacing
- describe typography
- emphasize readability
- emphasize information design
- avoid artistic poster style
- avoid fantasy illustration
- avoid cartoon style
- avoid 3D render
- avoid cluttered layout
- avoid excessive decorative elements

The image should look like a professional knowledge visualization, not a decorative image.

${getLanguageInstruction(languagePolicy)}

Visual strategy reference:
- infographic: ${getVisualStrategy('infographic')}
- flowchart: ${getVisualStrategy('flowchart')}
- mindmap: ${getVisualStrategy('mindmap')}

Return JSON only.

Use this exact schema:

{
  "document_type": "knowledge | method | explainer | report | research | business | note",
  "visual_type": "infographic | flowchart | mindmap",
  "title": "string",
  "one_sentence_summary": "string",
  "core_points": [
    "string",
    "string",
    "string"
  ],
  "visual_structure": [
    {
      "label": "string",
      "content": "string",
      "importance": "high | medium | low"
    }
  ],
  "final_prompt": "string"
}
`.trim()
}

export function getDocumentTypeInstruction() {
  return 'Return document_type using only: knowledge, method, explainer, report, research, business, note.'
}

export function getVisualTypeInstruction(visualType: VisualType) {
  return getVisualStrategy(visualType)
}
