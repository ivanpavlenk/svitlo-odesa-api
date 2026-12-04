import { ApiProperty } from '@nestjs/swagger';

export class OutageIntervalDto {
    @ApiProperty({
        example: '09:30',
        description: 'Interval start, HH:MM',
    })
    start: string;

    @ApiProperty({
        example: '12:30',
        description: 'Interval end, HH:MM. The end of the day is 24:00.',
    })
    end: string;
}

export class ScheduleResponseDto {
    @ApiProperty({ example: '1.1' })
    queue: string;

    @ApiProperty({ example: '2026-11-30' })
    date: string;

    @ApiProperty({
        type: [OutageIntervalDto],
        nullable: true,
        description:
            'Outage intervals for the day. Null when the schedule is not published yet. An empty array means the day has no outages.',
        example: [
            { start: '09:30', end: '12:30' },
            { start: '20:00', end: '24:00' },
        ],
    })
    outages: OutageIntervalDto[] | null;

    @ApiProperty({
        example: 'ScheduleApplies',
        description:
            'Publication state from the source, for example ScheduleApplies or WaitingForSchedule.',
    })
    status: string;

    @ApiProperty({
        type: String,
        format: 'date-time',
        nullable: true,
    })
    sourceUpdatedAt: Date | null;
}