import { sessionsService } from '../services/sessions.service.js';
import { toUserDTO } from '../dto/user.dto.js';
import { generateToken } from '../utils/jwt.js';
import { AUTH_COOKIE_NAME, authCookieOptions, clearAuthCookieOptions } from '../config/auth.config.js';

export const register = async (req, res) => {
    const user = await sessionsService.register(req.body);
    res.status(201).json({ status: 'success', payload: toUserDTO(user) });
};

export const login = async (req, res) => {
    const user = await sessionsService.login(req.body);
    const token = generateToken(user);

    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions)
        .status(200)
        .json({ status: 'success', message: 'Login correcto' });
};

// req.user lo deja el middleware de autenticación: { id, email, role }
export const current = (req, res) => {
    const { id, email, role } = req.user;
    res.status(200).json({ status: 'success', payload: { id, email, role } });
};

export const logout = (req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, clearAuthCookieOptions)
        .status(200)
        .json({ status: 'success', message: 'Sesión cerrada' });
};
