import jwt from 'jsonwebtoken';
import config from '../config/env.config.js';

// El token lleva sólo datos mínimos: nunca la contraseña.
// La verificación la hace la estrategia "current" de Passport (config/passport.config.js).
export const generateToken = (user) => jwt.sign(
    { id: String(user._id ?? user.id), email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
);
