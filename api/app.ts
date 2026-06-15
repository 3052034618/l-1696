/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import cron from 'node-cron'
import authRoutes from './routes/auth.js'
import petsRoutes from './routes/pets.js'
import recipesRoutes from './routes/recipes.js'
import ingredientsRoutes from './routes/ingredients.js'
import feedingsRoutes from './routes/feedings.js'
import reportsRoutes from './routes/reports.js'
import adminRoutes from './routes/admin.js'
import notificationsRoutes from './routes/notifications.js'
import { runDailyCheck } from './jobs/dailyCheck.js'
import { initDatabase } from './db/database.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

// initialize in-memory database with mock data
initDatabase()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * Daily scheduled task - run at 00:05 every day
 * Check all pets, create warning notifications for continuous poor nutrition
 */
try {
  cron.schedule('5 0 * * *', () => {
    console.log(`[DailyCheck][${new Date().toISOString()}] Starting daily check...`)
    const result = runDailyCheck()
    console.log(
      `[DailyCheck] Completed: ${result.checkedPets} pets checked, ` +
      `${result.warningsCreated} warnings created`
    )
  })
  console.log('[Cron] Daily check job scheduled at 00:05 every day')
} catch (err) {
  console.warn('[Cron] Failed to schedule daily check job (ok for single run):', err)
}

/**
 * Dev helper - run daily check on startup for demo
 */
setTimeout(() => {
  try {
    console.log('[DailyCheck] Running startup daily check (demo)...')
    const result = runDailyCheck()
    if (result.warningsCreated > 0) {
      console.log(`[DailyCheck] Startup check created ${result.warningsCreated} warning(s)`)
    }
  } catch (err) {
    console.warn('[DailyCheck] Startup check skipped:', err)
  }
}, 2000)

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/pets', petsRoutes)
app.use('/api/recipes', recipesRoutes)
app.use('/api/ingredients', ingredientsRoutes)
app.use('/api/feedings', feedingsRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationsRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
