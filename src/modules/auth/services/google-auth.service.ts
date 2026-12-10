import {
    Injectable,
    Inject,
    UnauthorizedException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import googleConfig from '../../../config/google.config.js';

@Injectable()
export class GoogleAuthService {
    private readonly client: OAuth2Client;

    constructor(
        @Inject(googleConfig.KEY)
        private readonly config: ConfigType<typeof googleConfig>,
    ) {
        this.client = new OAuth2Client(config.clientId);
    }

    getClientId(): string {
        return this.config.clientId;
    }

    async verifyToken(idToken: string) {
        const ticket = await this.client.verifyIdToken({
            idToken,
            audience: this.config.clientId,
        }).catch(() => {
            throw new UnauthorizedException('Invalid Google token');
        });

        const payload = ticket.getPayload();

        if (!payload?.email || !payload.email_verified) {
            throw new UnauthorizedException('Google email is not verified');
        }

        return {
            googleId: payload.sub,
            email: payload.email,
            name: payload.name ?? null,
            avatar: payload.picture ?? null,
        };
    }
}