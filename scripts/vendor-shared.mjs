#!/usr/bin/env node
/**
 * Copia @atlas/shared (ya compilado) dentro de apps/api/dist/node_modules/@atlas/shared.
 *
 * En Hostinger solo viajan a producción la salida (apps/api/dist) y node_modules, no la carpeta
 * packages/. El enlace de workspace node_modules/@atlas/shared → packages/shared queda roto y la
 * API no arranca ("Cannot find module '@atlas/shared'"). Node busca primero en el node_modules más
 * cercano al archivo, así que en producción se usa esta copia. Solo lo ejecuta `build:hostinger`.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const sharedDir = path.join(root, 'packages', 'shared');
const target = path.join(root, 'apps', 'api', 'dist', 'node_modules', '@atlas', 'shared');

if (!existsSync(path.join(sharedDir, 'dist'))) {
  console.error('Falta packages/shared/dist: compila @atlas/shared antes de copiarlo.');
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(path.join(sharedDir, 'package.json'), path.join(target, 'package.json'));
cpSync(path.join(sharedDir, 'dist'), path.join(target, 'dist'), { recursive: true });

console.log(`@atlas/shared copiado en ${path.relative(root, target)}`);
