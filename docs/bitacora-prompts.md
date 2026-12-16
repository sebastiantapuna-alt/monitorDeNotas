# Bitácora de uso de IA

Registra aquí cada uso real de un asistente. Los ejemplos sugeridos están en [Guía de uso de IA](./guia-ia/README.md); no los registres como si se hubieran ejecutado.

| Fecha | Integrante | Prompt o tarea | Archivos/cambios | Verificación y revisión humana |
|---|---|---|---|---|
| 2026-12-15 | Usuario | Crear una interfaz web docente para el monitor de notas | Ruta y vista del panel, estilos responsive, filtros y datos de demostración; pruebas de dashboard; documentación de setup | 6 tests pasaron con Vitest en un hilo; lint y build pasaron. Pendiente revisión humana. |
| 2026-12-15 | Usuario | Adaptar el panel al plan Scrum y las historias MVP HU-01, HU-02 y HU-03 | Estados simulados de avisos WhatsApp y anti-duplicados, rol de prueba, criterios exactos de riesgo, copy de simulación y prueba del dashboard | 6 tests pasaron con Vitest en un hilo; lint y build pasaron. Pendiente revisión humana. |
| 2026-12-15 | Usuario | Implementar autenticación y permisos de prototipo para docentes y administrativos | Login por rol, sesiones express-session, bcrypt, CSRF, validación Zod, asignación de cursos/estudiantes, pruebas, setup y actualización segura de Vitest | 11 tests, lint, build y auditoría completa de dependencias pasaron. Pendiente revisión humana. |

## Reglas

- No incluir nombres, notas, teléfonos ni otra información real de estudiantes o familias.
- No pegar contraseñas, tokens, secretos ni valores de `.env`.
- Anotar si la IA propuso código, pruebas, documentación o solo un plan.
- Indicar quién revisó la salida y qué verificación se ejecutó; no marcar una prueba como pasada sin haberla corrido.
