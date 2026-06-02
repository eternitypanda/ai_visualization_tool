"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { InputPanel } from "@/components/input-panel"
import { AnalysisPanel } from "@/components/analysis-panel"
import { VisualizationPanel } from "@/components/visualization-panel"
import type {
  AnalyzeAndGenerateRequest,
  AnalyzeAndGenerateResponse,
  DeepseekVisualAnalysis,
  OutputLanguage,
} from "@/types/api"

type DebugState = AnalyzeAndGenerateResponse["debug"]

export type AppState = "idle" | "processing" | "complete" | "error"

export type ProcessingStep = {
  id: string
  label: string
  status: "pending" | "active" | "complete"
}

type GenerateInput =
  | { mode: "text"; text: string; outputLanguage: OutputLanguage }
  | { mode: "file"; file: File; outputLanguage: OutputLanguage }
  | { mode: "url"; url: string; outputLanguage: OutputLanguage }

export type AnalysisState = {
  analysis: DeepseekVisualAnalysis
  editedAnalysis: DeepseekVisualAnalysis
  geminiPrompt: string
  editedGeminiPrompt: string
  imageUrl?: string | null
  imageGenerationStatus: 'success' | 'failed'
  imageGenerationError: string | null
  debug?: DebugState
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle")
  const [currentStep, setCurrentStep] = useState(0)
  const [analysisState, setAnalysisState] = useState<AnalysisState | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastSubmittedInput, setLastSubmittedInput] = useState<GenerateInput | null>(null)
  const [developerMode, setDeveloperMode] = useState(false)

  const processingSteps: ProcessingStep[] = [
    {
      id: "parse",
      label: "Parsing content",
      status: currentStep > 0 ? "complete" : currentStep === 0 ? "active" : "pending",
    },
    {
      id: "extract",
      label: "Extracting key ideas",
      status: currentStep > 1 ? "complete" : currentStep === 1 ? "active" : "pending",
    },
    {
      id: "hierarchy",
      label: "Building visual hierarchy",
      status: currentStep > 2 ? "complete" : currentStep === 2 ? "active" : "pending",
    },
    {
      id: "prompt",
      label: "Preparing visualization prompt",
      status: currentStep > 3 ? "complete" : currentStep === 3 ? "active" : "pending",
    },
    {
      id: "generate",
      label: "Generating visualization",
      status: currentStep > 4 ? "complete" : currentStep === 4 ? "active" : "pending",
    },
  ]

  const runGenerate = async (input: GenerateInput) => {
    if (input.mode === "text" && !input.text.trim()) {
      setAppState("error")
      setErrorMessage("请先输入文本内容，或切换到链接/文件上传后填写内容。")
      setAnalysisState(null)
      return
    }

    if (input.mode === "url" && !input.url.trim()) {
      setAppState("error")
      setErrorMessage("请先输入要解析的网址。")
      setAnalysisState(null)
      return
    }

    if (input.mode === "file" && !input.file) {
      setAppState("error")
      setErrorMessage("请先选择要解析的文件。")
      setAnalysisState(null)
      return
    }

    setLastSubmittedInput(input)
    setAppState("processing")
    setCurrentStep(0)
    setErrorMessage(null)
    setAnalysisState(null)

    try {
      setCurrentStep(0)

      let response: Response

      if (input.mode === "file") {
        const formData = new FormData()
        formData.append("input_mode", "file")
        formData.append("file", input.file)
        formData.append("output_language", input.outputLanguage)

        response = await fetch("/api/analyze-and-generate", {
          method: "POST",
          body: formData,
        })
      } else if (input.mode === "url") {
        const payload: AnalyzeAndGenerateRequest = {
          input_mode: "url",
          url: input.url.trim(),
          output_language: input.outputLanguage,
        }

        response = await fetch("/api/analyze-and-generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })
      } else {
        const payload: AnalyzeAndGenerateRequest = {
          input_mode: "text",
          text: input.text.trim(),
          output_language: input.outputLanguage,
        }

        response = await fetch("/api/analyze-and-generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })
      }

      setCurrentStep(1)

      const json = (await response.json()) as
        | AnalyzeAndGenerateResponse
        | { success: false; error?: string }

      if (!response.ok || !json.success) {
        const message =
          "error" in json && typeof json.error === "string"
            ? json.error
            : "请求失败，请稍后重试。"
        throw new Error(message)
      }

      setCurrentStep(4)
      setAnalysisState({
        analysis: json.data.analysis,
        editedAnalysis: json.data.editedAnalysis,
        geminiPrompt: json.data.geminiPrompt,
        editedGeminiPrompt: json.data.editedGeminiPrompt,
        imageUrl: json.data.image_url,
        imageGenerationStatus: json.data.image_generation_status,
        imageGenerationError: json.data.image_generation_error,
        debug: json.debug,
      })
      setAppState("complete")
    } catch (error) {
      setAppState("error")
      setErrorMessage(error instanceof Error ? error.message : "发生未知错误")
      setAnalysisState(null)
    }
  }

  const handleGenerate = async (input: GenerateInput) => {
    await runGenerate(input)
  }

  const handleHeaderGenerate = async () => {
    if (lastSubmittedInput) {
      await runGenerate(lastSubmittedInput)
    }
  }

  const handleRegenerate = async () => {
    if (lastSubmittedInput) {
      await runGenerate(lastSubmittedInput)
    }
  }

  const handleRetry = () => {
    setErrorMessage(null)
    setAppState("idle")
  }

  const handleReset = () => {
    setAppState("idle")
    setAnalysisState(null)
    setErrorMessage(null)
  }

  const updateEditedAnalysis = (editedAnalysis: DeepseekVisualAnalysis) => {
    setAnalysisState((current) => {
      if (!current) {
        return current
      }

      return {
        ...current,
        editedAnalysis,
        editedGeminiPrompt: editedAnalysis.final_prompt,
      }
    })
  }

  const updateFinalPrompt = (finalPrompt: string) => {
    setAnalysisState((current) => {
      if (!current) {
        return current
      }

      return {
        ...current,
        editedAnalysis: {
          ...current.editedAnalysis,
          final_prompt: finalPrompt,
        },
        editedGeminiPrompt: finalPrompt,
      }
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header onGenerate={handleHeaderGenerate} isProcessing={appState === "processing"} />

      <main className="flex flex-1 gap-4 p-4 lg:gap-6 lg:p-6">
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          <InputPanel onGenerate={handleGenerate} isProcessing={appState === "processing"} />

          <AnalysisPanel
            appState={appState}
            processingSteps={processingSteps}
            analysisState={analysisState}
            errorMessage={errorMessage}
            developerMode={developerMode}
            onDeveloperModeChange={setDeveloperMode}
            onRetry={handleRetry}
            onReset={handleReset}
            onEditAnalysis={updateEditedAnalysis}
          />

          <VisualizationPanel
            appState={appState}
            generatedImage={analysisState?.imageUrl ?? null}
            finalPrompt={analysisState?.editedAnalysis.final_prompt ?? ""}
            imageGenerationStatus={analysisState?.imageGenerationStatus ?? null}
            imageGenerationError={analysisState?.imageGenerationError ?? null}
            onRegenerate={handleRegenerate}
            onFinalPromptChange={updateFinalPrompt}
          />
        </div>
      </main>
    </div>
  )
}
