import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module.js';
import { NotificationsService } from '../modules/notifications/notifications.service.js';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);
    const service = app.get(NotificationsService);

    try {
        await service.handleScheduleChanged({
            queue: '1.1',
            date: '2026-12-03',
            previousHours: null,
            hours: [
                0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
                0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
            ],
        });

        console.log('Schedule change handed to the notification queue');
    } finally {
        await app.close();
    }
}

bootstrap().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
