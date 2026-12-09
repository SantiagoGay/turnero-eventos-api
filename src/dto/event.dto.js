// Forma pública de un evento
export const toEventDTO = (event) => ({
    id: String(event._id),
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    location: event.location,
    capacity: event.capacity,
    price: event.price,
    status: event.status,
    organizer: String(event.organizer)
});
