import { planReminderUpdate } from './notification-jobs.js';

describe('planReminderUpdate', () => {
    const now = new Date('2026-12-03T10:00:00+02:00').getTime();
    const hours = [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];
    const subscription = {
        userId: 'user-1',
        queue: '1.1',
        notifyBefore: [60],
    };

    it('queues a reminder 60 minutes before the outage', () => {
        const plan = planReminderUpdate({
            subscription,
            date: '2026-12-03',
            previousHours: null,
            hours,
            now,
        });

        expect(plan.cancelJobIds).toEqual([]);
        expect(plan.enqueue).toEqual([
            {
                jobId: 'outage-reminder|user-1|1.1|2026-12-03|1200|60',
                delay: 60 * 60 * 1000,
                data: {
                    type: 'outage-reminder',
                    userId: 'user-1',
                    queue: '1.1',
                    date: '2026-12-03',
                    outageStart: '12:00',
                    notifyBefore: 60,
                },
            },
        ]);
    });

    it('cancels the previous reminder when the outage disappears', () => {
        const plan = planReminderUpdate({
            subscription,
            date: '2026-12-03',
            previousHours: hours,
            hours: [],
            now,
        });

        expect(plan.enqueue).toEqual([]);
        expect(plan.cancelJobIds).toEqual([
            'outage-reminder|user-1|1.1|2026-12-03|1200|60',
        ]);
    });

    it('does not queue a reminder that is already due', () => {
        const later = new Date('2026-12-03T11:30:00+02:00').getTime();
        const plan = planReminderUpdate({
            subscription,
            date: '2026-12-03',
            previousHours: null,
            hours,
            now: later,
        });

        expect(plan.enqueue).toEqual([]);
        expect(plan.cancelJobIds).toEqual([
            'outage-reminder|user-1|1.1|2026-12-03|1200|60',
        ]);
    });
});
