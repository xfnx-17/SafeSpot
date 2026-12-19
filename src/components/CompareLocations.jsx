import { Columns2, Plus, X, MapPin, Eye } from 'lucide-react';
import { INDICATORS_META, getIndicatorStatus, getSafetyTier, getVerificationMeta, hasValidScore } from '../utils/safety';
import IndicatorSymbol from './IndicatorSymbol';
import DisclaimerBanner from './DisclaimerBanner';
import { computeIconBasedSafety } from '../config/safetySymbols';


export default function CompareLocations({
  locations,
  compareIds,
  onSetCompareIds,
  onInspectLocation,
  onOpenBreakdown
}) {
  const selectedLocations = compareIds
    .map((id) => locations.find((l) => l.id === id))
    .filter(Boolean)
    .slice(0, 3);

  const availableToAdd = locations.filter((l) => !compareIds.includes(l.id));

  // Slots are indexed by the columns on screen, not by the raw ID list.
  const handleReplaceSlot = (slotIndex, nextId) => {
    if (!nextId) return;
    const copy = selectedLocations.map((loc) => loc.id);
    copy[slotIndex] = nextId;
    const unique = Array.from(new Set(copy)).slice(0, 3);
    onSetCompareIds(unique);
  };

  const handleAddSlot = (nextId) => {
    const shown = selectedLocations.map((loc) => loc.id);
    if (!nextId || shown.includes(nextId) || shown.length >= 3) return;
    onSetCompareIds([...shown, nextId]);
  };

  const handleRemoveSlot = (id) => {
    onSetCompareIds(compareIds.filter((item) => item !== id));
  };

  const addOptionLabel =
    selectedLocations.length === 2 ? 'Tambah lokasi ke-3...' : 'Tambah lokasi...';

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Banding Lokasi (Sokongan Keputusan Pemandu)</h1>
          <p>
            Bandingkan 2 hingga 3 lokasi hentian secara bersebelahan merangkumi skor purata,
            kemudahan, foto lapangan, dan kesemua 10 indikator persekitaran sebelum membuat
            keputusan berhenti.
          </p>
        </div>

        <div className="compare-slot-controls">
          {selectedLocations.length < 3 && availableToAdd.length > 0 && (
            <div className="add-compare-select">
              <Plus size={15} />
              <select
                value=""
                onChange={(e) => handleAddSlot(e.target.value)}
                aria-label="Tambah lokasi untuk dibandingkan"
              >
                <option value="">{addOptionLabel}</option>
                {availableToAdd.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.id}: {loc.name} ({hasValidScore(loc.safetyScore) ? Number(loc.safetyScore).toFixed(1) : 'Belum dinilai'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <DisclaimerBanner />

      {selectedLocations.length < 2 ? (
        <div className="compare-empty-card">
          <Columns2 size={34} aria-hidden="true" />
          <h2>Pilih Sekurang-kurangnya 2 Lokasi untuk Perbandingan</h2>
          <p>
            Gunakan butang &ldquo;Banding&rdquo; pada Peta Interaktif atau pilih dua lokasi di
            bawah untuk memulakan matriks perbandingan.
          </p>
          <div className="compare-quick-picks">
            {locations.slice(0, 6).map((loc) => (
              <button
                key={loc.id}
                type="button"
                className="btn-secondary-sm"
                onClick={() => handleAddSlot(loc.id)}
              >
                <Plus size={14} /> {loc.id}: {loc.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="compare-matrix-card">
          <div className="table-scroll">
            <table className="compare-table">
              <thead>
                <tr>
                  <th className="compare-feature-col">Indikator &amp; Kriteria</th>
                  {selectedLocations.map((loc, idx) => {
                    const tier = getSafetyTier(loc.safetyScore);
                    const verif = getVerificationMeta(loc.verificationStatus);
                    const thumb = loc.photographs?.[0]?.url;
                    return (
                      <th key={loc.id} className="compare-loc-col">
                        <div className="compare-col-header">
                          <div className="compare-col-top">
                            <select
                              value={loc.id}
                              onChange={(e) => handleReplaceSlot(idx, e.target.value)}
                              aria-label={`Tukar lokasi lajur ${idx + 1}`}
                            >
                              {locations.map((opt) => (
                                <option
                                  key={opt.id}
                                  value={opt.id}
                                  disabled={compareIds.includes(opt.id) && opt.id !== loc.id}
                                >
                                  {opt.id}: {opt.name}
                                </option>
                              ))}
                            </select>
                            {selectedLocations.length > 2 && (
                              <button
                                type="button"
                                className="remove-compare-btn"
                                onClick={() => handleRemoveSlot(loc.id)}
                                title="Buang daripada perbandingan"
                                aria-label={`Buang ${loc.name} daripada perbandingan`}
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>

                          {thumb && (
                            <img src={thumb} alt={loc.name} className="compare-thumb" />
                          )}

                          <div className="compare-loc-meta">
                            <span className="loc-category-tag">{loc.category}</span>
                            <span className={`verif-badge verif-badge--quiet sm ${verif.key}`}>{verif.shortLabel}</span>                            <span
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
                          </div>

                          <div className="compare-loc-addr">
                            <MapPin size={13} /> {loc.address}
                          </div>
                          <div className="compare-loc-addr">
                            {verif.label} · Pemeriksaan: {loc.lastCheckedAt ? new Date(loc.lastCheckedAt).toLocaleDateString('ms-MY') : 'Belum direkodkan'} · Sumber: {loc.dataSource || 'Belum direkodkan'}
                          </div>

                          <button
                            type="button"
                            className="btn-ghost-sm compare-inspect-btn"
                            onClick={() => onInspectLocation(loc)}
                          >
                            <Eye size={14} /> Profil Penuh &amp; Foto
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                <tr className="compare-summary-row">
                  <td>
                    <strong>Ikon keselamatan</strong>
                  </td>
                  {selectedLocations.map((loc) => {
                    const safety = computeIconBasedSafety(loc);
                    return (
                      <td key={loc.id}>
                        <button
                          type="button"
                          className="icon-ratio-btn icon-ratio-btn--wide"
                          style={{ '--ratio-color': safety.color }}
                          aria-label={`Pecahan ikon keselamatan ${loc.name}: ${safety.ratioLabel}`}
                          onClick={() => onOpenBreakdown?.(loc)}
                        >
                          <i aria-hidden="true" />
                          <span>{safety.ratioLabel}</span>
                          <small>{safety.source === 'icon_count' ? safety.label : safety.source === 'legacy_score' ? 'Belum dipetakan' : 'Tiada data'}</small>
                        </button>
                      </td>
                    );
                  })}
                </tr>

                <tr className="compare-summary-row">
                  <td>
                    <strong>Purata indikator persekitaran</strong>
                  </td>
                  {selectedLocations.map((loc) => {
                    const scoredValues = selectedLocations
                      .map((item) => item.safetyScore)
                      .filter(hasValidScore)
                      .map(Number);
                    const maxScore = scoredValues.length ? Math.max(...scoredValues) : null;
                    const isBest =
                      hasValidScore(loc.safetyScore) && Number(loc.safetyScore) === maxScore;
                    const tier = getSafetyTier(loc.safetyScore);
                    return (
                      <td key={loc.id}>
                        <div className={`compare-overall-cell ${isBest ? 'best' : ''}`}>
                          <span className="compare-big-score" style={{ color: tier.color }}>
                            {hasValidScore(loc.safetyScore)
                              ? `${Number(loc.safetyScore).toFixed(1)}/5.0`
                              : 'Belum dinilai'}
                          </span>
                          {isBest && (
                            <span className="best-badge">
                              Purata tertinggi
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                <tr>
                  <td>
                    <strong>Kemudahan Tersedia</strong>
                  </td>
                  {selectedLocations.map((loc) => (
                    <td key={loc.id}>
                      <div className="facilities-chips compact">
                        {(loc.facilities || []).map((fac) => (
                          <span key={fac} className="facility-chip sm">
                            {fac}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {INDICATORS_META.map((ind) => {
                  const rowScores = selectedLocations.map((l) =>
                    l.indicatorScores?.[ind.key]
                  );
                  const validRowScores = rowScores.filter((score) => score !== null && score !== undefined);
                  const rowMax = validRowScores.length ? Math.max(...validRowScores) : null;
                  return (
                    <tr key={ind.key}>
                      <td>
                        <div className="compare-ind-label">
                          <span className="compare-ind-icon">
                            <IndicatorSymbol indicatorKey={ind.key} size={18} color="#1d4ed8" />
                          </span>
                          <div>
                            <div className="compare-ind-title">
                              {ind.code} &bull; {ind.labelMs}
                            </div>
                            <div className="compare-ind-en">{ind.labelEn}</div>
                          </div>
                        </div>
                      </td>
                      {selectedLocations.map((loc) => {
                        const val = loc.indicatorScores?.[ind.key];
                        const status = getIndicatorStatus(val);
                        const isTop = val !== null && val !== undefined && val === rowMax && validRowScores.some((s) => s !== val);
                        return (
                          <td key={loc.id} className={isTop ? 'compare-cell-best' : ''}>
                            <div className="compare-score-cell">
                              <span
                                className="aspect-score-badge"
                                style={{
                                  backgroundColor: status.bg,
                                  color: status.text,
                                  borderColor: status.border
                                }}
                              >
                                {val === null || val === undefined ? status.label : `${val}/5 · ${status.label}`}
                              </span>
                            </div>
                            <p className="compare-cell-note">{loc.indicatorDetails?.[ind.key]}</p>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}

                <tr>
                  <td>
                    <strong>Nota Pemerhatian Lapangan</strong>
                  </td>
                  {selectedLocations.map((loc) => (
                    <td key={loc.id}>
                      <p className="compare-cell-note">{loc.assessmentNotes}</p>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}