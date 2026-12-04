import { Injectable, Logger } from '@nestjs/common';
import { OnOneInstance, WithoutOverlapping } from '@nestjs/locks';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SchedulesService } from './schedules.service.js';

@Injectable()
export class SchedulesScheduler {
    private readonly logger = new Logger(SchedulesScheduler.name);

    constructor(
        private readonly schedulesService: SchedulesService,
    ) {}

    @Cron(CronExpression.EVERY_5_MINUTES, {
        name: 'sync-schedules',
        waitForCompletion: true,
    })
    @OnOneInstance({ key: 'schedules:sync' })
    @WithoutOverlapping()
    async handleSync(): Promise<void> {
        this.logger.log('Starting schedules synchronization');

        try {
            await this.schedulesService.syncSchedules();

            this.logger.log('Schedules synchronized successfully');
        } catch (error) {
            this.logger.error('Schedules synchronization failed', error);
        }
    }
}