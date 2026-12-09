import mongoose from 'mongoose';

export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'finished'];

// Evento: una clase, un taller o un turno grupal con fecha, lugar y cupo
const eventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: '' },
        category: { type: String, required: true, trim: true },
        date: { type: Date, required: true },
        location: { type: String, required: true, trim: true },
        capacity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0, default: 0 },
        status: { type: String, enum: EVENT_STATUSES, default: 'draft' },
        // Referencia al usuario que creó el evento: define quién puede modificarlo
        organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true, index: true }
    },
    { timestamps: true }
);

export const EventModel = mongoose.model('events', eventSchema);
