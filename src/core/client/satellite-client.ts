import { assertNever } from '../shared/assert';
import { REFRESH_RATE_MS } from '../shared/constants';
import {
    type InboundMessage,
    type OutboundMessage,
    type OutboundMsgOf,
} from './worker/protocol';

type Listener<T> = (value: T) => void;

export class SatelliteClient {
    readonly #worker: Worker;
    readonly #frameListeners = new Set<Listener<OutboundMsgOf<'frame'>>>();
    readonly #readyListeners = new Set<Listener<OutboundMsgOf<'ready'>>>();
    readonly #catalogListeners = new Set<Listener<OutboundMsgOf<'catalog'>>>();
    readonly #selectionDetailsListeners = new Set<
        Listener<OutboundMsgOf<'selection-details'>>
    >();
    readonly #errorListeners = new Set<Listener<OutboundMsgOf<'error'>>>();
    readonly #dataSnapshotUrl: string | undefined = undefined;
    #lastReady: OutboundMsgOf<'ready'> | undefined;
    #frameId = 0;
    #rafId: number | undefined = undefined;
    #lastFrameAtMs = 0;
    #selectRequestId: number = 0;
    #lastSelectRequestId: number | undefined = undefined;
    #lastCatalog: OutboundMsgOf<'catalog'> | undefined;
    #isInitSent = false;
    #isDisposed = false;
    #inFlight = false;

    constructor(snapshotUrl: string) {
        this.#worker = new Worker(
            new URL('./worker/worker.ts', import.meta.url),
            { type: 'module' },
        );
        this.#dataSnapshotUrl = snapshotUrl;
        this.#worker.onmessage = (e: MessageEvent<OutboundMessage>) =>
            this.#handleWorkerMessage(e);
        this.#worker.onerror = (e: ErrorEvent) => this.#handleWorkerError(e);
        this.#worker.onmessageerror = (e: MessageEvent) =>
            this.#handleWorkerMessageError(e);
    }

    #handleWorkerMessage(event: MessageEvent<OutboundMessage>) {
        const msg = event.data;
        switch (msg.type) {
            case 'status':
                return;

            case 'ready':
                this.#lastReady = msg;
                this.#emit(this.#readyListeners, msg);
                if (this.#rafId === undefined) {
                    this.#loop();
                }
                return;

            case 'catalog':
                this.#lastCatalog = msg;
                this.#emit(this.#catalogListeners, msg);
                return;

            case 'selection-details':
                if (msg.requestId !== this.#lastSelectRequestId) return;
                this.#emit(this.#selectionDetailsListeners, msg);
                return;

            case 'frame':
                this.#inFlight = false;
                this.#emit(this.#frameListeners, msg);
                return;

            //prettier-ignore
            case 'error':
                if (msg.frameId === this.#frameId) this.#inFlight = false;
                this.#emit(this.#errorListeners, msg);
                return;

            default:
                assertNever(msg);
        }
    }

    #handleWorkerError(event: ErrorEvent) {
        this.#inFlight = false;
        this.#emit(this.#errorListeners, {
            type: 'error',
            error: {
                kind: 'internal',
                message: event.message || 'worker failed',
            },
        });
    }

    #handleWorkerMessageError(_: MessageEvent) {
        this.#inFlight = false;
        this.#emit(this.#errorListeners, {
            type: 'error',
            error: {
                kind: 'internal',
                message: '[WORKER] Worker message could not be deserialized',
            },
        });
    }

    #post(message: InboundMessage) {
        if (this.#isDisposed) return;
        this.#worker.postMessage(message);
    }

    #subscribe<T>(set: Set<Listener<T>>, cb: Listener<T>): () => void {
        set.add(cb);
        return () => set.delete(cb);
    }

    #callSafely<T>(cb: Listener<T>, value: T) {
        try {
            cb(value);
        } catch (e) {
            console.error('[SatelliteClient] Callback listener threw', e);
        }
    }

    #emit<T>(set: Set<Listener<T>>, value: T) {
        for (const cb of set) this.#callSafely(cb, value);
    }

    readonly #loop = () => {
        if (this.#isDisposed) return;
        this.#rafId = requestAnimationFrame(this.#loop);

        if (this.#inFlight) return;

        const now = Date.now();
        if (now - this.#lastFrameAtMs < REFRESH_RATE_MS) return;

        this.#inFlight = true;
        this.#frameId++;
        this.#lastFrameAtMs = now;
        this.#post({
            type: 'tick',
            frameId: this.#frameId,
            epochMs: now,
        });
    };

    start() {
        if (this.#isDisposed) return;
        if (this.#isInitSent) return;
        if (!this.#dataSnapshotUrl) return;
        this.#post({ type: 'init', url: this.#dataSnapshotUrl });
        this.#isInitSent = true;
    }

    select(index: number | undefined) {
        if (this.#isDisposed) return;
        if (!this.#lastReady) return;
        this.#lastSelectRequestId = ++this.#selectRequestId;
        this.#post({
            type: 'select',
            requestId: this.#lastSelectRequestId,
            index,
        });
    }

    dispose() {
        if (this.#isDisposed) return;
        this.#isDisposed = true;
        if (this.#rafId !== undefined) cancelAnimationFrame(this.#rafId);
        this.#rafId = undefined;
        this.#lastReady = undefined;
        this.#lastCatalog = undefined;
        this.#lastSelectRequestId = undefined;
        this.#worker.terminate();
        this.#frameListeners.clear();
        this.#readyListeners.clear();
        this.#catalogListeners.clear();
        this.#selectionDetailsListeners.clear();
        this.#errorListeners.clear();
    }

    onFrame(cb: Listener<OutboundMsgOf<'frame'>>) {
        if (this.#isDisposed) return () => {};
        return this.#subscribe(this.#frameListeners, cb);
    }

    onReady(cb: Listener<OutboundMsgOf<'ready'>>) {
        if (this.#isDisposed) return () => {};
        if (this.#lastReady) this.#callSafely(cb, this.#lastReady);
        return this.#subscribe(this.#readyListeners, cb);
    }

    onCatalog(cb: Listener<OutboundMsgOf<'catalog'>>) {
        if (this.#isDisposed) return () => {};
        if (this.#lastCatalog) this.#callSafely(cb, this.#lastCatalog);
        return this.#subscribe(this.#catalogListeners, cb);
    }

    onSelectionDetails(cb: Listener<OutboundMsgOf<'selection-details'>>) {
        if (this.#isDisposed) return () => {};
        return this.#subscribe(this.#selectionDetailsListeners, cb);
    }

    onError(cb: Listener<OutboundMsgOf<'error'>>) {
        if (this.#isDisposed) return () => {};
        return this.#subscribe(this.#errorListeners, cb);
    }
}
