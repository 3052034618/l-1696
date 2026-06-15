import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Calendar, Clock, BookOpen, TrendingUp, CheckCircle2, AlertCircle, Utensils } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import Empty from '@/components/Empty'
import type { Pet, FeedingRecord, Recipe, WeeklyReport } from '@shared/index'

const speciesMap: Record<string, string> = {
  dog: '狗狗',
  cat: '猫咪',
  other: '其他',
}

type TabKey = 'recipes' | 'feedings' | 'health'

const TABS: { key: TabKey; label: string; icon: typeof Calendar }[] = [
  { key: 'recipes', label: '历史食谱', icon: BookOpen },
  { key: 'feedings', label: '喂养记录', icon: Calendar },
  { key: 'health', label: '健康趋势', icon: TrendingUp },
]

export default function PetDetail() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { pets, selectPet } = useAppStore()
  const [activeTab, setActiveTab] = useState<TabKey>('feedings')
  const [feedings, setFeedings] = useState<FeedingRecord[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [loading, setLoading] = useState(true)

  const pet: Pet | undefined = pets.find((p) => p.id === id)

  useEffect(() => {
    if (id) selectPet(id)
  }, [id, selectPet])

  useEffect(() => {
    if (!id) return
    const loadData = async () => {
      setLoading(true)
      try {
        const [feedingData, recipeData, reportData] = await Promise.all([
          api.feedings.list({ petId: id }),
          api.recipes.list(),
          api.reports.list(id).then((reports) => (reports.length > 0 ? reports[0] : null)),
        ])
        setFeedings(feedingData.slice(0, 10))
        const recipeIds = new Set(feedingData.map((f) => f.recipeId))
        setRecipes(recipeData.filter((r) => recipeIds.has(r.id)))
        setReport(reportData)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  if (!pet) {
    return (
      <div className="min-h-screen p-6 md:p-10 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">宠物不存在</p>
          <Button onClick={() => navigate('/pets')}>返回列表</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/pets')}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            返回列表
          </button>
          <Button variant="ghost" onClick={() => navigate(`/pets/${id}/edit`)}>
            <Pencil className="w-4 h-4" />
            编辑
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <PetInfoCard pet={pet} />
          </div>

          <div className="lg:col-span-2">
            <Card>
              <div className="flex border-b border-orange-100 px-2">
                {TABS.map((tab) => {
                  const Icon = tab.icon
                  const active = activeTab === tab.key
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-5 py-4 font-semibold text-sm border-b-2 transition-colors -mb-px ${
                        active
                          ? 'text-primary border-primary'
                          : 'text-gray-500 border-transparent hover:text-gray-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </div>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="text-center py-12 text-gray-500">加载中...</div>
                ) : activeTab === 'feedings' ? (
                  <FeedingTab feedings={feedings} />
                ) : activeTab === 'recipes' ? (
                  <RecipesTab recipes={recipes} />
                ) : (
                  <HealthTab report={report} />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function PetInfoCard({ pet }: { pet: Pet }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-center mb-6">
          <div className="w-28 h-28 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center text-6xl shadow-soft">
            {pet.avatar}
          </div>
          <h1 className="text-2xl font-bold font-display text-gray-800 mb-1">{pet.name}</h1>
          <Badge variant="info" className="mx-auto">{speciesMap[pet.species]}</Badge>
        </div>

        <div className="space-y-4">
          <InfoRow label="品种" value={pet.breed || '未知'} />
          <InfoRow label="年龄" value={`${pet.age} 岁`} />
          <InfoRow label="体重" value={`${pet.weight} kg`} />
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2 font-semibold">过敏史</p>
            {pet.allergies.length === 0 ? (
              <p className="text-gray-500 text-sm">无</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {pet.allergies.map((a) => (
                  <Badge key={a} variant="danger">{a}</Badge>
                ))}
              </div>
            )}
          </div>
          <InfoRow
            label="创建时间"
            value={new Date(pet.createdAt).toLocaleDateString('zh-CN')}
          />
        </div>
      </CardContent>
    </Card>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-orange-50 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-semibold text-gray-800">{value}</span>
    </div>
  )
}

function FeedingTab({ feedings }: { feedings: FeedingRecord[] }) {
  if (feedings.length === 0) {
    return <Empty title="暂无喂养记录" description="添加食谱后开始记录喂养情况" />
  }
  return (
    <div className="space-y-3">
      {feedings.map((f) => (
        <div
          key={f.id}
          className="p-4 rounded-2xl bg-orange-50/30 border border-orange-100/50 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              f.completed ? 'bg-success/10' : 'bg-amber-100/50'
            }`}>
              {f.completed ? (
                <CheckCircle2 className="w-5 h-5 text-success" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-gray-800 truncate">
                计划喂食: {new Date(f.scheduledTime).toLocaleString('zh-CN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                计划量: {f.plannedAmount}g
                {f.actualAmount ? ` · 实际: ${f.actualAmount}g` : ''}
              </p>
            </div>
          </div>
          <Badge variant={f.completed ? 'success' : 'warning'}>
            {f.completed ? '已完成' : '待执行'}
          </Badge>
        </div>
      ))}
    </div>
  )
}

function RecipesTab({ recipes }: { recipes: Recipe[] }) {
  if (recipes.length === 0) {
    return <Empty title="暂无历史食谱" description="为宠物匹配的食谱会显示在这里" />
  }
  return (
    <div className="space-y-3">
      {recipes.map((r) => (
        <div
          key={r.id}
          className="p-4 rounded-2xl bg-orange-50/30 border border-orange-100/50 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Utensils className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-gray-800 truncate">{r.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                热量 {r.totalNutrition.calories}kcal · 蛋白质 {r.totalNutrition.protein}g
              </p>
            </div>
          </div>
          <Badge
            variant={
              r.status === 'approved' ? 'success' : r.status === 'pending' ? 'pending' : 'danger'
            }
          >
            {r.status === 'approved' ? '已通过' : r.status === 'pending' ? '审核中' : '已拒绝'}
          </Badge>
        </div>
      ))}
    </div>
  )
}

function HealthTab({ report }: { report: WeeklyReport | null }) {
  if (!report) {
    return <Empty title="暂无健康报告" description="系统将自动生成每周健康趋势报告" />
  }
  const rates = report.averageAchievementRate
  const bars = [
    { label: '热量达成', value: rates.calories, color: 'bg-primary' },
    { label: '蛋白质达成', value: rates.protein, color: 'bg-success' },
    { label: '脂肪达成', value: rates.fat, color: 'bg-info' },
    { label: '碳水达成', value: rates.carbs, color: 'bg-warning' },
  ]
  const statusColor: Record<string, string> = {
    excellent: 'text-success bg-success/10',
    good: 'text-info bg-info/10',
    normal: 'text-amber-600 bg-amber-100/50',
    poor: 'text-danger bg-danger/10',
  }
  const statusLabel: Record<string, string> = {
    excellent: '非常好',
    good: '良好',
    normal: '一般',
    poor: '需改善',
  }
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <Stat label="喂养完成率" value={`${Math.round(report.completionRate * 100)}%`} />
        <Stat label="总喂养次数" value={String(report.feedingRecordsCount)} />
        <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-100/50 text-center">
          <div className={`inline-flex px-3 py-1 rounded-full text-xs font-bold mb-1 ${statusColor[report.overallStatus]}`}>
            {statusLabel[report.overallStatus]}
          </div>
          <p className="text-xs text-gray-500">整体状况</p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-gray-800">营养达标率</h3>
        {bars.map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-sm mb-1.5">
              <span className="text-gray-600">{b.label}</span>
              <span className="font-semibold text-gray-800">{Math.round(b.value * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${b.color} transition-all duration-500`}
                style={{ width: `${Math.min(b.value * 100, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {report.suggestions.length > 0 && (
        <div>
          <h3 className="font-bold text-gray-800 mb-3">💡 建议</h3>
          <div className="space-y-2">
            {report.suggestions.slice(0, 5).map((s, i) => (
              <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-info/5 border border-info/10">
                <AlertCircle className="w-4 h-4 text-info flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-700">{s}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400 text-center pt-2">
        报告周期: {report.startDate} ~ {report.endDate}
      </p>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-100/50 text-center">
      <p className="text-2xl font-bold font-display text-primary">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  )
}
