import { assert } from '@/core/shared/assert';

type SatCatalog = {
    count: number;
    noradKey: string[]; // search keys, normalized once. Text to display comes from original arrays
    nameKey: string[];
    cosparKey: string[];
};

export function createCatalog(
    count: number,
    norad: number[],
    names: string[],
    cospar: string[],
): SatCatalog {
    assert(
        norad.length === count &&
            names.length === count &&
            cospar.length === count,
        '[VALIDATE SAT CATALOG DATA] Satellite data array length mismatch',
    );

    const noradKey = Array.from(norad, String);
    const nameKey = names.map((s) => s.toUpperCase());
    const cosparKey = cospar.map((s) => s.toUpperCase());

    return {
        count,
        noradKey,
        nameKey,
        cosparKey,
    };
}
