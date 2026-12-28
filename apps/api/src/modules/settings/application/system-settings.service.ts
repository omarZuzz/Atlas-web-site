import { Inject, Injectable } from '@nestjs/common';
import {
  SYSTEM_SETTING_REPOSITORY,
  type SettingValue,
  type SystemSetting,
  type SystemSettingRepository,
} from '../domain/system-setting.js';

/**
 * Servicio público del módulo settings: única vía para leer y guardar `system_settings`.
 * Quien guarda registra la auditoría de su propia acción (el módulo dueño de la regla).
 */
@Injectable()
export class SystemSettingsService {
  constructor(
    @Inject(SYSTEM_SETTING_REPOSITORY) private readonly repository: SystemSettingRepository,
  ) {}

  /** Mapa clave → configuración. Las claves inexistentes no aparecen. */
  async getMany(keys: readonly string[]): Promise<Map<string, SystemSetting>> {
    const settings = await this.repository.findMany(keys);
    return new Map(settings.map((setting) => [setting.key, setting]));
  }

  /** Guarda las claves y deja en `updated_by_id` a quien hizo el cambio (HU-CRU-41 · criterio 5). */
  setMany(values: Record<string, SettingValue>, updatedById: string | null): Promise<void> {
    return this.repository.saveMany(values, updatedById);
  }
}
