import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Search,
  MapPin,
  LocateFixed,
  SlidersHorizontal,
  ChevronRight,
  ChevronDown,
  Clock,
  Columns2,
  Check,
  Layers,
  Minus,
  Plus,
  BadgeCheck,
  BookOpen,
  RotateCcw
} from 'lucide-react';
import { CATEGORIES, getVerificationMeta } from '../utils/safety';
import { ICON_BANDS, bandRange, computeIconBasedSafety } from '../config/safetySymbols';
import { attachKualaKangsarBlur } from '../utils/mapFocusMask';
import { useTheme } from './ThemeContext';

const BASEMAPS = {
  osm: {
    id: 'osm',
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  },
  esriStreet: {
    id: 'esriStreet',
    label: 'Esri World Street',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri'
  },
  esriImagery: {
    id: 'esriImagery',
    label: 'Esri World Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri'
  }
};

const INDICATOR_FILTERS = [
  { key: 'lighting', label: 'Pencahayaan', indicatorKey: 'lighting' },
  { key: 'emergency', label: 'Akses Kecemasan', indicatorKey: 'emergencyAccessibility' },
  { key: 'pedestrian', label: 'Laluan Pejalan Kaki', indicatorKey: 'trafficSafety' },
  { key: 'public', label: 'Kawasan Awam', indicatorKey: 'facilities' }
];

// One list drives the legend, the status chips and their counts.
const STATUS_OPTIONS = [
  ...ICON_BANDS.map((band) => ({ key: band.key, label: band.label, range: bandRange(band), color: band.color })),
  { key: 'legacy', label: 'Skor lama', range: 'Purata 1–5', color: null },
  { key: 'unknown', label: 'Belum dinilai', range: 'Tiada data', color: '#64748b' }
];

// Pin and pill text: icon count when mapped, old average when not, nothing when unscored.
function safetyValueText(safety) {
  if (safety.source === 'icon_count') return `${safety.count}/${safety.total}`;
  if (safety.source === 'legacy_score') return safety.legacyScore.toFixed(1);
  return '';
}

// Built from DOM nodes so record text (including the ID) can never become markup.
function createScoreMarkerIcon(location, isSelected) {
  const safety = computeIconBasedSafety(location);
  const valueText = safetyValueText(safety);
  const hasScore = valueText !== '';
  // '10/10' plus the ID needs more room than a one-decimal score.
  const width = safety.source === 'icon_count' ? 66 : hasScore ? 52 : 44;
  const marker = document.createElement('div');
  marker.className = 'ss-marker';
  marker.classList.toggle('ss-marker-selected', isSelected);
  marker.classList.toggle('ss-marker-sim', location.verificationStatus === 'simulated');
  marker.classList.toggle('ss-marker--unscored', !hasScore);
  marker.style.setProperty('--marker-color', safety.color);
  if (hasScore) {
    const score = document.createElement('span');
    score.className = 'ss-marker-score';
    score.textContent = valueText;
    marker.append(score);
  }
  const id = document.createElement('span');
  id.className = 'ss-marker-id';
  id.textContent = location.id;
  marker.append(id);

  return L.divIcon({
    className: 'ss-marker-wrapper',
    iconSize: [width, 36],
    iconAnchor: [width / 2, 34],
    popupAnchor: [0, -34],
    html: marker
  });
}

