import { useRef, useState } from 'react';
import { X, Save } from 'lucide-react';
import { INDICATORS_META, CATEGORIES, FACILITY_OPTIONS, calculateSafetyScore } from '../utils/safety';
import { useDialog } from '../hooks/useDialog';
import { SAFETY_INDICATORS, TOTAL_INDICATORS } from '../config/safetySymbols';

export default function EditLocationModal({ location, onClose, onSave }) {
  const panelRef = useRef(null);
  const pressedBackdropRef = useRef(false);
  useDialog(panelRef, onClose);
  const [name, setName] = useState(location.name || '');
  const [category, setCategory] = useState(location.category || CATEGORIES[0]);
  const [address, setAddress] = useState(location.address || '');
  const [latitude, setLatitude] = useState(
    location.latitude === null || location.latitude === undefined ? '' : String(location.latitude)
  );
  const [longitude, setLongitude] = useState(
    location.longitude === null || location.longitude === undefined ? '' : String(location.longitude)
  );
  const [status, setStatus] = useState(location.status || 'approved');
  const [verificationStatus, setVerificationStatus] = useState(
    ['verified', 'provided'].includes(location.verificationStatus) ? location.verificationStatus : 'simulated'
  );
  const [dataSource, setDataSource] = useState(location.dataSource || '');
  const [lastCheckedAt, setLastCheckedAt] = useState(location.lastCheckedAt || '');
  const [facilities, setFacilities] = useState(location.facilities || []);
  // null keeps the record on its old score; a list (even empty) switches it to the icon count.
  const [fulfilledIndicators, setFulfilledIndicators] = useState(location.fulfilledIndicators ?? null);
  const [assessmentNotes, setAssessmentNotes] = useState(location.assessmentNotes || '');
  const [indicatorScores, setIndicatorScores] = useState(() => {
    const initial = {};
    INDICATORS_META.forEach((ind) => {
      initial[ind.key] = location.indicatorScores?.[ind.key] ?? '';
    });
    return initial;
  });
  const [indicatorDetails, setIndicatorDetails] = useState(() => {
    const initial = {};
    INDICATORS_META.forEach((ind) => {
      initial[ind.key] = location.indicatorDetails?.[ind.key] || '';
    });
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const normalizedScores = Object.fromEntries(
    Object.entries(indicatorScores).map(([key, value]) => [key, value === '' ? null : Number(value)])
  );
  const liveScore = calculateSafetyScore(normalizedScores);

  const toggleFacility = (fac) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    // Coordinates are optional (most seed records have none), but when given they must sit inside Kuala Kangsar.
    const hasLat = latitude.trim() !== '';
    const hasLng = longitude.trim() !== '';
    const lat = Number.parseFloat(latitude);
    const lng = Number.parseFloat(longitude);
    if (hasLat !== hasLng) {
      setSaveError('Isi kedua-dua latitud dan longitud, atau biarkan kedua-duanya kosong.');
      return;
    }
    if (hasLat && (!(lat >= 4.58 && lat <= 4.86) || !(lng >= 100.78 && lng <= 101.08))) {
      setSaveError('Koordinat mesti berada dalam kawasan liputan Kuala Kangsar.');
      return;
    }
    setSaving(true);
    try {
      const safetyScore = calculateSafetyScore(normalizedScores);
      await onSave(location.id, {
        name: name.trim(),
        category,
        address: address.trim(),
        latitude: hasLat ? Number(lat.toFixed(6)) : null,
        longitude: hasLng ? Number(lng.toFixed(6)) : null,
        status,
        verificationStatus,
        dataSource: dataSource.trim(),
        lastCheckedAt,
        facilities,
        assessmentNotes: assessmentNotes.trim(),
        indicatorScores: normalizedScores,
        assessmentStatus:
          verificationStatus === 'provided' ? 'user-provided' : safetyScore === null ? 'incomplete' : 'scored',
        indicatorDetails,
        safetyScore,
        fulfilledIndicators
      });
      onClose();
    } catch (err) {
      console.error('Failed to save location:', err);
      setSaveError(err?.message || 'Gagal menyimpan perubahan. Sila semak sambungan atau konsol.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => { pressedBackdropRef.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        // A text selection that ends on the backdrop must not close the form and lose edits.
        if (pressedBackdropRef.current && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="modal-panel lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-location-title"
      >
        <div className="modal-header">
          <h3 id="edit-location-title">Sunting Lokasi {location.id}</h3>
          <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-field">
            <label htmlFor="edit-name">Nama Lokasi</label>
            <input id="edit-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <label htmlFor="edit-category">Kategori</label>
              <select id="edit-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-status">Status Semakan</label>
              <select id="edit-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="approved">Diluluskan</option>
                <option value="pending">Menunggu Semakan</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="edit-verification">Jenis Sumber Data</label>
            <select
              id="edit-verification"
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
            >
              <option value="simulated">Belum disahkan / demonstrasi</option>
              <option value="provided">Dibekalkan pengguna, belum disahkan</option>
              <option value="verified">Disahkan melalui tinjauan lapangan</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="edit-source">Sumber Maklumat</label>
            <input
              id="edit-source"
              type="text"
              value={dataSource}
              onChange={(e) => setDataSource(e.target.value)}
              placeholder="Tinjauan tapak, agensi, URL atau rujukan"
              required={verificationStatus === 'verified'}
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-checked-at">Tarikh Pemeriksaan / Semakan</label>
            <input
              id="edit-checked-at"
              type="date"
              value={lastCheckedAt}
              onChange={(e) => setLastCheckedAt(e.target.value)}
              required={verificationStatus === 'verified'}
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-address">Alamat</label>
            <textarea id="edit-address" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} required />
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <label htmlFor="edit-latitude">Latitud</label>
              <input
                id="edit-latitude"
                type="number"
                step="0.000001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="edit-longitude">Longitud</label>
              <input
                id="edit-longitude"
                type="number"
                step="0.000001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
              />
            </div>
          </div>

          <fieldset className="form-field">
            <legend>
              10 Indikator Persekitaran (Purata: {liveScore === null ? 'Belum lengkap' : `${liveScore.toFixed(1)}/5.0`})
            </legend>
            <div className="edit-indicators-stack">
              {INDICATORS_META.map((ind) => (
                <div key={ind.key} className="edit-indicator-item">
                  <div className="edit-aspect-row">
                    <span>
                      {ind.code} &bull; {ind.labelMs} ({ind.labelEn})
                    </span>
                    <select
                      aria-label={`Skor ${ind.labelMs}`}
                      value={indicatorScores[ind.key]}
                      onChange={(e) =>
                        setIndicatorScores((prev) => ({
                          ...prev,
                          [ind.key]: e.target.value === '' ? '' : Number(e.target.value)
                        }))
                      }
                    >
                      <option value="">Belum dinilai</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    aria-label={`Nota lapangan ${ind.labelMs}`}
                    value={indicatorDetails[ind.key] || ''}
                    onChange={(e) =>
                      setIndicatorDetails((prev) => ({ ...prev, [ind.key]: e.target.value }))
                    }
                    placeholder={`Nota lapangan bagi ${ind.labelMs}...`}
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="form-field">
            <legend>
              Ikon keselamatan dipenuhi{' '}
              {fulfilledIndicators ? `(${fulfilledIndicators.length}/${TOTAL_INDICATORS})` : '(belum dipetakan)'}
            </legend>
            <label className="fac-check-pill">
              <input
                type="checkbox"
                checked={fulfilledIndicators !== null}
                onChange={(e) => setFulfilledIndicators(e.target.checked ? [] : null)}
              />
              <span>Guna kiraan ikon untuk lokasi ini</span>
            </label>
            {fulfilledIndicators && (
              <div className="facility-checkboxes">
                {SAFETY_INDICATORS.map((indicator) => {
                  const checked = fulfilledIndicators.includes(indicator.code);
                  return (
                    <label key={indicator.code} className={`fac-check-pill ${checked ? 'checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setFulfilledIndicators((prev) =>
                            checked ? prev.filter((code) => code !== indicator.code) : [...prev, indicator.code]
                          )
                        }
                      />
                      <span>
                        {indicator.code} {indicator.nameMs}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <fieldset className="form-field">
            <legend>Kemudahan</legend>
            <div className="facility-checkboxes">
              {FACILITY_OPTIONS.map((fac) => (
                <label key={fac} className={`fac-check-pill ${facilities.includes(fac) ? 'checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={facilities.includes(fac)}
                    onChange={() => toggleFacility(fac)}
                  />
                  <span>{fac}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="edit-notes">Nota Pemerhatian Lapangan</label>
            <textarea
              id="edit-notes"
              rows={3}
              value={assessmentNotes}
              onChange={(e) => setAssessmentNotes(e.target.value)}
            />
          </div>

          {saveError && (
            <p className="report-message" role="alert" style={{ color: '#b91c1c' }}>
              {saveError}
            </p>
          )}

          <div className="modal-footer">
            <button type="button" className="btn-secondary-sm" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn-primary-sm" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}