# Setup

Requisitos: Node.js 20.19 o superior (recomendado 22 LTS) y npm. El CI usa Node 22.

## Instalación

```bash
npm ci
cp .env.example .env
```

El proyecto todavía **no carga `.env` automáticamente**. Define las variables en la terminal o arranca así:

```bash
npx tsx watch --env-file=.env src/server.ts
```

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor con recarga |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta `dist/server.js` |
| `npm run lint` | ESLint |
| `npm test` | Vitest |

## Variables de entorno

| Variable | Uso | Estado |
|---|---|---|
| `PORT` | Puerto (3000 por defecto) | En uso |
| `CRON_SECRET` | Protege la revisión diaria | En uso |
| `DATABASE_URL` | PostgreSQL en Neon | Pendiente |
| `SESSION_SECRET` | Firma de sesiones | Pendiente |
| `USE_MOCK_ADAPTERS` | Usar adaptadores simulados | Pendiente |
| `NODE_ENV` | Entorno | Declarada en `.env.example` |

## Secretos en GitHub

El workflow `daily-check.yml` necesita `APP_URL` (sin barra final) y `CRON_SECRET`, igual al de Render.

## Despliegue en Render

- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Auto-deploy: solo después de que pasen los checks de CI.
