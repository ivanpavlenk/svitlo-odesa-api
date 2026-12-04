import { ConfigType } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';

import databaseConfig from '../config/database.config.js';

export function createDatabaseOptions(
    config: ConfigType<typeof databaseConfig>,
): DataSourceOptions {
    return {
        type: 'postgres',

        host: config.host,
        port: config.port,

        username: config.username,
        password: config.password,
        database: config.database,

        synchronize: false,
        dropSchema: false,
        migrationsRun: false,

        ssl: config.ssl
            ? { rejectUnauthorized: true }
            : false,

        poolSize: config.poolSize,

        connectTimeoutMS: 5000,

        logging: ['error', 'warn'],

        extra: {
            idleTimeoutMillis: 30000,
        },
    };
}