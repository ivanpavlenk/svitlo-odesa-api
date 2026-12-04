import {Inject, Injectable, Logger} from '@nestjs/common';
import {HttpService} from '@nestjs/axios';
import type { ConfigType } from '@nestjs/config';
import {isAxiosError} from 'axios';
import alertsEnergyConfig from '../../config/alerts-energy.config.js';
import {Shutdown, shutdownsSchema} from "./schemas/shutdown.schema.js";
import {AlertsEnergyErrorCode, AlertsEnergyException} from "../exceptions/alerts-energy.exception.js";
import {z} from "zod";
import { setTimeout } from 'node:timers/promises';

interface ICheckResponse {
    status: string;
}

@Injectable()
export class AlertsEnergyService {
    private readonly logger = new Logger(AlertsEnergyService.name);

    constructor(
        private readonly httpService: HttpService,
        @Inject(alertsEnergyConfig.KEY)
        private readonly config: ConfigType<typeof alertsEnergyConfig>,
    ) {
    }
    private isRetryable(error: unknown): boolean {
        if (!isAxiosError(error)) {
            return false;
        }

        const status = error.response?.status;

        if (status !== undefined) {
            return [500, 502, 503, 504].includes(status);
        }

        return [
            'ECONNABORTED',
            'ETIMEDOUT',
            'ECONNRESET',
            'EAI_AGAIN',
            'ERR_NETWORK',
        ].includes(error.code ?? '');
    }

    private async request<T>(
        path: string,
        schema: z.ZodType<T>,
    ): Promise<T> {
        for (
            let attempt = 0;
            attempt <= this.config.maxRetries;
            attempt++
        ) {
            try {
                const { data } =
                    await this.httpService.axiosRef.get<unknown>(path);

                const result = schema.safeParse(data);

                if (!result.success) {
                    this.logger.error({
                        message: 'Invalid Alerts Energy response',
                        path,
                        issues: result.error.issues,
                    });

                    throw new AlertsEnergyException(
                        AlertsEnergyErrorCode.INVALID_RESPONSE,
                        'Invalid external API response',
                    );
                }

                return result.data;
            } catch (error: unknown) {
                const canRetry =
                    attempt < this.config.maxRetries &&
                    this.isRetryable(error);

                if (canRetry) {
                    const delay =
                        this.config.retryDelay * 2 ** attempt;

                    this.logger.warn({
                        message: 'Retrying Alerts Energy request',
                        path,
                        attempt: attempt + 1,
                        delay,
                    });

                    await setTimeout(delay);

                    continue;
                }

                const normalized = this.normalizeError(error);

                this.logger.error({
                    message: normalized.message,
                    code: normalized.code,
                    status: normalized.status,
                    path,
                });

                throw normalized;
            }
        }

        throw new AlertsEnergyException(
            AlertsEnergyErrorCode.REQUEST_FAILED,
            'Request attempts exhausted',
        );
    }
    private normalizeError(error: unknown): AlertsEnergyException {
        if (error instanceof AlertsEnergyException) {
            return error;
        }

        if (!isAxiosError(error)) {
            return new AlertsEnergyException(
                AlertsEnergyErrorCode.REQUEST_FAILED,
                'Unexpected integration error',
            );
        }

        const status = error.response?.status;

        switch (status) {
            case 401:
                return new AlertsEnergyException(
                    AlertsEnergyErrorCode.UNAUTHORIZED,
                    'Invalid API key',
                    status,
                );

            case 403:
                return new AlertsEnergyException(
                    AlertsEnergyErrorCode.FORBIDDEN,
                    'Access denied',
                    status,
                );

            case 429:
                return new AlertsEnergyException(
                    AlertsEnergyErrorCode.RATE_LIMIT,
                    'API rate limit exceeded',
                    status,
                );
        }

        if (
            error.code === 'ECONNABORTED' ||
            error.code === 'ETIMEDOUT'
        ) {
            return new AlertsEnergyException(
                AlertsEnergyErrorCode.TIMEOUT,
                'Request timed out',
            );
        }

        if (!error.response) {
            return new AlertsEnergyException(
                AlertsEnergyErrorCode.NETWORK_ERROR,
                'External API is unreachable',
            );
        }

        return new AlertsEnergyException(
            AlertsEnergyErrorCode.REQUEST_FAILED,
            'External API request failed',
            status,
        );
    }
    async getSchedules(): Promise<Shutdown[]> {
        return this.request(
            `/atu/${this.config.katottg}/shutdowns`,
            shutdownsSchema,
        );
    }

    async checkConnection() {
        return this.request(
            '/check',
            z.object({
                status: z.string(),
            }),
        );
    }
}