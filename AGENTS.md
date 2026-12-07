# AGENTS.md: convenciones de Atlas Travel

Reglas obligatorias para cualquier IA o persona que escriba código en este repositorio.
Si una regla choca con una petición, avisa antes de romperla.

## 1. Arquitectura en una frase

Monolito modular en un solo repo con **npm workspaces**:

- `apps/api` es una API REST en NestJS con Prisma y MySQL.
- `apps/web` es Next.js con el sitio público y el panel `/admin`.
- `packages/shared` (`@atlas/shared`) guarda los contratos que usan las dos apps.

**La web solo habla con la API por HTTP** (`src/lib/api-client.ts`). Nunca importa nada de `apps/api` ni accede a la base de datos.

```
packages/shared  ←──  apps/api
       ↑
       └────────────  apps/web  ──HTTP──▶  apps/api
```

## 2. Reglas de la API (`apps/api`)

### Capas por módulo (`src/modules/<modulo>/`)

| Capa              | Contiene                                                                             | Puede depender de                                            |
| ----------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `domain/`         | Entidades, value objects e interfaces de repositorio/puertos con su token (`Symbol`) | Nada externo: **ni NestJS ni Prisma**                        |
| `application/`    | Casos de uso: **una clase por acción** (`create-package.use-case.ts`)                | `domain/` de su módulo y servicios públicos de otros módulos |
| `infrastructure/` | Repositorios con Prisma y clientes de servicios externos que implementan los puertos | `domain/`, `PrismaService`                                   |
| `interface/`      | Controllers, DTO (`class-validator` + Swagger) y mappers de respuesta                | `application/`                                               |

- **Inversión de dependencias:** el caso de uso recibe el repositorio con `@Inject(TOKEN)` y tipa contra la interfaz. Nunca recibe `PrismaService` ni `PrismaClient`.
- **Controllers sin lógica:** validan la entrada (DTO), llaman a un caso de uso y devuelven el resultado ya mapeado.
- **Cada módulo es dueño de sus tablas.** Un módulo no consulta tablas de otro. Si necesita datos de otro módulo, usa el servicio público que ese módulo exporta en `exports` de su `*.module.ts`. La tabla de dueños está en el README de cada módulo.
- **Validación de entrada:** siempre en el DTO. El `ValidationPipe` global rechaza campos no declarados.
- **Errores:** lanza las `HttpException` de NestJS (`NotFoundException`, etc.). El filtro global ya produce el formato `ApiError` y oculta los detalles internos en producción.
- **Seguridad por defecto:** todas las rutas exigen sesión (`JwtAuthGuard` global).
  - Para abrir una ruta, usa `@Public()`.
  - Para restringirla por rol, usa `@Roles(RoleName.ADMIN, ...)`.
  - Para obtener el usuario, usa `@CurrentUser()`.
- **Auditoría:** toda acción que cree, modifique o elimine datos del panel debe registrarse a través del servicio público del módulo `audit`.
- **Fechas:** se guardan en UTC. **Dinero:** `Decimal`, nunca `Float`.

### Base de datos (Prisma 7)

- El esquema está en `apps/api/prisma/schema.prisma`. Tablas y columnas van en `snake_case` (`@@map`/`@map`) y todas llevan `createdAt` y `updatedAt`.
- El SQL debe funcionar en **MySQL 8 y MariaDB 10.6+**: nada de funciones exclusivas de un motor.
- Cada cambio de esquema necesita su migración: `npm run db:migrate -- --name <descripcion>`. Nunca edites una migración ya aplicada.

## 3. Reglas de la web (`apps/web`)

- Usa App Router. Los Server Components son el valor por defecto; agrega `'use client'` solo cuando haga falta.
- **No se crean rutas bajo `/api`**: esa ruta es de NestJS.
- Los datos se obtienen con `apiClient` y un esquema de `@atlas/shared`. Las páginas públicas usan ISR (`revalidate` + tags `entidad:slug`).
- Estilos con Tailwind 4. **Los colores, fuentes, radios y sombras solo se definen en `@theme` (`src/app/globals.css`)**; no se escriben hex sueltos en los componentes.
- **El copy no va en JSX:** vive en `src/data/` (y, más adelante, en la API). Textos en español de Chile; moneda en formato `$1.048 USD` (`formatUsd`).
- Accesibilidad:
  - Usa `<button>` y `<a>` reales.
  - Pon `aria-label` en los botones que solo tienen icono.
  - Usa `alt=""` en las imágenes decorativas.
