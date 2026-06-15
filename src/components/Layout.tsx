import * as React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  PawPrint,
  BookOpen,
  Utensils,
  BarChart3,
  Shield,
  Bell,
  ChevronDown,
  Menu,
  X,
  Home,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore, type UserRole, getUnreadNotificationCount } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

interface LayoutProps {
  children: React.ReactNode
}

const roleLabels: Record<UserRole, { label: string; badge: 'success' | 'info' | 'warning' }> = {
  admin: { label: '管理员', badge: 'danger' as any },
  veterinarian: { label: '兽医', badge: 'info' },
  owner: { label: '宠物主人', badge: 'success' },
}

const roleOptions: { value: UserRole; label: string }[] = [
  { value: 'owner', label: '宠物主人' },
  { value: 'veterinarian', label: '兽医' },
  { value: 'admin', label: '管理员' },
]

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'veterinarian', 'owner'] as UserRole[] },
  { to: '/pets', label: '宠物', icon: PawPrint, roles: ['admin', 'veterinarian', 'owner'] as UserRole[] },
  { to: '/recipes', label: '食谱', icon: BookOpen, roles: ['admin', 'veterinarian', 'owner'] as UserRole[] },
  { to: '/feeding', label: '喂养', icon: Utensils, roles: ['admin', 'veterinarian', 'owner'] as UserRole[] },
  { to: '/report', label: '报告', icon: BarChart3, roles: ['admin', 'veterinarian', 'owner'] as UserRole[] },
  { to: '/admin', label: '管理后台', icon: Shield, roles: ['admin'] as UserRole[] },
]

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation()
  const currentRole = useAppStore((state) => state.currentUser.role)
  const unreadNotificationCount = useAppStore(getUnreadNotificationCount)
  const setCurrentRole = useAppStore((state) => state.setCurrentRole)
  const clearUnread = useAppStore((state) => state.clearUnread)

  const [roleDropdownOpen, setRoleDropdownOpen] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const roleDropdownRef = React.useRef<HTMLDivElement>(null)

  const visibleNavItems = navItems.filter((item) => item.roles.includes(currentRole))

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target as Node)) {
        setRoleDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  React.useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const roleInfo = roleLabels[currentRole]

  return (
    <div className="min-h-screen bg-gradient-to-br from-bg-warm via-bg-cream to-orange-50/50">
      <header className="fixed top-0 left-0 right-0 z-40">
        <div className="backdrop-blur-xl bg-white/70 border-b border-orange-100/60 shadow-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="lg:hidden p-2 rounded-xl hover:bg-orange-50 transition-colors"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5 text-gray-700" />
                  ) : (
                    <Menu className="h-5 w-5 text-gray-700" />
                  )}
                </button>

                <NavLink to="/" className="flex items-center gap-2 group">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-warning flex items-center justify-center shadow-lg shadow-primary/25 group-hover:shadow-glow transition-all duration-300">
                    <PawPrint className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-bold font-display bg-gradient-to-r from-primary to-warning bg-clip-text text-transparent">
                    PetNutri
                  </span>
                </NavLink>
              </div>

              <nav className="hidden lg:flex items-center gap-1">
                {visibleNavItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold font-display transition-all duration-200',
                        isActive
                          ? 'bg-primary/10 text-primary shadow-sm'
                          : 'text-gray-600 hover:text-primary hover:bg-orange-50'
                      )
                    }
                  >
                    {(() => { const ItemIcon = item.icon; return <ItemIcon className="h-4 w-4" />; })()}
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative h-10 w-10 p-0 rounded-2xl"
                  onClick={clearUnread}
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                    </span>
                  )}
                </Button>

                <div className="relative" ref={roleDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                    className={cn(
                      'flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-2xl border transition-all duration-200',
                      roleDropdownOpen
                        ? 'border-primary/40 bg-primary/5 shadow-md'
                        : 'border-gray-200 bg-white hover:border-primary/30 hover:shadow-sm'
                    )}
                  >
                    <Badge variant={roleInfo.badge as any}>{roleInfo.label}</Badge>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-gray-500 transition-transform duration-200',
                        roleDropdownOpen && 'rotate-180'
                      )}
                    />
                  </button>

                  {roleDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-gray-100 shadow-xl py-2 z-50 transform transition-all duration-200">
                      {roleOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setCurrentRole(option.value)
                            setRoleDropdownOpen(false)
                          }}
                          className={cn(
                            'w-full flex items-center gap-2 px-4 py-2.5 text-sm font-semibold font-display text-left transition-colors',
                            currentRole === option.value
                              ? 'bg-primary/10 text-primary'
                              : 'text-gray-700 hover:bg-orange-50 hover:text-primary'
                          )}
                        >
                          <span
                            className={cn(
                              'w-2 h-2 rounded-full',
                              currentRole === option.value ? 'bg-primary' : 'bg-gray-300'
                            )}
                          />
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-orange-100/60 bg-white/95 backdrop-blur-xl">
            <div className="px-4 py-3 space-y-1">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold font-display transition-all duration-200',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-gray-600 hover:bg-orange-50 hover:text-primary'
                    )
                  }
                >
                  {(() => { const ItemIcon = item.icon; return <ItemIcon className="h-5 w-5" />; })()}
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="pt-20 pb-8 px-4 sm:px-6 lg:px-8 min-h-screen">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  )
}

Layout.displayName = 'Layout'

export default Layout
