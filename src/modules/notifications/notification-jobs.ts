import { parseOutages } from '../schedules/utils/parse-outage.js';
import {
    OUTAGE_REMINDER_JOB,
    SCHEDULE_CHANGED_JOB,
} from './notifications.constants.js';
import type { NotificationJob } from './types/notification-job.type.js';
import { calculateNotificationDelay } from './utils/calculate-notification-delay.js';

export interface ReminderSubscription {
    userId: string;
    queue: string;
    notifyBefore: readonly number[];
}

export interface PlannedNotification {
    jobId: string;
    delay: number;
    data: NotificationJob;
}

export function planReminderUpdate(input: {
    subscription: ReminderSubscription;
    date: string;
    previousHours: readonly number[] | null;
    hours: readonly number[];
    now?: number;
}): { cancelJobIds: string[]; enqueue: PlannedNotification[] } {
    const previous = input.previousHours
        ? planOutageReminders(
              input.subscription,
              input.date,
              input.previousHours,
              input.now,
          )
        : [];
    const next = planOutageReminders(
        input.subscription,
        input.date,
        input.hours,
        input.now,
    );
    const enqueue = next.filter((job) => job.delay > 0);
    const keep = new Set(enqueue.map((job) => job.jobId));
    const cancelJobIds = [...previous, ...next]
        .map((job) => job.jobId)
        .filter((jobId) => !keep.has(jobId));

    return {
        cancelJobIds: [...new Set(cancelJobIds)],
        enqueue,
    };
}

export function scheduleChangedJob(
    userId: string,
    queue: string,
    date: string,
): PlannedNotification {
    return {
        jobId: notificationJobId(
            SCHEDULE_CHANGED_JOB,
            userId,
            queue,
            date,
            Date.now(),
        ),
        delay: 0,
        data: {
            type: SCHEDULE_CHANGED_JOB,
            userId,
            queue,
            date,
        },
    };
}

function notificationJobId(
    ...parts: Array<string | number>
): string {
    return parts.join('|');
}

function planOutageReminders(
    subscription: ReminderSubscription,
    date: string,
    hours: readonly number[],
    now?: number,
): PlannedNotification[] {
    if (subscription.queue.length === 0 || subscription.notifyBefore.length === 0) {
        return [];
    }

    const outages = parseOutages(hours);
    if (!outages?.length) {
        return [];
    }

    const jobs: PlannedNotification[] = [];

    for (const outage of outages) {
        for (const notifyBefore of subscription.notifyBefore) {
            if (
                notifyBefore !== 30 &&
                notifyBefore !== 60 &&
                notifyBefore !== 120
            ) {
                continue;
            }

            jobs.push({
                jobId: notificationJobId(
                    OUTAGE_REMINDER_JOB,
                    subscription.userId,
                    subscription.queue,
                    date,
                    outage.start.replace(':', ''),
                    notifyBefore,
                ),
                delay: calculateNotificationDelay(
                    date,
                    outage.start,
                    notifyBefore,
                    now,
                ),
                data: {
                    type: OUTAGE_REMINDER_JOB,
                    userId: subscription.userId,
                    queue: subscription.queue,
                    date,
                    outageStart: outage.start,
                    notifyBefore,
                },
            });
        }
    }

    return jobs;
}
