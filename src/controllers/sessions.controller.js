import { sessionsService } from '../services/sessions.service.js';
import { toUserDTO } from '../dto/user.dto.js';

export const register = async (req, res) => {
    const user = await sessionsService.register(req.body);
    res.status(201).json({ status: 'success', payload: toUserDTO(user) });
};

export const login = (req, res) => {
    res.status(501).json({ status: 'error', message: 'El login todavía no está disponible' });
};
