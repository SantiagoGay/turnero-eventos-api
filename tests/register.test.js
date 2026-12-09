import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startTestServer, stopTestServer, clearDatabase, createClient } from './helpers/setup.js';

let client;

const userData = (overrides = {}) => ({
    first_name: 'Ana',
    last_name: 'Pérez',
    email: 'ana@mail.com',
    password: 'Secreta123',
    ...overrides
});

const register = (body) => client.request('POST', '/api/sessions/register', body);
const findUserInDb = (email) => mongoose.connection.db.collection('users').findOne({ email });

before(async () => {
    client = createClient(await startTestServer());
});

after(stopTestServer);
beforeEach(clearDatabase);

describe('POST /api/sessions/register', () => {
    it('registra un usuario y normaliza el email', async () => {
        const res = await register(userData({ email: '  Ana@Mail.com ' }));

        assert.equal(res.status, 201);
        assert.equal(res.body.status, 'success');
        assert.equal(res.body.payload.email, 'ana@mail.com');
        assert.equal(res.body.payload.first_name, 'Ana');
        assert.equal(res.body.payload.role, 'user');
        assert.ok(res.body.payload.id);
    });

    it('la respuesta no incluye la contraseña', async () => {
        const res = await register(userData());
        assert.equal(res.status, 201);
        assert.equal('password' in res.body.payload, false);
        assert.equal(JSON.stringify(res.body).includes('Secreta123'), false);
    });

    it('guarda la contraseña hasheada con bcrypt, no en texto plano', async () => {
        await register(userData());
        const user = await findUserInDb('ana@mail.com');

        assert.notEqual(user.password, 'Secreta123');
        assert.match(user.password, /^\$2[aby]\$10\$/);
    });

    it('responde 400 si faltan campos obligatorios', async () => {
        const res = await register({ email: 'ana@mail.com' });
        assert.equal(res.status, 400);
        assert.deepEqual(res.body, { status: 'error', message: 'Faltan campos obligatorios' });
    });

    it('responde 400 y detalla los campos si faltan nombre y apellido', async () => {
        const res = await register({ email: 'ana@mail.com', password: 'Secreta123' });
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Faltan campos obligatorios');
        const fields = res.body.errors.map((e) => e.field).sort();
        assert.deepEqual(fields, ['first_name', 'last_name']);
    });

    it('responde 400 si el body está vacío', async () => {
        const res = await client.request('POST', '/api/sessions/register');
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Faltan campos obligatorios');
    });

    it('responde 400 si un campo obligatorio viene vacío', async () => {
        const res = await register(userData({ first_name: '   ' }));
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Faltan campos obligatorios');
    });

    it('responde 400 si el email tiene un formato inválido', async () => {
        const res = await register(userData({ email: 'no-es-un-email' }));
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'El email no tiene un formato válido');
    });

    it('responde 400 si la contraseña es demasiado corta', async () => {
        const res = await register(userData({ password: '123' }));
        assert.equal(res.status, 400);
        assert.match(res.body.message, /al menos 8 caracteres/);
    });

    it('responde 409 si el email ya está registrado (sin importar mayúsculas)', async () => {
        await register(userData());
        const res = await register(userData({ email: 'ANA@mail.com' }));
        assert.equal(res.status, 409);
        assert.deepEqual(res.body, { status: 'error', message: 'El email ya está registrado' });
    });

    it('ignora el role enviado en el body: siempre registra con rol user', async () => {
        const res = await register(userData({ role: 'admin' }));
        assert.equal(res.status, 201);
        assert.equal(res.body.payload.role, 'user');
        const user = await findUserInDb('ana@mail.com');
        assert.equal(user.role, 'user');
    });
});
