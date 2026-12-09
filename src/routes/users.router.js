import { Router } from 'express';
import { getUsers, getUserById, changeUserRole } from '../controllers/users.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { PERMISSIONS } from '../config/roles.config.js';
import { changeRoleSchema } from '../validations/user.validation.js';

// Rutas administrativas: todas requieren sesión
const router = Router();
router.use(authenticate);

// GET /api/users - Lista todos los usuarios (admin)
router.get('/', authorize(...PERMISSIONS.VIEW_USERS), getUsers);

// GET /api/users/:uid - Detalle de un usuario (admin)
router.get('/:uid', authorize(...PERMISSIONS.VIEW_USERS), getUserById);

// PATCH /api/users/:uid/role - Cambia el rol de un usuario, por ejemplo a organizer (admin)
router.patch('/:uid/role', authorize(...PERMISSIONS.CHANGE_USER_ROLE), validateBody(changeRoleSchema), changeUserRole);

export default router;
