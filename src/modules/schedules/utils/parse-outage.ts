export interface OutageInterval {
    start: string;
    end: string;
}

interface MinuteInterval {
    start: number;
    end: number;
}

function formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function parseOutages(
    hours: readonly number[],
): OutageInterval[] | null {
    if (!hours.length) {
        return null;
    }

    if (
        hours.length !== 24 ||
        hours.some(code => ![0, 1, 2, 3].includes(code))
    ) {
        throw new Error('Invalid schedule hours');
    }

    const intervals: MinuteInterval[] = [];

    hours.forEach((code, hour) => {
        if (code === 0) return;

        const start = hour * 60 + (code === 3 ? 30 : 0);
        const end = hour * 60 + (code === 2 ? 30 : 60);

        const last = intervals.at(-1);

        if (last && last.end === start) {
            last.end = end;
        } else {
            intervals.push({ start, end });
        }
    });

    return intervals.map(({ start, end }) => ({
        start: formatTime(start),
        end: formatTime(end),
    }));
}