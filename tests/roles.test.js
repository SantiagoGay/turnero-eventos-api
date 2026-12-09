import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startTestServer, stopTestServer, clearDatabase, createClient } from './helpers/setup.js';

let baseUrl;
let anon;
let user;
let organizer;
let otherOrganizer;
let admin;
const ids = {};

const PASSWORD = 'Secreta123';
const users = () => mongoose.connection.db.collection('users');

// Registra por la API pública y, si hace falta, sube el rol directo en la base
// (como haría un admin o el seed). Devuelve un cliente con la sesión iniciada.
const createSession = async (email, role = 'user') => {
    const client = createClient(baseUrl);
    const res = await client.request('POST', '/api/sessions/register', {
        first_name: 'Test',
        last_name: role,
        email,
        password: PASSWORD
    });
    ids[email] = res.body.payload.id;
    if (role !== 'user') await users().updateOne({ email }, { $set: { role } });
    await client.request('POST', '/api/sessions/login', { email, password: PASSWORD });
    return client;
};

const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

const eventData = (overrides = {}) => ({
    title: 'Taller de cerámica',
    description: 'Iniciación al torno',
    category: 'Arte',
    date: inDays(10),
    location: 'San Telmo',
    capacity: 8,
    price: 12000,
    ...overrides
});

before(async () => {
    baseUrl = await startTestServer();
});

after(stopTestServer);

beforeEach(async () => {
    await clearDatabase();
    anon = createClient(baseUrl);
    user = await createSession('user@mail.com');
    organizer = await createSession('orga@mail.com', 'organizer');
    otherOrganizer = await createSession('otra@mail.com', 'organizer');
    admin = await createSession('admin@mail.com', 'admin');
});

describe('Rutas privadas sin sesión → 401', () => {
    for (const [method, url] of [
        ['GET', '/api/sessions/current'],
        ['POST', '/api/events'],
        ['GET', '/api/events/mine'],
        ['PUT', '/api/events/0123456789abcdef01234567'],
        ['PATCH', '/api/events/0123456789abcdef01234567/status'],
        ['GET', '/api/users'],
        ['PATCH', '/api/users/0123456789abcdef01234567/role']
    ]) {
        it(`${method} ${url}`, async () => {
            const res = await anon.request(method, url, method === 'GET' ? undefined : {});
            assert.equal(res.status, 401);
            assert.deepEqual(res.body, { status: 'error', message: 'No autenticado' });
        });
    }
});

describe('POST /api/events', () => {
    it('con rol user → 403', async () => {
        const res = await user.request('POST', '/api/events', eventData());
        assert.equal(res.status, 403);
        assert.deepEqual(res.body, { status: 'error', message: 'No tenés permisos para realizar esta acción' });
    });

    it('con rol organizer → 201 y queda como organizador', async () => {
        const res = await organizer.request('POST', '/api/events', eventData());
        assert.equal(res.status, 201);
        assert.equal(res.body.payload.title, 'Taller de cerámica');
        assert.equal(res.body.payload.organizer, ids['orga@mail.com']);
        assert.equal(res.body.payload.status, 'draft');
    });

    it('con rol admin → 201', async () => {
        const res = await admin.request('POST', '/api/events', eventData({ status: 'published' }));
        assert.equal(res.status, 201);
        assert.equal(res.body.payload.status, 'published');
    });

    it('ignora un organizer enviado en el body', async () => {
        const res = await organizer.request('POST', '/api/events', eventData({ organizer: ids['otra@mail.com'] }));
        assert.equal(res.body.payload.organizer, ids['orga@mail.com']);
    });

    it('datos inválidos → 400 (capacity 0, precio negativo, fecha pasada)', async () => {
        for (const bad of [{ capacity: 0 }, { price: -1 }, { date: '2020-01-01' }, { title: '' }]) {
            const res = await organizer.request('POST', '/api/events', eventData(bad));
            assert.equal(res.status, 400, JSON.stringify(bad));
        }
    });
});

