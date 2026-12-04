import {
    Injectable,
    PipeTransform,
    BadRequestException,
} from '@nestjs/common';

@Injectable()
export class QueueValidationPipe
    implements PipeTransform<string, string>
{
    transform(value: string): string {
        const isValid = /^[1-6]\.[12]$/.test(value);

        if (!isValid) {
            throw new BadRequestException(
                'Invalid schedule queue',
            );
        }

        return value;
    }
}