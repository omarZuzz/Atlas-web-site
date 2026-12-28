import { PrismaClient } from '../generated/prisma/client.js';
import { createPrismaAdapter } from '../shared/prisma/prisma-adapter.js';

/** Prefijo del slug de los paquetes de medición: así se reconocen, no se duplican y se borran. */
export const PERF_SLUG_PREFIX = 'perf-';
export const PERF_PACKAGE_COUNT = 1000;

const DAY = 86_400_000;
const STATUSES = ['DRAFT', 'PUBLISHED', 'PUBLISHED', 'EXPIRED', 'TRASHED'] as const;

/**
 * RNF-CRU-08 · 1.000 paquetes sintéticos para medir el listado del panel (HU-CRU-24).
 * No son datos comerciales: título "Paquete de medición NNNN", sin precios reales ni salidas.
 * Usa los barcos, regiones y puertos del seed de desarrollo (`npm run db:seed:dev`).
 * Idempotente; `--remove` los borra. Nunca en producción.
 */
export const runPerfSeed = async (options: { remove: boolean }): Promise<void> => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('El seed de medición no se ejecuta con NODE_ENV=production.');
  }
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('Falta la variable de entorno DATABASE_URL');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(url) });
  try {
    if (options.remove) {
      const { count } = await prisma.package.deleteMany({
        where: { slug: { startsWith: PERF_SLUG_PREFIX } },
      });
      console.warn(`Paquetes de medición borrados: ${count}.`);
      return;
    }
    const [ships, regions, ports, events] = await Promise.all([
      prisma.ship.findMany({ select: { id: true } }),
      prisma.region.findMany({ select: { id: true } }),
      prisma.port.findMany({ select: { id: true } }),
      prisma.specialEvent.findMany({ select: { id: true } }),
    ]);
    if (ships.length === 0 || regions.length === 0 || ports.length === 0) {
      throw new Error('Faltan barcos, regiones o puertos: corre antes `npm run db:seed:dev`.');
    }
    const existing = new Set(
      (
        await prisma.package.findMany({
          where: { slug: { startsWith: PERF_SLUG_PREFIX } },
          select: { slug: true },
        })
      ).map((row) => row.slug),
    );
    const now = Date.now();
    const rows = Array.from({ length: PERF_PACKAGE_COUNT }, (_, index) => {
      const n = index + 1;
      const slug = `${PERF_SLUG_PREFIX}${String(n).padStart(4, '0')}`;
      const status = STATUSES[index % STATUSES.length]!;
      const deadline = new Date(now + ((index % 60) - 10) * DAY);
      return {
        slug,
        title: `Paquete de medición ${String(n).padStart(4, '0')}`,
        summary: '',
        description: '',
        shipId: ships[index % ships.length]!.id,
        regionId: regions[index % regions.length]!.id,
        departurePortId: ports[index % ports.length]!.id,
        specialEventId: events.length > 0 && index % 7 === 0 ? events[0]!.id : null,
        durationDays: 8,
        durationNights: 7,
        status,
        saleDeadlineAt: status === 'DRAFT' && index % 2 === 0 ? null : deadline,
        trashedAt: status === 'TRASHED' ? new Date(now - (index % 40) * DAY) : null,
        expiredAt: status === 'EXPIRED' ? deadline : null,
        createdAt: new Date(now - (index % 365) * DAY),
      };
    }).filter((row) => !existing.has(row.slug));
    for (let start = 0; start < rows.length; start += 200) {
      await prisma.package.createMany({ data: rows.slice(start, start + 200) });
    }
    console.warn(
      `Paquetes de medición: ${rows.length} nuevos (${existing.size} ya estaban, total ${PERF_PACKAGE_COUNT}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
};
