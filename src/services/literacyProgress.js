const STORAGE_KEY = 'safespot_literacy_quiz_v1';

const emptyProgress = () => ({
  preTestScore: null,
  postTestScore: null,
  preAccuracy: {},
  postAccuracy: {},
  moduleReviewed: false,
  updatedAt: null
});

export function readLiteracyProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export async function saveLiteracyProgress(progress) {
  const payload = { ...progress, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    throw new Error('Kemajuan literasi tidak dapat disimpan dalam pelayar ini.');
  }
  return payload;
}

export function clearLiteracyProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    throw new Error('Kemajuan literasi tidak dapat dipadam daripada pelayar ini.');
  }
  return emptyProgress();
}
