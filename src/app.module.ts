import {Module} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import databaseConfig from "./config/database.config.js";
import {validateEnv} from "./config/env.validation.js";
import alertsEnergyConfig from "./config/alerts-energy.config.js";
import appConfig from './config/api.config.js';
import {DatabaseModule} from './database/database.module.js';
import { TypeOrmLockStore } from './database/locks/typeorm-lock.store.js';
import {HealthModule} from './modules/health/health.module.js';
import {LoggerModule} from 'nestjs-pino';
import {ConfigType} from '@nestjs/config';
import {randomUUID} from 'node:crypto';
import {AlertsEnergyModule} from './integrations/alerts-energy/alerts-energy.module.js';
import {SchedulesModule} from './modules/schedules/schedules.module.js';
import {ScheduleModule} from '@nestjs/schedule';
import redisConfig from "./config/redis.config.js";
import {BullModule} from "@nestjs/bullmq";
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { Redis } from 'ioredis';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import googleConfig from './config/google.config.js';
import jwtConfig from "./config/jwt.config.js";
import {JwtModule} from "@nestjs/jwt";
import { DevicesModule } from './modules/devices/devices.module.js';
import { LocksModule } from '@nestjs/locks';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';

@Module({
    imports: [
        LoggerModule.forRootAsync({
            inject: [appConfig.KEY],

            useFactory: (
                config: ConfigType<typeof appConfig>,
            ) => ({
                pinoHttp: {
                    level: config.logLevel,

                    genReqId: () => randomUUID(),

                    redact: {
                        paths: [
                            'req.headers.authorization',
                            'req.headers.cookie',
                            'req.headers["x-api-key"]',
                            'res.headers["set-cookie"]',
                        ],
                        censor: '[REDACTED]',
                    },

                    transport: config.isProduction
                        ? undefined
                        : {
                            target: 'pino-pretty',
                            options: {
                                colorize: true,
                                singleLine: true,
                                translateTime: 'SYS:standard',
                            },
                        },
                },
            }),
        }),
        ConfigModule.forRoot({
            isGlobal: true,
            cache: true,
            validate: validateEnv,
            load: [
                appConfig,
                databaseConfig,
                alertsEnergyConfig,
                redisConfig,
                googleConfig,
                jwtConfig
            ],
        }),
        JwtModule.registerAsync({
            global: true,
            inject: [jwtConfig.KEY],
            useFactory: (config: ConfigType<typeof jwtConfig>) => ({
                secret: config.accessSecret,
                signOptions: {
                    expiresIn: config.accessTtl,
                    algorithm: 'HS256',
                },
            }),
        }),
        BullModule.forRootAsync({
            imports: [ConfigModule],
            inject: [redisConfig.KEY],
            useFactory: (config: ConfigType<typeof redisConfig>) => ({
                connection: new Redis({
                    host: config.host,
                    port: config.port,
                    maxRetriesPerRequest: null,
                }),
            }),
        }),
        ScheduleModule.forRoot(),
        DatabaseModule,
        LocksModule.forRoot(),
        HealthModule,
        AlertsEnergyModule,
        SchedulesModule,
        NotificationsModule,
        UsersModule,
        AuthModule,
        DevicesModule,
        RateLimitModule,
    ],
    providers: [TypeOrmLockStore],
})
export class AppModule {
}