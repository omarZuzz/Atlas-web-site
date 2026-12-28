import { Controller, Get, Param, Res, StreamableFile } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { MediaMimeType } from '@atlas/shared';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { GetMediaContentUseCase } from '../application/get-media-content.use-case.js';

/**
 * Sirve los archivos del almacenamiento local: `GET /<API_PREFIX>/media/files/AAAA/MM/<archivo>`.
 * Pública (las fotos salen en el sitio). Solo entrega archivos registrados en `media_files`.
 */
@ApiExcludeController()
@Public()
@Controller('media/files')
export class MediaFilesController {
  constructor(private readonly getMediaContent: GetMediaContentUseCase) {}

  @Get(':year/:month/:file')
  async serve(
    @Param('year') year: string,
    @Param('month') month: string,
    @Param('file') file: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const { data, mimeType } = await this.getMediaContent.execute(`media/${year}/${month}/${file}`);
    response.set({
      'Content-Type': mimeType,
      'Content-Length': String(data.length),
      'X-Content-Type-Options': 'nosniff',
      // La web (otro origen) muestra las imágenes; helmet pone same-origin por defecto.
      'Cross-Origin-Resource-Policy': 'cross-origin',
      // El nombre es un UUID nuevo en cada subida: el contenido nunca cambia.
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    if (mimeType === MediaMimeType.SVG) {
      // Aunque el SVG ya está saneado, si se abre directo no puede ejecutar nada.
      response.set(
        'Content-Security-Policy',
        "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      );
    }
    if (mimeType === MediaMimeType.PDF) response.set('Content-Disposition', 'inline');
    return new StreamableFile(data);
  }
}
