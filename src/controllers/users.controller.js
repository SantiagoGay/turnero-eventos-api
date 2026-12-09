import { usersService } from '../services/users.service.js';
import { toUserDTO } from '../dto/user.dto.js';

export const getUsers = async (req, res) => {
    const users = await usersService.getUsers();
    res.status(200).json({ status: 'success', payload: users.map(toUserDTO) });
};

export const getUserById = async (req, res) => {
    const user = await usersService.getUserById(req.params.uid);
    res.status(200).json({ status: 'success', payload: toUserDTO(user) });
};

export const changeUserRole = async (req, res) => {
    const user = await usersService.changeRole(req.params.uid, req.body.role);
    res.status(200).json({ status: 'success', message: 'Rol actualizado', payload: toUserDTO(user) });
};
