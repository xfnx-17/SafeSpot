import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Only the most recently opened dialog reacts to keys, so a lightbox inside the drawer closes first.
const openDialogs = [];

// Modal keyboard contract: focus moves in, Tab stays inside, Escape closes, focus returns to the opener.
export function useDialog(ref, onClose, active = true) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return undefined;
    const opener = document.activeElement;
    const focusables = () => [...(ref.current?.querySelectorAll(FOCUSABLE) || [])];

    const onKeyDown = (event) => {
      if (openDialogs[openDialogs.length - 1] !== onKeyDown) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        ref.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const outside = !ref.current?.contains(document.activeElement);
      if (event.shiftKey && (outside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    openDialogs.push(onKeyDown);
    document.addEventListener('keydown', onKeyDown);
    focusables()[0]?.focus();

    return () => {
      openDialogs.splice(openDialogs.indexOf(onKeyDown), 1);
      document.removeEventListener('keydown', onKeyDown);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [active, ref]);
}
