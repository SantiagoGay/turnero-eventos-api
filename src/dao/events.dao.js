import { EventModel } from '../models/Event.js';

// Los modelos de Mongoose sólo se importan en los DAO
class EventsDao {
    async getAll(filters = {}) {
        return await EventModel.find(filters).lean();
    }
}

export const eventsDao = new EventsDao();
