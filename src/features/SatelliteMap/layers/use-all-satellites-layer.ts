import { useSatelliteClientContext } from '@/features/satellites/satellite-context';
import { useLatestFrame } from '@/features/satellites/use-latest-frame';
import { useMemo } from 'react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { DataFilterExtension } from '@deck.gl/extensions';
import { LayerExtension } from '@deck.gl/core';
import type { PickingInfo } from '@deck.gl/core';

// *********************************************
// TEMP FIX FOR THE DECK.GL OCCLUSION BUG.
// Covered here: https://github.com/visgl/deck.gl/pull/10750

const GLOBE_RADIUS = 256; // Radius of the globe in deck.gl's globe common space

export class GlobeOcclusionExtension extends LayerExtension {
    static readonly extensionName = 'GlobeOcclusionExtension';

    getShaders() {
        return {
            inject: {
                'vs:#decl': `
bool isBehindGlobe(vec3 p) {
    vec3 c = project.cameraPosition;
    vec3 d = p - c;
    float a = dot(d, d);
    float b = dot(c, d);
    float k = dot(c, c) - ${GLOBE_RADIUS}.0 * ${GLOBE_RADIUS}.0;
    float disc = b * b - a * k;
    if (disc <= 0.0) return false;
    float t = (-b - sqrt(disc)) / a;   // where the camera->point ray first hits the sphere
    return t > 0.0 && t < 0.999;       // hit comes before reaching the point
}`,
                'vs:DECKGL_FILTER_GL_POSITION': `
    if (isBehindGlobe(geometry.position.xyz)) {
        position = vec4(2.0, 2.0, 2.0, 1.0); // outside the clip volume
    }`,
            },
        };
    }
}
const occlusion = new GlobeOcclusionExtension();

// FIX ENDS
// *********************************************

// DataFilterExtension used here because computeFrame leaves a satellite's slots as zeros when
// SGP4 fails to propagate it. Without filtering those satellites would be drawn at [0°, 0°, 0 m].
// The mask plus this extension makes the layer skip them.
// See computeFrame() in core/client/worker/propagation.ts
const filter = new DataFilterExtension({ filterSize: 1 });

export function useAllSatellitesLayer() {
    const client = useSatelliteClientContext();
    const frame = useLatestFrame(client);

    return useMemo(() => {
        if (!frame) return undefined;
        return new ScatterplotLayer({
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
            getFillColor: [255, 255, 255, 220],
            extensions: [filter, occlusion],
            filterRange: [1, 1],
            pickable: true,
            onClick: (info: PickingInfo) => {
                if (info.index >= 0) {
                    client?.select(info.index);
                    console.log(`${info.index} clicked`);
                }
            },
        });
    }, [frame, client]);
}
