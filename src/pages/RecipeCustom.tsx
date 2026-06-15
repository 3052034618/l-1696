import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Search,
  Minus,
  Plus as PlusIcon,
  Trash2,
  AlertTriangle,
  Send,
  CheckCircle2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { api } from '@/lib/api'
import type {
  Ingredient,
  IngredientCategory,
  MealType,
  Species,
  RecipeIngredient,
  CompatibilityIssue,
  Nutrition,
} from '@shared/index'

interface SelectedIngredient extends RecipeIngredient {
  ingredient: Ingredient
}

const CATEGORY_CONFIG: Record<IngredientCategory, { label: string }> = {
  protein: { label: '蛋白' },
  carb: { label: '碳水' },
  vegetable: { label: '蔬菜' },
  fruit: { label: '水果' },
  supplement: { label: '补剂' },
}

const CATEGORY_ORDER: IngredientCategory[] = ['protein', 'carb', 'vegetable', 'fruit', 'supplement']

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: '早餐' },
  { value: 'lunch', label: '午餐' },
  { value: 'dinner', label: '晚餐' },
  { value: 'snack', label: '加餐' },
]

const SPECIES_OPTIONS: { value: Species; label: string }[] = [
  { value: 'dog', label: '狗狗' },
  { value: 'cat', label: '猫咪' },
  { value: 'other', label: '其他' },
]

