"use client";

import { Volume2, VolumeX, FlipVertical2, X, Languages } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { i18n } from "@/utils/i18n";

export function SettingsOverlay() {
  const isOpen = useChessStore((s) => s.isSettingsOpen);
  const closeSettings = useChessStore((s) => s.closeSettings);
  const soundEnabled = useChessStore((s) => s.soundEnabled);
  const toggleSound = useChessStore((s) => s.toggleSound);
  const togglePerspective = useChessStore((s) => s.togglePerspective);
  const soundVolume = useChessStore((s) => s.soundVolume);
  const setSoundVolume = useChessStore((s) => s.setSoundVolume);
  const language = useChessStore((s) => s.language);
  const setLanguage = useChessStore((s) => s.setLanguage);
  const t = i18n(language);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade">
      <div className="cyber-panel clip-corner w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-edge/70 px-5 py-4">
          <div>
            <div className="font-mono text-[9px] tracking-[0.28em] text-neon">{t.settings}</div>
            <div className="mt-1 font-display text-lg tracking-[0.12em] text-[#edfaff]">{t.gameConfig}</div>
          </div>
          <button type="button" onClick={closeSettings} className="icon-btn h-9 w-9" aria-label="Close settings">
            <X size={15} />
          </button>
        </div>

        <div className="space-y-2 p-4">
          <button type="button" onClick={toggleSound} className="action-btn w-full justify-between">
            <span className="flex items-center gap-2">
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {t.gameSound}
            </span>
            <span className={soundEnabled ? "text-neon-soft" : "text-muted"}>{soundEnabled ? t.on : t.off}</span>
          </button>

          <div className="rounded-lg border border-edge/70 bg-black/25 p-3">
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] tracking-[0.14em] text-muted">
              <span className="flex items-center gap-2"><Volume2 size={12} /> {t.soundVolume}</span>
              <span className="text-neon-soft">{soundVolume}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={soundVolume}
              onChange={(event) => setSoundVolume(Number(event.target.value))}
              className="w-full accent-[#2fe4ff]"
            />
          </div>

          <div className="rounded-lg border border-edge/70 bg-black/25 p-3">
            <div className="mb-2 flex items-center gap-2 font-mono text-[9px] tracking-[0.14em] text-muted">
              <Languages size={12} /> {t.language}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(["uz", "ru", "en"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLanguage(item)}
                  className={`rounded border px-2 py-2 font-mono text-[8px] uppercase ${
                    language === item
                      ? "border-neon/50 bg-neon/10 text-neon-soft"
                      : "border-edge/70 text-muted"
                  }`}
                >
                  {item.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button type="button" onClick={togglePerspective} className="action-btn w-full justify-between">
            <span className="flex items-center gap-2"><FlipVertical2 size={15} /> {t.boardView}</span>
            <span className="text-muted">{t.flip}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
