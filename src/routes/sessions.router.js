import { Router } from 'express';
import { register, login, current, logout } from '../controllers/sessions.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { registerSchema, loginSchema } from '../validations/user.validation.js';

const router = Router();

// POST /api/sessions/register - Registra un usuario con rol "user"
router.post('/register', validateBody(registerSchema), register);

// POST /api/sessions/login - Valida credenciales y guarda el JWT en la cookie currentUser
router.post('/login', validateBody(loginSchema), login);

// GET /api/sessions/current - Datos del usuario autenticado (401 sin sesión válida)
router.get('/current', authenticate, current);

// POST /api/sessions/logout - Borra la cookie de sesión
router.post('/logout', logout);

export default router;
