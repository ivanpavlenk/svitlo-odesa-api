import { ApiProperty } from '@nestjs/swagger';

export class GoogleLoginRequestDto {
    @ApiProperty({
        description: 'Google ID Token',
    })
    idToken: string;
}