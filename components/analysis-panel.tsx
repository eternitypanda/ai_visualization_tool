import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { AlertCircle, ArrowLeft, Brain, CheckCircle2, ChevronDown, Circle, Copy, FileText, LayoutTemplate, Lightbulb, Loader2, Pencil, RotateCcw, Save, Sparkles } from "lucide-react"
import type { AppState, ProcessingStep, AnalysisState } from "@/app/page"
import type { DeepseekVisualAnalysis } from "@/types/api"

interface AnalysisPanelProps {
  appState: AppState
  processingSteps: ProcessingStep[]
  analysisState: AnalysisState | null
  errorMessage: string | null
  developerMode: boolean
  onDeveloperModeChange: (enabled: boolean) => void
  onRetry: () => void
  onReset: () => void
  onEditAnalysis: (analysis: DeepseekVisualAnalysis) => void
}

export function AnalysisPanel(props: AnalysisPanelProps) {
  const { appState, processingSteps, analysisState, errorMessage, developerMode, onDeveloperModeChange, onRetry, onReset, onEditAnalysis } = props

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="border-b border-border/60 pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base"><IconBox><Brain className="h-3.5 w-3.5 text-primary" /></IconBox>AI 工作成果</CardTitle>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><span>Developer</span><Switch checked={developerMode} onCheckedChange={onDeveloperModeChange} /></div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        {appState === "idle" && <EmptyState />}
        {appState === "processing" && <ProcessingState steps={processingSteps} />}
        {appState === "complete" && analysisState && <CompleteState key={analysisState.editedAnalysis.final_prompt} analysisState={analysisState} onEditAnalysis={onEditAnalysis} />}
        {appState === "complete" && analysisState && developerMode && <DeveloperPanel analysisState={analysisState} />}
        {appState === "error" && <ErrorState message={errorMessage || "发生未知错误"} onRetry={onRetry} onReset={onReset} />}
      </CardContent>
    </Card>
  )
}

function IconBox({ children }: { children: React.ReactNode }) {
  return <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10">{children}</span>
}

function EmptyState() {
  return <div className="flex flex-1 flex-col items-center justify-center py-8 text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><Lightbulb className="h-7 w-7 text-muted-foreground" /></div><h3 className="mb-2 text-sm font-medium">等待输入</h3><p className="max-w-[240px] text-xs leading-relaxed text-muted-foreground">输入文章、报告、研究笔记或长文本后，系统会生成结构化分析与可视化 Prompt。</p></div>
}

function ProcessingState({ steps }: { steps: ProcessingStep[] }) {
  return <div className="flex flex-1 flex-col justify-center py-4"><div className="mb-6 text-center"><div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div><p className="text-sm font-medium">正在生成 AI 可视化方案</p><p className="mt-1 text-xs text-muted-foreground">系统正在从内容理解到视觉层级逐步处理</p></div><div className="space-y-3">{steps.map((step) => <div key={step.id} className={`flex items-center gap-3 rounded-lg border p-3 transition-all ${step.status === "active" ? "border-primary/50 bg-primary/5 shadow-sm" : step.status === "complete" ? "border-border bg-secondary/30" : "border-border/50 bg-transparent"}`}>{step.status === "complete" && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}{step.status === "active" && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />}{step.status === "pending" && <Circle className="h-5 w-5 shrink-0 text-muted-foreground/40" />}<span className={step.status === "pending" ? "text-sm text-muted-foreground/60" : "text-sm text-foreground"}>{step.label}</span></div>)}</div></div>
}

