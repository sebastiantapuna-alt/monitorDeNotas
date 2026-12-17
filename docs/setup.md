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
| `DATABASE_URL` | PostgreSQL en Neon | Pendiente de conexión al flujo web |
| `SESSION_SECRET` | Firma de sesiones; obligatoria en producción (mínimo 32 caracteres) | En uso |
| `PERIODO_ACADEMICO` | Periodo usado para evitar avisos duplicados | Opcional; `2026-demo` por defecto |
| `NODE_ENV` | Entorno | Declarada en `.env.example` |

La revisión del panel y el job diario usan adaptadores simulados en memoria. `Revisar ahora` ejecuta la lectura y validación de filas, detecta los riesgos y registra avisos de prueba sin contactar a WhatsApp. Los resultados se conservan solo en memoria/sesión; el flujo web todavía no usa PostgreSQL ni Google Sheets.

## Secretos en GitHub

El workflow `daily-check.yml` necesita `APP_URL` (sin barra final) y `CRON_SECRET`, igual al de Render.

## Acceso web y cuentas de demostración

Con el servidor iniciado, abre `http://localhost:3000/`. El inicio de sesión ofrece dos perfiles ficticios:

| Perfil | Correo | Contraseña |
|---|---|---|
| Docente | `docente@demo.edu` | `DocenteDemo2026!` |
| Administrativo | `admin@demo.edu` | `AdminDemo2026!` |

El docente solo ve sus estudiantes asignados. El administrativo puede crear cuentas docentes y asignarles un curso y estudiantes de ese curso desde `/admin`. Con `DATABASE_URL`, las cuentas, estudiantes y avisos se guardan en PostgreSQL; sin esa variable se conserva el fallback en memoria para ejecutar el prototipo localmente. Las cuentas de demostración están deshabilitadas cuando `NODE_ENV=production`.

La aplicación usa sesiones `express-session` en memoria, cookies `HttpOnly`, `SameSite=Strict` y `Secure` en producción, token CSRF en formularios, límite de intentos de login, validación Zod y hashes bcrypt. El almacén de sesión predeterminado en memoria es solo para desarrollo; antes de un despliegue real hay que configurar un store persistente y una base de datos.

En producción configura `NODE_ENV=production` y genera `SESSION_SECRET` con un valor aleatorio de al menos 32 caracteres. Por ejemplo: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Nunca uses las credenciales de demostración ni datos reales de estudiantes con esta versión.

## Despliegue en Render

- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Auto-deploy: solo después de que pasen los checks de CI.
