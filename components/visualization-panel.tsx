/* eslint-disable @next/next/no-img-element */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Image as ImageIcon, Download, RefreshCw, Copy, Loader2, ExternalLink, AlertTriangle } from "lucide-react"
import type { AppState } from "@/app/page"
import { MockVisualization } from "@/components/mock-visualization"

interface VisualizationPanelProps {
  appState: AppState
  generatedImage: string | null
  finalPrompt: string
  imageGenerationStatus: "success" | "failed" | null
  imageGenerationError: string | null
  onRegenerate: () => void | Promise<void>
  onFinalPromptChange: (prompt: string) => void
}

export function VisualizationPanel({ appState, generatedImage, finalPrompt, imageGenerationStatus, imageGenerationError, onRegenerate, onFinalPromptChange }: VisualizationPanelProps) {
  const handleDownload = () => {
    if (!generatedImage) return
    const link = document.createElement("a")
    link.download = "visualization.png"
    link.href = generatedImage
    link.click()
  }

  const copyText = async (text: string, message: string) => {
    if (!text) return
    await navigator.clipboard.writeText(text)
    alert(message)
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="border-b border-border/60 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10"><ImageIcon className="h-3.5 w-3.5 text-primary" /></span>可视化结果</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col p-4">
        {appState === "idle" && <EmptyState />}
        {appState === "processing" && <ProcessingState />}
        {appState === "complete" && generatedImage && imageGenerationStatus === "success" && <CompleteState generatedImage={generatedImage} onDownload={handleDownload} onRegenerate={onRegenerate} onCopyImageUrl={() => copyText(generatedImage, "图片地址已复制到剪贴板")} />}
        {appState === "complete" && (!generatedImage || imageGenerationStatus === "failed") && <FallbackState finalPrompt={finalPrompt} error={imageGenerationError} onRegenerate={onRegenerate} onFinalPromptChange={onFinalPromptChange} onCopyPrompt={() => copyText(finalPrompt, "Prompt 已复制到剪贴板")} />}
        {appState === "error" && <EmptyState />}
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return <div className="flex flex-1 flex-col items-center justify-center py-8 text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><ImageIcon className="h-7 w-7 text-muted-foreground" /></div><h3 className="mb-2 text-sm font-medium">等待生成</h3><p className="max-w-[220px] text-xs leading-relaxed text-muted-foreground">分析完成后，可视化图表或可复制 Prompt 会在此处显示。</p></div>
}

function ProcessingState() {
  return <div className="flex flex-1 flex-col items-center justify-center py-8 text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div><h3 className="mb-2 text-sm font-medium">正在生成图表</h3><p className="max-w-[220px] text-xs leading-relaxed text-muted-foreground">AI 正在根据结构化方案创建可视化内容。</p></div>
}

function CompleteState({ generatedImage, onDownload, onRegenerate, onCopyImageUrl }: { generatedImage: string; onDownload: () => void; onRegenerate: () => void | Promise<void>; onCopyImageUrl: () => void | Promise<void> }) {
  const showImage = generatedImage.startsWith("http") || generatedImage.startsWith("data:image")
  return <div className="flex flex-1 flex-col gap-4"><div className="relative flex-1 overflow-hidden rounded-xl border border-border bg-secondary/30"><div className="flex h-full min-h-[300px] items-center justify-center p-4">{showImage ? <img src={generatedImage} alt="生成的可视化图片" className="max-h-[520px] w-full rounded-lg object-contain" /> : <MockVisualization />}</div></div><div className="flex flex-col gap-2"><Button onClick={onDownload} className="w-full gap-2"><Download className="h-4 w-4" />下载图片</Button><div className="flex gap-2"><Button variant="outline" onClick={onRegenerate} className="flex-1 gap-2"><RefreshCw className="h-4 w-4" />重新生成</Button><Button variant="outline" onClick={onCopyImageUrl} className="flex-1 gap-2"><Copy className="h-4 w-4" />复制图片地址</Button></div></div></div>
}

function FallbackState({ finalPrompt, error, onRegenerate, onFinalPromptChange, onCopyPrompt }: { finalPrompt: string; error: string | null; onRegenerate: () => void | Promise<void>; onFinalPromptChange: (prompt: string) => void; onCopyPrompt: () => void | Promise<void> }) {
  return <div className="flex flex-1 flex-col gap-4"><div className="rounded-2xl border border-amber-300/40 bg-amber-50/60 p-4 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><div className="mb-3 flex items-center gap-2"><AlertTriangle className="h-5 w-5" /><h3 className="text-sm font-semibold">图片生成暂时失败</h3></div><p className="text-sm leading-relaxed">图片生成暂时失败，但你的可视化方案已经生成。你可以编辑并复制 Prompt 到 Gemini 网页版继续生成。</p>{error && <p className="mt-3 rounded-lg bg-background/60 p-2 text-xs leading-relaxed text-muted-foreground">错误信息：{error}</p>}</div><div className="rounded-xl border border-border bg-secondary/20 p-3"><div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Editable Ready-to-use Prompt</div><Textarea value={finalPrompt} onChange={(event) => onFinalPromptChange(event.target.value)} className="min-h-64 resize-y bg-background text-xs leading-relaxed" placeholder="Edit the final image generation prompt here..." /></div><div className="flex flex-col gap-2"><Button onClick={onCopyPrompt} className="w-full gap-2"><Copy className="h-4 w-4" />Copy Prompt</Button><div className="flex gap-2"><Button variant="outline" onClick={() => window.open("https://gemini.google.com/", "_blank", "noopener,noreferrer")} className="flex-1 gap-2"><ExternalLink className="h-4 w-4" />Open Gemini</Button><Button variant="outline" onClick={onRegenerate} className="flex-1 gap-2"><RefreshCw className="h-4 w-4" />重试生成</Button></div></div></div>
}
