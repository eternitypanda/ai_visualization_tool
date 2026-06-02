import type { CleanedTextResult } from '@/types/api'

export async function cleanRawText(rawText: string): Promise<CleanedTextResult> {
  console.log('[cleaner] start cleaning raw text')

  const cleanText = rawText.replace(/\s+/g, ' ').trim()

  if (!cleanText) {
    console.log('[cleaner] failed: cleaned text is empty')
    throw new Error('cleaner produced empty text')
  }

  const result: CleanedTextResult = {
    clean_text: cleanText,
  }

  console.log('[cleaner] clean success', {
    cleanTextLength: result.clean_text.length,
  })

  return result
}
