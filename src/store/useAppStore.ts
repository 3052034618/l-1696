import { create } from 'zustand'
import { api } from '@/lib/api'
import type { Pet, SystemNotification } from '@shared/index'

export type UserRole = 'admin' | 'veterinarian' | 'owner'

interface CurrentUser {
  role: UserRole
  name: string
}

interface AppState {
  currentUser: CurrentUser
  pets: Pet[]
  selectedPetId: string | null
  notifications: SystemNotification[]
  loading: boolean
  error: string | null

  setRole: (role: UserRole, name?: string) => void
  setCurrentRole: (role: UserRole) => void
  fetchPets: () => Promise<void>
  addPet: (pet: Partial<Pet>) => Promise<Pet>
  updatePet: (id: string, pet: Partial<Pet>) => Promise<Pet>
  deletePet: (id: string) => Promise<void>
  selectPet: (id: string | null) => void
  fetchNotifications: (params?: { read?: boolean; petId?: string }) => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: (petId?: string) => Promise<void>
  clearUnread: () => Promise<void>
  setError: (error: string | null) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: {
    role: 'owner',
    name: '用户',
  },
  pets: [],
  selectedPetId: null,
  notifications: [],
  loading: false,
  error: null,

  setRole: (role, name) => {
    set((state) => ({
      currentUser: {
        role,
        name: name || state.currentUser.name,
      },
    }))
  },

  setCurrentRole: (role) => {
    set((state) => ({
      currentUser: {
        ...state.currentUser,
        role,
      },
    }))
  },

  fetchPets: async () => {
    set({ loading: true, error: null })
    try {
      const pets = await api.pets.list()
      const currentState = get()
      set({
        pets,
        selectedPetId:
          currentState.selectedPetId ?? (pets.length > 0 ? pets[0].id : null),
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '获取宠物列表失败'
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  addPet: async (pet) => {
    set({ loading: true, error: null })
    try {
      const newPet = await api.pets.create(pet)
      set((state) => ({
        pets: [...state.pets, newPet],
        selectedPetId: state.selectedPetId ?? newPet.id,
      }))
      return newPet
    } catch (err) {
      const message = err instanceof Error ? err.message : '添加宠物失败'
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  updatePet: async (id, pet) => {
    set({ loading: true, error: null })
    try {
      const updatedPet = await api.pets.update(id, pet)
      set((state) => ({
        pets: state.pets.map((p) => (p.id === id ? updatedPet : p)),
      }))
      return updatedPet
    } catch (err) {
      const message = err instanceof Error ? err.message : '更新宠物失败'
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  deletePet: async (id) => {
    set({ loading: true, error: null })
    try {
      await api.pets.delete(id)
      set((state) => {
        const newPets = state.pets.filter((p) => p.id !== id)
        return {
          pets: newPets,
          selectedPetId:
            state.selectedPetId === id
              ? newPets.length > 0
                ? newPets[0].id
                : null
              : state.selectedPetId,
        }
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除宠物失败'
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  selectPet: (id) => {
    set({ selectedPetId: id })
  },

  fetchNotifications: async (params) => {
    set({ loading: true, error: null })
    try {
      const notifications = await api.notifications.list(params)
      set({ notifications })
    } catch (err) {
      const message = err instanceof Error ? err.message : '获取通知失败'
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  markNotificationRead: async (id) => {
    try {
      const updated = await api.notifications.markRead(id)
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? updated : n
        ),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : '标记已读失败'
      set({ error: message })
      throw err
    }
  },

  markAllNotificationsRead: async (petId) => {
    try {
      await api.notifications.markAllRead(petId)
      set((state) => ({
        notifications: state.notifications
          .filter((n) => (petId ? n.petId === petId : true))
          .map((n) => ({ ...n, read: true })),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : '标记全部已读失败'
      set({ error: message })
      throw err
    }
  },

  setError: (error) => {
    set({ error })
  },

  clearUnread: async () => {
    try {
      await api.notifications.markAllRead()
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : '清除未读失败'
      set({ error: message })
    }
  },
}))

export const getSelectedPet = (state: AppState): Pet | null => {
  if (!state.selectedPetId) return null
  return state.pets.find((p) => p.id === state.selectedPetId) ?? null
}

export const getUnreadNotificationCount = (state: AppState): number => {
  return state.notifications.filter((n) => !n.read).length
}
