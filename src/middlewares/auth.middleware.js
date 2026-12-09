import { passportCall } from './passport.middleware.js';

// Protege rutas privadas con la estrategia "current" de Passport: lee el JWT de la
// cookie, lo verifica y deja el usuario en req.user. Sin cookie, o con un token
// manipulado o vencido, responde 401.
export const authenticate = passportCall('current', { failureMessage: 'No autenticado' });
