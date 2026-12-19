// Indicator icons use currentColor so they follow light and dark mode.
// I01 and I10 are the finished case-study icons; the rest are neutral monoline placeholders until the new assets land.
const INDICATOR_PATHS = {
  I01: (
    <>
      <path d="M8 21h6" />
      <path d="M11 21V8" />
      <path d="M11 8c0-2.2 1.6-3.5 4-3.5" />
      <path d="M13.5 4.5h3.5l1.2 2.5h-5.9z" />
      <path d="M15.6 10v1.6" />
      <path d="M12.6 9.6l-.9 1.3" />
      <path d="M18.6 9.6l.9 1.3" />
    </>
  ),
  I02: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  I03: (
    <>
      <circle cx="12" cy="4.5" r="1.8" />
      <path d="M6 8.5l6 1.2 6-1.2" />
      <path d="M12 9.7V14l-3 6.5" />
      <path d="M12 14l3 6.5" />
    </>
  ),
  I04: (
    <>
      <path d="M4 21V9.5L12 4l8 5.5V21" />
      <path d="M10 21v-6h4v6" />
      <path d="M3 21h18" />
    </>
  ),
  I05: (
    <>
      <path d="M12 21v-6" />
      <path d="M12 15c-3.8 0-6-2.4-6-5.4a6 6 0 0 1 12 0c0 3-2.2 5.4-6 5.4z" />
      <path d="M5 21h14" />
    </>
  ),
  I06: (
    <>
      <path d="M3 11l9-6 9 6" />
      <path d="M6 9.2V20" />
      <path d="M18 9.2V20" />
      <path d="M3 20h18" />
    </>
  ),
  I07: (
    <>
      <rect x="8" y="2.5" width="8" height="15" rx="2" />
      <circle cx="12" cy="6.5" r="1.2" />
      <circle cx="12" cy="10" r="1.2" />
      <circle cx="12" cy="13.5" r="1.2" />
      <path d="M12 17.5v4" />
    </>
  ),
  I08: (
    <>
      <path d="M12 22V3" />
      <path d="M12 5h6.5l2 2.5-2 2.5H12" />
      <path d="M12 12H5.5l-2 2.5 2 2.5H12" />
    </>
  ),
  I09: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </>
  ),
  I10: (
    <>
      <circle cx="9" cy="7" r="2.6" />
      <circle cx="16.5" cy="8.2" r="2.1" />
      <path d="M3.8 20v-1.2a5.2 5.2 0 0 1 10.4 0V20" />
      <path d="M15.2 13.4a4.5 4.5 0 0 1 5 4.4V20" />
    </>
  )
};

export function IndicatorIcon({ code, size = 24, title, className = '' }) {
  return (
    <svg
      className={`ss-indicator-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {INDICATOR_PATHS[code] || <rect x="4" y="4" width="16" height="16" rx="3" />}
    </svg>
  );
}

// Official ISO 7010 artwork (Wikimedia Commons, see public/iso7010/SOURCE.txt). Shown as images so the
// standard's fixed colours never follow the theme and the SVGs' internal ids cannot collide.
export function Iso7010Sign({ code, size = 40, title }) {
  return (
    <img
      className="ss-iso-sign"
      src={`/iso7010/${code}.svg`}
      width={size}
      height={size}
      alt={title || ''}
      loading="lazy"
      decoding="async"
    />
  );
}
