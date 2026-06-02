"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Link2, Upload, FileText, Sparkles, X, File } from "lucide-react"

import type { OutputLanguage } from "@/types/api"

interface InputPanelProps {
  onGenerate: (
    input:
      | { mode: "text"; text: string; outputLanguage: OutputLanguage }
      | { mode: "file"; file: File; outputLanguage: OutputLanguage }
      | { mode: "url"; url: string; outputLanguage: OutputLanguage }
  ) => void | Promise<void>
  isProcessing: boolean
}

export function InputPanel({ onGenerate, isProcessing }: InputPanelProps) {
  const [urlInput, setUrlInput] = useState("")
  const [textInput, setTextInput] = useState("")
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [chartType, setChartType] = useState("auto")
  const [style, setStyle] = useState("professional")
  const [language, setLanguage] = useState<OutputLanguage>("auto")
  const [activeInputMode, setActiveInputMode] = useState("text")
  const [isDragOver, setIsDragOver] = useState(false)

  const examples = {
    product: `Product Strategy Memo\n\nOur team is evaluating how to turn the current AI document visualization demo into a reliable workflow tool for knowledge workers. The key goal is not to add more scenarios, but to improve control, prompt quality, result editing, and graceful fallback when image generation fails.\n\nThe workflow should help users paste long-form content, receive a structured summary, inspect core points, review a visual structure, and copy or edit a final image prompt. The product should feel like an AI workbench rather than a raw JSON viewer.`,
    research: `Research Paper Notes\n\nThis paper studies how retrieval-augmented generation improves factual consistency in domain-specific question answering. The authors compare a baseline language model with a retrieval-enhanced pipeline, evaluate answer accuracy, citation quality, and failure modes, and find that retrieval improves reliability when source documents are clean and well-chunked.\n\nHowever, the paper also notes that poor retrieval can amplify irrelevant context and that systems need evaluation loops, schema validation, and transparent debugging tools.`,
    learning: `Learning Notes\n\nTopic: Building reliable AI workflows.\n\nKey ideas: start with a fixed pipeline before introducing complex agents; validate model outputs with strict schemas; separate analysis prompts from generation prompts; design fallback states so the product remains useful when downstream services fail; expose developer mode for debugging but keep the default user experience clean.\n\nThe most important principle is controllability: users should be able to edit intermediate results and reuse the final prompt in external tools.`,
  }

  const textCharacterCount = textInput.trim().length

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedFile(file)
    }
  }

  const removeFile = () => {
    setUploadedFile(null)
  }

  const handleGenerateClick = () => {
    if (activeInputMode === "url") {
      if (!urlInput.trim()) return
      onGenerate({ mode: "url", url: urlInput, outputLanguage: language })
      return
    }

    if (activeInputMode === "upload") {
      if (!uploadedFile) return
      onGenerate({ mode: "file", file: uploadedFile, outputLanguage: language })
      return
    }

    if (!textInput.trim()) return
    onGenerate({ mode: "text", text: textInput, outputLanguage: language })
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/10">
            <FileText className="h-3.5 w-3.5 text-primary" />
          </div>
          输入区
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <Tabs defaultValue="text" className="flex-1" onValueChange={setActiveInputMode}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="url" className="gap-1.5 text-xs">
              <Link2 className="h-3.5 w-3.5" />
              链接
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5 text-xs">
              <Upload className="h-3.5 w-3.5" />
              文件
            </TabsTrigger>
            <TabsTrigger value="text" className="gap-1.5 text-xs">
              <FileText className="h-3.5 w-3.5" />
              文本
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="mt-4 flex-1">
            <Input
              placeholder="输入文章链接，例如 https://example.com/article"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="bg-input"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              支持公开网页链接，将自动抓取页面正文后生成可视化。
            </p>
          </TabsContent>

          <TabsContent value="upload" className="mt-4 flex-1">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                isDragOver
                  ? "border-primary bg-primary/5"
                  : "border-border bg-input hover:border-primary/50"
              }`}
            >
              <input
                type="file"
                accept=".pdf,.docx,.doc,.md,.txt"
                onChange={handleFileSelect}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">拖拽文件到此处或点击上传</p>
              <p className="mt-1 text-xs text-muted-foreground">
                支持 PDF、DOCX、TXT、Markdown，上传后可直接解析生成。
              </p>
            </div>

            {uploadedFile && (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <File className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {uploadedFile.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(uploadedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={removeFile}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="text" className="mt-4 flex-1">
            <Textarea
              placeholder="Paste an article, report, research note, or any long-form content..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="min-h-[240px] resize-none bg-input leading-relaxed"
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{textCharacterCount} characters</span>
              <span>Long-form content works best</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button type="button" variant="outline" size="sm" onClick={() => setTextInput(examples.product)}>
                Product Strategy Memo
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setTextInput(examples.research)}>
                Research Paper
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setTextInput(examples.learning)}>
                Learning Notes
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        <div className="space-y-3 border-t border-border pt-4">
          <h4 className="text-sm font-medium text-foreground">参数设置</h4>

          <div className="grid gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">图类型</label>
              <Select value={chartType} onValueChange={setChartType}>
                <SelectTrigger className="bg-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">自动</SelectItem>
                  <SelectItem value="infographic">信息图</SelectItem>
                  <SelectItem value="flowchart">流程图</SelectItem>
                  <SelectItem value="mindmap">思维导图</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">风格</label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger className="bg-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">专业简洁</SelectItem>
                  <SelectItem value="modern">现代编辑风</SelectItem>
                  <SelectItem value="knowledge">知识卡片风</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">输出语言</label>
              <Select value={language} onValueChange={(value) => setLanguage(value as OutputLanguage)}>
                <SelectTrigger className="bg-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">自动</SelectItem>
                  <SelectItem value="zh">中文</SelectItem>
                  <SelectItem value="en">英文</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Button
          onClick={handleGenerateClick}
          disabled={isProcessing || (activeInputMode === "text" && !textInput.trim()) || (activeInputMode === "url" && !urlInput.trim()) || (activeInputMode === "upload" && !uploadedFile)}
          className="mt-auto w-full gap-2"
          size="lg"
        >
          <Sparkles className="h-4 w-4" />
          生成可视化
        </Button>
      </CardContent>
    </Card>
  )
}
