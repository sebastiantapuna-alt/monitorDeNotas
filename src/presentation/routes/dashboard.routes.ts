import { Router } from 'express';
import { demoStudents } from '../demo-store.js';
import { databaseConfigured, listAvisosForTeacher, listStudentsForTeacher } from '../../infrastructure/database/PostgresStore.js';

interface AlertRecord {
  id: string;
  student: string;
  course: string;
  grade: number;
  attendance: number;
  risk: 'alto' | 'critico';
  category: 'nota' | 'asistencia' | 'ambos';
  reasons: string[];
}

interface WhatsAppEvent {
  studentId: string;
  reason: string;
  status: 'enviado' | 'fallido' | 'omitido';
  detail: string;
}

const rowErrors = [
  { row: 18, message: 'El valor de asistencia no es válido', value: '—' },
  { row: 27, message: 'Falta el identificador del estudiante', value: 'Celda vacía' },
];

const whatsappEvents: WhatsAppEvent[] = [
  { studentId: 'EST-024', reason: 'Riesgo en calificaciones', status: 'enviado', detail: 'Aviso de prueba registrado' },
  { studentId: 'EST-037', reason: 'Riesgo de asistencia', status: 'fallido', detail: 'Fallo simulado; reintento pendiente' },
  { studentId: 'EST-051', reason: 'Riesgo académico y de asistencia', status: 'omitido', detail: 'Aviso del periodo ya registrado' },
];

export const dashboardRouter = Router();

dashboardRouter.get('/', async (request, response, next) => {
  try {
  if (!request.user) {
    response.redirect('/login');
    return;
  }
  if (request.user.role === 'administrativo') {
    response.redirect('/admin');
    return;
  }
  if (!request.session.csrfToken) {
    response.status(403).render('forbidden', { title: 'Sesión no válida' });
    return;
  }

  const courseName = request.user.courseId === 'course-2b' ? '2.º B'
    : request.user.courseId === 'course-3a' ? '3.º A' : '1.º C';
  const visibleStudents = databaseConfigured
    ? (await listStudentsForTeacher(request.user)).map((student) => ({
      id: student.id,
      name: student.nombre,
      courseId: student.curso,
      grade: student.nota_promedio ?? 0,
      attendance: student.asistencia_porcentaje ?? 0,
    }))
    : demoStudents.filter((student) =>
      student.courseId === request.user?.courseId
        && request.user.studentIds.includes(student.id));
  const alerts: AlertRecord[] = visibleStudents
    .map((student) => {
      const reasons = [
        ...(student.grade < 51 ? ['Nota por debajo del mínimo de 51'] : []),
        ...(student.attendance < 70 ? ['Asistencia menor al 70 %'] : []),
      ];
      return {
        id: student.id,
        student: student.name,
        course: courseName,
        grade: student.grade,
        attendance: student.attendance,
        risk: reasons.length === 2 ? 'critico' as const : 'alto' as const,
        category: reasons.length === 2 ? 'ambos' as const
          : student.grade < 51 ? 'nota' as const : 'asistencia' as const,
        reasons,
      };
    })
    .filter((student) => student.reasons.length > 0);
  const visibleEvents = databaseConfigured
    ? (await listAvisosForTeacher(request.user)).map((aviso) => ({
      studentId: aviso.estudianteId,
      reason: aviso.motivo,
      status: aviso.estado === 'sent' ? 'enviado' as const
        : aviso.estado === 'failed' ? 'fallido' as const : 'omitido' as const,
      detail: aviso.error ?? (aviso.estado === 'pending' ? 'Pendiente de envío' : aviso.estado === 'no_contact' ? 'Estudiante sin teléfono' : 'Aviso persistido en PostgreSQL'),
    }))
    : whatsappEvents.filter((event) => request.user?.studentIds.includes(event.studentId));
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
    whatsappEvents: visibleEvents,
    reviewDate,
    csrfToken: request.session.csrfToken,
    user: request.user,
    courseName,
    metrics: {
      activeCases: alerts.length,
      gradeRisks: alerts.filter((alert) => alert.category === 'nota' || alert.category === 'ambos').length,
      attendanceRisks: alerts.filter((alert) => alert.category === 'asistencia' || alert.category === 'ambos').length,
      whatsappSent: visibleEvents.filter((event) => event.status === 'enviado').length,
    },
  });
  } catch (error) {
    next(error);
  }
});
