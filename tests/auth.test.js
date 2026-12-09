import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { startTestServer, stopTestServer, clearDatabase, createClient } from './helpers/setup.js';

let baseUrl;
let client;

const credentials = { email: 'ana@mail.com', password: 'Secreta123' };

const registerAna = () => client.request('POST', '/api/sessions/register', {
    first_name: 'Ana',
    last_name: 'Pérez',
    ...credentials
});
const login = (body = credentials) => client.request('POST', '/api/sessions/login', body);
const current = () => client.request('GET', '/api/sessions/current');
const logout = () => client.request('POST', '/api/sessions/logout');

before(async () => {
    baseUrl = await startTestServer();
});

after(stopTestServer);

beforeEach(async () => {
    await clearDatabase();
    client = createClient(baseUrl);
    await registerAna();
});

describe('Login, current y logout', () => {
    it('flujo completo: registro → login → current → logout → current da 401', async () => {
        const loginRes = await login();
        assert.equal(loginRes.status, 200);
        assert.deepEqual(loginRes.body, { status: 'success', message: 'Login correcto' });

        const me = await current();
        assert.equal(me.status, 200);
        assert.equal(me.body.status, 'success');
        assert.deepEqual(Object.keys(me.body.payload).sort(), ['email', 'id', 'role']);
        assert.equal(me.body.payload.email, 'ana@mail.com');
        assert.equal(me.body.payload.role, 'user');

        const out = await logout();
        assert.equal(out.status, 200);
        assert.deepEqual(out.body, { status: 'success', message: 'Sesión cerrada' });

        const after = await current();
        assert.equal(after.status, 401);
        assert.deepEqual(after.body, { status: 'error', message: 'No autenticado' });
    });

    it('el login setea la cookie currentUser HttpOnly, SameSite=Lax y de 1 hora', async () => {
        const res = await login();
        const cookie = res.setCookies.find((c) => c.startsWith('currentUser='));
        assert.ok(cookie, 'no se seteó la cookie currentUser');
        assert.match(cookie, /HttpOnly/i);
        assert.match(cookie, /SameSite=Lax/i);
        assert.match(cookie, /Max-Age=3600/i);
        assert.doesNotMatch(cookie, /Secure/i); // sólo en producción
    });

    it('el JWT lleva { id, email, role } y nunca la contraseña', async () => {
        await login();
        const payload = jwt.decode(client.cookies.get('currentUser'));
        assert.equal(payload.email, 'ana@mail.com');
        assert.equal(payload.role, 'user');
        assert.ok(payload.id);
        assert.ok(payload.exp);
        assert.equal('password' in payload, false);
    });

    it('acepta el email con mayúsculas y espacios', async () => {
        const res = await login({ email: '  ANA@mail.com ', password: 'Secreta123' });
        assert.equal(res.status, 200);
    });

    it('login con email inexistente responde 401 con mensaje genérico', async () => {
        const res = await login({ email: 'nadie@mail.com', password: 'Secreta123' });
        assert.equal(res.status, 401);
        assert.deepEqual(res.body, { status: 'error', message: 'Credenciales inválidas' });
        assert.equal(client.cookies.has('currentUser'), false);
    });

    it('login con contraseña incorrecta responde el mismo 401 genérico', async () => {
        const res = await login({ email: 'ana@mail.com', password: 'otraClave1' });
        assert.equal(res.status, 401);
        assert.deepEqual(res.body, { status: 'error', message: 'Credenciales inválidas' });
    });

    it('login sin email o sin password responde 400', async () => {
        const res = await login({ email: 'ana@mail.com' });
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Faltan campos obligatorios');
    });

    it('/current sin cookie responde 401', async () => {
        const res = await current();
        assert.equal(res.status, 401);
        assert.equal(res.body.message, 'No autenticado');
    });

    it('/current con un token manipulado responde 401', async () => {
        await login();
        const [header, , signature] = client.cookies.get('currentUser').split('.');
        const fakePayload = Buffer.from(JSON.stringify({ id: 'x', email: 'ana@mail.com', role: 'admin' }))
            .toString('base64url');
        client.cookies.set('currentUser', `${header}.${fakePayload}.${signature}`);

        const res = await current();
        assert.equal(res.status, 401);
    });

    it('/current con un token firmado con otro secreto responde 401', async () => {
        client.cookies.set('currentUser', jwt.sign({ id: 'x', email: 'a@a.com', role: 'admin' }, 'otro-secreto'));
        const res = await current();
        assert.equal(res.status, 401);
    });

    it('/current con un token vencido responde 401', async () => {
        const expired = jwt.sign(
            { id: 'x', email: 'ana@mail.com', role: 'user', exp: Math.floor(Date.now() / 1000) - 60 },
            process.env.JWT_SECRET
        );
        client.cookies.set('currentUser', expired);
        const res = await current();
        assert.equal(res.status, 401);
    });
});
