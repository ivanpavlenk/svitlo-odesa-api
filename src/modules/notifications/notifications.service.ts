import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DateTime } from 'luxon';
import { MoreThanOrEqual, Repository } from 'typeorm';

import alertsEnergyConfig from '../../config/alerts-energy.config.js';
import { ScheduleEntity } from '../schedules/entities/schedule.entity.js';
import { NotificationSubscriptionEntity } from './entities/notification-subscription.entity.js';
import {
    planReminderUpdate,
    scheduleChangedJob,
    type PlannedNotification,
} from './notification-jobs.js';
import { NotificationsProducer } from './notifications.producer.js';
import type { SubscriptionSettingsDto } from './schemas/subscription-settings.schema.js';

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        @InjectRepository(NotificationSubscriptionEntity)
        private readonly subscriptions: Repository<NotificationSubscriptionEntity>,
        @InjectRepository(ScheduleEntity)
        private readonly schedules: Repository<ScheduleEntity>,
        private readonly producer: NotificationsProducer,
        @Inject(alertsEnergyConfig.KEY)
        private readonly alertsEnergy: ConfigType<typeof alertsEnergyConfig>,
    ) {}

    async getSettings(
        userId: string,
    ): Promise<SubscriptionSettingsDto | null> {
        const subscription = await this.subscriptions.findOneBy({ userId });

        if (!subscription) {
            return null;
        }

        return {
            queue: subscription.queue,
            notifyBefore: subscription.notifyBefore,
            notifyOnChange: subscription.notifyOnChange,
            isActive: subscription.isActive,
        };
    }

    async saveSettings(
        userId: string,
        settings: SubscriptionSettingsDto,
    ): Promise<void> {
        const previous = await this.subscriptions.findOneBy({ userId });

        await this.subscriptions.upsert(
            { userId, ...settings },
            {
                conflictPaths: ['userId'],
                skipUpdateIfNoValuesChanged: true,
            },
        );

        await this.replanUser(userId, previous, settings);

        this.logger.log({
            message: 'Notification settings saved',
            userId,
            queue: settings.queue,
            isActive: settings.isActive,
        });
    }

    async handleScheduleChanged(input: {
        queue: string;
        date: string;
        previousHours: number[] | null;
        hours: number[];
    }): Promise<void> {
        const subscriptions = await this.subscriptions.findBy({
            queue: input.queue,
            isActive: true,
        });

        for (const subscription of subscriptions) {
            await this.applyReminderPlan(
                planReminderUpdate({
                    subscription,
                    date: input.date,
                    previousHours: input.previousHours,
                    hours: input.hours,
                }),
            );

            if (subscription.notifyOnChange) {
                await this.producer.enqueue(
                    scheduleChangedJob(
                        subscription.userId,
                        input.queue,
                        input.date,
                    ),
                );
            }
        }

        this.logger.log({
            message: 'Schedule change queued',
            queue: input.queue,
            date: input.date,
            subscribers: subscriptions.length,
        });
    }

    private async replanUser(
        userId: string,
        previous: NotificationSubscriptionEntity | null,
        settings: SubscriptionSettingsDto,
    ): Promise<void> {
        if (previous?.isActive) {
            const schedules = await this.findUpcoming(previous.queue);

            for (const schedule of schedules) {
                const plan = planReminderUpdate({
                    subscription: previous,
                    date: scheduleDate(schedule.date),
                    previousHours: schedule.hours,
                    hours: [],
                });
                await this.applyReminderPlan(plan);
            }
        }

        if (!settings.isActive) {
            return;
        }

        const schedules = await this.findUpcoming(settings.queue);

        for (const schedule of schedules) {
            await this.applyReminderPlan(
                planReminderUpdate({
                    subscription: {
                        userId,
                        queue: settings.queue,
                        notifyBefore: settings.notifyBefore,
                    },
                    date: scheduleDate(schedule.date),
                    previousHours: null,
                    hours: schedule.hours,
                }),
            );
        }
    }

    private findUpcoming(queue: string): Promise<ScheduleEntity[]> {
        const today = DateTime.now().setZone('Europe/Kyiv').toISODate();

        return this.schedules.find({
            where: {
                initiator: this.alertsEnergy.initiator,
                queue,
                date: MoreThanOrEqual(today ?? ''),
            },
        });
    }

    private async applyReminderPlan(plan: {
        cancelJobIds: string[];
        enqueue: PlannedNotification[];
    }): Promise<void> {
        for (const jobId of plan.cancelJobIds) {
            await this.producer.removePending(jobId);
        }

        for (const job of plan.enqueue) {
            await this.producer.enqueue(job);
        }
    }
}

function scheduleDate(value: string | Date): string {
    if (typeof value === 'string') {
        return value.slice(0, 10);
    }

    return (
        DateTime.fromJSDate(value, { zone: 'utc' }).toISODate() ??
        value.toISOString().slice(0, 10)
    );
}
