import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';

const router = Router();

// GET /api/health - Indica que el servidor está activo
router.get('/', getHealth);

export default router;
