import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { createTeacher, demoCourses, demoStudents, listTeachers } from '../demo-store.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import { requireCsrf } from '../middlewares/csrf.middleware.js';
import { databaseConfigured, createTeacher as createPersistentTeacher, listTeachers as listPersistentTeachers } from '../../infrastructure/database/PostgresStore.js';

export const adminRouter = Router();
const teacherSchema = z.object({
  csrfToken: z.string().regex(/^[a-f0-9]{64}$/),
  email: z.string().trim().email().max(254),
  fullName: z.string().trim().min(2).max(80),
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
  courseId: z.string().min(1),
  studentIds: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)])
    .transform((value) => Array.isArray(value) ? value : [value]),
}).strict();

async function renderAdmin(request: Request, response: Response, options: { error?: string; created?: boolean } = {}): Promise<void> {
  if (!request.user || !request.session.csrfToken) {
    response.status(403).render('forbidden', { title: 'Acceso denegado' });
    return;
  }

  response.setHeader('Cache-Control', 'no-store');
  response.render('admin', {
    csrfToken: request.session.csrfToken,
    courses: demoCourses.filter((course) => course.schoolId === request.user?.schoolId),
    students: demoStudents,
    teachers: databaseConfigured
      ? await listPersistentTeachers(request.user.schoolId)
      : listTeachers(request.user.schoolId),
    error: options.error,
    created: options.created ?? false,
  });
}

adminRouter.get('/admin', requireRole('administrativo'), async (request, response, next) => {
  try { await renderAdmin(request, response, { created: request.query.created === '1' }); } catch (error) { next(error); }
});

adminRouter.post('/admin/teachers', requireRole('administrativo'), requireCsrf, async (request, response) => {
  const parsedTeacher = teacherSchema.safeParse(request.body);
  if (!parsedTeacher.success) {
    renderAdmin(request, response, { error: 'Revisa los datos: correo válido, nombre de 2 a 80 caracteres, contraseña de 12 a 72 caracteres, curso y al menos un estudiante.' });
    return;
  }

  const { email, fullName, password, courseId, studentIds } = parsedTeacher.data;
  const administrator = request.user;
  if (!administrator) {
    response.status(403).render('forbidden', { title: 'Acceso denegado' });
    return;
  }

    const result = databaseConfigured
      ? await createPersistentTeacher({
        email,
        fullName,
        password,
        courseId,
        studentIds,
      }, administrator.schoolId)
      : await createTeacher({
    email,
    fullName,
    password,
    courseId,
    studentIds,
      }, administrator.schoolId);

  if (result !== 'created') {
    const errors: Record<Exclude<typeof result, 'created'>, string> = {
      'email-exists': 'Ya existe una cuenta con ese correo.',
      'invalid-course': 'El curso no pertenece a esta institución.',
      'invalid-students': 'Selecciona estudiantes válidos que pertenezcan al curso indicado.',
    };
    renderAdmin(request, response, { error: errors[result] });
    return;
  }

  response.redirect('/admin?created=1');
});
