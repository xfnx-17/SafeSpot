import { BookOpen, ClipboardCheck, Columns2, Map, PlusCircle } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const NAV_ITEMS = [
  { id: 'map', label: 'Peta', icon: Map },
  { id: 'compare', label: 'Banding', icon: Columns2 },
  { id: 'literacy', label: 'Literasi', icon: BookOpen },
  { id: 'assess', label: 'Nilai', icon: PlusCircle },
  { id: 'admin', label: 'Admin', icon: ClipboardCheck }
];

function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="16"
        cy="13"
        r="10.5"
        stroke="#38BDF8"
        strokeOpacity="0.45"
        strokeWidth="1.6"
      />
      <path
        d="M16 4.5C11.3056 4.5 7.5 8.30558 7.5 13C7.5 18.85 16 27.5 16 27.5C16 27.5 24.5 18.85 24.5 13C24.5 8.30558 20.6944 4.5 16 4.5Z"
        stroke="#F8FAFC"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="13" r="3.2" fill="#38BDF8" />
    </svg>
  );
}

export default function Navbar({
  activeTab,
  onTabChange,
  compareCount = 0
}) {
  return (
    <header className="topbar liquid-glass">
      <button
        type="button"
        className="topbar-brand"
        onClick={() => onTabChange('map')}
        aria-label="Kembali ke Peta SAFESPOT"
      >
        <span className="brand-icon">
          <BrandMark />
        </span>
        <span className="brand-title">SAFESPOT</span>
      </button>

      <span className="nav-divider" aria-hidden="true" />

      <nav className="topbar-nav" aria-label="Navigasi Utama">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const badgeCount = id === 'compare' ? compareCount : 0;

          return (
            <button
              key={id}
              type="button"
              className={`nav-btn${isActive ? ' active' : ''}`}
              onClick={() => onTabChange(id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
              <span className="nav-btn-label">{label}</span>
              {badgeCount > 0 && (
                <>
                  <span className="nav-badge info" aria-hidden="true">
                    {badgeCount}
                  </span>
                  <span className="visually-hidden">{`, ${badgeCount} lokasi dipilih`}</span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <span className="nav-divider" aria-hidden="true" />

      <ThemeToggle />
    </header>
  );
}