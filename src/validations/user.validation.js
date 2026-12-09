import { z } from 'zod';
import { requiredText, MISSING_FIELDS_MESSAGE } from './common.validation.js';

export const PASSWORD_MIN_LENGTH = 8;

// POST /api/sessions/register
// - email: se normaliza (trim + lowercase) y se valida el formato
// - role y cualquier otro campo desconocido se descartan: el rol no se elige en el registro público
export const registerSchema = z.object({
    first_name: requiredText('first_name'),
    last_name: requiredText('last_name'),
    email: requiredText('email')
        .toLowerCase()
        .pipe(z.email({ error: 'El email no tiene un formato válido' })),
    password: z
        .string({
            error: (issue) => (issue.input === undefined || issue.input === null
                ? MISSING_FIELDS_MESSAGE
                : 'password debe ser texto')
        })
        .min(1, { error: MISSING_FIELDS_MESSAGE })
        .min(PASSWORD_MIN_LENGTH, { error: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres` })
});

// POST /api/sessions/login: sólo se exige que lleguen ambos campos.
// El formato no se valida aparte: un email inválido simplemente no coincide con ningún usuario.
export const loginSchema = z.object({
    email: requiredText('email').toLowerCase(),
    password: z
        .string({ error: MISSING_FIELDS_MESSAGE })
        .min(1, { error: MISSING_FIELDS_MESSAGE })
});
