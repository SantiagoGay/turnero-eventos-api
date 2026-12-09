import { usersRepository } from '../repositories/users.repository.js';
import { createHash } from '../utils/hash.js';
import { ConflictError } from '../utils/errors.js';

// Los datos llegan ya validados y normalizados por Zod (validations/user.validation.js)
class SessionsService {
    constructor(repository) {
        this.repository = repository;
    }

    async register({ first_name, last_name, email, password }) {
        const existing = await this.repository.getByEmail(email);
        if (existing) {
            throw new ConflictError('El email ya está registrado');
        }

        // El rol no se toma del body: el modelo asigna "user" por defecto
        return await this.repository.create({
            first_name,
            last_name,
            email,
            password: await createHash(password)
        });
    }
}

export const sessionsService = new SessionsService(usersRepository);
