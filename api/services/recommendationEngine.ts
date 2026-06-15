import db from '../db/database.js'
import {
  calculateNutritionStandardById,
  scaleNutrition,
  sumNutrition,
  getRecipeNutrition
} from './nutritionAlgorithm.js'
import { checkCompatibility } from './validationService.js'
import type {
  Pet,
  Recipe,
  Nutrition,
  NutritionStandard,
  MealType,
  RecommendedMeal,
  DailyRecommendation,
  Species
} from '../../shared/index.js'

const MEAL_PORTIONS: Record<MealType, number> = {
  breakfast: 0.30,
  lunch: 0.40,
  dinner: 0.30,
  snack: 0
}

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner']

const getApprovedRecipes = (): any[] => {
  return db.find<any>('recipes', (r: any) => r.status === 'approved')
}

const getFilteredRecipes = (pet: any): any[] => {
  const allApproved = getApprovedRecipes()

  return allApproved.filter(recipe => {
    const suitableSpecies: Species[] = recipe.suitableSpecies || recipe.suitableFor || []
    if (!suitableSpecies.includes(pet.species as Species)) return false

    const issues = checkCompatibility(recipe.ingredients, pet.species, pet.allergies)
    return issues.length === 0
  })
}

const getRecipesByMealType = (recipes: any[], mealType: MealType): any[] => {
  const filtered = recipes.filter(r => r.mealType === mealType)
  if (filtered.length > 0) return filtered
  return recipes.filter(r => r.mealType === 'snack' || !r.mealType)
}

const calculateMealTarget = (
  standard: NutritionStandard,
  mealType: MealType
): Nutrition => {
  const portion = MEAL_PORTIONS[mealType]
  const midValue = (range: [number, number]): number => (range[0] + range[1]) / 2

  return {
    calories: Math.round(midValue(standard.calories) * portion),
    protein: Math.round(midValue(standard.protein) * portion * 10) / 10,
    fat: Math.round(midValue(standard.fat) * portion * 10) / 10,
    carbs: Math.round(midValue(standard.carbs) * portion * 10) / 10,
    fiber: Math.round(midValue(standard.fiber) * portion * 10) / 10
  }
}

const calculateNutritionScore = (actual: Nutrition, target: Nutrition): number => {
  const keys: (keyof Nutrition)[] = ['calories', 'protein', 'fat', 'carbs', 'fiber']
  const weights = [0.35, 0.25, 0.2, 0.1, 0.1]

  let totalScore = 0
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const weight = weights[i]
    const t = target[key]
    if (t <= 0) {
      totalScore += weight * (actual[key] <= 0 ? 1 : 0.5)
      continue
    }
    const ratio = actual[key] / t
    const deviation = Math.abs(ratio - 1)
    const score = Math.max(0, 1 - deviation * 2)
    totalScore += weight * score
  }

  return totalScore
}

const findBestPortion = (recipe: any, target: Nutrition): { portion: number; score: number } => {
  const recipeNutr = getRecipeNutrition(recipe)
  let bestPortion = 1
  let bestScore = -Infinity

  for (let p = 0.3; p <= 2.5; p += 0.05) {
    const scaled = scaleNutrition(recipeNutr, p)
    const score = calculateNutritionScore(scaled, target)
    if (score > bestScore) {
      bestScore = score
      bestPortion = Math.round(p * 100) / 100
    }
  }

  return { portion: bestPortion, score: bestScore }
}

const selectBestMeal = (
  recipes: any[],
  target: Nutrition,
  usedRecipeIds: Set<string>
): RecommendedMeal | null => {
  let availableRecipes = recipes.filter(r => !usedRecipeIds.has(r.id))
  if (availableRecipes.length === 0) {
    if (recipes.length === 0) return null
    availableRecipes = recipes
  }

  let best: RecommendedMeal | null = null
  let bestScore = -Infinity

  for (const recipe of availableRecipes) {
    const { portion, score } = findBestPortion(recipe, target)
    if (score > bestScore) {
      bestScore = score
      best = {
        recipe,
        portion,
        mealType: recipe.mealType || 'breakfast'
      }
    }
  }

  return best
}

const getMealTotalAmount = (meal: RecommendedMeal): number => {
  const ingredients = meal.recipe.ingredients || []
  return ingredients.reduce((sum: number, ing: any) => sum + (ing.amount || 0), 0) * meal.portion
}

