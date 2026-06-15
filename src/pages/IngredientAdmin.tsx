import { useEffect, useState } from 'react'
import { Search, Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { api } from '@/lib/api'
import type { Ingredient, Species, IngredientCategory, Nutrition } from '@shared/index'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'

const speciesLabels: Record<Species, string> = { dog: '狗狗', cat: '猫咪', other: '其他' }
const categoryLabels: Record<IngredientCategory, string> = {
  protein: '蛋白质', carb: '碳水', vegetable: '蔬菜', fruit: '水果', supplement: '补充剂'
}
const categoryBadge: Record<IngredientCategory, 'success' | 'warning' | 'info' | 'danger' | 'pending'> = {
  protein: 'danger', carb: 'warning', vegetable: 'success', fruit: 'info', supplement: 'pending'
}
const emojiList = ['🥩', '🍗', '🐟', '🥚', '🍚', '🌾', '🥔', '🥕', '🥬', '🍅', '🍎', '🍌', '🥛', '🧀', '💊', '🌰', '🍠', '🥦']

type FormState = {
  name: string; category: IngredientCategory; suitableFor: Species[];
  nutrition: Nutrition; incompatibleIds: string[]; allergyTags: string; icon: string
}

const emptyForm: FormState = {
  name: '', category: 'protein', suitableFor: [],
  nutrition: { protein: 0, fat: 0, carbs: 0, calories: 0, fiber: 0 },
  incompatibleIds: [], allergyTags: '', icon: '🥩'
}

export default function IngredientAdmin() {
  const currentRole = useAppStore((s) => s.currentUser.role)
  const [list, setList] = useState<Ingredient[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<IngredientCategory | ''>('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Ingredient | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)

  useEffect(() => {
    if (currentRole !== 'admin') return
    api.ingredients.list().then(setList)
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

  const filtered = list.filter((it) => {
    const nameMatch = it.name.includes(search)
    const catMatch = !category || it.category === category
    return nameMatch && catMatch
  })

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true) }
  const openEdit = (it: Ingredient) => {
    setEditing(it)
    setForm({
      name: it.name, category: it.category, suitableFor: [...it.suitableFor],
      nutrition: { ...it.nutrition }, incompatibleIds: [...it.incompatibleIds],
      allergyTags: it.allergyTags.join(','), icon: it.icon
    })
    setModalOpen(true)
  }

  const submit = async () => {
    if (!form.name.trim()) return alert('请输入名称')
    const tags = form.allergyTags.split(',').map((s) => s.trim()).filter(Boolean)
    const data = { ...form, allergyTags: tags }
    try {
      if (editing) {
        await api.ingredients.update(editing.id, data)
        setList((l) => l.map((x) => x.id === editing.id ? { ...x, ...data, id: editing.id } : x))
      } else {
        const created = await api.ingredients.create(data)
        setList((l) => [...l, created])
      }
      setModalOpen(false)
    } catch (e) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const del = async (id: string) => {
    if (!confirm('确认删除该食材？')) return
    try { await api.ingredients.delete(id); setList((l) => l.filter((x) => x.id !== id)) }
    catch (e) { alert(e instanceof Error ? e.message : '删除失败') }
  }

  const toggle = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">食材库管理</h1>
        <Badge variant="danger">管理员模式</Badge>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索食材名称..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-all" />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value as IngredientCategory | '')}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30">
            <option value="">全部分类</option>
            {(Object.keys(categoryLabels) as IngredientCategory[]).map((c) => (
              <option key={c} value={c}>{categoryLabels[c]}</option>
            ))}
          </select>
          <Button onClick={openAdd}><Plus className="w-4 h-4" /> 新增食材</Button>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left p-4 font-semibold text-gray-600">食材</th>
                <th className="text-left p-4 font-semibold text-gray-600">分类</th>
                <th className="text-left p-4 font-semibold text-gray-600">适用物种</th>
                <th className="text-left p-4 font-semibold text-gray-600">营养成分</th>
                <th className="text-left p-4 font-semibold text-gray-600">冲突数</th>
                <th className="text-left p-4 font-semibold text-gray-600">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="p-10 text-center text-gray-400">暂无数据</td></tr>
              ) : filtered.map((it) => (
                <tr key={it.id} className="border-b border-gray-50 hover:bg-orange-50/30">
                  <td className="p-4"><div className="flex items-center gap-2">
                    <span className="text-2xl">{it.icon}</span>
                    <span className="font-medium text-gray-800">{it.name}</span>
                  </div></td>
                  <td className="p-4"><Badge variant={categoryBadge[it.category]}>{categoryLabels[it.category]}</Badge></td>
                  <td className="p-4"><div className="flex flex-wrap gap-1">
                    {it.suitableFor.map((s) => <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{speciesLabels[s]}</span>)}
                  </div></td>
                  <td className="p-4 text-gray-500 text-xs">
                    P{it.nutrition.protein} F{it.nutrition.fat} C{it.nutrition.carbs} {it.nutrition.calories}kcal
                  </td>
                  <td className="p-4"><Badge variant={it.incompatibleIds.length > 0 ? 'warning' : 'success'}>
                    {it.incompatibleIds.length}
                  </Badge></td>
                  <td className="p-4"><div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEdit(it)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-danger hover:text-danger" onClick={() => del(it.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? '编辑食材' : '新增食材'}
        footer={<><Button variant="ghost" onClick={() => setModalOpen(false)}>取消</Button>
          <Button onClick={submit}>保存</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">名称</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">分类</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as IngredientCategory })}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30">
                {(Object.keys(categoryLabels) as IngredientCategory[]).map((c) => (
                  <option key={c} value={c}>{categoryLabels[c]}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">图标 Emoji</label>
            <div className="flex flex-wrap gap-1 p-2 border border-gray-200 rounded-lg max-h-24 overflow-y-auto">
              {emojiList.map((e) => (
                <button key={e} onClick={() => setForm({ ...form, icon: e })}
                  className={`w-8 h-8 rounded-lg text-lg transition-all ${form.icon === e ? 'bg-primary/20 ring-2 ring-primary' : 'hover:bg-gray-100'}`}>{e}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">适用物种（多选）</label>
            <div className="flex gap-2">
              {(Object.keys(speciesLabels) as Species[]).map((s) => (
                <button key={s} onClick={() => setForm({ ...form, suitableFor: toggle(form.suitableFor, s) })}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${form.suitableFor.includes(s) ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{speciesLabels[s]}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">营养成分（每100g）</label>
            <div className="grid grid-cols-5 gap-2">
              {(['protein', 'fat', 'carbs', 'fiber', 'calories'] as (keyof Nutrition)[]).map((k) => (
                <div key={k}>
                  <div className="text-xs text-gray-500 mb-1">{k === 'calories' ? '千卡' : k === 'protein' ? '蛋白g' : k === 'fat' ? '脂肪g' : k === 'carbs' ? '碳水g' : '纤维g'}</div>
                  <input type="number" value={form.nutrition[k]}
                    onChange={(e) => setForm({ ...form, nutrition: { ...form.nutrition, [k]: Number(e.target.value) } })}
                    className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">冲突食材（多选）</label>
            <div className="flex flex-wrap gap-1.5 p-2 border border-gray-200 rounded-lg max-h-20 overflow-y-auto">
              {list.filter((x) => x.id !== editing?.id).map((it) => (
                <button key={it.id} onClick={() => setForm({ ...form, incompatibleIds: toggle(form.incompatibleIds, it.id) })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${form.incompatibleIds.includes(it.id) ? 'bg-danger/90 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{it.icon}{it.name}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">过敏标签（逗号分隔）</label>
            <input value={form.allergyTags} onChange={(e) => setForm({ ...form, allergyTags: e.target.value })}
              placeholder="例如: 乳糖, 海鲜, 麸质"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
        </div>
      </Modal>
    </div>
  )
}
