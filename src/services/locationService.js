import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, isFirebaseConfigured, LOCATIONS_COLLECTION, storage } from '../firebase';
import { SEED_LOCATIONS } from '../data/seedLocations';
import { calculateSafetyScore } from '../utils/safety';
import { fromStoredDoc, generateNextLocationId, normalizeLocation, sortByIdAsc } from './locationModel';

const LOCAL_STORAGE_KEY = 'safespot_v2_kuala_kangsar';
const DELETED_SEEDS_STORAGE_KEY = 'safespot_deleted_seed_ids_v1';
const CONDITION_REPORTS_STORAGE_KEY = 'safespot_condition_reports_v1';
const CONDITION_REPORTS_COLLECTION = 'condition_reports';
const RETIRED_ADDED_RECORDS = new Set([
  'L16:Petronas Padang Rengas',
  'L17:Petron Lubok Merbau'
]);
const SEED_IDS = new Set(SEED_LOCATIONS.map((seed) => seed.id));

// Local mode has no snapshot listener, so writes notify subscribers directly.
const localListeners = new Set();

function readDeletedSeedIds() {
  try {
    const saved = JSON.parse(localStorage.getItem(DELETED_SEEDS_STORAGE_KEY) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function writeDeletedSeedIds(ids) {
  try {
    localStorage.setItem(DELETED_SEEDS_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Without storage the seed simply returns on the next visit.
  }
}

export function readLocalLocations() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SEED_LOCATIONS));
      return sortByIdAsc(SEED_LOCATIONS.map(normalizeLocation));
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SEED_LOCATIONS));
      return sortByIdAsc(SEED_LOCATIONS.map(normalizeLocation));
    }
    const retainedRecords = parsed.filter((location) => {
      return !RETIRED_ADDED_RECORDS.has(`${location.id}:${location.name}`);
    });
    const normalized = retainedRecords.map(normalizeLocation);
    const existingIds = new Set(normalized.map((location) => location.id));
    const deletedSeeds = readDeletedSeedIds();
    const newlyAddedSeeds = SEED_LOCATIONS
      .filter((seed) => !existingIds.has(seed.id) && !deletedSeeds.has(seed.id))
      .map(normalizeLocation);
    const revisedSeedExists = parsed.some((location) => {
      const seed = SEED_LOCATIONS.find((item) => item.id === location.id);
      return seed?.assessmentRevision && location.assessmentRevision != null && location.assessmentRevision !== seed.assessmentRevision;
    });
    if (newlyAddedSeeds.length || retainedRecords.length !== parsed.length || revisedSeedExists) {
      const updated = sortByIdAsc([...normalized, ...newlyAddedSeeds]);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    }
    return sortByIdAsc(normalized);
  } catch {
    return sortByIdAsc(SEED_LOCATIONS.map(normalizeLocation));
  }
}

function writeLocalLocations(items) {
  const sorted = sortByIdAsc(items.map(normalizeLocation));
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Keep the in-memory result when browser storage is full.
  }
  localListeners.forEach((listener) => listener(sorted));
  return sorted;
}

export async function seedInitialLocationsToStore() {
  writeDeletedSeedIds(new Set());
  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const loc of SEED_LOCATIONS) {
      const refDoc = doc(db, LOCATIONS_COLLECTION, loc.id);
      batch.set(refDoc, {
        ...loc,
        createdAt: Timestamp.fromDate(new Date(loc.createdAt))
      });
    }
    await batch.commit();
    return { mode: 'firestore', count: SEED_LOCATIONS.length };
  }
  const saved = writeLocalLocations(SEED_LOCATIONS);
  return { mode: 'local', count: saved.length };
}

// The public map reads approved records only; the admin panel asks for everything.
export function subscribeLocations(onUpdate, onModeChange, { includePending = false } = {}) {
  if (!isFirebaseConfigured || !db) {
    onModeChange?.('local');
    localListeners.add(onUpdate);
    onUpdate(readLocalLocations());
    return () => localListeners.delete(onUpdate);
  }

  onModeChange?.('firestore');
  const source = includePending
    ? collection(db, LOCATIONS_COLLECTION)
    : query(collection(db, LOCATIONS_COLLECTION), where('status', '==', 'approved'));

  return onSnapshot(
    source,
    (snapshot) => {
      const sorted = sortByIdAsc(snapshot.docs.map((d) => fromStoredDoc(d.id, d.data())));
      if (!includePending) writeLocalLocations(sorted);
      onModeChange?.('firestore');
      onUpdate(sorted);
    },
    (err) => {
      console.error('[SAFESPOT Firestore]', err?.code, err?.message, err);
      onModeChange?.('local-fallback');
      onUpdate(readLocalLocations());
    }
  );
}

