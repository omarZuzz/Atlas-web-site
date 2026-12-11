import { ApiProperty } from '@nestjs/swagger';
import {
  DEPARTURE_STATUSES,
  FLIGHT_SEGMENT_TYPES,
  HOTEL_STAY_TIMINGS,
  ITINERARY_DAY_TYPES,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
  INCLUSION_KINDS,
  PACKAGE_DATE_MODES,
  type DepartureStatus,
  type PackageDateMode,
  PACKAGE_VISIBLE_STATUSES,
  PENALTY_TYPES,
  type InclusionKind,
  type PackageCruiseLineDefaults,
  type PackageDetail,
  PACKAGE_PUBLISH_ISSUE_CODES,
  type PackageListCounts,
  type PackagePublishCheck,
  type PackagePublishIssue,
  type PackageListItem,
  type PackageListResponse,
  type PackageVisibleStatus,
  type PenaltyType,
  type SlugCheckResponse,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';
import { ShipPreviewDto } from '../../catalogs/interface/ship-preview.dto.js';
import { MediaFileDto } from '../../media/interface/media-response.dto.js';
import { HighlightCardDto } from '../../catalogs/interface/highlight-cards.dto.js';
import { CancellationTierResponseDto } from '../../catalogs/interface/cruise-lines-response.dto.js';

export class PackageExtraDto {
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '120.00' }) priceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) variantId!: string | null;
}

class RefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

class PortRefDto extends RefDto {
  @ApiProperty() countryCode!: string;
}

class TipsDto {
  @ApiProperty() included!: boolean;
  @ApiProperty({ type: String, nullable: true }) prepaidPerNightUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) onboardPerNightUsd!: string | null;
}

class PackageTierDto {
  @ApiProperty() daysBeforeMin!: number;
  @ApiProperty({ type: Number, nullable: true }) daysBeforeMax!: number | null;
  @ApiProperty({ enum: PENALTY_TYPES }) penaltyType!: PenaltyType;
  @ApiProperty() penaltyValue!: string;
}

class PackageInclusionDto {
  @ApiProperty() itemId!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ enum: INCLUSION_KINDS }) kind!: InclusionKind;
  @ApiProperty({ type: String, nullable: true }) detail!: string | null;
}

class PackageDepartureDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '2027-01-10' }) departureDate!: string;
  @ApiProperty({ example: '2027-01-17' }) returnDate!: string;
  @ApiProperty({ type: String, nullable: true, example: '799.00' }) priceFromUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) taxesUsd!: string | null;
  @ApiProperty({ type: Number, nullable: true }) capacity!: number | null;
  @ApiProperty({ enum: DEPARTURE_STATUSES }) status!: DepartureStatus;
  @ApiProperty({ type: String, nullable: true }) saleClosesAt!: string | null;
  @ApiProperty() hasFares!: boolean;
}

class PackageFareDto {
  @ApiProperty() id!: string;
  @ApiProperty({ type: String, nullable: true }) departureId!: string | null;
  @ApiProperty() cabinCategoryId!: string;
  @ApiProperty({ type: String, nullable: true }) variantId!: string | null;
  @ApiProperty() isGuaranteed!: boolean;
  @ApiProperty({ minimum: 1, maximum: 4 }) occupancy!: number;
  @ApiProperty({ example: '457.00' }) programPriceUsd!: string;
  @ApiProperty({ example: '342.00' }) taxesUsd!: string;
  @ApiProperty({ example: '799.00', description: 'Calculado por la base' })
  totalPerPersonUsd!: string;
  @ApiProperty({ example: '1598.00', description: 'Calculado por la base' }) totalCabinUsd!: string;
  @ApiProperty({ type: String, nullable: true }) previousPriceUsd!: string | null;
}

class PackageCabinCategoryDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMinM2!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMaxM2!: string | null;
  @ApiProperty({ type: MediaFileDto, nullable: true }) photo!: MediaFileDto | null;
  @ApiProperty() isActive!: boolean;
}

class ItineraryDayDto {
  @ApiProperty({ enum: ITINERARY_DAY_TYPES }) dayType!: ItineraryDayType;
  @ApiProperty({ type: PortRefDto, nullable: true }) port!: PortRefDto | null;
  @ApiProperty({ type: String, nullable: true, example: '07:00' }) arrivalTime!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '17:00' }) departureTime!: string | null;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ type: MediaFileDto, nullable: true }) image!: MediaFileDto | null;
  @ApiProperty({ type: String, nullable: true }) descriptionOverride!: string | null;
}

