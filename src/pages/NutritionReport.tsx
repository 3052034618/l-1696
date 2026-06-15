import React, { useState, useEffect, useMemo } from 'react'
import { Download, AlertTriangle, Lightbulb, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { round1 } from '@/utils/format'
import type { Pet, WeeklyReport } from '@shared/index'

const NUTRIENTS: { key: 'calories' | 'protein' | 'fat' | 'carbs' | 'fiber'; label: string; unit: string; color: string }[] = [
  { key: 'calories', label: '热量', unit: 'kcal', color: '#FF8C42' },
  { key: 'protein', label: '蛋白', unit: 'g', color: '#4CAF82' },
  { key: 'fat', label: '脂肪', unit: 'g', color: '#5B8DEF' },
  { key: 'carbs', label: '碳水', unit: 'g', color: '#FFD166' },
  { key: 'fiber', label: '纤维', unit: 'g', color: '#EF4444' },
]

const STATUS_MAP: Record<WeeklyReport['overallStatus'], { label: string; variant: 'success' | 'warning' | 'danger' | 'info' }> = {
  excellent: { label: '优秀', variant: 'success' },
  good: { label: '良好', variant: 'info' },
  normal: { label: '一般', variant: 'warning' },
  poor: { label: '较差', variant: 'danger' },
}

function LineChart({ report }: { report: WeeklyReport }) {
  const W = 700, H = 260, PL = 50, PR = 20, PT = 20, PB = 40
  const data = report.dailyData
  const chartW = W - PL - PR, chartH = H - PT - PB
  const keys: ('calories' | 'protein' | 'fat')[] = ['calories', 'protein', 'fat']
  const colors = ['#FF8C42', '#4CAF82', '#5B8DEF']
  const labels = ['热量', '蛋白', '脂肪']

  const maxVal = Math.max(...data.flatMap((d) => keys.map((k) => d.actual[k]))) * 1.2
  const xStep = data.length > 1 ? chartW / (data.length - 1) : chartW

  const getY = (v: number) => PT + chartH - (v / maxVal) * chartH
  const getX = (i: number) => PL + i * xStep

  const renderBand = (key: 'calories' | 'protein' | 'fat') => {
    const points: string[] = []
    data.forEach((d, i) => {
      const [lo, hi] = d.standard[key]
      points.push(`${getX(i)},${getY(hi)}`)
    })
    data.slice().reverse().forEach((d, i) => {
      const [lo] = d.standard[key]
      points.push(`${getX(data.length - 1 - i)},${getY(lo)}`)
    })
    return <polygon key={`b-${key}`} points={points.join(' ')} fill="#9CA3AF" opacity={0.08} />
  }

  const renderLine = (key: 'calories' | 'protein' | 'fat', color: string) => {
    const pts = data.map((d, i) => `${getX(i)},${getY(d.actual[key])}`).join(' ')
    return (
      <g key={`l-${key}`}>
        <polyline fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" points={pts} />
        {data.map((d, i) => (
          <circle key={i} cx={getX(i)} cy={getY(d.actual[key])} r={4} fill={color} stroke="white" strokeWidth={2} />
        ))}
      </g>
    )
  }

  const gridLines = 4
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {Array.from({ length: gridLines + 1 }).map((_, i) => {
        const y = PT + (i * chartH) / gridLines
        const val = Math.round(maxVal - (i * maxVal) / gridLines)
        return (
          <g key={i}>
            <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="#E5E7EB" strokeDasharray="4 4" />
            <text x={PL - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9CA3AF">{val}</text>
          </g>
        )
      })}
      {data.map((d, i) => (
        <text key={i} x={getX(i)} y={H - 15} textAnchor="middle" fontSize={11} fill="#6B7280">
          {d.date.slice(5)}
        </text>
      ))}
      {keys.map(renderBand)}
      {keys.map((k, i) => renderLine(k, colors[i]))}
      <g transform={`translate(${PL}, ${H - PB + 18})`}>
        {labels.map((l, i) => (
          <g key={i} transform={`translate(${i * 90}, 0)`}>
            <line x1={0} y1={0} x2={20} y2={0} stroke={colors[i]} strokeWidth={2.5} />
            <text x={26} y={4} fontSize={11} fill="#4B5563">{l}</text>
          </g>
        ))}
      </g>
    </svg>
  )
}

export default function NutritionReport() {
  const [pets, setPets] = useState<Pet[]>([])
  const [petId, setPetId] = useState('')
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.pets.list().then((data) => {
      setPets(data)
      if (data[0]) setPetId(data[0].id)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!petId) return
    setLoading(true)
    api.reports.weekly(petId)
      .then(setReport)
      .catch(() => setReport(null))
      .finally(() => setLoading(false))
  }, [petId])

  const rates = report?.averageAchievementRate

  return (
    <div className="p-6 min-h-screen bg-bg-warm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-800">营养报告</h1>
          <p className="text-sm text-gray-500 mt-1">近7天营养摄入分析与健康建议</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={petId}
            onChange={(e) => setPetId(e.target.value)}
            className={cn(
              'h-11 px-4 rounded-xl border border-gray-200 bg-white',
              'focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm font-medium'
            )}
          >
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Button onClick={() => alert('报告已开始下载（模拟）')}>
            <Download className="h-4 w-4" /> 下载报告
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              周营养趋势
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-64 flex items-center justify-center text-gray-400">加载中...</div>
            ) : report ? <LineChart report={report} /> : (
              <div className="h-64 flex items-center justify-center text-gray-400">暂无数据</div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>营养素达标率</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {rates && NUTRIENTS.map((n) => {
                const val = round1(rates[n.key])
                const color = val >= 80 ? 'bg-success' : val >= 50 ? 'bg-warning' : 'bg-danger'
                return (
                  <div key={n.key}>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-semibold text-gray-700">{n.label}</span>
                      <span className="text-sm text-gray-500">{val}%</span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(val, 100)}%` }} />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                综合评级
                {report && <Badge variant={STATUS_MAP[report.overallStatus].variant}>{STATUS_MAP[report.overallStatus].label}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {report && (
                <>
                  <div className="p-4 rounded-2xl bg-danger/5 border border-danger/20">
                    <div className="flex items-center gap-2 mb-2 text-danger">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="font-semibold text-sm">警告提示</span>
                    </div>
                    <ul className="space-y-1.5">
                      {report.warnings.map((w, i) => (
                        <li key={i} className="text-sm text-gray-700 pl-5 relative before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:rounded-full before:bg-danger">
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-info/5 border border-info/20">
                    <div className="flex items-center gap-2 mb-2 text-info">
                      <Lightbulb className="h-4 w-4" />
                      <span className="font-semibold text-sm">调整建议</span>
                    </div>
                    <ul className="space-y-1.5">
                      {report.suggestions.map((s, i) => (
                        <li key={i} className="text-sm text-gray-700 pl-5 relative before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:rounded-full before:bg-info">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
