import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff, X } from 'lucide-react';

const RECONNECTED_HIDE_MS = 3200;
const OFFLINE_POLL_MS = 8000;
const PROBE_TIMEOUT_MS = 4500;

export default function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [showReconnected, setShowReconnected] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState('');

  const wasOfflineRef = useRef(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const checkingRef = useRef(false);
  const mountedRef = useRef(true);
  const hideTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const markOnline = useCallback(() => {
    const cameBack = wasOfflineRef.current;
    wasOfflineRef.current = false;
    setIsOnline(true);
    setDismissed(false);
    setRetryFeedback('');

    if (cameBack) {
      setShowReconnected(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setShowReconnected(false);
      }, RECONNECTED_HIDE_MS);
    }
  }, []);

  const markOffline = useCallback(() => {
    wasOfflineRef.current = true;
    setIsOnline(false);
    setShowReconnected(false);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const verifyConnection = useCallback(
    async ({ manual = false } = {}) => {
      if (checkingRef.current) return false;
      checkingRef.current = true;
      if (manual && mountedRef.current) {
        setChecking(true);
        setRetryFeedback('');
      }

      const controller =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
        : null;

      try {
        const res = await fetch(`/?__ss_ping=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller?.signal,
        });

        if (!mountedRef.current) return false;

        if (res.ok) {
          markOnline();
          return true;
        }

        markOffline();
        if (manual) {
          setRetryFeedback('Sambungan masih belum stabil.');
          }
        return false;
      } catch {
        if (!mountedRef.current) return false;
        markOffline();
        if (manual) {
          setRetryFeedback('Masih tiada internet. Semak Wi-Fi/data.');
            if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
          feedbackTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setRetryFeedback('');
          }, 2800);
        }
        return false;
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
        checkingRef.current = false;
        if (mountedRef.current) setChecking(false);
      }
    },
    [markOffline, markOnline],
  );

  useEffect(() => {
    mountedRef.current = true;

    const handleOffline = () => {
      setDismissed(false);
      markOffline();
    };

    const handleOnline = () => {
      verifyConnection({ manual: false });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, [markOffline, verifyConnection]);

  useEffect(() => {
    if (isOnline) return undefined;
    const interval = window.setInterval(() => {
      verifyConnection({ manual: false });
    }, OFFLINE_POLL_MS);
    return () => window.clearInterval(interval);
  }, [isOnline, verifyConnection]);

  const showOffline = !isOnline && !dismissed;
  const isVisible = showOffline || showReconnected;
  const isReconnectedMode = showReconnected && isOnline;

  return (
    <div
      className={`ss-net-toast${isVisible ? ' is-visible' : ''}${
        isReconnectedMode ? ' is-reconnected' : ' is-offline'
      }`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-hidden={!isVisible}
    >
      <span className="ss-net-toast__icon" aria-hidden="true">
        {isReconnectedMode ? (
          <CheckCircle2 size={17} strokeWidth={2.2} />
        ) : (
          <WifiOff size={17} strokeWidth={2.1} />
        )}
      </span>

      <div className="ss-net-toast__content">
        <strong className="ss-net-toast__title">
          {isReconnectedMode ? 'Kembali dalam talian' : 'Tiada sambungan internet'}
        </strong>
        <span className="ss-net-toast__sub">
          {isReconnectedMode
            ? 'Sambungan rangkaian telah pulih'
            : retryFeedback || 'Semak Wi-Fi atau data mudah alih anda'}
        </span>
      </div>

      {!isReconnectedMode && (
        <div className="ss-net-toast__actions">
          <button
            type="button"
            className="ss-net-toast__retry"
            onClick={() => verifyConnection({ manual: true })}
            disabled={checking}
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={checking ? 'ss-net-spin' : ''}
              aria-hidden="true"
            />
            <span>{checking ? 'Menyemak…' : 'Cuba lagi'}</span>
          </button>
          <button
            type="button"
            className="ss-net-toast__close"
            onClick={() => setDismissed(true)}
            aria-label="Tutup pemberitahuan sambungan"
            title="Tutup"
          >
            <X size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}