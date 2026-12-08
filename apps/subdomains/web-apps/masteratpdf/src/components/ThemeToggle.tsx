'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
    const [theme, setTheme] = useState<'light' | 'dark'>('light');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const root = document.documentElement;
        const isDark =
            root.classList.contains('dark') ||
            (!root.classList.contains('light') &&
                window.matchMedia('(prefers-color-scheme: dark)').matches);
        setTheme(isDark ? 'dark' : 'light');
        setMounted(true);
    }, []);

    const toggle = () => {
        const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(next);
        root.style.colorScheme = next;
        try {
            localStorage.setItem('masteratpdf_theme', next);
        } catch {
            // ignore storage errors
        }
        setTheme(next);
    };

    return (
        <button
            type="button"
            onClick={toggle}
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="p-2 rounded-xl border border-line bg-surface hover:bg-canvas text-ink transition-colors cursor-pointer inline-flex items-center justify-center"
        >
            {mounted ? (
                theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                    <Moon className="w-4 h-4 text-ink-2" />
                )
            ) : (
                <Moon className="w-4 h-4 text-ink-2 opacity-60" />
            )}
        </button>
    );
}
