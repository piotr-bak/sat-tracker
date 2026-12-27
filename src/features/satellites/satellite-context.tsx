'use client';

import { type ReactNode, createContext, use } from 'react';
import { type SatelliteClient } from '@/core/client/satellite-client';
import { useSatelliteClient } from './use-satellite-client';

const SatelliteClientContext = createContext<SatelliteClient | undefined>(
    undefined,
);

export function SatelliteClientProvider({
    children,
}: {
    readonly children: ReactNode;
}) {
    const client = useSatelliteClient();
    return (
        <SatelliteClientContext value={client}>
            {children}
        </SatelliteClientContext>
    );
}

export function useSatelliteClientContext(): SatelliteClient | undefined {
    return use(SatelliteClientContext);
}
