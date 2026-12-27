'use client';

import { useEffect, useState } from 'react';
import { type SatelliteClient } from '@/core/client/satellite-client';
import { type OutboundMsgOf } from '@/core/client/worker/protocol';

export function useLatestFrame(client: SatelliteClient | undefined) {
    const [frame, setFrame] = useState<OutboundMsgOf<'frame'>>();
    useEffect(() => {
        if (!client) return;
        return client.onFrame(setFrame);
    }, [client]);
    return frame;
}
