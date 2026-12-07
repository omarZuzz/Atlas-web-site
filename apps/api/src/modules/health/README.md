# Módulo `health`

**Responsabilidad:** informar si la API está viva y si la base de datos responde. Lo usan el monitoreo y el despliegue en cPanel para confirmar que la app arrancó.

**Tablas propias:** ninguna.

**Endpoint:** `GET /<API_PREFIX>/health` (público, sin rate limit) → `{ status, db, version, timestamp }`.

Es el **módulo de referencia** de las cuatro capas:

| Capa              | Archivo                                                                       | Qué hace                                                   |
| ----------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `domain/`         | `health-report.ts`, `database-health-indicator.ts`                            | Entidad y puerto (interfaz + token). Sin NestJS ni Prisma. |
| `application/`    | `check-health.use-case.ts`                                                    | Un caso de uso; recibe el puerto por inyección.            |
| `infrastructure/` | `prisma-database-health.indicator.ts`                                         | Implementa el puerto con Prisma (`SELECT 1`).              |
| `interface/`      | `health.controller.ts`, `health-response.dto.ts`, `health-response.mapper.ts` | HTTP: controller sin lógica, DTO y mapeo.                  |
