import { calculateNotificationDelay } from './calculate-notification-delay.js';

describe('calculateNotificationDelay', () => {
    it('returns the milliseconds until the reminder in Kyiv time', () => {
        const now = new Date('2026-12-03T08:00:00.000Z').getTime();

        expect(calculateNotificationDelay('2026-12-03', '12:00', 60, now)).toBe(
            60 * 60 * 1000,
        );
    });

    it('returns a negative delay when the reminder is already due', () => {
        const now = new Date('2026-12-03T10:00:00.000Z').getTime();

        expect(calculateNotificationDelay('2026-12-03', '12:00', 60, now)).toBeLessThan(
            0,
        );
    });
});
