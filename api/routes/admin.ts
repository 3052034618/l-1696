import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import type { AdminStats, Species, IngredientCategory, SystemNotification } from '../../shared/index.js'

const router = Router()

function isSameDay(dateStr: string): boolean {
  const date = new Date(dateStr)
  const today = new Date()
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  )
}

function isWithinDays(dateStr: string, days: number): boolean {
  const date = new Date(dateStr)
  const threshold = new Date()
  threshold.setDate(threshold.getDate() - days)
  return date >= threshold
}

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const pets = db.getAllPets()
    const recipes = db.getAllRecipes()
    const ingredients = db.getAllIngredients()
    const feedingRecords = db.find<any>('feedingRecords')
    const notifications = db.find<any>('notifications')

    const totalPets = pets.length
    const totalRecipes = recipes.length
    const totalIngredients = ingredients.length
    const totalFeedingRecords = feedingRecords.length

    const pendingRecipeCount = recipes.filter(r => r.status === 'pending').length
    const approvedRecipeCount = recipes.filter(r => r.status === 'approved').length
    const rejectedRecipeCount = recipes.filter(r => r.status === 'rejected').length
    const offlineRecipeCount = recipes.filter(r => (r.status as string) === 'offline').length
    const systemRecipeCount = recipes.filter(r => r.author === 'system').length
    const userRecipeCount = totalRecipes - systemRecipeCount

    const speciesDistribution: Record<Species, number> = {
      dog: pets.filter(p => p.species === 'dog').length,
      cat: pets.filter(p => p.species === 'cat').length,
      other: pets.filter(p => (p.species as string) === 'other').length
    }

    const todayFeedingRecords = feedingRecords.filter(r => isSameDay(r.feedingTime || r.createdAt))
    const todayFeedingCount = todayFeedingRecords.length
    const todayCompletedCount = todayFeedingRecords.filter(r => r.completed).length
    const todayCompletionRate = todayFeedingCount > 0 ? Math.round((todayCompletedCount / todayFeedingCount) * 100) : 0

    const petsWithRecentFeeding = new Set(
      feedingRecords
        .filter(r => isWithinDays(r.feedingTime || r.createdAt, 7))
        .map(r => r.petId)
    )
    const activePetsLast7Days = petsWithRecentFeeding.size

    const totalNotifications = notifications.length
    const unreadNotifications = notifications.filter(n => !n.read).length

    const last7DaysRecords = feedingRecords.filter(r => isWithinDays(r.feedingTime || r.createdAt, 7))
    const last7DaysCompleted = last7DaysRecords.filter(r => r.completed).length
    const weeklyAvgCompletionRate = last7DaysRecords.length > 0
      ? Math.round((last7DaysCompleted / last7DaysRecords.length) * 100)
      : 0

    const ingredientCategoryDistribution: Record<IngredientCategory, number> = {
      protein: ingredients.filter(i => i.category === 'protein').length,
      carb: ingredients.filter(i => i.category === 'carb').length,
      vegetable: ingredients.filter(i => i.category === 'vegetable').length,
      fruit: ingredients.filter(i => i.category === 'fruit').length,
      supplement: ingredients.filter(i => i.category === 'supplement').length
    }

    const stats: AdminStats = {
      totalPets,
      totalRecipes,
      totalIngredients,
      totalFeedingRecords,
      pendingRecipeCount,
      approvedRecipeCount,
      rejectedRecipeCount,
      offlineRecipeCount,
      systemRecipeCount,
      userRecipeCount,
      speciesDistribution,
      todayFeedingCount,
      todayCompletedCount,
      todayCompletionRate,
      activePetsLast7Days,
      totalNotifications,
      unreadNotifications,
      weeklyAvgCompletionRate,
      ingredientCategoryDistribution
    }

    res.status(200).json({
      success: true,
      data: stats
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    })
  }
})

router.get('/recipes/pending', async (req: Request, res: Response): Promise<void> => {
  try {
    const pendingRecipes = db.find<any>('recipes', r => r.status === 'pending')
    res.status(200).json({
      success: true,
      data: pendingRecipes
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取待审核食谱失败'
    })
  }
})

router.post('/recipes/:id/review', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { status, reviewComment } = req.body

    const existing = db.getRecipeById(id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '食谱不存在'
      })
      return
    }

    const validStatuses: string[] = ['approved', 'rejected', 'pending', 'offline']
    if (!validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: '无效的状态值'
      })
      return
    }

    const updated = db.update<any>('recipes', id, {
      status,
      ...(reviewComment !== undefined ? { reviewComment } : {})
    })

    if (status === 'rejected') {
      const notification: any = {
        title: '食谱审核未通过',
        content: `您的食谱「${existing.name}」未通过审核${reviewComment ? `，原因：${reviewComment}` : ''}`,
        type: 'warning',
        petId: null,
        read: false,
        createdAt: new Date().toISOString()
      }
      db.insert('notifications', notification)
    } else if (status === 'approved') {
      const notification: any = {
        title: '食谱审核通过',
        content: `恭喜！您的食谱「${existing.name}」已通过审核，正式上线`,
        type: 'success',
        petId: null,
        read: false,
        createdAt: new Date().toISOString()
      }
      db.insert('notifications', notification)
    }

    res.status(200).json({
      success: true,
      data: updated,
      message: '食谱审核完成'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '食谱审核失败'
    })
  }
})

router.get('/notifications', async (req: Request, res: Response): Promise<void> => {
  try {
    const { unreadOnly } = req.query
    let notifications = db.find<any>('notifications')

    if (unreadOnly === 'true') {
      notifications = notifications.filter(n => !n.read)
    }

    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    res.status(200).json({
      success: true,
      data: notifications
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取通知列表失败'
    })
  }
})

router.put('/notifications/:id/read', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const existing = db.findById<any>('notifications', id)

    if (!existing) {
      res.status(404).json({
        success: false,
        message: '通知不存在'
      })
      return
    }

    const updated = db.update<any>('notifications', id, { read: true })
    res.status(200).json({
      success: true,
      data: updated,
      message: '通知已标记为已读'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '标记通知已读失败'
    })
  }
})

router.put('/notifications/read-all', async (req: Request, res: Response): Promise<void> => {
  try {
    const unreadNotifications = db.find<any>('notifications', n => !n.read)
    let updatedCount = 0

    for (const notif of unreadNotifications) {
      const result = db.update<any>('notifications', notif.id, { read: true })
      if (result) updatedCount++
    }

    res.status(200).json({
      success: true,
      data: { updatedCount },
      message: `已全部标记为已读，共 ${updatedCount} 条`
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '批量标记已读失败'
    })
  }
})

export default router
