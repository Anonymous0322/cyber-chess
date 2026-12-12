"use client";

import { useEffect, useState } from "react";
import type { PieceSymbol, Square } from "chess.js";
import { useChessStore } from "@/store/useChessStore";
import { findBestMove } from "@/utils/ai";

const INTRO_DELAY_MS = 1500;
const ENDING_DELAY_MS = 2500;
const TITLE_HOLD_MS = 3000;
const CAPTURE_POLL_MS = 120;

function moveDelay() {
  return 1400 + Math.random() * 400;
}

export function MenuAttractMode() {
  const language = useChessStore((state) => state.language);
  const [titleVisible, setTitleVisible] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const startMenuDemo = useChessStore.getState().startMenuDemo;
    const resetMenuDemo = useChessStore.getState().resetMenuDemo;
    const stopMenuDemo = useChessStore.getState().stopMenuDemo;

    const schedule = (callback: () => void, delay: number) => {
      timer = window.setTimeout(callback, delay);
    };

    const finishMatch = () => {
      schedule(() => {
        if (cancelled || !useChessStore.getState().isMenuDemo) return;
        resetMenuDemo();
        setTitleVisible(true);
        schedule(() => {
          if (cancelled || !useChessStore.getState().isMenuDemo) return;
          setTitleVisible(false);
          schedule(playTurn, moveDelay());
        }, TITLE_HOLD_MS);
      }, ENDING_DELAY_MS);
    };

    const waitForCapture = () => {
      const state = useChessStore.getState();
      if (cancelled || !state.isMenuDemo || state.lobbyMode !== "menu") return;
      if (state.isActionLocked) {
        schedule(waitForCapture, CAPTURE_POLL_MS);
        return;
      }
      if (state.winner || state.chess.isGameOver()) {
        finishMatch();
      } else {
        schedule(playTurn, moveDelay());
      }
    };

    function playTurn() {
      const state = useChessStore.getState();
      if (cancelled || !state.isMenuDemo || state.lobbyMode !== "menu") return;
      if (state.winner || state.chess.isGameOver()) {
        finishMatch();
        return;
      }
      if (state.isActionLocked) {
        schedule(waitForCapture, CAPTURE_POLL_MS);
        return;
      }

      const move = findBestMove(state.chess, 2, 35);
      if (!move) {
        schedule(playTurn, CAPTURE_POLL_MS);
        return;
      }

      const moved = state.makeMove(
        move.from as Square,
        move.to as Square,
        move.promotion as PieceSymbol | undefined
      );
      if (!moved) {
        schedule(playTurn, CAPTURE_POLL_MS);
        return;
      }

      const afterMove = useChessStore.getState();
      if (afterMove.isActionLocked) {
        schedule(waitForCapture, CAPTURE_POLL_MS);
      } else if (afterMove.winner || afterMove.chess.isGameOver()) {
        schedule(playTurn, 0);
      } else {
        schedule(playTurn, moveDelay());
      }
    }

    schedule(() => {
      if (cancelled || useChessStore.getState().lobbyMode !== "menu") return;
      startMenuDemo();
      setTitleVisible(false);
      schedule(playTurn, moveDelay());
    }, INTRO_DELAY_MS);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      stopMenuDemo();
    };
  }, []);

  return (
    <div
      className={`pointer-events-none absolute left-1/2 top-[40%] -translate-x-1/2 text-center transition-opacity duration-1000 ease-in-out ${
        titleVisible ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden="true"
    >
      <div className="mx-auto mb-3 h-12 w-12 rotate-45 border border-neon/50 bg-neon/5 shadow-[0_0_35px_rgba(47,228,255,0.22)]" />
      <div className="font-mono text-[9px] tracking-[0.38em] text-neon">COMMAND DECK</div>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-[0.22em] text-[#effcff] sm:text-4xl">
        CYBER<span className="text-neon">CHESS</span>
      </h1>
      <p className="mt-2 font-mono text-[9px] tracking-[0.16em] text-muted">
        {language === "uz"
          ? "JANG USULINI TANLANG"
          : language === "ru"
            ? "ВЫБЕРИТЕ РЕЖИМ"
            : "SELECT COMBAT MODE"}
      </p>
    </div>
  );
}
