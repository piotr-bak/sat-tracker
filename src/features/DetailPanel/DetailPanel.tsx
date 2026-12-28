'use client';

import { useSatelliteClientContext } from '../satellites/satellite-context';
import { useSelection } from '../satellites/selection-context';
import { useLatestFrame } from '../satellites/use-latest-frame';
import { DetailPanelView } from './DetailPanelView';
import { useSatelliteLabels } from './hooks/use-satellite-labels';
import { useSelectionDetails } from './hooks/use-selection-details';

export function DetailPanel() {
    const client = useSatelliteClientContext();
    const { selection, select } = useSelection();
    const details = useSelectionDetails();
    const labels = useSatelliteLabels();
    const frame = useLatestFrame(client);

    if (selection === undefined || !labels) return null;

    // mask 0 means SGP4 failed, so the stored zeros are not a real position
    const visible =
        frame && frame.visibilityMask[selection] === 1
            ? frame.positions.subarray(selection * 3, selection * 3 + 3)
            : undefined;
    const [lon, lat, altM] = visible ?? [];

    return (
        <DetailPanelView
            name={labels.names[selection]}
            cospar={labels.cosparIds[selection]}
            norad={labels.noradIds[selection]}
            position={
                lon !== undefined && lat !== undefined && altM !== undefined
                    ? { lat, lon, altM }
                    : undefined
            }
            details={details}
            cursorEpochMs={frame?.epochMs}
            onClose={() => select(undefined)}
        />
    );
}