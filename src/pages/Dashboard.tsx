import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PawPrint, Plus, BookOpen, Utensils, BarChart3, Check, AlertCircle, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useAppStore } from '@/store/useAppStore'
import { api } from '@/lib/api'
import type { FeedingRecord } from '@shared/index'

interface RingItem { label: string; value: number; color: string }

function RingChart({ items, total }: { items: RingItem[]; total: number }) {
  const size = 180, stroke = 14, r = (size - stroke) / 2, c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f3f4f6" strokeWidth={stroke} />
        {items.map((it, i) => {
          const len = (it.value / 100) * c
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={it.color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len} ${c}`} strokeDashoffset={-offset} />
          offset += len + 4
          return el
        })}
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-bold font-display text-gray-800">{total}%</div>
        <div className="text-xs text-gray-500">总体达标率</div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { pets, notifications, currentUser, fetchPets, fetchNotifications } = useAppStore()
  const [feedings, setFeedings] = useState<FeedingRecord[]>([])

  useEffect(() => {
    fetchPets()
    fetchNotifications()
    api.feedings.list().then(setFeedings).catch(() => {})
  }, [])

  const today = feedings.filter((f) => new Date(f.scheduledTime).toDateString() === new Date().toDateString())
  const rings: RingItem[] = [
    { label: '热量', value: 85, color: '#f97316' },
    { label: '蛋白', value: 92, color: '#22c55e' },
    { label: '脂肪', value: 78, color: '#eab308' },
    { label: '碳水', value: 88, color: '#06b6d4' },
  ]
  const totalRate = Math.round(rings.reduce((s, r) => s + r.value, 0) / rings.length)
  const timeBadge = (t: string) => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  const typeIcon: Record<string, any> = { warning: AlertCircle, success: Check, info: Info, system: Info, reminder: AlertCircle } as const

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden relative bg-gradient-to-br from-primary to-warning border-0">
        <CardContent className="p-8 text-white relative z-10">
          <div className="absolute top-0 right-0 w-48 h-48 opacity-10 text-white">
            <PawPrint className="w-full h-full" />
          </div>
          <div className="absolute bottom-4 left-8 w-16 h-16 opacity-10 rotate-12 text-white">
            <PawPrint className="w-full h-full" />
          </div>
          <h1 className="text-3xl font-bold font-display mb-2">你好，{currentUser.name} 👋</h1>
          <p className="text-white/90">今天也要好好照顾毛孩子哦～ {pets.length} 只宠物等待喂养</p>
        </CardContent>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold font-display text-gray-800">我的宠物</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/pets')}>查看全部</Button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4">
          {pets.map((p) => (
            <Card key={p.id} className="flex-shrink-0 w-56 cursor-pointer" onClick={() => navigate(`/pets/${p.id}`)}>
              <CardContent className="p-5">
                <div className="w-16 h-16 mb-3 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center overflow-hidden">
                  {p.avatar && p.avatar.startsWith('http')
                    ? <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    : <span className="text-3xl">{p.avatar || (p.species === 'cat' ? '🐱' : '🐶')}</span>
                  }
                </div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold font-display text-gray-800">{p.name}</h3>
                  <Badge variant="success">健康</Badge>
                </div>
                <p className="text-sm text-gray-500 mb-2">{p.breed}</p>
                <p className="text-xs text-gray-400">{p.age}岁 · {p.weight}kg</p>
              </CardContent>
            </Card>
          ))}
          {pets.length === 0 && <p className="text-gray-400 py-8">暂无宠物，快去添加吧～</p>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>今日喂养提醒</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {today.length === 0 && <p className="text-gray-400 text-center py-6">今日暂无喂养计划</p>}
            {today.map((f) => (
              <div key={f.id} className="flex items-center gap-4 p-3 rounded-2xl bg-gray-50 hover:bg-orange-50 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${f.completed ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                  {f.completed ? <Check className="w-5 h-5" /> : <Utensils className="w-5 h-5" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold font-display text-gray-800">{timeBadge(f.scheduledTime)}</span>
                    <Badge variant={f.completed ? 'success' : 'pending'}>{f.completed ? '已完成' : '待办'}</Badge>
                  </div>
                  <p className="text-sm text-gray-500">宠物 #{f.petId.slice(0, 6)}</p>
                </div>
                {!f.completed && <Button size="sm" variant="success" onClick={() => api.feedings.complete(f.id).then(() => setFeedings((fs) => fs.map((x) => x.id === f.id ? { ...x, completed: true } : x)))}>完成</Button>}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>营养概览</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <RingChart items={rings} total={totalRate} />
              <div className="flex-1 space-y-2">
                {rings.map((r) => (
                  <div key={r.label} className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ background: r.color }} />
                    <span className="text-sm text-gray-600 w-12">{r.label}</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${r.value}%`, background: r.color }} />
                    </div>
                    <span className="text-sm font-semibold font-display text-gray-700 w-10 text-right">{r.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-bold font-display text-gray-800 mb-4">快速入口</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '添加宠物', icon: Plus, color: 'bg-primary/10 text-primary', to: '/pets/new' },
            { label: '创建食谱', icon: BookOpen, color: 'bg-success/10 text-success', to: '/recipes/new' },
            { label: '记录喂养', icon: Utensils, color: 'bg-warning/10 text-warning', to: '/feeding' },
            { label: '查看报告', icon: BarChart3, color: 'bg-info/10 text-info', to: '/report' },
          ].map((q) => (
            <Card key={q.label} className="cursor-pointer" onClick={() => navigate(q.to)}>
              <CardContent className="p-5 text-center">
                <div className={`w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center ${q.color}`}>
                  {(() => { const QIcon = q.icon; return <QIcon className="w-6 h-6" />; })()}
                </div>
                <span className="font-semibold font-display text-gray-800">{q.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>最近通知</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {notifications.length === 0 && <p className="text-gray-400 text-center py-6">暂无通知</p>}
          {notifications.slice(0, 5).map((n) => {
            const Icon = typeIcon[n.type]
            return (
              <div key={n.id} className="flex items-start gap-3 p-3 rounded-2xl hover:bg-orange-50 transition-colors">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${n.type === 'warning' ? 'bg-warning/10 text-warning' : n.type === 'success' ? 'bg-success/10 text-success' : 'bg-info/10 text-info'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold font-display text-gray-800 text-sm">{n.title}</h4>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-danger" />}
                  </div>
                  <p className="text-sm text-gray-500 truncate">{n.content}</p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">{new Date(n.createdAt).toLocaleDateString('zh-CN')}</span>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
