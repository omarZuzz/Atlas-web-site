import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import {
  CRUISE_TYPES,
  INCLUSION_KINDS,
  ITINERARY_DAY_TYPES,
  PACKAGE_DATE_MODES,
  PENALTY_TYPES,
  PUBLIC_MONTH_PATTERN,
  PUBLIC_PACKAGE_SORTS,
  type CruiseType,
  type InclusionKind,
  type ItineraryDayType,
  type PackageDateMode,
  type PenaltyType,
  type PublicPackageSort,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';

/** `GET /packages`: filtros del sitio público (D-77). */
export class PublicPackageListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Slug de la región.', example: 'caribe' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  region?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  cruiseLineId?: string;

  @ApiPropertyOptional({ description: 'Mes de zarpe `AAAA-MM`.', example: '2027-01' })
  @IsOptional()
  @Matches(PUBLIC_MONTH_PATTERN, { message: 'El mes debe tener el formato AAAA-MM' })
  month?: string;

  @ApiPropertyOptional({ enum: CRUISE_TYPES, description: 'D-86: marítimo o fluvial.' })
  @IsOptional()
  @IsIn(CRUISE_TYPES)
  cruiseType?: CruiseType;

  @ApiPropertyOptional({ enum: PUBLIC_PACKAGE_SORTS, default: 'next-departure' })
  @IsOptional()
  @IsIn(PUBLIC_PACKAGE_SORTS)
  sort?: PublicPackageSort;
}

export class PublicImageDto {
  @ApiProperty() url!: string;
  @ApiProperty({ type: String, nullable: true }) altText!: string | null;
  @ApiProperty({ type: Number, nullable: true }) width!: number | null;
  @ApiProperty({ type: Number, nullable: true }) height!: number | null;
}

class PublicCruiseLineDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: PublicImageDto, nullable: true }) logo!: PublicImageDto | null;
}

class PublicRegionRefDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

class PublicShipNameDto {
  @ApiProperty() name!: string;
}

export class PublicPackageCardDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty() durationDays!: number;
  @ApiProperty() durationNights!: number;
  @ApiProperty({ type: [String] }) badges!: string[];
  @ApiProperty({ type: String, nullable: true, example: '799.00' }) minPriceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true, example: '2027-01-10' })
  nextDepartureDate!: string | null;
  @ApiProperty({ type: [String] }) departureDates!: string[];
  @ApiProperty({ type: PublicImageDto, nullable: true }) cover!: PublicImageDto | null;
  @ApiProperty({ enum: CRUISE_TYPES }) cruiseType!: CruiseType;
  @ApiProperty({ type: PublicShipNameDto }) ship!: PublicShipNameDto;
  @ApiProperty({ type: PublicCruiseLineDto }) cruiseLine!: PublicCruiseLineDto;
  @ApiProperty({ type: PublicRegionRefDto }) region!: PublicRegionRefDto;
  @ApiProperty({ type: [String] }) ports!: string[];
}

