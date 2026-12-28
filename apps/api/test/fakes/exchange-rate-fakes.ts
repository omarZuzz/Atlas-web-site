import type {
  ExchangeRatePage,
  ExchangeRateRecord,
  ExchangeRateRepository,
  NewExchangeRate,
} from '../../src/modules/exchange-rates/domain/exchange-rate.js';
import {
  ExchangeRateSourceError,
  type ExchangeRateSource,
  type SourceQuote,
} from '../../src/modules/exchange-rates/domain/exchange-rate-source.js';
import {
  FX_DEFAULTS,
  FX_SETTING_KEYS,
  type FxSettings,
} from '../../src/modules/exchange-rates/domain/fx-settings.js';
import type { NewNotification } from '../../src/modules/notifications/domain/notification.js';
import type {
  SettingValue,
  SystemSetting,
} from '../../src/modules/settings/domain/system-setting.js';
import type { WebRevalidator } from '../../src/shared/web-revalidation/web-revalidator.js';

/** Dobles en memoria para probar el tipo de cambio sin MySQL ni red. */

export class InMemoryExchangeRates implements ExchangeRateRepository {
  readonly records: (ExchangeRateRecord & { rawPayload: unknown })[] = [];

  save(attempt: NewExchangeRate): Promise<ExchangeRateRecord> {
    const record = { ...attempt, id: `fx-${this.records.length + 1}` };
    this.records.push(record);
    const { rawPayload: _raw, ...rest } = record;
    return Promise.resolve(rest);
  }

  private sorted(): ExchangeRateRecord[] {
    return [...this.records]
      .sort((a, b) => b.fetchedAt.getTime() - a.fetchedAt.getTime())
      .map(({ rawPayload: _raw, ...rest }) => rest);
  }

  findLatestValid(): Promise<ExchangeRateRecord | null> {
    return Promise.resolve(this.sorted().find((record) => record.isValid) ?? null);
  }

  findLatestAttempt(): Promise<ExchangeRateRecord | null> {
    return Promise.resolve(this.sorted()[0] ?? null);
  }

  listSince(since: Date, page: { skip: number; take: number }): Promise<ExchangeRatePage> {
    const items = this.sorted().filter((record) => record.fetchedAt >= since);
    return Promise.resolve({
      items: items.slice(page.skip, page.skip + page.take),
      totalItems: items.length,
    });
  }
}

/** Fuente configurable: devuelve `next` o lanza `failWith`. */
export class FakeSource implements ExchangeRateSource {
  readonly name = 'fake';
  calls = 0;
  next: SourceQuote = { value: 950.12, observedAt: new Date('2026-12-09T03:00:00Z'), raw: {} };
  failWith: Error | null = null;

  fetchLatest(): Promise<SourceQuote> {
    this.calls += 1;
    if (this.failWith) return Promise.reject(this.failWith);
    return Promise.resolve(this.next);
  }

  failNetwork(): void {
    this.failWith = new ExchangeRateSourceError('no se pudo conectar');
  }
}

/** Lector de `fx.*` con valores ajustables desde la prueba. */
export class FakeFxSettings {
  value: FxSettings = { ...FX_DEFAULTS, manualRateUpdatedAt: null };
  read(): Promise<FxSettings> {
    return Promise.resolve({ ...this.value });
  }
}

/** `system_settings` en memoria, con las claves `fx.*` por defecto de la migración. */
export class InMemorySystemSettings {
  readonly store = new Map<string, SystemSetting>(
    Object.entries({
      [FX_SETTING_KEYS.source]: 'mindicador.cl',
      [FX_SETTING_KEYS.refreshMinutes]: 30,
      [FX_SETTING_KEYS.staleAlertHours]: 24,
      [FX_SETTING_KEYS.spreadPct]: 0,
      [FX_SETTING_KEYS.rounding]: 'THOUSAND',
      [FX_SETTING_KEYS.manualRate]: null,
    }).map(([key, value]) => [
      key,
      { key, value, updatedById: null, updatedAt: new Date('2026-12-01T00:00:00Z') },
    ]),
  );
  now = new Date('2026-12-09T15:00:00Z');

  getMany(keys: readonly string[]): Promise<Map<string, SystemSetting>> {
    const found = keys.flatMap((key) => {
      const setting = this.store.get(key);
      return setting ? [[key, { ...setting }] as const] : [];
    });
    return Promise.resolve(new Map(found));
  }

  setMany(values: Record<string, SettingValue>, updatedById: string | null): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      this.store.set(key, { key, value, updatedById, updatedAt: this.now });
    }
    return Promise.resolve();
  }
}

/** Avisos en memoria con la misma regla de `dedupe_key` única que la base. */
export class FakeNotifications {
  readonly created: NewNotification[] = [];
  notifyOnce(notification: NewNotification): Promise<boolean> {
    if (this.created.some((existing) => existing.dedupeKey === notification.dedupeKey)) {
      return Promise.resolve(false);
    }
    this.created.push(notification);
    return Promise.resolve(true);
  }
}

export class SpyRevalidator implements WebRevalidator {
  exchangeRate = 0;
  readonly packages: string[] = [];
  revalidatePackage(slug: string): Promise<void> {
    this.packages.push(slug);
    return Promise.resolve();
  }
  revalidateExchangeRate(): Promise<void> {
    this.exchangeRate += 1;
    return Promise.resolve();
  }
}
