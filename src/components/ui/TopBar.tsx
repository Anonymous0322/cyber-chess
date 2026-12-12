"use client";

import {
  Volume2,
  VolumeX,
  Undo2,
  FlipVertical2,
  Menu,
  Settings,
} from "lucide-react";
import { useChessStore } from "@/store/useChessStore";

export function TopBar() {
  const soundEnabled = useChessStore((s) => s.soundEnabled);
  const historyLen = useChessStore((s) => s.history.length);
  const isActionLocked = useChessStore((s) => s.isActionLocked);
  const toggleSound = useChessStore((s) => s.toggleSound);
  const togglePerspective = useChessStore((s) => s.togglePerspective);
  const undoMove = useChessStore((s) => s.undoMove);
  const togglePause = useChessStore((s) => s.togglePause);
  const lobbyMode = useChessStore((s) => s.lobbyMode);
  const openSettings = useChessStore((s) => s.openSettings);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-[80] safe-top px-3 sm:px-5">
      <div className="pointer-events-auto mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center sm:h-10 sm:w-10">
            <div className="absolute inset-0 rotate-45 rounded-[6px] border border-neon/60 bg-neon/5 shadow-[0_0_20px_rgba(47,228,255,0.25)]" />
            <div className="absolute inset-[9px] rotate-45 rounded-[2px] bg-neon/80 shadow-[0_0_14px_rgba(47,228,255,0.9)]" />
            <div className="relative h-1.5 w-1.5 rounded-full bg-abyss" />
          </div>
          <div className="leading-none">
            <div className="flicker font-display text-[13px] font-semibold tracking-[0.18em] text-[#eafcff] brand-glow sm:text-[17px] sm:tracking-[0.22em]">
              CYBER<span className="text-neon">CHESS</span>
            </div>
            <div className="mt-1 hidden font-mono text-[8px] tracking-[0.34em] text-muted min-[380px]:block sm:text-[9px]">
              3D // TACTICAL GRID
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {lobbyMode === "game" ? (
            <button
              type="button"
              onClick={toggleSound}
              className="icon-btn"
              aria-label={soundEnabled ? "Mute sound" : "Enable sound"}
              title={soundEnabled ? "Mute sound" : "Enable sound"}
            >
              {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          ) : (
            <button
              type="button"
              onClick={openSettings}
              className="icon-btn"
              aria-label="Open settings"
              title="Settings"
            >
              <Settings size={17} />
            </button>
          )}
          {lobbyMode === "game" && (
          <>
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={togglePerspective}
              className="icon-btn"
              aria-label="Flip board perspective"
              title="Flip board"
            >
              <FlipVertical2 size={17} />
            </button>
            <button
              type="button"
              onClick={undoMove}
              disabled={historyLen === 0 || isActionLocked}
              className="icon-btn"
              aria-label="Undo move"
              title="Undo"
            >
              <Undo2 size={17} />
            </button>
          </div>
          <button
            type="button"
            onClick={togglePause}
            className="icon-btn"
            aria-label="Pause menu"
            title="Pause menu"
          >
            <Menu size={17} />
          </button>
          </>
          )}
        </div>
      </div>
    </header>
  );
}
