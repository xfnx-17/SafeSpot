import { getSafetyTier, hasValidScore } from '../utils/safety.js';

// Single source for the SAFESPOT indicator symbols, ISO references and the icon-count score.
// ISO codes below are the references supplied by the research brief; none are invented here.

export const DESIGN_METHOD_NOTE =
  'Visual dijana/dibangunkan berasaskan teknologi generative AI yang dikawal prinsip ISO 22727 & data kajian landskap, serta bersedia untuk ujian kefahaman ISO 9186-1/-2.';

export const ISO_STATUS_LABELS = {
  direct: 'Rujukan langsung',
  direct_partial: 'Rujukan langsung (separa)',
  closest: 'Rujukan terdekat',
  research_gap: 'Jurang kajian'
};

export const DEVELOPMENT_LABELS = {
  case_study: 'Kajian kes (Data awal)',
  planned: 'Akan diteruskan (Slot data awal)'
};

export const SAFETY_INDICATORS = [
  {
    code: 'I01', key: 'lighting', nameMs: 'Pencahayaan', nameEn: 'Lighting',
    meaning: 'Kawasan diterangi dengan baik pada waktu malam.',
    isoStatus: 'research_gap', isoRefs: [],
    isoNote: 'Rujukan am ISO 7001/7010; tiada kod khusus disahkan.',
    status: 'case_study'
  },
  {
    code: 'I02', key: 'visibility', nameMs: 'Keterlihatan', nameEn: 'Visibility',
    meaning: 'Kawasan boleh dilihat dengan jelas dari jalan tanpa titik buta.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI AC 008'], status: 'planned'
  },
  {
    code: 'I03', key: 'accessibility', nameMs: 'Aksesibiliti', nameEn: 'Accessibility',
    meaning: 'Laluan masuk, keluar dan kemudahan OKU tersedia.',
    isoStatus: 'direct', isoRefs: ['ISO 7001 PI AC 001', 'ISO 7001 PI AC 002', 'ISO 7001 PI AC 003', 'ISO 21542:2021'],
    status: 'planned'
  },
  {
    code: 'I04', key: 'facilities', nameMs: 'Kemudahan', nameEn: 'Facilities',
    meaning: 'Tandas, surau, kedai dan kemudahan asas berfungsi.',
    isoStatus: 'direct', isoRefs: ['ISO 7001 PI PF 007', 'ISO 7001 PI PF 027', 'ISO 7001 PI PF 003', 'ISO 7001 PI PF 014'],
    status: 'planned'
  },
  {
    code: 'I05', key: 'landscapeCondition', nameMs: 'Keadaan Landskap', nameEn: 'Landscape Condition',
    meaning: 'Persekitaran bersih, terurus dan saliran baik.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI TC 006', 'ISO 7001 PI TC 008'], status: 'planned'
  },
  {
    code: 'I06', key: 'shelter', nameMs: 'Tempat Perlindungan', nameEn: 'Shelter',
    meaning: 'Struktur berbumbung melindungi daripada hujan dan panas.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI PF 014'], status: 'planned'
  },
  {
    code: 'I07', key: 'trafficSafety', nameMs: 'Keselamatan Trafik', nameEn: 'Traffic Safety',
    meaning: 'Laluan kenderaan dan pejalan kaki diasingkan dengan jelas.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI PF 067', 'ISO 7001 PI PF 080'], status: 'planned'
  },
  {
    code: 'I08', key: 'signage', nameMs: 'Papan Tanda', nameEn: 'Signage',
    meaning: 'Papan tanda arah dan keselamatan jelas dibaca.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI PF 030', 'ISO 3864-1', 'ISO 7010'], status: 'planned'
  },
  {
    code: 'I09', key: 'emergencyAccessibility', nameMs: 'Akses Kecemasan', nameEn: 'Emergency Accessibility',
    meaning: 'Peralatan dan laluan kecemasan tersedia dan mudah dicapai.',
    isoStatus: 'direct_partial', isoRefs: ['ISO 7010', 'ISO 23601:2020', 'ISO 7001 PI AC (siri)'],
    status: 'planned'
  },
  {
    code: 'I10', key: 'humanPresence', nameMs: 'Kehadiran Manusia', nameEn: 'Human Presence',
    meaning: 'Ada kakitangan, pengguna aktif atau pemantauan di lokasi.',
    isoStatus: 'closest', isoRefs: ['ISO 7001 PI BP 018'], status: 'case_study'
  }
];

export const INDICATOR_CODES = SAFETY_INDICATORS.map((item) => item.code);

// ISO 7010 safety signs: education only, never part of the score.
// Codes are the published ISO 7010 references for these signs.
export const ISO7010_SIGNS = [
  { code: 'P002', category: 'prohibition', nameMs: 'Dilarang Merokok', nameEn: 'No smoking' },
  { code: 'P003', category: 'prohibition', nameMs: 'Dilarang Api Terbuka', nameEn: 'No open flame' },
  { code: 'W021', category: 'warning', nameMs: 'Bahan Mudah Terbakar', nameEn: 'Flammable material' },
  { code: 'F001', category: 'fire', nameMs: 'Alat Pemadam Api', nameEn: 'Fire extinguisher' },
  { code: 'E002', category: 'escape', nameMs: 'Laluan Kecemasan', nameEn: 'Emergency exit' }
];

