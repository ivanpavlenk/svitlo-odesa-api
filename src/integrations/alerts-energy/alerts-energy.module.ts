import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigType } from '@nestjs/config';
import { AlertsEnergyService } from './alerts-energy.service.js';

import alertsEnergyConfig from '../../config/alerts-energy.config.js';

@Module({
    imports: [
        HttpModule.registerAsync({
            inject: [alertsEnergyConfig.KEY],

            useFactory: (
                config: ConfigType<typeof alertsEnergyConfig>,
            ) => ({
                baseURL: config.baseUrl,
                timeout: config.timeout,
                maxRedirects: 0,
                headers: {
                    Authorization: `Bearer ${config.apiKey}`,
                    Accept: 'application/json',
                },
            }),
        }),
    ],
    exports: [AlertsEnergyService],
    providers: [AlertsEnergyService],
})
export class AlertsEnergyModule {}