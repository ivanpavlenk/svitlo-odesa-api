import { registerAs } from '@nestjs/config';

export default registerAs('alertsEnergy', () => ({
    baseUrl: process.env.ALERTS_ENERGY_BASE_URL!,
    apiKey: process.env.ALERTS_ENERGY_API_KEY!,
    timeout: Number(process.env.ALERTS_ENERGY_TIMEOUT ?? 10000),
    katottg: process.env.ALERTS_ENERGY_KATOTTG!,
    initiator: process.env.ALERTS_ENERGY_INITIATOR!,
    maxRetries: Number(
        process.env.ALERTS_ENERGY_MAX_RETRIES ?? 2,
    ),

    retryDelay: Number(
        process.env.ALERTS_ENERGY_RETRY_DELAY ?? 1000,
    ),
}));