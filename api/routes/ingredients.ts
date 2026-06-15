import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import { validateIngredient, checkCompatibility } from '../services/validationService.js'
import type { Ingredient, RecipeIngredient, CompatibilityIssue, Species } from '../../shared/index.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { category } = req.query
    let ingredients = db.getAllIngredients()

    if (category && typeof category === 'string') {
      ingredients = ingredients.filter(i => i.category === category)
    }

    res.status(200).json({
      success: true,
      data: ingredients
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取食材列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = validateIngredient(req.body)
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        errors: validation.errors
      })
      return
    }

    const ingredient = db.insert<Ingredient>('ingredients', req.body)
    res.status(200).json({
      success: true,
      data: ingredient
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建食材失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const ingredient = db.getIngredientById(req.params.id)
    if (!ingredient) {
      res.status(404).json({
        success: false,
        message: '食材不存在'
      })
      return
    }
    res.status(200).json({
      success: true,
      data: ingredient
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取食材详情失败'
    })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = db.getIngredientById(req.params.id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '食材不存在'
      })
      return
    }

    const validation = validateIngredient(req.body)
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        errors: validation.errors
      })
      return
    }

    const updated = db.update<Ingredient>('ingredients', req.params.id, req.body)
    res.status(200).json({
      success: true,
      data: updated
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新食材失败'
    })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = db.getIngredientById(req.params.id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '食材不存在'
      })
      return
    }

    const removed = db.remove('ingredients', req.params.id)
    res.status(200).json({
      success: true,
      data: removed,
      message: '删除成功'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '删除食材失败'
    })
  }
})

router.post('/check-compatible', async (req: Request, res: Response): Promise<void> => {
  try {
    const { ingredientIds, petId, species: reqSpecies } = req.body

    if (!Array.isArray(ingredientIds) || ingredientIds.length === 0) {
      res.status(400).json({
        success: false,
        message: 'ingredientIds 不能为空数组',
        errors: [{ field: 'ingredientIds', message: '至少需要选择一种食材', code: 'empty' }]
      })
      return
    }

    let species: Species | undefined = reqSpecies as Species | undefined
    let allergies: string[] | undefined

    if (petId && typeof petId === 'string') {
      const pet = db.getPetById(petId)
      if (!pet) {
        res.status(404).json({
          success: false,
          message: '宠物不存在'
        })
        return
      }
      species = species || pet.species
      allergies = pet.allergies
    }

    const validSpecies: Species[] = ['dog', 'cat', 'other']
    if (species && !validSpecies.includes(species)) {
      species = undefined
    }

    const recipeIngredients: RecipeIngredient[] = ingredientIds.map((id: string) => ({
      ingredientId: id,
      amount: 100
    }))

    const issues: CompatibilityIssue[] = checkCompatibility(recipeIngredients, species, allergies)

    res.status(200).json({
      success: true,
      data: issues
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '兼容性检查失败'
    })
  }
})

export default router
