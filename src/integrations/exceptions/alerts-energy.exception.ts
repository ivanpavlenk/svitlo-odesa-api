export enum AlertsEnergyErrorCode {
    UNAUTHORIZED = 'UNAUTHORIZED',
    FORBIDDEN = 'FORBIDDEN',
    RATE_LIMIT = 'RATE_LIMIT',
    TIMEOUT = 'TIMEOUT',
    NETWORK_ERROR = 'NETWORK_ERROR',
    INVALID_RESPONSE = 'INVALID_RESPONSE',
    REQUEST_FAILED = 'REQUEST_FAILED',
}

export class AlertsEnergyException extends Error {
    constructor(
        public readonly code: AlertsEnergyErrorCode,
        message: string,
        public readonly status?: number,
    ) {
        super(message);

        this.name = AlertsEnergyException.name;
    }
}
