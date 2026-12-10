import { Inject, Injectable } from '@nestjs/common';
import { packageSlug, type SlugCheckResponse } from '@atlas/shared';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import { freeSlug } from './package-support.js';

/** HU-CRU-10 · criterio 2: si el slug está libre y, si no, el primero libre (`-2`, `-3`…). */
@Injectable()
export class CheckPackageSlugUseCase {
  constructor(@Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository) {}

  async execute(raw: string, excludeId?: string): Promise<SlugCheckResponse> {
    const slug = packageSlug(raw);
    if (!slug) return { slug, available: false, suggestion: '' };
    const suggestion = await freeSlug(this.packages, slug, excludeId);
    return { slug, available: suggestion === slug, suggestion };
  }
}
