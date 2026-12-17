# API

Todas las respuestas usan datos ficticios de demostración. No se exponen secretos, tokens ni credenciales reales.

## Implementado

### GET /health

Público. Responde `200`:

```json
{ "status": "ok", "service": "alerta-temprana-escolar" }
```

### Autenticación

| Método | Ruta | Auth | Descripción | Respuestas |
|---|---|---|---|---|
| GET | `/login` | No | Redirige al login de docente | `302` |
| GET | `/login/docente` | No | Formulario de login docente (CSRF en sesión) | `200`, `302` (si ya autenticado) |
| GET | `/login/administrativo` | No | Formulario de login administrativo (CSRF en sesión) | `200`, `302` (si ya autenticado) |
| POST | `/login` | No (requiere CSRF) | Valida credenciales con Zod+bcrypt y crea sesión | `302` éxito/redirección por rol, `302` a `/login/{rol}?error=invalid` credenciales inválidas, `403` CSRF inválido, `429` demasiados intentos o servicio ocupado |
| POST | `/logout` | Sesión + CSRF | Cierra sesión y limpia cookie | `302` a `/login`, `403` CSRF inválido |

Notas:
- Mensaje de error genérico ante credenciales incorrectas.
- Rate limit de login: máximo 5 intentos por ventana de 15 minutos (por IP), respuesta `429` con `Retry-After`.

### Panel y administración

| Método | Ruta | Auth | Descripción | Respuestas |
|---|---|---|---|---|
| GET | `/` | Sesión docente | Panel docente con estudiantes asignados (datos ficticios) | `200`, `302` a `/login` sin sesión, `302` a `/admin` si rol administrativo, `403` sesión sin token CSRF |
| GET | `/admin` | Sesión rol `administrativo` | Panel de administración de docentes/asignaciones | `200`, `302` a `/login` sin sesión, `403` rol no autorizado/sesión inválida |
| POST | `/admin/teachers` | Sesión rol `administrativo` + CSRF | Crea docente y asigna curso/estudiantes (demo en memoria) | `302` a `/admin?created=1` éxito, `200` con error de validación/negocio, `302` a `/login` sin sesión, `403` rol/CSRF inválido |

### Jobs

### POST /api/jobs/daily-review

Requiere el header `x-cron-secret`.

| Código | Caso |
|---|---|
| 200 | Secreto válido. Devuelve `status`, `message` y `timestamp` |
| 401 | Falta el secreto o es incorrecto |
| 500 | El servidor no tiene `CRON_SECRET` |

**Pendiente:** hoy solo responde; todavía no ejecuta la revisión de estudiantes.

## Planificado

- Revisión real de estudiantes en riesgo y registro de avisos.
- Integraciones reales Google Sheets/WhatsApp.
- Documentar endpoints de consulta de riesgo cuando existan.
