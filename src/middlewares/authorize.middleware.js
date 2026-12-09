import { ROLES } from '../config/roles.config.js';
import { eventsService } from '../services/events.service.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

// Autorización por rol: recibe los roles permitidos y los compara con req.user.role.
// Va siempre después de authenticate, que deja el usuario en req.user.
// - sin usuario autenticado → 401 (no hay sesión)
// - con sesión pero con un rol no permitido → 403 (no tiene permiso)
export const authorize = (...allowedRoles) => (req, res, next) => {
    if (!req.user) return next(new UnauthorizedError('No autenticado'));

    if (!allowedRoles.includes(req.user.role)) {
        return next(new ForbiddenError());
    }
    next();
};

// Propiedad del recurso: un organizer sólo puede modificar sus propios eventos;
// un admin puede modificar cualquiera. Si el evento no existe responde 404.
export const authorizeEventOwner = async (req, res, next) => {
    if (!req.user) throw new UnauthorizedError('No autenticado');

    const event = await eventsService.getEventById(req.params.eid);
    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = String(event.organizer) === req.user.id;

    if (!isAdmin && !isOwner) {
        throw new ForbiddenError('Sólo el organizador del evento o un admin pueden modificarlo');
    }
    next();
};
