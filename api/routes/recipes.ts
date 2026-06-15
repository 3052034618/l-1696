import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import { generateDailyRecommendation, recommendRecipesForSpecies } from '../services/recommendationEngine.js'
import type { Recipe, RecipeStatus } from '../../shared/index.js'

const router = Router()

router.get('/recommend/:petId', async (req: Request, res: Response): Promise<void> => {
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

    const recommendation = generateDailyRecommendation(petId)
    if (!recommendation) {
      const fallbackRecipes = recommendRecipesForSpecies(pet.species)
      res.status(200).json({
        success: true,
        data: {
          petId,
          date: new Date().toISOString().split('T')[0],
          recipes: fallbackRecipes
        },
        message: '使用通用推荐'
      })
      return
    }

    res.status(200).json({
      success: true,
      data: recommendation
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取推荐食谱失败'
    })
  }
})

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, species } = req.query
    let recipes = db.getAllRecipes()

    if (status && typeof status === 'string') {
      recipes = recipes.filter(r => r.status === status)
    }
    if (species && typeof species === 'string') {
      recipes = recipes.filter(r => r.suitableFor.includes(species as any))
    }

    res.status(200).json({
      success: true,
      data: recipes
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取食谱列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const recipeData = {
      status: 'pending' as RecipeStatus,
      createdAt: new Date().toISOString(),
      ...req.body
    }
    const recipe = db.insert<Recipe>('recipes', recipeData)
    res.status(200).json({
      success: true,
      data: recipe
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建食谱失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const recipe = db.getRecipeById(req.params.id)
    if (!recipe) {
      res.status(404).json({
        success: false,
        message: '食谱不存在'
      })
      return
    }
    res.status(200).json({
      success: true,
      data: recipe
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取食谱详情失败'
    })
  }
})

router.put('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { status } = req.body

    const existing = db.getRecipeById(id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '食谱不存在'
      })
      return
    }

    const validStatuses: RecipeStatus[] = ['pending', 'approved', 'rejected', 'offline']
    if (!validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: '无效的状态值',
        errors: [{ field: 'status', message: '状态必须是 pending、approved、rejected 或 offline', code: 'invalid_value' }]
      })
      return
    }

    const updated = db.update<Recipe>('recipes', id, { status })
    res.status(200).json({
      success: true,
      data: updated,
      message: '状态更新成功'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新食谱状态失败'
    })
  }
})

export default router
