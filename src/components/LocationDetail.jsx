import { useEffect, useRef, useState } from 'react';
import {
  X,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Shield,
  Columns2,
  AlertTriangle,
  Send
} from 'lucide-react';
import { computeIconBasedSafety } from '../config/safetySymbols';
import { INDICATORS_META, getIndicatorStatus, getSafetyTier, getVerificationMeta, hasValidScore } from '../utils/safety';
import { useDialog } from '../hooks/useDialog';
import IndicatorSymbol from './IndicatorSymbol';
import DisclaimerBanner from './DisclaimerBanner';


export default function LocationDetail({ location, onClose, isCompared, onToggleCompare, onSubmitConditionReport, onOpenBreakdown }) {
  const drawerRef = useRef(null);
  const lightboxRef = useRef(null);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportType, setReportType] = useState('access');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMessage, setReportMessage] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useDialog(drawerRef, onClose);
  useDialog(lightboxRef, () => setLightboxIndex(null), lightboxIndex !== null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!location) return null;

  const hasScore = hasValidScore(location.safetyScore);
  const tier = getSafetyTier(location.safetyScore);
  const safety = computeIconBasedSafety(location);
  const verif = getVerificationMeta(location.verificationStatus);
  const photos = location.photographs || [];
  const hasCoordinates =
    location.latitude !== null &&
    location.latitude !== undefined &&
    location.latitude !== '' &&
    location.longitude !== null &&
    location.longitude !== undefined &&
    location.longitude !== '' &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude));
  const coordsText = hasCoordinates
    ? `${Number(location.latitude).toFixed(6)}, ${Number(location.longitude).toFixed(6)}`
    : 'Belum dibekalkan';
  const googleMapsUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      setCopiedCoords(false);
    }
  };

  const handleSubmitReport = async (event) => {
    event.preventDefault();
    if (!reportDetails.trim() || !onSubmitConditionReport) return;
    setSubmittingReport(true);
    try {
      await onSubmitConditionReport({
        locationId: location.id,
        locationName: location.name,
        reportType,
        details: reportDetails.trim()
      });
      setReportDetails('');
      setShowReportForm(false);
      setReportMessage('Laporan dihantar untuk semakan. Ia belum mengubah status lokasi.');
    } catch {
      setReportMessage('Laporan tidak dapat dihantar. Sila cuba lagi.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const filteredIndicators = INDICATORS_META.filter((ind) => {
    if (statusFilter === 'all') return true;
    const score = location.indicatorScores?.[ind.key];
    return getIndicatorStatus(score).key === statusFilter;
  });

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        ref={drawerRef}
        className="detail-drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-detail-title"
        tabIndex={-1}
      >
        <div className="drawer-header">
          <div className="drawer-header-meta">
            <span className="loc-id-badge lg">{location.id}</span>
            <span className="loc-category-tag">{location.category}</span>
            <span className={`verif-badge verif-badge--quiet ${verif.key}`}>{verif.label}</span>
            <span className={`status-tag ${location.status === 'approved' ? 'approved' : 'pending'}`}>
              {location.status === 'approved' ? 'Diluluskan' : 'Menunggu Semakan'}
            </span>
          </div>
          <div className="drawer-header-actions">
            {onToggleCompare && (
              <button
                type="button"
                className={`compare-toggle-btn ${isCompared ? 'active' : ''}`}
                onClick={() => onToggleCompare(location.id)}
              >
                {isCompared ? <Check size={14} /> : <Columns2 size={14} />}
                <span>{isCompared ? 'Dalam Bandingan' : 'Banding'}</span>
              </button>
            )}
            <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Tutup">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <DisclaimerBanner />

          <div className="detail-hero">
            <div className="detail-title-col">
              <h2 id="location-detail-title">{location.name}</h2>
              <p className="detail-address">
                <MapPin size={15} />
                <span>{location.address}</span>
              </p>

              <div className="coords-bar">
                <span className="coords-text">GPS: {coordsText}</span>
                {hasCoordinates && (
                  <>
                    <button type="button" className="coords-action-btn" onClick={handleCopyCoords}>
                      {copiedCoords ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedCoords ? 'Disalin' : 'Salin'}</span>
                    </button>
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="coords-action-btn link"
                    >
                      <ExternalLink size={13} />
                      <span>Google Maps</span>
                    </a>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              className="overall-score-card overall-score-card--action"
              style={{
                backgroundColor: safety.bg,
                borderColor: safety.border,
                color: safety.text
              }}
              onClick={() => onOpenBreakdown?.(location)}
              aria-label={`Lihat pecahan ikon keselamatan: ${safety.label}, ${safety.ratioLabel}`}
            >
              <div>
                <div className="score-card-label">
                  {safety.source === 'icon_count' ? 'Ikon keselamatan dipenuhi' : 'Purata indikator persekitaran'}
                </div>
                <div className={`score-card-value ${safety.source === 'none' ? 'score-card-value--empty' : ''}`}>
                  {safety.source === 'icon_count' ? (
                    <>
                      {safety.count}
                      <span>/{safety.total} ikon</span>
                    </>
                  ) : hasScore ? (
                    <>
                      {Number(location.safetyScore).toFixed(1)}
                      <span>/5.0</span>
                    </>
                  ) : (
                    'Belum dinilai'
                  )}
                </div>
                <div className="score-card-source">{safety.sourceNote}</div>
              </div>
              <div className="score-card-side">
                {safety.source !== 'none' && (
                  <span className="score-card-tier" style={{ backgroundColor: safety.color }}>
                    {safety.source === 'icon_count' ? safety.label : tier.label}
                  </span>
                )}
                <span className="score-card-link">
                  Pecahan ikon <ChevronRight size={14} aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>

          <section className="detail-section data-provenance-card" aria-label="Sumber dan kesegaran data">
            <div className="section-heading">
              <ClipboardList size={17} />
              <h3>Sumber dan status maklumat</h3>
            </div>
            <div className="data-provenance-grid">
              <div><strong>Status pengesahan</strong><span>{verif.label}</span></div>
              <div><strong>Tarikh pemeriksaan</strong><span>{location.lastCheckedAt ? new Date(location.lastCheckedAt).toLocaleDateString('ms-MY') : 'Belum direkodkan'}</span></div>
              <div><strong>Sumber</strong><span>{location.dataSource || 'Belum direkodkan'}</span></div>
              <div><strong>Perubahan terakhir</strong><span>{location.lastUpdatedAt ? new Date(location.lastUpdatedAt).toLocaleDateString('ms-MY') : 'Belum direkodkan'}</span></div>
            </div>
            {location.verificationStatus !== 'verified' && (
              <p className="helper-text">Skor ini merumuskan indikator persekitaran yang dilaporkan. Ia bukan kebarangkalian keselamatan atau keadaan masa nyata.</p>
            )}
          </section>

          {onSubmitConditionReport && (
            <section className="detail-section condition-report-card">
              <div className="condition-report-heading">
                <div className="section-heading">
                  <AlertTriangle size={17} />
                  <h3>Laporkan perubahan keadaan</h3>
                </div>
                <button type="button" className="btn-secondary-sm" onClick={() => setShowReportForm((open) => !open)}>
                  {showReportForm ? 'Tutup borang' : 'Hantar laporan'}
                </button>
              </div>
              <p className="helper-text">Laporan akan disemak sebelum sebarang maklumat lokasi dikemas kini. Ini bukan saluran kecemasan.</p>
              {reportMessage && <p className="report-message" role="status">{reportMessage}</p>}
              {showReportForm && (
                <form className="condition-report-form" onSubmit={handleSubmitReport}>
                  <label htmlFor="condition-report-type">Jenis perubahan</label>
                  <select id="condition-report-type" value={reportType} onChange={(event) => setReportType(event.target.value)}>
                    <option value="access">Akses / halangan</option>
                    <option value="flood">Banjir / cuaca</option>
                    <option value="operations">Premis atau kemudahan tutup</option>
                    <option value="other">Lain-lain perubahan</option>
                  </select>
                  <label htmlFor="condition-report-details">Butiran yang diperhatikan</label>
                  <textarea id="condition-report-details" rows={3} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} required maxLength={1000} placeholder="Nyatakan apa yang berubah dan bila diperhatikan. Jangan masukkan maklumat peribadi." />
                  <button type="submit" className="btn-primary-sm" disabled={submittingReport || !reportDetails.trim()}>
                    <Send size={14} /> {submittingReport ? 'Menghantar…' : 'Hantar untuk semakan'}
                  </button>
                </form>
              )}
            </section>
          )}

          <section className="detail-section">
            <div className="section-heading">
              <Camera size={17} />
              <h3>Galeri Foto Lapangan ({photos.length})</h3>
            </div>
            {photos.length === 0 ? (
              <p className="helper-text">Tiada foto lokasi disertakan. Bahan ilustrasi prototaip tidak digunakan sebagai bukti lapangan.</p>
            ) : (
              <div className="photo-grid">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo.url}-${idx}`}
                    type="button"
                    className="photo-thumb-card"
                    onClick={() => setLightboxIndex(idx)}
                  >
                    <img src={photo.url} alt={photo.caption || `${location.name} ${idx + 1}`} />
                    <div className="photo-caption">{photo.caption || `Foto ${idx + 1}`}</div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="detail-section">
            <div className="section-heading-row">
              <div className="section-heading">
                <Shield size={17} />
                <h3>Profil 10 Indikator Persekitaran</h3>
              </div>
              <div className="aspect-tabs">
                <button
                  type="button"
                  className={`aspect-tab-btn ${statusFilter === 'all' ? 'active' : ''}`}
                  aria-pressed={statusFilter === 'all'}
                  onClick={() => setStatusFilter('all')}
                >
                  Semua (10)
                </button>
                <button
                  type="button"
                  className={`aspect-tab-btn ${statusFilter === 'good' ? 'active' : ''}`}
                  aria-pressed={statusFilter === 'good'}
                  onClick={() => setStatusFilter('good')}
                >
                  Positif
                </button>
                <button
                  type="button"
                  className={`aspect-tab-btn ${statusFilter === 'moderate' ? 'active' : ''}`}
                  aria-pressed={statusFilter === 'moderate'}
                  onClick={() => setStatusFilter('moderate')}
                >
                  Perlu perhatian
                </button>
                <button
                  type="button"
                  className={`aspect-tab-btn ${statusFilter === 'risk' ? 'active' : ''}`}
                  aria-pressed={statusFilter === 'risk'}
                  onClick={() => setStatusFilter('risk')}
                >
                  Indikator rendah
                </button>
              </div>
            </div>

            <div className="indicators-profile-grid">
              {filteredIndicators.map((ind) => {
                const score = location.indicatorScores?.[ind.key];
                const indStatus = getIndicatorStatus(score);
                const note = location.indicatorDetails?.[ind.key] || ind.description;

                return (
                  <div key={ind.key} className="indicator-profile-card">
                    <div className="indicator-card-top">
                      <div className="indicator-symbol-badge" style={{ backgroundColor: indStatus.bg, borderColor: indStatus.border }}>
                        <IndicatorSymbol indicatorKey={ind.key} size={20} color={indStatus.color} />
                      </div>
                      <div className="indicator-title-col">
                        <span className="indicator-code">{ind.code}</span>
                        <h4>{ind.labelMs}</h4>
                        <span className="indicator-en">{ind.labelEn}</span>
                      </div>
                      <div className="indicator-score-col">
                        <span
                          className="aspect-score-badge"
                          style={{
                            backgroundColor: indStatus.bg,
                            color: indStatus.text,
                            borderColor: indStatus.border
                          }}
                        >
                          {hasValidScore(score) ? `${score}/5 · ${indStatus.label}` : indStatus.label}
                        </span>
                      </div>
                    </div>
                    <p className="indicator-note">{note}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="detail-section two-col-detail">
            <div className="info-box">
              <div className="section-heading">
                <h3>Kemudahan Disediakan</h3>
              </div>
              {location.facilities?.length ? (
                <div className="facilities-chips">
                  {location.facilities.map((fac) => (
                    <span key={fac} className="facility-chip">
                      {fac}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="helper-text">Tiada kemudahan direkodkan untuk lokasi ini.</p>
              )}
            </div>

            <div className="info-box observation-box">
              <div className="section-heading">
                <ClipboardList size={17} />
                <h3>Nota Pemerhatian Lapangan</h3>
              </div>
              <p className="observation-text">{location.assessmentNotes || 'Tiada nota pemerhatian direkodkan.'}</p>
            </div>
          </section>
        </div>
      </aside>

      {lightboxIndex !== null && photos[lightboxIndex] && (
        <div
          className="lightbox-overlay"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxIndex(null);
          }}
        >
          <div
            ref={lightboxRef}
            className="lightbox-content"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Pratonton foto"
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setLightboxIndex(null)}
              aria-label="Tutup pratonton"
            >
              <X size={22} />
            </button>

            <img
              src={photos[lightboxIndex].url}
              alt={photos[lightboxIndex].caption || 'Pratonton foto'}
            />

            <div className="lightbox-footer">
              <span>
                {lightboxIndex + 1} / {photos.length} · {photos[lightboxIndex].caption}
              </span>
              <div className="lightbox-nav">
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() =>
                    setLightboxIndex((prev) => (prev - 1 + photos.length) % photos.length)
                  }
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Foto seterusnya"
                  onClick={() => setLightboxIndex((prev) => (prev + 1) % photos.length)}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}