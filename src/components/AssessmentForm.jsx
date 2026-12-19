import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Save
} from 'lucide-react';
import {
  INDICATORS_META,
  CATEGORIES,
  FACILITY_OPTIONS,
  calculateSafetyScore,
  getIndicatorStatus,
  getSafetyTier
} from '../utils/safety';
import IndicatorSymbol from './IndicatorSymbol';
import { DataStore } from '../services/dataStore';

const DEFAULT_COORDS = { lat: 4.7715, lng: 100.9375 };

function createInitialIndicatorScores() {
  const obj = {};
  for (const ind of INDICATORS_META) {
    obj[ind.key] = null;
  }
  return obj;
}

function createInitialIndicatorDetails() {
  const obj = {};
  for (const ind of INDICATORS_META) {
    obj[ind.key] = '';
  }
  return obj;
}

export default function AssessmentForm({ onSubmitLocation, onGoToMap }) {
  const pickerMapRef = useRef(null);
  const pickerInstanceRef = useRef(null);
  const pickerMarkerRef = useRef(null);
  const stepContentRef = useRef(null);
  const stepActionLockRef = useRef(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [dataSource, setDataSource] = useState('');
  const [lastCheckedAt, setLastCheckedAt] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(String(DEFAULT_COORDS.lat));
  const [longitude, setLongitude] = useState(String(DEFAULT_COORDS.lng));
  const [facilities, setFacilities] = useState([]);
  const [assessmentNotes, setAssessmentNotes] = useState('');

  const [indicatorScores, setIndicatorScores] = useState(createInitialIndicatorScores);
  const [indicatorDetails, setIndicatorDetails] = useState(createInitialIndicatorDetails);

  const [photographs, setPhotographs] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [step, setStep] = useState(0);
  const steps = ['Maklumat lokasi', 'Pemerhatian', 'Skor indikator'];

  const overallScore = calculateSafetyScore(indicatorScores);
  const overallTier = getSafetyTier(overallScore);

  // The picker container only exists on step 0, so the map is rebuilt each time that step mounts.
  useEffect(() => {
    if (step !== 0 || !pickerMapRef.current) return undefined;
    const start = [
      Number.parseFloat(latitude) || DEFAULT_COORDS.lat,
      Number.parseFloat(longitude) || DEFAULT_COORDS.lng
    ];

    const map = L.map(pickerMapRef.current, {
      center: start,
      zoom: 13
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    const markerIcon = L.divIcon({
      className: 'picker-pin-wrapper',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      html: `<div class="picker-pin"></div>`
    });

    const marker = L.marker(start, {
      icon: markerIcon,
      draggable: true
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setLatitude(pos.lat.toFixed(6));
      setLongitude(pos.lng.toFixed(6));
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setLatitude(lat.toFixed(6));
      setLongitude(lng.toFixed(6));
    });

    pickerInstanceRef.current = map;
    pickerMarkerRef.current = marker;

    return () => {
      map.remove();
      pickerInstanceRef.current = null;
      pickerMarkerRef.current = null;
    };
    // Coordinates are read once per mount; the effect below keeps the pin in sync afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    const map = pickerInstanceRef.current;
    const marker = pickerMarkerRef.current;
    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    if (!map || !marker || Number.isNaN(latNum) || Number.isNaN(lngNum)) return;
    marker.setLatLng([latNum, lngNum]);
    map.panTo([latNum, lngNum]);
  }, [latitude, longitude]);

  const toggleFacility = (fac) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = 6 - photographs.length;
    if (remaining <= 0) {
      setFeedback({ type: 'error', text: 'Had maksimum 6 foto telah dicapai.' });
      return;
    }
    setUploadingPhoto(true);
    try {
      const toUpload = files.slice(0, remaining);
      const results = [];
      for (const file of toUpload) {
        const res = await DataStore.photos.upload(file);
        results.push({
          url: res.url,
          caption: file.name.replace(/\.[^/.]+$/, '').slice(0, 160)
        });
      }
      setPhotographs((prev) => [...prev, ...results]);
      setFeedback(null);
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memuat naik fail gambar. Sila cuba lagi.' });
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (index) => {
    setPhotographs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (step < 2) {
      setFeedback({ type: 'error', text: 'Gunakan butang Teruskan untuk menyemak setiap langkah sebelum menghantar.' });
      return;
    }

    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    if (!name.trim() || !address.trim() || !dataSource.trim() || !lastCheckedAt) {
      setFeedback({ type: 'error', text: 'Sila lengkapkan nama, alamat, sumber maklumat dan tarikh pemeriksaan.' });
      return;
    }
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setFeedback({ type: 'error', text: 'Koordinat Latitud dan Longitud tidak sah.' });
      return;
    }
    if (latNum < 4.58 || latNum > 4.86 || lngNum < 100.78 || lngNum > 101.08) {
      setFeedback({ type: 'error', text: 'Pilih koordinat dalam kawasan liputan Kuala Kangsar.' });
      return;
    }
    if (photographs.length < 4 || photographs.length > 6) {
      setFeedback({
        type: 'error',
        text: 'Sila muat naik antara 4 hingga 6 foto lapangan.'
      });
      return;
    }
    if (INDICATORS_META.some((indicator) => indicatorScores[indicator.key] == null)) {
      setFeedback({ type: 'error', text: 'Nilai kesemua 10 penunjuk sebelum menghantar.' });
      return;
    }

    const formattedDetails = {};
    INDICATORS_META.forEach((ind) => {
      const raw = indicatorDetails[ind.key]?.trim();
      formattedDetails[ind.key] = raw || '';
    });

    setSubmitting(true);
    try {
      const created = await onSubmitLocation({
        name: name.trim(),
        category,
        address: address.trim(),
        latitude: Number(latNum.toFixed(6)),
        longitude: Number(lngNum.toFixed(6)),
        safetyScore: overallScore,
        indicatorScores: { ...indicatorScores },
        indicatorDetails: formattedDetails,
        facilities,
        assessmentNotes: assessmentNotes.trim(),
        photographs,
        status: 'pending',
        verificationStatus: 'simulated',
        dataSource: dataSource.trim(),
        lastCheckedAt
      });

      setFeedback({
        type: 'success',
        text: `Lokasi ${created.item.id} (${created.item.name}) berjaya disimpan dan dihantar untuk semakan admin.`
      });
      setName('');
      setAddress('');
      setDataSource('');
      setLastCheckedAt('');
      setAssessmentNotes('');
      setIndicatorDetails(createInitialIndicatorDetails());
      setIndicatorScores(createInitialIndicatorScores());
      setFacilities([]);
      setPhotographs([]);
      setLatitude(String(DEFAULT_COORDS.lat));
      setLongitude(String(DEFAULT_COORDS.lng));
      setStep(0);
    } catch {
      setFeedback({ type: 'error', text: 'Ralat berlaku semasa menyimpan penilaian.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStepAction = () => {
    if (stepActionLockRef.current) return;
    stepActionLockRef.current = true;
    window.setTimeout(() => { stepActionLockRef.current = false; }, 700);

    if (step === 2) {
      void handleSubmit({ preventDefault() {} });
      return;
    }
    setFeedback(null);
    const requiredFields = stepContentRef.current?.querySelectorAll('[required]') || [];
    const missingField = Array.from(requiredFields).find((field) => !field.checkValidity());
    if (missingField) {
      stepActionLockRef.current = false;
      missingField.reportValidity();
      return;
    }
    if (step === 1 && photographs.length < 4) {
      stepActionLockRef.current = false;
      setFeedback({ type: 'error', text: 'Sertakan 4 hingga 6 foto atau bahan visual sebelum meneruskan.' });
      return;
    }
    setStep((value) => value + 1);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Nilai Lokasi Baru</h1>
          <p>
            Rekod penilaian lokasi. Nyatakan sumber dan tarikh pemeriksaan; bahan demonstrasi akan
            kekal berlabel belum disahkan sehingga bukti lapangan disemak.
          </p>
        </div>

        <div
          className="live-score-banner"
          style={{
            backgroundColor: overallTier.bg,
            borderColor: overallTier.border,
            color: overallTier.text
          }}
        >
          <span>Purata 10 Indikator</span>
          <strong>
            {overallScore == null ? 'Belum lengkap' : `${overallScore.toFixed(1)} / 5.0 · ${overallTier.label}`}
          </strong>
        </div>
      </div>

      {feedback && (
        <div className={`alert-banner ${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
          {feedback.type === 'success' && (
            <button type="button" className="alert-action-btn" onClick={onGoToMap}>
              Lihat di Peta
            </button>
          )}
        </div>
      )}

      <div className="assessment-stepper" role="group" aria-label="Langkah penilaian">
        {steps.map((label, index) => (
          <button key={label} type="button" className={step === index ? 'active' : step > index ? 'complete' : ''}
            aria-current={step === index ? 'step' : undefined} disabled={index >= step} onClick={() => setStep(index)}>
            <span>{index + 1}</span>{label}
          </button>
        ))}
      </div>
      <form className="assessment-form-grid assessment-wizard" onSubmit={handleSubmit}>
        <div ref={stepContentRef}>
        <div className="form-column">
          {step === 0 && <>
          <div className="form-card">
            <h2>Maklumat Asas &amp; Lokasi GPS</h2>

            <div className="form-field">
              <label htmlFor="loc-name">Nama Lokasi Hentian *</label>
              <input
                id="loc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: Petronas Taman Maju Kuala Kangsar"
                required
              />
            </div>

            <div className="form-row-two">
              <div className="form-field">
                <label htmlFor="loc-category">Kategori *</label>
                <select
                  id="loc-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <span className="form-field-title">Status pengesahan</span>
                <span className="verif-badge simulated">Belum disahkan: menunggu semakan</span>
                <span className="helper-text">Penyerahan baharu kekal belum disahkan sehingga disemak dalam pengurusan data.</span>
              </div>
            </div>

            <div className="form-row-two">
              <div className="form-field">
                <label htmlFor="loc-source">Sumber maklumat *</label>
                <input
                  id="loc-source"
                  type="text"
                  value={dataSource}
                  onChange={(e) => setDataSource(e.target.value)}
                  placeholder="Contoh: tinjauan tapak, agensi, URL"
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="loc-checked">Tarikh pemeriksaan / semakan *</label>
                <input
                  id="loc-checked"
                  type="date"
                  value={lastCheckedAt}
                  onChange={(e) => setLastCheckedAt(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label>Koordinat GPS (Klik Peta atau Isi Manual)</label>
              <div className="coords-inputs">
                <input
                  type="number"
                  step="0.000001"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="Latitud"
                  aria-label="Latitud"
                />
                <input
                  type="number"
                  step="0.000001"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="Longitud"
                  aria-label="Longitud"
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="loc-address">Alamat Lengkap *</label>
              <textarea
                id="loc-address"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nombor lot, nama jalan, poskod, bandar, negeri"
                required
              />
            </div>

            <div className="mini-map-wrapper">
              <div className="mini-map-caption">
                <MapPin size={14} />
                <span>Klik pada peta atau seret pin biru untuk menetapkan koordinat GPS tepat</span>
              </div>
              <div ref={pickerMapRef} className="leaflet-mini-map" />
            </div>
          </div>
          </>}

          {step === 1 && <>
          <div className="form-card">
            <h2>Kemudahan &amp; Nota Pemerhatian Lapangan</h2>

            <fieldset className="form-field">
              <legend>Kemudahan Tersedia</legend>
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
              <label htmlFor="loc-observation">Nota Pemerhatian Lapangan (Assessment Notes)</label>
              <textarea
                id="loc-observation"
                rows={4}
                value={assessmentNotes}
                onChange={(e) => setAssessmentNotes(e.target.value)}
                placeholder="Ringkaskan pemerhatian persekitaran, pencahayaan malam, kesesakan trafik, atau risiko khusus..."
              />
            </div>
          </div>

          <div className="form-card">
            <div className="card-header-flex">
              <h2>Foto Lapangan ({photographs.length}/6, minimum 4)</h2>
            </div>

            <div className="photo-upload-controls">
              <label className="upload-file-btn">
                <Upload size={16} />
                <span>{uploadingPhoto ? 'Memuat naik...' : 'Muat Naik Fail Gambar'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  disabled={uploadingPhoto || photographs.length >= 6}
                />
              </label>
            </div>

            <div className="form-photo-preview-grid">
              {photographs.map((p, idx) => (
                <div key={`${p.url}-${idx}`} className="form-photo-item">
                  <img src={p.url} alt={p.caption} />
                  <div className="form-photo-meta">
                    <input
                      type="text"
                      aria-label={`Kapsyen foto ${idx + 1}`}
                      value={p.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhotographs((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                        );
                      }}
                    />
                    <button
                      type="button"
                      className="remove-photo-btn"
                      onClick={() => handleRemovePhoto(idx)}
                      title="Buang foto"
                      aria-label={`Buang foto ${idx + 1}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
              {photographs.length === 0 && (
                <div className="empty-photos-hint">
                  <ImageIcon size={24} />
                  <span>Muat naik 4 hingga 6 foto yang diambil di lokasi ini.</span>
                </div>
              )}
            </div>
          </div>
          </>}
        </div>

        <div className="form-column">
          {step === 2 && <>
          <div className="form-card">
            <h2>Penilaian 10 Indikator Persekitaran (Skor 1–5)</h2>
            <p className="helper-text">
              Nilai setiap indikator daripada 1 (rendah) hingga 5 (positif) serta masukkan nota
              pemerhatian lapangan ringkas.
            </p>

            <div className="aspect-sliders-list">
              {INDICATORS_META.map((ind) => {
                const val = indicatorScores[ind.key];
                const indStatus = getIndicatorStatus(val);
                return (
                  <div key={ind.key} className="aspect-input-block">
                    <div className="aspect-input-top">
                      <div className="form-indicator-heading">
                        <span
                          className="indicator-symbol-badge sm"
                          style={{ backgroundColor: indStatus.bg, borderColor: indStatus.border }}
                        >
                          <IndicatorSymbol indicatorKey={ind.key} size={17} color={indStatus.color} />
                        </span>
                        <div>
                          <strong>
                            {ind.code}: {ind.label}
                          </strong>
                          <p>{ind.description}</p>
                        </div>
                      </div>
                      <span
                        className="aspect-score-badge"
                        style={{
                          backgroundColor: indStatus.bg,
                          color: indStatus.text,
                          borderColor: indStatus.border
                        }}
                      >
                        {val == null ? indStatus.label : `${val}/5 • ${indStatus.label}`}
                      </span>
                    </div>

                    <div className="slider-row">
                      <input
                        type="range"
                        aria-label={`${ind.labelMs}, skor 1 hingga 5`}
                        disabled={val == null}
                        min="1"
                        max="5"
                        step="1"
                        value={val ?? 1}
                        onChange={(e) =>
                          setIndicatorScores((prev) => ({
                            ...prev,
                            [ind.key]: Number(e.target.value)
                          }))
                        }
                      />
                      <div className="score-btn-group" role="group" aria-label={`Skor ${ind.labelMs}`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`score-step-btn ${val === n ? 'active' : ''}`}
                            aria-pressed={val === n}
                            aria-label={`${ind.labelMs}: skor ${n} daripada 5`}
                            onClick={() =>
                              setIndicatorScores((prev) => ({ ...prev, [ind.key]: n }))
                            }
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="indicator-note-label" htmlFor={`note-${ind.key}`}>
                      Catatan lapangan: {ind.labelMs}
                    </label>
                    <textarea
                      id={`note-${ind.key}`}
                      rows={2}
                      value={indicatorDetails[ind.key]}
                      onChange={(e) =>
                        setIndicatorDetails((prev) => ({ ...prev, [ind.key]: e.target.value }))
                      }
                      placeholder={`Catatan lapangan bagi ${ind.labelMs}...`}
                    />
                  </div>
                );
              })}
            </div>

          </div>
          </>}
        </div>
        </div>
        <div className="assessment-step-actions">
          <button type="button" className="btn-secondary-sm" disabled={step === 0 || submitting} onClick={() => setStep((value) => value - 1)}>Kembali</button>
          <button type="button" className="btn-primary-lg" onClick={handleStepAction} disabled={submitting}>
            {step < 2 ? 'Teruskan' : <><Save size={18} />{submitting ? 'Menyimpan Penilaian…' : 'Hantar untuk Semakan'}</>}
          </button>
        </div>
      </form>
    </div>
  );
}
