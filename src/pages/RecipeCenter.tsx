import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  RefreshCw,
  UtensilsCrossed,
  Plus,
  ChevronDown,
  Sun,
  Coffee,
  Moon,
  Clock,
  X,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { api } from '@/lib/api'
import { useAppStore, getSelectedPet } from '@/store/useAppStore'
import type {
  Recipe,
  MealType,
  DailyRecommendation,
  RecipeStatus,
  Nutrition,
} from '@shared/index'

type TabStatus = 'all' | RecipeStatus

const MEAL_CONFIG: Record<MealType, { label: string; icon: typeof Sun; color: string }> = {
  breakfast: { label: '早餐', icon: Coffee, color: 'text-amber-500' },
  lunch: { label: '午餐', icon: Sun, color: 'text-orange-500' },
  dinner: { label: '晚餐', icon: Moon, color: 'text-indigo-500' },
  snack: { label: '加餐', icon: Clock, color: 'text-pink-500' },
}

const STATUS_LABEL: Record<RecipeStatus, { label: string; variant: 'pending' | 'success' | 'danger' | 'info' }> = {
  pending: { label: '待审核', variant: 'pending' },
  approved: { label: '已通过', variant: 'success' },
  rejected: { label: '已驳回', variant: 'danger' },
  offline: { label: '已下线', variant: 'info' },
}

