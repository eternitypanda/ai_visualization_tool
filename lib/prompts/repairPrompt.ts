export const REPAIR_PROMPT_VERSION = 'repair-v3.0.0'

export function buildRepairPrompt(brokenOutput: string) {
  return `
Fix the following model output into valid JSON.

The fixed JSON must match this exact schema:

{
  "document_type": "knowledge | method | explainer | report | research | business | note",
  "visual_type": "infographic | flowchart | mindmap",
  "title": "string",
  "one_sentence_summary": "string",
  "core_points": [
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

Rules:
1. Return JSON only.
2. Do not include markdown.
3. Do not include explanations.
4. Do not add extra fields.
5. Do not remove important meaning.
6. If a required field is missing, infer the most reasonable value from the broken output.
7. If final_prompt is missing, create a concise English image generation prompt based on the available content.

Broken model output:
"""
${brokenOutput.replace(/```/g, "'''").trim()}
"""
`.trim()
}
