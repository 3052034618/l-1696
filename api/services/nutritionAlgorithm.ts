import db from '../db/database.js'
import type {
  Pet,
  Nutrition,
  NutritionStandard,
  AgeGroup,
  Species,
  Ingredient,
  RecipeIngredient
} from '../../shared/index.js'

const calculatePetAge = (birthday: string): number => {
  const birth = new Date(birthday)
  const now = new Date()
  let years = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    years--
  }
  return Math.max(1, years)
}

const calculateRER = (weightKg: number): number => {
  if (weightKg <= 0) return 0
  return 70 * Math.pow(weightKg, 0.75)
}

const getAgeGroup = (age: number, species: Species): AgeGroup => {
  if (species === 'cat') {
    if (age < 1) return 'juvenile'
    if (age >= 10) return 'senior'
    return 'adult'
  }
  if (species === 'dog') {
    if (age < 1) return 'juvenile'
    if (age >= 8) return 'senior'
    return 'adult'
  }
  if (age < 1) return 'juvenile'
  if (age >= 8) return 'senior'
  return 'adult'
}

const getAgeCoefficient = (ageGroup: AgeGroup): number => {
  switch (ageGroup) {
    case 'juvenile':
      return 3.0
    case 'senior':
      return 1.4
    case 'adult':
    default:
      return 1.6
  }
}

const calculateDER = (rer: number, ageGroup: AgeGroup): number => {
  const coefficient = getAgeCoefficient(ageGroup)
  return rer * coefficient
}

const getActivityMultiplier = (activityLevel?: string): number => {
  switch (activityLevel) {
    case 'low':
      return 0.9
    case 'high':
      return 1.2
    case 'moderate':
    default:
      return 1.0
  }
}

const calculateProteinRange = (der: number): [number, number] => {
  const min = (der * 0.22) / 4
  const max = (der * 0.30) / 4
  return [Math.round(min * 10) / 10, Math.round(max * 10) / 10]
}

const calculateFatRange = (der: number): [number, number] => {
  const min = (der * 0.15) / 9
  const max = (der * 0.25) / 9
  return [Math.round(min * 10) / 10, Math.round(max * 10) / 10]
}

const calculateCarbsRange = (der: number): [number, number] => {
  const min = (der * 0.35) / 4
  const max = (der * 0.55) / 4
  return [Math.round(min * 10) / 10, Math.round(max * 10) / 10]
}

const calculateFiberRange = (weightKg: number): [number, number] => {
  const min = weightKg * 1
  const max = weightKg * 2
  return [Math.round(min * 10) / 10, Math.round(max * 10) / 10]
}

const calculateCaloriesRange = (der: number): [number, number] => {
  const min = der * 0.9
  const max = der * 1.1
  return [Math.round(min), Math.round(max)]
}

const calculateNutritionStandard = (pet: Pet & { activityLevel?: string; birthday?: string }): NutritionStandard => {
  const age = pet.age ?? calculatePetAge(pet.birthday ?? new Date().toISOString())
  const rer = calculateRER(pet.weight)
  const ageGroup = getAgeGroup(age, pet.species)
  let der = calculateDER(rer, ageGroup)
  der *= getActivityMultiplier((pet as { activityLevel?: string }).activityLevel)

  return {
    calories: calculateCaloriesRange(der),
    protein: calculateProteinRange(der),
    fat: calculateFatRange(der),
    carbs: calculateCarbsRange(der),
    fiber: calculateFiberRange(pet.weight)
  }
}

const calculateNutritionStandardById = (petId: string): NutritionStandard | null => {
  const pet = db.findById<any>('pets', petId)
  if (!pet) return null
  return calculateNutritionStandard(pet)
}

const getIngredientNutrition = (ing: any): Nutrition => {
  const fiber = ing.nutrition?.fiber ?? 0
  return {
    protein: ing.nutrition?.protein ?? ing.nutrients?.protein ?? 0,
    fat: ing.nutrition?.fat ?? ing.nutrients?.fat ?? 0,
    carbs: ing.nutrition?.carbs ?? ing.nutrients?.carbs ?? 0,
    calories: ing.nutrition?.calories ?? ing.calories ?? 0,
    fiber
  }
}