export default function RecipeCenter() {
  const navigate = useNavigate()
  const { pets, selectedPetId, selectPet, fetchPets } = useAppStore()
  const currentPet = useAppStore(getSelectedPet)
  const [recommendation, setRecommendation] = useState<DailyRecommendation | null>(null)
  const [myRecipes, setMyRecipes] = useState<Recipe[]>([])
  const [activeTab, setActiveTab] = useState<TabStatus>('all')
  const [loading, setLoading] = useState({ rec: false, list: false })
  const [petDropdownOpen, setPetDropdownOpen] = useState(false)

  useEffect(() => {
    fetchPets()
  }, [])

  useEffect(() => {
    if (selectedPetId) {
      loadRecommendation()
      loadMyRecipes()
    }
  }, [selectedPetId])

  const loadRecommendation = async () => {
    if (!selectedPetId) return
    setLoading((l) => ({ ...l, rec: true }))
    try {
      const data = await api.pets.getDailyRecommendation(selectedPetId)
      setRecommendation(data)
    } catch {
      console.error('加载推荐失败')
    } finally {
      setLoading((l) => ({ ...l, rec: false }))
    }
  }

  const loadMyRecipes = async () => {
    setLoading((l) => ({ ...l, list: true }))
    try {
      const list = await api.recipes.list()
      setMyRecipes(list.filter((r) => r.creatorType === 'user'))
    } catch {
      console.error('加载食谱列表失败')
    } finally {
      setLoading((l) => ({ ...l, list: false }))
    }
  }

  const handleRecordFeeding = async (mealType: MealType, recipeId: string, portion: number) => {
    if (!selectedPetId) return
    try {
      await api.feedings.create({
        petId: selectedPetId,
        recipeId,
        scheduledTime: new Date().toISOString(),
        plannedAmount: portion,
        completed: true,
        actualTime: new Date().toISOString(),
        actualAmount: portion,
      })
      alert('喂养记录已添加')
    } catch {
      console.error('记录喂养失败')
    }
  }

  const filteredRecipes = activeTab === 'all' ? myRecipes : myRecipes.filter((r) => r.status === activeTab)

  const renderNutritionBadges = (n: Nutrition) => (
    <div className="flex flex-wrap gap-1.5">
      <Badge variant="info">{n.calories}kcal</Badge>
      <Badge variant="success">蛋白{n.protein}g</Badge>
      <Badge variant="warning">脂肪{n.fat}g</Badge>
      <Badge variant="info">碳水{n.carbs}g</Badge>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <UtensilsCrossed className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold font-display text-gray-800">食谱中心</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Button variant="ghost" onClick={() => setPetDropdownOpen(!petDropdownOpen)}>
                {currentPet?.name || '选择宠物'} <ChevronDown className="w-4 h-4" />
              </Button>
              {petDropdownOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-2xl shadow-lg border border-orange-100 z-50 p-2">
                  {pets.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        selectPet(p.id)
                        setPetDropdownOpen(false)
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-orange-50 transition ${
                        p.id === selectedPetId ? 'bg-orange-50 text-primary font-semibold' : 'text-gray-700'
                      }`}
                    >
                      {p.name} · {p.species}
                    </button>
                  ))}
                  {pets.length === 0 && <div className="text-sm text-gray-400 px-3 py-2">暂无宠物</div>}
                </div>
              )}
            </div>
            <Button onClick={() => navigate('/new')}>
              <Plus className="w-4 h-4" /> 新建自定义食谱
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>今日推荐食谱</CardTitle>
              <Button variant="ghost" size="sm" onClick={loadRecommendation} disabled={loading.rec}>
                <RefreshCw className={`w-4 h-4 ${loading.rec ? 'animate-spin' : ''}`} />
                刷新推荐
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {recommendation && (['breakfast', 'lunch', 'dinner'] as MealType[]).map((mt) => {
                const meal = recommendation.meals[mt]
                const cfg = MEAL_CONFIG[mt]
                const Icon = cfg.icon
                return (
                  <div key={mt} className="rounded-2xl border border-orange-100 bg-gradient-to-br from-white to-orange-50/50 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${cfg.color}`} />
                      <span className="font-semibold text-gray-700">{cfg.label}</span>
                      <span className="ml-auto text-xs text-gray-400">{meal.portion}g</span>
                    </div>
                    <div className="font-bold text-lg text-gray-800">{meal.recipe.name}</div>
                    <div className="flex flex-wrap gap-1">
                      {meal.recipe.ingredients.slice(0, 3).map((ri, idx) => (
                        <span key={idx} className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                          {ri.ingredientId}·{ri.amount}g
                        </span>
                      ))}
                    </div>
                    {renderNutritionBadges(meal.recipe.totalNutrition)}
                    <Button
                      size="sm"
                      variant="success"
                      className="w-full"
                      onClick={() => handleRecordFeeding(mt, meal.recipe.id, meal.portion)}
                    >
                      一键记录喂养
                    </Button>
                  </div>
                )
              })}
              {!recommendation && !loading.rec && (
                <div className="col-span-3 text-center py-12 text-gray-400">暂无推荐，请选择宠物后刷新</div>
              )}
              {loading.rec && (
                <div className="col-span-3 text-center py-12 text-gray-400">正在生成推荐...</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {(['all', 'pending', 'approved', 'rejected'] as TabStatus[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition ${
                    activeTab === t
                      ? 'bg-primary text-white shadow-lg shadow-primary/25'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {t === 'all' ? '全部' : STATUS_LABEL[t].label}
                  <span className="ml-1 text-xs opacity-75">
                    ({t === 'all' ? myRecipes.length : myRecipes.filter((r) => r.status === t).length})
                  </span>
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredRecipes.map((r) => (
                <div key={r.id} className="rounded-2xl border border-orange-100 p-4 flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-gray-800">{r.name}</h3>
                      <Badge variant={STATUS_LABEL[r.status].variant}>{STATUS_LABEL[r.status].label}</Badge>
                      <span className="text-xs text-gray-400">{MEAL_CONFIG[r.mealType]?.label || r.mealType}</span>
                    </div>
                    {renderNutritionBadges(r.totalNutrition)}
                    {r.status === 'rejected' && r.reviewComment && (
                      <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                        <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="font-semibold mb-1">驳回原因：</div>
                          <div>{r.reviewComment}</div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 whitespace-nowrap">
                    创建于 {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
              {filteredRecipes.length === 0 && !loading.list && (
                <div className="text-center py-12 text-gray-400">暂无食谱，点击右上角新建</div>
              )}
              {loading.list && <div className="text-center py-12 text-gray-400">加载中...</div>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
