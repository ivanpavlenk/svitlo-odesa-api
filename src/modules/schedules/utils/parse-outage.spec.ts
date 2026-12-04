import { parseOutages } from './parse-outage.js';

function hours(codes: Record<number, number> = {}): number[] {
    const values = Array.from({ length: 24 }, () => 0);

    for (const [hour, code] of Object.entries(codes)) {
        values[Number(hour)] = code;
    }

    return values;
}

describe('parseOutages', () => {
    it('returns null when the schedule has not been published', () => {
        expect(parseOutages([])).toBeNull();
    });

    it('returns no intervals when every hour is powered', () => {
        expect(parseOutages(hours())).toEqual([]);
    });

    it('merges a half-hour start and a half-hour end into one interval', () => {
        expect(parseOutages(hours({ 9: 3, 10: 1, 11: 1, 12: 2 }))).toEqual([
            { start: '09:30', end: '12:30' },
        ]);
    });

    it('keeps separate intervals when an hour of power is between them', () => {
        expect(parseOutages(hours({ 9: 1, 11: 1 }))).toEqual([
            { start: '09:00', end: '10:00' },
            { start: '11:00', end: '12:00' },
        ]);
    });

    it('rejects a schedule that is not 24 hourly codes', () => {
        expect(() => parseOutages([1, 0])).toThrow('Invalid schedule hours');
    });
});
