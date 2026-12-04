import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
    accessSecret: process.env.JWT_ACCESS_SECRET!,
    accessTtl: Number(process.env.JWT_ACCESS_TTL ?? 900),
    refreshTtl: Number(process.env.REFRESH_TOKEN_TTL ?? 2592000),
}));