import db from '../db/database.js'
import {
  calculateNutritionStandardById,
  getRecipeNutrition,
  scaleNutrition,
  sumNutrition
} from '../services/nutritionAlgorithm.js'
import type {
  Nutrition,
  NutritionStandard,
  SystemNotification
} from '../../shared/index.js'

const NUTRITION_KEYS: (keyof Nutrition)[] = ['calories', 'protein', 'fat', 'carbs', 'fiber']

const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0]
}

const getFeedingRecordsInRange = (petId: string, start: Date, end: Date): any[] => {
  const allRecords = db.getFeedingRecordsByPetId(petId)
  return allRecords.filter((r: any) => {
    const feedTime = new Date(r.feedingTime || r.scheduledTime || r.createdAt)
    return feedTime >= start && feedTime <= end
  })
}

const calculateRecordNutrition = (record: any): Nutrition => {
  const actualAmount = record.actualAmount ?? record.amount ?? record.plannedAmount ?? 0

  if (actualAmount <= 0) {
    return { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
  }

  if (record.recipeId) {
    const recipe = db.getRecipeById(record.recipeId)
    if (recipe) {
      const recipeNutrition = getRecipeNutrition(recipe)
      const totalRecipeAmount = (recipe.ingredients || []).reduce(
        (sum: number, ing: any) => sum + (ing.amount || 0),
        0
      )
      if (totalRecipeAmount > 0) {
        const factor = actualAmount / totalRecipeAmount
        return scaleNutrition(recipeNutrition, factor)
      }
    }
  }

  if (record.ingredients && Array.isArray(record.ingredients) && record.ingredients.length > 0) {
    const nutritions: Nutrition[] = []
    for (const ing of record.ingredients) {
      const ingredient = db.getIngredientById(ing.ingredientId)
      if (!ingredient) continue
      const factor = (ing.amount || 0) / 100
      const fiber = ingredient.nutrition?.fiber ?? 0
      nutritions.push({
        protein: (ingredient.nutrition?.protein ?? 0) * factor,
        fat: (ingredient.nutrition?.fat ?? 0) * factor,
        carbs: (ingredient.nutrition?.carbs ?? 0) * factor,
        calories: (ingredient.nutrition?.calories ?? 0) * factor,
        fiber: fiber * factor
      })
    }
    return sumNutrition(nutritions)
  }

  return { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
}

const calculateAchievementRate = (actual: Nutrition, standard: NutritionStandard): Record<keyof Nutrition, number> => {
  const result: Record<keyof Nutrition, number> = {
    calories: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
    fiber: 0
  }

  for (const key of NUTRITION_KEYS) {
    const [min, max] = standard[key]
    const mid = (min + max) / 2
    result[key] = mid > 0 ? Math.round((actual[key] / mid) * 10000) / 100 : 0
  }

  return result
}

const getOverallAchievementRate = (achievement: Record<keyof Nutrition, number>): number => {
  const values = Object.values(achievement)
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

const calculateDailyAchievement = (
  petId: string,
  date: Date,
  standard: NutritionStandard
): { rate: number; achievement: Record<keyof Nutrition, number>; hasRecords: boolean } => {
  const dayStart = new Date(date)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(date)
  dayEnd.setHours(23, 59, 59, 999)

  const records = getFeedingRecordsInRange(petId, dayStart, dayEnd)
  const dailyNutrition: Nutrition = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }

  for (const record of records) {
    const nutrition = calculateRecordNutrition(record)
    dailyNutrition.calories += nutrition.calories
    dailyNutrition.protein += nutrition.protein
    dailyNutrition.fat += nutrition.fat
    dailyNutrition.carbs += nutrition.carbs
    dailyNutrition.fiber += nutrition.fiber
  }

  const achievement = calculateAchievementRate(dailyNutrition, standard)
  const rate = getOverallAchievementRate(achievement)
  const hasRecords = records.length > 0

  return { rate, achievement, hasRecords }
}

const generateNotificationContent = (
  petName: string,
  avgRate: number,
  dailyRates: number[],
  averageAchievement: Record<keyof Nutrition, number>,
  standard: NutritionStandard
): { title: string; content: string } => {
  const nutrientNames: Record<keyof Nutrition, string> = {
    calories: '热量',
    protein: '蛋白质',
    fat: '脂肪',
    carbs: '碳水化合物',
    fiber: '膳食纤维'
  }

  const lowNutrients: string[] = []
  for (const key of NUTRITION_KEYS) {
    if (averageAchievement[key] < 70) {
      lowNutrients.push(nutrientNames[key])
    }
  }

  const suggestions: string[] = []

  if (averageAchievement.protein < 75) {
    suggestions.push('增加蛋白摄入')
  }

  if (averageAchievement.calories < 75) {
    suggestions.push('调整喂食分量，适当增加')
  } else if (averageAchievement.calories > 125) {
    suggestions.push('调整喂食分量，适当减少')
  }

  suggestions.push('更换为更适合的营养配方食谱')

  if (averageAchievement.fat < 70) {
    suggestions.push('添加鱼油或卵磷脂补充脂肪')
  }

  if (averageAchievement.fiber < 60) {
    suggestions.push('增加蔬菜水果等高纤维食材')
  }

  const title = `⚠️ ${petName} 连续3天营养不达标提醒`

  let content = `检测到 ${petName} 最近3天的营养达标率均值仅为 ${avgRate.toFixed(1)}%\n`
  content += `（${dailyRates.map(r => r.toFixed(1) + '%').join(' → ')}）\n\n`

  if (lowNutrients.length > 0) {
    content += `主要不足营养素：${lowNutrients.join('、')}\n\n`
  }

  content += `建议调整方案：\n`
  suggestions.slice(0, 4).forEach((s, i) => {
    content += `${i + 1}. ${s}\n`
  })

  content += `\n请及时查看周报告了解详细数据，持续不达标可能影响毛孩子的健康成长。`

  return { title, content }
}

const checkExistingWarning = (petId: string, days: number = 1): boolean => {
  const notifications = db.find<any>('notifications', (n: any) => {
    if (n.petId !== petId) return false
    if (n.type !== 'warning') return false

    const createdAt = new Date(n.createdAt)
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    return createdAt >= cutoff
  })

  return notifications.length > 0
}

const createWarningNotification = (
  petId: string,
  petName: string,
  avgRate: number,
  dailyRates: number[],
  averageAchievement: Record<keyof Nutrition, number>,
  standard: NutritionStandard
): SystemNotification | null => {
  if (checkExistingWarning(petId, 1)) {
    return null
  }

  const { title, content } = generateNotificationContent(
    petName,
    avgRate,
    dailyRates,
    averageAchievement,
    standard
  )

  const notification = db.insert<any>('notifications', {
    title,
    content,
    type: 'warning',
    petId,
    read: false,
    createdAt: new Date().toISOString()
  })

  return {
    id: notification.id,
    petId: notification.petId,
    type: notification.type,
    title: notification.title,
    content: notification.content,
    read: notification.read,
    createdAt: notification.createdAt
  }
}

const runDailyCheck = (): {
  checkedPets: number
  warningsCreated: number
  details: Array<{
    petId: string
    petName: string
    dailyRates: number[]
    avgRate: number
    warningCreated: boolean
  }>
} => {
  const pets = db.getAllPets()
  const details: Array<{
    petId: string
    petName: string
    dailyRates: number[]
    avgRate: number
    warningCreated: boolean
  }> = []

  let warningsCreated = 0

  for (const pet of pets) {
    const standard = calculateNutritionStandardById(pet.id)
    if (!standard) continue

    const dailyRates: number[] = []
    const dailyAchievements: Record<keyof Nutrition, number>[] = []
    let hasRecordsDays = 0

    for (let i = 2; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const result = calculateDailyAchievement(pet.id, date, standard)
      dailyRates.push(result.rate)
      dailyAchievements.push(result.achievement)
      if (result.hasRecords) hasRecordsDays++
    }

    if (hasRecordsDays < 2) {
      details.push({
        petId: pet.id,
        petName: pet.name,
        dailyRates,
        avgRate: 0,
        warningCreated: false
      })
      continue
    }

    const validRates = dailyRates.filter(r => r > 0)
    if (validRates.length === 0) {
      details.push({
        petId: pet.id,
        petName: pet.name,
        dailyRates,
        avgRate: 0,
        warningCreated: false
      })
      continue
    }

    const avgRate = validRates.reduce((s, r) => s + r, 0) / validRates.length

    const isConsecutiveLow =
      dailyRates.filter(r => r < 70).length >= 3 ||
      (dailyRates[0] < 70 && dailyRates[1] < 70 && dailyRates[2] < 70)

    let warningCreated = false

    if (isConsecutiveLow && avgRate < 70) {
      const averageAchievement: Record<keyof Nutrition, number> = {
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        fiber: 0
      }

      for (const key of NUTRITION_KEYS) {
        const sum = dailyAchievements.reduce((s, a) => s + a[key], 0)
        averageAchievement[key] = sum / dailyAchievements.length
      }

      const notification = createWarningNotification(
        pet.id,
        pet.name,
        avgRate,
        dailyRates,
        averageAchievement,
        standard
      )

      if (notification) {
        warningsCreated++
        warningCreated = true
      }
    }

    details.push({
      petId: pet.id,
      petName: pet.name,
      dailyRates,
      avgRate: Math.round(avgRate * 100) / 100,
      warningCreated
    })
  }

  return {
    checkedPets: pets.length,
    warningsCreated,
    details
  }
}

export {
  runDailyCheck,
  calculateDailyAchievement,
  getOverallAchievementRate
}
