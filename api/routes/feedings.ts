import { Router, type Request, type Response } from 'express'
import db from '../db/database.js'
import type { FeedingRecord } from '../../shared/index.js'

const router = Router()

function isSameDay(dateStr: string): boolean {
  const date = new Date(dateStr)
  const today = new Date()
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  )
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { petId } = req.query
    let records = db.find<any>('feedingRecords')

    if (petId && typeof petId === 'string') {
      records = records.filter(r => r.petId === petId)
    }

    const result = records
      .map(r => ({
        ...r,
        completed: r.completed ?? false
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    res.status(200).json({
      success: true,
      data: result
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取喂养记录失败'
    })
  }
})

router.get('/today', async (req: Request, res: Response): Promise<void> => {
  try {
    const { petId } = req.query
    let records = db.find<any>('feedingRecords')

    if (petId && typeof petId === 'string') {
      records = records.filter(r => r.petId === petId)
    }

    const todayRecords = records
      .filter(r => isSameDay(r.feedingTime || r.createdAt))
      .map(r => ({
        ...r,
        completed: r.completed ?? false
      }))
      .sort((a, b) => new Date(b.feedingTime || b.createdAt).getTime() - new Date(a.feedingTime || a.createdAt).getTime())

    res.status(200).json({
      success: true,
      data: todayRecords,
      count: todayRecords.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取今日喂养记录失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { petId, recipeId, mealType, amount } = req.body

    if (!petId) {
      res.status(400).json({
        success: false,
        message: '缺少必要字段',
        errors: [{ field: 'petId', message: '宠物ID不能为空', code: 'required' }]
      })
      return
    }

    const pet = db.getPetById(petId)
    if (!pet) {
      res.status(404).json({
        success: false,
        message: '宠物不存在'
      })
      return
    }

    if (recipeId && typeof recipeId === 'string') {
      const recipe = db.getRecipeById(recipeId)
      if (!recipe) {
        res.status(404).json({
          success: false,
          message: '食谱不存在'
        })
        return
      }
    }

    const recordData = {
      ...req.body,
      feedingTime: req.body.feedingTime || new Date().toISOString(),
      createdAt: new Date().toISOString(),
      completed: false
    }

    const record = db.insert<any>('feedingRecords', recordData)
    res.status(200).json({
      success: true,
      data: { ...record, completed: record.completed ?? false }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '创建喂养记录失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const record = db.findById<any>('feedingRecords', req.params.id)
    if (!record) {
      res.status(404).json({
        success: false,
        message: '喂养记录不存在'
      })
      return
    }
    res.status(200).json({
      success: true,
      data: { ...record, completed: record.completed ?? false }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取喂养记录失败'
    })
  }
})

router.put('/:id/complete', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const existing = db.findById<any>('feedingRecords', id)
    if (!existing) {
      res.status(404).json({
        success: false,
        message: '喂养记录不存在'
      })
      return
    }

    const updateData = {
      completed: true,
      actualTime: new Date().toISOString(),
      ...(req.body.actualAmount !== undefined ? { actualAmount: req.body.actualAmount } : {}),
      ...(req.body.petMood !== undefined ? { petMood: req.body.petMood } : {}),
      ...(req.body.digestion !== undefined ? { digestion: req.body.digestion } : {}),
      ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
    }

    const updated = db.update<any>('feedingRecords', id, updateData)
    res.status(200).json({
      success: true,
      data: { ...updated, completed: true },
      message: '喂养已完成'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '标记喂养完成失败'
    })
  }
})

export default router
