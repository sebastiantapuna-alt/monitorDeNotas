import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

describe('GET /', () => {
  it('debe mostrar solo el curso del docente autenticado', async () => {
    const agent = request.agent(app);
    const loginPage = await agent.get('/login/docente');
    const token = loginPage.text.match(/name="csrfToken" value="([a-f0-9]+)"/)?.[1];
    if (!token) throw new Error('No se encontró el token CSRF de login.');
    await agent.post('/login').type('form').send({
      csrfToken: token,
      role: 'docente',
      email: 'docente@demo.edu',
      password: 'DocenteDemo2026!',
    });
    const response = await agent.get('/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Panel docente | Monitor de Notas');
    expect(response.text).toContain('Entorno de demostración.');
    expect(response.text).toContain('Estudiante 01');
    expect(response.text).toContain('Estudiante 03');
    expect(response.text).not.toContain('Estudiante 02');
    expect(response.text).toContain('Errores en los datos');
    expect(response.text).toContain('Avisos de WhatsApp');
    expect(response.text).toContain('Omitido · duplicado');
    expect(response.text).toContain('Aviso del periodo ya registrado');
    expect(response.text).toContain('Los valores 51 y 70 % no generan alerta');
    expect(response.text).toContain('Revisar ahora');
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
