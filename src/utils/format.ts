import type {
  Species,
  MealType,
  IngredientCategory,
  RecipeStatus,
} from '@shared/index'

export function formatDate(date: string | Date | number): string {
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}年${month}月${day}日`
}

export function formatDateTime(date: string | Date | number): string {
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${year}年${month}月${day}日 ${hours}:${minutes}`
}

export function round1(num: number): number {
  if (!isFinite(num)) return 0
  return Math.round(num * 10) / 10
}

export function round2(num: number): number {
  if (!isFinite(num)) return 0
  return Math.round(num * 100) / 100
}

const speciesNames: Record<Species, string> = {
  dog: '犬',
  cat: '猫',
  other: '其他',
}

export function getSpeciesName(species: Species): string {
  return speciesNames[species] || species
}

const mealTypeNames: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
}

export function getMealTypeName(mealType: MealType): string {
  return mealTypeNames[mealType] || mealType
}

const categoryNames: Record<IngredientCategory, string> = {
  protein: '蛋白质',
  carb: '碳水化合物',
  vegetable: '蔬菜',
  fruit: '水果',
  supplement: '营养补充剂',
}

export function getCategoryName(category: IngredientCategory): string {
  return categoryNames[category] || category
}

const statusTexts: Record<RecipeStatus, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
  offline: '已下架',
}

export function getStatusText(status: RecipeStatus): string {
  return statusTexts[status] || status
}

const speciesEmojis: Record<Species, string> = {
  dog: '🐕',
  cat: '🐈',
  other: '🐾',
}

export function speciesEmoji(species: Species): string {
  return speciesEmojis[species] || '🐾'
}
