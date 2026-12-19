const FALLBACK_BOUNDS = {
    minLat: 4.65,
    maxLat: 4.92,
    minLng: 100.80,
    maxLng: 101.05
};

const CLEAR_STOP = 62;
const FEATHER_STOP = 98;

export function getFocusZoneBounds(locations = []) {
    const valid = locations.filter((loc) => {
        if (loc?.latitude === null || loc?.latitude === undefined || loc?.latitude === '') return false;
        if (loc?.longitude === null || loc?.longitude === undefined || loc?.longitude === '') return false;
        const lat = Number(loc.latitude);
        const lng = Number(loc.longitude);
        return Number.isFinite(lat) && Number.isFinite(lng);
    });

    if (valid.length === 0) {
        return {
            centerLat: (FALLBACK_BOUNDS.minLat + FALLBACK_BOUNDS.maxLat) / 2,
            centerLng: (FALLBACK_BOUNDS.minLng + FALLBACK_BOUNDS.maxLng) / 2,
            halfLat: (FALLBACK_BOUNDS.maxLat - FALLBACK_BOUNDS.minLat) / 2,
            halfLng: (FALLBACK_BOUNDS.maxLng - FALLBACK_BOUNDS.minLng) / 2
        };
    }

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    for (const loc of valid) {
        const lat = Number(loc.latitude);
        const lng = Number(loc.longitude);
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
    }

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    const rawHalfLat = Math.max((maxLat - minLat) / 2, 0.045);
    const rawHalfLng = Math.max((maxLng - minLng) / 2, 0.045);

    let maxNorm = 0;
    for (const loc of valid) {
        const dy = (Number(loc.latitude) - centerLat) / rawHalfLat;
        const dx = (Number(loc.longitude) - centerLng) / rawHalfLng;
        const dist = Math.hypot(dx, dy);
        if (dist > maxNorm) maxNorm = dist;
    }

    const scale = (Math.max(maxNorm, 1) * 1.08) / (CLEAR_STOP / 100);

    return {
        centerLat,
        centerLng,
        halfLat: rawHalfLat * scale,
        halfLng: rawHalfLng * scale
    };
}

export function attachKualaKangsarBlur(map, locations = []) {
    if (!map) return () => { };

    const PANE_NAME = 'kkFocusBlurPane';
    let pane = map.getPane(PANE_NAME);
    if (!pane) {
        pane = map.createPane(PANE_NAME);
        pane.style.zIndex = '250';
        pane.style.pointerEvents = 'none';
    }

    const overlay = document.createElement('div');
    overlay.className = 'kk-focus-blur-overlay';
    pane.appendChild(overlay);

    let zone = getFocusZoneBounds(locations);

    const updateMask = () => {
        if (!map.getContainer() || !map._loaded) return;

        const topLeft = map.containerPointToLayerPoint([0, 0]);
        const size = map.getSize();

        overlay.style.left = `${topLeft.x}px`;
        overlay.style.top = `${topLeft.y}px`;
        overlay.style.width = `${size.x}px`;
        overlay.style.height = `${size.y}px`;

        const center = map.latLngToContainerPoint([zone.centerLat, zone.centerLng]);
        const eastEdge = map.latLngToContainerPoint([zone.centerLat, zone.centerLng + zone.halfLng]);
        const northEdge = map.latLngToContainerPoint([zone.centerLat + zone.halfLat, zone.centerLng]);

        const rx = Math.max(90, Math.abs(eastEdge.x - center.x));
        const ry = Math.max(90, Math.abs(northEdge.y - center.y));
        const midStop = Math.round((CLEAR_STOP + FEATHER_STOP) / 2);

        const gradient = `radial-gradient(ellipse ${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${center.x.toFixed(1)}px ${center.y.toFixed(1)}px, transparent 0%, transparent ${CLEAR_STOP}%, rgba(0, 0, 0, 0.55) ${midStop}%, #000000 ${FEATHER_STOP}%)`;

        overlay.style.maskImage = gradient;
        overlay.style.webkitMaskImage = gradient;
    };

    const handleZoomStart = () => {
        overlay.style.opacity = '0';
    };

    const handleZoomEnd = () => {
        updateMask();
        overlay.style.opacity = '1';
    };

    updateMask();

    map.on('move resize viewreset moveend', updateMask);
    map.on('zoomstart', handleZoomStart);
    map.on('zoom zoomend', handleZoomEnd);

    const cleanup = () => {
        map.off('move resize viewreset moveend', updateMask);
        map.off('zoomstart', handleZoomStart);
        map.off('zoom zoomend', handleZoomEnd);
        overlay.remove();
    };

    cleanup.updateLocations = (nextLocations = []) => {
        zone = getFocusZoneBounds(nextLocations);
        updateMask();
    };

    return cleanup;
}