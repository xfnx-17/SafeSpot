export const DISCLAIMER_TEXT =
  'Maklumat ini membantu anda menilai ciri persekitaran yang direkodkan. Ia bukan pengesahan bahawa sesuatu lokasi selamat, bukan keadaan masa nyata dan bukan panduan navigasi atau pengganti perkhidmatan kecemasan. Gunakan selepas berhenti dengan selamat atau sebagai penumpang.';

export const VERIFICATION_META = {
  verified: {
    key: 'verified',
    label: 'Disahkan di Lapangan',
    shortLabel: 'Disahkan di Lapangan'
  },
  simulated: {
    key: 'simulated',
    label: 'Data Simulasi',
    shortLabel: 'Data Simulasi'
  },
  provided: {
    key: 'provided',
    label: 'Maklumat dibekalkan pengguna · belum disahkan',
    shortLabel: 'Data Diberi'
  }
};

export function getVerificationMeta(status) {
  return VERIFICATION_META[status] || VERIFICATION_META.simulated;
}

export const INDICATORS_META = [
  {
    key: 'lighting',
    code: 'IND-01',
    labelMs: 'Pencahayaan',
    labelEn: 'Lighting',
    label: 'Pencahayaan (Lighting)',
    shortLabel: 'Pencahayaan',
    csvHeader: 'Lighting',
    description: 'Tahap kecerahan lampu kanopi, tiang lampu kawasan parkir, dan laluan pejalan kaki pada waktu malam.',
    cueGood: 'Lampu LED menyala penuh, tiada zon bayang gelap di pam, parkir atau laluan tandas.',
    cueRisk: 'Lampu rosak atau malap menyebabkan bahu jalan dan sudut belakang gelap.'
  },
  {
    key: 'visibility',
    code: 'IND-02',
    labelMs: 'Keterlihatan',
    labelEn: 'Visibility',
    label: 'Keterlihatan (Visibility)',
    shortLabel: 'Keterlihatan',
    csvHeader: 'Visibility',
    description: 'Kebolehan pemandu melihat persekitaran hentian dari jalan utama tanpa halangan titik buta.',
    cueGood: 'Pandangan terbuka dari jalan raya, tiada pagar tinggi atau pokok menghalang penglihatan.',
    cueRisk: 'Selekoh tajam, struktur terhalang, atau sudut mati yang menyukarkan pemantauan sekeliling.'
  },
  {
    key: 'accessibility',
    code: 'IND-03',
    labelMs: 'Aksesibiliti',
    labelEn: 'Accessibility',
    label: 'Aksesibiliti (Accessibility)',
    shortLabel: 'Aksesibiliti',
    csvHeader: 'Accessibility',
    description: 'Kemudahan laluan masuk dan keluar kenderaan, ruang membelok, serta laluan mesra OKU.',
    cueGood: 'Lorong masuk-keluar luas, permukaan rata berturap, dan tanjakan kerusi roda disediakan.',
    cueRisk: 'Permukaan berlubang, susur terlalu sempit, atau sukar diakses oleh kenderaan penumpang.'
  },
  {
    key: 'facilities',
    code: 'IND-04',
    labelMs: 'Kemudahan',
    labelEn: 'Facilities',
    label: 'Kemudahan (Facilities)',
    shortLabel: 'Kemudahan',
    csvHeader: 'Facilities',
    description: 'Ketersediaan serta tahap kebersihan tandas, surau, kedai serbaneka, pam angin, dan parkir.',
    cueGood: 'Tandas berfungsi bersih, surau selesa, kedai dan kemudahan asas diselenggara baik.',
    cueRisk: 'Tandas berkunci atau rosak, ketiadaan kemudahan asas untuk berhenti rehat.'
  },
  {
    key: 'landscapeCondition',
    code: 'IND-05',
    labelMs: 'Keadaan Landskap',
    labelEn: 'Landscape Condition',
    label: 'Keadaan Landskap (Landscape Condition)',
    shortLabel: 'Landskap',
    csvHeader: 'Landscape Condition',
    description: 'Kebersihan persekitaran, pengurusan pokok atau semak, saliran air, dan kekemasan fizikal tapak.',
    cueGood: 'Landskap terurus, rumput dipotong pendek, saliran lancar tanpa takungan air.',
    cueRisk: 'Semak samun tebal berhampiran parkir, longkang tersumbat, atau kawasan terbiar.'
  },
  {
    key: 'shelter',
    code: 'IND-06',
    labelMs: 'Tempat Perlindungan',
    labelEn: 'Shelter',
    label: 'Tempat Perlindungan (Shelter)',
    shortLabel: 'Perlindungan',
    csvHeader: 'Shelter',
    description: 'Kewujudan struktur berbumbung bagi melindungi pengguna daripada hujan lebat dan cuaca panas.',
    cueGood: 'Kanopi kukuh, laluan berbumbung ke tandas dan ruang menunggu terlindung daripada cuaca.',
    cueRisk: 'Tiada bumbung perlindungan atau struktur bumbung bocor dan uzur.'
  },
  {
    key: 'trafficSafety',
    code: 'IND-07',
    labelMs: 'Keselamatan Trafik',
    labelEn: 'Traffic Safety',
    label: 'Keselamatan Trafik (Traffic Safety)',
    shortLabel: 'Trafik',
    csvHeader: 'Traffic Safety',
    description: 'Pengasingan laluan kereta, motosikal, kenderaan berat dan pejalan kaki di dalam serta luar hentian.',
    cueGood: 'Aliran sehala teratur, lintasan pejalan kaki jelas, dan pengasingan parkir lori.',
    cueRisk: 'Konflik keluar-masuk jalan utama yang sibuk atau laluan pejalan kaki bercampur trafik.'
  },
  {
    key: 'signage',
    code: 'IND-08',
    labelMs: 'Papan Tanda & Simbol',
    labelEn: 'Signage',
    label: 'Papan Tanda & Simbol (Signage)',
    shortLabel: 'Papan Tanda',
    csvHeader: 'Signage',
    description: 'Kejelasan papan tanda arah masuk-keluar, had laju, larangan merokok, dan simbol keselamatan.',
    cueGood: 'Papan tanda reflektif jelas, garisan jalan terang, dan simbol keselamatan pam lengkap.',
    cueRisk: 'Papan tanda pudar, hilang, atau tiada arahan keselamatan yang mudah dibaca.'
  },
  {
    key: 'emergencyAccessibility',
    code: 'IND-09',
    labelMs: 'Akses Kecemasan',
    labelEn: 'Emergency Accessibility',
    label: 'Akses Kecemasan (Emergency Accessibility)',
    shortLabel: 'Kecemasan',
    csvHeader: 'Emergency Accessibility',
    description: 'Ketersediaan pemadam api, butang henti kecemasan, pili bomba, dan akses bantuan BBP/IPD.',
    cueGood: 'Pemadam api lengkap, butang Emergency Stop bertanda, dan laluan kecemasan bebas halangan.',
    cueRisk: 'Tiada peralatan kecemasan asas atau lokasi sukar dicapai oleh ambulans dan bomba.'
  },
  {
    key: 'humanPresence',
    code: 'IND-10',
    labelMs: 'Kehadiran Manusia',
    labelEn: 'Human Presence',
    label: 'Kehadiran Manusia (Human Presence)',
    shortLabel: 'Kehadiran',
    csvHeader: 'Human Presence',
    description: 'Kehadiran kakitangan bertugas, pengawal keselamatan, pengguna aktif, serta liputan CCTV.',
    cueGood: 'Operasi aktif dengan staf, pengawasan awam berterusan, dan pemantauan CCTV berfungsi.',
    cueRisk: 'Lokasi sunyi dan terpencil tanpa kakitangan atau pemantauan terutamanya lewat malam.'
  }
];

