import { ApiProperty } from '@nestjs/swagger';
import {
  PERMISSION_KEYS,
  RoleName,
  type PermissionKey,
  type AdminLoginResponse,
  type AdminMeResponse,
  type SessionUser,
} from '@atlas/shared';

export class SessionUserDto implements SessionUser {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: RoleName, isArray: true }) roles!: RoleName[];
}

export class AdminLoginResponseDto implements AdminLoginResponse {
  @ApiProperty({ enum: ['authenticated'] }) status!: 'authenticated';
  @ApiProperty({ type: SessionUserDto }) user!: SessionUserDto;
  @ApiProperty() mustChangePassword!: boolean;
}

class SessionInfoDto {
  @ApiProperty({ example: '2026-12-07T15:30:00.000Z' }) expiresAt!: string;
}

export class AdminMeResponseDto implements AdminMeResponse {
  @ApiProperty({ type: SessionUserDto }) user!: SessionUserDto;
  @ApiProperty({ enum: PERMISSION_KEYS, isArray: true }) permissions!: PermissionKey[];
  @ApiProperty() mustChangePassword!: boolean;
  @ApiProperty({ type: SessionInfoDto }) session!: SessionInfoDto;
}
