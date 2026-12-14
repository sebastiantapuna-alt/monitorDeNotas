import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';

export const jobsRouter = Router();

function isValidSecret(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

jobsRouter.post('/daily-review', (req, res) => {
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

  // TODO (Integrante 3): Reemplazar esta respuesta ejecutando el caso de uso RevisarEstudiantesEnRiesgo
  res.status(200).json({
    status: 'ok',
    message: 'Revisión diaria ejecutada correctamente',
    timestamp: new Date().toISOString(),
  });
});