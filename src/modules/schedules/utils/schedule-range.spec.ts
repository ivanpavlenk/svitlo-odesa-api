import { DateTime } from 'luxon';

import { scheduleListQuerySchema } from '../schemas/schedule-query.schema.js';
import {
    DEFAULT_SCHEDULE_SPAN_DAYS,
    resolveScheduleRange,
} from './schedule-range.js';

describe('resolveScheduleRange', () => {
    const now = DateTime.fromISO('2026-12-04T15:00:00', {
        zone: 'Europe/Kyiv',
    });

    it('defaults to seven days starting today in Kyiv', () => {
        expect(resolveScheduleRange({}, now)).toEqual({
            from: '2026-12-04',
            to: '2026-12-10',
        });
        expect(DEFAULT_SCHEDULE_SPAN_DAYS).toBe(7);
    });

    it('extends six days after an explicit start', () => {
        expect(resolveScheduleRange({ from: '2026-12-20' }, now)).toEqual({
            from: '2026-12-20',
            to: '2026-12-26',
        });
    });

    it('starts six days before an explicit end', () => {
        expect(resolveScheduleRange({ to: '2026-12-04' }, now)).toEqual({
            from: '2026-11-28',
            to: '2026-12-04',
        });
    });
});

describe('scheduleListQuerySchema', () => {
    it('accepts a window of 31 days', () => {
        expect(
            scheduleListQuerySchema.safeParse({
                from: '2026-01-01',
                to: '2026-01-31',
            }).success,
        ).toBe(true);
    });

    it('rejects an inverted window', () => {
        expect(
            scheduleListQuerySchema.safeParse({
                from: '2026-12-10',
                to: '2026-12-04',
            }).success,
        ).toBe(false);
    });

    it('rejects a window longer than 31 days', () => {
        expect(
            scheduleListQuerySchema.safeParse({
                from: '2026-01-01',
                to: '2026-02-01',
            }).success,
        ).toBe(false);
    });
});
