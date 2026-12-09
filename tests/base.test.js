import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, stopTestServer, createClient } from './helpers/setup.js';

let client;

before(async () => {
    client = createClient(await startTestServer());
});

after(stopTestServer);

describe('Pre-entrega 1: base del proyecto', () => {
    it('GET /api/health responde que el servidor está activo', async () => {
        const res = await client.request('GET', '/api/health');
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { status: 'ok', message: 'Servidor activo' });
    });

    it('GET /api/events devuelve una lista vacía cuando no hay eventos publicados', async () => {
        const res = await client.request('GET', '/api/events');
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { status: 'success', payload: [] });
    });


    it('una ruta inexistente responde 404', async () => {
        const res = await client.request('GET', '/api/no-existe');
        assert.equal(res.status, 404);
        assert.equal(res.body.status, 'error');
    });

    it('un JSON mal formado responde 400', async () => {
        const res = await client.request('POST', '/api/sessions/register', '{mal json');
        assert.equal(res.status, 400);
    });
});
