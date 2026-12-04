import { Test } from '@nestjs/testing';
import type { Job } from 'bullmq';

import { DevicesService } from '../devices/devices.service.js';
import { ExpoPushClient } from './expo-push.client.js';
import { NotificationsConsumer } from './notifications.consumer.js';
import type { NotificationJob } from './types/notification-job.type.js';

describe('NotificationsConsumer', () => {
    const devices = {
        findActiveDevices: vi.fn(),
        deactivateDevice: vi.fn(),
    };
    const expoPush = {
        send: vi.fn(),
    };

    const job = {
        id: 'job-1',
        data: {
            type: 'schedule-changed',
            userId: 'user-1',
            queue: '1.1',
            date: '2026-12-03',
        },
    } as Job<NotificationJob>;

    let consumer: NotificationsConsumer;

    beforeEach(async () => {
        vi.clearAllMocks();

        const module = await Test.createTestingModule({
            providers: [
                NotificationsConsumer,
                { provide: DevicesService, useValue: devices },
                { provide: ExpoPushClient, useValue: expoPush },
            ],
        }).compile();

        consumer = module.get(NotificationsConsumer);
    });

    it('does not call Expo when the user has no active devices', async () => {
        devices.findActiveDevices.mockResolvedValue([]);

        await consumer.process(job);

        expect(expoPush.send).not.toHaveBeenCalled();
    });

    it('deactivates a token Expo no longer recognizes', async () => {
        devices.findActiveDevices.mockResolvedValue([
            { pushToken: 'ExponentPushToken[dead]' },
        ]);
        expoPush.send.mockResolvedValue([
            {
                status: 'error',
                message: 'not registered',
                details: { error: 'DeviceNotRegistered' },
            },
        ]);

        await consumer.process(job);

        expect(devices.deactivateDevice).toHaveBeenCalledWith(
            'user-1',
            'ExponentPushToken[dead]',
        );
    });

    it('fails the job when Expo rejects the ticket', async () => {
        devices.findActiveDevices.mockResolvedValue([
            { pushToken: 'ExponentPushToken[ok]' },
        ]);
        expoPush.send.mockResolvedValue([
            { status: 'error', message: 'rate limited' },
        ]);

        await expect(consumer.process(job)).rejects.toThrow('rate limited');
    });
});
