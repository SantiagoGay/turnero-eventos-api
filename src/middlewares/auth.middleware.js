import { AUTH_COOKIE_NAME } from '../config/auth.config.js';
import { verifyToken } from '../utils/jwt.js';
import { UnauthorizedError } from '../utils/errors.js';

// Protege rutas privadas: lee el JWT de la cookie, lo verifica y deja el usuario en req.user.
// Sin cookie, o con un token manipulado o vencido, responde 401.
export const authenticate = (req, res, next) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) return next(new UnauthorizedError('No autenticado'));

    try {
        req.user = verifyToken(token);
        next();
    } catch {
        next(new UnauthorizedError('No autenticado'));
    }
};