function CompleteState({ analysisState, onEditAnalysis }: { analysisState: AnalysisState; onEditAnalysis: (analysis: DeepseekVisualAnalysis) => void }) {
  const result = analysisState.editedAnalysis
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(result.title)
  const [summary, setSummary] = useState(result.one_sentence_summary)
  const [points, setPoints] = useState(result.core_points.join("\n"))
  const [structure, setStructure] = useState(JSON.stringify(result.visual_structure, null, 2))
  const [prompt, setPrompt] = useState(result.final_prompt)

  const save = () => {
    let visualStructure = result.visual_structure
    try { const parsed = JSON.parse(structure); if (Array.isArray(parsed)) visualStructure = parsed } catch {}
    onEditAnalysis({ ...result, title: title.trim() || result.title, one_sentence_summary: summary.trim() || result.one_sentence_summary, core_points: points.split("\n").map((p) => p.trim()).filter(Boolean), visual_structure: visualStructure, final_prompt: prompt.trim() || result.final_prompt })
    setEditing(false)
  }
  const copyPrompt = async () => { await navigator.clipboard.writeText(prompt); alert("Final prompt 已复制到剪贴板") }
  const usePrompt = async () => { await navigator.clipboard.writeText(prompt); window.open("https://gemini.google.com/", "_blank", "noopener,noreferrer") }
  const savePrompt = () => {
    onEditAnalysis({ ...result, final_prompt: prompt.trim() || result.final_prompt })
  }

  return <div className="flex flex-col gap-4">
    <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-secondary/50 p-4 shadow-sm"><div className="mb-3 flex items-center justify-between gap-3"><span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">{result.visual_type} · {result.document_type}</span><Button variant="outline" size="sm" onClick={() => setEditing(!editing)} className="gap-1.5"><Pencil className="h-3.5 w-3.5" />{editing ? "退出编辑" : "编辑结果"}</Button></div>{editing ? <div className="space-y-3"><Input value={title} onChange={(e) => setTitle(e.target.value)} /><Textarea value={summary} onChange={(e) => setSummary(e.target.value)} className="min-h-24" /><Button size="sm" onClick={save} className="gap-1.5"><Save className="h-3.5 w-3.5" />保存编辑</Button></div> : <><h3 className="text-xl font-semibold leading-tight tracking-tight">{result.title}</h3><p className="mt-3 text-sm leading-relaxed text-foreground/80">{result.one_sentence_summary}</p></>}</section>
    <section><SectionTitle icon={<Lightbulb className="h-3.5 w-3.5 text-primary" />} label="Core Points" />{editing ? <Textarea value={points} onChange={(e) => setPoints(e.target.value)} className="min-h-36" placeholder="每行一个核心要点" /> : <div className="grid gap-2">{result.core_points.map((point, index) => <div key={`${point}-${index}`} className="rounded-xl border border-border bg-background p-3 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"><div className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{index + 1}</span><p className="text-sm leading-relaxed text-foreground/90">{point}</p></div></div>)}</div>}</section>
    <section className="rounded-xl border border-border bg-secondary/20 p-3"><SectionTitle icon={<LayoutTemplate className="h-3.5 w-3.5 text-primary" />} label="Visual Structure" />{editing ? <Textarea value={structure} onChange={(e) => setStructure(e.target.value)} className="min-h-48 font-mono text-xs" /> : <div className="space-y-3">{result.visual_structure.map((item, index) => <div key={`${item.label}-${index}`} className="rounded-xl border border-border bg-background p-3"><div className="mb-2 flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{index + 1}</span><div className="min-w-0"><div className="text-xs text-muted-foreground">importance: {item.importance ?? "medium"}</div><div className="truncate text-sm font-semibold">{item.label}</div></div></div><p className="text-sm leading-relaxed text-foreground/85">{item.content}</p></div>)}</div>}</section>
    <Collapsible className="rounded-xl border border-border bg-background"><CollapsibleTrigger className="flex w-full items-center justify-between gap-3 p-3 text-left"><div className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-primary" /><span className="text-sm font-semibold">Final Prompt</span><span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">默认折叠</span></div><ChevronDown className="h-4 w-4 text-muted-foreground" /></CollapsibleTrigger><CollapsibleContent className="border-t border-border p-3 pt-3"><Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="min-h-48 text-xs leading-relaxed" /><div className="mt-3 flex flex-wrap gap-2"><Button variant="secondary" size="sm" onClick={savePrompt} className="gap-1.5"><Save className="h-3.5 w-3.5" />Save prompt</Button><Button variant="outline" size="sm" onClick={copyPrompt} className="gap-1.5"><Copy className="h-3.5 w-3.5" />Copy final prompt</Button><Button size="sm" onClick={usePrompt} className="gap-1.5"><Sparkles className="h-3.5 w-3.5" />Use this prompt</Button>{editing && <Button variant="secondary" size="sm" onClick={save} className="gap-1.5"><Save className="h-3.5 w-3.5" />Save all edits</Button>}</div></CollapsibleContent></Collapsible>
  </div>
}

function SectionTitle({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="mb-3 flex items-center gap-1.5">{icon}<span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span></div>
}

function DeveloperPanel({ analysisState }: { analysisState: AnalysisState }) {
  const debug = analysisState.debug
  if (!debug) return null
  const rows = [
    ["visual_type", debug.visual_type], ["document_type", debug.document_type], ["image_generation_status", debug.image_generation_status], ["image_generation_error", debug.image_generation_error || "null"], ["prompt_version", debug.prompt_version], ["visual_strategy", debug.visual_strategy], ["final_prompt", debug.final_prompt], ["system_prompt", debug.system_prompt], ["user_prompt", debug.user_prompt], ["visual_structure", JSON.stringify(debug.visual_structure, null, 2)], ["raw analysis JSON", JSON.stringify(debug.raw_analysis_json, null, 2)],
  ]
  return <Collapsible className="rounded-xl border border-dashed border-primary/40 bg-primary/5"><CollapsibleTrigger className="flex w-full items-center justify-between p-3 text-left"><span className="text-sm font-semibold text-primary">Developer Mode</span><ChevronDown className="h-4 w-4 text-primary" /></CollapsibleTrigger><CollapsibleContent className="space-y-3 border-t border-primary/20 p-3">{rows.map(([label, value]) => <div key={label}><div className="mb-1 text-xs font-semibold text-muted-foreground">{label}</div><pre className="max-h-56 overflow-auto rounded-lg bg-background p-3 text-xs leading-relaxed text-foreground/85 whitespace-pre-wrap">{value}</pre></div>)}</CollapsibleContent></Collapsible>
}

function ErrorState({ message, onRetry, onReset }: { message: string; onRetry: () => void; onReset: () => void }) {
  return <div className="flex flex-1 flex-col items-center justify-center py-8 text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10"><AlertCircle className="h-7 w-7 text-destructive" /></div><h3 className="mb-2 text-sm font-medium">处理失败</h3><p className="mb-4 max-w-[220px] text-xs leading-relaxed text-muted-foreground">{message}</p><div className="flex gap-2"><Button variant="outline" size="sm" onClick={onReset} className="gap-1.5"><ArrowLeft className="h-3.5 w-3.5" />返回修改</Button><Button size="sm" onClick={onRetry} className="gap-1.5"><RotateCcw className="h-3.5 w-3.5" />重试</Button></div></div>
}
