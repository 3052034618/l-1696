import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Pencil, Trash2, AlertCircle } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import type { Pet } from '@shared/index'

const speciesMap: Record<string, string> = {
  dog: '狗狗',
  cat: '猫咪',
  other: '其他',
}

export default function PetList() {
  const navigate = useNavigate()
  const { pets, fetchPets, deletePet, loading } = useAppStore()
  const [search, setSearch] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    fetchPets()
  }, [fetchPets])

  const filteredPets = pets.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.breed.toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = async (id: string) => {
    try {
      await deletePet(id)
      setDeleteConfirm(null)
    } catch {
      alert('删除失败')
    }
  }

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-display text-gray-800 mb-1">我的宠物</h1>
            <p className="text-gray-500">管理您的毛茸茸家庭成员</p>
          </div>
          <Button size="lg" onClick={() => navigate('/pets/new')}>
            <Plus className="w-5 h-5" />
            新增宠物
          </Button>
        </div>

        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索宠物名称或品种..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 h-12 rounded-2xl border border-orange-100 bg-white shadow-soft focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 text-gray-700 placeholder:text-gray-400 transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-500">加载中...</div>
        ) : filteredPets.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-orange-50 flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-orange-300" />
            </div>
            <p className="text-gray-500 mb-4">{search ? '没有找到匹配的宠物' : '还没有宠物，添加一个吧！'}</p>
            {!search && (
              <Button onClick={() => navigate('/pets/new')}>
                <Plus className="w-4 h-4" />
                添加第一个宠物
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredPets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onView={() => navigate(`/pets/${pet.id}`)}
                onEdit={() => navigate(`/pets/${pet.id}/edit`)}
                onDelete={() => setDeleteConfirm(pet.id)}
              />
            ))}
          </div>
        )}
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <Card className="max-w-sm w-full">
            <CardContent className="pt-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-danger/10 flex items-center justify-center">
                  <Trash2 className="w-8 h-8 text-danger" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">确认删除？</h3>
                <p className="text-gray-500 text-sm">删除后数据无法恢复，确定要删除这只宠物吗？</p>
              </div>
              <div className="flex gap-3">
                <Button variant="ghost" className="flex-1" onClick={() => setDeleteConfirm(null)}>
                  取消
                </Button>
                <Button variant="danger" className="flex-1" onClick={() => handleDelete(deleteConfirm)}>
                  确认删除
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function PetCard({
  pet,
  onView,
  onEdit,
  onDelete,
}: {
  pet: Pet
  onView: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Card className="cursor-pointer group overflow-hidden" onClick={onView}>
      <div className="h-32 bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center relative">
        <span className="text-6xl group-hover:scale-110 transition-transform">{pet.avatar}</span>
        <Badge variant="info" className="absolute top-3 left-3">
          {speciesMap[pet.species]}
        </Badge>
      </div>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-0.5">{pet.name}</h3>
            <p className="text-sm text-gray-500">{pet.breed || '未知品种'}</p>
          </div>
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="p-2 rounded-xl text-gray-400 hover:bg-orange-50 hover:text-primary transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-danger transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span>{pet.age} 岁</span>
          <span>{pet.weight} kg</span>
        </div>
        {pet.allergies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pet.allergies.slice(0, 3).map((a) => (
              <Badge key={a} variant="danger">
                {a}
              </Badge>
            ))}
            {pet.allergies.length > 3 && (
              <Badge variant="pending">+{pet.allergies.length - 3}</Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
