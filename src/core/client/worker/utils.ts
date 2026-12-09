export function isValidSlot(index: number, count: number): boolean {
    return Number.isInteger(index) && index >= 0 && index < count;
}

// CelesTrak EPOCH has no zone suffix, and without one Date.parse reads it as local time.
export function parseEpochUtc(epoch: string): number {
    const iso = epoch.replace(' ', 'T');
    return Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`);
}
