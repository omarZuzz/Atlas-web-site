import type { Metadata } from 'next';
import {
  ApiRoutes,
  exchangeRateHistoryResponseSchema,
  exchangeSettingsSchema,
  type ExchangeRateHistoryResponse,
  type ExchangeSettings,
} from '@atlas/shared';
import { ExchangeRateHistory } from '@/components/admin/exchange-rate/exchange-rate-history';
import { ExchangeSettingsForm } from '@/components/admin/exchange-rate/exchange-settings-form';
import { exchangeRateCopy as copy } from '@/data/exchange-rate-copy';
import { adminApiGet } from '@/lib/admin-api';
import { ApiClientError } from '@/lib/api-client';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE_PATH = '/admin/configuracion/tipo-de-cambio';
const PAGE_SIZE = 20;

type PageProps = { searchParams: Promise<{ pagina?: string | string[] }> };

const pageFrom = (value: string | string[] | undefined): number => {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

/** Configuración › Tipo de cambio (HU-CRU-40, HU-CRU-41). La API exige `settings.exchange`. */
export default async function ExchangeRatePage({ searchParams }: PageProps) {
  const page = pageFrom((await searchParams).pagina);

  let settings: ExchangeSettings | null = null;
  let history: ExchangeRateHistoryResponse | null = null;
  let message: string | null = null;
  try {
    [settings, history] = await Promise.all([
      adminApiGet(ApiRoutes.adminExchangeSettings, exchangeSettingsSchema),
      adminApiGet(
        `${ApiRoutes.adminExchangeRateHistory}?page=${page}&pageSize=${PAGE_SIZE}`,
        exchangeRateHistoryResponseSchema,
      ),
    ]);
  } catch (error) {
    message =
      error instanceof ApiClientError && error.status === 403
        ? copy.errors.forbidden
        : copy.errors.load;
  }

  return (
    <section className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-gold-deep">{copy.eyebrow}</p>
        <h1 className="font-serif text-4xl text-navy">{copy.title}</h1>
        <p className="max-w-3xl text-gray-600">{copy.intro}</p>
      </header>

      {settings && history ? (
        <>
          <ExchangeSettingsForm initial={settings} />
          <ExchangeRateHistory history={history} basePath={BASE_PATH} />
        </>
      ) : (
        <div role="alert" className="rounded-card bg-white p-6 text-navy shadow-card">
          {message}
        </div>
      )}
    </section>
  );
}
