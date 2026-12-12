"use client";

import { Undo2, FlipVertical2, Menu } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { getStatusInfo } from "@/utils/status";
import { i18n } from "@/utils/i18n";

export function MobileBar() {
  const turn = useChessStore((s) => s.turn);
  const isCheck = useChessStore((s) => s.isCheck);
  const isCheckmate = useChessStore((s) => s.isCheckmate);
  const isStalemate = useChessStore((s) => s.isStalemate);
  const isDraw = useChessStore((s) => s.isDraw);
  const winner = useChessStore((s) => s.winner);
  const isAiThinking = useChessStore((s) => s.isAiThinking);
  const isActionLocked = useChessStore((s) => s.isActionLocked);
  const historyLen = useChessStore((s) => s.history.length);
  const undoMove = useChessStore((s) => s.undoMove);
  const togglePause = useChessStore((s) => s.togglePause);
  const togglePerspective = useChessStore((s) => s.togglePerspective);
  const language = useChessStore((s) => s.language);
  const t = i18n(language);

  const status = getStatusInfo({
    turn,
    isCheck,
    isCheckmate,
    isStalemate,
    isDraw,
    winner,
    isAiThinking,
    language,
  });

  const dot =
    status.tone === "white"
      ? "bg-neon"
      : status.tone === "black"
        ? "bg-crimson"
        : status.tone === "danger"
          ? "bg-amber"
          : "bg-muted";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 safe-bottom px-3 lg:hidden">
      <div className="pointer-events-auto mx-auto mb-1 flex max-w-md items-center gap-2">
        <div className="cyber-panel flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dot} live-dot`} />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-mono text-[9px] tracking-[0.16em] text-[#e2f6ff]">
              {status.label}
            </div>
            <div className="truncate font-mono text-[7px] tracking-[0.14em] text-muted">
              {language === "uz" ? "TANLANG · YURING" : language === "ru" ? "ВЫБЕРИТЕ · ХОДИТЕ" : "TAP SELECT · TAP MOVE"}
            </div>
          </div>
        </div>

        <div className="cyber-panel flex items-center gap-0.5 rounded-lg p-1">
          <button
            type="button"
            onClick={undoMove}
            disabled={historyLen === 0 || isActionLocked}
            className="icon-btn h-8 w-8"
            aria-label="Undo move"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            onClick={togglePerspective}
            className="icon-btn h-8 w-8"
            aria-label="Flip board"
          >
            <FlipVertical2 size={14} />
          </button>
          <button
            type="button"
            onClick={togglePause}
            className="icon-btn h-8 w-8"
            aria-label="New game"
          >
            <Menu size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
