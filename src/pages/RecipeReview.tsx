import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, XCircle, Ban, User, Clock, BookOpen } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { api } from '@/lib/api'
import type { Recipe, RecipeStatus } from '@shared/index'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'

const tabs: { key: RecipeStatus; label: string; icon: any; badge: 'pending' | 'success' | 'danger' | 'info' }[] = [
  { key: 'pending', label: '待审核', icon: Clock, badge: 'pending' },
  { key: 'approved', label: '已通过', icon: CheckCircle2, badge: 'success' },
  { key: 'rejected', label: '已驳回', icon: XCircle, badge: 'danger' },
  { key: 'offline', label: '已下架', icon: Ban, badge: 'info' },
]

export default function RecipeReview() {
  const currentRole = useAppStore((s) => s.currentUser.role)
  const [activeTab, setActiveTab] = useState<RecipeStatus>('pending')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<Recipe | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    if (currentRole !== 'admin') return
    api.admin.listRecipes({ status: activeTab }).then(setRecipes)
  }, [currentRole, activeTab])

  if (currentRole !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <AlertTriangle className="w-20 h-20 text-warning mb-6" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">无权限访问</h2>
        <p className="text-gray-500">该页面仅限管理员访问</p>
      </div>
    )
  }

  const refresh = () => api.admin.listRecipes({ status: activeTab }).then(setRecipes)

  const approve = async (r: Recipe) => {
    if (!confirm(`确认通过食谱「${r.name}」？`)) return
    try { await api.admin.approveRecipe(r.id); await refresh() }
    catch (e) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const openReject = (r: Recipe) => { setRejectTarget(r); setRejectReason(''); setRejectOpen(true) }
  const confirmReject = async () => {
    if (!rejectTarget) return
    if (!rejectReason.trim()) return alert('请填写驳回原因')
    try { await api.admin.rejectRecipe(rejectTarget.id, rejectReason); setRejectOpen(false); await refresh() }
    catch (e) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const offline = async (r: Recipe) => {
    if (!confirm(`确认下架食谱「${r.name}」？`)) return
    try { await api.admin.offlineRecipe(r.id); await refresh() }
    catch (e) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const fmtDate = (s: string) => new Date(s).toLocaleDateString('zh-CN') + ' ' + new Date(s).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">食谱审核</h1>
        <Badge variant="danger">管理员模式</Badge>
      </div>

      <Card>
        <CardContent className="p-2">
          <div className="flex gap-1">
            {tabs.map((t) => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-semibold text-sm transition-all ${
                  activeTab === t.key ? 'bg-primary text-white shadow-lg shadow-primary/25' : 'text-gray-500 hover:bg-orange-50 hover:text-primary'
                }`}>
                {(() => { const TIcon = t.icon; return <TIcon className="w-4 h-4" />; })()}{t.label}
                {recipes.length > 0 && activeTab === t.key && (
                  <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activeTab === t.key ? 'bg-white/20' : 'bg-gray-100'}`}>
                    {recipes.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {recipes.length === 0 ? (
          <Card>
            <CardContent className="p-16 flex flex-col items-center text-gray-400">
              <BookOpen className="w-16 h-16 mb-4 opacity-50" />
              <p>暂无{tabs.find((t) => t.key === activeTab)?.label}的食谱</p>
            </CardContent>
          </Card>
        ) : recipes.map((r) => (
          <Card key={r.id} className="overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <h3 className="text-lg font-bold text-gray-800">{r.name}</h3>
                    <Badge variant={tabs.find((t) => t.key === r.status)?.badge ?? 'pending'}>
                      {tabs.find((t) => t.key === r.status)?.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-3 flex-wrap">
                    <span className="flex items-center gap-1"><User className="w-4 h-4" />{r.creatorType === 'system' ? '系统' : `用户 #${r.creatorId.slice(0, 8)}`}</span>
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{fmtDate(r.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {r.ingredients.slice(0, 8).map((ri, i) => (
                      <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 border border-orange-100">
                        食材#{ri.ingredientId.slice(0, 6)} ({ri.amount}g)
                      </span>
                    ))}
                    {r.ingredients.length > 8 && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-gray-50 text-gray-500">+{r.ingredients.length - 8}</span>
                    )}
                  </div>
                  <div className="flex gap-4 text-xs text-gray-500">
                    <span>热量 <b className="text-gray-700">{r.totalNutrition.calories}</b>kcal</span>
                    <span>蛋白 <b className="text-gray-700">{r.totalNutrition.protein}</b>g</span>
                    <span>脂肪 <b className="text-gray-700">{r.totalNutrition.fat}</b>g</span>
                    <span>碳水 <b className="text-gray-700">{r.totalNutrition.carbs}</b>g</span>
                  </div>
                  {r.reviewComment && (
                    <div className="mt-3 p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
                      <span className="text-gray-500">审核意见：</span>
                      <span className="text-gray-700">{r.reviewComment}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  {activeTab === 'pending' && (
                    <>
                      <Button variant="success" size="sm" onClick={() => approve(r)}>
                        <CheckCircle2 className="w-4 h-4" /> 通过
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => openReject(r)}>
                        <XCircle className="w-4 h-4" /> 驳回
                      </Button>
                    </>
                  )}
                  {(activeTab === 'pending' || activeTab === 'approved') && (
                    <Button variant="warning" size="sm" onClick={() => offline(r)}>
                      <Ban className="w-4 h-4" /> 下架
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="驳回食谱"
        footer={<><Button variant="ghost" onClick={() => setRejectOpen(false)}>取消</Button>
          <Button variant="danger" onClick={confirmReject}>确认驳回</Button></>}>
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-sm text-danger">
            <b>{rejectTarget?.name}</b> — 驳回后用户将收到通知
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">驳回原因（必填）</label>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
              rows={4} placeholder="请详细说明驳回原因，便于用户修改..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-danger/30 resize-none" />
          </div>
        </div>
      </Modal>
    </div>
  )
}
