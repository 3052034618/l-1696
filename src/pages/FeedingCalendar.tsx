import React, { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus, Check, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { formatDate, formatDateTime } from '@/utils/format'
import type { FeedingRecord, Pet, Recipe } from '@shared/index'
import FeedingForm from './FeedingForm'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getRateColor(rate: number) {
  if (rate > 80) return 'bg-success/20 border-success/30'
  if (rate >= 50) return 'bg-warning/20 border-warning/30'
  return 'bg-danger/20 border-danger/30'
}

function getRateBadge(rate: number) {
  if (rate > 80) return <Badge variant="success">{rate}%</Badge>
  if (rate >= 50) return <Badge variant="warning">{rate}%</Badge>
  return <Badge variant="danger">{rate}%</Badge>
}

export default function FeedingCalendar() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState<Date>(today)
  const [records, setRecords] = useState<FeedingRecord[]>([])
  const [pets, setPets] = useState<Pet[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    api.pets.list().then(setPets).catch(() => {})
    api.recipes.list({ status: 'approved' }).then(setRecipes).catch(() => {})
  }, [])

  useEffect(() => {
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0)
    api.feedings
      .list({
        startDate: toDateStr(start),
        endDate: toDateStr(end),
      })
      .then(setRecords)
      .catch(() => {})
  }, [year, month])

  const calendarDays = useMemo(() => {
    const days: (Date | null)[] = []
    const firstDay = getFirstDayOfMonth(year, month)
    const daysInMonth = getDaysInMonth(year, month)
    for (let i = 0; i < firstDay; i++) days.push(null)
    for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d))
    return days
  }, [year, month])

  const dateRecordsMap = useMemo(() => {
    const map: Record<string, FeedingRecord[]> = {}
    records.forEach((r) => {
      const key = r.scheduledTime.slice(0, 10)
      if (!map[key]) map[key] = []
      map[key].push(r)
    })
    return map
  }, [records])

  const selectedRecords = dateRecordsMap[toDateStr(selectedDate)] || []

  const getPetName = (id: string) => pets.find((p) => p.id === id)?.name || '-'
  const getRecipeName = (id: string) =>
    recipes.find((r) => r.id === id)?.name || '-'

  const handleComplete = async (id: string) => {
    try {
      await api.feedings.complete(id)
      const start = new Date(year, month, 1)
      const end = new Date(year, month + 1, 0)
      const data = await api.feedings.list({
        startDate: toDateStr(start),
        endDate: toDateStr(end),
      })
      setRecords(data)
    } catch {
      /* ignore */
    }
  }

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11)
      setYear(year - 1)
    } else {
      setMonth(month - 1)
    }
  }

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0)
      setYear(year + 1)
    } else {
      setMonth(month + 1)
    }
  }

  return (
    <div className="p-6 min-h-screen bg-bg-warm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-800">
            喂养日历
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            记录和管理每日喂养计划
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          新增记录
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {year}年{month + 1}月
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={prevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setYear(today.getFullYear())
                    setMonth(today.getMonth())
                  }}
                >
                  今天
                </Button>
                <Button variant="ghost" size="sm" onClick={nextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 mb-3">
              {WEEKDAYS.map((w) => (
                <div
                  key={w}
                  className="text-center text-sm font-semibold text-gray-500 py-2"
                >
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day, idx) => {
                if (!day) return <div key={idx} />
                const key = toDateStr(day)
                const dayRecords = dateRecordsMap[key] || []
                const total = dayRecords.length
                const completed = dayRecords.filter((r) => r.completed).length
                const rate = total === 0 ? 0 : Math.round((completed / total) * 100)
                const isToday = toDateStr(day) === toDateStr(today)
                const isSelected = toDateStr(day) === toDateStr(selectedDate)
                const dotCount = Math.min(total, 4)
                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      'min-h-[80px] p-2 rounded-2xl border-2 text-left transition-all',
                      'hover:shadow-md hover:scale-[1.02]',
                      total > 0 ? getRateColor(rate) : 'bg-gray-50 border-gray-100',
                      isSelected && 'ring-2 ring-primary ring-offset-2',
                      isToday && 'border-primary'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={cn(
                          'text-sm font-bold',
                          isToday ? 'text-primary' : 'text-gray-700'
                        )}
                      >
                        {day.getDate()}
                      </span>
                      {total > 0 && (
                        <span className="text-xs text-gray-500">{total}次</span>
                      )}
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {Array.from({ length: dotCount }).map((_, i) => (
                        <span
                          key={i}
                          className={cn(
                            'w-1.5 h-1.5 rounded-full',
                            dayRecords[i]?.completed
                              ? 'bg-success'
                              : 'bg-gray-400'
                          )}
                        />
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{formatDate(selectedDate)}</CardTitle>
            {(() => {
              const total = selectedRecords.length
              const completed = selectedRecords.filter((r) => r.completed).length
              const rate = total === 0 ? 0 : Math.round((completed / total) * 100)
              return (
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-sm text-gray-500">
                    完成 {completed}/{total}
                  </span>
                  {total > 0 && getRateBadge(rate)}
                </div>
              )
            })()}
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {selectedRecords.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Clock className="h-12 w-12 mx-auto mb-3 opacity-40" />
                  <p>今日暂无喂养记录</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-4"
                    onClick={() => setFormOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                    添加记录
                  </Button>
                </div>
              ) : (
                selectedRecords.map((r) => (
                  <div
                    key={r.id}
                    className={cn(
                      'p-4 rounded-2xl border transition-all',
                      r.completed
                        ? 'bg-success/5 border-success/20'
                        : 'bg-white border-gray-100 hover:border-primary/30'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-gray-800 truncate">
                            {getPetName(r.petId)}
                          </span>
                          <Badge variant={r.completed ? 'success' : 'pending'}>
                            {r.completed ? '已完成' : '待完成'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 truncate mb-2">
                          {getRecipeName(r.recipeId)}
                        </p>
                        <div className="text-xs text-gray-400 space-y-0.5">
                          <p>计划: {formatDateTime(r.scheduledTime)}</p>
                          {r.actualTime && (
                            <p>实际: {formatDateTime(r.actualTime)}</p>
                          )}
                          <p>
                            分量: {r.plannedAmount}g
                            {r.actualAmount ? ` / ${r.actualAmount}g` : ''}
                          </p>
                        </div>
                      </div>
                      {!r.completed && (
                        <Button
                          size="sm"
                          variant="success"
                          className="shrink-0"
                          onClick={() => handleComplete(r.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="新增喂养记录"
      >
        <FeedingForm
          pets={pets}
          recipes={recipes}
          defaultDate={selectedDate}
          onSuccess={() => {
            setFormOpen(false)
            const start = new Date(year, month, 1)
            const end = new Date(year, month + 1, 0)
            api.feedings
              .list({
                startDate: toDateStr(start),
                endDate: toDateStr(end),
              })
              .then(setRecords)
              .catch(() => {})
          }}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>
    </div>
  )
}
