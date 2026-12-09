import { eventsService } from '../services/events.service.js';

// Los controllers sólo coordinan request/response: la lógica vive en los services
export const getEvents = async (req, res) => {
    const events = await eventsService.getEvents();
    res.status(200).json({ status: 'success', payload: events });
};
