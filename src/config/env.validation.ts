import Joi from 'joi';

export const envSchema = Joi.object({
    NODE_ENV: Joi.string()
        .valid('development', 'production', 'test')
        .default('development'),

    APP_NAME: Joi.string()
        .default('svitlo-odesa-api'),

    PORT: Joi.number()
        .port()
        .default(3000),

    API_PREFIX: Joi.string()
        .default('api'),

    CORS_ORIGINS: Joi.string()
        .allow('')
        .default(''),

    SWAGGER_ENABLED: Joi.boolean()
        .default(false),

    LOG_LEVEL: Joi.string()
        .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
        .default('info'),

    // Database

    DB_HOST: Joi.string().required(),

    DB_PORT: Joi.number()
        .port()
        .default(5432),

    DB_USERNAME: Joi.string().required(),

    DB_PASSWORD: Joi.string().required(),

    DB_DATABASE: Joi.string().required(),

    DB_SSL: Joi.boolean().default(false),

    DB_POOL_SIZE: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(10),

    // Alerts Energy

    ALERTS_ENERGY_BASE_URL: Joi.string().uri().required(),
    ALERTS_ENERGY_API_KEY: Joi.string().required(),
    ALERTS_ENERGY_TIMEOUT: Joi.number().integer().positive().default(10000),
    ALERTS_ENERGY_KATOTTG: Joi.string().required(),
    ALERTS_ENERGY_INITIATOR: Joi.string().required(),
    ALERTS_ENERGY_MAX_RETRIES: Joi.number()
        .integer()
        .min(0)
        .max(5)
        .default(2),

    ALERTS_ENERGY_RETRY_DELAY: Joi.number()
        .integer()
        .min(100)
        .max(10000)
        .default(1000),
    REDIS_HOST: Joi.string().required(),
    REDIS_PORT: Joi.number().port().default(6379),

    GOOGLE_CLIENT_ID: Joi.string().required(),

    JWT_ACCESS_SECRET: Joi.string().min(64).required(),
    JWT_ACCESS_TTL: Joi.number().integer().positive().default(900),
    REFRESH_TOKEN_TTL: Joi.number().integer().positive().default(2592000),
});

export function validateEnv(
    config: Record<string, unknown>,
) {
    const { error, value } = envSchema.validate(config, {
        abortEarly: false,
        allowUnknown: true,
        convert: true,
    });

    if (error) {
        throw new Error(
            `Environment validation failed: ${error.message}`,
        );
    }

    return value;
}