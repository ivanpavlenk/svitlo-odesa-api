import {
    Controller,
    Get,
    Put,
    Body,
    UseGuards,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';

import {
    ApiTags,
    ApiBearerAuth,
    ApiBody,
    ApiNoContentResponse,
} from '@nestjs/swagger';

import { NotificationsService } from './notifications.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/types/auth-user.type.js';

import { subscriptionSettingsSchema } from './schemas/subscription-settings.schema.js';
import type { SubscriptionSettingsDto } from './schemas/subscription-settings.schema.js';
import { SubscriptionSettingsRequestDto } from './dto/subscription-settings.dto.js';
import {JwtAuthGuard} from "../auth/guards/jwt.auth.guard.js";
import {ZodValidationPipe} from "../../common/pipes/ZodValidationPipe.js";

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
    constructor(
        private readonly notificationsService: NotificationsService,
    ) {}

    @Get('settings')
    async getSettings(@CurrentUser() user: AuthUser) {
        return this.notificationsService.getSettings(user.userId);
    }

    @Put('settings')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiBody({ type: SubscriptionSettingsRequestDto })
    @ApiNoContentResponse()
    async saveSettings(
        @CurrentUser() user: AuthUser,
        @Body(new ZodValidationPipe(subscriptionSettingsSchema))
        body: SubscriptionSettingsDto,
    ): Promise<void> {
        await this.notificationsService.saveSettings(
            user.userId,
            body,
        );
    }
}