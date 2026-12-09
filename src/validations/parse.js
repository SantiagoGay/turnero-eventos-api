import { ValidationError } from '../utils/errors.js';

const formatIssues = (error) => error.issues.map((issue) => ({
    field: issue.path.join('.') || null,
    message: issue.message
}));

// Une los mensajes sin repetir (varios campos faltantes dan un solo "Faltan campos obligatorios")
const summarize = (errors) => [...new Set(errors.map((e) => e.message))].join('; ');

// Valida datos con un schema de Zod: devuelve los datos ya normalizados o lanza
// un ValidationError (400) con el detalle de cada campo.
export const parseWith = (schema, data) => {
    const result = schema.safeParse(data ?? {});
    if (!result.success) {
        const errors = formatIssues(result.error);
        throw new ValidationError(summarize(errors), errors);
    }
    return result.data;
};
