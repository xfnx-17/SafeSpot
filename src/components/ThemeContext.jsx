import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'safespot_theme';
const ThemeContext = createContext(null);

function getSavedTheme() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
        return null;
    }
}

function getSystemTheme() {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDom(theme) {
    const isDark = theme === 'dark';
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';

    let metaTheme = document.querySelector('meta[name="theme-color"]');
    if (!metaTheme) {
        metaTheme = document.createElement('meta');
        metaTheme.setAttribute('name', 'theme-color');
        document.head.appendChild(metaTheme);
    }
    metaTheme.setAttribute('content', isDark ? '#060c18' : '#ffffff');
}

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(() => getSavedTheme() ?? getSystemTheme());

    useEffect(() => {
        applyThemeToDom(theme);
    }, [theme]);

    // Follow the system setting until the user picks a theme, and keep other tabs in step.
    useEffect(() => {
        const media = window.matchMedia?.('(prefers-color-scheme: dark)');
        const onSystemChange = (event) => {
            if (!getSavedTheme()) setTheme(event.matches ? 'dark' : 'light');
        };
        const onStorage = (event) => {
            if (event.key === STORAGE_KEY) setTheme(getSavedTheme() ?? getSystemTheme());
        };
        media?.addEventListener?.('change', onSystemChange);
        window.addEventListener('storage', onStorage);
        return () => {
            media?.removeEventListener?.('change', onSystemChange);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme((current) => {
            const next = current === 'dark' ? 'light' : 'dark';
            try {
                window.localStorage.setItem(STORAGE_KEY, next);
            } catch {
                // Without storage the choice lasts for this visit only.
            }
            return next;
        });
    }, []);

    const value = useMemo(() => ({ theme, isDark: theme === 'dark', toggleTheme }), [theme, toggleTheme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme() mesti dipanggil di dalam <ThemeProvider>.');
    }
    return ctx;
}
