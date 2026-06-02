import { Button } from "@/components/ui/button"
import { Sparkles, Zap } from "lucide-react"

interface HeaderProps {
  onGenerate: () => void
  isProcessing: boolean
}

export function Header({ onGenerate, isProcessing }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Zap className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">文章可视化工具</h1>
            <p className="hidden text-xs text-muted-foreground sm:block">
              将文章、链接和文档自动转化为结构化可视化内容
            </p>
          </div>
        </div>
        
        <Button 
          onClick={onGenerate} 
          disabled={isProcessing}
          className="gap-2"
        >
          <Sparkles className="h-4 w-4" />
          生成可视化
        </Button>
      </div>
    </header>
  )
}
