# Prompts de trabajo — Alerta Temprana Escolar

## Contexto común

Adjunta este contexto en cada prompt:

> Proyecto web de alerta temprana para secundaria. Lee Google Sheets, detecta nota menor a 51 o asistencia menor a 70 % y avisa por WhatsApp sin duplicar.
>
> **Stack:** TypeScript (ESM), Node.js, Express 5, EJS, PostgreSQL (Neon), Vitest, GitHub Actions y Render.
>
> **Estructura:** `src/domain`, `src/application`, `src/infrastructure`, `src/presentation`, `tests/`.

## Reglas para el asistente

- El dominio no depende de librerías ni de otras capas.
- Los imports relativos terminan en `.js`.
- Usa datos ficticios; no incluyas credenciales, tokens ni datos de estudiantes o familias.
- No agregues dependencias sin aprobación del equipo.
- Antes de cambiar archivos, presenta un plan breve y verificable.
- Propón soluciones simples que el equipo pueda explicar y mantener.

## Índice de prompts

| Fase | Archivo | Tarea | Responsable | Revisa |
|---|---|---|---|---|
| S0-1 | [01-requisitos.md](./01-requisitos.md) | Requisitos y Design Thinking | Integrante 1 | Integrante 2 |
| S0-2 | [02-arquitectura-seguridad.md](./02-arquitectura-seguridad.md) | Arquitectura y seguridad | Integrante 2 | Integrante 3 |
| S0-3 | [03-dominio-datos.md](./03-dominio-datos.md) | Regla de riesgo y modelo de datos | Integrante 3 | Integrante 4 |
| S0-4 | [04-adaptadores-mock.md](./04-adaptadores-mock.md) | Puertos y adaptadores simulados | Integrante 4 | Sebastian |
| S0-5 | [05-cicd-despliegue.md](./05-cicd-despliegue.md) | Pipeline y despliegue | Sebastian | Integrante 1 |
| S1-1 | [06-vistas.md](./06-vistas.md) | Vista de riesgo | Integrante 1 | Integrante 3 |
| S1-2 | [07-autenticacion.md](./07-autenticacion.md) | Sesión y roles | Integrante 2 | Sebastian |
| S1-3 | [08-casos-de-uso-repositorios.md](./08-casos-de-uso-repositorios.md) | Casos de uso y repositorios | Integrante 3 | Integrante 2 |
| S1-4 | [09-pruebas-revision-diaria.md](./09-pruebas-revision-diaria.md) | Pruebas y revisión diaria | Sebastian | Integrante 4 |
| S1-5 | [10-adaptadores-reales.md](./10-adaptadores-reales.md) | Integraciones reales | Integrante 4 | Integrante 1 |

