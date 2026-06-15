import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PawPrint, BookOpen, Leaf, Utensils, AlertTriangle,
  Database, ClipboardCheck, TrendingUp
} from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { api } from '@/lib/api'
import type { AdminStats, Species, IngredientCategory } from '@shared/index'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

const speciesLabels: Record<Species, string> = { dog: '狗狗', cat: '猫咪', other: '其他' }
const speciesColors: Record<Species, string> = { dog: '#F97316', cat: '#8B5CF6', other: '#64748B' }
const categoryLabels: Record<IngredientCategory, string> = {
  protein: '蛋白质', carb: '碳水', vegetable: '蔬菜', fruit: '水果', supplement: '补充剂'
}
const categoryColors: Record<IngredientCategory, string> = {
  protein: '#EF4444', carb: '#F59E0B', vegetable: '#10B981', fruit: '#EC4899', supplement: '#6366F1'
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const currentRole = useAppStore((s) => s.currentUser.role)
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (currentRole !== 'admin') return
    api.admin.stats().then(setStats).finally(() => setLoading(false))
  }, [currentRole])

  if (currentRole !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <AlertTriangle className="w-20 h-20 text-warning mb-6" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">无权限访问</h2>
        <p className="text-gray-500">该页面仅限管理员访问</p>
      </div>
    )
  }

  const st = stats
  const pieData = st ? (Object.keys(st.speciesDistribution) as Species[]).map((k) => ({
    label: speciesLabels[k], value: st.speciesDistribution[k], color: speciesColors[k]
  })) : []
  const pieTotal = pieData.reduce((a, b) => a + b.value, 0) || 1
  let pieAcc = 0

  const barData = st ? (Object.keys(st.ingredientCategoryDistribution) as IngredientCategory[]).map((k) => ({
    label: categoryLabels[k], value: st.ingredientCategoryDistribution[k], color: categoryColors[k]
  })) : []
  const barMax = Math.max(...barData.map((b) => b.value), 1)

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    return `${d.getMonth() + 1}/${d.getDate()}`
  })
  const weekValues = [12, 18, 15, 22, 28, 20, st?.todayFeedingCount || 25]
  const weekMax = Math.max(...weekValues, 1)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">管理后台</h1>
        <Badge variant="danger">管理员模式</Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '宠物总数', val: st?.totalPets ?? 0, icon: PawPrint, color: 'text-primary', bg: 'bg-primary/10' },
          { label: '食谱总数', val: st?.totalRecipes ?? 0, icon: BookOpen, color: 'text-success', bg: 'bg-success/10' },
          { label: '食材总数', val: st?.totalIngredients ?? 0, icon: Leaf, color: 'text-warning', bg: 'bg-warning/10' },
          { label: '今日喂养', val: st?.todayFeedingCount ?? 0, icon: Utensils, color: 'text-info', bg: 'bg-info/10' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${s.bg} flex items-center justify-center`}>
                {(() => { const SIcon = s.icon; return <SIcon className={`w-6 h-6 ${s.color}`} />; })()}
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">{loading ? '...' : s.val}</div>
                <div className="text-sm text-gray-500">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {st && st.pendingRecipeCount > 0 && (
        <Card className="border-warning/40 bg-warning/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-warning/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-warning" />
              </div>
              <div>
                <div className="font-bold text-warning">有 {st.pendingRecipeCount} 个食谱待审核</div>
                <div className="text-sm text-gray-600">请及时处理审核队列</div>
              </div>
            </div>
            <Button variant="warning" size="sm" onClick={() => navigate('/admin/recipes')}>去审核</Button>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-lg">物种分布</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-6">
            <svg viewBox="0 0 100 100" className="w-32 h-32">
              {pieData.map((p, i) => {
                if (p.value === 0) return null
                const start = (pieAcc / pieTotal) * 360
                pieAcc += p.value
                const end = (pieAcc / pieTotal) * 360
                const large = end - start > 180 ? 1 : 0
                const x1 = 50 + 40 * Math.cos((start - 90) * Math.PI / 180)
                const y1 = 50 + 40 * Math.sin((start - 90) * Math.PI / 180)
                const x2 = 50 + 40 * Math.cos((end - 90) * Math.PI / 180)
                const y2 = 50 + 40 * Math.sin((end - 90) * Math.PI / 180)
                const d = `M50,50 L${x1},${y1} A40,40 0 ${large} 1 ${x2},${y2} Z`
                return <path key={i} d={d} fill={p.color} />
              })}
            </svg>
            <div className="space-y-2">
              {pieData.map((p) => (
                <div key={p.label} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded" style={{ background: p.color }} />
                  <span className="text-gray-600">{p.label}</span>
                  <span className="font-semibold">{p.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">食材分类</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {barData.map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{b.label}</span>
                    <span className="font-semibold">{b.value}</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${(b.value / barMax) * 100}%`, background: b.color }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> 近7天喂养趋势
          </CardTitle></CardHeader>
          <CardContent>
            <svg viewBox="0 0 280 120" className="w-full h-28">
              <polyline fill="none" stroke="#F97316" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round"
                points={weekValues.map((v, i) => `${40 + i * 35},${100 - (v / weekMax) * 80}`).join(' ')} />
              {weekValues.map((v, i) => (
                <circle key={i} cx={40 + i * 35} cy={100 - (v / weekMax) * 80}
                  r="3.5" fill="white" stroke="#F97316" strokeWidth="2" />
              ))}
              {weekDays.map((d, i) => (
                <text key={i} x={40 + i * 35} y="115" fontSize="10"
                  textAnchor="middle" fill="#9CA3AF">{d}</text>
              ))}
            </svg>
          </CardContent>
        </Card>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="cursor-pointer hover:scale-[1.02] transition-transform"
          onClick={() => navigate('/admin/ingredients')}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Database className="w-7 h-7 text-primary" />
            </div>
            <div>
              <div className="text-lg font-bold text-gray-800">食材库管理</div>
              <div className="text-sm text-gray-500">维护系统食材数据</div>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:scale-[1.02] transition-transform"
          onClick={() => navigate('/admin/recipes')}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center">
              <ClipboardCheck className="w-7 h-7 text-success" />
            </div>
            <div>
              <div className="text-lg font-bold text-gray-800">食谱审核</div>
              <div className="text-sm text-gray-500">处理用户提交的食谱</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
