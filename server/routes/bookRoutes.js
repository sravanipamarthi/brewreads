import express from 'express'
import {
  recommendBooks,
  searchBooks,
  saveBook,
  getShelf,
  updateProgress,
  removeFromShelf,
} from '../controllers/bookController.js'
import { protect } from '../middleware/authMiddleware.js'
 
import { rateLimit } from '../middleware/rateLimit.js'
const router = express.Router()
 
// All routes require authentication
router.get('/search', protect, rateLimit({ limit: 30, windowMs: 60000, key: req => req.user.id }), searchBooks)
router.post('/recommend',        protect, rateLimit({ limit: 5, windowMs: 60000, key: req => req.user.id }), recommendBooks)
router.post('/save',             protect, saveBook)
router.get('/shelf',             protect, getShelf)
router.patch('/progress/:id',    protect, updateProgress)
router.delete('/shelf/:id',      protect, removeFromShelf)
 
export default router