describe('Propiedad de los eventos', () => {
    let eventId;

    beforeEach(async () => {
        const res = await organizer.request('POST', '/api/events', eventData());
        eventId = res.body.payload.id;
    });

    it('el organizer modifica su propio evento → 200', async () => {
        const res = await organizer.request('PUT', `/api/events/${eventId}`, { capacity: 20 });
        assert.equal(res.status, 200);
        assert.equal(res.body.payload.capacity, 20);
    });

    it('otro organizer intenta modificar el evento ajeno → 403', async () => {
        const res = await otherOrganizer.request('PUT', `/api/events/${eventId}`, { capacity: 20 });
        assert.equal(res.status, 403);
        const status = await otherOrganizer.request('PATCH', `/api/events/${eventId}/status`, { status: 'cancelled' });
        assert.equal(status.status, 403);
    });

    it('un user intenta modificar un evento → 403', async () => {
        const res = await user.request('PUT', `/api/events/${eventId}`, { capacity: 20 });
        assert.equal(res.status, 403);
    });

    it('el admin modifica el evento de otro organizador → 200', async () => {
        const res = await admin.request('PUT', `/api/events/${eventId}`, { title: 'Editado por admin' });
        assert.equal(res.status, 200);
        assert.equal(res.body.payload.title, 'Editado por admin');
    });

    it('modificar un evento inexistente → 404', async () => {
        const res = await admin.request('PUT', '/api/events/0123456789abcdef01234567', { capacity: 3 });
        assert.equal(res.status, 404);
    });

    it('publicar, cancelar y luego no poder modificar el evento cancelado', async () => {
        const published = await organizer.request('PATCH', `/api/events/${eventId}/status`, { status: 'published' });
        assert.equal(published.status, 200);
        assert.equal(published.body.payload.status, 'published');

        const cancelled = await organizer.request('PATCH', `/api/events/${eventId}/status`, { status: 'cancelled' });
        assert.equal(cancelled.body.payload.status, 'cancelled');

        const edit = await organizer.request('PUT', `/api/events/${eventId}`, { capacity: 50 });
        assert.equal(edit.status, 409);
    });

    it('el listado público sólo muestra eventos publicados', async () => {
        let res = await anon.request('GET', '/api/events');
        assert.deepEqual(res.body.payload, []);
        assert.equal((await anon.request('GET', `/api/events/${eventId}`)).status, 404);

        await organizer.request('PATCH', `/api/events/${eventId}/status`, { status: 'published' });
        res = await anon.request('GET', '/api/events');
        assert.equal(res.body.payload.length, 1);
        assert.equal((await anon.request('GET', `/api/events/${eventId}`)).status, 200);
    });

    it('GET /api/events/mine devuelve los eventos propios, incluidos los borradores', async () => {
        const mine = await organizer.request('GET', '/api/events/mine');
        assert.equal(mine.status, 200);
        assert.equal(mine.body.payload.length, 1);

        const others = await otherOrganizer.request('GET', '/api/events/mine');
        assert.deepEqual(others.body.payload, []);

        assert.equal((await user.request('GET', '/api/events/mine')).status, 403);
    });
});

describe('Rutas administrativas', () => {
    it('GET /api/users con organizer → 403', async () => {
        const res = await organizer.request('GET', '/api/users');
        assert.equal(res.status, 403);
    });

    it('GET /api/users con user → 403', async () => {
        assert.equal((await user.request('GET', '/api/users')).status, 403);
    });

    it('GET /api/users con admin → 200 y sin contraseñas', async () => {
        const res = await admin.request('GET', '/api/users');
        assert.equal(res.status, 200);
        assert.equal(res.body.payload.length, 4);
        assert.ok(res.body.payload.every((u) => !('password' in u)));
    });

    it('el admin promueve a un user a organizer y el cambio rige de inmediato', async () => {
        assert.equal((await user.request('POST', '/api/events', eventData())).status, 403);

        const res = await admin.request('PATCH', `/api/users/${ids['user@mail.com']}/role`, { role: 'organizer' });
        assert.equal(res.status, 200);
        assert.equal(res.body.payload.role, 'organizer');

        // Misma cookie: el rol se lee de la base en cada petición
        assert.equal((await user.request('POST', '/api/events', eventData())).status, 201);
        assert.equal((await user.request('GET', '/api/sessions/current')).body.payload.role, 'organizer');
    });

    it('cambiar a un rol inexistente → 400', async () => {
        const res = await admin.request('PATCH', `/api/users/${ids['user@mail.com']}/role`, { role: 'superadmin' });
        assert.equal(res.status, 400);
    });

    it('un organizer no puede cambiar roles → 403', async () => {
        const res = await organizer.request('PATCH', `/api/users/${ids['orga@mail.com']}/role`, { role: 'admin' });
        assert.equal(res.status, 403);
    });
});

describe('Sesión de un usuario eliminado', () => {
    it('con un JWT válido de un usuario que ya no existe → 401', async () => {
        await users().deleteOne({ email: 'user@mail.com' });
        const res = await user.request('GET', '/api/sessions/current');
        assert.equal(res.status, 401);
    });
});
