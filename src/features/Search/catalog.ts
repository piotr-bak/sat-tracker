import { assert } from '@/core/shared/assert';

type SatCatalog = {
    count: number;
    noradText: string[];
    noradIds: number[];
    names: string[];
    cosparIds: string[];
    byNorad: Map<number, number>;
    byName: Map<string, number[]>;
    byCospar: Map<string, number>;
};

function normalizeCasing(inputArray: string[]) {
    return inputArray.map((item) => item.toUpperCase());
}

function createIndexMap<T>(inputArray: T[]): Map<T, number> {
    return new Map(inputArray.map((el, index) => [el, index]));
}

function createMultiIndexMap(inputArray: string[]): Map<string, number[]> {
    const result = new Map<string, number[]>();
    for (const [index, name] of inputArray.entries()) {
        const bucket = result.getOrInsert(name, []);
        bucket.push(index);
    }
    return result;
}

export function createCatalog(
    count: number,
    noradIds: number[],
    names: string[],
    cosparIds: string[],
): SatCatalog {
    assert(
        noradIds.length === count &&
            names.length === count &&
            cosparIds.length === count,
        '[VALIDATE SAT CATALOG DATA] Satellite data array length mismatch',
    );

    const namesNormalized = normalizeCasing(names);
    const cosparIdsNormalized = normalizeCasing(cosparIds);

    return {
        count,
        noradText: noradIds.map(String),
        noradIds,
        names: namesNormalized,
        cosparIds: cosparIdsNormalized,
        byNorad: createIndexMap(noradIds),
        byName: createMultiIndexMap(namesNormalized),
        byCospar: createIndexMap(cosparIdsNormalized),
    };
}
