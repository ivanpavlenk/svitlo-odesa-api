import { Injectable } from '@nestjs/common';

export interface ExpoPushMessage {
    to: string;
    title: string;
    body: string;
    sound: 'default';
    data: Record<string, string | number>;
}

export interface ExpoPushTicket {
    status: 'ok' | 'error';
    id?: string;
    message?: string;
    details?: {
        error?: string;
    };
}

@Injectable()
export class ExpoPushClient {
    async send(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
        if (messages.length === 0) {
            return [];
        }

        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(messages),
            signal: AbortSignal.timeout(15_000),
        });

        const body = (await response.json()) as {
            data?: ExpoPushTicket[];
            errors?: { message?: string }[];
        };

        if (!response.ok || body.errors?.length) {
            const reason =
                body.errors?.map((error) => error.message).join('; ') ||
                `HTTP ${response.status}`;
            throw new Error(`Expo push failed: ${reason}`);
        }

        if (!body.data || body.data.length !== messages.length) {
            throw new Error('Expo push returned an unexpected response');
        }

        return body.data;
    }
}
