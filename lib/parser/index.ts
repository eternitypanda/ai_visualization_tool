import mammoth from 'mammoth'
import { PDFParse } from 'pdf-parse'
import { createWorker } from 'tesseract.js'
import type { ParsedTextResult } from '@/types/api'

const TEXT_FILE_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'application/markdown',
  'text/x-markdown',
])

const MAX_FILE_SIZE = 20 * 1024 * 1024
const MAX_URL_CONTENT_CHARS = 120_000
const URL_FETCH_TIMEOUT_MS = 15000
const OCR_MAX_PAGES = 8
const OCR_LANGUAGES = 'chi_sim+eng'

function hasEnoughExtractedText(text: string) {
  return text.replace(/\s/g, '').length >= 20
}

async function runOcrOnPdf(parser: PDFParse) {
  console.log('[parser] PDF text extraction was empty, starting OCR fallback')

  const screenshots = await parser.getScreenshot({
    first: OCR_MAX_PAGES,
    desiredWidth: 1600,
    imageBuffer: true,
    imageDataUrl: false,
  })

  if (screenshots.pages.length === 0) {
    return ''
  }

  const worker = await createWorker(OCR_LANGUAGES, undefined, {
    cachePath: '/tmp/tesseract-cache',
    logger: (message) => {
      if (message.status === 'recognizing text') {
        console.log('[parser] OCR progress', {
          progress: Math.round(message.progress * 100),
        })
      }
    },
  })

  try {
    const pageTexts: string[] = []

    for (const page of screenshots.pages) {
      console.log('[parser] OCR page start', { pageNumber: page.pageNumber })
      const result = await worker.recognize(Buffer.from(page.data))
      const pageText = result.data.text.trim()

      if (pageText) {
        pageTexts.push(pageText)
      }

      console.log('[parser] OCR page complete', {
        pageNumber: page.pageNumber,
        textLength: pageText.length,
      })
    }

    return pageTexts.join('\n\n')
  } finally {
    await worker.terminate()
  }
}

async function parsePdfBuffer(buffer: Buffer) {
  const parser = new PDFParse({ data: buffer })

  try {
    const parsedPdf = await parser.getText()

    if (hasEnoughExtractedText(parsedPdf.text)) {
      return parsedPdf.text
    }

    return await runOcrOnPdf(parser)
  } finally {
    await parser.destroy()
  }
}

function getFileExtension(fileName: string) {
  return fileName.split('.').pop()?.toLowerCase() ?? ''
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
}

function extractReadableTextFromHtml(html: string) {
  const articleMatch = html.match(/<article[\s\S]*?<\/article>/i)
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i)
  const bodyMatch = html.match(/<body[\s\S]*?<\/body>/i)
  const contentHtml = articleMatch?.[0] ?? mainMatch?.[0] ?? bodyMatch?.[0] ?? html

  const text = contentHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|section|article|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')

  return decodeHtmlEntities(text)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim()
}

async function fetchWithTimeout(url: string, timeoutMs: number) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await fetch(url, {
      headers: {
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
        'User-Agent': 'Mozilla/5.0 (compatible; AI-Visual-Parser/1.0)',
      },
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeoutId)
  }
}

function normalizeUrlInput(input: string) {
  const trimmedInput = input.trim()

  if (!trimmedInput) {
    throw new Error('请输入要解析的网址。')
  }

  const withProtocol = /^https?:\/\//i.test(trimmedInput) ? trimmedInput : `https://${trimmedInput}`
  const parsedUrl = new URL(withProtocol)

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('只支持 HTTP 或 HTTPS 链接。')
  }

  return parsedUrl.toString()
}

function normalizeParsedText(rawText: string, sourceType: ParsedTextResult['source_type']) {
  const normalizedText = rawText.trim()

  if (!normalizedText) {
    console.log('[parser] failed: parsed text is empty')
    throw new Error('文件内容为空，或当前文件没有可提取的文字内容。扫描版 PDF 已尝试 OCR，但未识别到有效文字。')
  }

  const result: ParsedTextResult = {
    source_type: sourceType,
    raw_text: normalizedText,
  }

  console.log('[parser] parse success', {
    sourceType: result.source_type,
    rawTextLength: result.raw_text.length,
  })

  return result
}

export async function parseUploadedFile(file: File): Promise<ParsedTextResult> {
  console.log('[parser] start parsing uploaded file', {
    name: file.name,
    type: file.type,
    size: file.size,
  })

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('文件过大，请上传 20MB 以内的文件。')
  }

  const extension = getFileExtension(file.name)
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  if (file.type === 'application/pdf' || extension === 'pdf') {
    const parsedPdfText = await parsePdfBuffer(buffer)
    return normalizeParsedText(parsedPdfText, 'file')
  }

  if (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    extension === 'docx'
  ) {
    const parsedDocx = await mammoth.extractRawText({ buffer })
    return normalizeParsedText(parsedDocx.value, 'file')
  }

  if (TEXT_FILE_TYPES.has(file.type) || extension === 'txt' || extension === 'md') {
    return normalizeParsedText(buffer.toString('utf-8'), 'file')
  }

  if (extension === 'doc' || file.type === 'application/msword') {
    throw new Error('暂不支持旧版 .doc 文件，请另存为 .docx、PDF、TXT 或 Markdown 后再上传。')
  }

  throw new Error('暂不支持该文件类型，请上传 PDF、DOCX、TXT 或 Markdown 文件。')
}

export async function parseUrlInput(urlInput: string): Promise<ParsedTextResult> {
  console.log('[parser] start parsing URL input')

  let normalizedUrl: string

  try {
    normalizedUrl = normalizeUrlInput(urlInput)
  } catch {
    throw new Error('网址格式不正确，请输入完整有效的网址。')
  }

  console.log('[parser] fetching URL', { url: normalizedUrl })

  let response: Response

  try {
    response = await fetchWithTimeout(normalizedUrl, URL_FETCH_TIMEOUT_MS)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown network error'
    const cause = error instanceof Error && 'cause' in error ? error.cause : undefined

    console.log('[parser] URL fetch failed', {
      url: normalizedUrl,
      message,
      cause,
    })

    throw new Error('网址抓取失败：当前服务无法访问或解析该网址，请检查网络/代理，或将网页正文复制到文本输入。')
  }

  if (!response.ok) {
    throw new Error(`网址请求失败，HTTP 状态码：${response.status}`)
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
    throw new Error('该链接返回的不是网页文本内容，请尝试文章页面或直接粘贴文本。')
  }

  const html = (await response.text()).slice(0, MAX_URL_CONTENT_CHARS)
  const extractedText = contentType.includes('text/html')
    ? extractReadableTextFromHtml(html)
    : html

  return normalizeParsedText(extractedText, 'url')
}

export async function parseTextInput(text: string): Promise<ParsedTextResult> {
  console.log('[parser] start parsing text input')

  const rawText = text.trim()

  if (!rawText) {
    console.log('[parser] failed: empty text input')
    throw new Error('parser received empty text input')
  }

  return normalizeParsedText(rawText, 'text')
}
