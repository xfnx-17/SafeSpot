import { SEED_LOCATIONS } from '../data/seedLocations.js';
import { INDICATORS_META, calculateSafetyScore } from '../utils/safety.js';
import { normalizeFulfilled, resolveIso7010Codes } from '../config/safetySymbols.js';

const text = (value) => (typeof value === 'string' ? value : '');

export function normalizeCreatedAt(value) {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value?.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

export function normalizeLocation(item) {
  const seedRecord = SEED_LOCATIONS.find((seed) => seed.id === item.id);
  // The stored record is the source of truth, so admin edits always show. Seed data reaches Firestore only through the Seed button.
  const data = item;
  const baseScores = {};
  const baseDetails = {};
  const narrativeOnly = data.assessmentStatus === 'narrative-only';
  const incomplete = data.assessmentStatus === 'incomplete';
  const fieldVerified = data.assessmentStatus === 'field-verified';
  const userProvided = data.assessmentStatus === 'user-provided';

  for (const ind of INDICATORS_META) {
    const raw = data.indicatorScores?.[ind.key];
    const score = Number(raw);
    baseScores[ind.key] = narrativeOnly || raw == null || !Number.isFinite(score) ? null : score;
    baseDetails[ind.key] = text(data.indicatorDetails?.[ind.key]);
  }

  return {
    ...data,
    id: String(data.id ?? ''),
    name: text(data.name),
    address: text(data.address),
    category: text(data.category),
    status: data.status === 'approved' ? 'approved' : 'pending',
    facilities: Array.isArray(data.facilities) ? data.facilities.filter((f) => typeof f === 'string') : [],
    photographs: Array.isArray(data.photographs)
      ? data.photographs.filter((p) => typeof p?.url === 'string').map((p) => ({ url: p.url, caption: text(p.caption) }))
      : [],
    latitude: data.latitude == null || data.latitude === '' ? null : Number(data.latitude),
    longitude: data.longitude == null || data.longitude === '' ? null : Number(data.longitude),
    indicatorScores: baseScores,
    indicatorDetails: baseDetails,
    // Recomputed from the ten scores, so a complete set shows whatever the data source.
    safetyScore: narrativeOnly ? null : calculateSafetyScore(baseScores),
    assessmentStatus: fieldVerified
      ? 'field-verified'
      : userProvided
        ? 'user-provided'
        : narrativeOnly
          ? 'narrative-only'
          : calculateSafetyScore(baseScores) === null ? 'incomplete' : 'scored',
    verificationStatus:
      data.verificationStatus === 'verified' &&
        text(data.dataSource).trim() &&
        (fieldVerified || (data.lastCheckedAt && calculateSafetyScore(baseScores) !== null))
        ? 'verified'
        : userProvided && text(data.dataSource).trim() ? 'provided' : 'simulated',
    dataSource:
      text(data.dataSource) ||
      (seedRecord ? 'Ilustrasi prototaip STARTLE; belum disahkan melalui tinjauan lapangan' : ''),
    lastCheckedAt: text(data.lastCheckedAt),
    lastUpdatedAt: data.lastUpdatedAt ? normalizeCreatedAt(data.lastUpdatedAt) : '',
    assessmentNotes: text(data.assessmentNotes) || text(data.observation),
    // Records without an icon list keep their old score and are labelled as such, never zeroed.
    fulfilledIndicators: normalizeFulfilled(data.fulfilledIndicators),
    iso7010Signs: resolveIso7010Codes(data),
    indicatorSource: normalizeFulfilled(data.fulfilledIndicators) ? 'icon_count' : 'legacy_score',
    createdAt: normalizeCreatedAt(data.createdAt)
  };
}

// The Firestore document ID always wins over a stored 'id' field.
export const fromStoredDoc = (docId, data) => normalizeLocation({ ...data, id: docId });

export function sortByIdAsc(items) {
  return [...items].sort((a, b) => {
    const na = parseInt(String(a.id).replace(/\D/g, ''), 10);
    const nb = parseInt(String(b.id).replace(/\D/g, ''), 10);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
      return na - nb;
    }
    return String(a.id).localeCompare(String(b.id));
  });
}

// Seed IDs stay reserved even after a seed is deleted, so a new record never inherits seed data.
export function generateNextLocationId(existingLocations = []) {
  const maxNum = [...existingLocations, ...SEED_LOCATIONS].reduce((max, loc) => {
    const match = String(loc.id || '').match(/^L(\d+)$/i);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);
  return `L${String(maxNum + 1).padStart(2, '0')}`;
}
