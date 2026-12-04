import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import type { PlannedNotification } from './notification-jobs.js';
import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';

@Injectable()
export class NotificationsProducer {
    private readonly logger = new Logger(NotificationsProducer.name);

    constructor(
        @InjectQueue(NOTIFICATIONS_QUEUE)
        private readonly queue: Queue,
    ) {}

    async enqueue(plan: PlannedNotification): Promise<void> {
        await this.removePending(plan.jobId);

        await this.queue.add(plan.data.type, plan.data, {
            jobId: plan.jobId,
            delay: plan.delay,
        });

        this.logger.log({
            message: 'Notification job queued',
            jobId: plan.jobId,
            type: plan.data.type,
            delay: plan.delay,
        });
    }

    async removePending(jobId: string): Promise<void> {
        const job = await this.queue.getJob(jobId);

        if (!job) {
            return;
        }

        if ((await job.getState()) === 'active') {
            return;
        }

        await job.remove();
    }
}
