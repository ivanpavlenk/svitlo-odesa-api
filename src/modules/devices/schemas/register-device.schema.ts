import { z } from 'zod';

export const registerDeviceSchema = z.object({
    pushToken: z.string().regex(
        /^(ExponentPushToken|ExpoPushToken)\[[^\]\s]+\]$/,
    ),
    platform: z.enum(['ios', 'android']),
});

export type RegisterDeviceDto = z.infer<
    typeof registerDeviceSchema
>;