const generateDailyRecommendation = (petId: string): DailyRecommendation | null => {
  const pet = db.findById<any>('pets', petId)
  if (!pet) return null

  const standard = calculateNutritionStandardById(petId)
  if (!standard) return null

  const filteredRecipes = getFilteredRecipes(pet)
  if (filteredRecipes.length === 0) return null

  const usedRecipeIds = new Set<string>()
  const meals: { breakfast?: RecommendedMeal; lunch?: RecommendedMeal; dinner?: RecommendedMeal } = {}

  for (const mealType of MEAL_TYPES) {
    const mealRecipes = getRecipesByMealType(filteredRecipes, mealType)
    const target = calculateMealTarget(standard, mealType)
    const selected = selectBestMeal(mealRecipes, target, usedRecipeIds)

    if (selected) {
      meals[mealType] = { ...selected, mealType }
      usedRecipeIds.add(selected.recipe.id)
    }
  }

  if (!meals.breakfast || !meals.lunch || !meals.dinner) {
    return null
  }

  const mealNutritions: Nutrition[] = []
  for (const mealType of MEAL_TYPES) {
    const meal = meals[mealType]!
    const recipeNutr = getRecipeNutrition(meal.recipe)
    const scaled = scaleNutrition(recipeNutr, meal.portion)
    mealNutritions.push(scaled)
  }

  let totalNutrition = sumNutrition(mealNutritions)

  const totalAmount =
    getMealTotalAmount(meals.breakfast) +
    getMealTotalAmount(meals.lunch) +
    getMealTotalAmount(meals.dinner)

  if (totalAmount < 50 && totalAmount > 0) {
    const scaleFactor = Math.max(1, 50 / totalAmount)
    meals.breakfast.portion = Math.round(meals.breakfast.portion * scaleFactor * 100) / 100
    meals.lunch.portion = Math.round(meals.lunch.portion * scaleFactor * 100) / 100
    meals.dinner.portion = Math.round(meals.dinner.portion * scaleFactor * 100) / 100

    const adjustedNutritions: Nutrition[] = []
    for (const mealType of MEAL_TYPES) {
      const meal = meals[mealType]!
      const recipeNutr = getRecipeNutrition(meal.recipe)
      adjustedNutritions.push(scaleNutrition(recipeNutr, meal.portion))
    }
    totalNutrition = sumNutrition(adjustedNutritions)
  }

  return {
    petId,
    date: new Date().toISOString().split('T')[0],
    meals: {
      breakfast: meals.breakfast,
      lunch: meals.lunch,
      dinner: meals.dinner
    },
    totalNutrition,
    standard
  }
}

const getAlternativeRecipes = (
  petId: string,
  mealType: MealType,
  excludeRecipeId?: string,
  limit: number = 3
): RecommendedMeal[] => {
  const pet = db.findById<any>('pets', petId)
  if (!pet) return []

  const standard = calculateNutritionStandardById(petId)
  if (!standard) return []

  const filteredRecipes = getFilteredRecipes(pet).filter(r => r.id !== excludeRecipeId)
  const mealRecipes = getRecipesByMealType(filteredRecipes, mealType)
  const recipes = mealRecipes.length > 0 ? mealRecipes : filteredRecipes

  const target = calculateMealTarget(standard, mealType)
  const results: { meal: RecommendedMeal; score: number }[] = []

  for (const recipe of recipes) {
    const { portion, score } = findBestPortion(recipe, target)
    results.push({
      meal: { recipe, portion, mealType },
      score
    })
  }

  results.sort((a, b) => b.score - a.score)
  return results.slice(0, limit).map(r => r.meal)
}

const recommendRecipesForSpecies = (
  species: Species,
  limit: number = 10
): any[] => {
  const recipes = getApprovedRecipes().filter(
    (r: any) => {
      const suitable = r.suitableSpecies || r.suitableFor || []
      return suitable.includes(species) && r.mealType !== 'snack'
    }
  )

  return recipes.slice(0, limit)
}

export {
  generateDailyRecommendation,
  getAlternativeRecipes,
  recommendRecipesForSpecies,
  getFilteredRecipes,
  calculateMealTarget,
  calculateNutritionScore,
  findBestPortion
}
