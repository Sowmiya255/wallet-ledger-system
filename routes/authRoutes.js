// routes/authRoutes.js
import express from 'express';
import { registerUser, loginUser, getProfile } from '../controllers/authController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Register new user
router.post('/register', registerUser);

// Login existing user
router.post('/login', loginUser);

// Get user profile (only if logged in)
router.get('/me', verifyToken, getProfile);

export default router;