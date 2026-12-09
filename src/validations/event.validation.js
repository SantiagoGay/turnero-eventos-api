import { z } from 'zod';
import { requiredText } from './common.validation.js';

// Fecha en formato ISO ("2026-12-20" o "2026-12-20T18:00:00-03:00"), válida y futura
const futureDate = z
    .string({ error: 'date es obligatorio y debe ser una fecha en formato ISO' })
    .trim()
    .transform((value) => new Date(value))
    .refine((date) => !Number.isNaN(date.getTime()), { error: 'date no es una fecha válida' })
    .refine((date) => date > new Date(), { error: 'La fecha del evento no puede estar en el pasado' });

const eventFields = {
    title: requiredText('title'),
    description: z.string({ error: 'description debe ser texto' }).trim().optional(),
    category: requiredText('category'),
    date: futureDate,
    location: requiredText('location'),
    capacity: z
        .number({ error: 'capacity es obligatorio y debe ser un número' })
        .int({ error: 'capacity debe ser un número entero' })
        .positive({ error: 'capacity debe ser mayor a 0' }),
    price: z
        .number({ error: 'price es obligatorio y debe ser un número' })
        .min(0, { error: 'price no puede ser negativo' })
};

// POST /api/events. Un evento nace como borrador o publicado; organizer lo toma
// el service del usuario autenticado (no del body).
export const createEventSchema = z.object({
    ...eventFields,
    status: z.enum(['draft', 'published'], { error: 'status inicial debe ser draft o published' }).default('draft')
});

// PUT /api/events/:eid: campos opcionales, pero al menos uno. El estado se cambia por PATCH /:eid/status.
export const updateEventSchema = z
    .object(eventFields)
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        error: 'Debe enviar al menos un campo para actualizar (title, description, category, date, location, capacity, price)'
    });

// PATCH /api/events/:eid/status
export const eventStatusSchema = z.object({
    status: z.enum(['draft', 'published', 'cancelled', 'finished'], {
        error: 'status debe ser draft, published, cancelled o finished'
    })
});
