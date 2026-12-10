import {
    Controller,
    Post,
    Body,
    UseGuards,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';

import {
    ApiTags,
    ApiBearerAuth,
    ApiOperation,
    ApiBody,
    ApiNoContentResponse,
    ApiUnauthorizedResponse,
    ApiBadRequestResponse,
} from '@nestjs/swagger';

import { DevicesService } from './devices.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/types/auth-user.type.js';
import { registerDeviceSchema } from './schemas/register-device.schema.js';
import type { RegisterDeviceDto } from './schemas/register-device.schema.js';
import { RegisterDeviceRequestDto } from './dto/register-device.dto.js';
import {JwtAuthGuard} from "../auth/guards/jwt.auth.guard.js";
import {ZodValidationPipe} from "../../common/pipes/ZodValidationPipe.js";
import {deactivateDeviceSchema} from "./schemas/deactivate-device.schema.js";
import type {DeactivateDeviceDto} from "./schemas/deactivate-device.schema.js";

@ApiTags('Devices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('devices')
export class DevicesController {
    constructor(
        private readonly devicesService: DevicesService,
    ) {}

    @Post('register')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({
        operationId: 'registerDevice',
        summary: 'Register push notification device',
    })
    @ApiBody({ type: RegisterDeviceRequestDto })
    @ApiNoContentResponse()
    @ApiUnauthorizedResponse()
    @ApiBadRequestResponse()
    async register(
        @CurrentUser() user: AuthUser,
        @Body(new ZodValidationPipe(registerDeviceSchema))
        body: RegisterDeviceDto,
    ): Promise<void> {
        await this.devicesService.registerDevice(
            user.userId,
            body.pushToken,
            body.platform,
        );
    }

    @Post('deactivate')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({
        operationId: 'deactivateDevice',
        summary: 'Deactivate push notification device',
    })
    @ApiBody({
        schema: {
            type: 'object',
            required: ['pushToken'],
            properties: {
                pushToken: { type: 'string' },
            },
        },
    })
    @ApiNoContentResponse()
    async deactivate(
        @CurrentUser() user: AuthUser,
        @Body(new ZodValidationPipe(deactivateDeviceSchema))
        body: DeactivateDeviceDto,
    ): Promise<void> {
        await this.devicesService.deactivateDevice(
            user.userId,
            body.pushToken,
        );
    }
}