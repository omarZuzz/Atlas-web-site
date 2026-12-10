import type {
  MediaFile,
  MediaRepository,
  NewMediaFile,
} from '../../src/modules/media/domain/media-file.js';
import type { StorageAdapter } from '../../src/modules/media/domain/media-ports.js';

/** PNG mínimo válido para `image-size`: firma + cabecera IHDR con el ancho y el alto. */
export const pngOf = (width: number, height: number): Buffer => {
  const header = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(header, 0);
  header.writeUInt32BE(13, 8);
  header.write('IHDR', 12, 'ascii');
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  header.writeUInt8(8, 24); // profundidad de color
  header.writeUInt8(6, 25); // RGBA
  return header;
};

export const pdfBytes = (): Buffer => Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n');

export const svgBytes = (body = '<rect width="10" height="10"/>'): Buffer =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10" height="10">${body}</svg>`,
  );

export class InMemoryMedia implements MediaRepository {
  readonly files = new Map<string, MediaFile>();
  private sequence = 0;
  failNextCreate = false;

  create(data: NewMediaFile): Promise<MediaFile> {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      return Promise.reject(new Error('fallo de base de datos'));
    }
    this.sequence += 1;
    const now = new Date(Date.UTC(2026, 11, 9, 12, 0, this.sequence));
    const media: MediaFile = {
      ...data,
      id: `media-${this.sequence}`,
      createdAt: now,
      updatedAt: now,
    };
    this.files.set(media.id, media);
    return Promise.resolve(media);
  }

  findManyByIds(ids: readonly string[]): Promise<MediaFile[]> {
    return Promise.resolve(ids.flatMap((id) => this.files.get(id) ?? []));
  }

  findById(id: string): Promise<MediaFile | null> {
    return Promise.resolve(this.files.get(id) ?? null);
  }

  findByStorageKey(storageKey: string): Promise<MediaFile | null> {
    return Promise.resolve(
      [...this.files.values()].find((f) => f.storageKey === storageKey) ?? null,
    );
  }

  list(query: {
    search?: string;
    mimeTypes?: readonly MediaFile['mimeType'][];
    skip: number;
    take: number;
  }) {
    const term = query.search?.toLowerCase();
    const all = [...this.files.values()]
      .filter((f) => !query.mimeTypes || query.mimeTypes.includes(f.mimeType))
      .filter(
        (f) =>
          !term ||
          f.originalName?.toLowerCase().includes(term) ||
          f.altText?.toLowerCase().includes(term),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return Promise.resolve({
      items: all.slice(query.skip, query.skip + query.take),
      totalItems: all.length,
    });
  }

  updateAltText(id: string, altText: string | null): Promise<MediaFile> {
    const media = this.files.get(id);
    if (!media) return Promise.reject(new Error('no existe'));
    const updated = { ...media, altText };
    this.files.set(id, updated);
    return Promise.resolve(updated);
  }

  delete(id: string): Promise<void> {
    this.files.delete(id);
    return Promise.resolve();
  }
}

export class InMemoryStorage implements StorageAdapter {
  readonly objects = new Map<string, Buffer>();

  put(key: string, data: Buffer): Promise<void> {
    this.objects.set(key, data);
    return Promise.resolve();
  }

  read(key: string): Promise<Buffer | null> {
    return Promise.resolve(this.objects.get(key) ?? null);
  }

  delete(key: string): Promise<void> {
    this.objects.delete(key);
    return Promise.resolve();
  }

  url(key: string): string {
    return `/api/v1/media/files/${key.replace(/^media\//, '')}`;
  }
}
