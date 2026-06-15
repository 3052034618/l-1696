import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type {
  Pet,
  Recipe,
  PetMood,
  DigestionStatus,
} from '@shared/index'

interface FeedingFormProps {
  pets: Pet[]
  recipes: Recipe[]
  defaultDate?: Date
  onSuccess?: () => void
  onCancel?: () => void
}

const MOOD_OPTIONS: { value: PetMood; label: string }[] = [
  { value: 'excellent', label: '优秀' },
  { value: 'good', label: '良好' },
  { value: 'normal', label: '一般' },
  { value: 'poor', label: '差' },
]

const DIGESTION_OPTIONS: { value: DigestionStatus; label: string }[] = [
  { value: 'normal', label: '正常' },
  { value: 'soft', label: '软便' },
  { value: 'diarrhea', label: '腹泻' },
  { value: 'constipation', label: '便秘' },
]

function toLocalInput(d: Date) {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const mins = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hours}:${mins}`
}

export default function FeedingForm({
  pets,
  recipes,
  defaultDate,
  onSuccess,
  onCancel,
}: FeedingFormProps) {
  const now = defaultDate || new Date()
  const defaultScheduled = new Date(now)
  defaultScheduled.setMinutes(0, 0, 0)

  const [petId, setPetId] = useState(pets[0]?.id || '')
  const [recipeId, setRecipeId] = useState('')
  const [plannedAmount, setPlannedAmount] = useState<number>(100)
  const [actualAmount, setActualAmount] = useState<number | ''>('')
  const [scheduledTime, setScheduledTime] = useState(toLocalInput(defaultScheduled))
  const [actualTime, setActualTime] = useState('')
  const [petMood, setPetMood] = useState<PetMood | ''>('')
  const [digestion, setDigestion] = useState<DigestionStatus | ''>('')
  const [notes, setNotes] = useState('')
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (pets.length && !petId) setPetId(pets[0].id)
  }, [pets])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!petId) return setError('请选择宠物')
    if (!recipeId) return setError('请选择食谱')
    if (!plannedAmount || plannedAmount <= 0) return setError('请输入有效的计划分量')
    if (!scheduledTime) return setError('请选择计划时间')

    try {
      setSubmitting(true)
      const payload: Parameters<typeof api.feedings.create>[0] = {
        petId,
        recipeId,
        plannedAmount: Number(plannedAmount),
        scheduledTime: new Date(scheduledTime).toISOString(),
        completed,
      }
      if (actualAmount !== '' && actualAmount !== undefined) {
        payload.actualAmount = Number(actualAmount)
      }
      if (actualTime) {
        payload.actualTime = new Date(actualTime).toISOString()
      }
      if (petMood) payload.petMood = petMood
      if (digestion) payload.digestion = digestion
      if (notes.trim()) payload.notes = notes.trim()

      await api.feedings.create(payload)
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  const labelCls = 'block text-sm font-semibold text-gray-700 mb-1.5'
  const inputCls = cn(
    'w-full h-11 px-4 rounded-xl border border-gray-200 bg-white',
    'focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20',
    'text-sm text-gray-800 transition-all'
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-danger text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>选择宠物</label>
          <select
            value={petId}
            onChange={(e) => setPetId(e.target.value)}
            className={inputCls}
          >
            {pets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>选择食谱</label>
          <select
            value={recipeId}
            onChange={(e) => setRecipeId(e.target.value)}
            className={inputCls}
          >
            <option value="">请选择食谱</option>
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>计划分量 (g)</label>
          <input
            type="number"
            min="0"
            step="1"
            value={plannedAmount}
            onChange={(e) =>
              setPlannedAmount(e.target.value === '' ? 0 : Number(e.target.value))
            }
            className={inputCls}
            placeholder="请输入克数"
          />
        </div>
        <div>
          <label className={labelCls}>实际分量 (g)</label>
          <input
            type="number"
            min="0"
            step="1"
            value={actualAmount}
            onChange={(e) =>
              setActualAmount(e.target.value === '' ? '' : Number(e.target.value))
            }
            className={inputCls}
            placeholder="可选"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>计划时间</label>
          <input
            type="datetime-local"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>实际时间</label>
          <input
            type="datetime-local"
            value={actualTime}
            onChange={(e) => setActualTime(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>宠物心情</label>
          <div className="grid grid-cols-4 gap-2">
            {MOOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPetMood(petMood === opt.value ? '' : opt.value)}
                className={cn(
                  'h-11 rounded-xl text-sm font-semibold transition-all border',
                  petMood === opt.value
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary/40'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelCls}>消化状态</label>
          <div className="grid grid-cols-4 gap-2">
            {DIGESTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setDigestion(digestion === opt.value ? '' : opt.value)
                }
                className={cn(
                  'h-11 rounded-xl text-sm font-semibold transition-all border',
                  digestion === opt.value
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary/40'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label className={labelCls}>备注</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="可添加喂养备注..."
          className={cn(
            inputCls,
            'h-auto py-3 resize-none'
          )}
        />
      </div>

      <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50">
        <input
          id="completed-chk"
          type="checkbox"
          checked={completed}
          onChange={(e) => setCompleted(e.target.checked)}
          className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
        />
        <label htmlFor="completed-chk" className="text-sm font-medium text-gray-700">
          标记为已完成
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? '提交中...' : '确认提交'}
        </Button>
      </div>
    </form>
  )
}
