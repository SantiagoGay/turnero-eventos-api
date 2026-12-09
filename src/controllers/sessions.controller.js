import { toUserDTO } from '../dto/user.dto.js';
import { generateToken } from '../utils/jwt.js';
import { AUTH_COOKIE_NAME, authCookieOptions, clearAuthCookieOptions } from '../config/auth.config.js';

// Las estrategias de Passport ya autenticaron y dejaron el usuario en req.user.
// Los controllers sólo arman la respuesta.

// Estrategia "register": req.user es el usuario recién creado
export const register = (req, res) => {
    res.status(201).json({ status: 'success', payload: toUserDTO(req.user) });
};

// Estrategia "login": req.user es el usuario con credenciales válidas.
// El JWT y la cookie se generan acá, no en la estrategia.
export const login = (req, res) => {
    const token = generateToken(req.user);

    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions)
        .status(200)
        .json({ status: 'success', message: 'Login correcto' });
};

// Estrategia "current": req.user es { id, email, role } tomado del JWT
export const current = (req, res) => {
    const { id, email, role } = req.user;
    res.status(200).json({ status: 'success', payload: { id, email, role } });
};

// El logout no pasa por Passport: sólo borra la cookie
export const logout = (req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, clearAuthCookieOptions)
        .status(200)
        .json({ status: 'success', message: 'Sesión cerrada' });
};
