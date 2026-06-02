export const EVALUATION_PROMPT_VERSION = 'evaluation-v3.0.0'

export function buildEvaluationPrompt(analysisJson: string) {
  return `
Evaluate the following visualization analysis result.

INPUT:
${analysisJson}

Score the result from 1 to 5 on each dimension:

1. clarity
Does the result clearly explain the document?

2. structure
Is the information well organized into useful sections?

3. visual_suitability
Can this structure be turned into a clear infographic, flowchart, or mindmap?

4. information_completeness
Does it preserve the important meaning of the original content?

5. prompt_quality
Is the final_prompt specific enough for image generation?

Return JSON only.

Use this exact schema:

{
  "clarity_score": number,
  "structure_score": number,
  "visual_suitability_score": number,
  "information_completeness_score": number,
  "prompt_quality_score": number,
  "overall_score": number,
  "main_problem": "string",
  "improvement_suggestion": "string"
}
`.trim()
}
