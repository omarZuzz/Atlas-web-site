import { Module } from '@nestjs/common';
import { SystemSettingsService } from './application/system-settings.service.js';
import { SYSTEM_SETTING_REPOSITORY } from './domain/system-setting.js';
import { PrismaSystemSettingRepository } from './infrastructure/prisma-system-setting.repository.js';

/**
 * Módulo settings. Ver README.md.
 * Exporta `SystemSettingsService`; las pantallas de configuración viven en el módulo dueño de cada
 * regla (por ejemplo, el tipo de cambio en `exchange-rates`).
 */
@Module({
  providers: [
    SystemSettingsService,
    { provide: SYSTEM_SETTING_REPOSITORY, useClass: PrismaSystemSettingRepository },
  ],
  exports: [SystemSettingsService],
})
export class SettingsModule {}
