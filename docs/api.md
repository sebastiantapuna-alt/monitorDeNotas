# API

## Rutas implementadas

### GET /health

Público. Responde `200`:

```json
{ "status": "ok", "service": "alerta-temprana-escolar" }
```

### GET /

Requiere sesión de docente. Ejecuta la sincronización de demostración y muestra solo estudiantes asignados, riesgos y filas inválidas del curso.

### POST /review

Requiere sesión de docente y token CSRF. Ejecuta sincronización, detección de riesgos y notificaciones simuladas para sus estudiantes asignados. Redirige al panel con resumen y eventos de la ejecución guardados en la sesión. No envía mensajes reales.

### POST /api/jobs/daily-review

Requiere el header `x-cron-secret`. Ejecuta el mismo flujo de revisión con los adaptadores simulados y responde con el número de estudiantes en riesgo, filas inválidas y resultados de avisos.

| Código | Caso |
|---|---|
| 200 | Secreto válido; revisión ejecutada |
| 401 | Falta el secreto o es incorrecto |
| 500 | El servidor no tiene `CRON_SECRET` |

Las rutas de revisión usan actualmente adaptadores simulados en memoria. Los repositorios PostgreSQL están implementados, pero no se conectan al panel porque las cuentas y los estudiantes de demostración aún no se persisten ni tienen IDs UUID compatibles.
