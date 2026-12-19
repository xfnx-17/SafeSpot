import {
  DESIGN_METHOD_NOTE,
  DEVELOPMENT_LABELS,
  ICON_BANDS,
  ISO7010_SIGNS,
  ISO_STATUS_LABELS,
  SAFETY_GUIDANCE,
  SAFETY_INDICATORS,
  TOTAL_INDICATORS,
  bandRange,
  getIso7010Signs
} from '../config/safetySymbols';
import { IndicatorIcon, Iso7010Sign } from './SafeSpotIcons';

export default function SymbolGuide({ locations = [], onSelectLocation }) {
  const signLocations = locations.filter((loc) => getIso7010Signs(loc).length > 0);

  return (
    <div className="page-container symbol-guide">
      <div className="page-header">
        <h1>Panduan Simbol & ISO</h1>
        <p>
          Papan tanda keselamatan standard ISO dilukis dengan bentuk, warna dan imej yang sama di seluruh dunia.
          Jika diubah sesuka hati, pelawat dari tempat lain mungkin tidak faham maksudnya ketika kecemasan.
        </p>
      </div>

      <section className="sg-compare" aria-label="Dua jenis simbol">
        <article className="sg-compare-card sg-compare-card--score">
          <h2>Indikator Penilaian SAFESPOT</h2>
          <p className="sg-compare-tag">ISO 7001 / berpandukan ISO · mempengaruhi skor</p>
          <p>
            10 indikator persekitaran yang dikira untuk setiap lokasi. Setiap indikator yang dipenuhi menambah satu
            ikon kepada kiraan {`X/${TOTAL_INDICATORS}`}.
          </p>
        </article>
        <article className="sg-compare-card sg-compare-card--info">
          <h2>Simbol Keselamatan ISO 7010</h2>
          <p className="sg-compare-tag">Info pendidikan · tidak mengubah skor</p>
          <p>
            Tanda larangan, amaran, peralatan kebakaran dan laluan kecemasan. Dipaparkan hanya pada lokasi yang
            berkaitan seperti stesen minyak, bukan di kawasan terbuka.
          </p>
        </article>
      </section>

      <section className="sg-section" aria-labelledby="sg-colours">
        <h2 id="sg-colours">Warna indikator</h2>
        <p className="sg-guidance" role="note">{SAFETY_GUIDANCE}</p>
        <ul className="sg-band-list">
          {ICON_BANDS.map((band) => (
            <li key={band.key}>
              <i className="sg-band-dot" style={{ backgroundColor: band.color }} aria-hidden="true" />
              <strong>{band.label}</strong>
              <span>{bandRange(band)}</span>
            </li>
          ))}
          <li>
            <i className="sg-band-dot" style={{ backgroundColor: '#64748b' }} aria-hidden="true" />
            <strong>Belum dinilai</strong>
            <span>Tiada data ikon atau skor</span>
          </li>
          <li>
            <i className="sg-band-dot sg-band-dot--legacy" aria-hidden="true" />
            <strong>Skor lama</strong>
            <span>Purata 1–5 terdahulu, belum dipetakan ke kiraan ikon</span>
          </li>
        </ul>
      </section>

      <section className="sg-section" aria-labelledby="sg-indicators">
        <h2 id="sg-indicators">10 indikator keselamatan</h2>
        <p className="sg-method">{DESIGN_METHOD_NOTE}</p>
        <ul className="sg-indicator-grid">
          {SAFETY_INDICATORS.map((indicator) => (
            <li key={indicator.code} className="sg-indicator-card">
              <div className="sg-indicator-head">
                <span className="sg-indicator-icon">
                  <IndicatorIcon code={indicator.code} size={34} />
                </span>
                <span>
                  <strong>
                    {indicator.code} {indicator.nameMs}
                  </strong>
                  <span className="sg-indicator-en">{indicator.nameEn}</span>
                </span>
              </div>
              <p>{indicator.meaning}</p>
              <dl className="sg-iso-meta">
                <div>
                  <dt>Status ISO</dt>
                  <dd>{ISO_STATUS_LABELS[indicator.isoStatus]}</dd>
                </div>
                <div>
                  <dt>Rujukan</dt>
                  <dd>{indicator.isoRefs.length ? indicator.isoRefs.join('; ') : indicator.isoNote}</dd>
                </div>
              </dl>
              <span className={`ib-tag ${indicator.status === 'case_study' ? 'ib-tag--case' : 'ib-tag--planned'}`}>
                {DEVELOPMENT_LABELS[indicator.status]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="sg-section" aria-labelledby="sg-iso7010">
        <h2 id="sg-iso7010">Simbol ISO 7010 (info pendidikan sahaja)</h2>
        <p className="sg-method">
          Grafik simbol ISO 7010 daripada Wikimedia Commons, dipaparkan tanpa diubah.
          Bulatan merah dengan garis condong melarang, segi tiga kuning memberi amaran, segi empat merah menunjukkan
          peralatan kebakaran dan segi empat hijau menunjukkan laluan selamat.
        </p>
        <ul className="sg-sign-grid">
          {ISO7010_SIGNS.map((sign) => (
            <li key={sign.code} className="sg-sign-card">
              <Iso7010Sign code={sign.code} size={56} title={`${sign.nameMs} (ISO 7010 ${sign.code})`} />
              <strong>{sign.nameMs}</strong>
              <span>
                ISO 7010 {sign.code} · {sign.nameEn}
              </span>
            </li>
          ))}
        </ul>
        {signLocations.length > 0 && (
          <div className="sg-sign-locations">
            <h3>Lokasi yang memaparkan simbol ini</h3>
            <ul>
              {signLocations.map((loc) => (
                <li key={loc.id}>
                  <button type="button" className="sg-location-link" onClick={() => onSelectLocation?.(loc)}>
                    {loc.id} {loc.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
