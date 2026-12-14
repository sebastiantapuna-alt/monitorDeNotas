import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

describe('POST /api/jobs/daily-review', () => {
  const originalSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = 'secreto-de-prueba-cron';
  });

  afterEach(() => {
    process.env.CRON_SECRET = originalSecret;
  });

  it('debe rechazar con 401 si falta el header x-cron-secret', async () => {
    const res = await request(app).post('/api/jobs/daily-review');
    expect(res.status).toBe(401);
  });

  it('debe rechazar con 401 si el secreto es incorrecto', async () => {
    const res = await request(app)
      .post('/api/jobs/daily-review')
      .set('x-cron-secret', 'clave-incorrecta');
    expect(res.status).toBe(401);
  });

  it('debe responder 200 cuando el secreto es válido', async () => {
    const res = await request(app)
      .post('/api/jobs/daily-review')
      .set('x-cron-secret', 'secreto-de-prueba-cron');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});