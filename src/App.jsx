import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar';
import MapExplorer from './components/MapExplorer';
import CompareLocations from './components/CompareLocations';
import SafetyLiteracy from './components/SafetyLiteracy';
import AssessmentForm from './components/AssessmentForm';
import LocationDetail from './components/LocationDetail';
import IconBreakdown from './components/IconBreakdown';
import SymbolGuide from './components/SymbolGuide';
import { DataStore } from './services/dataStore';

// Admin pulls in Firebase Auth; keep it out of the first load.
const AdminAccess = lazy(() => import('./components/AdminAccess'));

const MAX_COMPARE_LOCATIONS = 3;

export default function App() {
  const [activeTab, setActiveTab] = useState('map');
  const [locations, setLocations] = useState([]);
  const [storageMode, setStorageMode] = useState('local');
  const [loading, setLoading] = useState(true);
  const [selectedLocationId, setSelectedLocationId] = useState(null);
  // Admins can open pending records, which the public subscription never contains.
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [breakdownLocation, setBreakdownLocation] = useState(null);

  useEffect(() => {
    return DataStore.locations.subscribe(
      (nextLocations) => {
        setLocations(Array.isArray(nextLocations) ? nextLocations : []);
        setLoading(false);
      },
      (mode) => {
        if (mode) setStorageMode(mode);
      }
    );
  }, [retryCount]);

  const approvedLocations = useMemo(
    () => locations.filter((loc) => loc.status !== 'pending'),
    [locations]
  );

  // Compare only what the map and Compare page can show, so no slot hides a pending record.
  const activeCompareIds = useMemo(() => {
    if (locations.length === 0) return compareIds;
    const validIds = new Set(approvedLocations.map((loc) => loc.id));
    return compareIds.filter((id) => validIds.has(id));
  }, [compareIds, locations.length, approvedLocations]);

  const selectedLocation = useMemo(
    () =>
      locations.find((loc) => loc.id === selectedLocationId) ||
      (selectedRecord?.id === selectedLocationId ? selectedRecord : null),
    [locations, selectedLocationId, selectedRecord]
  );

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setSelectedLocationId(null);
  };

  const openGuide = useCallback(() => {
    setBreakdownLocation(null);
    setSelectedLocationId(null);
    setActiveTab('guide');
  }, []);

  // Stable, so the map does not rebuild every marker on each selection.
  const handleSelectLocation = useCallback((locOrId) => {
    if (!locOrId) {
      setSelectedLocationId(null);
      return;
    }
    const isRecord = typeof locOrId === 'object';
    setSelectedRecord(isRecord ? locOrId : null);
    setSelectedLocationId((isRecord ? locOrId.id : locOrId) || null);
  }, []);

  const handleToggleCompare = (locOrId) => {
    const id = typeof locOrId === 'object' && locOrId !== null ? locOrId.id : locOrId;
    if (!id) return;

    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARE_LOCATIONS) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSetCompareIds = (nextIds) => {
    if (!Array.isArray(nextIds)) return;
    setCompareIds(Array.from(new Set(nextIds)).slice(0, MAX_COMPARE_LOCATIONS));
  };

  const handleSubmitLocation = async (locationData) => {
    return DataStore.locations.create(locationData, locations);
  };

  const handleToggleStatus = async (locOrId, statusArg) => {
    const id = typeof locOrId === 'object' && locOrId !== null ? locOrId.id : locOrId;
    const target = (typeof locOrId === 'object' && locOrId) || locations.find((loc) => loc.id === id);
    if (!target) return;

    const isExplicitStatus = statusArg === 'approved' || statusArg === 'pending';
    const nextStatus =
      isExplicitStatus && statusArg !== target.status
        ? statusArg
        : target.status === 'approved'
          ? 'pending'
          : 'approved';

    await DataStore.locations.update(id, { status: nextStatus });
  };

  const handleUpdateLocation = async (id, updates) => {
    await DataStore.locations.update(id, updates);
  };

  const handleDeleteLocation = async (locOrId) => {
    const id = typeof locOrId === 'object' && locOrId !== null ? locOrId.id : locOrId;
    if (!id) return;
    await DataStore.locations.remove(id);
    if (selectedLocationId === id) {
      setSelectedLocationId(null);
    }
    setCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const handleSubmitConditionReport = async (report) => {
    return DataStore.reports.submit(report);
  };

  const isMapView = activeTab === 'map';

  return (
    <div className={`app-shell${isMapView ? ' app-shell--map' : ''}`}>
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        compareCount={activeCompareIds.length}
      />

      {(storageMode === 'local-fallback' || storageMode === 'unavailable') && (
        <div className="data-fallback-banner" role="alert">
          <span>
            {storageMode === 'unavailable'
              ? 'Data lokasi tidak dapat dimuatkan. Semak sambungan internet anda.'
              : 'Pangkalan data tidak dapat dicapai. Lokasi yang dipaparkan ialah salinan tersimpan dalam pelayar ini dan mungkin tidak terkini.'}
          </span>
          <button type="button" className="btn-secondary-sm" onClick={() => setRetryCount((n) => n + 1)}>
            Cuba lagi
          </button>
        </div>
      )}

      <main className="app-main">
        {loading ? (
          <div className="screen-loading">Memuatkan data lokasi...</div>
        ) : (
          <>
            {activeTab === 'map' && (
              <div className="explorer-shell">
                <MapExplorer
                  locations={approvedLocations}
                  selectedLocationId={selectedLocationId}
                  onSelectLocation={handleSelectLocation}
                  compareIds={activeCompareIds}
                  onToggleCompare={handleToggleCompare}
                  onOpenCompare={() => handleTabChange('compare')}
                  onOpenBreakdown={setBreakdownLocation}
                  onOpenGuide={openGuide}
                />
              </div>
            )}

            {activeTab === 'compare' && (
              <CompareLocations
                locations={approvedLocations}
                compareIds={activeCompareIds}
                onSetCompareIds={handleSetCompareIds}
                onInspectLocation={handleSelectLocation}
                onOpenBreakdown={setBreakdownLocation}
              />
            )}

            {activeTab === 'literacy' && <SafetyLiteracy onOpenGuide={openGuide} />}

            {activeTab === 'guide' && (
              <SymbolGuide locations={approvedLocations} onSelectLocation={handleSelectLocation} />
            )}

            {activeTab === 'assess' && (
              <AssessmentForm
                onSubmitLocation={handleSubmitLocation}
                onGoToMap={() => handleTabChange('map')}
              />
            )}

            {activeTab === 'admin' && (
              <Suspense fallback={<div className="screen-loading" role="status">Memuat panel pentadbir…</div>}>
                <AdminAccess
                  storageMode={storageMode}
                  onSeedDatabase={DataStore.locations.seed}
                  onToggleStatus={handleToggleStatus}
                  onUpdateLocation={handleUpdateLocation}
                  onDeleteLocation={handleDeleteLocation}
                  onInspectLocation={handleSelectLocation}
                  onOpenBreakdown={setBreakdownLocation}
                  onReviewConditionReport={DataStore.reports.review}
                />
              </Suspense>
            )}
          </>
        )}
      </main>

      {selectedLocation && (
        <LocationDetail
          location={selectedLocation}
          onClose={() => setSelectedLocationId(null)}
          isCompared={activeCompareIds.includes(selectedLocation.id)}
          onToggleCompare={() => handleToggleCompare(selectedLocation.id)}
          onSubmitConditionReport={handleSubmitConditionReport}
          onOpenBreakdown={setBreakdownLocation}
        />
      )}

      {breakdownLocation && (
        <IconBreakdown
          location={breakdownLocation}
          onClose={() => setBreakdownLocation(null)}
          onOpenGuide={openGuide}
        />
      )}
    </div>
  );
}