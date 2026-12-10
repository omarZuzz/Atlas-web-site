import { Injectable } from '@nestjs/common';
import { SystemSettingsService } from '../../settings/application/system-settings.service.js';
import { FX_SETTING_KEYS, parseFxSettings, type FxSettings } from '../domain/fx-settings.js';

/** Lee la configuración `fx.*` con el servicio público de `settings`. */
@Injectable()
export class FxSettingsReader {
  constructor(private readonly settings: SystemSettingsService) {}

  async read(): Promise<FxSettings> {
    return parseFxSettings(await this.settings.getMany(Object.values(FX_SETTING_KEYS)));
  }
}
