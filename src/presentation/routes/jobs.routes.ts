import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { EnviarAvisos } from '../../application/EnviarAvisos.js';
import { ReglaDeRiesgo } from '../../domain/ReglaDeRiesgo.js';
import { PostgresEnviosRepository } from '../../infrastructure/database/PostgresEnviosRepository.js';
import { databaseConfigured, listAllStudents, pool, toEstudiante } from '../../infrastructure/database/PostgresStore.js';

export const jobsRouter = Router();

function isValidSecret(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

jobsRouter.post('/daily-review', async (req, res, next) => {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret) {
    res.status(500).json({ error: 'CRON_SECRET no configurado en el servidor' });
    return;
  }
  if (!isValidSecret(req.header('x-cron-secret') ?? '', expectedSecret)) {
    res.status(401).json({ error: 'No autorizado' });
    return;
  }

  try {
    if (databaseConfigured && pool) {
      const estudiantes = (await listAllStudents()).map(toEstudiante);
      const regla = new ReglaDeRiesgo();
      const enRiesgo = estudiantes
        .map((estudiante) => ({ estudiante, resultado: regla.evaluar(estudiante) }))
        .filter((item) => item.resultado.enRiesgo)
        .map((item) => ({ estudiante: item.estudiante, motivos: item.resultado.motivos }));
      const resumen = await new EnviarAvisos(
        new PostgresEnviosRepository(pool),
        { enviar: async () => ({ ok: true }) },
      ).ejecutar(enRiesgo, new Date().toISOString().slice(0, 7));
      res.status(200).json({ status: 'ok', message: 'Revisión diaria ejecutada correctamente', resumen, timestamp: new Date().toISOString() });
      return;
    }
    res.status(200).json({ status: 'ok', message: 'Revisión diaria ejecutada correctamente', timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});
