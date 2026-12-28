---
description: Trabaja un módulo del administrador de cruceros con el flujo acordado del proyecto
argument-hint: <número del prompt, ej. 01>
---

Vamos a trabajar el módulo de cruceros número $ARGUMENTS.

1. Antes de nada, vuelve a leer `CLAUDE.md`, `AGENTS.md`, `docs/cruceros/CONTEXTO.md`, `docs/cruceros/decisiones.md` y `docs/cruceros/progreso.md`. Las reglas del repo y las decisiones registradas mandan sobre cualquier prompt.
2. Revisa `git status` y la rama actual. Si hay cambios sin commit, detente y avísame. Si estás en `main` o en `develop`, detente y propón crear la rama del módulo desde `develop` (ej. `feat/cruceros-$ARGUMENTS-<tema>`). Nunca trabajes directo en `main` ni en `develop`.
3. Abre el prompt de `docs/cruceros/prompts/` cuyo nombre empieza con `$ARGUMENTS` y sigue sus instrucciones.
4. Explora el código que vas a tocar y reutiliza lo que ya existe (guards, auditoría, componentes, utilidades) antes de crear algo nuevo.
5. Preséntame el plan y espera mi aprobación. Si el prompt contradice algo del repo o de `decisiones.md`, señálalo en el plan en lugar de elegir por tu cuenta.
6. Implementa una historia a la vez. Después de cada una: pruebas, tipos y linter en verde.
7. Al terminar: actualiza `docs/cruceros/progreso.md`, agrega a `docs/cruceros/decisiones.md` cualquier decisión nueva, muéstrame el resumen y propón el mensaje de commit según `commitlint`. No hagas commit ni push sin que te lo pida.
