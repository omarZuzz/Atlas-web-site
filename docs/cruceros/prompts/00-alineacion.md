# Prompt 00 — Alineación con el proyecto (sin escribir código)

En el panel de Claude, en modo Plan, escribe: `Ejecuta @docs/cruceros/prompts/00-alineacion.md`

---

Vamos a empezar el módulo de paquetes de cruceros. Su documentación está en `docs/cruceros/` y se escribió fuera de este repositorio, así que puede no coincidir con lo que ya construimos. **Tu tarea es alinearla con el proyecto antes de programar. En este paso no escribes código ni cambias la base de datos.** Lo que ya existe en el repo y en sus reglas manda sobre `docs/cruceros/`.

## 1. Lee lo que ya sabe el proyecto

- `CLAUDE.md` y `AGENTS.md` de la raíz, y todo lo que haya en `.claude/` (configuración, comandos, agentes, skills).
- La documentación existente: dónde están las historias de usuario (como HU-PWD-02 y HU-SEG-02), su formato, decisiones de arquitectura y cualquier registro de progreso.
- `apps/api`: módulos Nest, cómo se protegen las rutas (guards, decoradores de permisos), cómo se registra la auditoría, el formato de errores y de paginación, la validación (DTO), el `schema.prisma`, `prisma.config.ts`, las migraciones y cómo se generan los ids.
- `apps/web`: estructura del administrador, layout, componentes, cómo llama a la API.
- `packages/`: tipos, utilidades o UI compartidos.
- Convenciones de git: `commitlint.config.mjs`, nombres de rama y los últimos 30 commits (`git log --oneline -30`).

## 2. Lee el material nuevo

`docs/cruceros/CONTEXTO.md`, `docs/cruceros/historias-de-usuario.md` (encabezados y la Épica 0), `docs/cruceros/atlas_modulo_cruceros.sql` (solo convenciones: ids, nombres, timestamps) y los títulos de `docs/cruceros/prompts/`.

## 3. Entrégame un informe de alineación

Una tabla con columnas **Tema · Qué dice docs/cruceros · Qué hace el repo · Propuesta**, revisando como mínimo:

1. Código de las historias: propone un prefijo coherente con el proyecto (ej. `HU-CRU-01`) y el mapeo de los códigos actuales HU-01 a HU-53.
2. Ubicación y formato de la documentación de historias y de decisiones.
3. Prefijo y versión de las rutas de la API, y nombres de módulos Nest.
4. Sesión, guards y formato de las claves de permiso (el script carga claves como `packages.edit`; ¿coinciden con las del repo?).
5. Auditoría: servicio existente y nombres de `action`.
6. Formato de errores, paginación y validación.
7. Generación de ids y convenciones de `schema.prisma` (nombres de modelos, `@map`, timestamps).
8. Flujo de migraciones de Prisma y si el script SQL encaja tal cual o necesita ajustes (incluidas columnas calculadas y CHECK).
9. Pruebas: ubicación, utilidades y base de pruebas.
10. Administrador web: rutas, componentes y manejo de formularios.
11. Variables de entorno, ramas y mensajes de commit.
12. Cualquier historia de `docs/cruceros` que se cruce con algo ya construido o planificado (permisos, auditoría, archivos, avisos).

Al final, lista las preguntas que necesitas que yo decida y **detente**.

## 4. Solo después de que yo apruebe

1. Ajusta `docs/cruceros/CONTEXTO.md`, `docs/cruceros/historias-de-usuario.md` y los prompts de `docs/cruceros/prompts/` a las convenciones del repo, incluido el renombre de códigos de historia en todos los archivos.
2. Si el proyecto guarda la documentación en otro lugar o formato, muévela allí y actualiza las rutas en todos los archivos.
3. Crea `docs/cruceros/decisiones.md` (una línea por decisión: fecha, decisión, motivo, historias afectadas) con lo que acordemos.
4. Crea `docs/cruceros/progreso.md` con una fila por historia (código, título, estado, rama o commit, notas).
5. Agrega al `CLAUDE.md` de la raíz, sin borrar nada, la línea `@docs/cruceros/CONTEXTO.md` y esta regla: "Al terminar trabajo del módulo de cruceros, actualiza `docs/cruceros/progreso.md` y registra en `docs/cruceros/decisiones.md` toda decisión nueva".
6. Muéstrame el diff y propón el mensaje de commit según `commitlint`.