- El `proxy.ts` de `/admin` es solo una barrera de experiencia de usuario: **el permiso lo valida siempre la API**.

## 4. Nombres

| Qué                       | Convención                                             | Ejemplo                                                                                 |
| ------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Archivos y carpetas       | `kebab-case` + sufijo de rol                           | `create-package.use-case.ts`, `prisma-package.repository.ts`, `package-response.dto.ts` |
| Clases, interfaces, tipos | `PascalCase`                                           | `CreatePackageUseCase`, `PackageRepository`                                             |
| Tokens de inyección       | `UPPER_SNAKE_CASE`                                     | `PACKAGE_REPOSITORY`                                                                    |
| Variables y funciones     | `camelCase`                                            | `findBySlug`                                                                            |
| Componentes React         | archivo `kebab-case.tsx`, componente `PascalCase`      | `site-header.tsx` → `SiteHeader`                                                        |
| Tests                     | `*.spec.ts` (api, Jest) · `*.test.ts(x)` (web, Vitest) |                                                                                         |

## 5. Prohibido

- Usar `any` (ESLint lo marca como error). Si no conoces el tipo, usa `unknown` y luego acótalo.
- Escribir secretos, contraseñas, tokens o datos reales de clientes en el código, en los tests o en los commits. Todo eso va en variables de entorno, documentadas en el `.env.example` correspondiente.
- Loguear contraseñas, tokens o cookies (el logger los oculta, pero no los pases a propósito).
- Usar `PrismaClient` o `PrismaService` fuera de `infrastructure/`.
- Que un módulo consulte las tablas de otro.
- Inventar datos comerciales (precios, destinos, partners). Si falta contenido, déjalo como `TODO(contenido)`.
- Desactivar reglas de lint o de TypeScript para que algo "pase".

## 6. Crear un módulo nuevo (paso a paso)

Toma como referencia `apps/api/src/modules/health/`.

1. **Carpeta.** Crea `src/modules/<modulo>/` con `domain/`, `application/`, `infrastructure/`, `interface/`, `<modulo>.module.ts` y `README.md`. En el README indica la responsabilidad del módulo, sus tablas y de qué otros módulos depende.
2. **Esquema.** Agrega los modelos en `schema.prisma` bajo un comentario `// ─── Módulo <modulo> ───` y corre `npm run db:migrate -- --name <modulo>-init`.
3. **Dominio.** Define la entidad y la interfaz del repositorio con su token:
   ```ts
   export interface PackageRepository {
     findBySlug(slug: string): Promise<Package | null>;
   }
   export const PACKAGE_REPOSITORY = Symbol('PACKAGE_REPOSITORY');
   ```
4. **Aplicación.** Escribe un caso de uso por acción, con `@Inject(PACKAGE_REPOSITORY)`, y su `*.spec.ts` usando un repositorio falso.
5. **Infraestructura.** Implementa el repositorio con `PrismaService`. Ahí se hace el mapeo entre el registro de Prisma y la entidad.
6. **Interfaz.**
   - Crea los DTO de entrada (`class-validator` + `@ApiProperty`), el mapper de salida y el controller.
   - El controller llama a un solo caso de uso por endpoint.
   - Protege los endpoints con `@Roles(...)` o márcalos con `@Public()`.
7. **Contratos compartidos.** Agrega en `packages/shared` el esquema Zod de la respuesta y la ruta en `ApiRoutes`.
8. **Módulo.**
   - Registra en `<modulo>.module.ts` el controller, los casos de uso y `{ provide: TOKEN, useClass: PrismaXRepository }`.
   - Exporta solo el servicio público que necesiten otros módulos.
   - Importa el módulo en `app.module.ts`.
9. **Web.** Consume el endpoint con `apiClient` y el esquema compartido. Si es una página pública, usa ISR con un tag, y desde la API llama a `WEB_REVALIDATE_URL` al publicar.
10. **Verificación.** Corre `npm run lint && npm run typecheck && npm run test && npm run build`.

## 7. Commits y calidad

- Usa **Conventional Commits** (`feat(packages): crear endpoint de listado`). `commitlint` los valida.
- Husky ejecuta `lint-staged` (ESLint + Prettier) antes de cada commit.
- El CI corre formato, lint, typecheck, tests, build y el paquete de despliegue.
