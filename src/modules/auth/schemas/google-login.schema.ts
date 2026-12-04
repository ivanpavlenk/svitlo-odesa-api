import { z } from 'zod';

export const googleLoginSchema = z.object({
    idToken: z.string().min(1),
});

export type GoogleLoginDto = z.infer<typeof googleLoginSchema>;