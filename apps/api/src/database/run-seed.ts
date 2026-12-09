import { RoleName } from '@atlas/shared';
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
 * Seed idempotente: crea los roles base y el usuario administrador inicial.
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
    // TODO(roles): definir el catálogo de permisos `recurso.accion` y su asignación a cada rol.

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
