import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

function csrfToken(html: string): string {
  const match = html.match(/name="csrfToken" value="([a-f0-9]+)"/);
  if (!match) throw new Error('No se encontró el token CSRF en el formulario.');
  return match[1];
}

async function signInAsTeacher(agent: ReturnType<typeof request.agent>): Promise<void> {
  const loginPage = await agent.get('/login/docente');
  await agent.post('/login').type('form').send({
    csrfToken: csrfToken(loginPage.text),
    role: 'docente',
    email: 'docente@demo.edu',
    password: 'DocenteDemo2026!',
  });
}

describe('GET / y POST /review', () => {
  it('muestra riesgos y filas inválidas de la hoja simulada, limitados al curso', async () => {
    const agent = request.agent(app);
    await signInAsTeacher(agent);
    const response = await agent.get('/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Panel docente | Monitor de Notas');
    expect(response.text).toContain('Entorno de demostración.');
    expect(response.text).toContain('Estudiante 01');
    expect(response.text).toContain('Estudiante 03');
    expect(response.text).not.toContain('Estudiante 02');
    expect(response.text).toContain('Fila 18');
    expect(response.text).toContain('Fila 27');
    expect(response.text).toContain('Avisos de WhatsApp');
    expect(response.text).toContain('Los valores 51 y 70 % no generan alerta');
    expect(response.text).toContain('action="/review"');
    expect(response.text).toContain('Revisar ahora');
  });

  it('rechaza la revisión manual sin CSRF y luego muestra el resultado del caso de uso', async () => {
    const agent = request.agent(app);
    await signInAsTeacher(agent);
    const dashboard = await agent.get('/');
    const token = csrfToken(dashboard.text);

    const missingCsrf = await agent.post('/review').type('form').send({});
    expect(missingCsrf.status).toBe(403);

    const firstReview = await agent.post('/review').type('form').send({ csrfToken: token }).redirects(0);
    expect(firstReview.status).toBe(302);
    const firstResult = await agent.get('/');
    expect(firstResult.text).toContain('Revisión completada:');
    expect(firstResult.text).toContain('1 enviados (simulados)');
    expect(firstResult.text).toContain('1 sin contacto');
    expect(firstResult.text).toContain('2 filas inválidas');
    expect(firstResult.text).toContain('EST-024');
    expect(firstResult.text).toContain('EST-051');

    const nextToken = csrfToken(firstResult.text);
    await agent.post('/review').type('form').send({ csrfToken: nextToken }).redirects(0);
    const repeatedResult = await agent.get('/');
    expect(repeatedResult.text).toContain('1 omitidos por duplicado');
    expect(repeatedResult.text).not.toContain('EST-037');
  });

  it('debe servir los estilos y el comportamiento del panel', async () => {
    const stylesheetResponse = await request(app).get('/styles.css');
    const scriptResponse = await request(app).get('/dashboard.js');

    expect(stylesheetResponse.status).toBe(200);
    expect(stylesheetResponse.type).toContain('text/css');
    expect(scriptResponse.status).toBe(200);
    expect(scriptResponse.type).toContain('javascript');
  });
});
