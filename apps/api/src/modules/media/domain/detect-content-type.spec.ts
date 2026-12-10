import { pdfBytes, pngOf, svgBytes } from '../../../../test/fakes/media-fakes.js';
import { detectContentType } from './detect-content-type.js';

describe('detectContentType (tipo real por contenido)', () => {
  it('reconoce PNG, JPG, WEBP y PDF por su firma', () => {
    expect(detectContentType(pngOf(10, 10))).toBe('image/png');
    expect(detectContentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]))).toBe('image/jpeg');
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')]);
    expect(detectContentType(webp)).toBe('image/webp');
    expect(detectContentType(pdfBytes())).toBe('application/pdf');
  });

  it('reconoce SVG con prólogo XML, comentarios y doctype', () => {
    expect(detectContentType(svgBytes())).toBe('image/svg+xml');
    const withProlog = Buffer.from(
      '﻿<?xml version="1.0"?>\n<!-- Illustrator -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x">\n<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    );
    expect(detectContentType(withProlog)).toBe('image/svg+xml');
  });

  it('no acepta HTML, texto, binarios desconocidos ni vacíos', () => {
    expect(detectContentType(Buffer.from('<html><svg></svg></html>'))).toBeNull();
    expect(detectContentType(Buffer.from('hola'))).toBeNull();
    expect(detectContentType(Buffer.from([0x50, 0x4b, 0x03, 0x04]))).toBeNull();
    expect(detectContentType(Buffer.alloc(0))).toBeNull();
  });
});
