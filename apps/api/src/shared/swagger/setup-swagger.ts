import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SESSION_COOKIES } from '@atlas/shared';

/** Swagger en `/<API_PREFIX>/docs`. Solo se monta fuera de producción (ver main.ts). */
export const setupSwagger = (app: INestApplication, prefix: string, version: string): void => {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Atlas Travel API')
      .setDescription('API REST del sitio público y del panel administrador.')
      .setVersion(version)
      .addCookieAuth(SESSION_COOKIES.access)
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup(`${prefix}/docs`, app, document);
};
