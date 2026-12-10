import { ApiProperty } from '@nestjs/swagger';
import { MEDIA_MIME_TYPES, type MediaFile, type MediaMimeType } from '@atlas/shared';

/** Un archivo de la biblioteca (mediaFileSchema). */
export class MediaFileDto implements MediaFile {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '/api/v1/media/files/2026/12/<uuid>.webp' }) url!: string;
  @ApiProperty({ type: String, nullable: true }) originalName!: string | null;
  @ApiProperty({ enum: MEDIA_MIME_TYPES }) mimeType!: MediaMimeType;
  @ApiProperty() sizeBytes!: number;
  @ApiProperty({ type: Number, nullable: true }) width!: number | null;
  @ApiProperty({ type: Number, nullable: true }) height!: number | null;
  @ApiProperty({ type: String, nullable: true }) altText!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

class PaginationMetaDto {
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
  @ApiProperty() totalPages!: number;
}

/** GET /admin/media (mediaListResponseSchema). */
export class MediaListResponseDto {
  @ApiProperty({ type: MediaFileDto, isArray: true }) data!: MediaFileDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
