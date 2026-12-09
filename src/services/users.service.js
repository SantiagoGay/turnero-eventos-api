import { usersRepository } from '../repositories/users.repository.js';
import { NotFoundError } from '../utils/errors.js';

class UsersService {
    constructor(repository) {
        this.repository = repository;
    }

    async getUsers() {
        return await this.repository.getAll();
    }

    async getUserById(id) {
        const user = await this.repository.getById(id);
        if (!user) {
            throw new NotFoundError(`No se encontró el usuario con el id: ${id}`);
        }
        return user;
    }

    async changeRole(id, role) {
        await this.getUserById(id);
        return await this.repository.update(id, { role });
    }
}

export const usersService = new UsersService(usersRepository);
