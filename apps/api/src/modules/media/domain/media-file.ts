import type { MediaMimeType } from '@atlas/shared';

/** Archivo de la biblioteca (`media_files`, HU-CRU-50). */
export interface MediaFile {
  id: string;
  url: string;
  storageKey: string;
  originalName: string | null;
  mimeType: MediaMimeType;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  uploadedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NewMediaFile = Omit<MediaFile, 'id' | 'createdAt' | 'updatedAt'>;

export interface MediaRepository {
  create(data: NewMediaFile): Promise<MediaFile>;
  findById(id: string): Promise<MediaFile | null>;
  findManyByIds(ids: readonly string[]): Promise<MediaFile[]>;
  findByStorageKey(storageKey: string): Promise<MediaFile | null>;
  /** Busca por nombre original o texto alternativo; del más reciente al más antiguo. */
  list(query: {
    search?: string;
    /** Solo estos tipos (los que admite el perfil del selector). */
    mimeTypes?: readonly MediaMimeType[];
    skip: number;
    take: number;
  }): Promise<{ items: MediaFile[]; totalItems: number }>;
  updateAltText(id: string, altText: string | null): Promise<MediaFile>;
  delete(id: string): Promise<void>;
}

export const MEDIA_REPOSITORY = Symbol('MEDIA_REPOSITORY');
