import { z } from 'zod';

export const subscriptionSettingsSchema = z.object({
    queue: z.string().regex(/^[1-6]\.[12]$/),

    notifyBefore: z.array(
        z.union([
            z.literal(30),
            z.literal(60),
            z.literal(120),
        ]),
    ).max(3).transform(values => [...new Set(values)]),

    notifyOnChange: z.boolean(),

    isActive: z.boolean(),
});

export type SubscriptionSettingsDto = z.infer<
    typeof subscriptionSettingsSchema
>;