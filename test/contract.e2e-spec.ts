import type { INestApplication } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { Repository } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { API_VERSION, configureApp, createOpenApiDocument } from '../src/app.setup.js';
import alertsEnergyConfig from '../src/config/alerts-energy.config.js';
import { ScheduleEntity } from '../src/modules/schedules/entities/schedule.entity.js';
import { assertOpenApiResponse } from './assert-openapi-response.js';

const scheduleDate = '2099-06-01';

function hoursWithNoonOutage(): number[] {
    const hours = Array.from({ length: 24 }, () => 0);
    hours[12] = 1;
    return hours;
}

describe('OpenAPI contract', () => {
    let app: INestApplication;
    let api: (path: string) => string;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleRef.createNestApplication();
        const config = configureApp(app, { shutdownHooks: false });
        await app.init();

        api = (path) => `/${config.apiPrefix}/v${API_VERSION}${path}`;

        const schedules = repository(ScheduleEntity);
        const alerts = app.get<ConfigType<typeof alertsEnergyConfig>>(
            alertsEnergyConfig.KEY,
        );

        await schedules.delete({
            initiator: alerts.initiator,
            queue: '1.1',
            date: scheduleDate,
        });
        await schedules.save(
            schedules.create({
                initiator: alerts.initiator,
                queue: '1.1',
                date: scheduleDate,
                hours: hoursWithNoonOutage(),
                status: 'ScheduleApplies',
                sourceUpdatedAt: new Date('2099-05-31T00:00:00.000Z'),
            }),
        );
    });

    afterAll(async () => {
        if (!app) {
            return;
        }

        const schedules = repository(ScheduleEntity);
        const alerts = app.get<ConfigType<typeof alertsEnergyConfig>>(
            alertsEnergyConfig.KEY,
        );

        await schedules.delete({
            initiator: alerts.initiator,
            queue: '1.1',
            date: scheduleDate,
        });
        await app.close();
    });

    function repository<Entity extends object>(
        entity: new () => Entity,
    ): Repository<Entity> {
        return app.get<Repository<Entity>>(getRepositoryToken(entity));
    }

    it('GET /schedules/{queue}?date matches the spec and the requested day', async () => {
        const response = await request(app.getHttpServer()).get(
            api(`/schedules/1.1?date=${scheduleDate}`),
        );

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/^application\/json\b/);
        assertOpenApiResponse({
            document: createOpenApiDocument(app),
            path: '/api/v1/schedules/{queue}',
            method: 'get',
            status: response.status,
            contentType: 'application/json',
            body: response.body,
        });
        expect(response.body).toEqual([
            expect.objectContaining({
                queue: '1.1',
                date: scheduleDate,
                status: 'ScheduleApplies',
                outages: [{ start: '12:00', end: '13:00' }],
            }),
        ]);
    });

    it('GET /schedules/{queue} without a date matches the spec', async () => {
        const response = await request(app.getHttpServer()).get(
            api('/schedules/1.1'),
        );

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/^application\/json\b/);
        assertOpenApiResponse({
            document: createOpenApiDocument(app),
            path: '/api/v1/schedules/{queue}',
            method: 'get',
            status: response.status,
            contentType: 'application/json',
            body: response.body,
        });
        expect(Array.isArray(response.body)).toBe(true);
    });

    it('GET /schedules/{queue} rejects an unknown queue with the documented error', async () => {
        const response = await request(app.getHttpServer()).get(
            api('/schedules/9.9'),
        );

        expect(response.status).toBe(400);
        expect(response.headers['content-type']).toMatch(/^application\/json\b/);
        assertOpenApiResponse({
            document: createOpenApiDocument(app),
            path: '/api/v1/schedules/{queue}',
            method: 'get',
            status: response.status,
            contentType: 'application/json',
            body: response.body,
        });
        expect(response.body.message).toBe('Invalid schedule queue');
    });

    it('GET /schedules/{queue} rejects a bad date with the documented error', async () => {
        const response = await request(app.getHttpServer()).get(
            api('/schedules/1.1?date=not-a-date'),
        );

        expect(response.status).toBe(400);
        expect(response.headers['content-type']).toMatch(/^application\/json\b/);
        assertOpenApiResponse({
            document: createOpenApiDocument(app),
            path: '/api/v1/schedules/{queue}',
            method: 'get',
            status: response.status,
            contentType: 'application/json',
            body: response.body,
        });
        expect(response.body.message).toBe('Validation failed');
    });
});
