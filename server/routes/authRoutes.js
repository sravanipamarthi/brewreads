import express from 'express'
import { signup, login, changePassword, me } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'

import { rateLimit } from '../middleware/rateLimit.js'

const router = express.Router()
const authLimit = rateLimit({ limit: 15 })
router.get('/me', protect, me)

router.post('/signup', authLimit, signup)
router.post('/login', authLimit, login)
router.patch('/change-password', protect, rateLimit({ limit: 8, key: req => req.user.id }), changePassword)

export default router