// Crea usuarios de prueba (uno por rol) y algunos eventos de ejemplo.
// Uso: npm run seed   (usa la base de MONGO_URL del .env)
// Es idempotente: si un usuario ya existe no se vuelve a crear.
import mongoose from 'mongoose';
import connectDB from '../config/database.config.js';
import { ROLES } from '../config/roles.config.js';
import { usersRepository } from '../repositories/users.repository.js';
import { eventsRepository } from '../repositories/events.repository.js';
import { createHash } from '../utils/hash.js';

// Contraseña de los usuarios de prueba: SEED_PASSWORD del .env, o una por defecto
// pensada sólo para desarrollo local.
const PASSWORD = process.env.SEED_PASSWORD || 'Coder1234';

const TEST_USERS = [
    { first_name: 'Ada', last_name: 'Admin', email: 'admin@turnero.com', role: ROLES.ADMIN },
    { first_name: 'Olga', last_name: 'Organizadora', email: 'organizer@turnero.com', role: ROLES.ORGANIZER },
    { first_name: 'Ulises', last_name: 'Usuario', email: 'user@turnero.com', role: ROLES.USER }
];

const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const sampleEvents = (organizer) => [
    {
        title: 'Yoga al amanecer',
        description: 'Clase de yoga para todos los niveles',
        category: 'Bienestar',
        date: inDays(7),
        location: 'Estudio Palermo',
        capacity: 15,
        price: 6000,
        status: 'published',
        organizer
    },
    {
        title: 'Taller de cerámica',
        description: 'Iniciación al torno',
        category: 'Arte',
        date: inDays(14),
        location: 'Taller San Telmo',
        capacity: 8,
        price: 12000,
        status: 'published',
        organizer
    },
    {
        title: 'Meetup de Node.js',
        description: 'Charlas cortas sobre backend',
        category: 'Tecnología',
        date: inDays(30),
        location: 'Online',
        capacity: 100,
        price: 0,
        status: 'draft',
        organizer
    }
];

const seed = async () => {
    await connectDB();
    const hash = await createHash(PASSWORD);

    const users = {};
    for (const data of TEST_USERS) {
        const existing = await usersRepository.getByEmail(data.email);
        users[data.role] = existing ?? await usersRepository.create({ ...data, password: hash });
        console.log(`${existing ? 'Ya existía' : 'Creado'}: ${data.email} (${data.role})`);
    }

    const organizerId = users[ROLES.ORGANIZER]._id;
    const ownEvents = await eventsRepository.getByOrganizer(organizerId);
    if (ownEvents.length === 0) {
        for (const event of sampleEvents(organizerId)) {
            await eventsRepository.create(event);
        }
        console.log('Creados 3 eventos de ejemplo de organizer@turnero.com');
    }

    console.log(`Contraseña de los usuarios de prueba: ${process.env.SEED_PASSWORD ? '(SEED_PASSWORD del .env)' : PASSWORD}`);
    await mongoose.disconnect();
};

seed();
