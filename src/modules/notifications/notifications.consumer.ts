import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

import { DevicesService } from '../devices/devices.service.js';
import { ExpoPushClient } from './expo-push.client.js';
import { buildPushMessage } from './notification-message.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';
import type { NotificationJob } from './types/notification-job.type.js';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsConsumer extends WorkerHost {
    private readonly logger = new Logger(NotificationsConsumer.name);

    constructor(
        private readonly devices: DevicesService,
        private readonly expoPush: ExpoPushClient,
    ) {
        super();
    }

    async process(job: Job<NotificationJob>): Promise<void> {
        const devices = await this.devices.findActiveDevices(job.data.userId);

        if (devices.length === 0) {
            this.logger.log({
                message: 'Notification skipped, no active devices',
                jobId: job.id,
                userId: job.data.userId,
                type: job.data.type,
            });
            return;
        }

        const message = buildPushMessage(job.data);
        const tickets = await this.expoPush.send(
            devices.map((device) => ({
                to: device.pushToken,
                title: message.title,
                body: message.body,
                sound: 'default',
                data: message.data,
            })),
        );

        for (const [index, ticket] of tickets.entries()) {
            const device = devices[index];

            if (ticket?.status === 'ok') {
                continue;
            }

            if (ticket?.details?.error === 'DeviceNotRegistered') {
                await this.devices.deactivateDevice(
                    job.data.userId,
                    device.pushToken,
                );
                continue;
            }

            throw new Error(
                ticket?.message ?? 'Expo push ticket failed',
            );
        }

        this.logger.log({
            message: 'Notification sent',
            jobId: job.id,
            type: job.data.type,
            devices: devices.length,
        });
    }
}
