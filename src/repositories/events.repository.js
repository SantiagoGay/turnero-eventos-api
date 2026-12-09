import { eventsDao } from '../dao/events.dao.js';

// El repository es la puerta de entrada a los datos para los services.
// Recibe el DAO por constructor: cambiar la persistencia no afecta a las capas superiores.
class EventsRepository {
    constructor(dao) {
        this.dao = dao;
    }

    async getPublished() {
        return await this.dao.getAll({ status: 'published' });
    }

    async getByOrganizer(organizerId) {
        return await this.dao.getAll({ organizer: organizerId });
    }

    async getById(id) {
        return await this.dao.getById(id);
    }

    async create(eventData) {
        return await this.dao.create(eventData);
    }

    async update(id, eventData) {
        return await this.dao.update(id, eventData);
    }
}

export const eventsRepository = new EventsRepository(eventsDao);
