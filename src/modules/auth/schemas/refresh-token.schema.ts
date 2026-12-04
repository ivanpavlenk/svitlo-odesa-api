import { z } from 'zod';

export const refreshTokenSchema = z.object({
    refreshToken: z.string().regex(/^[a-f0-9]{64}$/),
});

export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;