export async function createLocation(locationData, existingLocations = []) {
  let id = locationData.id || generateNextLocationId([...existingLocations, ...readLocalLocations()]);
  const nowIso = new Date().toISOString();
  const buildPayload = (nextId) => normalizeLocation({ ...locationData, id: nextId, createdAt: nowIso, lastUpdatedAt: nowIso });
  let payload = buildPayload(id);

  if (isFirebaseConfigured && db) {
    // ponytail: pending records are hidden from the public, so a taken ID shows up as permission-denied.
    // Probe the next number up to 10 times; move submissions to their own collection if the queue grows.
    for (let attempt = 0; ; attempt += 1) {
      try {
        await setDoc(doc(db, LOCATIONS_COLLECTION, id), {
          ...payload,
          createdAt: serverTimestamp(),
          lastUpdatedAt: serverTimestamp()
        });
        break;
      } catch (error) {
        if (error?.code !== 'permission-denied' || locationData.id || attempt >= 9) {
          throw new Error('Tidak dapat menyimpan lokasi ke Firestore. Semak sambungan dan kebenaran akaun.');
        }
        id = generateNextLocationId([{ id }]);
        payload = buildPayload(id);
      }
    }
  }

  const local = readLocalLocations().filter((l) => l.id !== id);
  writeLocalLocations([...local, payload]);
  return { item: payload, mode: isFirebaseConfigured ? 'firestore' : 'local' };
}

// Writes only the changed fields, so an edit can never rebuild a record from a stale cache.
export async function updateLocation(id, updates) {
  const changes = { ...updates };
  delete changes.id;
  delete changes.createdAt;
  if (updates.indicatorScores) {
    const score = calculateSafetyScore(updates.indicatorScores);
    changes.assessmentStatus = updates.assessmentStatus ?? (score === null ? 'incomplete' : 'scored');
    changes.safetyScore = changes.assessmentStatus === 'scored' ? score : null;
  }
  if (updates.fulfilledIndicators !== undefined) {
    changes.indicatorSource = Array.isArray(updates.fulfilledIndicators) ? 'icon_count' : 'legacy_score';
  }
  Object.keys(changes).forEach((key) => {
    if (changes[key] === undefined) delete changes[key];
  });

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, LOCATIONS_COLLECTION, id), { ...changes, lastUpdatedAt: serverTimestamp() });
    } catch (err) {
      const code = err?.code ? ` (${err.code})` : '';
      throw new Error(`Tidak dapat mengemas kini lokasi di Firestore${code}. Perubahan tidak disimpan.`);
    }
  }

  const local = readLocalLocations();
  const existing = local.find((l) => l.id === id);
  const merged = normalizeLocation({ ...existing, ...changes, id, lastUpdatedAt: new Date().toISOString() });
  if (existing) writeLocalLocations(local.map((l) => (l.id === id ? merged : l)));
  return { item: merged, mode: isFirebaseConfigured ? 'firestore' : 'local' };
}

export async function deleteLocationById(id) {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, LOCATIONS_COLLECTION, id));
    } catch {
      throw new Error('Tidak dapat memadam lokasi dari Firestore.');
    }
  }
  if (SEED_IDS.has(id)) {
    const deleted = readDeletedSeedIds();
    deleted.add(id);
    writeDeletedSeedIds(deleted);
  }
  const next = readLocalLocations().filter((l) => l.id !== id);
  writeLocalLocations(next);
  return { mode: isFirebaseConfigured ? 'firestore' : 'local' };
}

export function readConditionReports() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONDITION_REPORTS_STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function writeConditionReports(reports) {
  try {
    localStorage.setItem(CONDITION_REPORTS_STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Keep the in-memory result available when browser storage is full.
  }
  return reports;
}

export function subscribeConditionReports(onUpdate) {
  if (!isFirebaseConfigured || !db) {
    onUpdate(readConditionReports());
    return () => { };
  }
  return onSnapshot(
    collection(db, CONDITION_REPORTS_COLLECTION),
    (snapshot) => {
      const reports = snapshot.docs
        .map((item) => ({ ...item.data(), id: item.id }))
        .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
      writeConditionReports(reports);
      onUpdate(reports);
    },
    () => onUpdate(readConditionReports())
  );
}

export async function submitConditionReport(report) {
  const id = `R${Date.now()}`;
  const payload = {
    ...report,
    id,
    status: 'pending',
    submittedAt: new Date().toISOString()
  };
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, CONDITION_REPORTS_COLLECTION, id), payload);
      return { item: payload, mode: 'firestore' };
    } catch {
      throw new Error('Laporan tidak dapat dihantar ke Firestore. Cuba lagi kemudian.');
    }
  }
  writeConditionReports([payload, ...readConditionReports()]);
  return { item: payload, mode: 'local' };
}

export async function reviewConditionReport(id, status) {
  const reviewedAt = new Date().toISOString();
  const reports = readConditionReports().map((report) =>
    report.id === id ? { ...report, status, reviewedAt } : report
  );
  writeConditionReports(reports);
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, CONDITION_REPORTS_COLLECTION, id), { status, reviewedAt });
      return { mode: 'firestore', reports };
    } catch {
      throw new Error('Status laporan tidak dapat dikemas kini di Firestore.');
    }
  }
  return { mode: 'local', reports };
}

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadLocationPhoto(file) {
  if (isFirebaseConfigured && storage) {
    try {
      if (!auth.currentUser) await signInAnonymously(auth);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
      const storageRef = ref(storage, `locations/${auth.currentUser.uid}/${Date.now()}-${safeName}`);
      const snap = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snap.ref);
      return { url, mode: 'storage' };
    } catch {
      throw new Error('Foto tidak dapat dimuat naik. Gunakan JPEG, PNG atau WebP di bawah 5 MB.');
    }
  }
  const url = await fileToCompressedDataUrl(file);
  return { url, mode: 'local' };
}
