import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { seconds, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

export const DEFAULT_RATE_LIMIT = 60;

export const AUTH_RATE_LIMIT = 10;

export const RATE_LIMIT_TTL = seconds(60);

@Module({
    imports: [
        ThrottlerModule.forRoot({
            throttlers: [
                {
                    ttl: RATE_LIMIT_TTL,
                    limit: DEFAULT_RATE_LIMIT,
                },
            ],
        }),
    ],
    providers: [
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard,
        },
    ],
})
export class RateLimitModule {}
