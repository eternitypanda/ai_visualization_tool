export function MockVisualization() {
  return (
    <div className="w-full max-w-md space-y-4 rounded-xl bg-card p-6">
      {/* Header */}
      <div className="text-center">
        <h3 className="mb-1 text-base font-bold text-foreground">
          AI 在现代医疗中的应用
        </h3>
        <p className="text-xs text-muted-foreground">
          技术与医学融合的革命性变革
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard 
          value="95%" 
          label="诊断准确率" 
          colorClass="primary"
        />
        <StatCard 
          value="40%" 
          label="研发周期缩短" 
          colorClass="chart-2"
        />
        <StatCard 
          value="精准" 
          label="个性化治疗" 
          colorClass="chart-4"
        />
        <StatCard 
          value="提升" 
          label="医疗可及性" 
          colorClass="chart-5"
        />
      </div>

      {/* Key Points */}
      <div className="space-y-2">
        <KeyPoint 
          number={1} 
          text="AI 辅助诊断超越传统方法" 
        />
        <KeyPoint 
          number={2} 
          text="机器学习加速新药研发" 
        />
        <KeyPoint 
          number={3} 
          text="基于数据的精准医疗方案" 
        />
        <KeyPoint 
          number={4} 
          text="远程医疗改善可及性" 
        />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-[10px] text-muted-foreground">
          由 AI 自动生成
        </span>
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-primary">文章可视化工具</span>
        </div>
      </div>
    </div>
  )
}

function StatCard({ 
  value, 
  label, 
  colorClass
}: { 
  value: string
  label: string
  colorClass: "primary" | "chart-2" | "chart-4" | "chart-5"
}) {
  const bgClasses = {
    "primary": "bg-primary/20",
    "chart-2": "bg-chart-2/20",
    "chart-4": "bg-chart-4/20",
    "chart-5": "bg-chart-5/20"
  }
  const textClasses = {
    "primary": "text-primary",
    "chart-2": "text-chart-2",
    "chart-4": "text-chart-4",
    "chart-5": "text-chart-5"
  }
  return (
    <div className="rounded-lg border border-border bg-secondary/50 p-3 text-center">
      <div className={`mb-1 inline-flex h-8 w-8 items-center justify-center rounded-full ${bgClasses[colorClass]}`}>
        <span className={`text-sm font-bold ${textClasses[colorClass]}`}>
          {value}
        </span>
      </div>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

function KeyPoint({ 
  number, 
  text 
}: { 
  number: number
  text: string
}) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-secondary/30 px-2.5 py-1.5">
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-medium text-primary">
        {number}
      </span>
      <span className="text-xs text-foreground">{text}</span>
    </div>
  )
}
