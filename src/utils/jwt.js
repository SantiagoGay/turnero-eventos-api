import jwt from 'jsonwebtoken';
import config from '../config/env.config.js';

// El token lleva sólo datos mínimos: nunca la contraseña
export const generateToken = (user) => jwt.sign(
    { id: String(user._id ?? user.id), email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
);

// Devuelve { id, email, role } si el token es válido; lanza un error si fue
// manipulado, está mal formado o venció
export const verifyToken = (token) => {
    const { id, email, role } = jwt.verify(token, config.jwtSecret);
    return { id, email, role };
};
