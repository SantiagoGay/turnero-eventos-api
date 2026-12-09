import { Router } from 'express';
import { register, login } from '../controllers/sessions.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { registerSchema } from '../validations/user.validation.js';

const router = Router();

// POST /api/sessions/register - Registra un usuario con rol "user"
router.post('/register', validateBody(registerSchema), register);

// POST /api/sessions/login - Se implementa en la pre-entrega 3
router.post('/login', login);

export default router;
