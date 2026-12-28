const UNAVAILABLE = 'Unavailable';

export function formatNumber(value: number | undefined, digits: number, unit: string) {
    return value === undefined ? UNAVAILABLE : `${value.toFixed(digits)}${unit}`;
}

export function formatLatLon(lat: number | undefined, lon: number | undefined) {
    if (lat === undefined || lon === undefined) return UNAVAILABLE;
    return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'} ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
}

const epochFormat = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
});

export const formatEpoch = (epochMs: number) => `${epochFormat.format(epochMs)} UTC`;

export function formatAge(ms: number) {
    const minutes = Math.round(Math.abs(ms) / 60_000);
    const text = `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
    return ms < 0 ? `-${text}` : text;
}