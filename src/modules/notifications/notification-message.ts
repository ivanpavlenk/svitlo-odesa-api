import type { NotificationJob } from './types/notification-job.type.js';

export interface PushMessage {
    title: string;
    body: string;
    data: Record<string, string | number>;
}

export function buildPushMessage(job: NotificationJob): PushMessage {
    if (job.type === 'schedule-changed') {
        return {
            title: 'Графік змінився',
            body: `Черга ${job.queue} на ${job.date}: графік відключень оновлено`,
            data: {
                type: job.type,
                queue: job.queue,
                date: job.date,
            },
        };
    }

    return {
        title: 'Відключення світла',
        body: `Черга ${job.queue}: світло вимкнуть о ${job.outageStart}`,
        data: {
            type: job.type,
            queue: job.queue,
            date: job.date,
            outageStart: job.outageStart,
            notifyBefore: job.notifyBefore,
        },
    };
}
