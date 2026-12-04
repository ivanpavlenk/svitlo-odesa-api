import {
    Injectable,
    Inject,
    UnauthorizedException,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { ConfigType } from '@nestjs/config';

import jwtConfig from '../../../config/jwt.config.js';
import type { JwtPayload } from '../types/jwt-payload.type.js';
import {AuthUser} from "../types/auth-user.type.js";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
    constructor(
        @Inject(jwtConfig.KEY)
        config: ConfigType<typeof jwtConfig>,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: config.accessSecret,
            algorithms: ['HS256'],
        });
    }

    validate(payload: JwtPayload): AuthUser {
        if (!payload.sub) {
            throw new UnauthorizedException();
        }

        return {
            userId: payload.sub,
        };
    }
}