import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { AxiosError } from 'axios';
import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi,
} from 'vitest';

import { AlertsEnergyService } from './alerts-energy.service.js';
import alertsEnergyConfig from '../../config/alerts-energy.config.js';
import {AlertsEnergyErrorCode, AlertsEnergyException} from "../exceptions/alerts-energy.exception.js";


describe('AlertsEnergyService', () => {
    let service: AlertsEnergyService;
    let module: TestingModule;

    const mockGet = vi.fn();

    const config = {
        katottg: 'UA51000000000030770',
        maxRetries: 2,
        retryDelay: 1,
    };

    const schedule = {
        initiator: 'odeska_oblast_oblenergo',
        queue: '1.1',
        updated: '2026-11-27T13:22:00.439Z',
        today: Array(24).fill(0),
        tomorrow: [],
        today_date: '2026-11-27',
        tomorrow_date: '2026-11-28',
        today_status: 'ScheduleApplies',
        tomorrow_status: 'WaitingForSchedule',
    };

    const createHttpError = (status: number) => {
        return Object.assign(new AxiosError(), {
            response: { status },
        });
    };

    const createNetworkError = (code: string) => {
        return new AxiosError('Network error', code);
    };

    beforeEach(async () => {
        mockGet.mockReset();

        module = await Test.createTestingModule({
            providers: [
                AlertsEnergyService,
                {
                    provide: HttpService,
                    useValue: {
                        axiosRef: {
                            get: mockGet,
                        },
                    },
                },
                {
                    provide: alertsEnergyConfig.KEY,
                    useValue: { ...config },
                },
            ],
        }).compile();

        service = module.get(AlertsEnergyService);
    });

    afterEach(async () => {
        await module?.close();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // CONNECTION

    describe('checkConnection', () => {
        it('should successfully check connection', async () => {
            mockGet.mockResolvedValueOnce({
                data: { status: 'ok' },
            });

            const result = await service.checkConnection();

            expect(result).toEqual({ status: 'ok' });
            expect(mockGet).toHaveBeenCalledWith('/check');
            expect(mockGet).toHaveBeenCalledTimes(1);
        });

        it('should reject invalid connection response', async () => {
            mockGet.mockResolvedValueOnce({
                data: { status: 123 },
            });

            await expect(
                service.checkConnection(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.INVALID_RESPONSE,
            });

            expect(mockGet).toHaveBeenCalledTimes(1);
        });
    });

    // SCHEDULES

    describe('getSchedules', () => {
        it('should return valid schedules', async () => {
            mockGet.mockResolvedValueOnce({
                data: [schedule],
            });

            const result = await service.getSchedules();

            expect(result).toEqual([schedule]);

            expect(mockGet).toHaveBeenCalledWith(
                `/atu/${config.katottg}/shutdowns`,
            );

            expect(mockGet).toHaveBeenCalledTimes(1);
        });

        it('should accept an empty schedules array', async () => {
            mockGet.mockResolvedValueOnce({
                data: [],
            });

            await expect(
                service.getSchedules(),
            ).resolves.toEqual([]);
        });

        it('should accept all valid shutdown hour values', async () => {
            const validSchedule = {
                ...schedule,
                today: Array.from(
                    { length: 24 },
                    (_, index) => index % 4,
                ),
            };

            mockGet.mockResolvedValueOnce({
                data: [validSchedule],
            });

            await expect(
                service.getSchedules(),
            ).resolves.toEqual([validSchedule]);
        });

        it('should accept nullable updated date', async () => {
            const validSchedule = {
                ...schedule,
                updated: null,
            };

            mockGet.mockResolvedValueOnce({
                data: [validSchedule],
            });

            await expect(
                service.getSchedules(),
            ).resolves.toEqual([validSchedule]);
        });
    });

    // VALIDATION

    describe('response validation', () => {
        it.each([
            ['invalid response object', { invalid: true }],
            ['null response', null],
            ['missing required fields', [{ queue: '1.1' }]],
            [
                'invalid hour value',
                [{ ...schedule, today: Array(24).fill(5) }],
            ],
            [
                'invalid hours length',
                [{ ...schedule, today: Array(23).fill(0) }],
            ],
            [
                'invalid date',
                [{ ...schedule, today_date: 'invalid-date' }],
            ],
            [
                'invalid updated timestamp',
                [{ ...schedule, updated: 'invalid-date' }],
            ],
        ])('should reject %s', async (_, data) => {
            mockGet.mockResolvedValueOnce({ data });

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.INVALID_RESPONSE,
            });

            expect(mockGet).toHaveBeenCalledTimes(1);
        });
    });

    // HTTP ERRORS

    describe('HTTP error handling', () => {
        it.each([
            [401, AlertsEnergyErrorCode.UNAUTHORIZED],
            [403, AlertsEnergyErrorCode.FORBIDDEN],
            [429, AlertsEnergyErrorCode.RATE_LIMIT],
            [400, AlertsEnergyErrorCode.REQUEST_FAILED],
            [404, AlertsEnergyErrorCode.REQUEST_FAILED],
        ])(
            'should handle HTTP %i without retry',
            async (status, code) => {
                mockGet.mockRejectedValueOnce(
                    createHttpError(status),
                );

                await expect(
                    service.getSchedules(),
                ).rejects.toMatchObject({
                    code,
                    status,
                });

                expect(mockGet).toHaveBeenCalledTimes(1);
            },
        );

        it('should throw AlertsEnergyException', async () => {
            mockGet.mockRejectedValueOnce(
                createHttpError(401),
            );

            await expect(
                service.getSchedules(),
            ).rejects.toBeInstanceOf(AlertsEnergyException);
        });

        it('should handle unexpected errors', async () => {
            mockGet.mockRejectedValueOnce(
                new Error('Unexpected error'),
            );

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.REQUEST_FAILED,
            });

            expect(mockGet).toHaveBeenCalledTimes(1);
        });
    });

    // RETRY STRATEGY

    describe('retry strategy', () => {
        it.each([500, 502, 503, 504])(
            'should retry HTTP %i and succeed',
            async (status) => {
                mockGet
                    .mockRejectedValueOnce(
                        createHttpError(status),
                    )
                    .mockResolvedValueOnce({
                        data: [schedule],
                    });

                await expect(
                    service.getSchedules(),
                ).resolves.toEqual([schedule]);

                expect(mockGet).toHaveBeenCalledTimes(2);
            },
        );

        it('should succeed on the last attempt', async () => {
            mockGet
                .mockRejectedValueOnce(createHttpError(503))
                .mockRejectedValueOnce(createHttpError(503))
                .mockResolvedValueOnce({
                    data: [schedule],
                });

            await expect(
                service.getSchedules(),
            ).resolves.toEqual([schedule]);

            expect(mockGet).toHaveBeenCalledTimes(3);
        });

        it('should throw after all attempts are exhausted', async () => {
            mockGet.mockRejectedValue(
                createHttpError(503),
            );

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.REQUEST_FAILED,
                status: 503,
            });

            expect(mockGet).toHaveBeenCalledTimes(3);
        });

        it('should stop retrying on a non-retryable error', async () => {
            mockGet
                .mockRejectedValueOnce(createHttpError(503))
                .mockRejectedValueOnce(createHttpError(401));

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.UNAUTHORIZED,
                status: 401,
            });

            expect(mockGet).toHaveBeenCalledTimes(2);
        });

        it('should stop retrying on invalid response', async () => {
            mockGet
                .mockRejectedValueOnce(createHttpError(503))
                .mockResolvedValueOnce({
                    data: { invalid: true },
                });

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.INVALID_RESPONSE,
            });

            expect(mockGet).toHaveBeenCalledTimes(2);
        });
    });

    // TIMEOUTS

    describe('timeout handling', () => {
        it.each(['ECONNABORTED', 'ETIMEDOUT'])(
            'should retry timeout %s and succeed',
            async (code) => {
                mockGet
                    .mockRejectedValueOnce(
                        createNetworkError(code),
                    )
                    .mockResolvedValueOnce({
                        data: [schedule],
                    });

                await expect(
                    service.getSchedules(),
                ).resolves.toEqual([schedule]);

                expect(mockGet).toHaveBeenCalledTimes(2);
            },
        );

        it.each(['ECONNABORTED', 'ETIMEDOUT'])(
            'should throw TIMEOUT after exhausting retries: %s',
            async (code) => {
                mockGet.mockRejectedValue(
                    createNetworkError(code),
                );

                await expect(
                    service.getSchedules(),
                ).rejects.toMatchObject({
                    code: AlertsEnergyErrorCode.TIMEOUT,
                });

                expect(mockGet).toHaveBeenCalledTimes(3);
            },
        );
    });

    // NETWORK ERRORS

    describe('network error handling', () => {
        it.each([
            'ECONNRESET',
            'EAI_AGAIN',
            'ERR_NETWORK',
        ])(
            'should retry network error %s and succeed',
            async (code) => {
                mockGet
                    .mockRejectedValueOnce(
                        createNetworkError(code),
                    )
                    .mockResolvedValueOnce({
                        data: [schedule],
                    });

                await expect(
                    service.getSchedules(),
                ).resolves.toEqual([schedule]);

                expect(mockGet).toHaveBeenCalledTimes(2);
            },
        );

        it('should throw NETWORK_ERROR after exhausting retries', async () => {
            mockGet.mockRejectedValue(
                createNetworkError('ECONNRESET'),
            );

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.NETWORK_ERROR,
            });

            expect(mockGet).toHaveBeenCalledTimes(3);
        });

        it('should not retry permanent DNS errors', async () => {
            mockGet.mockRejectedValueOnce(
                createNetworkError('ENOTFOUND'),
            );

            await expect(
                service.getSchedules(),
            ).rejects.toMatchObject({
                code: AlertsEnergyErrorCode.NETWORK_ERROR,
            });

            expect(mockGet).toHaveBeenCalledTimes(1);
        });
    });
});