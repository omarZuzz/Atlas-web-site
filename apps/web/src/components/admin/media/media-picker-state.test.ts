import { describe, expect, it } from 'vitest';
import { acceptFor, checkBeforeUpload, hintFor } from './media-picker-state';

const MB = 1024 * 1024;

describe('media-picker-state', () => {
  it('acepta solo los tipos del perfil', () => {
    expect(acceptFor('logo')).toBe('image/svg+xml,.svg,image/png,.png,image/webp,.webp');
    expect(acceptFor('photo')).toContain('.jpeg');
  });

  it('describe el perfil para el usuario', () => {
    expect(hintFor('photo')).toBe('JPG, PNG o WEBP · máximo 8 MB');
    expect(hintFor('square')).toBe('JPG, PNG o WEBP · máximo 8 MB · Cuadrada, mínimo 400 × 400 px');
  });

  it('avisa con el mismo mensaje de la API antes de subir', () => {
    expect(checkBeforeUpload('photo', { size: 8.4 * MB, type: 'image/jpeg' })).toBe(
      'El archivo pesa 8,4 MB; el máximo es 8 MB.',
    );
    expect(checkBeforeUpload('logo', { size: MB, type: 'image/jpeg' })).toBe(
      'Para logo solo se aceptan archivos SVG, PNG o WEBP.',
    );
    expect(checkBeforeUpload('pdf', { size: MB, type: 'application/pdf' })).toBeNull();
    // Si el navegador no informa el tipo, decide la API.
    expect(checkBeforeUpload('photo', { size: MB, type: '' })).toBeNull();
  });
});
