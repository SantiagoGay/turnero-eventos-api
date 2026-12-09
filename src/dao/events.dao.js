import mongoose from 'mongoose';
import { EventModel } from '../models/Event.js';

// Los modelos de Mongoose sólo se importan en los DAO
class EventsDao {
    async getAll(filters = {}) {
        return await EventModel.find(filters).sort({ date: 1 }).lean();
    }

    async getById(id) {
        if (!mongoose.isValidObjectId(id)) return null;
        return await EventModel.findById(id).lean();
    }

    async create(eventData) {
        const created = await EventModel.create(eventData);
        return created.toObject();
    }

    async update(id, updateData) {
        if (!mongoose.isValidObjectId(id)) return null;
        return await EventModel.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();
    }
}

export const eventsDao = new EventsDao();
