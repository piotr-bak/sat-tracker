import type { IntegrityError } from '@/core/shared/omm/errors';
import type { OmmRecord } from '@/core/shared/omm/schemas';
import type { SatRec } from 'satellite.js';

export type ProcessedSatRecData = {
    satRecData: SatRec[];
    validSatIds: Int32Array;
    invalidSatCount: number;
    satMetadata: SatMetadata[];
};

export type ProcessedState = {
    readonly retained: ProcessedSatRecData;
    readonly transient: SatNamesAndIds;
};

export type SatNamesAndIds = {
    satCommercialNames: string[];
    satCosparIds: string[];
};

//prettier-ignore
export type SatMetadata = {
    epoch: number;         // add epoch and epochMs from 'tick' inbound message to get age at cursor
    inclination: number;   // as-is, in degrees
    meanMotion: number;    // 1440 / MEAN_MOTION gives Mean period
    eccentricity: number;  // combined w/ MEAN_MOTION gives apogee and perigee alt
    revAtEpoch: number;    // "orbits per epoch"
};

export type Frame = {
    satPositions: Float32Array<ArrayBuffer>; // [longitude (deg), latitude (deg), altitude (m)] per satellite
    visibilityMask: Uint8Array<ArrayBuffer>; // 1 = draw, 0 = hide
    failedPropagationCount: number;
};

export type LoadedSnapshot = {
    readonly rows: OmmRecord[];
    readonly droppedCount: number;
    readonly fetchedAtMs: number;
};

export type InboundMessage =
    | { readonly type: 'init'; readonly url: string }
    | {
        readonly type: 'tick';
        readonly frameId: number;
        readonly epochMs: number;
    }
    | {
        readonly type: 'select';
        readonly requestId: number;
        readonly index: number | undefined;
    };

export type InboundMsgOf<K extends InboundMessage['type']> = Extract<
    InboundMessage,
    { type: K }
>;

export type OutboundMessage =
    | { readonly type: 'status'; readonly stage: 'loading' }
    | {
        readonly type: 'ready';
        readonly count: number;
        readonly invalidSatCount: number; // counts satrecs that failed to initialize and rows rejected for bad epoch
        readonly droppedRowCount: number; // rows rejected by client-side validation
        readonly fetchedAtMs: number;
        readonly validSatIds: Int32Array<ArrayBuffer>;
    }
    | {
        readonly type: 'catalog';
        readonly satCommercialNames: string[];
        readonly satCosparIds: string[];
    }
    | {
        readonly type: 'selection-details';
        readonly requestId: number;
        readonly selectedIndex: number;
        readonly satMetadata: SatMetadata;
    }
    | {
        readonly type: 'frame';
        readonly frameId: number;
        readonly epochMs: number;
        readonly positions: Float32Array<ArrayBuffer>;
        readonly visibilityMask: Uint8Array<ArrayBuffer>;
        readonly failedPropagationCount: number;
        readonly orbit: { readonly slot: number; readonly path: Float32Array<ArrayBuffer> } | undefined;
        readonly computeMs: number;
    }
    | {
        readonly type: 'error';
        readonly error: WorkerError;
        readonly frameId?: number;
    };

export type OutboundMsgOf<K extends OutboundMessage['type']> = Extract<
    OutboundMessage,
    { type: K }
>;

export type FetchError = {
    readonly kind: 'fetch_error';
    readonly message: string;
};

export type SnapshotLoadError =
    | FetchError
    | { readonly kind: 'invalid_json' }
    | { readonly kind: 'invalid_envelope'; readonly issues: readonly string[] }
    | IntegrityError;

export type SatRecProcessingError = {
    readonly message: string;
};

export type WorkerError =
    | { readonly kind: 'load_failed'; readonly cause: SnapshotLoadError }
    | { readonly kind: 'build_failed'; readonly cause: SatRecProcessingError }
    | { readonly kind: 'not_ready' }
    | { readonly kind: 'not_implemented'; readonly feature: string }
    | { readonly kind: 'internal'; readonly message: string };
