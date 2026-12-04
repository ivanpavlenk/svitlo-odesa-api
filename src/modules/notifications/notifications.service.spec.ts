import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';

import alertsEnergyConfig from '../../config/alerts-energy.config.js';
import { ScheduleEntity } from '../schedules/entities/schedule.entity.js';
import { NotificationSubscriptionEntity } from './entities/notification-subscription.entity.js';
import { NotificationsProducer } from './notifications.producer.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
    const subscriptions = {
        findBy: vi.fn(),
        findOneBy: vi.fn(),
        upsert: vi.fn(),
    };
    const schedules = {
        find: vi.fn(),
    };
    const producer = {
        enqueue: vi.fn(),
        removePending: vi.fn(),
    };

    const hours = [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];

    let service: NotificationsService;

    beforeEach(async () => {
        vi.clearAllMocks();

        const module = await Test.createTestingModule({
            providers: [
                NotificationsService,
                {
                    provide: getRepositoryToken(NotificationSubscriptionEntity),
                    useValue: subscriptions,
                },
                {
                    provide: getRepositoryToken(ScheduleEntity),
                    useValue: schedules,
                },
                { provide: NotificationsProducer, useValue: producer },
                {
                    provide: alertsEnergyConfig.KEY,
                    useValue: { initiator: 'odeska' },
                },
            ],
        }).compile();

        service = module.get(NotificationsService);
    });

    it('queues a reminder and an immediate change notice for an active subscriber', async () => {
        subscriptions.findBy.mockResolvedValue([
            {
                userId: 'user-1',
                queue: '1.1',
                notifyBefore: [60],
                notifyOnChange: true,
                isActive: true,
            },
        ]);

        await service.handleScheduleChanged({
            queue: '1.1',
            date: '2099-06-01',
            previousHours: null,
            hours,
        });

        expect(producer.enqueue).toHaveBeenCalledWith(
            expect.objectContaining({
                jobId: 'outage-reminder|user-1|1.1|2099-06-01|1200|60',
                data: expect.objectContaining({ type: 'outage-reminder' }),
            }),
        );
        expect(producer.enqueue).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    type: 'schedule-changed',
                    userId: 'user-1',
                    date: '2099-06-01',
                }),
            }),
        );
    });

    it('does not queue a change notice when the subscriber turned it off', async () => {
        subscriptions.findBy.mockResolvedValue([
            {
                userId: 'user-1',
                queue: '1.1',
                notifyBefore: [60],
                notifyOnChange: false,
                isActive: true,
            },
        ]);

        await service.handleScheduleChanged({
            queue: '1.1',
            date: '2099-06-01',
            previousHours: null,
            hours,
        });

        const types = producer.enqueue.mock.calls.map(
            (call: [{ data: { type: string } }]) => call[0].data.type,
        );

        expect(types).toEqual(['outage-reminder']);
    });

    it('does not touch the queue when nobody is subscribed', async () => {
        subscriptions.findBy.mockResolvedValue([]);

        await service.handleScheduleChanged({
            queue: '1.1',
            date: '2099-06-01',
            previousHours: null,
            hours,
        });

        expect(producer.enqueue).not.toHaveBeenCalled();
    });
});
