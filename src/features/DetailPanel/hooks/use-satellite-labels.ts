import type { OutboundMsgOf } from "@/core/client/worker/protocol";
import { useEffect, useState } from "react";
import { useSatelliteClientContext } from "@/features/satellites/satellite-context";

export function useSatelliteLabels() {
    const client = useSatelliteClientContext();
    const [noradIds, setNoradIds] = useState<Int32Array>();
    const [catalog, setCatalog] = useState<OutboundMsgOf<'catalog'>>();

    useEffect(() => client?.onReady((msg) => setNoradIds(msg.validSatIds)), [client]);
    useEffect(() => client?.onCatalog(setCatalog), [client]);

    return noradIds && catalog
        ? { noradIds, names: catalog.satCommercialNames, cosparIds: catalog.satCosparIds }
        : undefined
}