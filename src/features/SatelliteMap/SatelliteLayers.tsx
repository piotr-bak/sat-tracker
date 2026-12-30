'use client';

import { type DeckProps, type GlobeViewState, type Viewport, _GlobeView as GlobeView } from '@deck.gl/core';
import { DeckOverlay } from './DeckOverlay';
import { useAllSatellitesLayer } from './layers/use-all-satellites-layer';
import { useOrbitHighlightLayer } from './layers/use-orbit-highlight-layer';

class FarGlobeView extends GlobeView {
    override makeViewport({ width, height, viewState }: { width: number; height: number; viewState: GlobeViewState; }): Viewport | null {
        return super.makeViewport({
            width, height, viewState: {
                ...viewState, farZ: undefined
            }
        });
    }
}

const globeView = new FarGlobeView({ id: 'maplibre', farZMultiplier: 5 });

// MapLibreOverlayProps types `views` as null; the overlay accepts a view at runtime.
const views = globeView as unknown as null;

const getCursor: DeckProps['getCursor'] = ({ isDragging, isHovering }) => {
    if (isDragging) return 'grabbing';
    return isHovering ? 'pointer' : 'grab';
}

export function SatelliteLayers() {
    const allSatellites = useAllSatellitesLayer();
    const orbitHighlight = useOrbitHighlightLayer();

    const layers = [allSatellites, orbitHighlight].filter((layer) => layer !== undefined);

    return <DeckOverlay
        interleaved={false}
        views={views}
        layers={layers}
        pickingRadius={5}
        getCursor={getCursor}
    />;
}
