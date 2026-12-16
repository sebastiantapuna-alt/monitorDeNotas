# S0-2: Arquitectura y seguridad

**Responsable:** Integrante 2

## Prompt

Propón diagramas C4 de Contexto y Contenedores en Mermaid y los controles OWASP Top 10 que aplican a este proyecto.

## Criterios de aceptación

- Los diagramas coinciden con la estructura real.
- Cada control indica dónde se aplica y su estado.

## Diagrama
monitorDeNotas/
├── .github/
│   └── workflows/
│       ├── ci.yml                                # Pipeline CI en Node 22: lint, build, Vitest, npm audit y Semgrep (SAST)
│       └── daily-check.yml                       # Cron diario (L-V 08:00 BO) + disparo manual hacia /api/jobs/daily-review
│
├── docs/
│   ├── arquitectura/
│   │   ├── c4-contexto.puml                      # Diagrama C4 Nivel 1: Actores y sistemas externos
│   │   ├── c4-contenedores.puml                  # Diagrama C4 Nivel 2: App web Express/EJS y PostgreSQL (Neon)
│   │   └── c4-componentes.puml                   # Diagrama C4 Nivel 3: Capas internas y flujo de revisión
│   ├── guia-ia/                                  # Estándares y plantillas de prompts del equipo (01 a 07)
│   ├── prompts/
│   │   └── 00-overview.md                        # Contexto técnico común para asistentes de IA
│   ├── api.md                                    # Especificación de rutas HTTP y seguridad del endpoint cron
│   ├── bitacora-prompts.md                       # Registro de prompts significativos y hallazgos de revisión con IA
│   ├── plan-pruebas.md                           # Estrategia de pruebas unitarias, frontera e integración
│   ├── setup.md                                  # Guía de instalación local, variables de entorno y Render
│   └── README.md                                 # Índice general de la documentación
│
├── src/
│   ├── domain/                                   # Capa 1: Entidades y reglas de negocio puras (sin dependencias)
│   │   ├── Estudiante.ts                         # Entidad estudiante y validación de rangos (0–100)
│   │   ├── ReglaDeRiesgo.ts                      # Evaluación de umbrales: nota < 51 o asistencia < 70 %
│   │   └── Aviso.ts                              # Entidad de notificación y clave única (estudiante, motivo, periodo)
│   │
│   ├── application/                              # Capa 2: Casos de uso y contratos (Puertos)
│   │   ├── ports/
│   │   │   ├── LectorHojaPort.ts                 # Contrato de lectura de planillas de notas/asistencia
│   │   │   ├── NotificadorWhatsAppPort.ts        # Contrato de envío de alertas por mensajería
│   │   │   ├── RepositorioEnviosPort.ts          # Contrato de persistencia y consulta anti-duplicados
│   │   │   └── RepositorioUsuariosPort.ts        # Contrato de autenticación y roles
│   │   ├── SincronizarHoja.ts                    # Caso de uso: lectura y filtrado de filas válidas vs. inválidas
│   │   ├── DetectarRiesgo.ts                     # Caso de uso: aplica ReglaDeRiesgo sobre los registros limpios
│   │   └── EnviarAvisos.ts                       # Caso de uso: envío idempotente sin repetir avisos en el periodo
│   │
│   ├── infrastructure/                           # Capa 3: Adaptadores externos, persistencia y Mocks
│   │   ├── database/
│   │   │   ├── schema.sql                        # Tablas PostgreSQL (Neon) con índice único anti-duplicados
│   │   │   ├── PostgresEnviosRepository.ts       # Implementación real de RepositorioEnviosPort en Neon
│   │   │   └── PostgresUsuariosRepository.ts     # Implementación real de usuarios y hashes bcrypt
│   │   ├── sheets/
│   │   │   └── GoogleSheetsAdapter.ts            # Adaptador real con googleapis y cuenta de servicio
│   │   ├── whatsapp/
│   │   │   └── WhatsAppCloudAdapter.ts           # Adaptador real hacia Meta WhatsApp Cloud API (plantillas)
│   │   └── mocks/
│   │       ├── MockSheetsAdapter.ts              # Datos simulados para desarrollo y pruebas (USE_MOCK_ADAPTERS=true)
│   │       └── MockWhatsAppAdapter.ts            # Simulador de envíos sin consumir cuota real
│   │
│   ├── presentation/                             # Capa 4: Entrada HTTP, seguridad web y vistas EJS
│   │   ├── controllers/
│   │   │   ├── AuthController.ts                 # Controlador de inicio y cierre de sesión
│   │   │   ├── DashboardController.ts            # Controlador de listado de riesgo y botón "Revisar ahora"
│   │   │   └── JobsController.ts                 # Controlador del disparador automático /api/jobs/daily-review
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts                # Control de sesión (express-session) y autorización por rol
│   │   │   ├── csrf.middleware.ts                # Protección contra Cross-Site Request Forgery en formularios
│   │   │   └── validate.middleware.ts            # Validación estricta de entradas con Zod
│   │   ├── routes/
│   │   │   ├── auth.routes.ts                    # Rutas públicas de autenticación (/login, /logout)
│   │   │   ├── dashboard.routes.ts               # Rutas protegidas del docente y director
│   │   │   └── jobs.routes.ts                    # Ruta automatizada protegida con header x-cron-secret
│   │   └── views/
│   │       ├── login.ejs                         # Formulario de acceso con token CSRF
│   │       └── dashboard.ejs                     # Panel de estudiantes en riesgo, motivos y errores de fila
│   │
│   ├── app.ts                                    # Instancia de Express 5 (helmet, sesiones, rutas) exportada para tests
│   └── server.ts                                 # Punto de arranque del servidor HTTP en el puerto configurado
│
├── tests/                                        # Pruebas automatizadas (Vitest + Supertest)
│   ├── health.test.ts                            # Verificación de disponibilidad del servicio (GET /health)
│   ├── daily-review.test.ts                      # Seguridad del endpoint cron (401 sin secreto vs. 200 autorizado)
│   ├── regla-riesgo.test.ts                      # Pruebas unitarias en valores límite (50 vs 51 y 69 % vs 70 %)
│   ├── revision-riesgo.integration.test.ts       # Flujo completo HU-01 y HU-02 con mocks (filas malas e idempotencia)
│   └── auth.test.ts                              # Pruebas de acceso, contraseñas hasheadas y permisos por rol (HU-03)
│
├── .env.example                                  # Plantilla de variables de entorno (sin secretos reales)
├── .gitignore                                    # Exclusión de .env, node_modules/, dist/ y coverage/
├── eslint.config.mjs                             # Reglas de análisis estático de código (ESLint)
├── package.json                                  # Dependencias y scripts (dev, build, start, lint, test)
├── package-lock.json                             # Árbol exacto de dependencias para instalaciones reproducibles
├── tsconfig.json                                 # Configuración estricto de TypeScript (ESM / NodeNext)
└── README.md                                     # Instrucciones de despliegue, arquitectura y declaración de IA