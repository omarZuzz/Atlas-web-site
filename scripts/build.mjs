#!/usr/bin/env node
/**
 * Build del monorepo (`npm run build`).
 *
 * Hostinger despliega un monorepo con npm workspaces desde la raíz del repositorio (`./`) y solo
 * ofrece los scripts del package.json raíz. Cada Web App elige qué compilar con DEPLOY_TARGET:
 *
 *   DEPLOY_TARGET=api → build:hostinger de @atlas/api: shared, cliente de Prisma, API y migraciones
 *   DEPLOY_TARGET=web → build:hostinger de @atlas/web: shared y Next.js
 *   sin DEPLOY_TARGET → build completo de shared, api y web (CI y desarrollo)
 */
import { execSync } from 'node:child_process';

const TARGETS = {
  api: 'npm run build:hostinger -w @atlas/api',
  web: 'npm run build:hostinger -w @atlas/web',
};

const run = (command) => {
  console.log(`\n▸ ${command}`);
  execSync(command, { stdio: 'inherit' });
};

const target = process.env.DEPLOY_TARGET?.trim().toLowerCase();

if (!target) {
  run('npm run build -w @atlas/shared');
  run('npm run build -w @atlas/api');
  run('npm run build -w @atlas/web');
} else if (Object.hasOwn(TARGETS, target)) {
  console.log(`DEPLOY_TARGET=${target}`);
  run(TARGETS[target]);
} else {
  console.error(`DEPLOY_TARGET inválido: "${target}". Usa "api" o "web".`);
  process.exit(1);
}
