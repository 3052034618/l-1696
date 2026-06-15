import db from '../db/database.js'
import type {
  Pet,
  Ingredient,
  RecipeIngredient,
  Species,
  ValidationResult,
  ValidationError,
  CompatibilityIssue
} from '../../shared/index.js'
import { calculatePetAge } from './nutritionAlgorithm.js'

const validatePet = (data: Partial<Pet> & { birthday?: string; gender?: string; activityLevel?: string }): ValidationResult => {
  const errors: ValidationError[] = []

  if (data.name !== undefined) {
    if (typeof data.name !== 'string') {
      errors.push({ field: 'name', message: '名称必须是字符串', code: 'invalid_type' })
    } else if (data.name.trim().length === 0) {
      errors.push({ field: 'name', message: '名称不能为空', code: 'required' })
    } else if (data.name.trim().length > 50) {
      errors.push({ field: 'name', message: '名称长度不能超过50个字符', code: 'too_long' })
    }
  } else {
    errors.push({ field: 'name', message: '名称不能为空', code: 'required' })
  }

  if (data.age !== undefined) {
    if (typeof data.age !== 'number' || !Number.isFinite(data.age)) {
      errors.push({ field: 'age', message: '年龄必须是数值类型', code: 'invalid_type' })
    } else if (!Number.isInteger(data.age)) {
      errors.push({ field: 'age', message: '年龄必须是正整数', code: 'not_integer' })
    } else if (data.age < 1 || data.age > 50) {
      errors.push({ field: 'age', message: '年龄必须在1-50岁之间', code: 'out_of_range' })
    }
  } else if (data.birthday !== undefined) {
    const calculatedAge = calculatePetAge(data.birthday)
    if (calculatedAge < 1 || calculatedAge > 50) {
      errors.push({ field: 'birthday', message: '根据出生日期计算的年龄必须在1-50岁之间', code: 'out_of_range' })
    }
  } else {
    errors.push({ field: 'age', message: '年龄或出生日期不能为空', code: 'required' })
  }

  if (data.weight !== undefined) {
    if (typeof data.weight !== 'number' || !Number.isFinite(data.weight)) {
      errors.push({ field: 'weight', message: '体重必须是数值类型', code: 'invalid_type' })
    } else if (data.weight < 0.1 || data.weight > 200) {
      errors.push({ field: 'weight', message: '体重必须在0.1-200kg之间', code: 'out_of_range' })
    }
  } else {
    errors.push({ field: 'weight', message: '体重不能为空', code: 'required' })
  }

  if (data.species !== undefined) {
    const validSpecies: Species[] = ['dog', 'cat', 'other']
    if (!validSpecies.includes(data.species)) {
      errors.push({ field: 'species', message: '物种类型无效', code: 'invalid_value' })
    }
  }

  if (data.allergies !== undefined) {
    if (!Array.isArray(data.allergies)) {
      errors.push({ field: 'allergies', message: '过敏史必须是数组', code: 'invalid_type' })
    } else {
      for (let i = 0; i < data.allergies.length; i++) {
        if (typeof data.allergies[i] !== 'string') {
          errors.push({ field: `allergies[${i}]`, message: '过敏源必须是字符串', code: 'invalid_type' })
          break
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

const validateIngredient = (data: Partial<Ingredient> & { nutrients?: any; toxicTo?: any; unit?: any; calories?: number; tags?: string[] }): ValidationResult => {
  const errors: ValidationError[] = []

  if (data.name !== undefined) {
    if (typeof data.name !== 'string') {
      errors.push({ field: 'name', message: '食材名称必须是字符串', code: 'invalid_type' })
    } else if (data.name.trim().length === 0) {
      errors.push({ field: 'name', message: '食材名称不能为空', code: 'required' })
    }
  } else {
    errors.push({ field: 'name', message: '食材名称不能为空', code: 'required' })
  }

  if (data.category !== undefined) {
    const validCategories = ['protein', 'carb', 'vegetable', 'fruit', 'supplement']
    if (!validCategories.includes(data.category)) {
      errors.push({ field: 'category', message: '食材分类无效', code: 'invalid_value' })
    }
  } else {
    errors.push({ field: 'category', message: '食材分类不能为空', code: 'required' })
  }

  const nutrition = data.nutrition || data.nutrients
  if (nutrition !== undefined) {
    const nutritionFields = ['protein', 'fat', 'carbs', 'calories', 'fiber'] as const
    for (const field of nutritionFields) {
      if (nutrition[field] !== undefined) {
        const value = nutrition[field]
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          errors.push({ field: `nutrition.${field}`, message: `${field}必须是数值类型`, code: 'invalid_type' })
        } else if (value < 0) {
          errors.push({ field: `nutrition.${field}`, message: `${field}不能为负数`, code: 'negative_value' })
        }
      }
    }
  }

  if (data.calories !== undefined) {
    if (typeof data.calories !== 'number' || !Number.isFinite(data.calories)) {
      errors.push({ field: 'calories', message: '热量必须是数值类型', code: 'invalid_type' })
    } else if (data.calories < 0) {
      errors.push({ field: 'calories', message: '热量不能为负数', code: 'negative_value' })
    }
  }

  const suitableFor = data.suitableFor
  const toxicTo = data.toxicTo
  if (suitableFor !== undefined) {
    if (!Array.isArray(suitableFor)) {
      errors.push({ field: 'suitableFor', message: '适用物种必须是数组', code: 'invalid_type' })
    } else {
      const validSpecies: Species[] = ['dog', 'cat', 'other']
      for (let i = 0; i < suitableFor.length; i++) {
        if (!validSpecies.includes(suitableFor[i])) {
          errors.push({ field: `suitableFor[${i}]`, message: '适用物种类型无效', code: 'invalid_value' })
          break
        }
      }
    }
  }
  if (toxicTo !== undefined) {
    if (!Array.isArray(toxicTo)) {
      errors.push({ field: 'toxicTo', message: '有毒物种必须是数组', code: 'invalid_type' })
    }
  }

  if (data.incompatibleIds !== undefined && !Array.isArray(data.incompatibleIds)) {
    errors.push({ field: 'incompatibleIds', message: '冲突食材ID必须是数组', code: 'invalid_type' })
  }

  const allergyTags = data.allergyTags || data.tags
  if (allergyTags !== undefined && !Array.isArray(allergyTags)) {
    errors.push({ field: 'allergyTags', message: '过敏标签必须是数组', code: 'invalid_type' })
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

const checkDirectConflicts = (ingredients: any[]): CompatibilityIssue[] => {
  const issues: CompatibilityIssue[] = []
  const incompatibleMap = new Map<string, string[]>()

  for (const ing of ingredients) {
    const incompatibles: string[] = ing.incompatibleIds || []
    incompatibleMap.set(ing.id, incompatibles)
  }

  const idToIngredient = new Map(ingredients.map(i => [i.id, i]))

  for (const ing of ingredients) {
    const incompatibles = incompatibleMap.get(ing.id) || []
    for (const incompatibleId of incompatibles) {
      const conflictingIng = idToIngredient.get(incompatibleId)
      if (conflictingIng) {
        const alreadyExists = issues.some(
          i =>
            (i.ingredientName === ing.name && i.conflictingWith === conflictingIng.name) ||
            (i.ingredientName === conflictingIng.name && i.conflictingWith === ing.name)
        )
        if (!alreadyExists) {
          issues.push({
            type: 'direct_conflict',
            ingredientName: ing.name,
            conflictingWith: conflictingIng.name,
            message: `${ing.name} 与 ${conflictingIng.name} 存在冲突，不建议同食`
          })
        }
      }
    }
  }

  return issues
}

const checkAllergyConflicts = (
  ingredients: any[],
  petAllergies: string[]
): CompatibilityIssue[] => {
  const issues: CompatibilityIssue[] = []

  if (!petAllergies || petAllergies.length === 0) return issues

  for (const ing of ingredients) {
    const tags: string[] = ing.allergyTags || ing.tags || []
    const matchedTags = tags.filter(tag =>
      petAllergies.some(
        allergy =>
          allergy === tag ||
          tag.includes(allergy) ||
          allergy.includes(tag)
      )
    )

    if (matchedTags.length > 0) {
      issues.push({
        type: 'allergy',
        ingredientName: ing.name,
        message: `${ing.name} 含有过敏源 [${matchedTags.join(', ')}]，可能引起宠物过敏`
      })
    }
  }

  return issues
}

const checkSpeciesConflicts = (
  ingredients: any[],
  species: Species
): CompatibilityIssue[] => {
  const issues: CompatibilityIssue[] = []

  for (const ing of ingredients) {
    const suitableFor: Species[] = ing.suitableFor || []
    const toxicTo: Species[] = ing.toxicTo || []

    if (toxicTo.includes(species)) {
      issues.push({
        type: 'species_mismatch',
        ingredientName: ing.name,
        message: `${ing.name} 对 ${species === 'dog' ? '狗狗' : species === 'cat' ? '猫咪' : '该宠物'} 有毒，切勿食用`
      })
    } else if (suitableFor.length > 0 && !suitableFor.includes(species)) {
      issues.push({
        type: 'species_mismatch',
        ingredientName: ing.name,
        message: `${ing.name} 不适用于 ${species === 'dog' ? '狗狗' : species === 'cat' ? '猫咪' : '该宠物'}`
      })
    }
  }

  return issues
}

const checkCompatibility = (
  recipeIngredients: RecipeIngredient[],
  species?: Species,
  petAllergies?: string[]
): CompatibilityIssue[] => {
  const issues: CompatibilityIssue[] = []
  const ingredients: any[] = []

  for (const ri of recipeIngredients) {
    const ing = db.findById<any>('ingredients', ri.ingredientId)
    if (ing) {
      ingredients.push(ing)
    }
  }

  issues.push(...checkDirectConflicts(ingredients))

  if (species) {
    issues.push(...checkSpeciesConflicts(ingredients, species))
  }

  if (petAllergies && petAllergies.length > 0) {
    issues.push(...checkAllergyConflicts(ingredients, petAllergies))
  }

  return issues
}

const validateRecipeIngredients = (
  recipeIngredients: RecipeIngredient[],
  species?: Species,
  petAllergies?: string[]
): ValidationResult & { compatibilityIssues: CompatibilityIssue[] } => {
  const errors: ValidationError[] = []

  if (!Array.isArray(recipeIngredients) || recipeIngredients.length === 0) {
    errors.push({ field: 'ingredients', message: '至少需要选择一种食材', code: 'empty' })
    return { valid: false, errors, compatibilityIssues: [] }
  }

  for (let i = 0; i < recipeIngredients.length; i++) {
    const ri = recipeIngredients[i]
    if (!ri.ingredientId) {
      errors.push({ field: `ingredients[${i}].ingredientId`, message: '食材ID不能为空', code: 'required' })
    } else {
      const ing = db.findById<any>('ingredients', ri.ingredientId)
      if (!ing) {
        errors.push({ field: `ingredients[${i}].ingredientId`, message: '食材不存在', code: 'not_found' })
      }
    }

    if (ri.amount === undefined || ri.amount === null) {
      errors.push({ field: `ingredients[${i}].amount`, message: '分量不能为空', code: 'required' })
    } else if (typeof ri.amount !== 'number' || !Number.isFinite(ri.amount)) {
      errors.push({ field: `ingredients[${i}].amount`, message: '分量必须是数值类型', code: 'invalid_type' })
    } else if (ri.amount <= 0) {
      errors.push({ field: `ingredients[${i}].amount`, message: '分量必须大于0克', code: 'negative_or_zero' })
    }
  }

  const compatibilityIssues = checkCompatibility(recipeIngredients, species, petAllergies)

  return {
    valid: errors.length === 0,
    errors,
    compatibilityIssues
  }
}

export {
  validatePet,
  validateIngredient,
  checkDirectConflicts,
  checkAllergyConflicts,
  checkSpeciesConflicts,
  checkCompatibility,
  validateRecipeIngredients
}
