import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import {
  PACKAGE_IMPORT_MODES,
  PACKAGE_IMPORT_STATUSES,
  type PackageImportCatalog,
  type PackageImportItem,
  type PackageImportMode,
  type PackageImportReport,
  type PackageImportStatus,
} from '@atlas/shared';

/** Campos de texto del `multipart/form-data` (el archivo va en `file`). */
export class PackageImportRequestDto {
  @ApiProperty({ enum: PACKAGE_IMPORT_MODES, description: '`preview` revisa; `create` crea.' })
  @IsIn(PACKAGE_IMPORT_MODES, { message: 'Indica si quieres revisar o crear los cruceros.' })
  mode!: PackageImportMode;
}

export class PackageImportItemDto implements PackageImportItem {
  @ApiProperty() code!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'Fila de la hoja "Cruceros".' }) row!: number;
  @ApiProperty({ enum: PACKAGE_IMPORT_STATUSES }) status!: PackageImportStatus;
  @ApiProperty({ type: String, nullable: true }) packageId!: string | null;
  @ApiProperty({ type: [String] }) messages!: string[];
}

export class PackageImportCatalogDto implements PackageImportCatalog {
  @ApiProperty({ type: [String] }) ports!: string[];
  @ApiProperty({ type: [String] }) cabinCategories!: string[];
  @ApiProperty({ type: [String] }) inclusionItems!: string[];
}

export class PackageImportReportDto implements PackageImportReport {
  @ApiProperty({ enum: PACKAGE_IMPORT_MODES }) mode!: PackageImportMode;
  @ApiProperty({ type: [String] }) fileErrors!: string[];
  @ApiProperty({ type: [PackageImportItemDto] }) items!: PackageImportItemDto[];
  @ApiProperty({ type: PackageImportCatalogDto }) catalog!: PackageImportCatalogDto;
}
