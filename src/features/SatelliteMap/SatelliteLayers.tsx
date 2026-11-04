'use client';

import { _GlobeView as GlobeView } from '@deck.gl/core';
import { DeckOverlay } from './DeckOverlay';
import { useAllSatellitesLayer } from './layers/use-all-satellites-layer';

const globeView = new GlobeView({ id: 'mapbox', farZMultiplier: 5 });

// MapLibreOverlayProps types `views` as null; the overlay accepts a view at runtime.
const views = globeView as unknown as null;

export function SatelliteLayers() {
    const allSatellites = useAllSatellitesLayer();

    const layers = [allSatellites].filter((layer) => layer !== undefined);

    return <DeckOverlay interleaved={true} views={views} layers={layers} />;
}
