import type { OutboundMsgOf } from "@/core/client/worker/protocol";
import { useEffect, useState } from "react";
import { useSatelliteClientContext } from "@/features/satellites/satellite-context";
import { useSelection } from "@/features/satellites/selection-context";

export function useSelectionDetails() {
    const client = useSatelliteClientContext();
    const { selection } = useSelection();
    const [reply, setReply] = useState<OutboundMsgOf<'selection-details'>>();

    useEffect(() => client?.onSelectionDetails(setReply), [client]);

    return selection !== undefined && reply?.selectedIndex === selection ? reply.satMetadata : undefined;
}