import { ApiProperty } from '@nestjs/swagger';

export class GoogleClientDto {
    @ApiProperty({
        description: 'Google OAuth client id for the sign-in button',
    })
    clientId: string;
}
