import { useNavigate } from 'react-router-dom'
import { PawPrint } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useAppStore } from '@/store/useAppStore'

export default function Login() {
  const navigate = useNavigate()
  const setRole = useAppStore((s) => s.setRole)

  const handleSelect = (role: 'owner' | 'admin') => {
    setRole(role, role === 'admin' ? '管理员' : '宠物主人')
    navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-amber-50 to-rose-50 p-4">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary to-warning flex items-center justify-center shadow-lg shadow-primary/25">
          <PawPrint className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-primary to-warning bg-clip-text text-transparent mb-2">
          欢迎来到 PetNutri
        </h1>
        <p className="text-gray-500 mb-8">请选择您的身份继续</p>
        <div className="space-y-4">
          <Button size="lg" className="w-full" onClick={() => handleSelect('owner')}>
            🐾 宠物主人
          </Button>
          <Button size="lg" variant="warning" className="w-full" onClick={() => handleSelect('admin')}>
            ⚙️ 管理员
          </Button>
        </div>
      </Card>
    </div>
  )
}
