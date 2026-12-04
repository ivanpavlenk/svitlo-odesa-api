import { validateEnv } from './env.validation.js';

describe('Environment validation', () => {
    const validEnv = {
        NODE_ENV: 'test',
        DB_HOST: 'localhost',
        DB_PORT: '5432',
        DB_USERNAME: 'svitlo',
        DB_PASSWORD: 'password',
        DB_DATABASE: 'svitlo_test',
        DB_SSL: 'false',
        ALERTS_ENERGY_BASE_URL: 'https://alerts.energy',
        ALERTS_ENERGY_API_KEY: 'test-key',
        ALERTS_ENERGY_KATOTTG: 'UA51000000000030770',
        ALERTS_ENERGY_INITIATOR: 'odeska_oblast_oblenergo',
        REDIS_HOST: '127.0.0.1',
        GOOGLE_CLIENT_ID: 'test-google-client',
        JWT_ACCESS_SECRET: 'a'.repeat(64),
    };

    it('should validate correct configuration', () => {
        const config = validateEnv(validEnv);

        expect(config.DB_PORT).toBe(5432);
        expect(config.DB_SSL).toBe(false);
    });

    it('should reject invalid database port', () => {
        expect(() =>
            validateEnv({
                ...validEnv,
                DB_PORT: 'invalid',
            }),
        ).toThrow('Environment validation failed');
    });

    it('should reject missing database host', () => {
        expect(() =>
            validateEnv({
                ...validEnv,
                DB_HOST: undefined,
            }),
        ).toThrow('Environment validation failed');
    });

    it('should reject invalid environment', () => {
        expect(() =>
            validateEnv({
                ...validEnv,
                NODE_ENV: 'unknown',
            }),
        ).toThrow('Environment validation failed');
    });
});