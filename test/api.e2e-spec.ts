import type { INestApplication } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getQueueToken } from '@nestjs/bullmq';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { Repository } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { API_VERSION, configureApp } from '../src/app.setup.js';
import alertsEnergyConfig from '../src/config/alerts-energy.config.js';
import { NOTIFICATIONS_QUEUE } from '../src/modules/notifications/notifications.constants.js';
import type { NotificationJob } from '../src/modules/notifications/types/notification-job.type.js';
import { ScheduleEntity } from '../src/modules/schedules/entities/schedule.entity.js';
import { UserEntity } from '../src/modules/users/entities/user.entity.js';

const scheduleDate = '2099-01-15';
const e2eEmail = 'e2e-api@svitlo.test';
const e2eGoogleId = 'e2e-api';

function hoursWithNoonOutage(): number[] {
    const hours = Array.from({ length: 24 }, () => 0);
    hours[12] = 1;
    return hours;
}

describe(`API v${API_VERSION} (e2e)`, () => {
    let app: INestApplication;
    let api: (path: string) => string;
    let accessToken: string;
    let userId: string;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleRef.createNestApplication();
        const config = configureApp(app, { shutdownHooks: false });
        await app.listen(0, '127.0.0.1');

        api = (path) => `/${config.apiPrefix}/v${API_VERSION}${path}`;

        const users = repository(UserEntity);
        const schedules = repository(ScheduleEntity);
        const alerts = app.get<ConfigType<typeof alertsEnergyConfig>>(
            alertsEnergyConfig.KEY,
        );

        await users.delete({ email: e2eEmail });
        await users.delete({ googleId: e2eGoogleId });

        const user = await users.save(
            users.create({
                googleId: e2eGoogleId,
                email: e2eEmail,
                name: 'E2E',
                avatar: null,
            }),
        );
        userId = user.id;
        accessToken = await app.get(JwtService).signAsync({ sub: user.id });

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
                sourceUpdatedAt: new Date('2099-01-14T00:00:00.000Z'),
            }),
        );
    });

    afterAll(async () => {
        if (!app) {
            return;
        }

        const users = repository(UserEntity);
        const schedules = repository(ScheduleEntity);
        const alerts = app.get<ConfigType<typeof alertsEnergyConfig>>(
            alertsEnergyConfig.KEY,
        );

        await removeNotificationJobs(app, userId);
        await schedules.delete({
            initiator: alerts.initiator,
            queue: '1.1',
            date: scheduleDate,
        });
        await users.delete({ email: e2eEmail });

        await Promise.race([
            app.close(),
            new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
    });

    function repository<Entity extends object>(
        entity: new () => Entity,
    ): Repository<Entity> {
        return app.get<Repository<Entity>>(getRepositoryToken(entity));
    }

    it('GET /health/live', async () => {
        await request(app.getHttpServer())
            .get(api('/health/live'))
            .expect(200)
            .expect({ status: 'ok' });
    });

    it('GET /health/ready', async () => {
        const response = await request(app.getHttpServer())
            .get(api('/health/ready'))
            .expect(200);

        expect(response.body.status).toBe('ok');
    });

    it('GET /schedules returns an array', async () => {
        const response = await request(app.getHttpServer())
            .get(api('/schedules'))
            .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
    });

    it('GET /schedules/:queue?date returns outage intervals', async () => {
        const response = await request(app.getHttpServer())
            .get(api(`/schedules/1.1?date=${scheduleDate}`))
            .expect(200);

        expect(response.body).toEqual([
            expect.objectContaining({
                queue: '1.1',
                date: scheduleDate,
                outages: [{ start: '12:00', end: '13:00' }],
            }),
        ]);
        expect(response.body[0]).not.toHaveProperty('hours');
    });

    it('GET /schedules/:queue rejects an unknown queue', async () => {
        await request(app.getHttpServer())
            .get(api('/schedules/9.9'))
            .expect(400);
    });

    it('GET /schedules/:queue rejects a bad date', async () => {
        await request(app.getHttpServer())
            .get(api('/schedules/1.1?date=not-a-date'))
            .expect(400);
    });

    it('GET /notifications/settings requires a token', async () => {
        await request(app.getHttpServer())
            .get(api('/notifications/settings'))
            .expect(401);
    });

    it('POST /devices/register requires a token', async () => {
        await request(app.getHttpServer())
            .post(api('/devices/register'))
            .send({
                pushToken: 'ExponentPushToken[e2e]',
                platform: 'ios',
            })
            .expect(401);
    });

    it('GET /auth/me returns the signed-in user', async () => {
        const response = await request(app.getHttpServer())
            .get(api('/auth/me'))
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(response.body).toEqual(
            expect.objectContaining({
                email: e2eEmail,
                name: 'E2E',
            }),
        );
    });

    it('PUT /notifications/settings saves a subscription', async () => {
        const server = app.getHttpServer();
        const settings = {
            queue: '1.1',
            notifyBefore: [60, 60],
            notifyOnChange: true,
            isActive: true,
        };

        await request(server)
            .put(api('/notifications/settings'))
            .set('Authorization', `Bearer ${accessToken}`)
            .send(settings)
            .expect(204);

        const response = await request(server)
            .get(api('/notifications/settings'))
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(response.body).toEqual({
            queue: '1.1',
            notifyBefore: [60],
            notifyOnChange: true,
            isActive: true,
        });
    });

    it('PUT /notifications/settings rejects an unknown queue', async () => {
        await request(app.getHttpServer())
            .put(api('/notifications/settings'))
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                queue: '9.9',
                notifyBefore: [30],
                notifyOnChange: false,
                isActive: true,
            })
            .expect(400);
    });

    it('POST /devices/register stores an Expo token', async () => {
        await request(app.getHttpServer())
            .post(api('/devices/register'))
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                pushToken: 'ExponentPushToken[e2e]',
                platform: 'ios',
            })
            .expect(204);
    });

    it('POST /devices/register rejects a plain string token', async () => {
        await request(app.getHttpServer())
            .post(api('/devices/register'))
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
                pushToken: 'not-a-token',
                platform: 'ios',
            })
            .expect(400);
    });
});

async function removeNotificationJobs(
    app: INestApplication,
    userId: string,
): Promise<void> {
    const queue = app.get<Queue<NotificationJob>>(
        getQueueToken(NOTIFICATIONS_QUEUE),
    );

    const jobs = await queue.getJobs([
        'delayed',
        'waiting',
        'prioritized',
    ]);

    await Promise.all(
        jobs
            .filter((job) => job.data.userId === userId)
            .map((job) => job.remove()),
    );
}
