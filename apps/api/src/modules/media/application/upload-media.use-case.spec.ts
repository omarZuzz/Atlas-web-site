import { UnprocessableEntityException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  InMemoryMedia,
  InMemoryStorage,
  pdfBytes,
  pngOf,
  svgBytes,
} from '../../../../test/fakes/media-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { ImageSizeInspector } from '../infrastructure/image-size.inspector.js';
import { SanitizeHtmlSvgSanitizer } from '../infrastructure/sanitize-html-svg.sanitizer.js';
import { type UploadMediaCommand, UploadMediaUseCase } from './upload-media.use-case.js';

const setup = () => {
  const repository = new InMemoryMedia();
  const storage = new InMemoryStorage();
  const audit = new FakeAudit();
  const useCase = new UploadMediaUseCase(
    repository,
    storage,
    new ImageSizeInspector(),
    new SanitizeHtmlSvgSanitizer(),
    audit as unknown as AuditService,
  );
  return { repository, storage, audit, useCase };
};

const command = (overrides: Partial<UploadMediaCommand>): UploadMediaCommand => ({
  profile: 'photo',
  data: pngOf(1200, 800),
  originalName: 'meraviglia.png',
  altText: null,
  uploadedById: 'admin-1',
  ip: '127.0.0.1',
  userAgent: 'jest',
  ...overrides,
});

const NOW = new Date('2026-12-09T15:00:00Z');

describe('UploadMediaUseCase (HU-CRU-50)', () => {
  it('guarda el archivo con llave única, registra dimensiones y audita (criterio 1)', async () => {
    const { useCase, storage, repository, audit } = setup();
    const media = await useCase.execute(command({ altText: '  Barco en Miami ' }), NOW);

    expect(media.storageKey).toMatch(/^media\/2026\/12\/[0-9a-f-]{36}\.png$/);
    expect(media).toMatchObject({
      mimeType: 'image/png',
      width: 1200,
      height: 800,
      altText: 'Barco en Miami',
      originalName: 'meraviglia.png',
      url: `/api/v1/media/files/${media.storageKey.slice('media/'.length)}`,
    });
    expect(storage.objects.has(media.storageKey)).toBe(true);
    expect(repository.files.size).toBe(1);
    expect(audit.actions()).toEqual(['media.upload']);
  });

  it('rechaza un .jpg que en realidad es un PDF, sin guardar nada (criterio 3)', async () => {
    const { useCase, storage } = setup();
    await expect(
      useCase.execute(command({ data: pdfBytes(), originalName: 'foto.jpg' }), NOW),
    ).rejects.toThrow('El archivo tiene extensión .jpg pero su contenido es PDF.');
    expect(storage.objects.size).toBe(0);
  });

  it('rechaza el peso sobre el máximo del perfil con la cifra (criterio 2)', async () => {
    const { useCase } = setup();
    const heavy = Buffer.concat([pngOf(100, 100), Buffer.alloc(3 * 1024 * 1024)]);
    await expect(useCase.execute(command({ profile: 'logo', data: heavy }), NOW)).rejects.toThrow(
      'El archivo pesa 3 MB; el máximo es 2 MB.',
    );
  });

  it('valida el perfil cuadrado', async () => {
    const { useCase } = setup();
    await expect(
      useCase.execute(command({ profile: 'square', data: pngOf(800, 600) }), NOW),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(
      useCase.execute(command({ profile: 'square', data: pngOf(400, 400) }), NOW),
    ).resolves.toMatchObject({ width: 400, height: 400 });
  });

  it('sanea el SVG antes de guardarlo (criterio 4)', async () => {
    const { useCase, storage } = setup();
    const media = await useCase.execute(
      command({
        profile: 'logo',
        data: svgBytes('<script>alert(1)</script><rect width="10" height="10" onclick="x()"/>'),
        originalName: 'msc.svg',
      }),
      NOW,
    );
    const stored = storage.objects.get(media.storageKey)?.toString() ?? '';
    expect(stored).not.toMatch(/script|alert|onclick/);
    expect(stored).toContain('<rect');
    expect(media).toMatchObject({ mimeType: 'image/svg+xml', width: 10, height: 10 });
  });

  it('rechaza una imagen dañada', async () => {
    const { useCase } = setup();
    const broken = pngOf(0, 0);
    await expect(useCase.execute(command({ data: broken }), NOW)).rejects.toThrow(
      'No pudimos leer la imagen: puede estar dañada.',
    );
  });

  it('acepta PDF sin dimensiones', async () => {
    const { useCase } = setup();
    await expect(
      useCase.execute(
        command({ profile: 'pdf', data: pdfBytes(), originalName: 'ficha.pdf' }),
        NOW,
      ),
    ).resolves.toMatchObject({ mimeType: 'application/pdf', width: null, height: null });
  });

  it('si falla el registro borra el archivo guardado (sin huérfanos)', async () => {
    const { useCase, storage, repository, audit } = setup();
    repository.failNextCreate = true;
    await expect(useCase.execute(command({}), NOW)).rejects.toThrow('fallo de base de datos');
    expect(storage.objects.size).toBe(0);
    expect(audit.entries).toHaveLength(0);
  });
});
