import { subscriptionSettingsSchema } from './subscription-settings.schema.js';

describe('subscriptionSettingsSchema', () => {
    const valid = {
        queue: '1.1',
        notifyBefore: [60, 60, 30],
        notifyOnChange: true,
        isActive: true,
    };

    it('keeps each reminder offset once', () => {
        expect(subscriptionSettingsSchema.parse(valid)).toEqual({
            ...valid,
            notifyBefore: [60, 30],
        });
    });

    it('rejects an unknown queue', () => {
        expect(() =>
            subscriptionSettingsSchema.parse({ ...valid, queue: '9.1' }),
        ).toThrow();
    });
});
