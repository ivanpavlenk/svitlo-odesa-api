import 'reflect-metadata';
import 'dotenv/config';

import { DataSource } from 'typeorm';
import { join } from 'node:path';

import databaseConfig from '../config/database.config.js';
import { validateEnv } from '../config/env.validation.js';
import { createDatabaseOptions } from './database.options.js';

const directory = import.meta.dirname;

const env = validateEnv(process.env);

const config: ReturnType<typeof databaseConfig> = {
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
    ssl: env.DB_SSL,
    poolSize: env.DB_POOL_SIZE,
};

const toGlob = (...parts: string[]) =>
    join(...parts).replaceAll('\\', '/');

export default new DataSource({
    ...createDatabaseOptions(config),

    entities: [toGlob(directory, '..', '**', '*.entity.js')],

    migrations: [toGlob(directory, 'migrations', '*.js')],

    migrationsTableName: 'typeorm_migrations',
});
