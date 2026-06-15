import { Router, type Request, type Response } from 'express'
import { db, type Notification } from '../db/database.js'

const router = Router()

// GET /api/notifications - 获取通知列表
router.get('/', (req: Request, res: Response) => {
  try {
    const { petId, unreadOnly, limit = '50' } = req.query
    let notifications: Notification[] = db.find('notifications')

    if (petId) {
      notifications = notifications.filter(n => n.petId === petId || !n.petId)
    }
    if (unreadOnly === 'true') {
      notifications = notifications.filter(n => !n.read)
    }

    notifications.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    const limitNum = parseInt(limit as string)
    if (!isNaN(limitNum) && limitNum > 0) {
      notifications = notifications.slice(0, limitNum)
    }

    res.json({
      success: true,
      data: notifications,
      unreadCount: notifications.filter(n => !n.read).length,
    })
  } catch (err) {
    res.status(500).json({ success: false, message: '获取通知失败' })
  }
})

// GET /api/notifications/unread-count - 获取未读数量
router.get('/unread-count', (req: Request, res: Response) => {
  try {
    const { petId } = req.query
    const all: Notification[] = db.find('notifications')
    const count = all.filter(n => {
      if (petId) return !n.read && (n.petId === petId || !n.petId)
      return !n.read
    }).length

    res.json({ success: true, data: { count } })
  } catch (err) {
    res.status(500).json({ success: false, message: '获取未读数失败' })
  }
})

// PUT /api/notifications/:id/read - 标记单条已读
router.put('/:id/read', (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const updated = db.update<Notification>('notifications', id, { read: true })

    if (!updated) {
      return res.status(404).json({ success: false, message: '通知不存在' })
    }

    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ success: false, message: '标记已读失败' })
  }
})

// PUT /api/notifications/read-all - 全部标记已读
router.put('/read-all', (req: Request, res: Response) => {
  try {
    const { petId } = req.body || {}
    const all: Notification[] = db.find('notifications')
    let count = 0

    for (const n of all) {
      if (!n.read) {
        if (petId) {
          if (n.petId === petId || !n.petId) {
            db.update<Notification>('notifications', n.id, { read: true })
            count++
          }
        } else {
          db.update<Notification>('notifications', n.id, { read: true })
          count++
        }
      }
    }

    res.json({ success: true, data: { markedCount: count } })
  } catch (err) {
    res.status(500).json({ success: false, message: '标记已读失败' })
  }
})

// POST /api/notifications - 创建通知
router.post('/', (req: Request, res: Response) => {
  try {
    const data = req.body
    const notification = db.insert<Notification>('notifications', {
      title: data.title || '',
      content: data.content || '',
      type: data.type || 'system',
      petId: data.petId || null,
      read: false,
      createdAt: new Date().toISOString(),
      ...data,
    })

    res.json({ success: true, data: notification })
  } catch (err) {
    res.status(500).json({ success: false, message: '创建通知失败' })
  }
})

// DELETE /api/notifications/:id - 删除通知
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const deleted = db.remove('notifications', id)
    if (!deleted) {
      return res.status(404).json({ success: false, message: '通知不存在' })
    }
    res.json({ success: true, message: '删除成功' })
  } catch (err) {
    res.status(500).json({ success: false, message: '删除失败' })
  }
})

export default router
