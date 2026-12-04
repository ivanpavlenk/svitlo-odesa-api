import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { AlertsEnergyService } from '../integrations/alerts-energy/alerts-energy.service.js';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);

    try {
        const service = app.get(AlertsEnergyService);

        const schedules = await service.getSchedules();

        console.dir(schedules, { depth: null });
    } finally {
        await app.close();
    }
}

bootstrap().catch((error: unknown) => {
    console.error('Integration check failed', error);
    process.exitCode = 1;
});