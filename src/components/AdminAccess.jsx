import { lazy, Suspense, useEffect, useState } from 'react';
import { onIdTokenChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { AlertTriangle, Database, LockKeyhole, LogOut } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';
import { DataStore } from '../services/dataStore';

const AdminDashboard = lazy(() => import('./AdminDashboard'));

export default function AdminAccess(props) {
  const [access, setAccess] = useState(isFirebaseConfigured ? 'checking' : 'unavailable');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [reports, setReports] = useState([]);
  const [locations, setLocations] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!auth) return undefined;
    return onIdTokenChanged(auth, async (user) => {
      // The anonymous account used for photo uploads is not an admin sign-in.
      if (!user || user.isAnonymous) {
        setAccess('signed-out');
        setReports([]);
        return;
      }
      setAccess('checking');
      try {
        const token = await user.getIdTokenResult();
        setAccess(token.claims.admin === true ? 'admin' : 'denied');
        if (token.claims.admin !== true) {
          setMessage('Akaun ini belum mempunyai peranan pentadbir SAFESPOT.');
        } else {
          setMessage('');
        }
      } catch {
        setAccess('error');
        setMessage('Pengesahan akaun gagal. Cuba log masuk semula.');
      }
    });
  }, []);

  useEffect(() => {
    if (access !== 'admin') return undefined;
    return DataStore.reports.subscribe(setReports);
  }, [access]);

  // The public subscription only carries approved records; admins also need pending ones.
  useEffect(() => {
    if (access !== 'admin') return undefined;
    return DataStore.locations.subscribe(setLocations, undefined, { includePending: true });
  }, [access]);

  const handleSignIn = async (event) => {
    event.preventDefault();
    if (!auth) return;
    setSubmitting(true);
    setMessage('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch {
      setMessage('Log masuk gagal. Semak e-mel dan kata laluan anda.');
      setAccess('signed-out');
    } finally {
      setSubmitting(false);
    }
  };

  if (access === 'admin') {
    return (
      <Suspense fallback={<div className="screen-loading" role="status">Memuat panel pentadbir…</div>}>
        <AdminDashboard
          {...props}
          locations={locations}
          conditionReports={reports}
          onReviewConditionReport={async (id, status) => {
            const result = await props.onReviewConditionReport(id, status);
            setReports(result.reports);
          }}
          onSignOut={() => signOut(auth)}
        />
      </Suspense>
    );
  }

  return (
    <section className="admin-access page-container" aria-labelledby="admin-access-title">
      <div className="admin-access-card">
        <div className="admin-access-icon"><LockKeyhole size={22} /></div>
        <h1 id="admin-access-title">Panel pentadbir</h1>
        {access === 'unavailable' ? (
          <>
            <p>Pengurusan rekod hanya dibuka selepas Firebase Authentication dan Firestore dikonfigurasi.</p>
            <p className="helper-text">Akses pentadbir memerlukan tuntutan Firebase tersuai <code>admin: true</code>. Tetapkan tuntutan ini melalui Firebase Admin SDK di persekitaran dipercayai.</p>
          </>
        ) : access === 'checking' ? (
          <p role="status">Menyemak akses akaun…</p>
        ) : (
          <>
            <p>Log masuk dengan akaun pentadbir yang telah diluluskan.</p>
            {message && <p className="admin-access-message" role="status"><AlertTriangle size={16} />{message}</p>}
            {access === 'denied' && (
              <button type="button" className="btn-secondary-sm" onClick={() => signOut(auth)}>
                <LogOut size={15} /> Log keluar
              </button>
            )}
            {access !== 'denied' && (
              <form className="admin-signin-form" onSubmit={handleSignIn}>
                <label htmlFor="admin-email">E-mel pentadbir</label>
                <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
                <label htmlFor="admin-password">Kata laluan</label>
                <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                <button type="submit" className="btn-primary-lg" disabled={submitting}>
                  <Database size={17} /> {submitting ? 'Mengesahkan…' : 'Log masuk dengan selamat'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );
}
