import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

function csrfToken(html: string): string {
  const match = html.match(/name="csrfToken" value="([a-f0-9]+)"/);
  if (!match) throw new Error('No se encontró el token CSRF en el formulario.');
  return match[1];
}

async function signIn(
  agent: ReturnType<typeof request.agent>,
  role: 'docente' | 'administrativo',
  email: string,
  password: string,
): Promise<void> {
  const loginPage = await agent.get(`/login/${role}`);
  const response = await agent.post('/login').type('form').send({
    csrfToken: csrfToken(loginPage.text),
    role,
    email,
    password,
  }).redirects(0);
  expect(response.status).toBe(302);
}

describe('Autenticación y permisos', () => {
  it('requiere sesión antes de mostrar el panel y deniega POST sin CSRF', async () => {
    const dashboard = await request(app).get('/');
    const postWithoutCsrf = await request(app).post('/login').type('form').send({
      role: 'docente',
      email: 'docente@demo.edu',
      password: 'DocenteDemo2026!',
    });

    expect(dashboard.status).toBe(302);
    expect(dashboard.headers.location).toBe('/login');
    expect(postWithoutCsrf.status).toBe(403);
  });

  it('muestra al docente solo estudiantes asignados y bloquea administración', async () => {
    const teacher = request.agent(app);
    await signIn(teacher, 'docente', 'docente@demo.edu', 'DocenteDemo2026!');

    const dashboard = await teacher.get('/');
    const adminPage = await teacher.get('/admin');

    expect(dashboard.status).toBe(200);
    expect(dashboard.text).toContain('Estudiante 01');
    expect(dashboard.text).toContain('Estudiante 03');
    expect(dashboard.text).not.toContain('Estudiante 02');
    expect(dashboard.text).not.toContain('EST-037');
    expect(adminPage.status).toBe(403);
  });

  it('permite al administrativo crear docente con estudiantes del curso y rechaza asignaciones cruzadas', async () => {
    const administrator = request.agent(app);
    await signIn(administrator, 'administrativo', 'admin@demo.edu', 'AdminDemo2026!');
    const adminPage = await administrator.get('/admin');
    const token = csrfToken(adminPage.text);
    const postWithoutCsrf = await administrator.post('/admin/teachers').type('form').send({
      email: 'sin.csrf@demo.edu',
      fullName: 'Sin CSRF',
      password: 'TemporalDemo2026!',
      courseId: 'course-2b',
      studentIds: ['EST-024'],
    });
    expect(postWithoutCsrf.status).toBe(403);

    const invalidAssignment = await administrator.post('/admin/teachers').type('form').send({
      csrfToken: token,
      email: 'cruce@demo.edu',
      fullName: 'Docente Cruce',
      password: 'TemporalDemo2026!',
      courseId: 'course-2b',
      studentIds: ['EST-037'],
    });
    expect(invalidAssignment.status).toBe(200);
    expect(invalidAssignment.text).toContain('Selecciona estudiantes válidos');

    const creation = await administrator.post('/admin/teachers').type('form').send({
      csrfToken: token,
      email: 'nueva.docente@demo.edu',
      fullName: 'Docente Nueva',
      password: 'TemporalDemo2026!',
      courseId: 'course-2b',
      studentIds: ['EST-024'],
    }).redirects(0);

    expect(creation.status).toBe(302);
    expect(creation.headers.location).toBe('/admin?created=1');
    const updatedAdminPage = await administrator.get('/admin');
    expect(updatedAdminPage.text).toContain('nueva.docente@demo.edu');
    expect(updatedAdminPage.text).not.toContain('TemporalDemo2026!');

    const newTeacher = request.agent(app);
    await signIn(newTeacher, 'docente', 'nueva.docente@demo.edu', 'TemporalDemo2026!');
    const teacherPage = await newTeacher.get('/');
    expect(teacherPage.text).toContain('Estudiante 01');
    expect(teacherPage.text).not.toContain('Estudiante 03');
  });

  it('rota el identificador de sesión al iniciar sesión y lo invalida al cerrar sesión', async () => {
    const teacher = request.agent(app);
    const loginPage = await teacher.get('/login/docente');
    const originalCookie = loginPage.headers['set-cookie']?.[0].split(';')[0];
    expect(originalCookie).toContain('monitor.sid=');
    expect(loginPage.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(loginPage.headers['set-cookie']?.[0]).toContain('SameSite=Strict');

    const login = await teacher.post('/login').type('form').send({
      csrfToken: csrfToken(loginPage.text),
      role: 'docente',
      email: 'docente@demo.edu',
      password: 'DocenteDemo2026!',
    }).redirects(0);
    const rotatedCookie = login.headers['set-cookie']?.[0].split(';')[0];
    expect(rotatedCookie).not.toBe(originalCookie);

    const dashboard = await teacher.get('/');
    const logoutToken = csrfToken(dashboard.text);
    const logout = await teacher.post('/logout').type('form').send({ csrfToken: logoutToken }).redirects(0);
    const afterLogout = await teacher.get('/');
    expect(logout.status).toBe(302);
    expect(afterLogout.status).toBe(302);
    expect(afterLogout.headers.location).toBe('/login');
  });

  it('rechaza credenciales inválidas con un mensaje genérico', async () => {
    const teacher = request.agent(app);
    const loginPage = await teacher.get('/login/docente');
    const response = await teacher.post('/login').type('form').send({
      csrfToken: csrfToken(loginPage.text),
      role: 'docente',
      email: 'docente@demo.edu',
      password: 'incorrecta',
    }).redirects(0);
    const errorPage = await teacher.get(response.headers.location);

    expect(response.status).toBe(302);
    expect(errorPage.text).toContain('Correo o contraseña incorrectos.');
    expect(errorPage.text).not.toContain('incorrecta');
  });
});
