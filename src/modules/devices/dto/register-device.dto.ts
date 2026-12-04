import { ApiProperty } from '@nestjs/swagger';
import type { DevicePlatform } from '../types/device-platform.type.js';

export class RegisterDeviceRequestDto {
    @ApiProperty({
        example: 'ExponentPushToken[xxxxxxxx]',
    })
    pushToken: string;

    @ApiProperty({ enum: ['ios', 'android'] })
    platform: DevicePlatform;
}