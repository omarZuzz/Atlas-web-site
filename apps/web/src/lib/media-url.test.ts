import { afterEach, describe, expect, it, vi } from 'vitest';
import { mediaUrl } from './media-url';

describe('mediaUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('antepone el origen de la API a las rutas relativas', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001/api/v1');
    expect(mediaUrl('/api/v1/media/files/2026/12/a.webp')).toBe(
      'http://localhost:3001/api/v1/media/files/2026/12/a.webp',
    );
  });

  it('deja intactas las URL absolutas (CDN) y las de protocolo relativo', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001/api/v1');
    expect(mediaUrl('https://cdn.atlastravel.cl/2026/12/a.webp')).toBe(
      'https://cdn.atlastravel.cl/2026/12/a.webp',
    );
    expect(mediaUrl('//evil.example/x.png')).toBe('//evil.example/x.png');
  });
});
