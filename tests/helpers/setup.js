// Entorno de pruebas: levanta un MongoDB en memoria (mongodb-memory-server-core)
// y la app de Express en un puerto libre. No usa ni modifica la base del .env.
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

// Las variables se definen antes de importar la app (env.config valida al importarse)
process.env.MONGO_URL ??= 'mongodb://placeholder/test';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'secreto-de-prueba';
process.env.JWT_EXPIRES_IN ??= '1h';

let mongo;
let server;

export const startTestServer = async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('turnero_eventos_test'));

    const { default: app } = await import('../../src/app.js');
    server = await new Promise((resolve) => {
        const s = app.listen(0, () => resolve(s));
    });
    return `http://localhost:${server.address().port}`;
};

export const stopTestServer = async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
};

export const clearDatabase = async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
};

// Cliente HTTP mínimo con soporte de cookies (simula un navegador)
export const createClient = (baseUrl) => {
    const cookies = new Map();

    const request = async (method, url, body) => {
        const headers = {};
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        if (cookies.size > 0) {
            headers.Cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
        }

        const res = await fetch(`${baseUrl}${url}`, {
            method,
            headers,
            body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
        });

        const setCookies = res.headers.getSetCookie();
        for (const raw of setCookies) {
            const [pair] = raw.split(';');
            const [name, ...rest] = pair.split('=');
            const value = rest.join('=');
            const expired = /expires=Thu, 01 Jan 1970/i.test(raw) || value === '';
            if (expired) cookies.delete(name.trim());
            else cookies.set(name.trim(), value);
        }

        const type = res.headers.get('content-type') || '';
        const data = type.includes('application/json') ? await res.json() : await res.text();
        return { status: res.status, body: data, setCookies };
    };

    return { request, cookies };
};