class FlightSegmentDto {
  @ApiProperty({ enum: FLIGHT_SEGMENT_TYPES }) segmentType!: FlightSegmentType;
  @ApiProperty({ example: 'LATAM' }) airlineName!: string;
  @ApiProperty({ example: '2027-01-09T23:00', description: 'Hora local, sin zona' })
  departsAtLocal!: string;
  @ApiProperty({ type: String, nullable: true, example: '07:40' }) arrivalTime!: string | null;
}

class HotelStayDto {
  @ApiProperty({ type: String, nullable: true }) departureId!: string | null;
  @ApiProperty({ enum: HOTEL_STAY_TIMINGS }) timing!: HotelStayTiming;
  @ApiProperty() hotelName!: string;
  @ApiProperty({ type: String, nullable: true }) city!: string | null;
  @ApiProperty({ example: '2027-01-09' }) checkInDate!: string;
  @ApiProperty({ example: '2027-01-10' }) checkOutDate!: string;
  @ApiProperty({ type: String, nullable: true }) boardBasis!: string | null;
}

class CruiseLineDefaultInclusionDto {
  @ApiProperty() itemId!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ enum: INCLUSION_KINDS }) kind!: InclusionKind;
  @ApiProperty({ type: String, nullable: true }) detail!: string | null;
}

class CruiseLineDefaultTipsDto {
  @ApiProperty({ type: String, nullable: true }) prepaidPerNightUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) onboardPerNightUsd!: string | null;
}

export class PackageCruiseLineDefaultsDto implements PackageCruiseLineDefaults {
  @ApiProperty({ type: [CruiseLineDefaultInclusionDto] })
  inclusions!: CruiseLineDefaultInclusionDto[];
  @ApiProperty({ type: [CancellationTierResponseDto], nullable: true })
  cancellationTiers!: CancellationTierResponseDto[] | null;
  @ApiProperty({ type: CruiseLineDefaultTipsDto }) tips!: CruiseLineDefaultTipsDto;
}

export class PackageDetailDto implements PackageDetail {
  @ApiProperty({ type: String, nullable: true, description: 'Fecha límite de venta (UTC).' })
  saleDeadlineAt!: string | null;
  @ApiProperty({ type: String, nullable: true, description: 'Publicación programada (UTC).' })
  publishFrom!: string | null;
  @ApiProperty() durationIsManual!: boolean;
  @ApiProperty({ type: [ItineraryDayDto] }) itineraryDays!: ItineraryDayDto[];
  @ApiProperty() includesFlights!: boolean;
  @ApiProperty({ type: [FlightSegmentDto] }) flights!: FlightSegmentDto[];
  @ApiProperty({ type: [HotelStayDto] }) hotelStays!: HotelStayDto[];
  @ApiProperty({ type: [String] }) transfers!: string[];
  @ApiProperty({ type: MediaFileDto, nullable: true }) routeMap!: MediaFileDto | null;
  @ApiProperty({ type: MediaFileDto, nullable: true }) routeMapMobile!: MediaFileDto | null;
  @ApiProperty({ type: [HighlightCardDto] }) highlights!: HighlightCardDto[];
  @ApiProperty({ type: [PackageExtraDto] }) extras!: PackageExtraDto[];
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Texto actual de la plantilla general.',
  })
  conditionTemplateBody!: string | null;
  @ApiProperty({ enum: PACKAGE_DATE_MODES }) dateMode!: PackageDateMode;
  @ApiProperty() faresByDeparture!: boolean;
  @ApiProperty({ type: String, nullable: true }) minPriceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) nextDepartureDate!: string | null;
  @ApiProperty({ type: [PackageDepartureDto] }) departures!: PackageDepartureDto[];
  @ApiProperty({ type: [RefDto] }) fareVariants!: RefDto[];
  @ApiProperty({ type: [PackageFareDto] }) fares!: PackageFareDto[];
  @ApiProperty({ type: [PackageCabinCategoryDto] }) cabinCategories!: PackageCabinCategoryDto[];
  @ApiProperty() id!: string;
  @ApiProperty({ enum: PACKAGE_VISIBLE_STATUSES }) status!: PackageVisibleStatus;
  @ApiProperty({ enum: ['DEADLINE_REACHED', 'NO_ACTIVE_DEPARTURES'], nullable: true })
  expiredReason!: 'DEADLINE_REACHED' | 'NO_ACTIVE_DEPARTURES' | null;
  @ApiProperty() updatedAt!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty({ type: ShipPreviewDto }) ship!: ShipPreviewDto;
  @ApiProperty() title!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() summary!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ type: RefDto }) region!: RefDto;
  @ApiProperty({ type: PortRefDto }) departurePort!: PortRefDto;
  @ApiProperty({ type: RefDto, nullable: true }) specialEvent!: RefDto | null;
  @ApiProperty() durationDays!: number;
  @ApiProperty() durationNights!: number;
  @ApiProperty({ type: MediaFileDto, nullable: true }) cover!: MediaFileDto | null;
  @ApiProperty({ type: MediaFileDto, nullable: true }) pdf!: MediaFileDto | null;
  @ApiProperty({ type: String, nullable: true }) pdfUrl!: string | null;
  @ApiProperty({ type: [String] }) badges!: string[];
  @ApiProperty({ type: String, nullable: true }) metaTitle!: string | null;
  @ApiProperty({ type: String, nullable: true }) metaDescription!: string | null;
  @ApiProperty({ type: TipsDto }) tips!: TipsDto;
  @ApiProperty({ type: String, nullable: true }) conditionsBody!: string | null;
  @ApiProperty({ type: [PackageTierDto] }) cancellationTiers!: PackageTierDto[];
  @ApiProperty({ type: [PackageInclusionDto] }) inclusions!: PackageInclusionDto[];
}

