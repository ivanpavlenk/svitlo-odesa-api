import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
} from '@nestjs/swagger';

import { AuthService } from './auth.service.js';
import { googleLoginSchema } from './schemas/google-login.schema.js';
import type { GoogleLoginDto } from './schemas/google-login.schema.js';
import { GoogleLoginRequestDto } from './dto/google-login.dto.js';
import { AuthTokensDto } from './dto/auth-tokens.dto.js';
import { CurrentUserDto } from './dto/current-user.dto.js';
import { GoogleClientDto } from './dto/google-client.dto.js';
import { ZodValidationPipe } from '../../common/pipes/ZodValidationPipe.js';
import { RefreshTokenRequestDto } from './dto/refresh-token.dto.js';
import { refreshTokenSchema } from './schemas/refresh-token.schema.js';
import type { RefreshTokenDto } from './schemas/refresh-token.schema.js';
import { JwtAuthGuard } from './guards/jwt.auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { AuthUser } from './types/auth-user.type.js';
import { Throttle } from '@nestjs/throttler';
import {
  AUTH_RATE_LIMIT,
  RATE_LIMIT_TTL,
} from '../../rate-limit/rate-limit.module.js';

const authThrottle = {
  default: { limit: AUTH_RATE_LIMIT, ttl: RATE_LIMIT_TTL },
};
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('google/client-id')
  @ApiOperation({
    operationId: 'getGoogleClientId',
    summary: 'Google OAuth client id for the sign-in button',
  })
  @ApiOkResponse({ type: GoogleClientDto })
  googleClientId(): GoogleClientDto {
    return { clientId: this.authService.getGoogleClientId() };
  }

  @Post('google')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'loginWithGoogle', summary: 'Sign in with Google' })
  @ApiBody({ type: GoogleLoginRequestDto })
  @ApiOkResponse({ type: AuthTokensDto })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  @ApiBadRequestResponse()
  async loginWithGoogle(
    @Body(new ZodValidationPipe(googleLoginSchema))
    body: GoogleLoginDto,
  ): Promise<AuthTokensDto> {
    return this.authService.loginWithGoogle(body.idToken);
  }

  @Post('refresh')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'refreshTokens',
    summary: 'Refresh authentication tokens',
  })
  @ApiBody({ type: RefreshTokenRequestDto })
  @ApiOkResponse({ type: AuthTokensDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  async refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema))
    body: RefreshTokenDto,
  ): Promise<AuthTokensDto> {
    return this.authService.refresh(body.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getCurrentUser', summary: 'Get current user profile' })
  @ApiOkResponse({ type: CurrentUserDto })
  @ApiUnauthorizedResponse()
  async getMe(@CurrentUser() user: AuthUser) {
    return this.authService.getMe(user.userId);
  }

  @Post('logout')
  @Throttle(authThrottle)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'logout', summary: 'Logout from current session' })
  @ApiBody({ type: RefreshTokenRequestDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  async logout(
    @Body(new ZodValidationPipe(refreshTokenSchema))
    body: RefreshTokenDto,
  ): Promise<void> {
    await this.authService.logout(body.refreshToken);
  }
}
