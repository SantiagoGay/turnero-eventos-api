import { eventsDao } from '../dao/events.dao.js';

// El repository es la puerta de entrada a los datos para los services.
// Recibe el DAO por constructor: cambiar la persistencia no afecta a las capas superiores.
class EventsRepository {
    constructor(dao) {
        this.dao = dao;
    }

    async getAll(filters = {}) {
        return await this.dao.getAll(filters);
    }
}

export const eventsRepository = new EventsRepository(eventsDao);
