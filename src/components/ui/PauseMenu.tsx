"use client";

import { LogOut, RotateCcw, Volume2, VolumeX, Play, Settings } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { i18n } from "@/utils/i18n";

export function PauseMenu() {
  const isPaused = useChessStore((s) => s.isPaused);
  const lobbyName = useChessStore((s) => s.lobbyName);
  const soundEnabled = useChessStore((s) => s.soundEnabled);
  const resumeGame = useChessStore((s) => s.resumeGame);
  const resetGame = useChessStore((s) => s.resetGame);
  const returnToMenu = useChessStore((s) => s.returnToMenu);
  const toggleSound = useChessStore((s) => s.toggleSound);
  const pauseCredits = useChessStore((s) => s.pauseCredits);
  const pauseSecondsRemaining = useChessStore((s) => s.pauseSecondsRemaining);
  const openSettings = useChessStore((s) => s.openSettings);
  const language = useChessStore((s) => s.language);
  const t = i18n(language);

  if (!isPaused) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade">
      <div className="cyber-panel clip-corner w-full max-w-sm overflow-hidden">
        <div className="border-b border-edge/70 px-5 py-4 text-center">
          <div className="font-mono text-[9px] tracking-[0.32em] text-neon">{t.matchPaused}</div>
          <div className="mt-1 font-display text-lg tracking-[0.14em] text-[#edfaff]">{lobbyName || "TACTICAL MATCH"}</div>
          <div className="mt-2 font-mono text-[10px] text-muted">
            <span className="text-neon-soft">{pauseSecondsRemaining}s</span> {t.remaining} · {pauseCredits}/3 {t.pausesLeft}
          </div>
        </div>
        <div className="grid gap-2 p-4">
          <button type="button" onClick={resumeGame} className="action-btn border-neon/40 bg-neon/10 py-3 text-neon-soft">
            <Play size={15} /> {t.resume}
          </button>
          <button type="button" onClick={() => { resetGame(); }} className="action-btn py-3">
            <RotateCcw size={15} /> {t.restart}
          </button>
          <button type="button" onClick={toggleSound} className="action-btn py-3">
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? t.mute : t.unmute}
          </button>
          <button type="button" onClick={openSettings} className="action-btn py-3">
            <Settings size={15} /> {t.settings}
          </button>
          <button type="button" onClick={returnToMenu} className="action-btn action-btn-danger py-3">
            <LogOut size={15} /> {t.exitMenu}
          </button>
        </div>
      </div>
    </div>
  );
}
