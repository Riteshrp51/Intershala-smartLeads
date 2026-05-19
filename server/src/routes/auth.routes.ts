import { Router } from 'express';
import { registerUser, loginUser, getMe } from '../controllers/auth.controller';
import { registerValidator, loginValidator } from '../validators/auth.validator';
import { validateRequest } from '../middleware/validate';
import { protect } from '../middleware/auth';

const router = Router();

// POST /api/auth/register
router.post('/register', registerValidator, validateRequest, registerUser);

// POST /api/auth/login
router.post('/login', loginValidator, validateRequest, loginUser);

// GET /api/auth/me
router.get('/me', protect, getMe);

export default router;