export default function RecipeCustom() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [mealType, setMealType] = useState<MealType>('breakfast')
  const [suitableSpecies, setSuitableSpecies] = useState<Species>('dog')
  const [activeCategory, setActiveCategory] = useState<IngredientCategory>('protein')
  const [search, setSearch] = useState('')
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [selected, setSelected] = useState<SelectedIngredient[]>([])
  const [conflicts, setConflicts] = useState<CompatibilityIssue[]>([])
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'pending' | 'success'>('idle')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadIngredients()
  }, [activeCategory, suitableSpecies])

  useEffect(() => {
    if (selected.length >= 2) {
      checkCompatibility()
    } else {
      setConflicts([])
    }
  }, [selected])

  const loadIngredients = async () => {
    setLoading(true)
    try {
      const list = await api.ingredients.list({ category: activeCategory, species: suitableSpecies })
      setIngredients(list)
    } catch {
      console.error('加载食材失败')
    } finally {
      setLoading(false)
    }
  }

  const checkCompatibility = async () => {
    try {
      const issues = await api.ingredients.checkCompatible(
        selected.map((s) => s.ingredientId),
        suitableSpecies
      )
      setConflicts(issues)
    } catch {
      console.error('兼容性检查失败')
    }
  }

  const addIngredient = (ing: Ingredient) => {
    if (selected.some((s) => s.ingredientId === ing.id)) return
    setSelected((prev) => [...prev, { ingredientId: ing.id, amount: 50, ingredient: ing }])
  }

  const removeIngredient = (id: string) => {
    setSelected((prev) => prev.filter((s) => s.ingredientId !== id))
  }

  const updateAmount = (id: string, delta: number) => {
    setSelected((prev) =>
      prev.map((s) =>
        s.ingredientId === id ? { ...s, amount: Math.max(1, s.amount + delta) } : s
      )
    )
  }

  const getConflictForIngredient = (ingId: string) => {
    return conflicts.find(
      (c) => c.ingredientName === ingredients.find((i) => i.id === ingId)?.name
    ) || conflicts.find(
      (c) =>
        c.conflictingWith &&
        selected.some(
          (s) => s.ingredientId === ingId && s.ingredient.name === c.conflictingWith
        )
    )
  }

  const totalNutrition: Nutrition = selected.reduce(
    (acc, s) => {
      const factor = s.amount / 100
      acc.calories += s.ingredient.nutrition.calories * factor
      acc.protein += s.ingredient.nutrition.protein * factor
      acc.fat += s.ingredient.nutrition.fat * factor
      acc.carbs += s.ingredient.nutrition.carbs * factor
      acc.fiber += s.ingredient.nutrition.fiber * factor
      return acc
    },
    { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
  )

  const filteredIngredients = ingredients.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleSubmit = async () => {
    if (!name.trim()) return alert('请输入食谱名称')
    if (selected.length === 0) return alert('请至少添加一种食材')
    if (conflicts.length > 0) return alert('存在冲突食材，请先移除')
    setSubmitStatus('pending')
    try {
      await api.recipes.create({
        name,
        mealType,
        suitableSpecies: [suitableSpecies],
        ingredients: selected.map(({ ingredientId, amount }) => ({ ingredientId, amount })),
        totalNutrition,
      })
      setSubmitStatus('success')
      setTimeout(() => navigate('/recipes'), 1500)
    } catch {
      alert('提交失败')
      setSubmitStatus('idle')
    }
  }

  const roundNum = (n: number) => Math.round(n * 10) / 10

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4" /> 返回
            </Button>
            <h1 className="text-2xl font-bold font-display text-gray-800">新建自定义食谱</h1>
          </div>
          {submitStatus === 'success' && (
            <Badge variant="success"><CheckCircle2 className="w-4 h-4" /> 已提交管理员审核</Badge>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle>基础信息</CardTitle></CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-600 block mb-2">食谱名称</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="如：营养早餐碗"
                  className="w-full px-4 py-3 rounded-2xl border border-orange-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600 block mb-2">餐次类型</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full px-4 py-3 rounded-2xl border border-orange-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition bg-white"
                >
                  {MEAL_TYPES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600 block mb-2">适用物种</label>
                <select
                  value={suitableSpecies}
                  onChange={(e) => setSuitableSpecies(e.target.value as Species)}
                  className="w-full px-4 py-3 rounded-2xl border border-orange-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition bg-white"
                >
                  {SPECIES_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4">
            <CardHeader>
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索食材..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200 focus:border-primary outline-none transition text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_ORDER.map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCategory(c)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      activeCategory === c
                        ? 'bg-primary text-white shadow'
                        : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                    }`}
                  >
                    {CATEGORY_CONFIG[c].label}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {filteredIngredients.map((ing) => {
                  const isSelected = selected.some((s) => s.ingredientId === ing.id)
                  return (
                    <button
                      key={ing.id}
                      onClick={() => addIngredient(ing)}
                      disabled={isSelected}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        isSelected
                          ? 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'
                          : 'bg-white border-orange-100 hover:border-primary hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{ing.icon}</span>
                        <div className="flex-1">
                          <div className="font-semibold text-gray-800 text-sm">{ing.name}</div>
                          <div className="text-xs text-gray-400">{ing.nutrition.calories}kcal/100g</div>
                        </div>
                        {!isSelected && <PlusIcon className="w-4 h-4 text-primary" />}
                      </div>
                    </button>
                  )
                })}
                {loading && <div className="text-center py-6 text-gray-400 text-sm">加载中...</div>}
                {!loading && filteredIngredients.length === 0 && (
                  <div className="text-center py-6 text-gray-400 text-sm">暂无匹配食材</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>已选食材 <span className="text-sm font-normal text-gray-400 ml-2">({selected.length}种)</span></CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {selected.map((s) => {
                  const conflict = getConflictForIngredient(s.ingredientId)
                  const hasConflict = !!conflict
                  return (
                    <div
                      key={s.ingredientId}
                      className={`p-4 rounded-2xl border transition ${
                        hasConflict
                          ? 'border-red-400 bg-red-50 shadow-sm'
                          : 'border-orange-100 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{s.ingredient.icon}</span>
                        <div className="flex-1">
                          <div className="font-semibold text-gray-800">{s.ingredient.name}</div>
                          <div className="text-xs text-gray-400">蛋白 {roundNum(s.ingredient.nutrition.protein * s.amount / 100)}g · 脂肪 {roundNum(s.ingredient.nutrition.fat * s.amount / 100)}g</div>
                        </div>
                        <div className="flex items-center gap-2 bg-orange-50 rounded-xl p-1">
                          <button
                            onClick={() => updateAmount(s.ingredientId, -10)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-orange-100 text-gray-600"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-16 text-center font-semibold text-gray-800">{s.amount}g</span>
                          <button
                            onClick={() => updateAmount(s.ingredientId, 10)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-orange-100 text-gray-600"
                          >
                            <PlusIcon className="w-4 h-4" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeIngredient(s.ingredientId)}
                          className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-red-100 text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {hasConflict && conflict && (
                        <div className="mt-3 flex items-start gap-2 text-sm text-red-700 bg-red-100/60 rounded-xl p-2.5">
                          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          <span>
                            {conflict.type === 'species_mismatch'
                              ? `🚫 ${conflict.message}`
                              : conflict.type === 'allergy'
                              ? `⚠️ ${conflict.message}`
                              : `⚡ 与${conflict.conflictingWith || '其他食材'}冲突：${conflict.message}`
                            }
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
                {selected.length === 0 && (
                  <div className="text-center py-12 text-gray-400">点击左侧食材添加</div>
                )}
              </div>

              {selected.length > 0 && (
                <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 p-5">
                  <h3 className="font-bold text-gray-800 mb-3">营养总量（预估）</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="text-center bg-white rounded-xl p-3 shadow-sm">
                      <Badge variant="info" className="mb-1">热量</Badge>
                      <div className="text-xl font-bold text-gray-800">{roundNum(totalNutrition.calories)}</div>
                      <div className="text-xs text-gray-400">kcal</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 shadow-sm">
                      <Badge variant="success" className="mb-1">蛋白质</Badge>
                      <div className="text-xl font-bold text-gray-800">{roundNum(totalNutrition.protein)}</div>
                      <div className="text-xs text-gray-400">g</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 shadow-sm">
                      <Badge variant="warning" className="mb-1">脂肪</Badge>
                      <div className="text-xl font-bold text-gray-800">{roundNum(totalNutrition.fat)}</div>
                      <div className="text-xs text-gray-400">g</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 shadow-sm">
                      <Badge variant="info" className="mb-1">碳水</Badge>
                      <div className="text-xl font-bold text-gray-800">{roundNum(totalNutrition.carbs)}</div>
                      <div className="text-xs text-gray-400">g</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 shadow-sm">
                      <Badge variant="pending" className="mb-1">纤维</Badge>
                      <div className="text-xl font-bold text-gray-800">{roundNum(totalNutrition.fiber)}</div>
                      <div className="text-xs text-gray-400">g</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="ghost" onClick={() => navigate(-1)}>取消</Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitStatus !== 'idle'}
                  className="min-w-36"
                >
                  {submitStatus === 'pending' ? (
                    <><Send className="w-4 h-4 animate-pulse" /> 提交中...</>
                  ) : (
                    <><Send className="w-4 h-4" /> 提交审核</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
