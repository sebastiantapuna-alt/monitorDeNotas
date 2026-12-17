import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { revisarYNotificar } from '../../infrastructure/mocks/demoReview.js';

export const jobsRouter = Router();

function isValidSecret(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

jobsRouter.post('/daily-review', async (req, res) => {
  const expectedSecret = process.env.CRON_SECRET;

  if (!expectedSecret) {
    res.status(500).json({ error: 'CRON_SECRET no configurado en el servidor' });
    return;
  }

  const providedSecret = req.header('x-cron-secret') ?? '';

  if (!isValidSecret(providedSecret, expectedSecret)) {
    res.status(401).json({ error: 'No autorizado' });
    return;
  }

  const periodo = process.env.PERIODO_ACADEMICO ?? '2026-demo';
  const resultado = await revisarYNotificar(undefined, undefined, periodo);

  res.status(200).json({
    status: 'ok',
    message: 'Revisión diaria ejecutada correctamente con adaptadores de demostración',
    timestamp: new Date().toISOString(),
    periodo,
    estudiantesEnRiesgo: resultado.enRiesgo.length,
    filasInvalidas: resultado.sincronizacion.filasInvalidas.length,
    avisos: resultado.resumenEnvios,
  });
});