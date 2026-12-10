import {
    Injectable,
    ForbiddenException, UnauthorizedException,
} from '@nestjs/common';
import {UsersService} from '../users/users.service.js';
import {GoogleAuthService} from './services/google-auth.service.js';
import {JwtService} from "@nestjs/jwt";
import {JwtPayload} from "./types/jwt-payload.type.js";
import {SessionsService} from "./services/session.service.js";
import {AuthTokens} from "./types/auth-tokens.type.js";

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly googleAuthService: GoogleAuthService,
        private readonly jwtService: JwtService,
        private readonly sessionsService: SessionsService,
    ) {
    }

    private async generateAccessToken(
        userId: string,
    ): Promise<string> {
        const payload: JwtPayload = {
            sub: userId,
        };

        return this.jwtService.signAsync(payload);
    }

    getGoogleClientId(): string {
        return this.googleAuthService.getClientId();
    }

    async loginWithGoogle(idToken: string): Promise<AuthTokens> {
        const profile = await this.googleAuthService.verifyToken(idToken);

        let user = await this.usersService.findByGoogleId(
            profile.googleId,
        );

        if (!user) {
            user = await this.usersService.create(profile);
        }

        if (!user.isActive) {
            throw new ForbiddenException('Account is disabled');
        }

        const accessToken = await this.generateAccessToken(user.id);

        const {refreshToken} = await this.sessionsService.createSession(user.id);

        return {
            accessToken,
            refreshToken,
        };
    }

    async refresh(refreshToken: string): Promise<AuthTokens> {
        const session =
            await this.sessionsService.rotateRefreshToken(refreshToken);

        const user = await this.usersService.findById(session.userId);

        if (!user || !user.isActive) {
            throw new UnauthorizedException('Account is unavailable');
        }

        const accessToken = await this.generateAccessToken(user.id);

        return {
            accessToken,
            refreshToken: session.refreshToken,
        };
    }

    async logout(refreshToken: string): Promise<void> {
        await this.sessionsService.revokeSession(refreshToken);
    }

    async getMe(userId: string) {
        const user = await this.usersService.findById(userId);

        if (!user || !user.isActive) {
            throw new UnauthorizedException('Account is unavailable');
        }

        return {
            id: user.id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            createdAt: user.createdAt,
        };
    }
}