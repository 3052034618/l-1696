import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import {
  calculateNutritionStandardById,
  sumNutrition,
  getRecipeNutrition,
  checkNutritionMatch
} from '../services/nutritionAlgorithm.js'
import type {
  Pet,
  WeeklyReport,
  DailyNutritionData,
  Nutrition,
  NutritionStandard
} from '../../shared/index.js'

const router = Router()

function getDateKey(dateStr: string): string {
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getPast7DaysDates(): string[] {
  const dates: string[] = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    dates.push(getDateKey(d.toISOString()))
  }
  return dates
}

function calculateRecordNutrition(record: any): Nutrition {
  if (record.recipeId) {
    const recipe = db.getRecipeById(record.recipeId)
    if (recipe) {
      const recipeNutr = getRecipeNutrition(recipe)
      const factor = (record.amount || record.plannedAmount || 100) / 100
      return {
        calories: Math.round(recipeNutr.calories * factor),
        protein: Math.round(recipeNutr.protein * factor * 10) / 10,
        fat: Math.round(recipeNutr.fat * factor * 10) / 10,
        carbs: Math.round(recipeNutr.carbs * factor * 10) / 10,
        fiber: Math.round(recipeNutr.fiber * factor * 10) / 10
      }
    }
  }

  if (record.ingredients && Array.isArray(record.ingredients)) {
    const total: Nutrition = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
    for (const ing of record.ingredients) {
      const ingredient = db.getIngredientById(ing.ingredientId)
      if (ingredient) {
        const factor = (ing.amount || 0) / 100
        total.calories += ingredient.nutrition.calories * factor
        total.protein += ingredient.nutrition.protein * factor
        total.fat += ingredient.nutrition.fat * factor
        total.carbs += ingredient.nutrition.carbs * factor
        total.fiber += ingredient.nutrition.fiber * factor
      }
    }
    return {
      calories: Math.round(total.calories),
      protein: Math.round(total.protein * 10) / 10,
      fat: Math.round(total.fat * 10) / 10,
      carbs: Math.round(total.carbs * 10) / 10,
      fiber: Math.round(total.fiber * 10) / 10
    }
  }

  return { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
}

router.get('/weekly/:petId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { petId } = req.params

    const pet = db.getPetById(petId)
    if (!pet) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }

    const standard = calculateNutritionStandardById(petId)
    if (!standard) {
      res.status(400).json({
        success: false,
        message: '无法计算营养标准'
      })
      return
    }

    const past7Days = getPast7DaysDates()
    const startDate = past7Days[0]
    const endDate = past7Days[past7Days.length - 1]

    const allRecords = db.getFeedingRecordsByPetId(petId)
    const weeklyRecords = allRecords.filter(r => {
      const dateKey = getDateKey(r.feedingTime || r.createdAt)
      return past7Days.includes(dateKey)
    })

    const dailyNutritionMap: Record<string, Nutrition> = {}
    const dailyRecordCount: Record<string, number> = {}
    const dailyCompletedCount: Record<string, number> = {}

    for (const date of past7Days) {
      dailyNutritionMap[date] = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
      dailyRecordCount[date] = 0
      dailyCompletedCount[date] = 0
    }

    for (const record of weeklyRecords) {
      const dateKey = getDateKey(record.feedingTime || record.createdAt)
      if (!dailyNutritionMap[dateKey]) continue

      const nutrition = calculateRecordNutrition(record)
      dailyNutritionMap[dateKey].calories += nutrition.calories
      dailyNutritionMap[dateKey].protein += nutrition.protein
      dailyNutritionMap[dateKey].fat += nutrition.fat
      dailyNutritionMap[dateKey].carbs += nutrition.carbs
      dailyNutritionMap[dateKey].fiber += nutrition.fiber
      dailyRecordCount[dateKey]++
      if (record.completed) dailyCompletedCount[dateKey]++
    }

    const dailyData: DailyNutritionData[] = past7Days.map(date => {
      const actual = dailyNutritionMap[date]
      const matchResult = checkNutritionMatch(actual, standard)
      return {
        date,
        actual,
        standard,
        achievementRate: {
          calories: Math.round(matchResult.calories.ratio * 100),
          protein: Math.round(matchResult.protein.ratio * 100),
          fat: Math.round(matchResult.fat.ratio * 100),
          carbs: Math.round(matchResult.carbs.ratio * 100),
          fiber: Math.round(matchResult.fiber.ratio * 100)
        }
      }
    })

    const weeklyTotal = sumNutrition(past7Days.map(d => dailyNutritionMap[d]))
    const feedingRecordsCount = weeklyRecords.length
    const completedRecordsCount = weeklyRecords.filter(r => r.completed).length
    const completionRate = feedingRecordsCount > 0 ? Math.round((completedRecordsCount / feedingRecordsCount) * 100) : 0

    const totalDays = dailyData.length
    const averageAchievementRate = {
      calories: Math.round(dailyData.reduce((s, d) => s + d.achievementRate.calories, 0) / totalDays),
      protein: Math.round(dailyData.reduce((s, d) => s + d.achievementRate.protein, 0) / totalDays),
      fat: Math.round(dailyData.reduce((s, d) => s + d.achievementRate.fat, 0) / totalDays),
      carbs: Math.round(dailyData.reduce((s, d) => s + d.achievementRate.carbs, 0) / totalDays),
      fiber: Math.round(dailyData.reduce((s, d) => s + d.achievementRate.fiber, 0) / totalDays)
    }

    const warnings: string[] = []
    const suggestions: string[] = []

    const lowCalorieDays = dailyData.filter(d => d.achievementRate.calories < 70).length
    const highCalorieDays = dailyData.filter(d => d.achievementRate.calories > 130).length
    const lowProteinDays = dailyData.filter(d => d.achievementRate.protein < 70).length

    if (lowCalorieDays >= 3) {
      warnings.push(`本周有 ${lowCalorieDays} 天热量摄入不足70%，请注意增加喂食量`)
    }
    if (highCalorieDays >= 3) {
      warnings.push(`本周有 ${highCalorieDays} 天热量摄入超过130%，请注意控制食量`)
    }
    if (lowProteinDays >= 2) {
      suggestions.push('蛋白质摄入偏低，建议增加鸡胸肉、鱼肉等高蛋白食材')
    }

    if (completionRate < 80) {
      warnings.push(`本周喂养完成率仅 ${completionRate}%，建议按时喂养`)
    } else if (completionRate >= 95) {
      suggestions.push('喂养习惯非常好，继续保持！')
    }

    const overallAvg = (
      averageAchievementRate.calories +
      averageAchievementRate.protein +
      averageAchievementRate.fat +
      averageAchievementRate.carbs +
      averageAchievementRate.fiber
    ) / 5

    let overallStatus: 'excellent' | 'good' | 'normal' | 'poor' = 'normal'
    if (overallAvg >= 90 && completionRate >= 90) overallStatus = 'excellent'
    else if (overallAvg >= 75 && completionRate >= 75) overallStatus = 'good'
    else if (overallAvg >= 50) overallStatus = 'normal'
    else overallStatus = 'poor'

    if (overallStatus === 'excellent') {
      suggestions.push('本周营养状况优秀，毛孩子非常健康！')
    } else if (overallStatus === 'good') {
      suggestions.push('营养状况良好，可根据建议进一步优化')
    } else if (overallStatus === 'poor') {
      warnings.push('营养状况需改善，建议调整饮食方案')
    }

    const report: WeeklyReport = {
      id: `report_${petId}_${Date.now()}`,
      petId,
      petName: pet.name,
      startDate,
      endDate,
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

    res.status(200).json({
      success: true,
      data: report
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '生成周报失败'
    })
  }
})

export default router
