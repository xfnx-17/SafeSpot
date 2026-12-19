import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
  RotateCcw,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { INDICATORS_META } from '../utils/safety';
import IndicatorSymbol from './IndicatorSymbol';
import { clearLiteracyProgress, readLiteracyProgress, saveLiteracyProgress } from '../services/literacyProgress';

const QUIZ_QUESTIONS = [
  {
    indicatorKey: 'lighting',
    prompt: 'Simbol ini mewakili indikator pencahayaan di hentian. Manakah petunjuk persekitaran yang menunjukkan status "Positif" pada waktu malam?',
    options: [
      'Lampu LED kanopi dan parkir menyala penuh tanpa zon bayang gelap',
      'Hanya satu lampu papan iklan menyala di tepi jalan utama',
      'Lampu dimatikan selepas jam 9 malam untuk jimat tenaga',
      'Kawasan pam angin gelap tetapi kaunter mempunyai lampu dalaman'
    ],
    correctIndex: 0
  },
  {
    indicatorKey: 'visibility',
    prompt: 'Apakah yang dinilai oleh simbol Keterlihatan (Visibility) sebelum pemandu memilih untuk berhenti?',
    options: [
      'Bilangan kedai makan di dalam stesen minyak',
      'Pandangan terbuka dari jalan utama tanpa titik buta atau halangan struktur',
      'Harga bahan api yang dipamerkan di papan harga',
      'Ketinggian bumbung kanopi pam bahan api'
    ],
    correctIndex: 1
  },
  {
    indicatorKey: 'accessibility',
    prompt: 'Berdasarkan simbol Aksesibiliti (Accessibility), keadaan manakah menandakan indikator rendah?',
    options: [
      'Laluan masuk rata dengan tanjakan kerusi roda disediakan',
      'Lorong keluar-masuk luas untuk kenderaan penumpang',
      'Permukaan masuk berlubang, sempit dan menyukarkan laluan kerusi roda',
      'Terdapat dua laluan keluar berasingan'
    ],
    correctIndex: 2
  },
  {
    indicatorKey: 'facilities',
    prompt: 'Simbol Kemudahan (Facilities) merujuk kepada penilaian yang manakah di lapangan?',
    options: [
      'Kecerahan lampu limpah lebuhraya',
      'Kewujudan serta kebersihan tandas, surau, kedai serbaneka dan pam angin',
      'Kelajuan trafik lori berat di jalan utama',
      'Jarak dari balai bomba daerah'
    ],
    correctIndex: 1
  },
  {
    indicatorKey: 'landscapeCondition',
    prompt: 'Mengapakah simbol Keadaan Landskap (Landscape Condition) penting dalam literasi keselamatan?',
    options: [
      'Kerana pokok hiasan menentukan jenama stesen minyak',
      'Semak samun tebal dan longkang tersumbat boleh menjejaskan keselamatan serta saliran tapak',
      'Landskap hanya dinilai di kawasan R&R lebuhraya sahaja',
      'Rumput panjang membantu memperlahankan kenderaan'
    ],
    correctIndex: 1
  },
  {
    indicatorKey: 'shelter',
    prompt: 'Apakah ciri utama yang ditunjukkan oleh simbol Tempat Perlindungan (Shelter)?',
    options: [
      'Kehadiran pengawal keselamatan 24 jam',
      'Struktur kanopi kukuh dan laluan berbumbung melindungi pengguna daripada hujan serta cuaca panas',
      'Kewujudan mesin ATM di luar bangunan',
      'Garisan zebra di hadapan stesen'
    ],
    correctIndex: 1
  },
  {
    indicatorKey: 'trafficSafety',
    prompt: 'Manakah situasi yang menggambarkan skor rendah bagi simbol Keselamatan Trafik (Traffic Safety)?',
    options: [
      'Aliran kenderaan sehala dengan lintasan pejalan kaki bertanda jelas',
      'Parkir lori diasingkan sepenuhnya daripada petak parkir kereta',
      'Konflik keluar-masuk jalan utama yang sibuk dan laluan motosikal bercampur pejalan kaki',
      'Terdapat bonggol pengurangan kelajuan di hadapan kedai'
    ],
    correctIndex: 2
  },
  {
    indicatorKey: 'signage',
    prompt: 'Simbol Papan Tanda & Simbol (Signage) menilai kejelasan elemen berikut, KECUALI:',
    options: [
      'Papan tanda arah masuk-keluar reflektif',
      'Simbol larangan merokok, matikan enjin dan larangan telefon bimbit di pam',
      'Garisan pengarah laluan yang jelas di permukaan turapan',
      'Senarai menu makanan di medan selera'
    ],
    correctIndex: 3
  },
  {
    indicatorKey: 'emergencyAccessibility',
    prompt: 'Apakah petunjuk yang dipantau di bawah simbol Akses Kecemasan (Emergency Accessibility)?',
    options: [
      'Pemadam api mudah alih, butang Emergency Stop, pili bomba dan akses bantuan BBP/IPD',
      'Kewujudan pengecas kenderaan elektrik sahaja',
      'Kekerapan pembersihan tandas awam',
      'Jumlah ruang parkir motosikal berbumbung'
    ],
    correctIndex: 0
  },
  {
    indicatorKey: 'humanPresence',
    prompt: 'Apakah yang diwakili oleh simbol Kehadiran Manusia (Human Presence)?',
    options: [
      'Ketinggian pagar di belakang hentian',
      'Kehadiran staf bertugas, pengguna aktif dan pemantauan CCTV di lokasi',
      'Bilangan pam minyak yang beroperasi secara layan diri tanpa kakitangan',
      'Jenis turapan konkrit di bahu jalan'
    ],
    correctIndex: 1
  }
];