export const ISO7010_CODES = ISO7010_SIGNS.map((sign) => sign.code);

// Signs that belong at fuel stations. Open areas (for example Dataran Pavilion) get none.
export const FUEL_STATION_ISO7010 = ['P002', 'P003', 'W021', 'F001', 'E002'];

export const REQUIRED_FOR_SAFE = 5;
export const TOTAL_INDICATORS = SAFETY_INDICATORS.length;

// Bands follow the map legend. Thresholds are counts out of TOTAL_INDICATORS.
export const ICON_BANDS = [
  { key: 'high', min: 8, label: 'Sangat selamat', shortLabel: 'Tahap tinggi', color: '#15803d', bg: '#dcfce7', border: '#86efac', text: '#14532d' },
  { key: 'safe', min: REQUIRED_FOR_SAFE, label: 'Selamat (syarat asas)', shortLabel: 'Syarat asas', color: '#c2410c', bg: '#ffedd5', border: '#fdba74', text: '#7c2d12' },
  { key: 'limited', min: 3, label: 'Perhatian (terhad)', shortLabel: 'Terhad', color: '#92400e', bg: '#fef3c7', border: '#fcd34d', text: '#78350f' },
  { key: 'low', min: 0, label: 'Indikator rendah', shortLabel: 'Rendah', color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', text: '#7f1d1d' }
];

// Count range a band covers, for legends: '8–10 ikon', '0–2 ikon'.
export function bandRange(band) {
  const index = ICON_BANDS.indexOf(band);
  const upper = index > 0 ? ICON_BANDS[index - 1].min - 1 : TOTAL_INDICATORS;
  return upper === band.min ? `${band.min} ikon` : `${band.min}–${upper} ikon`;
}

const UNKNOWN_BAND = { key: 'unknown', label: 'Belum dinilai', shortLabel: 'Belum dinilai', color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', text: '#334155' };

export function normalizeFulfilled(value) {
  if (!Array.isArray(value)) return null;
  return INDICATOR_CODES.filter((code) => value.includes(code));
}

export const FUEL_STATION_CATEGORY = 'Stesen Minyak';

// Stored list wins; a fuel station without one gets the standard set, every other place gets none.
export function resolveIso7010Codes(location) {
  if (Array.isArray(location?.iso7010Signs)) return location.iso7010Signs.filter((code) => ISO7010_CODES.includes(code));
  return location?.category === FUEL_STATION_CATEGORY ? [...FUEL_STATION_ISO7010] : [];
}

export function getIso7010Signs(location) {
  const codes = resolveIso7010Codes(location);
  return ISO7010_SIGNS.filter((sign) => codes.includes(sign.code));
}

// Explains where every colour and number comes from.
export function computeIconBasedSafety(location) {
  const fulfilled = normalizeFulfilled(location?.fulfilledIndicators);
  if (fulfilled) {
    const count = fulfilled.length;
    const band = ICON_BANDS.find((item) => count >= item.min);
    return {
      ...band,
      source: 'icon_count',
      fulfilled,
      count,
      total: TOTAL_INDICATORS,
      ratioLabel: `${count}/${TOTAL_INDICATORS} ikon`,
      meetsMinimum: count >= REQUIRED_FOR_SAFE,
      sourceNote: `${count} daripada ${TOTAL_INDICATORS} ikon keselamatan dipenuhi.`
    };
  }
  if (hasValidScore(location?.safetyScore)) {
    const tier = getSafetyTier(location.safetyScore);
    return {
      key: 'legacy',
      label: `Skor lama: ${tier.label}`,
      shortLabel: 'Skor lama',
      color: tier.color, bg: tier.bg, border: tier.border, text: tier.text,
      source: 'legacy_score',
      fulfilled: [],
      count: null,
      total: TOTAL_INDICATORS,
      ratioLabel: 'Skor lama',
      meetsMinimum: null,
      legacyScore: Number(location.safetyScore),
      sourceNote: 'Skor terdahulu: belum dipetakan ke kiraan ikon.'
    };
  }
  return {
    ...UNKNOWN_BAND,
    source: 'none',
    fulfilled: [],
    count: null,
    total: TOTAL_INDICATORS,
    ratioLabel: 'Belum dinilai',
    meetsMinimum: null,
    sourceNote: 'Tiada data ikon atau skor untuk lokasi ini lagi.'
  };
}

export const SAFETY_GUIDANCE =
  'Lokasi yang mempunyai sekurang-kurangnya 5 tanda keselamatan boleh dianggap selamat, tetapi bukan satu jaminan keselamatan.';
