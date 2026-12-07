import { Global, Module } from '@nestjs/common';
import { APP_VERSION, readAppVersion } from './app-info.js';

/** Expone datos de la app (versión) a todos los módulos. */
@Global()
@Module({
  providers: [{ provide: APP_VERSION, useFactory: () => readAppVersion() }],
  exports: [APP_VERSION],
})
export class AppInfoModule {}
