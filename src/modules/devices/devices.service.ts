import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDeviceEntity } from './entities/user-device.entity.js';
import type { DevicePlatform } from './types/device-platform.type.js';

@Injectable()
export class DevicesService {
    private readonly logger = new Logger(DevicesService.name);

    constructor(
        @InjectRepository(UserDeviceEntity)
        private readonly deviceRepository: Repository<UserDeviceEntity>,
    ) {}

    async registerDevice(
        userId: string,
        pushToken: string,
        platform: DevicePlatform,
    ): Promise<void> {
        await this.deviceRepository.upsert(
            {
                userId,
                pushToken,
                platform,
                isActive: true,
            },
            {
                conflictPaths: ['pushToken'],
                skipUpdateIfNoValuesChanged: true,
            },
        );

        this.logger.log({
            message: 'Device registered',
            userId,
            platform,
        });
    }

    async findActiveDevices(
        userId: string,
    ): Promise<UserDeviceEntity[]> {
        return this.deviceRepository.findBy({
            userId,
            isActive: true,
        });
    }

    async deactivateDevice(
        userId: string,
        pushToken: string,
    ): Promise<void> {
        const result = await this.deviceRepository.update(
            {
                userId,
                pushToken,
                isActive: true,
            },
            {
                isActive: false,
            },
        );

        this.logger.log({
            message: 'Device deactivation requested',
            userId,
            affected: result.affected,
        });
    }
}