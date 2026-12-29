'use client';

import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-maplibre';

const SMOOTHING_MS = 120; // higher = heavier

export function attachDampedDrag(map: MapLibreMap): () => void {
    let pointer: { x: number; y: number } | undefined; // set while the button is held
    let remainingX = 0; // pixels the mouse has moved that the map has not yet
    let remainingY = 0;

    const onDown = (event: MapMouseEvent) => {
        const { button, ctrlKey, shiftKey, clientX, clientY } = event.originalEvent;
        if (button !== 0 || ctrlKey || shiftKey) return; // leave rotate and box zoom alone

        event.preventDefault(); // replaces MapLibre's own drag-pan for this gesture
        remainingX = remainingY = 0; // grabbing the globe stops the glide
        pointer = { x: clientX, y: clientY };
    };

    const onMove = (event: MouseEvent) => {
        if (!pointer) return;
        remainingX += event.clientX - pointer.x;
        remainingY += event.clientY - pointer.y;
        pointer = { x: event.clientX, y: event.clientY };
    };

    const onUp = () => {
        pointer = undefined;
    };

    let previous = performance.now();
    let frameId = requestAnimationFrame(function step(now) {
        const t = 1 - Math.exp(-Math.max(now - previous, 0) / SMOOTHING_MS);
        previous = now;

        if (Math.hypot(remainingX, remainingY) > 0.1) {
            const dx = remainingX * t;
            const dy = remainingY * t;
            remainingX -= dx;
            remainingY -= dy;
            map.panBy([-dx, -dy], { duration: 0 });
        }
        frameId = requestAnimationFrame(step);
    });

    map.on('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    return () => {
        cancelAnimationFrame(frameId);
        map.off('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
    };
}

export function DampedDrag() {
    const { current: mapRef } = useMap();

    useEffect(() => {
        if (mapRef) return attachDampedDrag(mapRef.getMap());
        return undefined;
    }, [mapRef]);

    return undefined;
}