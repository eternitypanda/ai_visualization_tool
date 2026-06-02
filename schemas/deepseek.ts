import { z } from 'zod'

export const DocumentTypeSchema = z.enum([
  'knowledge',
  'method',
  'explainer',
  'report',
  'research',
  'business',
  'note',
])

export const VisualStructureItemSchema = z.object({
  label: z.string().min(1),
  content: z.string().min(1),
  importance: z.enum(['high', 'medium', 'low']).optional(),
})

export const DeepseekVisualAnalysisSchema = z.object({
  document_type: DocumentTypeSchema,
  visual_type: z.enum(['infographic', 'flowchart', 'mindmap']),
  title: z.string().min(1),
  one_sentence_summary: z.string().min(1),
  core_points: z.array(z.string().min(1)).min(3).max(5),
  visual_structure: z.array(VisualStructureItemSchema).min(3).max(6),
  final_prompt: z.string().min(1),
})

export type DeepseekVisualAnalysis = z.infer<typeof DeepseekVisualAnalysisSchema>
export type DocumentType = z.infer<typeof DocumentTypeSchema>
export type VisualStructureItem = z.infer<typeof VisualStructureItemSchema>
