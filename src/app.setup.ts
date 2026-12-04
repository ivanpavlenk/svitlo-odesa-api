import {
    ValidationPipe,
    VersioningType,
    type INestApplication,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { OpenAPIObject } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module.js';
import appConfig from './config/api.config.js';

export const API_VERSION = '1';

export async function createApplication(options?: {
    shutdownHooks?: boolean;
}): Promise<{
    app: INestApplication;
    config: ConfigType<typeof appConfig>;
}> {
    const app = await NestFactory.create(AppModule, {
        bufferLogs: true,
    });

    app.useLogger(app.get(Logger));

    return {
        app,
        config: configureApp(app, options),
    };
}

export function configureApp(
    app: INestApplication,
    options?: { shutdownHooks?: boolean },
): ConfigType<typeof appConfig> {
    const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

    (app as NestExpressApplication).set('trust proxy', 'loopback');

    app.use(helmet());

    app.enableCors({
        origin: config.corsOrigins,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        credentials: false,
    });

    app.setGlobalPrefix(config.apiPrefix);

    app.enableVersioning({
        type: VersioningType.URI,
        defaultVersion: API_VERSION,
    });

    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
        }),
    );

    if (options?.shutdownHooks !== false) {
        app.enableShutdownHooks();
    }

    return config;
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
    const swaggerConfig = new DocumentBuilder()
        .setTitle('Svitlo Odesa API')
        .setDescription('API for electricity outage schedules')
        .setVersion('1.0')
        .addBearerAuth()
        .build();

    return SwaggerModule.createDocument(app, swaggerConfig);
}
