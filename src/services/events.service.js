import { eventsRepository } from '../repositories/events.repository.js';

class EventsService {
    constructor(repository) {
        this.repository = repository;
    }

    async getEvents() {
        return await this.repository.getAll();
    }
}

export const eventsService = new EventsService(eventsRepository);
