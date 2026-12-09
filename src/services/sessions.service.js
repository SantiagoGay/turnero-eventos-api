import { usersRepository } from '../repositories/users.repository.js';
import { createHash, isValidPassword } from '../utils/hash.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';

const INVALID_CREDENTIALS = 'Credenciales inválidas';

// Hash de relleno: si el email no existe se compara igual contra este hash,
// así la respuesta tarda lo mismo y no revela qué emails están registrados.
const DUMMY_HASH = await createHash('contraseña-de-relleno');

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

    // Devuelve el usuario si las credenciales son correctas. Ante cualquier fallo
    // responde el mismo mensaje genérico: no se distingue "email inexistente" de
    // "contraseña incorrecta".
    async login({ email, password }) {
        const user = await this.repository.getByEmail(email);
        const valid = await isValidPassword(password, user?.password ?? DUMMY_HASH);

        if (!user || !valid) {
            throw new UnauthorizedError(INVALID_CREDENTIALS);
        }
        return user;
    }
}

export const sessionsService = new SessionsService(usersRepository);
