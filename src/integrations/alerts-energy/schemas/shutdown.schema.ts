import { z } from 'zod';

export const shutdownHourSchema = z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
]);

export const shutdownHoursSchema = z.union([
    z.array(shutdownHourSchema).length(24),
    z.array(shutdownHourSchema).length(0),
]);

export const shutdownSchema = z.object({
    initiator: z.string(),
    queue: z.string(),
    updated: z.iso.datetime().nullable(),

    today: shutdownHoursSchema,
    tomorrow: shutdownHoursSchema,

    today_date: z.iso.date(),
    tomorrow_date: z.iso.date(),

    today_status: z.string(),
    tomorrow_status: z.string(),
});

export const shutdownsSchema = z.array(shutdownSchema);

export type Shutdown = z.infer<typeof shutdownSchema>;

export type ShutdownHour = z.infer<typeof shutdownHourSchema>;
