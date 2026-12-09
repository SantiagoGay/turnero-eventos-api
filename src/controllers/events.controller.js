import { eventsService } from '../services/events.service.js';
import { toEventDTO } from '../dto/event.dto.js';

// Los controllers sólo coordinan request/response: la lógica vive en los services
// y los permisos en los middlewares de autorización.

export const getEvents = async (req, res) => {
    const events = await eventsService.getPublishedEvents();
    res.status(200).json({ status: 'success', payload: events.map(toEventDTO) });
};

export const getMyEvents = async (req, res) => {
    const events = await eventsService.getEventsByOrganizer(req.user.id);
    res.status(200).json({ status: 'success', payload: events.map(toEventDTO) });
};

export const getEventById = async (req, res) => {
    const event = await eventsService.getPublishedEventById(req.params.eid);
    res.status(200).json({ status: 'success', payload: toEventDTO(event) });
};

export const createEvent = async (req, res) => {
    const event = await eventsService.createEvent(req.body, req.user.id);
    res.status(201).json({ status: 'success', payload: toEventDTO(event) });
};

export const updateEvent = async (req, res) => {
    const event = await eventsService.updateEvent(req.params.eid, req.body);
    res.status(200).json({ status: 'success', payload: toEventDTO(event) });
};

export const changeEventStatus = async (req, res) => {
    const event = await eventsService.changeStatus(req.params.eid, req.body.status);
    res.status(200).json({ status: 'success', payload: toEventDTO(event) });
};
