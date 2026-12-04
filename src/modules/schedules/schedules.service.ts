import {Inject, Injectable} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {AlertsEnergyService} from '../../integrations/alerts-energy/alerts-energy.service.js';
import alertsEnergyConfig from '../../config/alerts-energy.config.js';
import {InjectRepository} from '@nestjs/typeorm';
import {Between, In, Repository} from 'typeorm';
import {ScheduleEntity} from './entities/schedule.entity.js';
import {mapShutdownToSchedules} from "./mappers/schedule.mapper.js";
import {isScheduleChanged} from "./utils/is-schedule-changed.js";
import {
    resolveScheduleRange,
    type ScheduleRange,
} from './utils/schedule-range.js';
import {NotificationsService} from "../notifications/notifications.service.js";

@Injectable()
export class SchedulesService {
    constructor(
        private readonly alertsEnergyService: AlertsEnergyService,
        @Inject(alertsEnergyConfig.KEY)
        private readonly config: ConfigType<typeof alertsEnergyConfig>,
        @InjectRepository(ScheduleEntity)
        private readonly scheduleRepository: Repository<ScheduleEntity>,
        private readonly notificationsService: NotificationsService,
    ) {
    }

    async findAll(range: ScheduleRange) {
        return this.scheduleRepository.find({
            where: {
                initiator: this.config.initiator,
                date: Between(range.from, range.to),
            },
            order: {
                date: 'ASC',
                queue: 'ASC',
            },
        });
    }

    async findByQueue(queue: string, date?: string) {
        const range = resolveScheduleRange({});

        return this.scheduleRepository.find({
            where: {
                initiator: this.config.initiator,
                queue,
                date: date ?? Between(range.from, range.to),
            },
            order: {
                date: 'ASC',
                queue: 'ASC',
            },
        });
    }

    async syncSchedules(): Promise<void> {
        const shutdowns = await this.fetchSchedules();
        const schedules = shutdowns.flatMap(mapShutdownToSchedules);

        if (!schedules.length) return;

        const dates = [...new Set(schedules.map(s => s.date))];

        const existingSchedules = await this.scheduleRepository.find({
            where: {
                initiator: this.config.initiator,
                date: In(dates),
            },
        });

        const existingMap = new Map<string, ScheduleEntity>(
            existingSchedules.map(schedule => [
                schedule.queue + ':' + schedule.date,
                schedule,
            ]),
        );

        const changedSchedules = schedules.filter(schedule => {
            const key = schedule.queue + ':' + schedule.date;

            return isScheduleChanged(existingMap.get(key), schedule);
        });


        await this.scheduleRepository.upsert(schedules, {
            conflictPaths: ['initiator', 'queue', 'date'],
            skipUpdateIfNoValuesChanged: true,
        });

        for (const schedule of changedSchedules) {
            const previous = existingMap.get(
                schedule.queue + ':' + schedule.date,
            );

            await this.notificationsService.handleScheduleChanged({
                queue: schedule.queue,
                date: schedule.date,
                previousHours: previous?.hours ?? null,
                hours: schedule.hours,
            });
        }
    }

    async fetchSchedules() {
        const schedules =
            await this.alertsEnergyService.getSchedules();

        return schedules.filter(
            (schedule) =>
                schedule.initiator === this.config.initiator,
        );
    }
}