export default function MapExplorer({
  locations,
  selectedLocationId,
  onSelectLocation,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  onOpenBreakdown,
  onOpenGuide
}) {
  const { isDark } = useTheme();

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const activeBasemapRef = useRef('osm');
  const markersLayerRef = useRef(null);
  const markerMapRef = useRef({});
  const selectedLocationIdRef = useRef(selectedLocationId);
  const userMarkerRef = useRef(null);
  const controlsRef = useRef(null);
  const blurCleanupRef = useRef(null);
  // Popups are built once per marker; the ref keeps their button pointed at the latest handler.
  const onOpenBreakdownRef = useRef(onOpenBreakdown);
  onOpenBreakdownRef.current = onOpenBreakdown;

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [indicatorFilter, setIndicatorFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [basemapId, setBasemapId] = useState('osm');
  const [showFilters, setShowFilters] = useState(false);
  const [flyTarget, setFlyTarget] = useState(null);
  const [locationMessage, setLocationMessage] = useState('');

  const [controlsHovered, setControlsHovered] = useState(false);
  const [controlsPinned, setControlsPinned] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const controlsOpen = controlsHovered || controlsPinned;

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      const matchesSearch =
        !q ||
        loc.id.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || loc.category === categoryFilter;
      const indicator = INDICATOR_FILTERS.find((item) => item.key === indicatorFilter);
      const matchesIndicator =
        !indicator ||
        (loc.indicatorScores?.[indicator.indicatorKey] !== null &&
          loc.indicatorScores?.[indicator.indicatorKey] !== undefined);
      const tier = computeIconBasedSafety(loc).key;
      const matchesTier = tierFilter === 'all' || tier === tierFilter;
      const matchesVerification =
        verificationFilter === 'all' || loc.verificationStatus === verificationFilter;
      return matchesSearch && matchesCategory && matchesIndicator && matchesTier && matchesVerification;
    });
  }, [locations, searchQuery, categoryFilter, indicatorFilter, tierFilter, verificationFilter]);

  const counts = useMemo(() => {
    return locations.reduce(
      (acc, loc) => {
        const tier = computeIconBasedSafety(loc).key;
        acc[tier] = (acc[tier] || 0) + 1;
        return acc;
      },
      {}
    );
  }, [locations]);

  useEffect(() => {
    if (!controlsPinned) return;

    const handlePointerDown = (event) => {
      if (controlsRef.current && !controlsRef.current.contains(event.target)) {
        setControlsPinned(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setControlsPinned(false);
        setControlsHovered(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [controlsPinned]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [4.762, 100.93],
      zoom: 12,
      minZoom: 10,
      zoomControl: false
    });
    map.attributionControl?.setPrefix(false);

    const initialBasemap = BASEMAPS[activeBasemapRef.current] || BASEMAPS.osm;
    const tileLayer = L.tileLayer(initialBasemap.url, {
      attribution: initialBasemap.attribution,
      maxZoom: 19,
      keepBuffer: 4
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    blurCleanupRef.current = attachKualaKangsarBlur(map, []);

    mapInstanceRef.current = map;
    tileLayerRef.current = tileLayer;
    markersLayerRef.current = layerGroup;

    return () => {
      blurCleanupRef.current?.();
      blurCleanupRef.current = null;
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      activeBasemapRef.current = 'osm';
    };
  }, []);

  useEffect(() => {
    blurCleanupRef.current?.updateLocations?.(locations);
  }, [locations]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || activeBasemapRef.current === basemapId) return;
    activeBasemapRef.current = basemapId;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const cfg = BASEMAPS[basemapId] || BASEMAPS.osm;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      keepBuffer: 4
    }).addTo(map);
  }, [basemapId]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerMapRef.current = {};

    filteredLocations.forEach((loc) => {
      if (
        loc.latitude == null ||
        loc.longitude == null ||
        !Number.isFinite(Number(loc.latitude)) ||
        !Number.isFinite(Number(loc.longitude))
      ) {
        return;
      }

      const safety = computeIconBasedSafety(loc);
      const verif = getVerificationMeta(loc.verificationStatus);
      const isSelected = loc.id === selectedLocationIdRef.current;
      const valueText = safetyValueText(safety);

      const marker = L.marker([loc.latitude, loc.longitude], {
        icon: createScoreMarkerIcon(loc, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
        title: loc.name
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'ss-popup';

      const top = document.createElement('div');
      top.className = 'ss-popup-top';

      const id = document.createElement('span');
      id.className = 'ss-popup-id';
      id.textContent = loc.id;

      const score = document.createElement('span');
      score.className = 'ss-popup-badge';
      score.style.cssText = `background:${safety.bg};color:${safety.text};border:1px solid ${safety.border}`;
      score.title = safety.label;
      score.textContent = safety.source === 'icon_count' ? safety.ratioLabel : valueText || 'Tiada';

      top.append(id, score);

      const verification = document.createElement('div');
      verification.className = `ss-popup-verif ${verif.key}`;
      verification.textContent = verif.label;

      const title = document.createElement('div');
      title.className = 'ss-popup-title';
      title.textContent = loc.name;

      const tierNote = document.createElement('div');
      tierNote.className = 'ss-popup-tier';
      tierNote.textContent = safety.label;

      const category = document.createElement('div');
      category.className = 'ss-popup-cat';
      category.textContent = loc.category;

      const address = document.createElement('div');
      address.className = 'ss-popup-addr';
      address.textContent = loc.address;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ss-popup-btn';
      btn.textContent = 'Lihat Profil 10 Indikator';

      const breakdownBtn = document.createElement('button');
      breakdownBtn.type = 'button';
      breakdownBtn.className = 'ss-popup-btn ss-popup-btn--secondary';
      breakdownBtn.textContent = 'Pecahan Ikon Keselamatan';

      popupEl.append(top, verification, title, tierNote, category, address, btn, breakdownBtn);

      btn.addEventListener('click', () => {
        onSelectLocation(loc);
      });
      breakdownBtn.addEventListener('click', () => {
        onOpenBreakdownRef.current?.(loc);
      });

      marker.bindPopup(popupEl, { maxWidth: 290 });
      marker.on('click', () => {
        map.flyTo([loc.latitude, loc.longitude], Math.max(map.getZoom(), 14), {
          duration: 0.6,
          easeLinearity: 0.25
        });
      });

      marker.addTo(layer);
      marker
        .getElement()
        ?.setAttribute(
          'aria-label',
          `${loc.id} ${loc.name}, ${safety.label}${valueText ? `, ${safety.source === 'icon_count' ? safety.ratioLabel : `skor lama ${valueText}`}` : ''}`
        );
      markerMapRef.current[loc.id] = marker;
    });
  }, [filteredLocations, onSelectLocation]);

  useEffect(() => {
    selectedLocationIdRef.current = selectedLocationId;
    Object.entries(markerMapRef.current).forEach(([id, marker]) => {
      const isSelected = id === selectedLocationId;
      marker.setZIndexOffset(isSelected ? 500 : 0);
      const markerEl = marker.getElement()?.querySelector('.ss-marker');
      if (markerEl) {
        markerEl.classList.toggle('ss-marker-selected', isSelected);
      }
    });
  }, [selectedLocationId]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (
      !map ||
      !flyTarget ||
      flyTarget.latitude == null ||
      flyTarget.longitude == null ||
      !Number.isFinite(Number(flyTarget.latitude)) ||
      !Number.isFinite(Number(flyTarget.longitude))
    ) {
      return;
    }

    map.flyTo([flyTarget.latitude, flyTarget.longitude], 15, {
      duration: 0.65,
      easeLinearity: 0.25
    });
    const marker = markerMapRef.current[flyTarget.id];
    if (!marker) return;

    const timer = setTimeout(() => {
      marker.openPopup();
    }, 420);

    return () => clearTimeout(timer);
  }, [flyTarget]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Pelayar ini tidak menyokong lokasi GPS.');
      return;
    }
    setLocationMessage('Mendapatkan lokasi semasa…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = [coords.latitude, coords.longitude];
        const map = mapInstanceRef.current;
        if (!map) return;
        map.flyTo(point, 15, { duration: 0.65, easeLinearity: 0.25 });
        if (userMarkerRef.current) userMarkerRef.current.remove();
        userMarkerRef.current = L.circleMarker(point, {
          radius: 8,
          color: '#0f766e',
          weight: 3,
          fillColor: '#5eead4',
          fillOpacity: 1
        })
          .addTo(map)
          .bindTooltip('Lokasi semasa anda');
        setLocationMessage('Lokasi semasa dipaparkan sementara pada peta.');
      },
      () => setLocationMessage('Lokasi tidak tersedia atau kebenaran tidak diberikan.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleResetView = () => {
    mapInstanceRef.current?.flyTo([4.762, 100.93], 12, {
      duration: 0.65,
      easeLinearity: 0.25
    });
  };

  const activeBasemap = BASEMAPS[basemapId] || BASEMAPS.osm;
  const isSatellite = basemapId === 'esriImagery';

  return (
    <div className="explorer-shell">
      <h1 className="visually-hidden">Peta lokasi SAFESPOT Kuala Kangsar</h1>
      <div className="explorer-layout">
        <aside className="explorer-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title-row">
              <h2>Lokasi Kuala Kangsar</h2>
              <span className="count-pill">
                {filteredLocations.length} / {locations.length}
              </span>
            </div>

            <label className="search-label" htmlFor="location-search">
              Cari lokasi
            </label>
            <div className="search-box">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                id="location-search"
                name="location-search"
                type="text"
                placeholder="ID, nama atau alamat"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className={`filter-toggle-btn ${showFilters ? 'active' : ''}`}
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Tapis lokasi"
                aria-expanded={showFilters}
                aria-controls="location-filters"
                title="Tapis lokasi"
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
              </button>
            </div>

            {compareIds.length > 0 && (
              <div className="compare-quick-bar">
                <span>
                  <Columns2 size={14} aria-hidden="true" /> {compareIds.length} lokasi dipilih
                </span>
                <button type="button" onClick={onOpenCompare} className="compare-go-btn">
                  Bandingkan
                </button>
              </div>
            )}

            <div
              id="location-filters"
              className={`ss-accordion${showFilters ? ' is-open' : ''}`}
              aria-hidden={!showFilters}
            >
              <div className="filters-panel">
                <div className="filter-two-col">
                  <div className="filter-group">
                    <label htmlFor="category-select">Jenis Lokasi</label>
                    <select
                      id="category-select"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="all">Semua Kategori</option>
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="filter-group">
                    <label htmlFor="indicator-select">Penunjuk Keselamatan</label>
                    <select
                      id="indicator-select"
                      value={indicatorFilter}
                      onChange={(e) => setIndicatorFilter(e.target.value)}
                    >
                      <option value="all">Semua Penunjuk</option>
                      {INDICATOR_FILTERS.map((indicator) => (
                        <option key={indicator.key} value={indicator.key}>
                          {indicator.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="filter-group">
                    <label htmlFor="verif-select">Sumber Data</label>
                    <select
                      id="verif-select"
                      value={verificationFilter}
                      onChange={(e) => setVerificationFilter(e.target.value)}
                    >
                      <option value="all">Semua Sumber</option>
                      <option value="verified">Disahkan di Lapangan</option>
                      <option value="provided">Dibekalkan pengguna</option>
                      <option value="simulated">Data Simulasi</option>
                    </select>
                  </div>
                </div>

                <div className="filter-group">
                  <label id="tier-filter-label">Status Indikator</label>
                  <div className="tier-filter-chips" role="group" aria-labelledby="tier-filter-label">
                    <button
                      type="button"
                      className={`tier-chip ${tierFilter === 'all' ? 'active' : ''}`}
                      aria-pressed={tierFilter === 'all'}
                      onClick={() => setTierFilter('all')}
                    >
                      Semua ({locations.length})
                    </button>
                    {STATUS_OPTIONS.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        className={`tier-chip ${tierFilter === option.key ? 'active' : ''}`}
                        aria-pressed={tierFilter === option.key}
                        onClick={() => setTierFilter(option.key)}
                      >
                        <i
                          className={`tier-chip-dot${option.color ? '' : ' tier-chip-dot--legacy'}`}
                          style={option.color ? { backgroundColor: option.color } : undefined}
                          aria-hidden="true"
                        />
                        {option.label} ({counts[option.key] || 0})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="location-list">
            <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
              {selectedLocationId
                ? `Lokasi ${locations.find((item) => item.id === selectedLocationId)?.name || selectedLocationId} dipilih. Profil lokasi dibuka.`
                : 'Pilih lokasi untuk membuka profil dan memfokuskan peta.'}
            </p>
            {filteredLocations.length === 0 ? (
              <div className="empty-list">
                <MapPin size={28} />
                <p>Tiada lokasi sepadan ditemui.</p>
                <button
                  type="button"
                  className="btn-secondary-sm"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setIndicatorFilter('all');
                    setTierFilter('all');
                    setVerificationFilter('all');
                  }}
                >
                  Set Semula Tapisan
                </button>
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const safety = computeIconBasedSafety(loc);
                const valueText = safetyValueText(safety);
                const verif = getVerificationMeta(loc.verificationStatus);
                const activeIndicator = INDICATOR_FILTERS.find((item) => item.key === indicatorFilter);
                const isSelected = loc.id === selectedLocationId;
                const isCompared = compareIds.includes(loc.id);
                const isVerified = verif.key === 'verified';
                const indicatorScore = activeIndicator
                  ? loc.indicatorScores?.[activeIndicator.indicatorKey]
                  : null;

                return (
                  <article
                    key={loc.id}
                    className={`location-card ${isSelected ? 'selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="location-open-btn"
                      aria-pressed={isSelected}
                      aria-label={`Buka profil ${loc.name}. ${safety.label}${valueText ? `, ${safety.source === 'icon_count' ? safety.ratioLabel : `skor lama ${valueText}`}` : ''}.`}
                      onClick={() => {
                        setFlyTarget({ ...loc, _ts: Date.now() });
                        onSelectLocation(loc);
                      }}
                    >
                      <div className="card-top-row">
                        <div className="card-id-group">
                          <span className="loc-id-badge">{loc.id}</span>
                          {!isVerified && (
                            <span
                              className={`verif-badge sm ${verif.key}`}
                              title={verif.label}
                            >
                              {verif.key === 'simulated' ? 'Simulasi' : verif.shortLabel}
                            </span>
                          )}
                          {loc.status === 'pending' && (
                            <span className="pending-mini-tag" title="Menunggu pengesahan admin">
                              <Clock size={11} aria-hidden="true" /> Semakan
                            </span>
                          )}
                        </div>
                        <span
                          className="score-pill"
                          title={safety.label}
                          style={{
                            backgroundColor: safety.bg,
                            color: safety.text,
                            borderColor: safety.border
                          }}
                        >
                          <span>{valueText || 'Tiada'}</span>
                        </span>
                      </div>

                      <div className="card-title-row">
                        <h3 className="card-title">{loc.name}</h3>
                        {isVerified && (
                          <span
                            className="inline-verified-tag"
                            title={verif.label || 'Disahkan di Lapangan'}
                          >
                            <BadgeCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                            <span>Disahkan</span>
                          </span>
                        )}
                      </div>

                      <p className="card-address">{loc.address}</p>

                      {activeIndicator && indicatorScore !== null && indicatorScore !== undefined && (
                        <span className="indicator-filter-result">
                          {activeIndicator.label}: {indicatorScore}/5
                        </span>
                      )}
                    </button>

                    <div className="card-footer">
                      <div className="card-facilities-preview">
                        <span className="mini-chip category-chip" title={loc.category}>
                          <MapPin size={11} strokeWidth={2} aria-hidden="true" />
                          <span>{loc.category}</span>
                        </span>
                      </div>

                      <div className="card-actions">
                        <button
                          type="button"
                          className="icon-ratio-btn"
                          style={{ '--ratio-color': safety.color }}
                          aria-label={`Pecahan ikon keselamatan ${loc.name}: ${safety.ratioLabel}`}
                          onClick={() => onOpenBreakdown?.(loc)}
                        >
                          <i aria-hidden="true" />
                          <span>{safety.ratioLabel}</span>
                        </button>
                        <button
                          type="button"
                          className={`compare-toggle-btn ${isCompared ? 'active' : ''}`}
                          aria-pressed={isCompared}
                          title={isCompared ? 'Buang dari perbandingan' : 'Bandingkan lokasi'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCompare(loc.id);
                          }}
                        >
                          {isCompared ? <Check size={12} strokeWidth={2.3} /> : <Columns2 size={12} strokeWidth={2} />}
                          <span>{isCompared ? 'Dipilih' : 'Banding'}</span>
                        </button>
                        <span className="detail-chevron" aria-hidden="true">
                          <ChevronRight size={15} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`map-stage${isDark ? (isSatellite ? ' ss-map-satellite' : ' ss-map-dark') : ''
            }`}
        >
          <div ref={mapContainerRef} className="leaflet-map-canvas" />

          <div
            ref={controlsRef}
            className="map-utility-controls"
            onMouseEnter={() => setControlsHovered(true)}
            onMouseLeave={() => setControlsHovered(false)}
          >
            <button
              type="button"
              className={`ss-map-trigger liquid-glass${controlsOpen ? ' is-open' : ''}`}
              onClick={() => setControlsPinned((prev) => !prev)}
              aria-expanded={controlsOpen}
              aria-controls="map-controls-popover"
              aria-label="Kawalan peta"
              title="Kawalan peta"
            >
              <SlidersHorizontal size={17} strokeWidth={1.9} aria-hidden="true" />
            </button>

            <div
              id="map-controls-popover"
              className={`ss-map-popover-wrap${controlsOpen ? ' is-open' : ''}`}
              aria-hidden={!controlsOpen}
            >
              <div
                className="ss-map-popover liquid-glass"
                role="group"
                aria-label="Kawalan peta"
              >
                <button
                  type="button"
                  className="ss-control-row"
                  onClick={handleLocateMe}
                >
                  <span className="ss-control-label">
                    <LocateFixed size={15} strokeWidth={1.9} aria-hidden="true" />
                    <span>Lokasi saya</span>
                  </span>
                </button>
                {locationMessage && (
                  <span className="visually-hidden" role="status" aria-live="polite">
                    {locationMessage}
                  </span>
                )}

                <div className="ss-layers-group">
                  <button
                    type="button"
                    className={`ss-control-row${layersOpen ? ' is-active' : ''}`}
                    onClick={() => setLayersOpen((prev) => !prev)}
                    aria-expanded={layersOpen}
                    aria-controls="map-layer-options"
                  >
                    <span className="ss-control-label">
                      <Layers size={15} strokeWidth={1.9} aria-hidden="true" />
                      <span>Lapisan peta</span>
                    </span>
                    <span className="ss-layer-meta">
                      <span className="ss-layer-tag">
                        {activeBasemap.id === 'osm' ? 'OSM' : activeBasemap.id === 'esriStreet' ? 'Jalan' : 'Satelit'}
                      </span>
                      <ChevronDown
                        size={14}
                        className={`ss-layer-chevron${layersOpen ? ' is-open' : ''}`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>

                  <div
                    className={`ss-accordion${layersOpen ? ' is-open' : ''}`}
                    aria-hidden={!layersOpen}
                  >
                    <div id="map-layer-options" className="ss-layer-options">
                      {Object.values(BASEMAPS).map((bm) => (
                        <button
                          key={bm.id}
                          type="button"
                          className={`basemap-btn ${basemapId === bm.id ? 'active' : ''}`}
                          onClick={() => setBasemapId(bm.id)}
                        >
                          {bm.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="basemap-btn reset-map-tool"
                        onClick={handleResetView}
                      >
                        <RotateCcw size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Paparan Kuala Kangsar</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ss-control-divider" aria-hidden="true" />

                <div className="ss-zoom-group" role="group" aria-label="Kawalan zum peta">
                  <button
                    type="button"
                    className="ss-zoom-btn"
                    aria-label="Zum keluar"
                    title="Zum keluar"
                    onClick={() => mapInstanceRef.current?.zoomOut()}
                  >
                    <Minus size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="ss-zoom-btn"
                    aria-label="Zum masuk"
                    title="Zum masuk"
                    onClick={() => mapInstanceRef.current?.zoomIn()}
                  >
                    <Plus size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <aside className="map-legend-overlay" aria-label="Petunjuk keselamatan">
            <div className="legend-header">
              <h3 className="legend-title">Petunjuk keselamatan</h3>
              <p className="legend-subtitle">Bukan jaminan keselamatan</p>
            </div>
            <div className="legend-items">
              {STATUS_OPTIONS.map((item) => (
                <div key={item.key} className="legend-item">
                  <span className="legend-label-wrap">
                    <i
                      className={`dot${item.color ? '' : ' dot--legacy'}`}
                      style={item.color ? { background: item.color } : undefined}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  <span className="legend-range">{item.range}</span>
                </div>
              ))}
            </div>
            <button type="button" className="legend-guide-btn" onClick={onOpenGuide}>
              <BookOpen size={14} aria-hidden="true" /> Panduan Simbol & ISO
            </button>
          </aside>
        </section>
      </div>
    </div>
  );
}