export class PackageListItemDto implements PackageListItem {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() shipName!: string;
  @ApiProperty() cruiseLineName!: string;
  @ApiProperty({ enum: PACKAGE_VISIBLE_STATUSES }) status!: PackageVisibleStatus;
  @ApiProperty({ type: String, nullable: true, example: '799.00' }) minPriceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '2027-01-10' })
  nextDepartureDate!: string | null;
  @ApiProperty({ type: String, nullable: true }) saleDeadlineAt!: string | null;
  @ApiProperty({ description: 'Publicado y la fecha límite llega en 7 días o menos.' })
  expiringSoon!: boolean;
  @ApiProperty({ type: String, nullable: true }) createdByName!: string | null;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class PackageListCountsDto implements PackageListCounts {
  @ApiProperty() ALL!: number;
  @ApiProperty() PUBLISHED!: number;
  @ApiProperty() INACTIVE!: number;
  @ApiProperty() TRASHED!: number;
}

export class PackageListResponseDto implements PackageListResponse {
  @ApiProperty({ type: [PackageListItemDto] }) data!: PackageListItemDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
  @ApiProperty({ type: PackageListCountsDto }) counts!: PackageListCountsDto;
}

export class CreatedPackageDto {
  @ApiProperty() id!: string;
}

export class SlugCheckResponseDto implements SlugCheckResponse {
  @ApiProperty() slug!: string;
  @ApiProperty() available!: boolean;
  @ApiProperty() suggestion!: string;
}

export class PackagePublishIssueDto implements PackagePublishIssue {
  @ApiProperty({ enum: PACKAGE_PUBLISH_ISSUE_CODES }) code!: string;
  @ApiProperty({ description: 'Paso del formulario (1 a 8) donde se corrige.' }) step!: number;
  @ApiProperty() message!: string;
}

export class PackageHistoryChangeDto {
  @ApiProperty() path!: string;
  @ApiProperty({ description: 'Valor anterior (JSON).' }) before!: unknown;
  @ApiProperty({ description: 'Valor nuevo (JSON).' }) after!: unknown;
}

export class PackageHistoryItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() at!: string;
  @ApiProperty({ type: String, nullable: true, description: 'null = Sistema' })
  actorName!: string | null;
  @ApiProperty({ example: 'package.fares.update' }) action!: string;
  @ApiProperty({ type: String, nullable: true }) reason!: string | null;
  @ApiProperty({ type: [PackageHistoryChangeDto] }) changes!: PackageHistoryChangeDto[];
}

export class PackageHistoryResponseDto {
  @ApiProperty({ type: [PackageHistoryItemDto] }) data!: PackageHistoryItemDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class ExpirePackagesResultDto {
  @ApiProperty() published!: number;
  @ApiProperty({ description: 'Programados que siguen Inactivos porque les falta algo.' })
  notReady!: number;
  @ApiProperty({ description: 'Paquetes con salidas que vencieron en esta ejecución.' })
  departuresExpired!: number;
  @ApiProperty() expiredByDeadline!: number;
  @ApiProperty() expiredWithoutDepartures!: number;
}

export class PackagePurgeResultDto {
  @ApiProperty() purged!: number;
  @ApiProperty({ description: 'Con reservas o cotizaciones: no se borran.' }) blocked!: number;
}

export class PackagePublishCheckDto implements PackagePublishCheck {
  @ApiProperty() ready!: boolean;
  @ApiProperty({ type: [PackagePublishIssueDto] }) issues!: PackagePublishIssueDto[];
  @ApiProperty({ type: String, nullable: true }) scheduledFor!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '2026-12-11T23:59' })
  suggestedDeadline!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '2027-01-10T23:59' })
  latestDeadline!: string | null;
}
