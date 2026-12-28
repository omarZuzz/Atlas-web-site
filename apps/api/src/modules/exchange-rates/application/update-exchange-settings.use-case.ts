import { Inject, Injectable } from '@nestjs/common';
import type { ClpRounding, ExchangeSettings } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { SystemSettingsService } from '../../settings/application/system-settings.service.js';
import type { SettingValue } from '../../settings/domain/system-setting.js';
import {
  WEB_REVALIDATOR,
  type WebRevalidator,
} from '../../../shared/web-revalidation/web-revalidator.js';
import { FX_SETTING_KEYS } from '../domain/fx-settings.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import { FxSettingsReader } from './fx-settings.reader.js';
import { GetExchangeSettingsUseCase } from './get-exchange-settings.use-case.js';

export interface UpdateExchangeSettingsCommand {
  spreadPct: number;
  rounding: ClpRounding;
  manualRate: number | null;
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * HU-CRU-41 · Configurar el cálculo en CLP. Guarda solo las claves que cambiaron (así la fecha del
 * valor manual es la de cuando se cargó, D-30), registra quién lo hizo (`updated_by_id` y
 * auditoría, criterio 5) y actualiza los precios del sitio sin editar paquetes (criterio 3).
 */
@Injectable()
export class UpdateExchangeSettingsUseCase {
  constructor(
    private readonly settings: SystemSettingsService,
    private readonly fxSettings: FxSettingsReader,
    private readonly exchangeRates: ExchangeRatesService,
    private readonly getSettings: GetExchangeSettingsUseCase,
    private readonly audit: AuditService,
    @Inject(WEB_REVALIDATOR) private readonly revalidator: WebRevalidator,
  ) {}

  async execute(command: UpdateExchangeSettingsCommand): Promise<ExchangeSettings> {
    const current = await this.fxSettings.read();
    const next = {
      spreadPct: command.spreadPct,
      rounding: command.rounding,
      manualRate: command.manualRate === null ? null : command.manualRate.toFixed(4),
    };
    const before = {
      spreadPct: current.spreadPct,
      rounding: current.rounding,
      manualRate: current.manualRate,
    };

    const changes: Record<string, SettingValue> = {};
    if (next.spreadPct !== before.spreadPct) changes[FX_SETTING_KEYS.spreadPct] = next.spreadPct;
    if (next.rounding !== before.rounding) changes[FX_SETTING_KEYS.rounding] = next.rounding;
    if (next.manualRate !== before.manualRate) {
      changes[FX_SETTING_KEYS.manualRate] = command.manualRate;
    }

    if (Object.keys(changes).length > 0) {
      await this.settings.setMany(changes, command.actorId);
      this.exchangeRates.invalidate();
      await this.audit.record({
        userId: command.actorId,
        action: 'settings.exchange.update',
        entity: 'system_settings',
        entityId: 'fx',
        before,
        after: next,
        ip: command.ip,
        userAgent: command.userAgent,
      });
      await this.revalidator.revalidateExchangeRate();
    }

    return this.getSettings.execute();
  }
}
