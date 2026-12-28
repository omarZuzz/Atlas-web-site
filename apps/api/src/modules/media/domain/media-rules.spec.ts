import { checkDimensions, checkFile, extensionOf } from './media-rules.js';

const MB = 1024 * 1024;

describe('Reglas de los perfiles de archivo (D-20)', () => {
  it('rechaza el peso sobre el máximo del perfil con la cifra concreta', () => {
    expect(
      checkFile('photo', { sizeBytes: 8.4 * MB, detected: 'image/jpeg', originalName: 'a.jpg' }),
    ).toBe('El archivo pesa 8,4 MB; el máximo es 8 MB.');
    expect(
      checkFile('logo', { sizeBytes: 3 * MB, detected: 'image/png', originalName: 'a.png' }),
    ).toBe('El archivo pesa 3 MB; el máximo es 2 MB.');
  });

  it('rechaza un .jpg que en realidad es PDF (criterio 3)', () => {
    expect(
      checkFile('photo', { sizeBytes: 100, detected: 'application/pdf', originalName: 'foto.jpg' }),
    ).toBe(
      'El archivo tiene extensión .jpg pero su contenido es PDF. Revisa que sea el archivo correcto.',
    );
  });

  it('rechaza tipos que el perfil no admite y contenido desconocido', () => {
    expect(
      checkFile('logo', { sizeBytes: 100, detected: 'image/jpeg', originalName: 'logo.jpg' }),
    ).toBe('Para logo solo se aceptan archivos SVG, PNG o WEBP.');
    expect(checkFile('photo', { sizeBytes: 100, detected: null, originalName: 'x.jpg' })).toMatch(
      /No reconocemos el tipo/,
    );
  });

  it('acepta el archivo correcto, con o sin extensión, y `.jpeg` como JPG', () => {
    expect(
      checkFile('photo', { sizeBytes: 100, detected: 'image/jpeg', originalName: 'a.JPEG' }),
    ).toBeNull();
    expect(
      checkFile('pdf', { sizeBytes: 100, detected: 'application/pdf', originalName: null }),
    ).toBeNull();
    expect(extensionOf('Mapa.Ruta.SVG')).toBe('svg');
  });

  it('el perfil cuadrado exige ancho = alto y mínimo 400 × 400', () => {
    expect(checkDimensions('square', { width: 800, height: 800 })).toBeNull();
    expect(checkDimensions('square', { width: 800, height: 600 })).toBe(
      'La imagen debe ser cuadrada (mide 800 × 600 px).',
    );
    expect(checkDimensions('square', { width: 300, height: 300 })).toBe(
      'La imagen mide 300 × 300 px; el mínimo es 400 × 400 px.',
    );
    expect(checkDimensions('photo', { width: 10, height: 3000 })).toBeNull();
  });
});
