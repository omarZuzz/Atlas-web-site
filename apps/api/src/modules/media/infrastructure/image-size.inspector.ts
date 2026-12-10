import { Injectable } from '@nestjs/common';
import { imageSize } from 'image-size';
import type { ImageInspector } from '../domain/media-ports.js';

/** `image-size` es JavaScript puro: funciona en cPanel, a diferencia de `sharp` (D-11). */
@Injectable()
export class ImageSizeInspector implements ImageInspector {
  dimensions(data: Buffer): { width: number; height: number } | null {
    try {
      const { width, height } = imageSize(data);
      return width && height ? { width, height } : null;
    } catch {
      return null;
    }
  }
}
