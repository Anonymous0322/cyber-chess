"use client";

import { X } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { CapturedTray, MaterialBadge, MoveList, useCaptured } from "./Badges";

export function SidePanel({ onClose }: { onClose?: () => void }) {
  const turn = useChessStore((s) => s.turn);
  const winner = useChessStore((s) => s.winner);
  const gameMode = useChessStore((s) => s.gameMode);
  const timeWhiteMs = useChessStore((s) => s.timeWhiteMs);
  const timeBlackMs = useChessStore((s) => s.timeBlackMs);
  const { capturedWhite, capturedBlack, advantage } = useCaptured();

  return (
    <aside className="cyber-panel clip-corner sweep-line pointer-events-auto flex h-full w-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-edge/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-neon shadow-[0_0_10px_#2fe4ff] live-dot" />
          <span className="font-mono text-[10px] tracking-[0.24em] text-neon-soft">
            TACTICAL LINK
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-[8px] tracking-[0.16em] text-muted/70">
            v1.0
          </span>
          {onClose && (
            <button type="button" onClick={onClose} className="icon-btn ml-1 h-8 w-8" aria-label="Close panel">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="thin-scroll flex flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-3.5">
        {/* Players */}
        <div className="space-y-1.5">
          <span className="neon-label">Combatants</span>

          <PlayerCard
            name={gameMode === "ai" ? "YOU" : "WHITE"}
            side="w"
            active={turn === "w" && !winner}
            captured={capturedBlack}
            advantage={advantage > 0 ? advantage : 0}
            timeMs={timeWhiteMs}
          />
          <PlayerCard
            name={gameMode === "ai" ? "CYBORG AI" : "BLACK"}
            side="b"
            active={turn === "b" && !winner}
            captured={capturedWhite}
            advantage={advantage < 0 ? Math.abs(advantage) : 0}
            timeMs={timeBlackMs}
          />
        </div>

        {/* Move log */}
        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="neon-label">Move Log</span>
            <MaterialBadge advantage={advantage} />
          </div>
          <MoveList />
        </div>

      </div>
    </aside>
  );
}

function PlayerCard({
  name,
  side,
  active,
  captured,
  advantage,
  timeMs,
}: {
  name: string;
  side: "w" | "b";
  active: boolean;
  captured: Parameters<typeof CapturedTray>[0]["pieces"];
  advantage: number;
  timeMs: number;
}) {
  const isWhite = side === "w";
  const totalSeconds = Math.max(0, Math.ceil(timeMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const clockText = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return (
    <div
      className="relative flex items-center gap-2.5 px-0 py-1.5"
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border font-mono text-[10px] font-bold ${
          isWhite
            ? "border-neon/40 bg-neon/10 text-neon"
            : "border-crimson/40 bg-crimson/10 text-crimson"
        }`}
      >
        {isWhite ? "W" : "B"}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate font-mono text-[10px] tracking-[0.16em] text-[#e2f6ff]">
            {name}
          </span>
          <span
            className={`ml-auto font-mono text-[12px] tabular-nums ${
              active
                ? isWhite
                  ? "text-neon-soft"
                  : "text-crimson"
                : "text-muted"
            } ${totalSeconds <= 30 ? "animate-pulse" : ""}`}
          >
            {clockText}
          </span>
          {active && (
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isWhite ? "bg-neon" : "bg-crimson"
              } shadow-[0_0_8px_currentColor]`}
            />
          )}
        </div>
        <div className="mt-0.5 flex min-h-[17px] items-center gap-1.5">
          <CapturedTray pieces={captured} owner={side} />
          {advantage > 0 && (
            <span className="font-mono text-[9px] text-neon-soft">+{advantage}</span>
          )}
        </div>
      </div>
    </div>
  );
}
