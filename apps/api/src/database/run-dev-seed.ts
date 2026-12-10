import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '../generated/prisma/client.js';
import { createPrismaAdapter } from '../shared/prisma/prisma-adapter.js';
import { placeholderPng, type Rgb } from './placeholder-png.js';

/** Prefijo de los archivos que crea este seed: así se reconocen y no se duplican. */
const SEED_PREFIX = 'dev-seed-';

const requireEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable de entorno ${name}`);
  return value;
};

/**
 * Datos de ejemplo de la parte A de catálogos (HU-CRU-09, 01, 02 y 03), tomados de las fichas del
 * cliente que usan las pruebas (MSC Meraviglia: 155.873 tn y 4.100 pasajeros). TODO(contenido): el año
 * de construcción y la ficha de Resilient Lady son referencias públicas que Atlas debe confirmar. No
 * se cargan propinas, políticas de cancelación ni fechas comerciales.
 */
const REGIONS = [
  { name: 'Caribe', slug: 'caribe' },
  { name: 'Mediterráneo', slug: 'mediterraneo' },
  { name: 'Sudamérica', slug: 'sudamerica' },
] as const;

const CABINS = ['Interior', 'Exterior', 'Balcón', 'Suite'] as const;

const SHIPS = [
  {
    line: 'MSC Cruceros',
    name: 'MSC Meraviglia',
    yearBuilt: 2017,
    tonnage: 155_873,
    maxPassengers: 4_100,
    colors: [
      [21, 50, 98],
      [92, 156, 214],
    ],
  },
  {
    line: 'Virgin Voyages',
    name: 'Resilient Lady',
    yearBuilt: 2023,
    tonnage: 110_000,
    maxPassengers: 2_770,
    colors: [
      [120, 20, 40],
      [235, 120, 120],
    ],
  },
] as const satisfies readonly {
  line: string;
  name: string;
  yearBuilt: number;
  tonnage: number;
  maxPassengers: number;
  colors: readonly [Rgb, Rgb];
}[];

const LINE_COLORS: Record<string, readonly [Rgb, Rgb]> = {
  'MSC Cruceros': [
    [10, 30, 70],
    [10, 30, 70],
  ],
  'Virgin Voyages': [
    [150, 0, 30],
    [150, 0, 30],
  ],
};

const slugOf = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface SeedContext {
  prisma: PrismaClient;
  storageRoot: string;
  publicBase: string;
}

/** Guarda (una sola vez) un PNG de relleno en el almacenamiento y en `media_files`. */
const ensurePng = async (
  ctx: SeedContext,
  name: string,
  size: readonly [number, number],
  colors: readonly [Rgb, Rgb],
  altText: string,
): Promise<string> => {
  const originalName = `${SEED_PREFIX}${name}.png`;
  const existing = await ctx.prisma.mediaFile.findFirst({ where: { originalName } });
  if (existing) return existing.id;
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const storageKey = `media/${now.getUTCFullYear()}/${month}/${randomUUID()}.png`;
  const data = placeholderPng(size[0], size[1], colors[0], colors[1]);
  const file = path.join(ctx.storageRoot, storageKey);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data, { flag: 'wx' });
  const media = await ctx.prisma.mediaFile.create({
    data: {
      url: `${ctx.publicBase}/${storageKey.replace(/^media\//, '')}`,
      storageKey,
      originalName,
      mimeType: 'image/png',
      sizeBytes: data.length,
      width: size[0],
      height: size[1],
      altText,
    },
  });
  return media.id;
};

const seedDestinations = async ({ prisma }: SeedContext) => {
  for (const [sortOrder, region] of REGIONS.entries()) {
    await prisma.region.upsert({
      where: { slug: region.slug },
      update: {},
      create: { ...region, sortOrder },
    });
  }
  // Sin fechas: la vigencia real del Cyber Day la define Atlas (TODO(contenido)).
  await prisma.specialEvent.upsert({
    where: { slug: 'cyber-day' },
    update: {},
    create: { name: 'Cyber Day', slug: 'cyber-day' },
  });
};

const seedCruiseLines = async (ctx: SeedContext) => {
  const ids = new Map<string, string>();
  for (const [name, colors] of Object.entries(LINE_COLORS)) {
    const logoMediaId = await ensurePng(ctx, `logo-${slugOf(name)}`, [400, 200], colors, '');
    const line = await ctx.prisma.cruiseLine.upsert({
      where: { name },
      update: {},
      create: { name, logoMediaId },
    });
    ids.set(name, line.id);
  }
  return ids;
};

const seedShips = async (ctx: SeedContext, lineIds: Map<string, string>) => {
  for (const ship of SHIPS) {
    const cruiseLineId = lineIds.get(ship.line);
    if (!cruiseLineId) continue;
    const found = await ctx.prisma.ship.findUnique({
      where: { cruiseLineId_name: { cruiseLineId, name: ship.name } },
    });
    const shipId =
      found?.id ??
      (
        await ctx.prisma.ship.create({
          data: {
            cruiseLineId,
            name: ship.name,
            description: 'TODO(contenido): descripción del barco.',
            yearBuilt: ship.yearBuilt,
            tonnage: ship.tonnage,
            maxPassengers: ship.maxPassengers,
          },
        })
      ).id;

    if ((await ctx.prisma.shipImage.count({ where: { shipId } })) === 0) {
      for (let n = 1; n <= 4; n += 1) {
        const mediaId = await ensurePng(
          ctx,
          `${slugOf(ship.name)}-${n}`,
          [1200, 750],
          ship.colors,
          `${ship.name}, foto ${n}`,
        );
        await ctx.prisma.shipImage.create({
          data: { shipId, mediaId, sortOrder: n - 1, isCover: n === 1 },
        });
      }
    }
    for (const [sortOrder, name] of CABINS.entries()) {
      await ctx.prisma.cabinCategory.upsert({
        where: { shipId_name: { shipId, name } },
        update: {},
        create: { shipId, name, sortOrder },
      });
    }
  }
};

/**
 * Seed de desarrollo de los catálogos: idempotente (no duplica ni pisa lo que se editó en el
 * panel) y **nunca corre en producción**. Uso: `npm run db:seed:dev`.
 */
export const runDevSeed = async (): Promise<void> => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('El seed de desarrollo no se ejecuta con NODE_ENV=production.');
  }
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(requireEnv('DATABASE_URL')) });
  const publicUrl = process.env.MEDIA_PUBLIC_URL?.trim();
  const ctx: SeedContext = {
    prisma,
    storageRoot: path.resolve(process.env.MEDIA_STORAGE_DIR?.trim() || 'storage'),
    publicBase: publicUrl
      ? publicUrl.replace(/\/+$/, '')
      : `/${process.env.API_PREFIX?.trim() || 'api/v1'}/media/files`,
  };
  try {
    await seedDestinations(ctx);
    await seedShips(ctx, await seedCruiseLines(ctx));
    console.warn('Datos de desarrollo de catálogos listos.');
  } finally {
    await prisma.$disconnect();
  }
};
