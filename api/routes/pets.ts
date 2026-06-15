import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import { validatePet } from '../services/validationService.js'
import { generateDailyRecommendation } from '../services/recommendationEngine.js'
import type { Pet } from '../../shared/index.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const pets = db.getAllPets()
    res.status(200).json({
      success: true,
      data: pets
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取宠物列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = validatePet(req.body)
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        errors: validation.errors
      })
      return
    }

    const petData = {
      ...req.body,
      createdAt: new Date().toISOString()
    }
    const pet = db.insert<Pet>('pets', petData)
    res.status(200).json({
      success: true,
      data: pet
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建宠物失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const pet = db.getPetById(req.params.id)
    if (!pet) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }
    res.status(200).json({
      success: true,
      data: pet
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取宠物详情失败'
    })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = db.getPetById(req.params.id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }

    const validation = validatePet(req.body)
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        errors: validation.errors
      })
      return
    }

    const updated = db.update<Pet>('pets', req.params.id, req.body)
    res.status(200).json({
      success: true,
      data: updated
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新宠物失败'
    })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = db.getPetById(req.params.id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }

    const removed = db.remove('pets', req.params.id)
    res.status(200).json({
      success: true,
      data: removed,
      message: '删除成功'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '删除宠物失败'
    })
  }
})

router.get('/:id/recommendation', async (req: Request, res: Response): Promise<void> => {
  try {
    const pet = db.getPetById(req.params.id)
    if (!pet) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }

    const date = req.query.date ? String(req.query.date) : new Date().toISOString().split('T')[0]
    const recommendation = generateDailyRecommendation(pet.id)
    recommendation.date = date

    res.status(200).json({
      success: true,
      data: recommendation
    })
  } catch (error) {
    console.error('生成推荐失败:', error)
    res.status(500).json({
      success: false,
      message: '生成每日推荐失败'
    })
  }
})

export default router
