export default function IndicatorSymbol({ indicatorKey, size = 22, color = 'currentColor' }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true'
  };

  switch (indicatorKey) {
    case 'lighting':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
        </svg>
      );
    case 'visibility':
      return (
        <svg {...common}>
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'accessibility':
      return (
        <svg {...common}>
          <circle cx="10" cy="5.5" r="1.8" />
          <path d="M9.5 9.5v4.5h5l2.2 4.5" />
          <path d="M9.5 11.5h4.2" />
          <path d="M13.2 16.2a4.6 4.6 0 1 1-6.4-4.2" />
        </svg>
      );
    case 'facilities':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M8 9.5v5M16 9.5v5M12 8v8" />
          <path d="M6.5 14.5h3M14.5 14.5h3" />
        </svg>
      );
    case 'landscapeCondition':
      return (
        <svg {...common}>
          <path d="M12 3l-5.5 8h3.5l-3 5h10l-3-5h3.5L12 3z" />
          <path d="M12 16v5M4 21h16" />
        </svg>
      );
    case 'shelter':
      return (
        <svg {...common}>
          <path d="M3 10.5L12 4l9 6.5" />
          <path d="M5 10.5V20h14v-9.5" />
          <path d="M9.5 20v-5.5h5V20" />
        </svg>
      );
    case 'trafficSafety':
      return (
        <svg {...common}>
          <path d="M5 19L8.5 5M19 19L15.5 5" />
          <path d="M12 6v2.5M12 11v2.5M12 16v2.5" />
          <path d="M3 12h3M18 12h3" />
        </svg>
      );
    case 'signage':
      return (
        <svg {...common}>
          <path d="M12 3l8 8-8 8-8-8 8-8z" />
          <path d="M12 8.5v4M12 15.5h.01" />
        </svg>
      );
    case 'emergencyAccessibility':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M12 7.5v9M7.5 12h9" />
        </svg>
      );
    case 'humanPresence':
    default:
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
          <circle cx="16.5" cy="9.5" r="2.2" />
          <path d="M16 14.5c2.4.2 4.5 1.8 4.5 4.5" />
        </svg>
      );
  }
}
