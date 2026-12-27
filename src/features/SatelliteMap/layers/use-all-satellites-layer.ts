import type { PickingInfo } from '@deck.gl/core';
import { useMemo } from 'react';
import { DataFilterExtension } from '@deck.gl/extensions';
import { ScatterplotLayer } from '@deck.gl/layers';
import { useSatelliteClientContext } from '@/features/satellites/satellite-context';
import { useSelection } from '@/features/satellites/selection-context';
import { useLatestFrame } from '@/features/satellites/use-latest-frame';

// DataFilterExtension used here because computeFrame leaves a satellite's slots as zeros when
// SGP4 fails to propagate it. Without filtering those satellites would be drawn at [0°, 0°, 0 m].
// The mask plus this extension makes the layer skip them.
// See computeFrame() in core/client/worker/propagation.ts
const filter = new DataFilterExtension({ filterSize: 1 });

const DEFAULT_COLOR: [number, number, number, number] = [255, 255, 255, 220];
const SELECTED_COLOR: [number, number, number, number] = [255, 190, 0, 255];

export function useAllSatellitesLayer() {
    const client = useSatelliteClientContext();
    const frame = useLatestFrame(client);
    const { selection, select } = useSelection();


    return useMemo(() => {
        if (!frame) return undefined;

        const satellites = new ScatterplotLayer({
            id: 'satellites',
            data: {
                length: frame.positions.length / 3,
                attributes: {
                    getPosition: { value: frame.positions, size: 3 },
                    getFilterValue: { value: frame.visibilityMask, size: 1 },
                },
            },
            billboard: true,
            radiusUnits: 'pixels',
            getRadius: 1.25,
            getFillColor: DEFAULT_COLOR,
            extensions: [filter],
            filterRange: [1, 1],
            pickable: true,
            onClick: (info: PickingInfo) => {
                if (info.index >= 0) {
                    select(info.index);
                }
            },
        });

        const highlight =
            selection !== undefined
            && frame.visibilityMask[selection] === 1 &&
            new ScatterplotLayer({
                id: 'selected-satellite',
                data: {
                    length: 1,
                    attributes: {
                        getPosition: { value: frame.positions.slice(selection * 3, selection * 3 + 3), size: 3 },
                    },
                },
                billboard: true,
                radiusUnits: 'pixels',
                getRadius: 3,
                getFillColor: SELECTED_COLOR,
            });

        return [satellites, highlight]

    }, [frame, selection, select]);
}
