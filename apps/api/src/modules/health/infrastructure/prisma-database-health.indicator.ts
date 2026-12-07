import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { DatabaseHealthIndicator } from '../domain/database-health-indicator.js';

const TIMEOUT_MS = 3000;

/** Implementación con Prisma: ejecuta `SELECT 1` con un tiempo máximo. */
@Injectable()
export class PrismaDatabaseHealthIndicator implements DatabaseHealthIndicator {
  private readonly logger = new Logger(PrismaDatabaseHealthIndicator.name);

  constructor(private readonly prisma: PrismaService) {}

  async isReachable(): Promise<boolean> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Tiempo de espera agotado')), TIMEOUT_MS);
        }),
      ]);
      return true;
    } catch (error) {
      this.logger.warn(`La base de datos no responde: ${(error as Error).message}`);
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
}
