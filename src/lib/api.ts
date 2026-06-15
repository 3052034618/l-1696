import type {
  Pet,
  Recipe,
  Ingredient,
  FeedingRecord,
  WeeklyReport,
  SystemNotification,
  AdminStats,
  DailyRecommendation,
  ValidationResult,
  RecipeStatus,
  CompatibilityIssue,
} from '@shared/index'

const BASE = '/api'

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  [key: string]: unknown
}

async function http<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const fullUrl = `${BASE}${url}`
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers || {}),
    },
  }

  try {
    const res = await fetch(fullUrl, config)

    let result: ApiResponse<T>
    try {
      result = await res.json()
    } catch {
      throw new Error(`服务器响应格式错误 (${res.status})`)
    }

    if (!res.ok || !result.success) {
      throw new Error(result.error || `请求失败 (${res.status})`)
    }

    return result.data as T
  } catch (err) {
    if (err instanceof Error) {
      throw err
    }
    throw new Error('网络连接失败')
  }
}

export const api = {
  pets: {
    list: () => http<Pet[]>('/pets', { method: 'GET' }),
    get: (id: string) => http<Pet>(`/pets/${id}`, { method: 'GET' }),
    create: (data: Partial<Pet>) =>
      http<Pet>('/pets', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pet>) =>
      http<Pet>(`/pets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      http<void>(`/pets/${id}`, { method: 'DELETE' }),
    getDailyRecommendation: (petId: string, date?: string) =>
      http<DailyRecommendation>(
        `/pets/${petId}/recommendation${date ? `?date=${date}` : ''}`,
        { method: 'GET' }
      ),
  },

  recipes: {
    list: (params?: { status?: RecipeStatus; mealType?: string; species?: string }) => {
      const query = new URLSearchParams()
      if (params?.status) query.set('status', params.status)
      if (params?.mealType) query.set('mealType', params.mealType)
      if (params?.species) query.set('species', params.species)
      const qs = query.toString()
      return http<Recipe[]>(`/recipes${qs ? `?${qs}` : ''}`, { method: 'GET' })
    },
    get: (id: string) => http<Recipe>(`/recipes/${id}`, { method: 'GET' }),
    create: (data: Partial<Recipe>) =>
      http<Recipe>('/recipes', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Recipe>) =>
      http<Recipe>(`/recipes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      http<void>(`/recipes/${id}`, { method: 'DELETE' }),
    validate: (data: Partial<Recipe>) =>
      http<ValidationResult>('/recipes/validate', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, status: RecipeStatus, reviewComment?: string) =>
      http<Recipe>(`/recipes/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewComment }),
      }),
  },

  ingredients: {
    list: (params?: { category?: string; species?: string }) => {
      const query = new URLSearchParams()
      if (params?.category) query.set('category', params.category)
      if (params?.species) query.set('species', params.species)
      const qs = query.toString()
      return http<Ingredient[]>(`/ingredients${qs ? `?${qs}` : ''}`, {
        method: 'GET',
      })
    },
    get: (id: string) =>
      http<Ingredient>(`/ingredients/${id}`, { method: 'GET' }),
    create: (data: Partial<Ingredient>) =>
      http<Ingredient>('/ingredients', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<Ingredient>) =>
      http<Ingredient>(`/ingredients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      http<void>(`/ingredients/${id}`, { method: 'DELETE' }),
    checkCompatible: (ingredientIds: string[], species?: string) =>
      http<CompatibilityIssue[]>('/ingredients/check-compatible', {
        method: 'POST',
        body: JSON.stringify({ ingredientIds, species }),
      }),
  },

  feedings: {
    list: (params?: { petId?: string; startDate?: string; endDate?: string }) => {
      const query = new URLSearchParams()
      if (params?.petId) query.set('petId', params.petId)
      if (params?.startDate) query.set('startDate', params.startDate)
      if (params?.endDate) query.set('endDate', params.endDate)
      const qs = query.toString()
      return http<FeedingRecord[]>(`/feedings${qs ? `?${qs}` : ''}`, {
        method: 'GET',
      })
    },
    get: (id: string) =>
      http<FeedingRecord>(`/feedings/${id}`, { method: 'GET' }),
    create: (data: Partial<FeedingRecord>) =>
      http<FeedingRecord>('/feedings', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<FeedingRecord>) =>
      http<FeedingRecord>(`/feedings/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      http<void>(`/feedings/${id}`, { method: 'DELETE' }),
    complete: (id: string, data?: Partial<FeedingRecord>) =>
      http<FeedingRecord>(`/feedings/${id}/complete`, {
        method: 'PATCH',
        body: data ? JSON.stringify(data) : JSON.stringify({}),
      }),
  },

  reports: {
    weekly: (petId: string, params?: { startDate?: string; endDate?: string }) => {
      const query = new URLSearchParams()
      if (params?.startDate) query.set('startDate', params.startDate)
      if (params?.endDate) query.set('endDate', params.endDate)
      const qs = query.toString()
      return http<WeeklyReport>(
        `/reports/weekly/${petId}${qs ? `?${qs}` : ''}`,
        { method: 'GET' }
      )
    },
    list: (petId: string) =>
      http<WeeklyReport[]>(`/reports/pet/${petId}`, { method: 'GET' }),
    generate: (petId: string, startDate: string, endDate: string) =>
      http<WeeklyReport>('/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ petId, startDate, endDate }),
      }),
  },

  admin: {
    stats: () => http<AdminStats>('/admin/stats', { method: 'GET' }),
    listRecipes: (params?: { status?: RecipeStatus }) => {
      const query = new URLSearchParams()
      if (params?.status) query.set('status', params.status)
      const qs = query.toString()
      return http<Recipe[]>(`/admin/recipes${qs ? `?${qs}` : ''}`, {
        method: 'GET',
      })
    },
    approveRecipe: (id: string, reviewComment?: string) =>
      http<Recipe>(`/admin/recipes/${id}/approve`, {
        method: 'PATCH',
        body: reviewComment ? JSON.stringify({ reviewComment }) : undefined,
      }),
    rejectRecipe: (id: string, reviewComment: string) =>
      http<Recipe>(`/admin/recipes/${id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reviewComment }),
      }),
    offlineRecipe: (id: string) =>
      http<Recipe>(`/admin/recipes/${id}/offline`, { method: 'PATCH' }),
    listAllPets: () => http<Pet[]>('/admin/pets', { method: 'GET' }),
    listAllUsers: () => http<unknown[]>('/admin/users', { method: 'GET' }),
  },

  notifications: {
    list: (params?: { read?: boolean; petId?: string }) => {
      const query = new URLSearchParams()
      if (params?.read !== undefined) query.set('read', String(params.read))
      if (params?.petId) query.set('petId', params.petId)
      const qs = query.toString()
      return http<SystemNotification[]>(
        `/notifications${qs ? `?${qs}` : ''}`,
        { method: 'GET' }
      )
    },
    get: (id: string) =>
      http<SystemNotification>(`/notifications/${id}`, { method: 'GET' }),
    markRead: (id: string) =>
      http<SystemNotification>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
    markAllRead: (petId?: string) =>
      http<void>('/notifications/read-all', {
        method: 'PATCH',
        body: petId ? JSON.stringify({ petId }) : undefined,
      }),
    unreadCount: () =>
      http<{ count: number }>('/notifications/unread-count', { method: 'GET' }),
    create: (data: Partial<SystemNotification>) =>
      http<SystemNotification>('/notifications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      http<void>(`/notifications/${id}`, { method: 'DELETE' }),
  },
}
