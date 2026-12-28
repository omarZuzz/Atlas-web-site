import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';
import { LocalDiskStorage } from './local-disk.storage.js';

const KEY = 'media/2026/12/0f8fad5b-d9cb-469f-a165-70867728950e.png';

const configWith = (values: Partial<Env>) =>
  ({ get: (name: keyof Env) => values[name] }) as unknown as ConfigService<Env, true>;

describe('LocalDiskStorage', () => {
  let root: string;
  let storage: LocalDiskStorage;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'atlas-media-'));
    storage = new LocalDiskStorage(configWith({ MEDIA_STORAGE_DIR: root, API_PREFIX: 'api/v1' }));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('guarda, lee y borra un archivo', async () => {
    await storage.put(KEY, Buffer.from('hola'));
    expect((await storage.read(KEY))?.toString()).toBe('hola');
    await storage.delete(KEY);
    expect(await storage.read(KEY)).toBeNull();
  });

  it('rechaza llaves que no genera la subida (sin rutas fuera de la carpeta)', async () => {
    for (const key of [
      'media/2026/12/../../../.env',
      '../secreto.png',
      'media/2026/12/a.png',
      '/etc/passwd',
    ]) {
      await expect(storage.read(key)).rejects.toThrow(/inválida/);
    }
  });

  it('arma la URL pública con el prefijo de la API o con MEDIA_PUBLIC_URL', () => {
    expect(storage.url(KEY)).toBe(
      '/api/v1/media/files/2026/12/0f8fad5b-d9cb-469f-a165-70867728950e.png',
    );
    const cdn = new LocalDiskStorage(
      configWith({
        MEDIA_STORAGE_DIR: root,
        API_PREFIX: 'api/v1',
        MEDIA_PUBLIC_URL: 'https://cdn.atlastravel.cl/',
      }),
    );
    expect(cdn.url(KEY)).toBe(
      'https://cdn.atlastravel.cl/2026/12/0f8fad5b-d9cb-469f-a165-70867728950e.png',
    );
  });
});
