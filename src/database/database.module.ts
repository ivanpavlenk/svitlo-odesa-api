import { Module } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import databaseConfig from '../config/database.config.js';
import { createDatabaseOptions } from './database.options.js';

@Module({
    imports: [
        TypeOrmModule.forRootAsync({
            inject: [databaseConfig.KEY],

            useFactory: (
                config: ConfigType<typeof databaseConfig>,
            ) => ({
                ...createDatabaseOptions(config),

                autoLoadEntities: true,
                retryAttempts: 5,
                retryDelay: 3000,
            }),
        }),
    ],
})
export class DatabaseModule {}