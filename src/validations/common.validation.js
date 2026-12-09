import { z } from 'zod';

export const MISSING_FIELDS_MESSAGE = 'Faltan campos obligatorios';

// Texto obligatorio: si falta o está vacío responde "Faltan campos obligatorios"
export const requiredText = (field) => z
    .string({
        error: (issue) => (issue.input === undefined || issue.input === null
            ? MISSING_FIELDS_MESSAGE
            : `${field} debe ser texto`)
    })
    .trim()
    .min(1, { error: MISSING_FIELDS_MESSAGE });
