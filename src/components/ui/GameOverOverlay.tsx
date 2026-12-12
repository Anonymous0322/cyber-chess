"use client";

import { useState } from "react";
import { Trophy, Scale, RotateCcw, Eye } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { i18n } from "@/utils/i18n";

export function GameOverOverlay() {
  const winner = useChessStore((s) => s.winner);
  const isCheckmate = useChessStore((s) => s.isCheckmate);
  const gameMode = useChessStore((s) => s.gameMode);
  const isMenuDemo = useChessStore((s) => s.isMenuDemo);
  const language = useChessStore((s) => s.language);
  const resetGame = useChessStore((s) => s.resetGame);
  const [dismissed, setDismissed] = useState(false);
  const [lastWinner, setLastWinner] = useState(winner);
  const t = i18n(language);

  if (winner !== lastWinner) {
    setLastWinner(winner);
    setDismissed(false);
  }
  if (!winner || dismissed || isMenuDemo) return null;

  const isDraw = winner === "draw";
  const title = isDraw
    ? (language === "uz" ? "DURANG" : language === "ru" ? "НИЧЬЯ" : "SIMULATION DRAW")
    : winner === "w"
      ? t.whitePrevails
      : t.blackPrevails;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm animate-fade">
      <div className="cyber-panel clip-corner animate-rise w-full max-w-md overflow-hidden">
        <div className={`h-1 w-full ${isDraw ? "bg-muted" : winner === "w" ? "bg-neon" : "bg-crimson"}`} />
        <div className="flex flex-col items-center px-6 py-7 text-center">
          <div className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full border ${isDraw ? "border-muted/40 text-muted" : winner === "w" ? "border-neon/50 text-neon" : "border-crimson/50 text-crimson"}`}>
            {isDraw ? <Scale size={30} /> : <Trophy size={30} />}
          </div>
          <h2 className={`mt-1 font-display text-2xl font-semibold tracking-[0.16em] ${isDraw ? "text-[#dfeef5]" : winner === "w" ? "text-neon" : "text-crimson"}`}>{title}</h2>
          <p className="mt-1.5 font-mono text-[9px] tracking-[0.16em] text-muted">
            {isCheckmate
              ? (language === "uz" ? "MAT — SHOH SIGNALI YO‘QOLDI" : language === "ru" ? "МАТ — СИГНАЛ КОРОЛЯ ПОТЕРЯН" : "CHECKMATE — KING SIGNAL LOST")
              : (language === "uz" ? "O‘YIN TUGADI" : language === "ru" ? "ИГРА ЗАВЕРШЕНА" : "MATCH COMPLETE")}
          </p>
          <div className="mt-6 flex w-full gap-2">
            <button type="button" onClick={() => setDismissed(true)} className="action-btn flex-1">
              <Eye size={14} /> {t.board}
            </button>
            <button type="button" onClick={resetGame} className="action-btn flex-1 border-neon/40 bg-neon/10 text-neon-soft">
              <RotateCcw size={14} /> {t.rematch}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
