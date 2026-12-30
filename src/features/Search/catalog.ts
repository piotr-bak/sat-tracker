import { assert } from '@/core/shared/assert';

export type SatCatalog = {
    count: number;
    noradKey: string[]; // normalized search keys. Display text comes from original arrays
    nameKey: string[];
    cosparKey: string[];
};

export type SearchResult = {
    slots: number[];
    truncated: boolean;
};

export function createCatalog(
    count: number,
    norad: ArrayLike<number>,
    names: readonly string[],
    cospar: readonly string[],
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

const MAX_MATCHES = 100;
const MIN_QUERY_LEN = 3;
type Tier = 'EXACT' | 'PREFIX' | 'CONTAINS';

function classify(
    q: string,
    norad: string,
    name: string,
    cospar: string,
): Tier | undefined {
    if (norad === q || name === q || cospar === q) {
        return 'EXACT';
    }
    if (norad.startsWith(q) || name.startsWith(q) || cospar.startsWith(q)) {
        return 'PREFIX';
    }
    if (norad.includes(q) || name.includes(q) || cospar.includes(q)) {
        return 'CONTAINS';
    }
    return undefined;
}

export function searchCatalog(
    catalog: SatCatalog,
    rawQuery: string,
    max = MAX_MATCHES,
): SearchResult {
    const q = rawQuery.trim().toUpperCase();

    if (q.length < MIN_QUERY_LEN) return { slots: [], truncated: false };

    const { noradKey, nameKey, cosparKey } = catalog;
    const exact: number[] = [];
    const prefix: number[] = [];
    const contains: number[] = [];

    for (let i = 0; i < catalog.count; i++) {
        // `noUncheckedIndexedAccess` types indexed lookups as `string | undefined`.
        // `createCatalog` enforces equal array lengths, and `q.length >= MIN_QUERY_LEN` (>= 1)
        // ensures `''` never matches `q` in `classify`.
        const tier = classify(
            q,
            noradKey[i] ?? '',
            nameKey[i] ?? '',
            cosparKey[i] ?? '',
        );

        if (!tier) continue;

        switch (tier) {
            case 'EXACT':
                if (exact.length < max) exact.push(i);
                break;

            case 'PREFIX':
                if (prefix.length < max) prefix.push(i);
                break;

            case 'CONTAINS':
                if (contains.length < max) contains.push(i);
                break;
        }

        // stop scanning once exact matches alone fill the list (e.g., many fragments/debris of the same object)
        if (exact.length >= max) break;
    }
    const merged = [...exact, ...prefix, ...contains];
    return { slots: merged.slice(0, max), truncated: merged.length > max };
}
