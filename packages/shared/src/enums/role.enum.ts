/** Roles base del sistema. Deben coincidir con los roles semilla de la API (prisma/seed.ts). */
export const RoleName = {
  ADMIN: 'ADMIN',
  AGENTE: 'AGENTE',
  VENDEDOR: 'VENDEDOR',
} as const;

export type RoleName = (typeof RoleName)[keyof typeof RoleName];

export const ROLE_NAMES = Object.values(RoleName) as [RoleName, ...RoleName[]];
