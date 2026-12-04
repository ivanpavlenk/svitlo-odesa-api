import type { ScheduleEntity } from '../entities/schedule.entity.js';
import type { ScheduleInput } from '../mappers/schedule.mapper.js';
import { isScheduleChanged } from './is-schedule-changed.js';

const hours = Array.from({ length: 24 }, () => 0);

function existing(overrides: Partial<ScheduleEntity> = {}): ScheduleEntity {
    return {
        status: 'ScheduleApplies',
        hours,
        ...overrides,
    } as ScheduleEntity;
}

function incoming(overrides: Partial<ScheduleInput> = {}): ScheduleInput {
    return {
        status: 'ScheduleApplies',
        hours,
        queue: '1.1',
        date: '2026-12-03',
        initiator: 'odeska',
        sourceUpdatedAt: null,
        ...overrides,
    };
}

describe('isScheduleChanged', () => {
    it('treats a missing row as a change', () => {
        expect(isScheduleChanged(undefined, incoming())).toBe(true);
    });

    it('ignores a schedule whose status and hours are unchanged', () => {
        expect(isScheduleChanged(existing(), incoming())).toBe(false);
    });

    it('detects a changed hour', () => {
        const nextHours = [...hours];
        nextHours[12] = 1;

        expect(isScheduleChanged(existing(), incoming({ hours: nextHours }))).toBe(
            true,
        );
    });

    it('detects a changed status', () => {
        expect(
            isScheduleChanged(
                existing(),
                incoming({ status: 'WaitingForSchedule' }),
            ),
        ).toBe(true);
    });
});
