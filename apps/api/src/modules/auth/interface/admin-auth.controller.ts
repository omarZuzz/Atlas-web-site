import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AllowPendingPasswordChange } from '../../../shared/decorators/allow-pending-password-change.decorator.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { SensitiveRateLimit } from '../../../shared/decorators/sensitive-rate-limit.decorator.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { ChangePasswordUseCase } from '../application/change-password.use-case.js';
import { GetSessionProfileUseCase } from '../application/get-session-profile.use-case.js';
import { LoginUseCase } from '../application/login.use-case.js';
import { LogoutUseCase } from '../application/logout.use-case.js';
import { AdminLoginResponseDto, AdminMeResponseDto } from './auth-response.dto.js';
import { toLoginResponse, toMeResponse } from './auth-response.mapper.js';
import { ChangePasswordDto } from './change-password.dto.js';
import { LoginDto } from './login.dto.js';
import { SessionCookie } from './session-cookie.js';

const requestContext = (request: Request) => ({
  ip: request.ip ?? null,
  userAgent: request.get('user-agent') ?? null,
});

/** Autenticación del panel (EP-01). Controller sin lógica: valida, llama al caso de uso y mapea. */
@ApiTags('admin-auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly getSessionProfile: GetSessionProfileUseCase,
    private readonly cookie: SessionCookie,
  ) {}

  /** HU-AUT-01 */
  @Public()
  @SensitiveRateLimit()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminLoginResponseDto })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AdminLoginResponseDto> {
    const result = await this.loginUseCase.execute({
      email: dto.email,
      password: dto.password,
      remember: dto.remember ?? false,
      ...requestContext(request),
    });
    this.cookie.write(response, result.token, result.session);
    return toLoginResponse(result.user);
  }

  /** HU-AUT-03. Público para poder limpiar la cookie aunque la sesión ya haya vencido. */
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logoutUseCase.execute({
      token: this.cookie.read(request),
      ...requestContext(request),
    });
    this.cookie.clear(response);
  }

  /** Usuario de la sesión actual con los permisos de sus roles (HU-CRU-51). */
  @AllowPendingPasswordChange()
  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminMeResponseDto })
  async me(@CurrentUser() user: AuthenticatedUser): Promise<AdminMeResponseDto> {
    return toMeResponse(await this.getSessionProfile.execute(user));
  }

  /** HU-PWD-02 (cambio forzado) y base de HU-PWD-03. Cierra las demás sesiones del usuario. */
  @AllowPendingPasswordChange()
  @SensitiveRateLimit()
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiNoContentResponse()
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    await this.changePasswordUseCase.execute({
      userId: user.id,
      sessionId: user.sessionId,
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
      ...requestContext(request),
    });
  }
}
