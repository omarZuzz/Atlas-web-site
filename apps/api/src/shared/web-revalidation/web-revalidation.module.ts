import { Module } from '@nestjs/common';
import { HttpWebRevalidator } from './http-web-revalidator.js';
import { WEB_REVALIDATOR } from './web-revalidator.js';

/** Revalidación de páginas públicas (ISR). Lo importan los módulos que cambian el sitio. */
@Module({
  providers: [{ provide: WEB_REVALIDATOR, useClass: HttpWebRevalidator }],
  exports: [WEB_REVALIDATOR],
})
export class WebRevalidationModule {}
