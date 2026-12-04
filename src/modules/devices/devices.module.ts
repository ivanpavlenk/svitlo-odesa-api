import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DevicesService } from './devices.service.js';
import { UserDeviceEntity } from './entities/user-device.entity.js';
import { DevicesController } from './devices.controller.js';
import {AuthModule} from "../auth/auth.module.js";

@Module({
  imports: [
    TypeOrmModule.forFeature([UserDeviceEntity]),
    AuthModule,
  ],
  providers: [DevicesService],
  exports: [DevicesService],
  controllers: [DevicesController],
})
export class DevicesModule {}