export class PublicPackageListResponseDto {
  @ApiProperty({ type: [PublicPackageCardDto] }) data!: PublicPackageCardDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

class PublicRegionFilterDto extends PublicRegionRefDto {
  @ApiProperty() packageCount!: number;
  @ApiProperty({ type: PublicImageDto, nullable: true }) cover!: PublicImageDto | null;
}

class PublicMonthFilterDto {
  @ApiProperty({ example: '2027-01' }) month!: string;
  @ApiProperty() packageCount!: number;
}

class PublicCruiseLineFilterDto extends PublicCruiseLineDto {
  @ApiProperty() packageCount!: number;
  @ApiProperty() departureCount!: number;
  @ApiProperty({ type: String, nullable: true }) minPriceUsd!: string | null;
}

class PublicCruiseTypeFilterDto {
  @ApiProperty({ enum: CRUISE_TYPES }) cruiseType!: CruiseType;
  @ApiProperty() packageCount!: number;
}

export class PublicPackageFiltersDto {
  @ApiProperty({ type: [PublicRegionFilterDto] }) regions!: PublicRegionFilterDto[];
  @ApiProperty({ type: [PublicMonthFilterDto] }) months!: PublicMonthFilterDto[];
  @ApiProperty({ type: [PublicCruiseLineFilterDto] }) cruiseLines!: PublicCruiseLineFilterDto[];
  @ApiProperty({ type: [PublicCruiseTypeFilterDto] }) cruiseTypes!: PublicCruiseTypeFilterDto[];
}

class PublicPortDto {
  @ApiProperty() name!: string;
  @ApiProperty() countryCode!: string;
}

class PublicShipDto {
  @ApiProperty() name!: string;
  @ApiProperty({ enum: CRUISE_TYPES }) cruiseType!: CruiseType;
  @ApiProperty({ type: PublicImageDto, nullable: true }) cover!: PublicImageDto | null;
  @ApiProperty() yearBuilt!: number;
  @ApiProperty({ type: Number, nullable: true }) yearRenovated!: number | null;
  @ApiProperty({ type: Number, nullable: true }) tonnage!: number | null;
  @ApiProperty() maxPassengers!: number;
  @ApiProperty({ type: Number, nullable: true }) spaceRatio!: number | null;
}

class PublicDepartureDto {
  @ApiProperty() id!: string;
  @ApiProperty() departureDate!: string;
  @ApiProperty() returnDate!: string;
  @ApiProperty({ type: String, nullable: true }) priceFromUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) taxesUsd!: string | null;
}

class PublicVariantDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

class PublicFareDto {
  @ApiProperty({ type: String, nullable: true }) departureId!: string | null;
  @ApiProperty() cabinCategoryId!: string;
  @ApiProperty({ type: String, nullable: true }) variantId!: string | null;
  @ApiProperty() isGuaranteed!: boolean;
  @ApiProperty() occupancy!: number;
  @ApiProperty() programPriceUsd!: string;
  @ApiProperty() taxesUsd!: string;
  @ApiProperty() totalPerPersonUsd!: string;
  @ApiProperty() totalCabinUsd!: string;
  @ApiProperty({ type: String, nullable: true }) previousPriceUsd!: string | null;
}

class PublicCabinDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMinM2!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMaxM2!: string | null;
  @ApiProperty({ type: PublicImageDto, nullable: true }) photo!: PublicImageDto | null;
}

class PublicItineraryDayDto {
  @ApiProperty() dayNumber!: number;
  @ApiProperty({ enum: ITINERARY_DAY_TYPES }) dayType!: ItineraryDayType;
  @ApiProperty({ type: PublicPortDto, nullable: true }) port!: PublicPortDto | null;
  @ApiProperty({ type: String, nullable: true }) arrivalTime!: string | null;
  @ApiProperty({ type: String, nullable: true }) departureTime!: string | null;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ type: PublicImageDto, nullable: true }) image!: PublicImageDto | null;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
}

class PublicFlightDto {
  @ApiProperty() segmentType!: string;
  @ApiProperty() airlineName!: string;
  @ApiProperty() departsAtLocal!: string;
  @ApiProperty({ type: String, nullable: true }) arrivalTime!: string | null;
}

class PublicHotelStayDto {
  @ApiProperty({ type: String, nullable: true }) departureId!: string | null;
  @ApiProperty() timing!: string;
  @ApiProperty() hotelName!: string;
  @ApiProperty({ type: String, nullable: true }) city!: string | null;
  @ApiProperty() checkInDate!: string;
  @ApiProperty() checkOutDate!: string;
  @ApiProperty({ type: String, nullable: true }) boardBasis!: string | null;
}

class PublicInclusionDto {
  @ApiProperty() label!: string;
  @ApiProperty({ enum: INCLUSION_KINDS }) kind!: InclusionKind;
  @ApiProperty({ type: String, nullable: true }) detail!: string | null;
}

class PublicHighlightDto {
  @ApiProperty() title!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: PublicImageDto, nullable: true }) image!: PublicImageDto | null;
}

