import {
  DEFAULT_ROLE_PERMISSIONS,
  LOCKED_PERMISSION_ROLES,
  PERMISSION_DESCRIPTIONS,
  PERMISSION_KEYS,
  RoleName,
} from '@atlas/shared';
import * as argon2 from 'argon2';
import { PrismaClient } from '../generated/prisma/client.js';
import { createPrismaAdapter } from '../shared/prisma/prisma-adapter.js';
import { ARGON2_OPTIONS } from '../shared/security/argon2-password-hasher.js';

const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  ADMIN: 'Acceso total al panel administrador',
  AGENTE: 'Gestiona paquetes, salidas, tarifas y reservas',
  VENDEDOR: 'Gestiona cotizaciones y reservas de sus clientes',
};

const requireEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
};

/**
 * HU-CRU-51 · Permisos del módulo (D-19). Idempotente y sin pisar lo que se cambió en el panel:
 * - Crea las claves que falten (las existentes conservan su id, aunque sea un UUID del script).
 * - Los roles bloqueados (Administrador, D-21) reciben siempre todas las claves.
 * - Los demás roles reciben la asignación por defecto solo si aún no tienen ningún permiso
 *   del módulo; si ya se configuraron desde la pantalla de roles, no se tocan.
 */
const seedPermissions = async (prisma: PrismaClient): Promise<void> => {
  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({
      where: { key },
      update: { description: PERMISSION_DESCRIPTIONS[key] },
      create: { key, description: PERMISSION_DESCRIPTIONS[key] },
    });
  }
  const permissions = await prisma.permission.findMany({
    where: { key: { in: PERMISSION_KEYS } },
    select: { id: true, key: true },
  });
  const idOf = new Map(permissions.map((permission) => [permission.key, permission.id]));

  for (const name of Object.values(RoleName)) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name }, select: { id: true } });
    const assigned = await prisma.rolePermission.count({
      where: { roleId: role.id, permissionId: { in: [...idOf.values()] } },
    });
    const locked = LOCKED_PERMISSION_ROLES.includes(name);
    if (!locked && assigned > 0) continue;

    const keys = locked ? PERMISSION_KEYS : DEFAULT_ROLE_PERMISSIONS[name];
    await prisma.rolePermission.createMany({
      data: keys.map((key) => ({ roleId: role.id, permissionId: idOf.get(key) ?? '' })),
      skipDuplicates: true,
    });
  }
};

/**
 * Seed idempotente: crea los roles base, los permisos del módulo de cruceros y el usuario
 * administrador inicial.
 * Email y contraseña del admin vienen SIEMPRE de variables de entorno.
 */
export const runSeed = async (): Promise<void> => {
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(requireEnv('DATABASE_URL')) });

  try {
    for (const name of Object.values(RoleName)) {
      await prisma.role.upsert({
        where: { name },
        update: {},
        create: { name, description: ROLE_DESCRIPTIONS[name] },
      });
    }
    await seedPermissions(prisma);

    const email = requireEnv('SEED_ADMIN_EMAIL').toLowerCase();
    const password = requireEnv('SEED_ADMIN_PASSWORD');
    if (password.length < 12) {
      throw new Error('SEED_ADMIN_PASSWORD debe tener al menos 12 caracteres');
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.warn(`El usuario administrador ${email} ya existe: no se modifica su contraseña.`);
      return;
    }

    const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: RoleName.ADMIN } });
    await prisma.user.create({
      data: {
        email,
        name: 'Administrador',
        passwordHash: await argon2.hash(password, ARGON2_OPTIONS),
        // HU-PWD-02: la contraseña viene de una variable de entorno; se cambia al primer ingreso.
        mustChangePassword: true,
        roles: { create: { roleId: adminRole.id } },
      },
    });
    console.warn(`Usuario administrador creado: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
};
