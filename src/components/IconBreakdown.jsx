import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, Info, Minus, X } from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import {
  DEVELOPMENT_LABELS,
  ISO_STATUS_LABELS,
  REQUIRED_FOR_SAFE,
  SAFETY_GUIDANCE,
  SAFETY_INDICATORS,
  computeIconBasedSafety,
  getIso7010Signs
} from '../config/safetySymbols';
import { IndicatorIcon, Iso7010Sign } from './SafeSpotIcons';

// Icon first, text second: a reader under stress scans the ticks before the words.
export default function IconBreakdown({ location, onClose, onOpenGuide }) {
  const panelRef = useRef(null);
  useDialog(panelRef, onClose);

  const safety = computeIconBasedSafety(location);
  const signs = getIso7010Signs(location);
  const iconCount = safety.source === 'icon_count';

  return createPortal(
    <div className="ib-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className="ib-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ib-title"
      >
        <header className="ib-header" style={{ borderTopColor: safety.color }}>
          <div className="ib-header-text">
            <span className="ib-kicker">{location.id} · Pecahan ikon keselamatan</span>
            <h2 id="ib-title">{location.name}</h2>
          </div>
          <button type="button" className="ib-close" onClick={onClose} aria-label="Tutup pecahan ikon">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="ib-body">
          <div
            className="ib-summary"
            style={{ backgroundColor: safety.bg, borderColor: safety.border, color: safety.text }}
          >
            <span className="ib-summary-count">
              {iconCount ? (
                <>
                  {safety.count}
                  <small> / {safety.total}</small>
                </>
              ) : safety.source === 'legacy_score' ? (
                <>
                  {safety.legacyScore.toFixed(1)}
                  <small> / 5.0</small>
                </>
              ) : (
                '–'
              )}
            </span>
            <span className="ib-summary-text">
              <strong>{safety.label}</strong>
              <span>{safety.sourceNote}</span>
            </span>
          </div>

          <aside className="ib-guidance" role="note">
            <Info size={18} aria-hidden="true" />
            <p>
              {SAFETY_GUIDANCE}
              {iconCount && !safety.meetsMinimum && (
                <> Lokasi ini belum mencapai {REQUIRED_FOR_SAFE} tanda.</>
              )}
            </p>
          </aside>

          <section aria-labelledby="ib-indicators">
            <h3 id="ib-indicators" className="ib-section-title">10 indikator keselamatan</h3>
            {!iconCount && (
              <p className="ib-muted">
                Indikator untuk lokasi ini belum dipetakan ke kiraan ikon, jadi semua ditanda “belum dinilai”.
              </p>
            )}
            <ul className="ib-indicator-grid">
              {SAFETY_INDICATORS.map((indicator) => {
                const met = safety.fulfilled.includes(indicator.code);
                const state = iconCount ? (met ? 'met' : 'missing') : 'unknown';
                return (
                  <li key={indicator.code} className={`ib-indicator ib-indicator--${state}`}>
                    <span className="ib-indicator-icon">
                      <IndicatorIcon code={indicator.code} size={30} />
                      <span className="ib-indicator-state" aria-hidden="true">
                        {state === 'met' ? <Check size={12} strokeWidth={3} /> : <Minus size={12} strokeWidth={3} />}
                      </span>
                    </span>
                    <span className="ib-indicator-text">
                      <strong>
                        {indicator.code} {indicator.nameMs}
                      </strong>
                      <span className="ib-indicator-status">
                        {state === 'met' ? 'Dipenuhi' : state === 'missing' ? 'Belum / tiada' : 'Belum dinilai'}
                        {' · '}
                        {ISO_STATUS_LABELS[indicator.isoStatus]}
                      </span>
                      {indicator.status === 'case_study' && (
                        <span className="ib-tag ib-tag--case">{DEVELOPMENT_LABELS.case_study}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {signs.length > 0 && (
            <section className="ib-iso7010" aria-labelledby="ib-iso7010">
              <h3 id="ib-iso7010" className="ib-section-title">
                Simbol Standard ISO 7010 di lokasi ini (info sahaja: tidak menjejaskan skor)
              </h3>
              <ul className="ib-sign-row">
                {signs.map((sign) => (
                  <li key={sign.code}>
                    <Iso7010Sign code={sign.code} size={44} />
                    <span>
                      <strong>ISO 7010 {sign.code}</strong>
                      {sign.nameMs}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="ib-muted">
                Simbol lazim bagi kategori stesen minyak. Kewujudannya di tapak ini belum disahkan melalui tinjauan.
              </p>
            </section>
          )}

          <button type="button" className="btn-primary-sm ib-guide-btn" onClick={onOpenGuide}>
            <BookOpen size={16} aria-hidden="true" /> Panduan Simbol & Standard ISO
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