class PublicTipsDto {
  @ApiProperty() included!: boolean;
  @ApiProperty({ type: String, nullable: true }) prepaidPerNightUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) onboardPerNightUsd!: string | null;
}

class PublicTierDto {
  @ApiProperty() daysBeforeMin!: number;
  @ApiProperty({ type: Number, nullable: true }) daysBeforeMax!: number | null;
  @ApiProperty({ enum: PENALTY_TYPES }) penaltyType!: PenaltyType;
  @ApiProperty() penaltyValue!: string;
}

class PublicExtraDto {
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true }) priceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) variantId!: string | null;
}

export class PublicPackageDetailDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty({ description: 'HTML saneado.' }) description!: string;
  @ApiProperty() durationDays!: number;
  @ApiProperty() durationNights!: number;
  @ApiProperty({ type: [String] }) badges!: string[];
  @ApiProperty({ type: String, nullable: true }) metaTitle!: string | null;
  @ApiProperty({ type: String, nullable: true }) metaDescription!: string | null;
  @ApiProperty({ type: PublicImageDto, nullable: true }) cover!: PublicImageDto | null;
  @ApiProperty({ type: String, nullable: true }) brochureUrl!: string | null;
  @ApiProperty({ type: PublicRegionRefDto }) region!: PublicRegionRefDto;
  @ApiProperty({ type: String, nullable: true }) specialEvent!: string | null;
  @ApiProperty({ type: PublicPortDto }) departurePort!: PublicPortDto;
  @ApiProperty({ type: PublicShipDto }) ship!: PublicShipDto;
  @ApiProperty({ type: PublicCruiseLineDto }) cruiseLine!: PublicCruiseLineDto;
  @ApiProperty({ type: String, nullable: true }) minPriceUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) nextDepartureDate!: string | null;
  @ApiProperty({ enum: PACKAGE_DATE_MODES }) dateMode!: PackageDateMode;
  @ApiProperty() faresByDeparture!: boolean;
  @ApiProperty({ type: [PublicDepartureDto] }) departures!: PublicDepartureDto[];
  @ApiProperty({ type: [PublicVariantDto] }) fareVariants!: PublicVariantDto[];
  @ApiProperty({ type: [PublicFareDto] }) fares!: PublicFareDto[];
  @ApiProperty({ type: [PublicCabinDto] }) cabinCategories!: PublicCabinDto[];
  @ApiProperty({ type: [PublicItineraryDayDto] }) itineraryDays!: PublicItineraryDayDto[];
  @ApiProperty() includesFlights!: boolean;
  @ApiProperty({ type: [PublicFlightDto] }) flights!: PublicFlightDto[];
  @ApiProperty({ type: [PublicHotelStayDto] }) hotelStays!: PublicHotelStayDto[];
  @ApiProperty({ type: [String] }) transfers!: string[];
  @ApiProperty({ type: PublicImageDto, nullable: true }) routeMap!: PublicImageDto | null;
  @ApiProperty({ type: PublicImageDto, nullable: true }) routeMapMobile!: PublicImageDto | null;
  @ApiProperty({ type: [PublicInclusionDto] }) inclusions!: PublicInclusionDto[];
  @ApiProperty({ type: [PublicHighlightDto] }) highlights!: PublicHighlightDto[];
  @ApiProperty({ type: PublicTipsDto }) tips!: PublicTipsDto;
  @ApiProperty({ type: String, nullable: true }) conditionsBody!: string | null;
  @ApiProperty({ type: [PublicTierDto] }) cancellationTiers!: PublicTierDto[];
  @ApiProperty({ type: [PublicExtraDto] }) extras!: PublicExtraDto[];
}

/** `kind: 'package'` trae la ficha; `kind: 'redirect'`, el slug actual. */
export class PublicPackageResponseDto {
  @ApiProperty({ enum: ['package', 'redirect'] }) kind!: 'package' | 'redirect';
  @ApiPropertyOptional({ type: PublicPackageDetailDto }) package?: PublicPackageDetailDto;
  @ApiPropertyOptional() slug?: string;
}
