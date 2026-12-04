import { BadRequestException } from '@nestjs/common';

import { QueueValidationPipe } from './queue-validation.pipe.js';

describe('QueueValidationPipe', () => {
    const pipe = new QueueValidationPipe();

    it('accepts a queue from 1.1 through 6.2', () => {
        expect(pipe.transform('6.2')).toBe('6.2');
    });

    it('rejects a queue outside that range', () => {
        expect(() => pipe.transform('7.1')).toThrow(BadRequestException);
    });
});
