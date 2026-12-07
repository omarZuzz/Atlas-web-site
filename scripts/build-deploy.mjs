#!/usr/bin/env node
/**
 * Arma la carpeta /deploy lista para subir a cPanel ("Setup Node.js App" / Phusion Passenger):
 *
 *   deploy/api  → dist, prisma, prisma.config.ts, package.json, package-lock.json, vendor/atlas-shared
 *                 Startup file: dist/main.js  ·  Luego: npm install --omit=dev && npx prisma migrate deploy
 *   deploy/web  → salida `standalone` de Next.js con public y .next/static copiados
 *                 Startup file: apps/web/server.js  ·  No requiere npm install
 *
 * Uso: npm run build:deploy   (opciones: --skip-build para reutilizar el build existente)
 */
import { execSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const deployDir = join(root, 'deploy');
const apiDir = join(root, 'apps', 'api');
const webDir = join(root, 'apps', 'web');
const sharedDir = join(root, 'packages', 'shared');
const skipBuild = process.argv.includes('--skip-build');

const step = (message) => console.log(`\n▸ ${message}`);
const run = (command, cwd = root) => execSync(command, { cwd, stdio: 'inherit' });
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const copy = (from, to) => {
  if (!existsSync(from)) throw new Error(`No existe ${relative(root, from)}: ¿corriste el build?`);
  cpSync(from, to, { recursive: true });
};

/** Elimina archivos .env que pudieran colarse en la salida (los secretos van en cPanel). */
const removeEnvFiles = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === 'node_modules') continue;
    if (statSync(full).isDirectory()) removeEnvFiles(full);
    else if (/^\.env(\..*)?$/.test(entry) && entry !== '.env.example') rmSync(full);
  }
};

// ─── 1. Build ──────────────────────────────────────────────
if (!skipBuild) {
  step('Compilando shared, api y web');
  run('npm run build');
}

step('Limpiando /deploy');
rmSync(deployDir, { recursive: true, force: true });
mkdirSync(deployDir, { recursive: true });

// ─── 2. API ────────────────────────────────────────────────
step('Armando deploy/api');
const apiOut = join(deployDir, 'api');
mkdirSync(apiOut, { recursive: true });
copy(join(apiDir, 'dist'), join(apiOut, 'dist'));
copy(join(apiDir, 'prisma'), join(apiOut, 'prisma'));
copy(join(apiDir, 'prisma.config.ts'), join(apiOut, 'prisma.config.ts'));
copy(join(apiDir, '.env.example'), join(apiOut, '.env.example'));

// @atlas/shared no está publicado en npm: se incluye como dependencia local.
const vendorShared = join(apiOut, 'vendor', 'atlas-shared');
mkdirSync(vendorShared, { recursive: true });
copy(join(sharedDir, 'dist'), join(vendorShared, 'dist'));
const sharedPkg = readJson(join(sharedDir, 'package.json'));
writeJson(join(vendorShared, 'package.json'), {
  name: sharedPkg.name,
  version: sharedPkg.version,
  private: true,
  type: sharedPkg.type,
  main: sharedPkg.main,
  types: sharedPkg.types,
  exports: sharedPkg.exports,
  dependencies: sharedPkg.dependencies,
});

const apiPkg = readJson(join(apiDir, 'package.json'));
writeJson(join(apiOut, 'package.json'), {
  name: apiPkg.name,
  version: apiPkg.version,
  private: true,
  type: apiPkg.type,
  main: 'dist/main.js',
  engines: apiPkg.engines,
  scripts: {
    start: 'node dist/main.js',
    'db:deploy': 'prisma migrate deploy',
    'db:seed': 'node dist/seed.js',
  },
  dependencies: { ...apiPkg.dependencies, [sharedPkg.name]: 'file:vendor/atlas-shared' },
  // npm ≥ 11.16 solo ejecuta scripts de instalación aprobados (Prisma necesita los suyos).
  allowScripts: Object.fromEntries(
    Object.entries(readJson(join(root, 'package.json')).allowScripts ?? {}).filter(([pkg]) =>
      /^(prisma|@prisma\/engines|argon2)@/.test(pkg),
    ),
  ),
});

step('Generando deploy/api/package-lock.json');
run(
  'npm install --package-lock-only --ignore-scripts --no-audit --no-fund --workspaces=false',
  apiOut,
);
removeEnvFiles(apiOut);

// ─── 3. Web ────────────────────────────────────────────────
step('Armando deploy/web');
const webOut = join(deployDir, 'web');
const standalone = join(webDir, '.next', 'standalone');
// La app queda en apps/web dentro del standalone (por outputFileTracingRoot = raíz del monorepo).
const webAppOut = join(webOut, 'apps', 'web');
copy(join(standalone, 'apps'), join(webOut, 'apps'));
// CloudLinux (NodeJS Selector de cPanel) reserva `node_modules` en la raíz de la app para un symlink
// a su entorno virtual. Se copia a apps/web/node_modules: Node lo resuelve igual desde server.js.
copy(join(standalone, 'node_modules'), join(webAppOut, 'node_modules'));
copy(join(webDir, '.next', 'static'), join(webAppOut, '.next', 'static'));
if (existsSync(join(webDir, 'public'))) copy(join(webDir, 'public'), join(webAppOut, 'public'));
copy(join(webDir, '.env.example'), join(webOut, '.env.example'));
// Las imágenes no se optimizan en el servidor (images.unoptimized): sharp no se usa y sus
// binarios dependen del sistema operativo donde se compiló, así que se excluyen.
for (const pkg of ['sharp', '@img']) {
  rmSync(join(webAppOut, 'node_modules', pkg), { recursive: true, force: true });
}
removeEnvFiles(webOut);

step('Listo');
console.log(`
  deploy/api  → Startup file: dist/main.js
                Por SSH: npm install --omit=dev && npx prisma migrate deploy
  deploy/web  → Startup file: apps/web/server.js

  Guía completa: README.md → "Despliegue en cPanel".
`);
