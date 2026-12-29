import type {
    InboundMessage,
    InboundMsgOf,
    OutboundMessage,
    ProcessedSatRecData,
    WorkerError,
} from './protocol';
import { assert, assertNever } from '@/core/shared/assert';
import { buildSatelliteRecords, computeFrame, selectedOrbit } from './propagation';
import { loadSnapshot } from './snapshot-loader';
import { isValidSlot } from './utils';

type WorkerState =
    | { status: 'idle' }
    | { status: 'loading' }
    | {
        status: 'ready';
        data: ProcessedSatRecData;
        selectedIndex: number | undefined;
    }
    | { status: 'failed'; error: WorkerError };

let state: WorkerState = { status: 'idle' };

function send(message: OutboundMessage, transfer: Transferable[] = []): void {
    self.postMessage(message, { transfer });
}

// Expected failures are values
function fail(error: WorkerError): void {
    state = { status: 'failed', error };
    send({ type: 'error', error });
}

async function handleInit(message: InboundMsgOf<'init'>): Promise<void> {
    if (state.status !== 'idle') return; // a second init is ignored

    state = { status: 'loading' };
    send({ type: 'status', stage: 'loading' });

    const snapshot = await loadSnapshot(message.url);
    if (!snapshot.ok) {
        fail({ kind: 'load_failed', cause: snapshot.error });
        return;
    }

    const built = buildSatelliteRecords(snapshot.value.rows);
    if (!built.ok) {
        fail({ kind: 'build_failed', cause: built.error });
        return;
    }

    const { retained, transient } = built.value;

    state = {
        status: 'ready',
        data: retained,
        selectedIndex: undefined,
    };

    // Transferring detaches the array it sends so the main thread gets a copy and the worker keeps the original
    const idsForMainThread = built.value.retained.validSatIds.slice();

    send(
        {
            type: 'ready',
            count: idsForMainThread.length,
            invalidSatCount: retained.invalidSatCount,
            droppedRowCount: snapshot.value.droppedCount,
            fetchedAtMs: snapshot.value.fetchedAtMs,
            validSatIds: idsForMainThread,
        },
        [idsForMainThread.buffer],
    );

    send({
        type: 'catalog',
        satCommercialNames: transient.satCommercialNames,
        satCosparIds: transient.satCosparIds,
    });
}

function handleTick(message: InboundMsgOf<'tick'>): void {
    if (state.status !== 'ready') {
        send({
            type: 'error',
            error: { kind: 'not_ready' },
            frameId: message.frameId,
        });
        return;
    }

    // An invalid Date would make every satellite fail silently
    assert(
        Number.isFinite(message.epochMs),
        'tick epochMs must be a finite number',
    );

    const startedAtMs = performance.now();
    const epoch = new Date(message.epochMs);
    const frame = computeFrame(
        state.data.satRecData,
        epoch
    );
    const orbit = selectedOrbit(state.data, state.selectedIndex, epoch);

    const computeMs = performance.now() - startedAtMs;

    const transfer: Transferable[] = [
        frame.satPositions.buffer,
        frame.visibilityMask.buffer,
    ];

    if (orbit) {
        transfer.push(orbit.path.buffer);
    }

    send(
        {
            type: 'frame',
            frameId: message.frameId, // Echoed here - so the main thread can match a reply to its request
            epochMs: message.epochMs,
            positions: frame.satPositions,
            visibilityMask: frame.visibilityMask,
            failedPropagationCount: frame.failedPropagationCount,
            orbit,
            computeMs,
        },
        transfer,
    );
}

function handleSelect(message: InboundMsgOf<'select'>): void {
    if (state.status !== 'ready') {
        send({ type: 'error', error: { kind: 'not_ready' } });
        return;
    }

    const { index } = message;

    // deselect
    if (index === undefined) {
        state = { ...state, selectedIndex: index };
        return;
    }

    assert(
        isValidSlot(index, state.data.satRecData.length),
        `[PROCESSOR WORKER] Satellite index ${index} not valid`,
    );

    const details = state.data.satMetadata[index];

    assert(
        details,
        `[PROCESSOR WORKER] No satellite metadata available for satellite at index ${index}`,
    );

    state = { ...state, selectedIndex: index };
    send({
        type: 'selection-details',
        requestId: message.requestId,
        selectedIndex: index,
        satMetadata: details,
    });
}

async function dispatch(message: InboundMessage): Promise<void> {
    switch (message.type) {
        case 'init':
            await handleInit(message);
            return;
        case 'tick':
            handleTick(message);
            return;
        case 'select':
            handleSelect(message);
            return;
        default:
            return assertNever(message);
    }
}

// The try/catch used only here. Reaching it means something went really wrong
// (a bug: an assertion or an unexpected throw) because the expected failures
// are handled as values (see function fail())
async function run(message: InboundMessage): Promise<void> {
    try {
        await dispatch(message);
    } catch (cause) {
        const error: WorkerError = {
            kind: 'internal',
            message:
                cause instanceof Error
                    ? `${cause.name}: ${cause.message}`
                    : 'unknown error',
        };

        if (state.status === 'loading') state = { status: 'failed', error };
        send({
            type: 'error',
            error,
            ...(message.type === 'tick' ? { frameId: message.frameId } : {}),
        });
    }
}

self.onmessage = (event: MessageEvent<InboundMessage>): void => {
    void run(event.data);
};
