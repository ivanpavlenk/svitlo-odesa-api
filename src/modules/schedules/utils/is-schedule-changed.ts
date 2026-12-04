import type { ScheduleEntity } from '../entities/schedule.entity.js';
import type { ScheduleInput } from '../mappers/schedule.mapper.js';

export function isScheduleChanged(
    existing: ScheduleEntity | undefined,
    incoming: ScheduleInput,
): boolean {
    if (!existing) {
        return true;
    }

    if (existing.status !== incoming.status) {
        return true;
    }

    if (existing.hours.length !== incoming.hours.length) {
        return true;
    }

    return incoming.hours.some(
        (hour, index) => hour !== existing.hours[index],
    );
}