import { Inject, Injectable } from '@nestjs/common';
import { RoleName, type SyncExchangeRateResponse } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { NotificationsService } from '../../notifications/application/notifications.service.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import {
  WEB_REVALIDATOR,
  type WebRevalidator,
} from '../../../shared/web-revalidation/web-revalidator.js';
import {
  EXCHANGE_RATE_REPOSITORY,
  type ExchangeRateRecord,
  type ExchangeRateRepository,
} from '../domain/exchange-rate.js';
import {
  EXCHANGE_RATE_SOURCE,
  ExchangeRateSourceError,
  type ExchangeRateSource,
} from '../domain/exchange-rate-source.js';
import { businessDay, isStale, parseExchangeRate } from '../domain/exchange-rate-rules.js';
import type { FxSettings } from '../domain/fx-settings.js';
import { EXCHANGE_RATE_MESSAGES, formatSantiago } from './exchange-rate-messages.js';
import { ExchangeRatesService } from './exchange-rates.service.js';
import { FxSettingsReader } from './fx-settings.reader.js';

/** Margen para que un Cron Job que corre justo cada `fx.refresh_minutes` no se salte una vuelta. */
const REFRESH_TOLERANCE_MS = 60_000;

/**
 * HU-CRU-40 · Sincronizar el dólar. Lo ejecuta el Cron Job de cPanel (D-13). Es idempotente:
 * - Si el último intento es más reciente que `fx.refresh_minutes`, no consulta la fuente (D-28).
 * - Guarda cada intento: válido, o inválido con el motivo y la respuesta (criterios 1 y 3).
 * - Si el último valor válido es más antiguo que `fx.stale_alert_hours`, avisa a cada
 *   administrador una vez por día (criterio 4).
 */
@Injectable()
export class SyncExchangeRateUseCase {
  constructor(
    @Inject(EXCHANGE_RATE_REPOSITORY) private readonly repository: ExchangeRateRepository,
    @Inject(EXCHANGE_RATE_SOURCE) private readonly source: ExchangeRateSource,
    @Inject(WEB_REVALIDATOR) private readonly revalidator: WebRevalidator,
    private readonly fxSettings: FxSettingsReader,
    private readonly exchangeRates: ExchangeRatesService,
    private readonly users: UserAccountsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  async execute(now: Date = new Date()): Promise<SyncExchangeRateResponse> {
    const settings = await this.fxSettings.read();
    const previousValid = await this.repository.findLatestValid();

    let result: Omit<SyncExchangeRateResponse, 'staleAlerts'>;
    if (await this.isRecent(settings, now)) {
      result = { status: 'skipped', rate: null, source: null, error: null };
    } else {
      const attempt = await this.fetchAndSave(now);
      result = {
        status: attempt.isValid ? 'valid' : 'invalid',
        rate: attempt.rate,
        source: attempt.source,
        error: attempt.errorMessage,
      };
      if (attempt.isValid && attempt.rate !== previousValid?.rate) {
        // HU-CRU-41 · criterio 3: los precios en CLP del sitio se actualizan sin editar paquetes.
        this.exchangeRates.invalidate();
        await this.revalidator.revalidateExchangeRate();
      }
    }

    const lastValid = result.status === 'valid' ? now : (previousValid?.fetchedAt ?? null);
    const staleAlerts = isStale(lastValid, settings.staleAlertHours, now)
      ? await this.alertAdmins(settings, previousValid, now)
      : 0;

    const response = { ...result, staleAlerts };
    if (result.status !== 'skipped') {
      await this.audit.record({
        userId: null,
        action: 'cron.sync-exchange-rate',
        entity: 'exchange_rate',
        after: response,
      });
    }
    return response;
  }

  private async isRecent(settings: FxSettings, now: Date): Promise<boolean> {
    const last = await this.repository.findLatestAttempt();
    if (!last) return false;
    const minGap = settings.refreshMinutes * 60_000 - REFRESH_TOLERANCE_MS;
    return now.getTime() - last.fetchedAt.getTime() < minGap;
  }

  private async fetchAndSave(now: Date): Promise<ExchangeRateRecord> {
    try {
      const quote = await this.source.fetchLatest(now);
      const parsed = parseExchangeRate(quote.value);
      return await this.repository.save({
        rate: parsed.ok ? parsed.rate : null,
        source: this.source.name,
        observedAt: quote.observedAt,
        fetchedAt: now,
        isValid: parsed.ok,
        errorMessage: parsed.ok ? null : parsed.error,
        rawPayload: parsed.ok ? null : quote.raw,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return this.repository.save({
        rate: null,
        source: this.source.name,
        observedAt: null,
        fetchedAt: now,
        isValid: false,
        errorMessage: EXCHANGE_RATE_MESSAGES.sourceFailed(detail).slice(0, 500),
        rawPayload: error instanceof ExchangeRateSourceError ? error.raw : null,
      });
    }
  }

  private async alertAdmins(
    settings: FxSettings,
    lastValid: ExchangeRateRecord | null,
    now: Date,
  ): Promise<number> {
    const day = businessDay(now);
    const admins = await this.users.findActiveIdsByRole(RoleName.ADMIN);
    const lastValidText = lastValid ? formatSantiago(lastValid.fetchedAt) : null;
    let created = 0;
    for (const userId of admins) {
      const isNew = await this.notifications.notifyOnce({
        userId,
        type: 'FX_STALE',
        title: EXCHANGE_RATE_MESSAGES.staleTitle(settings.staleAlertHours),
        body: EXCHANGE_RATE_MESSAGES.staleBody(lastValidText),
        dedupeKey: `${userId}:FX_STALE:${day}`,
      });
      if (isNew) created += 1;
    }
    return created;
  }
}
