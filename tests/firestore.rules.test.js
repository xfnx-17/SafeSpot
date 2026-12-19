import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

const projectId = 'safespot-rules-test';
let env;
const scores = Object.fromEntries(['lighting','visibility','accessibility','facilities','landscapeCondition','shelter','trafficSafety','signage','emergencyAccessibility','humanPresence'].map((key) => [key, 3]));
const submission = (id) => ({
  id, name: 'Ujian', category: 'Stesen Minyak', address: 'Kuala Kangsar', latitude: 4.77, longitude: 100.94,
  safetyScore: 3, indicatorScores: scores, indicatorDetails: {}, facilities: [], assessmentNotes: '', photographs: [],
  status: 'pending', verificationStatus: 'simulated', dataSource: 'Ujian', lastCheckedAt: '2026-12-17',
  createdAt: serverTimestamp(), lastUpdatedAt: serverTimestamp(), assessmentStatus: 'scored'
});
const publicDb = () => env.unauthenticatedContext().firestore();
const adminDb = () => env.authenticatedContext('admin', { admin: true }).firestore();
const seed = async (id, status) => env.withSecurityRulesDisabled(async (context) =>
  setDoc(doc(context.firestore(), `locations/${id}`), { ...submission(id), status, createdAt: new Date(), lastUpdatedAt: new Date() }));

let strictEnv;

// The emulator sends no App Check token, so the logic runs with that one helper switched on,
// and a second environment keeps the real rules to prove unattested requests are refused.
before(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  const withAppCheck = rules.replace('return request.app != null;', 'return true;');
  if (withAppCheck === rules) throw new Error('App Check helper not found in firestore.rules');
  env = await initializeTestEnvironment({ projectId, firestore: { rules: withAppCheck } });
  strictEnv = await initializeTestEnvironment({ projectId: projectId + '-strict', firestore: { rules } });
});
beforeEach(async () => env.clearFirestore());
after(async () => { await env.cleanup(); await strictEnv.cleanup(); });

test('requests without App Check are refused', async () => {
  await assertFails(getDoc(doc(strictEnv.unauthenticatedContext().firestore(), 'locations/L20')));
  await assertFails(setDoc(doc(strictEnv.unauthenticatedContext().firestore(), 'locations/L99'), submission('L99')));
});

test('public users can submit bounded pending locations only', async () => {
  await assertSucceeds(setDoc(doc(publicDb(), 'locations/L99'), submission('L99')));
  await assertFails(setDoc(doc(publicDb(), 'locations/L98'), { ...submission('L98'), latitude: 5.2 }));
  await assertFails(setDoc(doc(publicDb(), 'locations/L97'), submission('L05')));
  await assertFails(setDoc(doc(publicDb(), 'locations/L96'), { ...submission('L96'), assessmentNotes: 'x'.repeat(4001) }));
  await assertFails(setDoc(doc(publicDb(), 'locations/L95'), { ...submission('L95'), category: { x: 1 } }));
  await assertFails(updateDoc(doc(publicDb(), 'locations/L99'), { status: 'approved' }));
});

test('pending records are hidden from the public but visible to admins', async () => {
  await seed('L20', 'approved');
  await seed('L21', 'pending');
  await assertSucceeds(getDoc(doc(publicDb(), 'locations/L20')));
  await assertFails(getDoc(doc(publicDb(), 'locations/L21')));
  await assertSucceeds(getDocs(query(collection(publicDb(), 'locations'), where('status', '==', 'approved'))));
  await assertFails(getDocs(collection(publicDb(), 'locations')));
  await assertSucceeds(getDocs(collection(adminDb(), 'locations')));
});

test('admin claim is required to update locations', async () => {
  await seed('L99', 'pending');
  await assertFails(updateDoc(doc(env.authenticatedContext('viewer').firestore(), 'locations/L99'), { status: 'approved' }));
  await assertSucceeds(updateDoc(doc(adminDb(), 'locations/L99'), { status: 'approved', lastUpdatedAt: serverTimestamp() }));
});

test('condition reports must point at an existing location', async () => {
  await seed('L20', 'approved');
  const report = (id, locationId) => ({ id, locationId, locationName: 'Ujian', reportType: 'access', details: 'Lampu padam', status: 'pending', submittedAt: new Date().toISOString() });
  await assertSucceeds(setDoc(doc(publicDb(), 'condition_reports/R1797595536000'), report('R1797595536000', 'L20')));
  await assertFails(setDoc(doc(publicDb(), 'condition_reports/R1797595536001'), report('R1797595536001', 'L77')));
});
