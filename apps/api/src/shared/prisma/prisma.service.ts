import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { Env } from '../../config/env.schema.js';
import { createPrismaAdapter } from './prisma-adapter.js';

/**
 * Cliente de Prisma compartido. Solo lo usan los repositorios de la capa `infrastructure`
 * de cada módulo; los casos de uso nunca lo reciben directamente.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<Env, true>) {
    super({ adapter: createPrismaAdapter(config.get('DATABASE_URL', { infer: true })) });
  }

  onModuleInit(): void {
    // No bloquea el arranque: Passenger necesita que la app escuche rápido.
    // Si la base no está disponible, /health informará `db: "error"` hasta que responda.
    this.$connect().catch((error: unknown) => {
      this.logger.error(`No se pudo conectar a la base de datos: ${(error as Error).message}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
