import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';

import {SchedulesService} from './schedules.service.js';
import {ScheduleEntity} from './entities/schedule.entity.js';
import {AlertsEnergyModule} from '../../integrations/alerts-energy/alerts-energy.module.js';
import {SchedulesScheduler} from "./schedules.scheduler.js";
import { SchedulesController } from './schedules.controller.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([ScheduleEntity]),
        AlertsEnergyModule,
        NotificationsModule,
    ],
    providers: [
        SchedulesService,
        SchedulesScheduler,
    ],
    exports: [SchedulesService],
    controllers: [SchedulesController],
})
export class SchedulesModule {
}