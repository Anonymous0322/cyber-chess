"use client";

import { useEffect } from "react";
import type { PieceSymbol } from "chess.js";
import { X, Sparkles } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { PIECE_GLYPHS } from "./Badges";
import { i18n } from "@/utils/i18n";

export function PromotionDialog() {
  const pending = useChessStore((s) => s.pendingPromotion);
  const resolvePromotion = useChessStore((s) => s.resolvePromotion);
  const chess = useChessStore((s) => s.chess);
  const language = useChessStore((s) => s.language);
  const t = i18n(language);

  useEffect(() => {
    if (!pending) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") useChessStore.setState({ pendingPromotion: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  if (!pending) return null;
  const isWhite = chess.get(pending.from)?.color === "w";
  const options: PieceSymbol[] = ["q", "r", "b", "n"];
  const label = (type: PieceSymbol) => type === "q" ? t.queen : type === "r" ? t.rook : type === "b" ? t.bishop : t.knight;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade">
      <div className="cyber-panel clip-corner animate-rise w-full max-w-sm p-5">
        <div className="mb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className={isWhite ? "text-neon" : "text-crimson"} />
            <span className="font-mono text-[10px] tracking-[0.24em] text-neon-soft">{t.promotion}</span>
          </div>
          <button type="button" onClick={() => useChessStore.setState({ pendingPromotion: null })} className="icon-btn h-7 w-7" aria-label="Cancel promotion">
            <X size={14} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {options.map((type) => (
            <button key={type} type="button" onClick={() => resolvePromotion(type)} className={`group flex flex-col items-center gap-1 rounded-md border bg-black/30 py-3 transition ${isWhite ? "border-neon/25" : "border-crimson/25"}`}>
              <span className="text-4xl leading-none">{PIECE_GLYPHS[type]}</span>
              <span className="font-mono text-[9px] tracking-[0.2em] text-muted">{label(type)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
