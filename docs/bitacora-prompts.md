# Bitácora de uso de IA

Registra aquí cada uso real de un asistente. Los ejemplos sugeridos están en [Guía de uso de IA](./guia-ia/README.md); no los registres como si se hubieran ejecutado.

| Fecha | Integrante | Prompt o tarea | Archivos/cambios | Verificación y revisión humana |
|---|---|---|---|---|
| 2026-12-15 | Usuario | Crear una interfaz web docente para el monitor de notas | Ruta y vista del panel, estilos responsive, filtros y datos de demostración; pruebas de dashboard; documentación de setup | 6 tests pasaron con Vitest en un hilo; lint y build pasaron. Pendiente revisión humana. |
| 2026-12-15 | Usuario | Adaptar el panel al plan Scrum y las historias MVP HU-01, HU-02 y HU-03 | Estados simulados de avisos WhatsApp y anti-duplicados, rol de prueba, criterios exactos de riesgo, copy de simulación y prueba del dashboard | 6 tests pasaron con Vitest en un hilo; lint y build pasaron. Pendiente revisión humana. |
| 2026-12-15 | Usuario | Implementar autenticación y permisos de prototipo para docentes y administrativos | Login por rol, sesiones express-session, bcrypt, CSRF, validación Zod, asignación de cursos/estudiantes, pruebas, setup y actualización segura de Vitest | 11 tests, lint, build y auditoría completa de dependencias pasaron. Pendiente revisión humana. |
| 2026-12-16 | Adri | Revisar y documentar arquitectura C4 y API de autenticación/panel | Se completaron `docs/arquitectura/c4-contexto.puml`, `c4-contenedores.puml` y `c4-componentes.puml` en PlantUML con notas OWASP Top 10 (dónde aplica y estado); se actualizó `docs/api.md` con rutas `/login*`, `/logout`, `/`, `/admin*` y códigos 200/302/401/403/429 usando datos ficticios | Verificación pendiente por ejecución local de lint/build/test (npm no disponible en esta sesión). Pendiente revisión humana. |
| 2026-12-16 | Adri | Refactorizar autenticación en controlador y validación Zod | Se extrajeron esquemas/`validateBody` a `src/presentation/middlewares/validate.middleware.ts`; se movieron handlers a `src/presentation/controllers/AuthController.ts`; `src/presentation/routes/auth.routes.ts` quedó como wiring con imports relativos `.js` y rol `administrativo` conservado | Verificación pendiente por ejecución local de lint/build/test (npm no disponible en esta sesión). Pendiente revisión humana. |

## Reglas

- No incluir nombres, notas, teléfonos ni otra información real de estudiantes o familias.
- No pegar contraseñas, tokens, secretos ni valores de `.env`.
- Anotar si la IA propuso código, pruebas, documentación o solo un plan.
- Indicar quién revisó la salida y qué verificación se ejecutó; no marcar una prueba como pasada sin haberla corrido.
