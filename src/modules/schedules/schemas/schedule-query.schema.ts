import { z } from 'zod';

import {
    inclusiveScheduleDays,
    MAX_SCHEDULE_SPAN_DAYS,
} from '../utils/schedule-range.js';

export const scheduleQuerySchema = z.object({
    date: z.iso.date().optional(),
});

export type ScheduleQuery = z.infer<typeof scheduleQuerySchema>;

export const scheduleListQuerySchema = z
    .object({
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
    })
    .superRefine((value, ctx) => {
        if (!value.from || !value.to) {
            return;
        }

        if (value.from > value.to) {
            ctx.addIssue({
                code: 'custom',
                message: 'from must be on or before to',
                path: ['from'],
            });
            return;
        }

        if (
            inclusiveScheduleDays(value.from, value.to) >
            MAX_SCHEDULE_SPAN_DAYS
        ) {
            ctx.addIssue({
                code: 'custom',
                message: `date window must be at most ${MAX_SCHEDULE_SPAN_DAYS} days`,
                path: ['to'],
            });
        }
    });

export type ScheduleListQuery = z.infer<typeof scheduleListQuerySchema>;
