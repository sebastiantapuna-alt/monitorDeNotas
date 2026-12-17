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
| T05 | Nota 50 | En riesgo | Escrito |
| T06 | Nota 51 y asistencia 70 % | Sin riesgo | Escrito |
| T07 | Asistencia 69 % | En riesgo | Escrito |
| T08 | Filas inválidas de la hoja simulada | Se muestran y se excluyen del análisis | Escrito |
| T09 | Revisión repetida en el mismo periodo | No reenvía | Escrito |
| T10 | WhatsApp rechaza el envío | Estado Fallido | Escrito |
| T11 | Credenciales incorrectas | Mensaje genérico | Escrito |
| T12 | Docente accede a curso ajeno | Acceso denegado | Escrito |
| T13 | Formulario sin token CSRF | Rechazado | Escrito |
| T14 | Revisión manual en el panel | Ejecuta casos de uso y muestra resultados | Escrito |
| T15 | Reintento de un aviso fallido | Reutiliza el registro y vuelve a intentar | Escrito |
| T16 | Job diario con secreto válido | Ejecuta la revisión simulada | Escrito |

"Escrito" indica que la prueba existe en el repositorio; que pase se comprueba en el pipeline.

## Criterio de salida

Lint, build, pruebas, npm audit y Semgrep en verde, y ningún defecto que bloquee HU-01 a HU-03.
