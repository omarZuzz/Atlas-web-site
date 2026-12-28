# Módulo de cruceros · Cómo trabajarlo con Claude Code en VS Code

Contenido:

- `docs/cruceros/CONTEXTO.md`: contexto del módulo.
- `docs/cruceros/historias-de-usuario.md`: historias de usuario v2.
- `docs/cruceros/atlas_modulo_cruceros.sql`: tablas del módulo (se aplica como migración de Prisma; no lo ejecutes a mano).
- `docs/cruceros/decisiones.md`: decisiones tomadas y pendientes (mandan sobre historias y prompts).
- `docs/cruceros/progreso.md`: estado de cada historia.
- `docs/cruceros/prompts/`: `00-alineacion.md` y un prompt por módulo.
- `.claude/commands/cruceros.md`: comando `/cruceros` con el flujo de trabajo fijo.

## Regla de oro

El repositorio es la única fuente de verdad. Lo que Claude Code sabe del proyecto vive en `CLAUDE.md`, `AGENTS.md`, `.claude/` y `docs/`, no en las conversaciones. Por eso toda decisión queda escrita en `docs/cruceros/decisiones.md` y todo avance en `docs/cruceros/progreso.md`.

## Paso 0 — Alineación (hecho el 2026-12-09)

Ya se ejecutó: la documentación quedó alineada con el repo, con códigos `HU-CRU-NN`, `RNF-CRU-NN` y `EP-CRU-NN`. `00-alineacion.md` se conserva como registro y no se vuelve a ejecutar. Pasos que se siguieron:

1. Rama `cruceros-alineacion`.
2. Conversación nueva, modo **Plan**.
3. `Ejecuta @docs/cruceros/prompts/00-alineacion.md`.
4. Revisa el informe, decide las preguntas y aprueba. Claude ajusta la documentación a las convenciones del repo, crea `decisiones.md` y `progreso.md` y conecta `CONTEXTO.md` desde el `CLAUDE.md` de la raíz.
5. Commit.

## Ramas

- `main`: producción. Solo recibe lo que ya se probó en `develop`.
- `develop`: desarrollo. Junta los módulos terminados para probarlos juntos.
- `feat/cruceros-NN-<tema>`: una rama por módulo, creada desde `develop`. Se borra después de unirla a `develop`.

Nunca se trabaja directo en `main` ni en `develop`.

## Por cada módulo

1. Desde `develop` actualizada, crea la rama del módulo (ej. `feat/cruceros-01-fundamentos`) y súbela a GitHub.
2. Conversación nueva, modo **Plan**.
3. Escribe `/cruceros 01` (o el número que sigue).
4. Revisa el plan, responde y aprueba.
5. Al terminar, revisa `progreso.md` y `decisiones.md`, haz el commit en la rama del módulo y súbela.
6. Con lint, tipos, pruebas y build en verde, une la rama a `develop`, súbela y borra la rama del módulo.
7. Prueba `develop`. Cuando todo esté bien, pásala a `main` y despliega.

| Orden | Prompt                                | Historias                                                                      |
| ----- | ------------------------------------- | ------------------------------------------------------------------------------ |
| 0     | `00-alineacion.md`                    | Ninguna: solo documentación                                                    |
| 1     | `01-fundamentos.md`                   | Prisma, HU-CRU-50, HU-CRU-51, base de HU-CRU-52                                |
| 2     | `02-tipo-de-cambio.md`                | HU-CRU-40, HU-CRU-41, HU-CRU-14                                                |
| 3     | `03-catalogos.md`                     | HU-CRU-01 a HU-CRU-09 (dos partes)                                             |
| 4     | `04-paquete-datos-salidas-tarifas.md` | HU-CRU-10 a HU-CRU-13                                                          |
| 5     | `05-itinerarios-y-ruta.md`            | HU-CRU-15 a HU-CRU-18                                                          |
| 6     | `06-contenido-comercial.md`           | HU-CRU-19 a HU-CRU-23                                                          |
| 7     | `07-gestion-y-aprobacion.md`          | HU-CRU-24 a HU-CRU-29, HU-CRU-34, HU-CRU-35, HU-CRU-52, HU-CRU-53 (dos partes) |
| 8     | `08-vigencia-y-tareas.md`             | HU-CRU-30 a HU-CRU-33 y Cron Jobs de cPanel                                    |

## Si cambian las historias

Cambia primero `docs/cruceros/historias-de-usuario.md` en el repo (por ejemplo pidiéndoselo a Claude Code) y regístralo en `decisiones.md`. El documento compartido en Claude es la versión para el equipo de negocio; si lo editan allí, trae los cambios al repo antes del siguiente módulo.
