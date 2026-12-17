import { Router } from 'express';
import { z } from 'zod';
import { requireRole } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { leerRevision, revisarYNotificar } from '../../infrastructure/mocks/demoReview.js';

const periodoDemo = process.env.PERIODO_ACADEMICO ?? '2026-demo';
const reasonLabels: Record<string, string> = {
  bajo_rendimiento: 'Riesgo en calificaciones',
  baja_asistencia: 'Riesgo de asistencia',
};
const reviewSchema = z.object({ csrfToken: z.string().regex(/^[a-f0-9]{64}$/) }).strict();

export const dashboardRouter = Router();

dashboardRouter.get('/', requireRole('docente'), async (request, response) => {
  const user = request.user;
  const csrfToken = request.session.csrfToken;
  if (!user || !csrfToken || !user.courseId) {
    response.status(403).render('forbidden', { title: 'No hay un curso asignado a esta cuenta' });
    return;
  }

  const courseName = user.courseId === 'course-2b' ? '2.º B'
    : user.courseId === 'course-3a' ? '3.º A' : '1.º C';
  const sync = await leerRevision(courseName);
  const allowedStudents = new Set(user.studentIds);
  const visibleRisks = sync.enRiesgo.filter(({ estudiante }) => allowedStudents.has(estudiante.id));
  const alerts = visibleRisks.map(({ estudiante, motivos }) => ({
    id: estudiante.id,
    student: estudiante.nombre,
    course: estudiante.curso,
    grade: estudiante.notaPromedio ?? 0,
    attendance: estudiante.asistenciaPorcentaje ?? 0,
    risk: motivos.length > 1 ? 'critico' as const : 'alto' as const,
    category: motivos.length > 1 ? 'ambos' as const
      : motivos[0] === 'bajo_rendimiento' ? 'nota' as const : 'asistencia' as const,
    reasons: motivos.map((reason) => reasonLabels[reason]),
  }));
  const rowErrors = sync.filasInvalidas.map((error) => ({
    row: error.fila,
    message: error.mensaje,
    value: error.valor,
  }));
  const whatsappEvents = (request.session.reviewEvents ?? [])
    .filter((event) => allowedStudents.has(event.studentId));
  const reviewDate = new Intl.DateTimeFormat('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date()).toLocaleUpperCase('es');

  response.setHeader('Cache-Control', 'no-store');
  response.render('dashboard', {
    alerts,
    rowErrors,
    whatsappEvents,
    reviewSummary: request.session.reviewSummary,
    reviewDate,
    csrfToken,
    user,
    courseName,
    metrics: {
      activeCases: alerts.length,
      gradeRisks: alerts.filter((alert) => alert.category === 'nota' || alert.category === 'ambos').length,
      attendanceRisks: alerts.filter((alert) => alert.category === 'asistencia' || alert.category === 'ambos').length,
      whatsappSent: whatsappEvents.filter((event) => event.status === 'enviado').length,
    },
  });
  } catch (error) {
    next(error);
  }
});

dashboardRouter.post('/review', requireRole('docente'), requireCsrf, async (request, response) => {
  const parsed = reviewSchema.safeParse(request.body);
  const user = request.user;
  if (!parsed.success || !user?.courseId || !request.session.csrfToken) {
    response.status(400).render('forbidden', { title: 'No se pudo iniciar la revisión' });
    return;
  }

  const courseName = user.courseId === 'course-2b' ? '2.º B'
    : user.courseId === 'course-3a' ? '3.º A' : '1.º C';
  const result = await revisarYNotificar(courseName, user.studentIds, periodoDemo);
  request.session.reviewEvents = result.resumenEnvios.resultados.map((event) => ({
    studentId: event.estudianteId,
    reason: event.motivo.split('+').map((reason) => reasonLabels[reason] ?? reason).join(' · '),
    status: event.estado === 'sent' ? 'enviado'
      : event.estado === 'failed' ? 'fallido'
        : event.estado === 'no_contact' ? 'sin_contacto' : 'omitido',
    detail: event.detalle,
  }));
  request.session.reviewSummary = {
    enviados: result.resumenEnvios.enviados,
    fallidos: result.resumenEnvios.fallidos,
    omitidos: result.resumenEnvios.omitidos,
    sinContacto: result.resumenEnvios.sinContacto,
    invalidRows: result.sincronizacion.filasInvalidas.length,
  };
  response.redirect('/?review=complete');
});
