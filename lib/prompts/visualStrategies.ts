export type VisualType = 'infographic' | 'flowchart' | 'mindmap'

export const VISUAL_STRATEGY_VERSION = 'visual-strategy-v3.0.0'

export function getVisualStrategy(visualType: VisualType) {
  const strategies: Record<VisualType, string> = {
    infographic: `
Use an infographic strategy.

Best for:
- summaries
- reports
- explainers
- business insights
- educational content
- article-like content

Visual requirements:
- Use a clear top-down layout.
- Start with a strong title area.
- Use 3 to 6 structured content cards.
- Each card should contain one key idea.
- Use short headings and concise descriptions.
- Emphasize hierarchy, spacing, and readability.
- Use simple icons or visual markers only if helpful.
- Avoid long paragraphs.
- Avoid decorative illustration.
- The result should look like a professional knowledge infographic.
`.trim(),

    flowchart: `
Use a flowchart strategy.

Best for:
- processes
- workflows
- step-by-step methods
- decision paths
- cause-effect chains
- systems with sequence

Visual requirements:
- Use directional flow.
- Show clear relationships between steps.
- Use arrows or connectors.
- Keep every step concise.
- Use a vertical or left-to-right layout.
- Make the sequence easy to scan.
- Avoid decorative elements.
- Avoid complex branching unless necessary.
- The result should look like a professional process diagram.
`.trim(),

    mindmap: `
Use a mindmap strategy.

Best for:
- concepts
- learning notes
- research themes
- knowledge systems
- multi-branch topics
- idea organization

Visual requirements:
- Place the main topic at the center or top.
- Create clear branches for major concepts.
- Use short labels.
- Keep hierarchy visually balanced.
- Avoid excessive text.
- Show relationships between ideas.
- Use clean educational styling.
- The result should look like a structured knowledge map.
`.trim(),
  }

  return strategies[visualType]
}

export function getVisualStrategyMetadata(visualType: VisualType) {
  return {
    visual_type: visualType,
    strategy: getVisualStrategy(visualType),
    prompt_version: VISUAL_STRATEGY_VERSION,
  }
}
