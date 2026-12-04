import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { DevicesModule } from '../devices/devices.module.js';
import { ScheduleEntity } from '../schedules/entities/schedule.entity.js';
import { ExpoPushClient } from './expo-push.client.js';
import { NotificationSubscriptionEntity } from './entities/notification-subscription.entity.js';
import { NotificationsController } from './notifications.controller.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';
import { NotificationsConsumer } from './notifications.consumer.js';
import { NotificationsProducer } from './notifications.producer.js';
import { NotificationsService } from './notifications.service.js';

@Module({
    imports: [
        AuthModule,
        DevicesModule,
        TypeOrmModule.forFeature([
            NotificationSubscriptionEntity,
            ScheduleEntity,
        ]),
        BullModule.registerQueue({
            name: NOTIFICATIONS_QUEUE,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 1000,
                },
                removeOnComplete: {
                    age: 86400,
                    count: 1000,
                },
                removeOnFail: {
                    age: 604800,
                    count: 1000,
                },
            },
        }),
    ],
    controllers: [NotificationsController],
    providers: [
        NotificationsService,
        NotificationsProducer,
        NotificationsConsumer,
        ExpoPushClient,
    ],
    exports: [NotificationsService],
})
export class NotificationsModule {}
