import { imageSize } from 'image-size';
import { inflateSync } from 'node:zlib';
import { placeholderPng } from './placeholder-png.js';

describe('PNG de relleno del seed de desarrollo', () => {
  it('es un PNG válido con las dimensiones pedidas y el degradado', () => {
    const png = placeholderPng(12, 3, [0, 0, 0], [255, 255, 255]);
    expect(imageSize(png)).toMatchObject({ type: 'png', width: 12, height: 3 });
    const idatStart = png.indexOf('IDAT') + 4;
    const length = png.readUInt32BE(idatStart - 8);
    const pixels = inflateSync(png.subarray(idatStart, idatStart + length));
    const rowLength = 1 + 12 * 3;
    expect(pixels[1]).toBe(0);
    expect(pixels[rowLength * 2 + 1]).toBe(255);
  });
});
