import {Controller, Get, Param, Query} from '@nestjs/common';
import {
    ApiBadRequestResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiQuery,
    ApiTags,
} from '@nestjs/swagger';
import {SchedulesService} from "./schedules.service.js";
import {QueueValidationPipe} from "./pipes/queue-validation.pipe.js";
import {ZodValidationPipe} from "../../common/pipes/ZodValidationPipe.js";
import {
    scheduleListQuerySchema,
    scheduleQuerySchema,
} from "./schemas/schedule-query.schema.js";
import type { ScheduleListQuery, ScheduleQuery } from "./schemas/schedule-query.schema.js";
import {mapScheduleToResponse} from "./mappers/schedule.mapper.js";
import {ScheduleResponseDto} from "./dto/schedule-response.dto.js";
import { resolveScheduleRange } from './utils/schedule-range.js';

const scheduleErrorSchema = {
    type: 'object',
    required: ['message'],
    properties: {
        statusCode: { type: 'number', example: 400 },
        message: { type: 'string' },
        error: { type: 'string', example: 'Bad Request' },
        errors: { type: 'array', items: { type: 'object' } },
    },
};

@ApiTags('Schedules')
@Controller('schedules')
export class SchedulesController {
    constructor(
        private readonly schedulesService: SchedulesService,
    ) {}

    @Get()
    @ApiOperation({
        operationId: 'getSchedules',
        summary: 'List stored outage schedules',
        description:
            'Returns schedules inside a date window. The default window is today through the next six days in Europe/Kyiv. from and to can move that window, up to 31 days.',
    })
    @ApiQuery({
        name: 'from',
        required: false,
        description: 'First day of the window, YYYY-MM-DD. Defaults to today in Europe/Kyiv.',
        example: '2026-12-04',
        schema: { type: 'string', format: 'date' },
    })
    @ApiQuery({
        name: 'to',
        required: false,
        description: 'Last day of the window, YYYY-MM-DD. Defaults to six days after from.',
        example: '2026-12-10',
        schema: { type: 'string', format: 'date' },
    })
    @ApiOkResponse({
        description: 'Stored schedules for every queue in the date window',
        type: ScheduleResponseDto,
        isArray: true,
    })
    @ApiBadRequestResponse({
        description:
            'from or to is not an ISO calendar date, from is after to, or the window is longer than 31 days.',
        schema: scheduleErrorSchema,
    })
    async findAll(
        @Query(new ZodValidationPipe(scheduleListQuerySchema))
        query: ScheduleListQuery,
    ) {
        const schedules = await this.schedulesService.findAll(
            resolveScheduleRange(query),
        );

        return schedules.map(mapScheduleToResponse);
    }

    @Get(':queue')
    @ApiOperation({
        operationId: 'getSchedule',
        summary: 'List stored schedules for one queue',
        description:
            'Pass date to read one day, including days outside the default window. Without date, the response is today through the next six days in Europe/Kyiv.',
    })
    @ApiParam({
        name: 'queue',
        description: 'Queue identifier from 1.1 through 6.2',
        example: '1.1',
        schema: {
            type: 'string',
            pattern: '^[1-6]\\.[12]$',
        },
    })
    @ApiQuery({
        name: 'date',
        required: false,
        description:
            'Limit the result to one calendar day. Omit it to return today through the next six days in Europe/Kyiv.',
        example: '2026-11-30',
        schema: {
            type: 'string',
            format: 'date',
        },
    })
    @ApiOkResponse({
        description: 'Stored schedules for the requested queue',
        type: ScheduleResponseDto,
        isArray: true,
    })
    @ApiBadRequestResponse({
        description:
            'The queue is not 1.1–6.2, or date is not an ISO calendar date (YYYY-MM-DD).',
        schema: scheduleErrorSchema,
    })
    async findByQueue(
        @Param('queue', QueueValidationPipe) queue: string,
        @Query(new ZodValidationPipe(scheduleQuerySchema))
        query: ScheduleQuery,
    ) {
        const schedules =  await this.schedulesService.findByQueue(queue,query.date);
        return schedules.map(mapScheduleToResponse)
    }
}
