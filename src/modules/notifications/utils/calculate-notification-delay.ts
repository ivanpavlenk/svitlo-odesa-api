import { DateTime } from 'luxon';

export function calculateNotificationDelay(
    date: string,
    outageStart: string,
    notifyBefore: number,
    now = Date.now(),
): number {
    const outageTime = DateTime.fromISO(
        `${date}T${outageStart}`,
        { zone: 'Europe/Kyiv' },
    );

    if (!outageTime.isValid) {
        throw new Error('Invalid outage date or time');
    }

    const notificationTime = outageTime.minus({
        minutes: notifyBefore,
    });

    return notificationTime.toMillis() - now;
}