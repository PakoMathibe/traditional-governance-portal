"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type MakgotlaTheme = {
  name: string;
  primary: string;
  accent: string;
};

export const themes: MakgotlaTheme[] = [
  { name: "Neutral", primary: "#334155", accent: "#0f766e" },
  { name: "Ocean", primary: "#1e40af", accent: "#0891b2" },
  { name: "Forest", primary: "#24513f", accent: "#c49a45" },
  { name: "Plum", primary: "#5b356d", accent: "#b7791f" },
  { name: "Charcoal", primary: "#30343b", accent: "#2563eb" },
];

type ThemeContextValue = {
  theme: MakgotlaTheme;
  setTheme: (theme: MakgotlaTheme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "makgotla-theme-v1";

function validTheme(value: unknown): value is MakgotlaTheme {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MakgotlaTheme>;
  return typeof candidate.name === "string" &&
    typeof candidate.primary === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate.primary) &&
    typeof candidate.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate.accent);
}

function applyTheme(theme: MakgotlaTheme) {
  const root = document.documentElement;
  root.style.setProperty("--makgotla-primary", theme.primary);
  root.style.setProperty("--makgotla-primary-950", `color-mix(in srgb, ${theme.primary} 78%, #080d12)`);
  root.style.setProperty("--makgotla-primary-900", `color-mix(in srgb, ${theme.primary} 70%, #080d12)`);
  root.style.setProperty("--makgotla-primary-800", `color-mix(in srgb, ${theme.primary} 58%, #080d12)`);
  root.style.setProperty("--makgotla-primary-700", `color-mix(in srgb, ${theme.primary} 45%, #080d12)`);
  root.style.setProperty("--makgotla-primary-600", `color-mix(in srgb, ${theme.primary} 32%, #080d12)`);
  root.style.setProperty("--makgotla-accent", theme.accent);
  root.style.setProperty("--makgotla-accent-light", `color-mix(in srgb, ${theme.accent} 28%, white)`);
  root.style.setProperty("--makgotla-accent-soft", `color-mix(in srgb, ${theme.accent} 11%, white)`);
  root.style.setProperty("--makgotla-cream", `color-mix(in srgb, ${theme.accent} 5%, white)`);
  root.style.setProperty("--makgotla-cream-strong", `color-mix(in srgb, ${theme.accent} 9%, white)`);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<MakgotlaTheme>(themes[0]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (validTheme(parsed)) window.requestAnimationFrame(() => setTheme(parsed));
      }
    } catch {
      // A blocked or unavailable browser store must not prevent the portal loading.
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // Theme remains active for this session when browser storage is unavailable.
    }
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useMakgotlaTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useMakgotlaTheme must be used inside ThemeProvider");
  return context;
}
