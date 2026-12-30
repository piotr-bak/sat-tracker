'use client';
import { useState, useSyncExternalStore } from 'react';
import { SatelliteClient } from '@/core/client/satellite-client';
import { SNAPSHOT_ENDPOINT } from '@/core/shared/constants';

function createClientStore() {
    let client: SatelliteClient | undefined;

    return {
        subscribe(onChange: () => void) {
            const snapshotUrl = new URL(SNAPSHOT_ENDPOINT, location.origin).href;
            client = new SatelliteClient(snapshotUrl);
            client.start();
            onChange();

            return () => {
                client?.dispose();
                client = undefined;
            };
        },
        getSnapshot: () => client,
        getServerSnapshot: () => undefined,
    };
}

export function useSatelliteClient(): SatelliteClient | undefined {
    const [store] = useState(createClientStore);

    return useSyncExternalStore(
        store.subscribe,
        store.getSnapshot,
        store.getServerSnapshot,
    );
}