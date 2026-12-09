import { eventsRepository } from '../repositories/events.repository.js';
import { NotFoundError, ConflictError } from '../utils/errors.js';

// Los permisos (rol y propiedad del evento) ya los verificaron los middlewares de
// autorización: este service sólo aplica las reglas de negocio de los eventos.
class EventsService {
    constructor(repository) {
        this.repository = repository;
    }

    // Listado público: sólo eventos publicados
    async getPublishedEvents() {
        return await this.repository.getPublished();
    }

    // Eventos de un organizador, en cualquier estado (incluye borradores)
    async getEventsByOrganizer(organizerId) {
        return await this.repository.getByOrganizer(organizerId);
    }

    async getEventById(id) {
        const event = await this.repository.getById(id);
        if (!event) {
            throw new NotFoundError(`No se encontró el evento con el id: ${id}`);
        }
        return event;
    }

    // Detalle público: un borrador o un evento inexistente se responden igual (404)
    async getPublishedEventById(id) {
        const event = await this.repository.getById(id);
        if (!event || event.status !== 'published') {
            throw new NotFoundError(`No se encontró el evento con el id: ${id}`);
        }
        return event;
    }

    async createEvent(eventData, organizerId) {
        return await this.repository.create({ ...eventData, organizer: organizerId });
    }

    async updateEvent(id, eventData) {
        const event = await this.getEventById(id);
        this.#assertNotCancelled(event);
        return await this.repository.update(id, eventData);
    }

    async changeStatus(id, status) {
        const event = await this.getEventById(id);
        this.#assertNotCancelled(event);
        return await this.repository.update(id, { status });
    }

    #assertNotCancelled(event) {
        if (event.status === 'cancelled') {
            throw new ConflictError('No se puede modificar un evento cancelado');
        }
    }
}

export const eventsService = new EventsService(eventsRepository);
