import {Injectable, Inject, Logger, UnauthorizedException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {IsNull, MoreThan, Repository} from 'typeorm';
import type { ConfigType } from '@nestjs/config';
import { randomBytes, createHash } from 'node:crypto';
import { SessionEntity } from '../entities/session.entity.js';
import jwtConfig from '../../../config/jwt.config.js';

@Injectable()
export class SessionsService {
    private readonly logger = new Logger(SessionsService.name);

    constructor(
        @InjectRepository(SessionEntity)
        private readonly sessionRepository: Repository<SessionEntity>,

        @Inject(jwtConfig.KEY)
        private readonly config: ConfigType<typeof jwtConfig>,
    ) {}

    private generateRefreshToken(): string {
        return randomBytes(32).toString('hex');
    }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    async createSession(userId: string) {
        const refreshToken = this.generateRefreshToken();

        const session = this.sessionRepository.create({
            userId,
            refreshTokenHash: this.hashToken(refreshToken),
            expiresAt: new Date(
                Date.now() + this.config.refreshTtl * 1000,
            ),
            revokedAt: null,
        });

        await this.sessionRepository.save(session);

        this.logger.log({
            message: 'Session created',
            sessionId: session.id,
            userId,
        });

        return {
            sessionId: session.id,
            refreshToken,
        };
    }

    async rotateRefreshToken(refreshToken: string) {
        const tokenHash = this.hashToken(refreshToken);

        const session = await this.sessionRepository.findOneBy({
            refreshTokenHash: tokenHash,
            revokedAt: IsNull(),
            expiresAt: MoreThan(new Date()),
        });

        if (!session) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const newRefreshToken = this.generateRefreshToken();

        const result = await this.sessionRepository.update(
            {
                id: session.id,
                refreshTokenHash: tokenHash,
                revokedAt: IsNull(),
                expiresAt: MoreThan(new Date()),
            },
            {
                refreshTokenHash: this.hashToken(newRefreshToken),
                expiresAt: new Date(
                    Date.now() + this.config.refreshTtl * 1000,
                ),
            },
        );

        if (result.affected !== 1) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        this.logger.log({
            message: 'Refresh token rotated',
            sessionId: session.id,
            userId: session.userId,
        });

        return {
            userId: session.userId,
            refreshToken: newRefreshToken,
        };
    }

    async revokeSession(refreshToken: string): Promise<void> {
        const result = await this.sessionRepository.update(
            {
                refreshTokenHash: this.hashToken(refreshToken),
                revokedAt: IsNull(),
            },
            {
                revokedAt: new Date(),
            },
        );

        this.logger.log({
            message: 'Session revoke requested',
            affected: result.affected,
        });
    }
}