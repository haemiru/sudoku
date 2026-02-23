'use client';

import { createContext, useContext, useEffect, useState } from 'react';

interface Settings {
    darkMode: boolean;
    mistakeLimit: boolean;
}

interface SettingsContextType {
    settings: Settings;
    updateSettings: (newSettings: Partial<Settings>) => void;
}

const defaultSettings: Settings = { darkMode: true, mistakeLimit: true };
const SettingsContext = createContext<SettingsContextType>({
    settings: defaultSettings,
    updateSettings: () => { },
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
    const [settings, setSettings] = useState<Settings>(defaultSettings);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('sudoku_settings');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                setSettings(parsed);
                if (parsed.darkMode) {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
            } catch (e) {
                console.error("Failed to parse settings", e);
                // Fallback to default (dark mode) on error
                document.documentElement.classList.add('dark');
            }
        } else {
            // Apply default dark mode if no saved settings
            document.documentElement.classList.add('dark');
        }
        setMounted(true);
    }, []);

    const updateSettings = (newSettings: Partial<Settings>) => {
        setSettings((prev) => {
            const updated = { ...prev, ...newSettings };
            localStorage.setItem('sudoku_settings', JSON.stringify(updated));

            if (updated.darkMode) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
            return updated;
        });
    };

    // Prevent flash of unstyled content during hydration by not rendering the body content until mounted
    // or simply rendering without hiding if acceptable. For full dark mode support, a head script is better,
    // but this is simpler for our context.
    if (!mounted) {
        return <div className="invisible bg-gray-950 min-h-screen">{children}</div>;
    }

    return (
        <SettingsContext.Provider value={{ settings, updateSettings }}>
            {children}
        </SettingsContext.Provider>
    );
}

export const useSettings = () => useContext(SettingsContext);
