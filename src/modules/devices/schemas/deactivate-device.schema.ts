import { z } from 'zod';
import { registerDeviceSchema } from './register-device.schema.js';

export const deactivateDeviceSchema = registerDeviceSchema.pick({
    pushToken: true,
});

export type DeactivateDeviceDto = z.infer<
    typeof deactivateDeviceSchema
>;