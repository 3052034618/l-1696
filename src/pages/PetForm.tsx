import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Check } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { api } from '@/lib/api'
import type { Species } from '@shared/index'

const SPECIES_OPTIONS: { value: Species; label: string; icon: string }[] = [
  { value: 'dog', label: '狗狗', icon: '🐕' },
  { value: 'cat', label: '猫咪', icon: '🐱' },
  { value: 'other', label: '其他', icon: '🐾' },
]

const ALLERGY_OPTIONS = ['鸡肉', '牛肉', '乳制品', '海鲜', '谷物', '蛋类', '大豆']

const AVATAR_OPTIONS = [
  '🐕', '🐶', '🐩', '🦮', '🐕‍🦺', '🐺', '🐱', '🐈', '🐈‍⬛', '😺', '😸', '😻',
  '🐰', '🐇', '🐹', '🐭', '🐀', '�', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁',
]

interface FormErrors {
  name?: string
  age?: string
  weight?: string
}

export default function PetForm() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id
  const { pets, addPet, updatePet } = useAppStore()

  const [form, setForm] = useState({
    name: '',
    species: 'dog' as Species,
    breed: '',
    age: '',
    weight: '',
    allergies: [] as string[],
    avatar: '🐕',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isEdit && pets.length > 0) {
      const pet = pets.find((p) => p.id === id)
      if (pet) {
        setForm({
          name: pet.name,
          species: pet.species,
          breed: pet.breed,
          age: String(pet.age),
          weight: String(pet.weight),
          allergies: pet.allergies,
          avatar: pet.avatar,
        })
      }
    }
  }, [isEdit, id, pets])

  const validateField = (name: keyof FormErrors, value: string) => {
    const newErrors = { ...errors }
    if (name === 'name') {
      if (!value.trim()) newErrors.name = '请输入宠物名称'
      else delete newErrors.name
    } else if (name === 'age') {
      const num = Number(value)
      if (!value || !Number.isInteger(num) || num < 1 || num > 50) {
        newErrors.age = '年龄必须是1-50的正整数'
      } else {
        delete newErrors.age
      }
    } else if (name === 'weight') {
      const num = Number(value)
      if (!value || num < 0.1 || num > 200) {
        newErrors.weight = '体重范围0.1-200kg'
      } else {
        delete newErrors.weight
      }
    }
    setErrors(newErrors)
    return !newErrors[name]
  }

  const validateAll = () => {
    let valid = true
    if (!validateField('name', form.name)) valid = false
    if (!validateField('age', form.age)) valid = false
    if (!validateField('weight', form.weight)) valid = false
    return valid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateAll()) return

    setSubmitting(true)
    try {
      const data = {
        name: form.name.trim(),
        species: form.species,
        breed: form.breed.trim(),
        age: Number(form.age),
        weight: Number(form.weight),
        allergies: form.allergies,
        avatar: form.avatar,
      }
      if (isEdit) {
        await api.pets.update(id!, data)
        await updatePet(id!, data)
      } else {
        const newPet = await api.pets.create(data)
        await addPet(newPet)
      }
      navigate('/pets')
    } catch (err) {
      alert(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleAllergy = (allergy: string) => {
    setForm((prev) => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter((a) => a !== allergy)
        : [...prev.allergies, allergy],
    }))
  }

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          返回
        </button>

        <Card>
          <CardContent className="pt-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold font-display text-gray-800 mb-1">
                {isEdit ? '编辑宠物' : '新增宠物'}
              </h1>
              <p className="text-gray-500">{isEdit ? '更新宠物信息' : '添加新的宠物伙伴'}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">选择头像</label>
                <div className="flex flex-wrap gap-2 p-4 rounded-2xl bg-orange-50/50">
                  {AVATAR_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setForm({ ...form, avatar: emoji })}
                      className={`w-11 h-11 rounded-xl text-2xl flex items-center justify-center transition-all ${
                        form.avatar === emoji
                          ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-110'
                          : 'bg-white hover:bg-orange-100'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <Field label="宠物名称" required error={errors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value })
                    validateField('name', e.target.value)
                  }}
                  placeholder="请输入宠物名称"
                  className={inputClass(!!errors.name)}
                />
              </Field>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">物种</label>
                <div className="grid grid-cols-3 gap-3">
                  {SPECIES_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, species: opt.value })}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${
                        form.species === opt.value
                          ? 'border-primary bg-orange-50 text-primary'
                          : 'border-gray-100 bg-white hover:border-orange-200'
                      }`}
                    >
                      <span className="text-3xl">{opt.icon}</span>
                      <span className="text-sm font-semibold">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Field label="品种">
                <input
                  type="text"
                  value={form.breed}
                  onChange={(e) => setForm({ ...form, breed: e.target.value })}
                  placeholder="例如：金毛、英短..."
                  className={inputClass(false)}
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="年龄" required error={errors.age}>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={form.age}
                      onChange={(e) => {
                        setForm({ ...form, age: e.target.value })
                        validateField('age', e.target.value)
                      }}
                      placeholder="年龄"
                      className={inputClass(!!errors.age) + ' pr-10'}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">岁</span>
                  </div>
                </Field>

                <Field label="体重 (kg)" required error={errors.weight}>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="200"
                      value={form.weight}
                      onChange={(e) => {
                        setForm({ ...form, weight: e.target.value })
                        validateField('weight', e.target.value)
                      }}
                      placeholder="体重"
                      className={inputClass(!!errors.weight) + ' pr-12'}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">kg</span>
                  </div>
                </Field>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">过敏史</label>
                <div className="flex flex-wrap gap-2 p-4 rounded-2xl bg-orange-50/50">
                  {ALLERGY_OPTIONS.map((allergy) => {
                    const selected = form.allergies.includes(allergy)
                    return (
                      <button
                        key={allergy}
                        type="button"
                        onClick={() => toggleAllergy(allergy)}
                        className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${
                          selected
                            ? 'bg-danger text-white shadow-md'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
                        }`}
                      >
                        {selected && <Check className="w-4 h-4" />}
                        {allergy}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => navigate(-1)}
                >
                  取消
                </Button>
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting ? '保存中...' : isEdit ? '保存修改' : '创建宠物'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
        {required && <span className="text-danger ml-1">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-sm text-danger">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

function inputClass(hasError: boolean) {
  return `w-full px-4 h-12 rounded-2xl border bg-white text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? 'border-danger/50 focus:ring-danger/20 focus:border-danger'
      : 'border-orange-100 focus:ring-primary/30 focus:border-primary/50 shadow-soft'
  }`
}
