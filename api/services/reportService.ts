import db from '../db/database.js'
import {
  calculateNutritionStandardById,
  getRecipeNutrition,
  scaleNutrition,
  sumNutrition
} from './nutritionAlgorithm.js'
import type {
  Pet,
  Nutrition,
  NutritionStandard,
  DailyNutritionData,
  WeeklyReport
} from '../../shared/index.js'

const NUTRITION_KEYS: (keyof Nutrition)[] = ['calories', 'protein', 'fat', 'carbs', 'fiber']

const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0]
}

const getDateRange = (days: number): { start: Date; end: Date; dates: string[] } => {
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  const start = new Date()
  start.setDate(start.getDate() - days + 1)
  start.setHours(0, 0, 0, 0)

  const dates: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dates.push(formatDateKey(d))
  }

  return { start, end, dates }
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

const calculateAchievementRate = (actual: Nutrition, standard: NutritionStandard): DailyNutritionData['achievementRate'] => {
  const result: DailyNutritionData['achievementRate'] = {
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

const getOverallAchievementRate = (achievement: DailyNutritionData['achievementRate']): number => {
  const values = Object.values(achievement)
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

const generateWarnings = (
  dailyData: DailyNutritionData[],
  averageAchievementRate: WeeklyReport['averageAchievementRate']
): string[] => {
  const warnings: string[] = []

  let consecutiveLowDays = 0
  const lowDays: string[] = []
  for (const data of dailyData) {
    const overall = getOverallAchievementRate(data.achievementRate)
    if (overall < 70) {
      consecutiveLowDays++
      lowDays.push(data.date)
    } else {
      consecutiveLowDays = 0
    }
  }

  if (consecutiveLowDays >= 3) {
    warnings.push(`⚠️ 连续 ${consecutiveLowDays} 天营养达标率低于70%，建议及时调整喂养方案`)
  } else if (lowDays.length >= 2) {
    warnings.push(`⚠️ 本周有 ${lowDays.length} 天营养达标率不足70%（${lowDays.join('、')}），请关注`)
  }

  const lowNutrients: string[] = []
  const highNutrients: string[] = []
  const nutrientNames: Record<keyof Nutrition, string> = {
    calories: '热量',
    protein: '蛋白质',
    fat: '脂肪',
    carbs: '碳水化合物',
    fiber: '膳食纤维'
  }

  for (const key of NUTRITION_KEYS) {
    const rate = averageAchievementRate[key]
    if (rate < 70) {
      lowNutrients.push(nutrientNames[key])
    } else if (rate > 130) {
      highNutrients.push(nutrientNames[key])
    }
  }

  if (lowNutrients.length > 0) {
    warnings.push(`⚠️ ${lowNutrients.join('、')} 摄入不足，平均达标率仅为 70% 以下`)
  }

  if (highNutrients.length > 0) {
    warnings.push(`⚠️ ${highNutrients.join('、')} 摄入过量，可能存在健康风险`)
  }

  const variance: Record<keyof Nutrition, number[]> = {
    calories: [],
    protein: [],
    fat: [],
    carbs: [],
    fiber: []
  }

  for (const data of dailyData) {
    for (const key of NUTRITION_KEYS) {
      variance[key].push(data.achievementRate[key])
    }
  }

  for (const key of NUTRITION_KEYS) {
    const values = variance[key].filter(v => v > 0)
    if (values.length < 2) continue
    const avg = values.reduce((s, v) => s + v, 0) / values.length
    const stdDev = Math.sqrt(
      values.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / values.length
    )
    if (stdDev > 35) {
      warnings.push(`⚠️ ${nutrientNames[key]} 每日摄入量波动较大，建议保持稳定`)
    }
  }

  return warnings
}

const generateSuggestions = (
  averageAchievementRate: WeeklyReport['averageAchievementRate'],
  warnings: string[],
  standard: NutritionStandard
): string[] => {
  const suggestions: string[] = []

  const nutrientNames: Record<keyof Nutrition, string> = {
    calories: '热量',
    protein: '蛋白质',
    fat: '脂肪',
    carbs: '碳水化合物',
    fiber: '膳食纤维'
  }

  if (averageAchievementRate.protein < 75) {
    const [, max] = standard.protein
    suggestions.push(
      `建议增加蛋白质摄入，可选择鸡胸肉、三文鱼、牛肉等高蛋白食材，每日目标量约 ${Math.round(max * 0.9)}g`
    )
    suggestions.push('考虑更换为高蛋白配方食谱，或在现有餐食中添加蛋白类辅食')
  }

  if (averageAchievementRate.calories < 75) {
    suggestions.push('整体热量摄入不足，建议适当增加每餐分量，或增加每日餐次')
  } else if (averageAchievementRate.calories > 125) {
    suggestions.push('热量摄入偏高，建议适当减少每餐分量，避免长期热量超标导致肥胖')
  }

  if (averageAchievementRate.fat < 70) {
    suggestions.push('脂肪摄入偏低，可添加鱼油、卵磷脂等健康脂肪补充剂，美毛护肤')
  } else if (averageAchievementRate.fat > 130) {
    suggestions.push('脂肪摄入过高，建议减少高脂食材，选择低脂蛋白如鸡胸肉')
  }

  if (averageAchievementRate.carbs < 60) {
    suggestions.push('碳水化合物摄入不足，可增加糙米、燕麦、红薯等优质碳水来源')
  }

  if (averageAchievementRate.fiber < 60) {
    suggestions.push('膳食纤维摄入不足，建议添加南瓜、西兰花、胡萝卜等蔬菜')
  }

  if (warnings.some(w => w.includes('连续') || w.includes('波动较大'))) {
    suggestions.push('建立规律的喂养时间表，尽量固定每日餐次和分量')
    suggestions.push('记录每次喂养的实际摄入量，便于分析和调整喂养方案')
  }

  if (suggestions.length === 0) {
    suggestions.push('继续保持当前的喂养方案，营养摄入整体良好')
    suggestions.push('定期监测体重变化，根据体重情况适当调整喂养量')
  }

  return suggestions.slice(0, 5)
}

const getOverallStatus = (averageAchievementRate: WeeklyReport['averageAchievementRate'], warnings: string[]): WeeklyReport['overallStatus'] => {
  const rates = Object.values(averageAchievementRate)
  const avg = rates.reduce((s, v) => s + v, 0) / rates.length

  const hasSeriousWarning = warnings.some(w => w.includes('连续') || w.includes('摄入过量'))

  if (avg >= 90 && !hasSeriousWarning) return 'excellent'
  if (avg >= 80 && warnings.length <= 1) return 'good'
  if (avg >= 65) return 'normal'
  return 'poor'
}

const generateReportId = (): string => {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 8)
  return `rpt_${timestamp}_${random}`
}

const getWeeklyReport = (petId: string): WeeklyReport | null => {
  const pet = db.findById<any>('pets', petId)
  if (!pet) return null

  const standard = calculateNutritionStandardById(petId)
  if (!standard) return null

  const { start, end, dates } = getDateRange(7)
  const records = getFeedingRecordsInRange(petId, start, end)

  const dailyMap: Record<string, Nutrition> = {}
  const dailyRecordCount: Record<string, number> = {}
  const dailyCompletedCount: Record<string, number> = {}

  for (const date of dates) {
    dailyMap[date] = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
    dailyRecordCount[date] = 0
    dailyCompletedCount[date] = 0
  }

  for (const record of records) {
    const feedDate = formatDateKey(new Date(record.feedingTime || record.scheduledTime || record.createdAt))
    if (!dailyMap[feedDate]) continue

    const nutrition = calculateRecordNutrition(record)
    dailyMap[feedDate] = sumNutrition([dailyMap[feedDate], nutrition])
    dailyRecordCount[feedDate]++

    const isCompleted = record.completed !== false && (record.actualAmount ?? record.amount ?? 0) > 0
    if (isCompleted) {
      dailyCompletedCount[feedDate]++
    }
  }

  const dailyData: DailyNutritionData[] = dates.map(date => ({
    date,
    actual: dailyMap[date],
    standard,
    achievementRate: calculateAchievementRate(dailyMap[date], standard)
  }))

  const weeklyTotal = sumNutrition(dailyData.map(d => d.actual))
  const feedingRecordsCount = records.length
  const completedRecordsCount = records.filter(
    (r: any) => r.completed !== false && (r.actualAmount ?? r.amount ?? 0) > 0
  ).length
  const completionRate = feedingRecordsCount > 0 ? Math.round((completedRecordsCount / feedingRecordsCount) * 10000) / 100 : 0

  const averageAchievementRate: WeeklyReport['averageAchievementRate'] = {
    calories: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
    fiber: 0
  }

  const validDays = dailyData.filter(d => {
    const overall = getOverallAchievementRate(d.achievementRate)
    return overall > 0
  })

  if (validDays.length > 0) {
    for (const key of NUTRITION_KEYS) {
      const sum = validDays.reduce((s, d) => s + d.achievementRate[key], 0)
      averageAchievementRate[key] = Math.round((sum / validDays.length) * 100) / 100
    }
  }

  const warnings = generateWarnings(dailyData, averageAchievementRate)
  const suggestions = generateSuggestions(averageAchievementRate, warnings, standard)
  const overallStatus = getOverallStatus(averageAchievementRate, warnings)

  return {
    id: generateReportId(),
    petId,
    petName: pet.name || '',
    startDate: formatDateKey(start),
    endDate: formatDateKey(end),
    generatedAt: new Date().toISOString(),
    dailyData,
    averageAchievementRate,
    feedingRecordsCount,
    completedRecordsCount,
    completionRate,
    warnings,
    suggestions,
    overallStatus,
    standard,
    weeklyTotal
  }
}

const calculateDailyAchievement = (petId: string, date: Date): { rate: number; achievement: DailyNutritionData['achievementRate']; standard: NutritionStandard } | null => {
  const standard = calculateNutritionStandardById(petId)
  if (!standard) return null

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

  return { rate, achievement, standard }
}

export {
  getWeeklyReport,
  calculateDailyAchievement,
  getOverallAchievementRate
}
