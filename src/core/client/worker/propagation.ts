import type {
    Frame,
    ProcessedSatRecData,
    ProcessedState,
    SatMetadata,
    SatRecProcessingError,
} from './protocol';
import type { OmmRecord } from '@/core/shared/omm/schemas';
import {
    type SatRec,
    degreesLat,
    degreesLong,
    eciToGeodetic,
    gstime,
    json2satrec,
    propagate,
    SatRecError,
} from 'satellite.js';
import { assert } from '@/core/shared/assert';
import { type Result, err, ok } from '@/core/shared/result';
import { parseEpochUtc } from './utils';

export function buildSatelliteRecords(
    data: readonly OmmRecord[],
): Result<ProcessedState, SatRecProcessingError> {
    if (data.length === 0) {
        return err({
            message: '[PROCESSOR WORKER] No OMM satellite data provided.',
        });
    }

    const satRecData: SatRec[] = [];

    const satIds: Int32Array = new Int32Array(data.length);
    const satCommercialNames: string[] = [];
    const satCosparIds: string[] = [];

    const satMetadata: SatMetadata[] = [];

    for (const item of data) {
        const processed = json2satrec(item);
        if (processed.error !== SatRecError.None) continue;

        const epoch = parseEpochUtc(item.EPOCH);
        if (!Number.isFinite(epoch)) continue; // data problem, not a bug. Skips the corrupted

        satIds[satRecData.length] = item.NORAD_CAT_ID;
        satRecData.push(processed);
        satCommercialNames.push(item.OBJECT_NAME);
        satCosparIds.push(item.OBJECT_ID);
        satMetadata.push({
            epoch: epoch,
            inclination: item.INCLINATION,
            meanMotion: item.MEAN_MOTION,
            eccentricity: item.ECCENTRICITY,
            revAtEpoch: item.REV_AT_EPOCH,
        });
    }

    if (satRecData.length === 0) {
        return err({ message: '[PROCESSOR WORKER] Zero valid satellites.' });
    }

    const invalidSatCount = data.length - satRecData.length;
    const validSatIds: Int32Array = satIds.slice(0, satRecData.length);

    assert(
        validSatIds.length === satRecData.length,
        '[PROCESSOR WORKER] Satellite ID array invalid.',
    );

    assert(
        satCommercialNames.length === satRecData.length,
        '[PROCESSOR WORKER] Satellite commercial names array invalid.',
    );

    assert(
        satCosparIds.length === satRecData.length,
        '[PROCESSOR WORKER] Satellite COSPAR IDs array invalid',
    );

    assert(
        satMetadata.length === satRecData.length,
        '[PROCESSOR WORKER] Satellite metadata array invalid',
    );

    return ok({
        retained: {
            satRecData,
            validSatIds,
            invalidSatCount,
            satMetadata,
        },
        transient: {
            satCommercialNames,
            satCosparIds,
        },
    });
}

// Computes one frame: the longitude, latitude and altitude of every satellite at `epoch`.
// Slot `i` of both arrays belongs to satRecData[i] and the main thread maps picks back
// to a NORAD id through validSatIds[i]. Nothing here may reorder or skip slots.
// Both arrays are allocated on every call: they are transferred to the main thread (which detaches them
// here) and a new typed array starts zeroed, so every satellite is hidden until it propagates successfully.
export function computeFrame(
    satRecData: readonly SatRec[],
    epoch: Date,
): Frame {
    const satPositions = new Float32Array(satRecData.length * 3);
    const visibilityMask = new Uint8Array(satRecData.length);

    const gmst = gstime(epoch);
    let failedPropagationCount = 0;

    for (const [i, satRec] of satRecData.entries()) {
        const positionAndVelocity = propagate(satRec, epoch);

        if (!positionAndVelocity) {
            // SGP4 failed for this satellite at this epoch (satRec.error has the reason) and it may
            // succeed at another epoch. Its slots stay zero and its mask stays 0, so the layer does not
            // draw it at [0, 0, 0]. It is only counted - for diagnostics.
            failedPropagationCount++;
            continue;
        }

        const positionGd = eciToGeodetic(positionAndVelocity.position, gmst);

        // eciToGeodetic returns radians and kilometres; deck.gl wants degrees and metres
        const offset = i * 3;
        satPositions[offset] = degreesLong(positionGd.longitude);
        satPositions[offset + 1] = degreesLat(positionGd.latitude);
        satPositions[offset + 2] = positionGd.height * 1000;

        visibilityMask[i] = 1;
    }

    return { satPositions, visibilityMask, failedPropagationCount };
}

const ORBIT_SAMPLES = 180;

export function computeOrbitPath(satRec: SatRec, meanMotion: number, epoch: Date): Float32Array<ArrayBuffer> | undefined {
    const periodMs = (1440 / meanMotion) * 60_000;
    const gmst = gstime(epoch);
    const path = new Float32Array((ORBIT_SAMPLES + 1) * 3);

    for (let i = 0; i < ORBIT_SAMPLES; i++) {
        const time = new Date(epoch.getTime() + (i / ORBIT_SAMPLES) * periodMs);
        const result = propagate(satRec, time);
        if (!result) return undefined;
        const gd = eciToGeodetic(result.position, gmst);
        path.set([degreesLong(gd.longitude), degreesLat(gd.latitude), gd.height * 1000], i * 3);
    }
    path.copyWithin(ORBIT_SAMPLES * 3, 0, 3); // repeats the first point to close the path

    // Keep neighbouring longitudes within 180° of each other (values may leave [-180, 180])
    for (let i = 3; i < path.length; i += 3) {
        const previous = path[i - 3];
        const current = path[i];
        if (current === undefined || previous === undefined) return;
        path[i] = current - 360 * Math.round((current - previous) / 360);
    }
    return path;
}

export function selectedOrbit(data: ProcessedSatRecData, slot: number | undefined, epoch: Date) {
    if (slot === undefined) return undefined;
    const satRec = data.satRecData[slot];
    const details = data.satMetadata[slot];
    if (!satRec || !details) return undefined;
    const path = computeOrbitPath(satRec, details.meanMotion, epoch);
    return path && { slot, path };
}