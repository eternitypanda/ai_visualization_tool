'use client'

import type { ProcessingStep } from '@/app/page'
import { CheckCircle2, Circle, Loader2 } from 'lucide-react'

interface WorkflowProgressProps {
  currentStep: number
  isProcessing: boolean
}

const WORKFLOW_STEPS: Array<Pick<ProcessingStep, 'id' | 'label'>> = [
  { id: 'input', label: '输入内容' },
  { id: 'parse', label: '解析中' },
  { id: 'analyze', label: '分析中' },
  { id: 'generate', label: '生成可视化' },
  { id: 'complete', label: '完成' },
]

export function WorkflowProgress({ currentStep, isProcessing }: WorkflowProgressProps) {
  return (
    <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-4 lg:px-6">
        <div className="flex max-w-full items-center justify-between gap-2">
          {WORKFLOW_STEPS.map((step, index) => {
            const isComplete = !isProcessing && index < currentStep
            const isActive = isProcessing && index === currentStep
            const isPending = index > currentStep

            return (
              <div key={step.id} className="flex min-w-0 flex-1 items-center gap-2">
                <div className="relative flex shrink-0">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                      isComplete
                        ? 'border-primary bg-primary/10'
                        : isActive
                          ? 'border-primary bg-primary/20'
                          : 'border-border/50 bg-secondary/30'
                    }`}
                  >
                    {isComplete && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    {isActive && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                    {isPending && <Circle className="h-4 w-4 text-muted-foreground/40" />}
                  </div>
                </div>

                <span
                  className={`truncate text-xs font-medium ${
                    isPending ? 'text-muted-foreground/50' : 'text-foreground'
                  }`}
                >
                  {step.label}
                </span>

                {index < WORKFLOW_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 transition-colors ${
                      index < currentStep ? 'bg-primary/50' : 'bg-border/30'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
