import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Database,
  Search,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  Eye,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Download,
  QrCode,
  Copy,
  Check,
  Share2,
  X
} from 'lucide-react';
import { INDICATORS_META, getSafetyTier, getVerificationMeta, hasValidScore } from '../utils/safety';
import { ICON_BANDS, computeIconBasedSafety } from '../config/safetySymbols';
import EditLocationModal from './EditLocationModal';
import { useDialog } from '../hooks/useDialog';

const hasCoordinates = (loc) => hasValidScore(loc.latitude) && hasValidScore(loc.longitude);

function escapeCsvCell(value) {
  const raw = String(value ?? '');
  const safe = /^[\s]*[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function AdminDashboard({
  locations,
  storageMode,
  onSeedDatabase,
  onToggleStatus,
  onUpdateLocation,
  onDeleteLocation,
  onInspectLocation,
  conditionReports = [],
  onReviewConditionReport,
  onOpenBreakdown,
  onSignOut
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingLocation, setEditingLocation] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [seedError, setSeedError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [shareUrl, setShareUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://safespot-kualakangsar.web.app'
  );
  const [qrSvg, setQrSvg] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const qrDialogRef = useRef(null);
  useDialog(qrDialogRef, () => setShowQrModal(false), showQrModal);

  useEffect(() => {
    if (!showQrModal || !shareUrl.trim()) return;
    QRCode.toString(shareUrl.trim(), {
      type: 'svg',
      width: 220,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => setQrSvg(''));
  }, [showQrModal, shareUrl]);

  const kpis = useMemo(() => {
    const total = locations.length;
    const scored = locations.filter((location) => hasValidScore(location.safetyScore));
    const avg = scored.length
      ? scored.reduce((sum, location) => sum + Number(location.safetyScore), 0) / scored.length
      : null;
    const pending = locations.filter((l) => l.status === 'pending').length;
    const bands = locations.reduce((acc, l) => {
      const key = computeIconBasedSafety(l).key;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return { total, avg, pending, bands };
  }, [locations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((loc) => {
      const matchesQ =
        !q ||
        loc.id.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        loc.category.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || loc.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [locations, search, statusFilter]);

  // Every admin write reports its failure instead of failing silently.
  const runAction = async (action) => {
    setActionError('');
    try {
      await action();
    } catch (error) {
      setActionError(error?.message || 'Tindakan gagal. Cuba lagi.');
    }
  };

  const handleSeedClick = async () => {
    if (!window.confirm('Ganti rekod asal (L01 hingga L08) dengan data dalam kod? Suntingan admin pada rekod ini akan hilang.')) return;
    setSeeding(true);
    setSeedMessage('');
    setSeedError(false);
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 10000)
      );
      const result = await Promise.race([onSeedDatabase(), timeoutPromise]);
      setSeedMessage(
        result.mode === 'firestore'
          ? `Berjaya menyegerakkan ${result.count} lokasi Kuala Kangsar ke Cloud Firestore.`
          : `Berjaya memulihkan ${result.count} lokasi Kuala Kangsar dalam mod tempatan.`
      );
    } catch (err) {
      console.error('Seed Firestore Error:', err);
      setSeedError(true);
      setSeedMessage(
        err?.message === 'timeout'
          ? 'Proses seed melebihi masa (timeout 10s). Semak sambungan Firestore, App Check, atau Security Rules.'
          : `Gagal melaksanakan proses seed pangkalan data: ${err?.code || err?.message || 'Ralat tidak diketahui'}`
      );
    } finally {
      setSeeding(false);
    }
  };

  const downloadBlob = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportArcGisBundle = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const headers = [
      'Location ID',
      'Location Name',
      'Category',
      'Verification Status',
      'Data Source',
      'Last Checked At',
      'Last Updated At',
      'Address',
      'Latitude',
      'Longitude',
      'Safety Score',
      ...INDICATORS_META.map((ind) => ind.csvHeader),
      'Assessment Notes'
    ];

    const rows = locations.map((loc) => [
      loc.id,
      loc.name,
      loc.category,
      getVerificationMeta(loc.verificationStatus).label,
      loc.dataSource || '',
      loc.lastCheckedAt || '',
      loc.lastUpdatedAt || '',
      loc.address,
      loc.latitude,
      loc.longitude,
      loc.safetyScore ?? '',
      ...INDICATORS_META.map((ind) => loc.indicatorScores?.[ind.key] ?? ''),
      loc.assessmentNotes || ''
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

    const geojson = {
      type: 'FeatureCollection',
      name: 'SAFESPOT_Kuala_Kangsar_15_Locations',
      features: locations.map((loc) => ({
        type: 'Feature',
        // Records without coordinates export with no geometry instead of landing at 0,0.
        geometry: hasCoordinates(loc)
          ? { type: 'Point', coordinates: [Number(loc.longitude), Number(loc.latitude)] }
          : null,
        properties: {
          id: loc.id,
          name: loc.name,
          category: loc.category,
          verificationStatus: loc.verificationStatus || 'simulated',
          verificationLabel: getVerificationMeta(loc.verificationStatus).label,
          dataSource: loc.dataSource || '',
          lastCheckedAt: loc.lastCheckedAt || '',
          lastUpdatedAt: loc.lastUpdatedAt || '',
          address: loc.address,
          latitude: hasCoordinates(loc) ? Number(loc.latitude) : null,
          longitude: hasCoordinates(loc) ? Number(loc.longitude) : null,
          safetyScore: loc.safetyScore ?? null,
          safetyTier: getSafetyTier(loc.safetyScore).label,
          lighting: loc.indicatorScores?.lighting ?? null,
          visibility: loc.indicatorScores?.visibility ?? null,
          accessibility: loc.indicatorScores?.accessibility ?? null,
          facilitiesScore: loc.indicatorScores?.facilities ?? null,
          landscapeCondition: loc.indicatorScores?.landscapeCondition ?? null,
          shelter: loc.indicatorScores?.shelter ?? null,
          trafficSafety: loc.indicatorScores?.trafficSafety ?? null,
          signage: loc.indicatorScores?.signage ?? null,
          emergencyAccessibility: loc.indicatorScores?.emergencyAccessibility ?? null,
          humanPresence: loc.indicatorScores?.humanPresence ?? null,
          facilitiesList: (loc.facilities || []).join('; '),
          assessmentNotes: loc.assessmentNotes || '',
          status: loc.status
        }
      }))
    };

    downloadBlob(
      JSON.stringify(geojson, null, 2),
      `safespot-arcgis-${dateStamp}.geojson`,
      'application/geo+json;charset=utf-8;'
    );
    setTimeout(() => {
      downloadBlob(
        csvContent,
        `safespot-arcgis-${dateStamp}.csv`,
        'text/csv;charset=utf-8;'
      );
    }, 180);
  };

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `Teroka platform SAFESPOT (Kuala Kangsar) untuk menyemak 10 indikator persekitaran lokasi hentian sebelum berhenti: ${shareUrl}`
  )}`;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Admin &amp; Pengurusan Data</h1>
          <p>
            Urus rekod lokasi Kuala Kangsar, semak penilaian dan laporan keadaan, eksport data CSV/Excel
            mengikut skema Bahagian B, dan kongsi pautan QR awam.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn-primary-sm"
            onClick={handleExportArcGisBundle}
            title="Eksport GeoJSON & CSV (sedia untuk ArcGIS Online)"
          >
            <Download size={16} />
            <span>Eksport GeoJSON &amp; CSV</span>
          </button>

          <button type="button" className="btn-secondary-sm" onClick={() => setShowQrModal(true)}>
            <QrCode size={16} />
            <span>Kongsi &amp; Kod QR</span>
          </button>

          <button
            type="button"
            className="btn-secondary-sm seed-btn"
            onClick={handleSeedClick}
            disabled={seeding}
            title="Tulis semula 8 lokasi asal (L01 hingga L08) dari kod ke Cloud Firestore"
          >
            <Database size={16} />
            <span>{seeding ? 'Sedang menyegerak...' : 'Pulihkan 8 Lokasi Asal'}</span>
          </button>

          {onSignOut && (
            <button type="button" className="btn-secondary-sm" onClick={onSignOut}>
              Log keluar
            </button>
          )}
        </div>
      </div>

      {seedMessage && (
        <div className={`alert-banner ${seedError ? 'error' : 'success'}`} role={seedError ? 'alert' : 'status'}>
          {seedError ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
          <span>
            {seedMessage} ({storageMode === 'firestore' ? 'Firestore Live' : 'Local Fallback'})
          </span>
        </div>
      )}

      {actionError && (
        <div className="alert-banner error" role="alert">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <MapPin size={20} />
          </div>
          <div>
            <div className="kpi-label">Jumlah Lokasi</div>
            <div className="kpi-value">{kpis.total}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon indigo">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="kpi-label">Purata Skor 10 Indikator</div>
            <div className="kpi-value">
              {kpis.avg === null ? 'Belum dinilai' : `${kpis.avg.toFixed(2)} / 5.0`}
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon slate">
            <AlertTriangle size={20} />
          </div>
          <div>
            <div className="kpi-label">Pecahan Ikon Keselamatan</div>
            <div className="kpi-breakdown kpi-breakdown--bands">
              {ICON_BANDS.map((band) => (
                <span key={band.key}>
                  <i style={{ backgroundColor: band.color }} aria-hidden="true" />
                  {kpis.bands[band.key] || 0} {band.shortLabel.toLowerCase()}
                </span>
              ))}
              <span>
                <i className="kpi-dot--legacy" aria-hidden="true" />
                {kpis.bands.legacy || 0} skor lama
              </span>
              <span>
                <i style={{ backgroundColor: '#64748b' }} aria-hidden="true" />
                {kpis.bands.unknown || 0} belum dinilai
              </span>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon amber">
            <Clock size={20} />
          </div>
          <div>
            <div className="kpi-label">Menunggu Semakan</div>
            <div className="kpi-value">{kpis.pending}</div>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <div className="table-search-field">
            <label className="search-label" htmlFor="admin-location-search">
              Cari lokasi
            </label>
            <div className="search-box">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                id="admin-location-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ID, nama, kategori atau alamat"
              />
            </div>
          </div>

          <div className="status-filter-pills">
            <button
              type="button"
              className={`tier-chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Semua ({locations.length})
            </button>
            <button
              type="button"
              className={`tier-chip ${statusFilter === 'approved' ? 'active' : ''}`}
              onClick={() => setStatusFilter('approved')}
            >
              Disahkan ({locations.length - kpis.pending})
            </button>
            <button
              type="button"
              className={`tier-chip ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              Menunggu ({kpis.pending})
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Lokasi &amp; Alamat</th>
                <th>Kategori</th>
                <th>Pengesahan Data</th>
                <th>Skor</th>
                <th>Status</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((loc) => {
                const tier = getSafetyTier(loc.safetyScore);
                const safety = computeIconBasedSafety(loc);
                const verif = getVerificationMeta(loc.verificationStatus);
                return (
                  <tr key={loc.id}>
                    <td>
                      <span className="loc-id-badge">{loc.id}</span>
                    </td>
                    <td>
                      <div className="table-loc-name">{loc.name}</div>
                      <div className="table-loc-addr">{loc.address}</div>
                    </td>
                    <td>
                      <span className="loc-category-tag">{loc.category}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`verif-toggle-btn verif-toggle-btn--quiet ${verif.key}`}
                        disabled={
                          loc.verificationStatus !== 'verified' &&
                          (!loc.dataSource?.trim() ||
                            !loc.lastCheckedAt ||
                            loc.assessmentStatus !== 'scored')
                        }
                        onClick={() =>
                          runAction(() =>
                            onUpdateLocation(loc.id, {
                              verificationStatus:
                                loc.verificationStatus === 'verified' ? 'simulated' : 'verified'
                            })
                          )
                        }
                        title={
                          loc.verificationStatus === 'verified'
                            ? 'Tukar kepada belum disahkan'
                            : loc.assessmentStatus === 'scored' &&
                              loc.dataSource?.trim() &&
                              loc.lastCheckedAt
                              ? 'Sahkan selepas menyemak skor, sumber dan tarikh pemeriksaan'
                              : 'Lengkapkan 10 skor, sumber dan tarikh pemeriksaan dalam Sunting Lokasi dahulu'
                        }
                      >
                        {verif.shortLabel}
                      </button>
                    </td>
                    <td>
                      <span
                        className="score-pill"
                        style={{
                          backgroundColor: tier.bg,
                          color: tier.text,
                          borderColor: tier.border
                        }}
                      >
                        {hasValidScore(loc.safetyScore)
                          ? `${Number(loc.safetyScore).toFixed(1)} · ${tier.label}`
                          : tier.label}
                      </span>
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
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`status-toggle-btn ${loc.status === 'approved' ? 'approved' : 'pending'}`}
                        onClick={() =>
                          runAction(() => onToggleStatus(loc, loc.status === 'approved' ? 'pending' : 'approved'))
                        }
                        title="Klik untuk tukar status"
                      >
                        {loc.status === 'approved' ? (
                          <>
                            <CheckCircle2 size={13} /> Diluluskan
                          </>
                        ) : (
                          <>
                            <Clock size={13} /> Menunggu
                          </>
                        )}
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="icon-action-btn"
                          title="Lihat profil 10 indikator"
                          aria-label={`Lihat profil ${loc.name}`}
                          onClick={() => onInspectLocation(loc)}
                        >
                          <Eye size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn"
                          title="Sunting lokasi"
                          aria-label={`Sunting ${loc.name}`}
                          onClick={() => setEditingLocation(loc)}
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn danger"
                          title="Padam lokasi"
                          aria-label={`Padam ${loc.name}`}
                          onClick={() => {
                            if (window.confirm(`Padam lokasi ${loc.id} (${loc.name})?`)) {
                              runAction(() => onDeleteLocation(loc.id));
                            }
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-table-cell">
                    <ShieldAlert size={20} /> Tiada rekod lokasi sepadan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <section className="condition-reports-admin table-card">
        <div className="table-toolbar">
          <div>
            <h2>Laporan perubahan keadaan</h2>
            <p className="helper-text">
              Laporan yang diterima atau ditolak direkodkan dengan status semakan. Profil lokasi perlu
              dikemas kini secara berasingan.
            </p>
          </div>
          <span className="count-pill">
            {conditionReports.filter((report) => report.status === 'pending').length} menunggu
          </span>
        </div>
        <div className="condition-reports-list">
          {conditionReports.length === 0 ? (
            <p className="helper-text">Belum ada laporan keadaan.</p>
          ) : (
            conditionReports.map((report) => (
              <article key={report.id} className="condition-report-row">
                <div>
                  <div className="condition-report-meta">
                    <strong>
                      {report.locationId} · {report.locationName}
                    </strong>
                    <span
                      className={`status-tag ${report.status === 'pending' ? 'pending' : 'approved'}`}
                    >
                      {report.status === 'pending'
                        ? 'Menunggu semakan'
                        : report.status === 'accepted'
                          ? 'Disemak / diterima'
                          : 'Disemak / ditolak'}
                    </span>
                  </div>
                  <p>{report.details}</p>
                  <small>
                    {{
                      access: 'Akses / halangan',
                      flood: 'Banjir / cuaca',
                      operations: 'Operasi premis',
                      other: 'Lain-lain'
                    }[report.reportType] || 'Lain-lain'}{' '}
                    · Dihantar{' '}
                    {report.submittedAt
                      ? new Date(report.submittedAt).toLocaleString('ms-MY')
                      : 'tarikh tidak direkodkan'}
                  </small>
                </div>
                {report.status === 'pending' && onReviewConditionReport && (
                  <div className="condition-report-actions">
                    <button
                      type="button"
                      className="btn-secondary-sm"
                      onClick={() => runAction(() => onReviewConditionReport(report.id, 'rejected'))}
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      className="btn-primary-sm"
                      onClick={() => runAction(() => onReviewConditionReport(report.id, 'accepted'))}
                    >
                      Terima selepas pengesahan
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>

      {editingLocation && (
        <EditLocationModal
          location={editingLocation}
          onClose={() => setEditingLocation(null)}
          onSave={onUpdateLocation}
        />
      )}

      {showQrModal && (
        createPortal(<div data-ss-qr-overlay="true" className="modal-backdrop" onClick={() => setShowQrModal(false)}>
          <div
            ref={qrDialogRef}
            className="modal-panel qr-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-modal-title"
          >
            <div className="modal-header">
              <h3 id="qr-modal-title">Kongsi Platform &amp; Kod QR Poster</h3>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setShowQrModal(false)}
                aria-label="Tutup"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="modal-body qr-modal-body">
              <p className="helper-text">
                Imbas kod QR ini atau salin pautan awam SAFESPOT untuk hebahan melalui poster dan
                WhatsApp.
              </p>

              <div className="qr-svg-frame" dangerouslySetInnerHTML={{ __html: qrSvg }} />

              <div className="form-field">
                <label htmlFor="share-url-input">Pautan Awam Aplikasi</label>
                <div className="share-url-row">
                  <input
                    id="share-url-input"
                    type="url"
                    value={shareUrl}
                    onChange={(e) => setShareUrl(e.target.value)}
                  />
                  <button type="button" className="btn-secondary-sm" onClick={handleCopyShareUrl}>
                    {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedUrl ? 'Disalin' : 'Salin'}</span>
                  </button>
                </div>
              </div>

              <div className="qr-share-actions">
                <a
                  href={whatsappShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-sm whatsapp-btn"
                >
                  <Share2 size={15} />
                  <span>Kongsi ke WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}