const calculateRecipeNutrition = (
  ingredients: RecipeIngredient[]
): Nutrition => {
  const total: Nutrition = {
    protein: 0,
    fat: 0,
    carbs: 0,
    calories: 0,
    fiber: 0
  }

  for (const item of ingredients) {
    const ing = db.findById<any>('ingredients', item.ingredientId)
    if (!ing) continue

    const nutr = getIngredientNutrition(ing)
    const factor = item.amount / 100
    total.protein += nutr.protein * factor
    total.fat += nutr.fat * factor
    total.carbs += nutr.carbs * factor
    total.calories += nutr.calories * factor
    total.fiber += nutr.fiber * factor
  }

  return {
    protein: Math.round(total.protein * 10) / 10,
    fat: Math.round(total.fat * 10) / 10,
    carbs: Math.round(total.carbs * 10) / 10,
    calories: Math.round(total.calories),
    fiber: Math.round(total.fiber * 10) / 10
  }
}

const getRecipeNutrition = (recipe: any): Nutrition => {
  const fiber = recipe.totalNutrition?.fiber ?? recipe.nutritionInfo?.fiber ?? 0
  return {
    protein: recipe.totalNutrition?.protein ?? recipe.nutritionInfo?.protein ?? 0,
    fat: recipe.totalNutrition?.fat ?? recipe.nutritionInfo?.fat ?? 0,
    carbs: recipe.totalNutrition?.carbs ?? recipe.nutritionInfo?.carbs ?? 0,
    calories: recipe.totalNutrition?.calories ?? recipe.nutritionInfo?.calories ?? 0,
    fiber
  }
}

const scaleNutrition = (nutrition: Nutrition, factor: number): Nutrition => {
  return {
    protein: Math.round(nutrition.protein * factor * 10) / 10,
    fat: Math.round(nutrition.fat * factor * 10) / 10,
    carbs: Math.round(nutrition.carbs * factor * 10) / 10,
    calories: Math.round(nutrition.calories * factor),
    fiber: Math.round(nutrition.fiber * factor * 10) / 10
  }
}

const sumNutrition = (items: Nutrition[]): Nutrition => {
  const total: Nutrition = {
    protein: 0,
    fat: 0,
    carbs: 0,
    calories: 0,
    fiber: 0
  }

  for (const item of items) {
    total.protein += item.protein
    total.fat += item.fat
    total.carbs += item.carbs
    total.calories += item.calories
    total.fiber += item.fiber
  }

  return {
    protein: Math.round(total.protein * 10) / 10,
    fat: Math.round(total.fat * 10) / 10,
    carbs: Math.round(total.carbs * 10) / 10,
    calories: Math.round(total.calories),
    fiber: Math.round(total.fiber * 10) / 10
  }
}

const checkNutritionMatch = (
  actual: Nutrition,
  standard: NutritionStandard
): Record<keyof Nutrition, { match: boolean; ratio: number }> => {
  const result: Record<keyof Nutrition, { match: boolean; ratio: number }> = {
    calories: { match: false, ratio: 0 },
    protein: { match: false, ratio: 0 },
    fat: { match: false, ratio: 0 },
    carbs: { match: false, ratio: 0 },
    fiber: { match: false, ratio: 0 }
  }

  const keys: (keyof Nutrition)[] = ['calories', 'protein', 'fat', 'carbs', 'fiber']
  for (const key of keys) {
    const [min, max] = standard[key]
    const mid = (min + max) / 2
    result[key].ratio = mid > 0 ? actual[key] / mid : 0
    result[key].match = actual[key] >= min * 0.85 && actual[key] <= max * 1.15
  }

  return result
}

export {
  calculateRER,
  calculateDER,
  getAgeGroup,
  getAgeCoefficient,
  getActivityMultiplier,
  calculateProteinRange,
  calculateFatRange,
  calculateCarbsRange,
  calculateFiberRange,
  calculateCaloriesRange,
  calculateNutritionStandard,
  calculateNutritionStandardById,
  calculateRecipeNutrition,
  getIngredientNutrition,
  getRecipeNutrition,
  scaleNutrition,
  sumNutrition,
  checkNutritionMatch,
  calculatePetAge
}
