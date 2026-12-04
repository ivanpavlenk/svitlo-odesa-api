import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { SchedulesService } from '../modules/schedules/schedules.service.js';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);

    try {
        const schedulesService = app.get(SchedulesService);

        await schedulesService.syncSchedules();

        console.log('Schedules synchronized successfully');
    } finally {
        await app.close();
    }
}

bootstrap().catch((error: unknown) => {
    console.error('Synchronization failed', error);
    process.exitCode = 1;
});