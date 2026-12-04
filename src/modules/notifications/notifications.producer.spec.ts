import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';

import { NOTIFICATIONS_QUEUE } from './notifications.constants.js';
import { NotificationsProducer } from './notifications.producer.js';

describe('NotificationsProducer', () => {
    const queue = {
        add: vi.fn(),
        getJob: vi.fn(),
    };

    let producer: NotificationsProducer;

    beforeEach(async () => {
        vi.clearAllMocks();

        const module = await Test.createTestingModule({
            providers: [
                NotificationsProducer,
                {
                    provide: getQueueToken(NOTIFICATIONS_QUEUE),
                    useValue: queue,
                },
            ],
        }).compile();

        producer = module.get(NotificationsProducer);
    });

    it('adds a delayed job when nothing with that id is waiting', async () => {
        queue.getJob.mockResolvedValue(undefined);

        await producer.enqueue({
            jobId: 'outage-reminder|user-1',
            delay: 1000,
            data: {
                type: 'outage-reminder',
                userId: 'user-1',
                queue: '1.1',
                date: '2026-12-03',
                outageStart: '12:00',
                notifyBefore: 60,
            },
        });

        expect(queue.add).toHaveBeenCalledWith(
            'outage-reminder',
            expect.objectContaining({ userId: 'user-1' }),
            {
                jobId: 'outage-reminder|user-1',
                delay: 1000,
            },
        );
    });

    it('replaces a delayed job with the same id', async () => {
        const existing = {
            getState: vi.fn().mockResolvedValue('delayed'),
            remove: vi.fn(),
        };
        queue.getJob.mockResolvedValue(existing);

        await producer.enqueue({
            jobId: 'outage-reminder|user-1',
            delay: 2000,
            data: {
                type: 'outage-reminder',
                userId: 'user-1',
                queue: '1.1',
                date: '2026-12-03',
                outageStart: '12:00',
                notifyBefore: 60,
            },
        });

        expect(existing.remove).toHaveBeenCalledOnce();
        expect(queue.add).toHaveBeenCalledOnce();
    });

    it('leaves an active job in place', async () => {
        const existing = {
            getState: vi.fn().mockResolvedValue('active'),
            remove: vi.fn(),
        };
        queue.getJob.mockResolvedValue(existing);

        await producer.removePending('outage-reminder|user-1');

        expect(existing.remove).not.toHaveBeenCalled();
    });
});