export const CATEGORIES = [
  'Stesen Minyak',
  'Kawasan Rehat & Rawat (R&R)',
  'Hentian Sebelah',
  'Taman Rekreasi',
  'Kawasan Lapang Awam',
  'Kawasan Komersial Awam',
  'Stesen Pengangkutan Awam'
];

export const FACILITY_OPTIONS = [
  'Parkir',
  'Tandas',
  'Tandas Awam',
  'Surau',
  'Kedai Serbaneka',
  'Pam Angin',
  'ATM',
  'Medan Selera',
  'CCTV 24 Jam',
  'Pengecas EV'
];

export function calculateSafetyScore(indicatorScores) {
  const keys = INDICATORS_META.map((item) => item.key);
  const values = keys.map((key) => Number(indicatorScores?.[key]));
  if (values.some((value) => !Number.isFinite(value) || value < 1 || value > 5)) return null;
  const sum = values.reduce((acc, value) => acc + value, 0);
  return Number((sum / keys.length).toFixed(1));
}

export function hasValidScore(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

// One band table drives both the per-indicator badge and the average-score tier.
const BAND_STYLE = {
  unknown: { color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', text: '#334155' },
  positive: { color: '#15803d', bg: '#dcfce7', border: '#86efac', text: '#14532d' },
  attention: { color: '#b45309', bg: '#fef3c7', border: '#fcd34d', text: '#78350f' },
  low: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', text: '#7f1d1d' }
};

function band(score) {
  if (!hasValidScore(score)) return 'unknown';
  const num = Number(score);
  return num >= 4.0 ? 'positive' : num >= 2.5 ? 'attention' : 'low';
}

const INDICATOR_LABELS = {
  unknown: { key: 'unknown', label: 'Belum dinilai', enLabel: 'Not assessed' },
  positive: { key: 'good', label: 'Positif', enLabel: 'Positive' },
  attention: { key: 'moderate', label: 'Perlu perhatian', enLabel: 'Needs attention' },
  low: { key: 'risk', label: 'Rendah', enLabel: 'Low' }
};

const TIER_LABELS = {
  unknown: { key: 'unknown', label: 'Belum dinilai', enLabel: 'Not assessed' },
  positive: { key: 'safe', label: 'Positif', enLabel: 'Positive' },
  attention: { key: 'moderate', label: 'Perlu perhatian', enLabel: 'Needs attention' },
  low: { key: 'unsafe', label: 'Indikator rendah', enLabel: 'Low indicators' }
};

export function getIndicatorStatus(score) {
  const b = band(score);
  return { ...INDICATOR_LABELS[b], ...BAND_STYLE[b] };
}

export function getSafetyTier(score) {
  const b = band(score);
  return { ...TIER_LABELS[b], ...BAND_STYLE[b] };
}
