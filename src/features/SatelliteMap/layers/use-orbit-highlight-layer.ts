
import { useMemo } from 'react';
import { LayerExtension } from '@deck.gl/core';
import { PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import { useSatelliteClientContext } from '@/features/satellites/satellite-context';
import { useSelection } from '@/features/satellites/selection-context';
import { useLatestFrame } from '@/features/satellites/use-latest-frame';

// DataFilterExtension used here because computeFrame leaves a satellite's slots as zeros when
// SGP4 fails to propagate it. Without filtering those satellites would be drawn at [0°, 0°, 0 m].
// The mask plus this extension makes the layer skip them.
// See computeFrame() in core/client/worker/propagation.ts

const SELECTED_COLOR: [number, number, number, number] = [0, 212, 255, 255];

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

export function useOrbitHighlightLayer() {
    const client = useSatelliteClientContext();
    const frame = useLatestFrame(client);
    const { selection, select } = useSelection();


    return useMemo(() => {
        if (!frame) return undefined;

        const orbit = frame.orbit;
        const path = orbit && orbit.slot === selection ? orbit.path : undefined;

        const satelliteOrbit = new PathLayer<NonNullable<typeof path>>({
            id: 'orbit',
            data: path ? [path] : [],
            getPath: (d) => d,
            getColor: SELECTED_COLOR,
            getWidth: 1,
            widthUnits: 'pixels',
            billboard: true,
            wrapLongitude: true,
            pickable: true,
            onClick: () => select(undefined),
            extensions: [occlusion]
        })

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
                pickable: true,
                onClick: () => select(undefined),
            });

        return [satelliteOrbit, highlight]

    }, [frame, select, selection]);
}
