# API

## Implementado

### GET /health

Público. Responde `200`:

```json
{ "status": "ok", "service": "alerta-temprana-escolar" }
```

### POST /api/jobs/daily-review

Requiere el header `x-cron-secret`.

| Código | Caso |
|---|---|
| 200 | Secreto válido. Devuelve `status`, `message` y `timestamp` |
| 401 | Falta el secreto o es incorrecto |
| 500 | El servidor no tiene `CRON_SECRET` |

**Pendiente:** hoy solo responde; todavía no ejecuta la revisión de estudiantes.

## Planificado

Las rutas de inicio de sesión, lista de riesgo y "Revisar ahora" se documentan aquí cuando existan.
