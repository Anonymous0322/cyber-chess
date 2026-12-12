"use client";

import { useEffect, useRef } from "react";
import type { Color, PieceSymbol } from "chess.js";
import { useChessStore } from "@/store/useChessStore";
import { getCapturedPieces } from "@/utils/chessLogic";

export const PIECE_GLYPHS: Record<PieceSymbol, string> = {
  p: "♟",
  n: "♞",
  b: "♝",
  r: "♜",
  q: "♛",
  k: "♚",
};

export function CapturedTray({
  pieces,
  owner,
}: {
  pieces: PieceSymbol[];
  owner: Color;
}) {
  if (pieces.length === 0) {
    return (
      <span className="font-mono text-[10px] tracking-[0.16em] text-muted/60">
        NO CAPTURES
      </span>
    );
  }
  return (
    <span className={`flex flex-wrap gap-0.5 text-[17px] leading-none ${owner === "w" ? "glyph-b" : "glyph-w"}`}>
      {pieces.map((p, i) => (
        <span key={`${p}-${i}`} title={p}>
          {PIECE_GLYPHS[p]}
        </span>
      ))}
    </span>
  );
}

export function MaterialBadge({ advantage }: { advantage: number }) {
  if (advantage === 0) return null;
  const ahead = advantage > 0 ? "WHITE" : "BLACK";
  return (
    <span className="rounded border border-neon/20 bg-neon/5 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.14em] text-neon-soft">
      {ahead} +{Math.abs(advantage)}
    </span>
  );
}

export function useCaptured() {
  const pieces = useChessStore((s) => s.pieces);
  return getCapturedPieces(pieces);
}

export function MoveList({ compact = false }: { compact?: boolean }) {
  const history = useChessStore((s) => s.history);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = history.length % 2 === 1;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [history.length]);

  if (history.length === 0) {
    return (
      <div className="flex h-full min-h-[84px] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-edge/70 bg-black/20 px-3 py-4 text-center">
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted">
          MOVE LOG EMPTY
        </span>
        <span className="font-mono text-[9px] tracking-[0.12em] text-muted/50">
          SELECT A PIECE TO BEGIN
        </span>
      </div>
    );
  }

  const rows: { n: number; white?: string; black?: string }[] = [];
  history.forEach((move, i) => {
    const idx = Math.floor(i / 2);
    if (!rows[idx]) rows[idx] = { n: idx + 1 };
    if (move.color === "w") rows[idx].white = move.san;
    else rows[idx].black = move.san;
  });

  return (
    <div
      ref={scrollRef}
      className={`thin-scroll overflow-y-auto pr-1 ${compact ? "max-h-28" : "max-h-44 lg:max-h-56"}`}
    >
      <div className="flex flex-col gap-0.5">
        {rows.map((row) => (
          <div
            key={row.n}
            className="grid grid-cols-[2rem_1fr_1fr] items-center rounded px-1.5 py-1 font-mono text-[11px] odd:bg-white/[0.025]"
          >
            <span className="text-muted/60">{String(row.n).padStart(2, "0")}</span>
            <span className="truncate text-[#cfeff8]">{row.white ?? "—"}</span>
            <span className="truncate text-[#ffb3c0]">{row.black ?? "—"}</span>
          </div>
        ))}
        {pending && <div className="h-1" />}
      </div>
    </div>
  );
}
