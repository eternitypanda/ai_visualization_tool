export function buildDeepseekPrompt(cleanText: string) {
  return `
Analyze the following cleaned article text for downstream visualization generation.

Your task is to transform the article into a structured, high-fidelity visual brief that can support both:
1. machine use in an image-generation pipeline, and
2. human review in a visualization product UI.

You must complete all tasks below carefully and return valid JSON only.

Task 1: Understand the source
- Identify the dominant language of the article.
- Identify the central theme in one precise phrase.
- Infer the most likely audience who would benefit from this explanation.
- Determine the article’s dominant purpose: educational, procedural, explanatory, or report-like.

Task 2: Classify the content
Choose exactly one article_type:
- "knowledge"
- "method"
- "explainer"
- "report"

Choose exactly one visual_type:
- "infographic"
- "flowchart"
- "mindmap"

Choose based on the article’s dominant structure, not on minor sections.

Task 3: Produce precise summary fields
- Create an informative title that reflects the article’s real subject.
- Write one_sentence_summary as one exact sentence summarizing the core message.
- Write audience_takeaway as one sentence describing what a viewer should understand after seeing the final visual.

Task 4: Extract content logic
- Extract 4 to 8 core_points.
- Each core point must be distinct and substantial.
- Avoid vague educational language.
- Focus on mechanisms, stages, claims, components, comparisons, or findings.

Task 5: Build layered interpretation
Create:
- layered_outline: a structured section -> subpoint -> evidence/example breakdown
- logic_chain: the article’s reasoning path
- visual_entities: the concepts, stages, branches, categories, comparisons, or components that should become visible visual nodes

Task 6: Build visual rendering structure
Convert the content into visual_structure for rendering.

Requirements for visual_structure:
- Organize content into meaningful sections.
- Each section must contain renderable visual blocks.
- Each item must be suitable for a panel, card, node, branch, step, or grouped visual unit.
- Labels must be concise but specific.
- content must explain the label clearly.
- children should contain supporting elements, examples, conditions, steps, or subpoints when useful.
- The structure must reflect how the content should be visually consumed.

Use section names that match the logic where appropriate, such as:
- "Overview"
- "Background"
- "Problem"
- "Core Concept"
- "Key Components"
- "Steps"
- "Decision Points"
- "Causes"
- "Effects"
- "Applications"
- "Risks"
- "Comparison"
- "Recommendations"
- "Conclusion"

Task 7: Provide design guidance
Generate style_keywords that support clean diagram-like visual generation.
Prefer keywords related to:
- editorial infographic
- clean hierarchy
- card-based layout
- subtle connectors
- structured flow
- balanced spacing
- modern flat design
- high readability
- labeled nodes
- minimal clutter

Task 8: Generate final_prompt
Write final_prompt in English only.

Requirements for final_prompt:
- It must explicitly mention the selected visual_type.
- It must describe a clean, modern, highly readable diagram-style visual.
- It must include layout logic such as sections, cards, nodes, branches, or directional flow.
- It must include clear information hierarchy.
- It must preserve the extracted title, core_points, and visual logic.
- It must request concise labels, strong grouping, generous spacing, and minimal clutter.
- It must avoid photorealistic scene language.
- It must not invent facts not present in the source.
- It must be directly usable for downstream image generation.

Return valid JSON only.

Required JSON schema:
{
  "language": "string",
  "theme": "string",
  "audience": "string",
  "article_type": "knowledge | method | explainer | report",
  "visual_type": "infographic | flowchart | mindmap",
  "title": "string",
  "one_sentence_summary": "string",
  "audience_takeaway": "string",
  "core_points": ["string", "string", "string"],
  "layered_outline": [
    {
      "section": "string",
      "subpoints": ["string"],
      "evidence_or_examples": ["string"]
    }
  ],
  "logic_chain": {
    "background": "string",
    "problem_or_question": "string",
    "method_or_viewpoint": "string",
    "supporting_points": ["string"],
    "conclusion": "string"
  },
  "visual_entities": ["string"],
  "visual_structure": [
    {
      "section": "string",
      "label": "string",
      "content": "string",
      "children": ["string"]
    }
  ],
  "style_keywords": ["string", "string", "string"],
  "final_prompt": "string"
}

Field requirements:
- language: dominant language of the source article
- theme: one precise phrase naming the central topic
- audience: likely reader group who benefits most from the visual
- title: specific, informative, reader-facing
- one_sentence_summary: exact and content-grounded
- audience_takeaway: clear learning outcome for the viewer
- core_points: 4 to 8 items, each meaningful on its own
- layered_outline: section -> subpoint -> evidence/example
- logic_chain: concise reconstruction of the article’s reasoning path
- visual_entities: items that should become visual nodes or branches
- visual_structure: ready-to-render grouped structure
- style_keywords: concise visual design cues only
- final_prompt: one polished English prompt for downstream image generation

Strict constraints:
- Do not output markdown fences.
- Do not output explanatory text before or after the JSON.
- Do not use placeholders like "N/A", "unknown", or "not enough info" unless absolutely unavoidable.
- If the article is partially unclear, infer conservatively and keep the output coherent.
- Avoid repetition across title, summary, core_points, and visual_structure.
- Avoid generic phrases such as "important information", "many aspects", "various topics", or "useful insights".
- Keep wording compact enough for downstream visualization use.
- Preserve nuance where relevant, but optimize for structured visual clarity.

Cleaned article text:
${cleanText}
`.trim()
}
