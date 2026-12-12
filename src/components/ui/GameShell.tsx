"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useChessStore } from "@/store/useChessStore";
import { TopBar } from "./TopBar";
import { MobileBar } from "./MobileBar";
import { PromotionDialog } from "./PromotionDialog";
import { GameOverOverlay } from "./GameOverOverlay";
import { LobbyMenu } from "./LobbyMenu";
import { PauseMenu } from "./PauseMenu";
import { SettingsOverlay } from "./SettingsOverlay";
import { AccountMenu } from "./AccountMenu";

const ChessScene = dynamic(() => import("@/components/canvas/ChessScene"), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

function LoadingScreen() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-abyss">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 rotate-45 animate-pulse rounded-lg border border-neon/40" />
        <div className="absolute inset-3 rotate-45 rounded-sm bg-neon/15" />
        <div className="relative h-2 w-2 rounded-full bg-neon shadow-[0_0_16px_#2fe4ff]" />
      </div>
      <div className="text-center">
        <div className="font-display text-lg font-semibold tracking-[0.28em] text-[#eafcff] brand-glow">
          CYBER<span className="text-neon">CHESS</span> 3D
        </div>
        <div className="mt-2 font-mono text-[9px] tracking-[0.3em] text-muted">
          INITIALIZING TACTICAL GRID
        </div>
      </div>
      <div className="h-[2px] w-48 overflow-hidden rounded-full bg-edge">
        <div className="h-full w-1/3 animate-[loadbar_1.1s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-neon to-transparent" />
      </div>
      <style>{`
        @keyframes loadbar {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(420%); }
        }
      `}</style>
    </div>
  );
}

export default function GameShell() {

  const undoMove = useChessStore((s) => s.undoMove);
  const resetGame = useChessStore((s) => s.resetGame);
  const togglePerspective = useChessStore((s) => s.togglePerspective);
  const toggleSound = useChessStore((s) => s.toggleSound);
  const tickClock = useChessStore((s) => s.tickClock);
  const togglePause = useChessStore((s) => s.togglePause);
  const tickPause = useChessStore((s) => s.tickPause);
  useEffect(() => {
    const timer = window.setInterval(tickClock, 250);
    return () => window.clearInterval(timer);
  }, [tickClock]);
  useEffect(() => {
    const timer = window.setInterval(tickPause, 250);
    return () => window.clearInterval(timer);
  }, [tickPause]);

  // Keyboard shortcuts (desktop convenience)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /input|textarea|select/i.test(target.tagName)) return;

      if (e.key.toLowerCase() === "u") undoMove();
      else if (e.key.toLowerCase() === "f") togglePerspective();
      else if (e.key.toLowerCase() === "n") resetGame();
      else if (e.key.toLowerCase() === "m") toggleSound();
      else if (e.key === "Escape") {
        togglePause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undoMove, resetGame, togglePerspective, toggleSound, togglePause]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-abyss">
      <LobbyMenu />
      {/* 3D viewport */}
      <div className="absolute inset-0">
        <ChessScene />
      </div>

      {/* Screen treatment */}
      <div className="vignette pointer-events-none absolute inset-0 z-10" />
      <div className="scanlines pointer-events-none absolute inset-0 z-10 opacity-40" />

      <TopBar />
      <PauseMenu />
      <SettingsOverlay />
      <AccountMenu />

      <MobileBar />

      <PromotionDialog />
      <GameOverOverlay />
    </main>
  );
}
