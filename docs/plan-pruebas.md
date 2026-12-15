# Plan de pruebas

Responsable: Sebastian. Cada integrante prueba el código que escribe.

Herramientas: Vitest, Supertest, ESLint, Semgrep y npm audit.

## Niveles

- **Unitarias:** regla de riesgo y casos de uso, con adaptadores simulados.
- **Integración:** rutas HTTP con Supertest.
- **Manual:** flujo completo con la hoja de prueba y los números del equipo.

## Casos

| ID | Caso | Esperado | Estado |
|---|---|---|---|
| T01 | GET /health | 200 | Escrito |
| T02 | Revisión sin secreto | 401 | Escrito |
| T03 | Revisión con secreto incorrecto | 401 | Escrito |
| T04 | Revisión con secreto válido | 200 | Escrito |
| T05 | Nota 50 | En riesgo | Pendiente |
| T06 | Nota 51 y asistencia 70 % | Sin riesgo | Pendiente |
| T07 | Asistencia 69 % | En riesgo | Pendiente |
| T08 | Fila vacía, no numérica o fuera de 0 a 100 | Error de fila y continúa | Pendiente |
| T09 | Revisión repetida en el mismo periodo | No reenvía | Pendiente |
| T10 | WhatsApp rechaza el envío | Estado Fallido | Pendiente |
| T11 | Credenciales incorrectas | Mensaje genérico | Pendiente |
| T12 | Docente accede a curso ajeno | 403 | Pendiente |
| T13 | Formulario sin token CSRF | Rechazado | Pendiente |

"Escrito" indica que la prueba existe en el repositorio; que pase se comprueba en el pipeline.

## Criterio de salida

Lint, build, pruebas, npm audit y Semgrep en verde, y ningún defecto que bloquee HU-01 a HU-03.
