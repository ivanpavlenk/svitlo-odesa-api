import { DateTime } from 'luxon';

export const SCHEDULE_ZONE = 'Europe/Kyiv';

export const DEFAULT_SCHEDULE_SPAN_DAYS = 7;

export const MAX_SCHEDULE_SPAN_DAYS = 31;

export interface ScheduleRange {
    from: string;
    to: string;
}

export function inclusiveScheduleDays(from: string, to: string): number {
    const start = DateTime.fromISO(from, { zone: SCHEDULE_ZONE }).startOf('day');
    const end = DateTime.fromISO(to, { zone: SCHEDULE_ZONE }).startOf('day');

    return end.diff(start, 'days').days + 1;
}

export function resolveScheduleRange(
    query: { from?: string; to?: string },
    now = DateTime.now().setZone(SCHEDULE_ZONE),
): ScheduleRange {
    const today = now.startOf('day');
    const todayIso = today.toISODate();

    if (!todayIso) {
        throw new Error('Schedule clock has no calendar day');
    }

    if (!query.from && !query.to) {
        return {
            from: todayIso,
            to: shift(today, DEFAULT_SCHEDULE_SPAN_DAYS - 1),
        };
    }

    if (query.from && !query.to) {
        const from = DateTime.fromISO(query.from, { zone: SCHEDULE_ZONE });

        return {
            from: query.from,
            to: shift(from, DEFAULT_SCHEDULE_SPAN_DAYS - 1),
        };
    }

    if (!query.from && query.to) {
        const to = DateTime.fromISO(query.to, { zone: SCHEDULE_ZONE });

        return {
            from: shift(to, -(DEFAULT_SCHEDULE_SPAN_DAYS - 1)),
            to: query.to,
        };
    }

    return {
        from: query.from!,
        to: query.to!,
    };
}

function shift(day: DateTime, days: number): string {
    const iso = day.plus({ days }).toISODate();

    if (!iso) {
        throw new Error('Schedule date is invalid');
    }

    return iso;
}
