import type { ScheduleEntity } from '../entities/schedule.entity.js';
import {Shutdown} from "../../../integrations/alerts-energy/schemas/shutdown.schema.js";
import {ScheduleResponseDto} from "../dto/schedule-response.dto.js";
import {parseOutages} from "../utils/parse-outage.js";

export type ScheduleInput = Pick<
    ScheduleEntity,
    | 'initiator'
    | 'queue'
    | 'date'
    | 'hours'
    | 'status'
    | 'sourceUpdatedAt'
>;

export function mapShutdownToSchedules(
    shutdown: Shutdown,
): ScheduleInput[] {
    const common = {
        initiator: shutdown.initiator,
        queue: shutdown.queue,
        sourceUpdatedAt: shutdown.updated
            ? new Date(shutdown.updated)
            : null,
    };

    return [
        {
            ...common,
            date: shutdown.today_date,
            hours: shutdown.today,
            status: shutdown.today_status,
        },
        {
            ...common,
            date: shutdown.tomorrow_date,
            hours: shutdown.tomorrow,
            status: shutdown.tomorrow_status,
        },
    ];
}

export function mapScheduleToResponse(
    schedule: ScheduleEntity,
): ScheduleResponseDto {
    return {
        queue: schedule.queue,
        date: schedule.date,
        outages: parseOutages(schedule.hours),
        status: schedule.status,
        sourceUpdatedAt: schedule.sourceUpdatedAt,
    };
}