export default function SafetyLiteracy({ onOpenGuide }) {
  const [subTab, setSubTab] = useState('inventory');
  const [quizPhase, setQuizPhase] = useState('pre');
  const [answers, setAnswers] = useState({});
  const [progress, setProgress] = useState(readLiteracyProgress);
  const [lastSubmission, setLastSubmission] = useState(null);
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    setProgress(readLiteracyProgress());
  }, []);

  const answeredCount = Object.keys(answers).length;

  const handleSelectAnswer = (qIndex, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: optionIndex }));
  };

  const handleMarkReviewed = async () => {
    let next = { ...progress, moduleReviewed: true };
    try {
      next = await saveLiteracyProgress(next);
      setStorageError('');
    } catch (error) {
      setStorageError(`${error.message} Kemajuan ini hanya kekal sehingga halaman dimuat semula.`);
    }
    setProgress(next);
    setQuizPhase('post');
    setAnswers({});
    setLastSubmission(null);
    setSubTab('quiz');
  };

  const handleSubmitQuiz = async () => {
    let score = 0;
    const perSymbol = {};

    QUIZ_QUESTIONS.forEach((q, idx) => {
      const isCorrect = answers[idx] === q.correctIndex;
      if (isCorrect) score += 1;
      perSymbol[q.indicatorKey] = isCorrect;
    });

    const updated =
      quizPhase === 'pre'
        ? {
          ...progress,
          preTestScore: score,
          preAccuracy: perSymbol
        }
        : {
          ...progress,
          postTestScore: score,
          postAccuracy: perSymbol
        };

    let saved = updated;
    try {
      saved = await saveLiteracyProgress(updated);
      setStorageError('');
    } catch (error) {
      setStorageError(`${error.message} Keputusan ini hanya kekal sehingga halaman dimuat semula.`);
    }
    setProgress(saved);
    setLastSubmission({
      phase: quizPhase,
      score,
      perSymbol
    });
  };

  const handleResetProgress = () => {
    try {
      setProgress(clearLiteracyProgress());
      setStorageError('');
    } catch (error) {
      setStorageError(error.message);
      return;
    }
    setAnswers({});
    setLastSubmission(null);
    setQuizPhase('pre');
  };

  const prePct =
    progress.preTestScore !== null ? Math.round((progress.preTestScore / 10) * 100) : null;
  const postPct =
    progress.postTestScore !== null ? Math.round((progress.postTestScore / 10) * 100) : null;
  const deltaPct = prePct !== null && postPct !== null ? postPct - prePct : null;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Literasi Keselamatan Visual (10 Simbol Indikator)</h1>
          <p>
            Fahami maksud 10 simbol indikator persekitaran SAFESPOT, tafsirkan kod warna status, dan
            ukur peningkatan pemahaman melalui Ujian Pra &amp; Pasca.
          </p>
          {onOpenGuide && (
            <button type="button" className="btn-secondary-sm literacy-guide-link" onClick={onOpenGuide}>
              Panduan Simbol &amp; ISO
            </button>
          )}
        </div>

        <div className="literacy-subtabs">
          <button
            type="button"
            className={`nav-pill-btn ${subTab === 'inventory' ? 'active' : ''}`}
            aria-pressed={subTab === 'inventory'}
            onClick={() => setSubTab('inventory')}
          >
            <BookOpenCheck size={16} />
            <span>Modul Pembelajaran Simbol</span>
          </button>
          <button
            type="button"
            className={`nav-pill-btn ${subTab === 'quiz' ? 'active' : ''}`}
            aria-pressed={subTab === 'quiz'}
            onClick={() => setSubTab('quiz')}
          >
            <ClipboardCheck size={16} />
            <span>Ujian Pra &amp; Pasca (10 Soalan)</span>
          </button>
        </div>
      </div>

      <div className="literacy-kpi-strip">
        <p className="literacy-privacy-note">Keputusan disimpan dalam pelayar ini sahaja. Pilih “Set Semula Ujian” untuk memadamnya.</p>
        {storageError && <p className="report-message" role="alert">{storageError}</p>}
        <div className="lit-stat-card">
          <span>Skor Ujian Pra (Pre-Test)</span>
          <strong>
            {progress.preTestScore !== null ? `${progress.preTestScore}/10 (${prePct}%)` : 'Belum diambil'}
          </strong>
        </div>
        <div className="lit-stat-card">
          <span>Skor Ujian Pasca (Post-Test)</span>
          <strong>
            {progress.postTestScore !== null ? `${progress.postTestScore}/10 (${postPct}%)` : 'Belum diambil'}
          </strong>
        </div>
        <div className="lit-stat-card highlight">
          <span>Peningkatan Literasi</span>
          <strong>
            {deltaPct !== null ? `${deltaPct >= 0 ? '+' : ''}${deltaPct}%` : 'Belum ada'}
          </strong>
        </div>
        <div className="lit-stat-actions">
          <button type="button" className="btn-secondary-sm" onClick={handleResetProgress}>
            <RotateCcw size={14} /> Set Semula Ujian
          </button>
        </div>
      </div>

      {subTab === 'inventory' && (
        <>
          <div className="tier-guide-banner">
            <div className="tier-guide-item safe">
              <strong>Positif (4.0 – 5.0)</strong>
              <span>Indikator persekitaran memuaskan &amp; diselenggara dengan jelas.</span>
            </div>
            <div className="tier-guide-item moderate">
              <strong>Perlu perhatian (2.5 – 3.9)</strong>
              <span>Mempunyai kekangan tertentu; semak nota lapangan sebelum berhenti.</span>
            </div>
            <div className="tier-guide-item unsafe">
              <strong>Indikator rendah (&lt; 2.5)</strong>
              <span>Kekurangan ketara pada pencahayaan, keterlihatan, trafik atau kecemasan.</span>
            </div>
          </div>

          <h2 className="visually-hidden">Modul pembelajaran simbol</h2>
          <div className="literacy-grid">
            {INDICATORS_META.map((ind) => (
              <article key={ind.key} className="literacy-symbol-card">
                <div className="lit-card-header">
                  <div className="lit-symbol-box">
                    <IndicatorSymbol indicatorKey={ind.key} size={28} color="#1d4ed8" />
                  </div>
                  <div>
                    <span className="indicator-code">{ind.code}</span>
                    <h3>{ind.labelMs}</h3>
                    <span className="indicator-en">{ind.labelEn}</span>
                  </div>
                </div>

                <p className="lit-card-desc">{ind.description}</p>

                <div className="lit-cues">
                  <div className="cue-row good">
                    <CheckCircle2 size={15} />
                    <div>
                      <strong>Petunjuk positif:</strong> {ind.cueGood}
                    </div>
                  </div>
                  <div className="cue-row risk">
                    <AlertTriangle size={15} />
                    <div>
                      <strong>Petunjuk indikator rendah:</strong> {ind.cueRisk}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="lit-bottom-cta">
            <button type="button" className="btn-primary-sm" onClick={handleMarkReviewed}>
              <span>Selesai Modul Pembelajaran &amp; Ambil Ujian Pasca</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}

      {subTab === 'quiz' && (
        <div className="quiz-container">
          <h2 className="visually-hidden">Ujian pra dan pasca</h2>
          <div className="quiz-mode-bar">
            <div className="quiz-phase-pills">
              <button
                type="button"
                className={`tier-chip ${quizPhase === 'pre' ? 'active' : ''}`}
                aria-pressed={quizPhase === 'pre'}
                onClick={() => {
                  setQuizPhase('pre');
                  setAnswers({});
                  setLastSubmission(null);
                }}
              >
                1. Ujian Pra (Sebelum Modul)
              </button>
              <button
                type="button"
                className={`tier-chip ${quizPhase === 'post' ? 'active' : ''}`}
                aria-pressed={quizPhase === 'post'}
                disabled={!progress.moduleReviewed}
                onClick={() => {
                  setQuizPhase('post');
                  setAnswers({});
                  setLastSubmission(null);
                }}
              >
                2. Ujian Pasca (Selepas Modul)
              </button>
            </div>
            <span className="count-pill">{answeredCount} / 10 Dijawab</span>
          </div>

          {lastSubmission && (
            <div className="quiz-result-panel">
              <div className="quiz-result-header">
                <div>
                  <h3>
                    Keputusan{' '}
                    {lastSubmission.phase === 'pre' ? 'Ujian Pra (Pre-Test)' : 'Ujian Pasca (Post-Test)'}
                  </h3>
                  <p>
                    Anda mendapat <strong>{lastSubmission.score} / 10</strong> (
                    {Math.round((lastSubmission.score / 10) * 100)}%).
                  </p>
                </div>
                {deltaPct !== null && (
                  <div className="improvement-pill">
                    <TrendingUp size={16} />
                    <span>
                      Peningkatan: {deltaPct >= 0 ? '+' : ''}
                      {deltaPct}%
                    </span>
                  </div>
                )}
              </div>

              <div className="per-symbol-accuracy-grid">
                {INDICATORS_META.map((ind) => {
                  const ok = lastSubmission.perSymbol[ind.key];
                  return (
                    <div key={ind.key} className={`acc-chip ${ok ? 'ok' : 'miss'}`}>
                      <IndicatorSymbol
                        indicatorKey={ind.key}
                        size={16}
                        color={ok ? '#15803d' : '#b91c1c'}
                      />
                      <span>{ind.shortLabel}</span>
                      <strong>{ok ? 'Betul' : 'Salah'}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="quiz-questions-stack">
            {QUIZ_QUESTIONS.map((q, qIdx) => {
              const ind = INDICATORS_META.find((item) => item.key === q.indicatorKey);
              return (
                <div key={q.indicatorKey} className="quiz-question-card">
                  <div className="quiz-q-top">
                    <span className="lit-symbol-box sm">
                      <IndicatorSymbol indicatorKey={q.indicatorKey} size={22} color="#1d4ed8" />
                    </span>
                    <div>
                      <span className="indicator-code">
                        Soalan {qIdx + 1} &bull; {ind?.code} ({ind?.labelMs})
                      </span>
                      <h4>{q.prompt}</h4>
                    </div>
                  </div>

                  <div className="quiz-options-list">
                    {q.options.map((opt, optIdx) => {
                      const isPicked = answers[qIdx] === optIdx;
                      const showResult = lastSubmission !== null;
                      const isCorrectOpt = q.correctIndex === optIdx;
                      let stateClass = '';
                      if (showResult) {
                        if (isCorrectOpt) stateClass = 'correct';
                        else if (isPicked && !isCorrectOpt) stateClass = 'wrong';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={showResult}
                          className={`quiz-option-btn ${isPicked ? 'picked' : ''} ${stateClass}`}
                          onClick={() => handleSelectAnswer(qIdx, optIdx)}
                        >
                          <span className="opt-letter">{String.fromCharCode(65 + optIdx)}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="quiz-submit-bar">
            <button
              type="button"
              className="btn-primary-lg"
              disabled={answeredCount < QUIZ_QUESTIONS.length || lastSubmission !== null}
              onClick={handleSubmitQuiz}
            >
              <ClipboardCheck size={18} />
              <span>
                {answeredCount < QUIZ_QUESTIONS.length
                  ? `Lengkapkan Semua 10 Soalan (${answeredCount}/10)`
                  : `Hantar ${quizPhase === 'pre' ? 'Ujian Pra' : 'Ujian Pasca'}`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}