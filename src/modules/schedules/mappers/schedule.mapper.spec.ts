import { mapScheduleToResponse } from './schedule.mapper.js';
import type { ScheduleEntity } from '../entities/schedule.entity.js';

function schedule(
    hours: number[],
    status: string,
): ScheduleEntity {
    return {
        queue: '1.1',
        date: '2026-11-30',
        hours,
        status,
        sourceUpdatedAt: new Date('2026-11-30T10:01:25.533Z'),
    } as ScheduleEntity;
}

describe('mapScheduleToResponse', () => {
    it('returns outage intervals instead of hourly codes', () => {
        const response = mapScheduleToResponse(
            schedule(
                [
                    0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 1, 1, 2,
                    0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1,
                ],
                'ScheduleApplies',
            ),
        );

        expect(response.outages).toEqual([
            { start: '09:30', end: '12:30' },
            { start: '20:00', end: '24:00' },
        ]);
        expect(response).not.toHaveProperty('hours');
    });

    it('returns null when the schedule is not published', () => {
        const response = mapScheduleToResponse(
            schedule([], 'WaitingForSchedule'),
        );

        expect(response.outages).toBeNull();
    });
});
