import { PASSWORD_POLICY, RoleName, UserStatus } from '@atlas/shared';
import * as argon2 from 'argon2';
import { createInterface } from 'node:readline/promises';
import { PASSWORD_VIOLATION_MESSAGES } from '../modules/auth/application/auth-messages.js';
import { internalPasswordViolations } from '../modules/auth/domain/password-policy.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { createPrismaAdapter } from '../shared/prisma/prisma-adapter.js';
import { ARGON2_OPTIONS } from '../shared/security/argon2-password-hasher.js';

/**
 * Herramienta de consola para crear (o restablecer) un usuario del panel.
 * La contraseña NUNCA se pasa como argumento (quedaría en el historial de la terminal):
 * se pide de forma oculta o se lee de la variable CREATE_USER_PASSWORD (uso no interactivo).
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CreateUserOptions = {
  email?: string;
  name?: string;
  role?: string;
  resetPassword: boolean;
  /** HU-PWD-02: la contraseña queda como inicial y se pide cambiarla al ingresar. */
  forceChange: boolean;
};

const USAGE = `
Uso:
  npm run user:create
  npm run user:create -- --email ana@atlastravel.cl --name "Ana Pérez" --role ADMIN
  npm run user:create -- --email ana@atlastravel.cl --reset-password

Opciones:
  --email <correo>     Correo del usuario (se guarda en minúsculas).
  --name <nombre>      Nombre visible.
  --role <rol>         ${Object.values(RoleName).join(' | ')} (por defecto ADMIN).
  --reset-password     Si el usuario ya existe, cambia su contraseña y lo desbloquea.
  --no-force-change    No pedir el cambio de contraseña en el primer ingreso
                       (por defecto se pide, HU-PWD-02).
  --help               Muestra esta ayuda.

Lo que falte se pregunta en la terminal. La contraseña siempre se pide oculta
(o se toma de la variable de entorno CREATE_USER_PASSWORD).
`;

export const parseArgs = (argv: string[]): CreateUserOptions | 'help' => {
  const options: CreateUserOptions = { resetPassword: false, forceChange: true };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = (): string => {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Falta el valor de ${arg}`);
      }
      i += 1;
      return value;
    };
    switch (arg) {
      case '--email':
        options.email = next();
        break;
      case '--name':
        options.name = next();
        break;
      case '--role':
        options.role = next();
        break;
      case '--reset-password':
        options.resetPassword = true;
        break;
      case '--no-force-change':
        options.forceChange = false;
        break;
      case '--help':
      case '-h':
        return 'help';
      default:
        throw new Error(`Opción desconocida: ${arg}\n${USAGE}`);
    }
  }
  return options;
};

export const validateEmail = (value: string): string => {
  const email = value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new Error(`Correo inválido: ${value}`);
  return email;
};

export const validateRole = (value: string): RoleName => {
  const role = value.trim().toUpperCase();
  const valid = Object.values(RoleName) as string[];
  if (!valid.includes(role)) {
    throw new Error(`Rol inválido: ${value}. Usa ${valid.join(', ')}`);
  }
  return role as RoleName;
};

/** Misma política que el panel (HU-PWD-04). */
export const validatePassword = (password: string, email: string): void => {
  const violations = internalPasswordViolations(password, email);
  if (violations.length > 0) {
    throw new Error(violations.map((rule) => PASSWORD_VIOLATION_MESSAGES[rule]).join(' '));
  }
};

/** Lee una línea sin mostrar lo que se escribe (solo en terminales interactivas). */
const askHidden = (question: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      reject(new Error('Terminal no interactiva: define CREATE_USER_PASSWORD'));
      return;
    }
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk: string): void => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          cleanup();
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          stdout.write('\n');
          reject(new Error('Cancelado'));
          return;
        }
        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };
    const cleanup = (): void => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
    };
    stdin.on('data', onData);
  });

const askPassword = async (email: string): Promise<string> => {
  const fromEnv = process.env.CREATE_USER_PASSWORD;
  if (fromEnv) {
    validatePassword(fromEnv, email);
    return fromEnv;
  }
  const password = await askHidden(
    `Contraseña (mín. ${PASSWORD_POLICY.minLengthInternal} caracteres, con letra y número): `,
  );
  validatePassword(password, email);
  const confirmation = await askHidden('Repite la contraseña: ');
  if (password !== confirmation) throw new Error('Las contraseñas no coinciden');
  return password;
};

const askMissing = async (options: CreateUserOptions): Promise<Required<CreateUserOptions>> => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const email = validateEmail(options.email ?? (await rl.question('Correo: ')));
    const name = (
      options.name ?? (options.resetPassword ? '' : await rl.question('Nombre: '))
    ).trim();
    const role = validateRole(
      options.role ??
        (options.resetPassword
          ? RoleName.ADMIN
          : (await rl.question('Rol [ADMIN]: ')) || RoleName.ADMIN),
    );
    return { ...options, email, name, role };
  } finally {
    rl.close();
  }
};

export const runCreateUser = async (argv: string[]): Promise<void> => {
  const parsed = parseArgs(argv);
  if (parsed === 'help') {
    console.warn(USAGE);
    return;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error('Falta la variable de entorno DATABASE_URL');

  const options = await askMissing(parsed);
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl) });

  try {
    const existing = await prisma.user.findUnique({ where: { email: options.email } });

    if (existing && !options.resetPassword) {
      throw new Error(
        `Ya existe un usuario con ${options.email}. Usa --reset-password para cambiar su contraseña.`,
      );
    }
    if (!existing && options.resetPassword) {
      throw new Error(`No existe un usuario con ${options.email}`);
    }
    if (!existing && !options.name) throw new Error('El nombre es obligatorio');

    const passwordHash = await argon2.hash(await askPassword(options.email), ARGON2_OPTIONS);

    if (existing) {
      const now = new Date();
      await prisma.$transaction([
        prisma.user.update({
          where: { id: existing.id },
          data: {
            passwordHash,
            status: UserStatus.ACTIVE,
            mustChangePassword: options.forceChange,
          },
        }),
        // HU-SEG-02: restablecer la contraseña cierra todas las sesiones del usuario.
        prisma.session.updateMany({
          where: { userId: existing.id, revokedAt: null },
          data: { revokedAt: now },
        }),
        // Un intento "exitoso" reinicia el contador de bloqueo (HU-AUT-04).
        prisma.loginAttempt.create({
          data: { email: options.email, success: true, reason: 'manual_unlock' },
        }),
      ]);
      console.warn(
        `Contraseña actualizada, cuenta desbloqueada y sesiones cerradas: ${options.email}`,
      );
      return;
    }

    const role = await prisma.role.findUnique({ where: { name: options.role } });
    if (!role) {
      throw new Error(
        `El rol ${options.role} no existe en la base. Corre primero: npm run db:seed`,
      );
    }

    await prisma.user.create({
      data: {
        email: options.email,
        name: options.name,
        passwordHash,
        status: UserStatus.ACTIVE,
        mustChangePassword: options.forceChange,
        roles: { create: { roleId: role.id } },
      },
    });
    console.warn(`Usuario creado: ${options.email} (${options.role})`);
    if (options.forceChange) {
      console.warn('Deberá cambiar la contraseña la primera vez que ingrese.');
    }
  } finally {
    await prisma.$disconnect();
  }
};
