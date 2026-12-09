import { Router } from 'express';
import {
    getEvents,
    getMyEvents,
    getEventById,
    createEvent,
    updateEvent,
    changeEventStatus
} from '../controllers/events.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize, authorizeEventOwner } from '../middlewares/authorize.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { PERMISSIONS } from '../config/roles.config.js';
import { createEventSchema, updateEventSchema, eventStatusSchema } from '../validations/event.validation.js';

const router = Router();

// GET /api/events - Eventos publicados (público)
router.get('/', getEvents);

// GET /api/events/mine - Eventos propios en cualquier estado (organizer, admin)
router.get('/mine', authenticate, authorize(...PERMISSIONS.MANAGE_OWN_EVENTS), getMyEvents);

// GET /api/events/:eid - Detalle de un evento publicado (público)
router.get('/:eid', getEventById);

// POST /api/events - Crea un evento a nombre del usuario autenticado (organizer, admin)
router.post(
    '/',
    authenticate,
    authorize(...PERMISSIONS.CREATE_EVENT),
    validateBody(createEventSchema),
    createEvent
);

// PUT /api/events/:eid - Modifica un evento (su organizer o un admin)
router.put(
    '/:eid',
    authenticate,
    authorize(...PERMISSIONS.MANAGE_OWN_EVENTS),
    authorizeEventOwner,
    validateBody(updateEventSchema),
    updateEvent
);

// PATCH /api/events/:eid/status - Publica, cancela o finaliza un evento (su organizer o un admin)
router.patch(
    '/:eid/status',
    authenticate,
    authorize(...PERMISSIONS.MANAGE_OWN_EVENTS),
    authorizeEventOwner,
    validateBody(eventStatusSchema),
    changeEventStatus
);

export default router;
