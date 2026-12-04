import { ApiProperty } from '@nestjs/swagger';

export class SubscriptionSettingsRequestDto {
    @ApiProperty({ example: '1.1' })
    queue: string;

    @ApiProperty({
        type: [Number],
        example: [30, 60],
        description: 'Allowed values: 30, 60, 120',
    })
    notifyBefore: number[];

    @ApiProperty({ example: true })
    notifyOnChange: boolean;

    @ApiProperty({ example: true })
    isActive: boolean;
}