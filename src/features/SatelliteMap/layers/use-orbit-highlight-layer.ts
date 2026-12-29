
import { useMemo } from 'react';
import { LayerExtension } from '@deck.gl/core';
import { PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import { useSatelliteClientContext } from '@/features/satellites/satellite-context';
import { useSelection } from '@/features/satellites/selection-context';
import { useLatestFrame } from '@/features/satellites/use-latest-frame';

type Position3 = [longitude: number, latitude: number, altitudeM: number];

export class GlobeOcclusionExtension extends LayerExtension {
    static readonly extensionName = 'GlobeOcclusionExtension';

    getShaders() {
        return {
            inject: {
                'vs:#decl': `
                    out vec3 vGlobePosition;
                    out vec3 vGlobeCamera;
                `,

                'vs:DECKGL_FILTER_GL_POSITION': `
                    vGlobePosition = geometry.position.xyz;
                    vGlobeCamera = project.cameraPosition;
                `,

                'fs:#decl': `
                    in vec3 vGlobePosition;
                    in vec3 vGlobeCamera;

                    bool isBehindGlobe(vec3 p, vec3 c) {
                        vec3 d = p - c;

                        float a = dot(d, d);
                        if (a < 1e-8) return false;

                        float b = dot(c, d);
                        float k = dot(c, c) - 256.0 * 256.0;

                        // Camera should be outside the globe.
                        if (k <= 0.0) return false;

                        float disc = b * b - a * k;
                        if (disc <= 0.0) return false;

                        float t = (-b - sqrt(disc)) / a;

                        // An intersection between camera and fragment means occlusion.
                        return t > 0.0 && t < 0.99999;
                    }
                `,

                'fs:DECKGL_FILTER_COLOR': `
                    if (isBehindGlobe(vGlobePosition, vGlobeCamera)) {
                        discard;
                    }
                `,
            },
        };
    }
}
const occlusion = new GlobeOcclusionExtension();

const SELECTED_COLOR: [number, number, number, number] = [0, 212, 255, 255];

export function useOrbitHighlightLayer() {
    const client = useSatelliteClientContext();
    const frame = useLatestFrame(client);
    const { selection, select } = useSelection();


    return useMemo(() => {
        if (!frame) return undefined;

        const orbit = frame.orbit;
        const path = orbit && orbit.slot === selection ? orbit.path : undefined;

        const selectedPosition: Position3 | undefined = (() => {
            if (
                selection === undefined ||
                frame.visibilityMask[selection] !== 1
            ) {
                return undefined;
            }

            const offset = selection * 3;

            const lon = frame.positions[offset];
            const lat = frame.positions[offset + 1];
            const altM = frame.positions[offset + 2];

            if (lon === undefined || lat === undefined || altM === undefined) {
                return undefined;
            }

            return [lon, lat, altM];
        })();

        const nadirPath: Position3[] | undefined = selectedPosition
            ? [
                selectedPosition,
                [selectedPosition[0], selectedPosition[1], 0],
            ]
            : undefined;

        const groundLink = new PathLayer<Position3[]>({
            id: 'selected-satellite-ground-link',
            data: nadirPath ? [nadirPath] : [],
            getPath: (path) => path,
            getColor: [0, 212, 255, 160],
            getWidth: 2,
            widthUnits: 'pixels',
            billboard: true,
            extensions: [occlusion],
            parameters: { cullMode: 'none' },
            pickable: true,
            onClick: () => select(undefined),
        })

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

        return [groundLink, highlight, satelliteOrbit]

    }, [frame, select, selection]);
}
