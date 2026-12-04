import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
    name: process.env.APP_NAME ?? 'svitlo-odesa-api',

    environment: process.env.NODE_ENV ?? 'development',

    port: Number(process.env.PORT ?? 3000),

    apiPrefix: process.env.API_PREFIX ?? 'api',

    corsOrigins: (process.env.CORS_ORIGINS ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),

    swaggerEnabled:
        process.env.SWAGGER_ENABLED === 'true',

    logLevel: process.env.LOG_LEVEL ?? 'info',

    isProduction:
        process.env.NODE_ENV === 'production',
}));