import { buildPushMessage } from './notification-message.js';

describe('buildPushMessage', () => {
    it('describes a schedule change', () => {
        expect(
            buildPushMessage({
                type: 'schedule-changed',
                userId: 'user-1',
                queue: '1.1',
                date: '2026-12-03',
            }),
        ).toEqual({
            title: 'Графік змінився',
            body: 'Черга 1.1 на 2026-12-03: графік відключень оновлено',
            data: {
                type: 'schedule-changed',
                queue: '1.1',
                date: '2026-12-03',
            },
        });
    });

    it('describes an upcoming outage', () => {
        expect(
            buildPushMessage({
                type: 'outage-reminder',
                userId: 'user-1',
                queue: '1.1',
                date: '2026-12-03',
                outageStart: '12:00',
                notifyBefore: 60,
            }),
        ).toEqual({
            title: 'Відключення світла',
            body: 'Черга 1.1: світло вимкнуть о 12:00',
            data: {
                type: 'outage-reminder',
                queue: '1.1',
                date: '2026-12-03',
                outageStart: '12:00',
                notifyBefore: 60,
            },
        });
    });
});
