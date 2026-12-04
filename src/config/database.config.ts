import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
    host: process.env.DB_HOST!,

    port: Number(process.env.DB_PORT ?? 5432),

    username: process.env.DB_USERNAME!,

    password: process.env.DB_PASSWORD!,

    database: process.env.DB_DATABASE!,

    ssl: process.env.DB_SSL === 'true',

    poolSize: Number(process.env.DB_POOL_SIZE ?? 10),
}));