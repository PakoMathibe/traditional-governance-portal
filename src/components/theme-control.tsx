"use client";

import { themes, useMakgotlaTheme, type MakgotlaTheme } from "./theme-provider";

export function ThemeControl() {
  const { theme, setTheme } = useMakgotlaTheme();

  function updateColour(key: "primary" | "accent", value: string) {
    setTheme({ ...theme, name: "Custom", [key]: value });
  }

  return (
    <details className="relative">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-stone-50 focus-visible:outline-none">
        <span aria-hidden="true" className="h-3 w-3 rounded-full border border-black/10" style={{ background: theme.primary }} />
        <span className="hidden sm:inline">Appearance</span>
        <span className="sm:hidden">Theme</span>
        <span aria-hidden="true" className="text-stone-400">⌄</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-[min(19rem,calc(100vw-2rem))] rounded-xl border border-stone-200 bg-white p-4 text-stone-800 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">System colours</p>
            <p className="mt-1 text-xs leading-5 text-stone-500">Choose a preset or set your own colours.</p>
          </div>
          <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-medium text-stone-500">This device</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {themes.map((preset: MakgotlaTheme) => (
            <button key={preset.name} type="button" onClick={() => setTheme(preset)} aria-pressed={theme.name === preset.name && theme.primary === preset.primary && theme.accent === preset.accent}
              className={"flex min-h-10 items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition " + (theme.name === preset.name && theme.primary === preset.primary && theme.accent === preset.accent ? "border-stone-800 bg-stone-50 text-stone-900" : "border-stone-200 text-stone-600 hover:bg-stone-50")}>
              <span className="flex gap-0.5"><span className="h-4 w-4 rounded-full" style={{ background: preset.primary }} /><span className="h-4 w-4 rounded-full" style={{ background: preset.accent }} /></span>
              {preset.name}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
          <label className="flex items-center justify-between gap-3 text-xs font-medium text-stone-600">
            Primary colour
            <input aria-label="Choose primary colour" type="color" value={theme.primary} onChange={(event) => updateColour("primary", event.target.value)} className="h-8 w-12 cursor-pointer rounded border border-stone-200 bg-white p-0.5" />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs font-medium text-stone-600">
            Accent colour
            <input aria-label="Choose accent colour" type="color" value={theme.accent} onChange={(event) => updateColour("accent", event.target.value)} className="h-8 w-12 cursor-pointer rounded border border-stone-200 bg-white p-0.5" />
          </label>
          <button type="button" onClick={() => setTheme(themes[0])} className="text-xs font-semibold text-stone-500 underline underline-offset-4 hover:text-stone-900">Reset to neutral colours</button>
        </div>
        <p className="mt-3 text-[10px] leading-4 text-stone-400">Your preference is saved in this browser. Account-wide theme sync is not yet available.</p>
      </div>
    </details>
  );
}
