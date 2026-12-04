import {Module} from '@nestjs/common';
import {TypeOrmModule} from "@nestjs/typeorm";
import {AuthService} from './auth.service.js';
import {AuthController} from './auth.controller.js';
import {GoogleAuthService} from "./services/google-auth.service.js";
import {SessionEntity} from "./entities/session.entity.js";
import {SessionsService} from "./services/session.service.js";
import {UsersModule} from "../users/users.module.js";
import {PassportModule} from "@nestjs/passport";
import {JwtStrategy} from "./strategies/jwt.strategy.js";
import {JwtAuthGuard} from "./guards/jwt.auth.guard.js";

@Module({
    imports: [
        UsersModule,
        TypeOrmModule.forFeature([SessionEntity]),
        PassportModule.register({
            defaultStrategy: 'jwt',
        }),
    ],
    providers:
        [
            AuthService,
            GoogleAuthService,
            SessionsService,
            JwtStrategy,
            JwtAuthGuard,
        ],
    controllers: [AuthController],
    exports: [JwtAuthGuard],
})
export class AuthModule {
}
