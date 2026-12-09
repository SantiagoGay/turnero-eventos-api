import { Router } from 'express';
import { register, login, current, logout } from '../controllers/sessions.controller.js';
import { passportCall } from '../middlewares/passport.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// POST /api/sessions/register - Estrategia "register": crea un usuario con rol "user"
router.post('/register', passportCall('register'), register);

// POST /api/sessions/login - Estrategia "login": valida credenciales; el controller guarda el JWT en la cookie
router.post('/login', passportCall('login'), login);

// GET /api/sessions/current - Estrategia "current": datos del usuario autenticado (401 sin sesión válida)
router.get('/current', authenticate, current);

// POST /api/sessions/logout - Borra la cookie de sesión (no pasa por Passport)
router.post('/logout', logout);

export default router;
