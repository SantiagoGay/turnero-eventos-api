import mongoose from 'mongoose';

// Campos mínimos de un evento (clase, taller o turno con cupo).
// En las próximas entregas se suma el organizador y las reglas de negocio.
const eventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: '' },
        category: { type: String, required: true, trim: true },
        date: { type: Date, required: true },
        location: { type: String, required: true, trim: true },
        capacity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0, default: 0 },
        status: {
            type: String,
            enum: ['draft', 'published', 'cancelled', 'finished'],
            default: 'draft'
        }
    },
    { timestamps: true }
);

export const EventModel = mongoose.model('events', eventSchema);
