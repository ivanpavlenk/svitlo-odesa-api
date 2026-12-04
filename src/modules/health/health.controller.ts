import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

import {
    HealthCheck,
    HealthCheckService,
    TypeOrmHealthIndicator,
} from '@nestjs/terminus';

import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
    constructor(
        private readonly health: HealthCheckService,

        private readonly database: TypeOrmHealthIndicator,
    ) {}

    @Get('live')
    live() {
        return {
            status: 'ok',
        };
    }

    @Get('ready')
    @HealthCheck()
    ready() {
        return this.health.check([
            () =>
                this.database.pingCheck('postgres', {
                    timeout: 2000,
                }),
        ]);
    }
}