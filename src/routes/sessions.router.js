import { Router } from 'express';
import { register, login } from '../controllers/sessions.controller.js';

const router = Router();

// Estructura inicial de sessions: los endpoints existen pero todavía no tienen lógica
// de autenticación (se implementa en las pre-entregas 2 y 3).
router.post('/register', register);
router.post('/login', login);

export default router;
