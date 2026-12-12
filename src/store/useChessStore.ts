import { create } from "zustand";
import { Chess, Square, PieceSymbol, Color } from "chess.js";
import {
  BoardPiece,
  CaptureEvent,
  initializePieces,
  squareToCoords,
} from "@/utils/chessLogic";
import { soundSynth } from "@/utils/audio";
import { findBestMove } from "@/utils/ai";
import { publishGameState } from "@/lib/supabase/multiplayer";

export interface MoveRecord {
  from: Square;
  to: Square;
  san: string;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
}

interface ChessState {
  chess: Chess;
  pieces: BoardPiece[];
  selectedSquare: Square | null;
  validMoves: Square[];
  lastMove: { from: Square; to: Square } | null;
  turn: Color;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  winner: Color | "draw" | null;
  history: MoveRecord[];
  perspective: Color; // View board from White or Black side
  gameMode: "pvp" | "ai" | "online";
  aiDifficulty: "easy" | "medium";
  isAiThinking: boolean;
  soundEnabled: boolean;
  isActionLocked: boolean;
  pendingPromotion: { from: Square; to: Square } | null;
  captureSequence: CaptureEvent | null;
  movingPieceId: string | null;
  clockPresetMinutes: 3 | 5 | 10;
  timeWhiteMs: number;
  timeBlackMs: number;
  clockRunning: boolean;
  lastClockTick: number;
  isGameStarted: boolean;
  isSpectator: boolean;
  isMenuDemo: boolean;
  lobbyMode: "menu" | "lobby" | "game";
  lobbyName: string;
  isPaused: boolean;
  pauseCredits: number;
  pauseDeadline: number;
  pauseSecondsRemaining: number;
  playerSide: "w" | "b";
  selectedSide: "cyan" | "crimson" | "random";
  isSettingsOpen: boolean;
  soundVolume: number;
  language: "uz" | "ru" | "en";
  onlineRoomCode: string | null;
  onlinePlayerSide: "w" | "b" | null;

  // Actions
  selectSquare: (square: Square | null) => void;
  makeMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  resolvePromotion: (piece: PieceSymbol) => void;
  completeCaptureSequence: () => void;
  resetGame: () => void;
  undoMove: () => void;
  togglePerspective: () => void;
  setGameMode: (mode: "pvp" | "ai" | "online") => void;
  setAiDifficulty: (difficulty: "easy" | "medium") => void;
  toggleSound: () => void;
  setActionLocked: (locked: boolean) => void;
  triggerAiMove: () => void;
  tickClock: () => void;
  setClockPreset: (minutes: 3 | 5 | 10) => void;
  setLobbyName: (name: string) => void;
  enterLobby: (mode: "ai" | "pvp" | "online", lobbyName?: string) => void;
  startGame: () => void;
  startMenuDemo: () => void;
  resetMenuDemo: () => void;
  stopMenuDemo: () => void;
  returnToMenu: () => void;
  enterSpectator: (lobbyName: string) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  togglePause: () => void;
  tickPause: () => void;
  setPlayerSide: (side: "cyan" | "crimson" | "random") => void;
  openSettings: () => void;
  closeSettings: () => void;
  toggleSettings: () => void;
  setSoundVolume: (volume: number) => void;
  setLanguage: (language: "uz" | "ru" | "en") => void;
  setOnlineRoom: (code: string | null, side: "w" | "b" | null) => void;
}

const initialChess = new Chess();

function createInitialPosition() {
  const chess = new Chess();
  return { chess, pieces: initializePieces(chess) };
}

export const useChessStore = create<ChessState>((set, get) => ({
  chess: initialChess,
  pieces: initializePieces(initialChess),
  selectedSquare: null,
  validMoves: [],
  lastMove: null,
  turn: "w",
  isCheck: false,
  isCheckmate: false,
  isStalemate: false,
  isDraw: false,
  winner: null,
  history: [],
  perspective: "w",
  gameMode: "ai",
  aiDifficulty: "medium",
  isAiThinking: false,
  soundEnabled: true,
  isActionLocked: false,
  pendingPromotion: null,
  captureSequence: null,
  movingPieceId: null,
  clockPresetMinutes: 10,
  timeWhiteMs: 10 * 60 * 1000,
  timeBlackMs: 10 * 60 * 1000,
  clockRunning: true,
  lastClockTick: Date.now(),
  isGameStarted: false,
  isSpectator: false,
  isMenuDemo: false,
  lobbyMode: "menu",
  lobbyName: "",
  isPaused: false,
  pauseCredits: 3,
  pauseDeadline: 0,
  pauseSecondsRemaining: 30,
  playerSide: "w",
  selectedSide: "cyan",
  isSettingsOpen: false,
  soundVolume: 70,
  language: "uz",
  onlineRoomCode: null,
  onlinePlayerSide: null,

  selectSquare: (square: Square | null) => {
    const { chess, isActionLocked, turn, gameMode, isAiThinking, winner } = get();
    if (!get().isGameStarted || get().isPaused || get().isSpectator || isActionLocked || isAiThinking || winner) return;
    if (gameMode === "ai" && turn !== get().playerSide) return;
    if (gameMode === "online" && turn !== get().onlinePlayerSide) return;

    if (!square) {
      set({ selectedSquare: null, validMoves: [] });
      return;
    }

    const { selectedSquare, makeMove } = get();

    // If already selected and clicking one of valid destination squares: execute move
    if (selectedSquare && get().validMoves.includes(square)) {
      // Check for promotion requirement
      const piece = chess.get(selectedSquare);
      if (
        piece &&
        piece.type === "p" &&
        ((piece.color === "w" && square[1] === "8") ||
          (piece.color === "b" && square[1] === "1"))
      ) {
        set({ pendingPromotion: { from: selectedSquare, to: square } });
        return;
      }

      makeMove(selectedSquare, square);
      return;
    }

    // Otherwise, select own piece on clicked square
    const piece = chess.get(square);
    if (piece && piece.color === chess.turn()) {
      soundSynth.playSelect();
      const legalMoves = chess
        .moves({ square, verbose: true })
        .map((m) => m.to as Square);
      set({ selectedSquare: square, validMoves: legalMoves });
    } else {
      set({ selectedSquare: null, validMoves: [] });
    }
  },

  makeMove: (from: Square, to: Square, promotion = "q" as PieceSymbol) => {
    const { chess, pieces, gameMode, isMenuDemo } = get();
    if ((!get().isGameStarted && !isMenuDemo) || get().isPaused || get().isSpectator) return false;

    // Find the piece on the board
    const attacker = pieces.find((p) => p.square === from);
    if (!attacker) return false;

    // Check if this move is a capture
    const possibleMoves = chess.moves({ square: from, verbose: true });
    const targetMove = possibleMoves.find(
      (m) => m.to === to && (!m.promotion || m.promotion === promotion)
    );

    if (!targetMove) return false;

    const isCapture = Boolean(targetMove.captured);
    let defender: BoardPiece | undefined;

    if (isCapture) {
      if (targetMove.flags.includes("e")) {
        // En passant capture: defender pawn is on the passed rank
        const file = to[0];
        const rank = from[1]; // Same rank as attacker before move
        const epSquare = `${file}${rank}` as Square;
        defender = pieces.find((p) => p.square === epSquare);
      } else {
        defender = pieces.find((p) => p.square === to);
      }
    }

    if (isCapture && defender) {
      // Lock actions and trigger cinematic capture sequence
      const captureEvent: CaptureEvent = {
        id: `${attacker.id}->${defender.id}`,
        attackerId: attacker.id,
        attackerType: attacker.type,
        attackerColor: attacker.color,
        defenderId: defender.id,
        defenderType: defender.type,
        defenderColor: defender.color,
        fromSquare: from,
        toSquare: to,
        fromPos: squareToCoords(from, 0),
        toPos: squareToCoords(to, 0),
        effectPos: squareToCoords(defender.square, 0),
        promotion: targetMove.promotion as PieceSymbol | undefined,
      };

      set({
        captureSequence: captureEvent,
        isActionLocked: true,
        selectedSquare: null,
        validMoves: [],
        movingPieceId: attacker.id,
      });

      // Sound and camera will be managed by CameraRig / CaptureSequence
      return true;
    }

    // Normal non-capturing move:
    try {
      const moveResult = chess.move({ from, to, promotion });
      if (!moveResult) return false;

      if (!isMenuDemo) soundSynth.playMove();

      // Update piece positions
      let updatedPieces = pieces.map((p) => {
        if (p.id === attacker.id) {
          return {
            ...p,
            square: to,
            type: moveResult.promotion
              ? (moveResult.promotion as PieceSymbol)
              : p.type,
            hasMoved: true,
          };
        }
        return p;
      });

      // Handle castling rook movement
      if (moveResult.flags.includes("k")) {
        // Kingside castle
        const rookFrom = (attacker.color === "w" ? "h1" : "h8") as Square;
        const rookTo = (attacker.color === "w" ? "f1" : "f8") as Square;
        updatedPieces = updatedPieces.map((p) =>
          p.square === rookFrom ? { ...p, square: rookTo, hasMoved: true } : p
        );
      } else if (moveResult.flags.includes("q")) {
        // Queenside castle
        const rookFrom = (attacker.color === "w" ? "a1" : "a8") as Square;
        const rookTo = (attacker.color === "w" ? "d1" : "d8") as Square;
        updatedPieces = updatedPieces.map((p) =>
          p.square === rookFrom ? { ...p, square: rookTo, hasMoved: true } : p
        );
      }

      const isCheck = chess.inCheck();
      const isCheckmate = chess.isCheckmate();
      const isStalemate = chess.isStalemate();
      const isDraw = chess.isDraw();
      let winner: Color | "draw" | null = null;

      if (isCheckmate) {
        winner = chess.turn() === "w" ? "b" : "w";
        if (!isMenuDemo) soundSynth.playGameOver(winner === "w");
      } else if (isStalemate || isDraw) {
        winner = "draw";
        if (!isMenuDemo) soundSynth.playGameOver(false);
      } else if (isCheck) {
        if (!isMenuDemo) soundSynth.playCheck();
      }

      const historyRecord: MoveRecord = {
        from,
        to,
        san: moveResult.san,
        color: moveResult.color,
        piece: moveResult.piece,
        captured: moveResult.captured,
      };

      set({
        chess,
        pieces: updatedPieces,
        selectedSquare: null,
        validMoves: [],
        lastMove: { from, to },
        turn: chess.turn(),
        isCheck,
        isCheckmate,
        isStalemate,
        isDraw,
        winner,
        history: [...get().history, historyRecord],
        movingPieceId: null,
      });

      if (!isMenuDemo && gameMode === "online" && get().onlineRoomCode) {
        const roomCode = get().onlineRoomCode;
        if (roomCode) publishGameState(roomCode, chess.fen(), winner);
      }

      // AI response if AI mode enabled and it's Black's turn
      if (!isMenuDemo && gameMode === "ai" && chess.turn() !== get().playerSide && !chess.isGameOver()) {
        get().triggerAiMove();
      }

      return true;
    } catch {
      return false;
    }
  },

  resolvePromotion: (piece: PieceSymbol) => {
    const { pendingPromotion, makeMove } = get();
    if (!pendingPromotion) return;
    set({ pendingPromotion: null });
    makeMove(pendingPromotion.from, pendingPromotion.to, piece);
  },

  completeCaptureSequence: () => {
    const { captureSequence, chess, pieces, gameMode, isMenuDemo } = get();
    if (!captureSequence) return;

    const { fromSquare, toSquare, defenderId, attackerId } = captureSequence;

    try {
      const moveResult = chess.move({
        from: fromSquare,
        to: toSquare,
        promotion: captureSequence.promotion ?? "q",
      });

      // Remove defender, update attacker position
      let updatedPieces = pieces
        .filter((p) => p.id !== defenderId)
        .map((p) => {
          if (p.id === attackerId) {
            return {
              ...p,
              square: toSquare,
              type: moveResult?.promotion
                ? (moveResult.promotion as PieceSymbol)
                : p.type,
              hasMoved: true,
            };
          }
          return p;
        });

      // Handle en passant edge cases if any
      if (moveResult && moveResult.flags.includes("e")) {
        const file = toSquare[0];
        const rank = fromSquare[1];
        const epSquare = `${file}${rank}` as Square;
        updatedPieces = updatedPieces.filter((p) => p.square !== epSquare);
      }

      const isCheck = chess.inCheck();
      const isCheckmate = chess.isCheckmate();
      const isStalemate = chess.isStalemate();
      const isDraw = chess.isDraw();
      let winner: Color | "draw" | null = null;

      if (isCheckmate) {
        winner = chess.turn() === "w" ? "b" : "w";
        if (!isMenuDemo) soundSynth.playGameOver(winner === "w");
      } else if (isStalemate || isDraw) {
        winner = "draw";
        if (!isMenuDemo) soundSynth.playGameOver(false);
      } else if (isCheck) {
        if (!isMenuDemo) soundSynth.playCheck();
      }

      const historyRecord: MoveRecord = {
        from: fromSquare,
        to: toSquare,
        san: moveResult?.san || `${fromSquare}x${toSquare}`,
        color: captureSequence.attackerColor,
        piece: captureSequence.attackerType,
        captured: captureSequence.defenderType,
      };

      set({
        chess,
        pieces: updatedPieces,
        captureSequence: null,
        isActionLocked: false,
        movingPieceId: null,
        lastMove: { from: fromSquare, to: toSquare },
        turn: chess.turn(),
        isCheck,
        isCheckmate,
        isStalemate,
        isDraw,
        winner,
        history: [...get().history, historyRecord],
      });

      if (!isMenuDemo && gameMode === "online" && get().onlineRoomCode) {
        const roomCode = get().onlineRoomCode;
        if (roomCode) publishGameState(roomCode, chess.fen(), winner);
      }

      // Trigger AI if needed
      if (!isMenuDemo && gameMode === "ai" && chess.turn() !== get().playerSide && !chess.isGameOver()) {
        get().triggerAiMove();
      }
    } catch {
      set({
        captureSequence: null,
        isActionLocked: false,
        movingPieceId: null,
      });
    }
  },

  resetGame: () => {
    if (get().isMenuDemo) soundSynth.setMuted(!get().soundEnabled);
    const newChess = new Chess();
    const presetMs = get().clockPresetMinutes * 60 * 1000;
    set({
      chess: newChess,
      pieces: initializePieces(newChess),
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: "w",
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: [],
      pendingPromotion: null,
      captureSequence: null,
      isActionLocked: false,
      movingPieceId: null,
      isAiThinking: false,
      timeWhiteMs: presetMs,
      timeBlackMs: presetMs,
      clockRunning: true,
      lastClockTick: Date.now(),
      isGameStarted: true,
      isSpectator: false,
      isMenuDemo: false,
      lobbyMode: "game",
      isPaused: false,
      pauseCredits: 3,
      pauseDeadline: 0,
      pauseSecondsRemaining: 30,
    });
  },

  undoMove: () => {
    const { chess, gameMode, isActionLocked } = get();
    if (isActionLocked) return;

    // In AI mode, undo 2 moves (AI move + player move)
    const movesToUndo = gameMode === "ai" && chess.turn() === "w" ? 2 : 1;

    for (let i = 0; i < movesToUndo; i++) {
      chess.undo();
    }

    set({
      chess,
      pieces: initializePieces(chess),
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: chess.turn(),
      isCheck: chess.inCheck(),
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: get().history.slice(0, -movesToUndo),
      pendingPromotion: null,
      captureSequence: null,
    });
  },

  togglePerspective: () => {
    set((state) => ({ perspective: state.perspective === "w" ? "b" : "w" }));
  },

  setGameMode: (mode: "pvp" | "ai" | "online") => {
    set({ gameMode: mode });
    const { chess, turn } = get();
    if (mode === "ai" && turn !== get().playerSide && !chess.isGameOver()) {
      get().triggerAiMove();
    }
  },

  setAiDifficulty: (difficulty: "easy" | "medium") => {
    set({ aiDifficulty: difficulty });
  },

  toggleSound: () => {
    const current = get().soundEnabled;
    const next = !current;
    const volume = get().soundVolume;
    soundSynth.setVolume(next ? (volume > 0 ? volume / 100 : 0.7) : 0);
    soundSynth.setMuted(get().isMenuDemo || !next);
    set({ soundEnabled: next, soundVolume: next ? (volume > 0 ? volume : 70) : 0 });
  },

  setActionLocked: (locked: boolean) => {
    set({ isActionLocked: locked });
  },

  triggerAiMove: () => {
    set({ isAiThinking: true });
    // Small artificial delay for visual realism
    setTimeout(() => {
      const { chess, aiDifficulty, makeMove } = get();
      if (chess.isGameOver() || chess.turn() === get().playerSide) {
        set({ isAiThinking: false });
        return;
      }

      const depth = aiDifficulty === "easy" ? 1 : 2;
      const bestMove = findBestMove(chess, depth);

      set({ isAiThinking: false });

      if (bestMove) {
        makeMove(
          bestMove.from as Square,
          bestMove.to as Square,
          bestMove.promotion as PieceSymbol | undefined
        );
      }
    }, 450);
  },

  tickClock: () => {
    const state = get();
    if (!state.isGameStarted || state.isPaused || state.isSpectator || !state.clockRunning || state.winner) return;

    const now = Date.now();
    const elapsed = Math.max(0, now - state.lastClockTick);
    if (elapsed === 0) return;

    if (state.turn === "w") {
      const remaining = Math.max(0, state.timeWhiteMs - elapsed);
      set({ timeWhiteMs: remaining, lastClockTick: now });
      if (remaining === 0) set({ winner: "b", clockRunning: false });
    } else {
      const remaining = Math.max(0, state.timeBlackMs - elapsed);
      set({ timeBlackMs: remaining, lastClockTick: now });
      if (remaining === 0) set({ winner: "w", clockRunning: false });
    }
  },

  setClockPreset: (minutes) => {
    const milliseconds = minutes * 60 * 1000;
    set({
      clockPresetMinutes: minutes,
      timeWhiteMs: milliseconds,
      timeBlackMs: milliseconds,
      lastClockTick: Date.now(),
    });
  },
  setLobbyName: (name) => {
    set({ lobbyName: name.trim() || "PRIVATE ARENA" });
  },
  enterLobby: (mode, lobbyName) => {
    if (get().isMenuDemo) soundSynth.setMuted(!get().soundEnabled);
    const newChess = new Chess();
    const presetMs = get().clockPresetMinutes * 60 * 1000;
    set({
      chess: newChess,
      pieces: initializePieces(newChess),
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: "w",
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: [],
      pendingPromotion: null,
      captureSequence: null,
      isActionLocked: false,
      movingPieceId: null,
      gameMode: mode,
      isSpectator: false,
      isMenuDemo: false,
      isGameStarted: false,
      isPaused: false,
      pauseCredits: 3,
      pauseDeadline: 0,
      pauseSecondsRemaining: 30,
      clockRunning: false,
      timeWhiteMs: presetMs,
      timeBlackMs: presetMs,
      lobbyMode: "lobby",
      lobbyName: lobbyName ?? (mode === "ai" ? "AI TRAINING ROOM" : mode === "pvp" ? "LOCAL DUEL" : "GLOBAL ARENA"),
      selectedSide: mode === "online" ? "random" : get().selectedSide,
      playerSide: get().playerSide,
      onlineRoomCode: mode === "online" ? null : get().onlineRoomCode,
      onlinePlayerSide: mode === "online" ? null : get().onlinePlayerSide,
    });
  },
  startGame: () => {
    const state = get();
    let playerSide = state.playerSide;
    let perspective = state.perspective;
    if (state.gameMode === "online") {
      playerSide = state.onlinePlayerSide ?? "w";
      perspective = playerSide;
    } else if (state.selectedSide === "random") {
      playerSide = Math.random() < 0.5 ? "w" : "b";
      perspective = playerSide;
    }
    set({
      isGameStarted: true,
      isSpectator: false,
      isMenuDemo: false,
      lobbyMode: "game",
      clockRunning: true,
      lastClockTick: Date.now(),
      isPaused: false,
      pauseDeadline: 0,
      pauseSecondsRemaining: 30,
      pauseCredits: 3,
      playerSide,
      perspective,
    });
  },
  startMenuDemo: () => {
    const { chess, pieces } = createInitialPosition();
    soundSynth.setMuted(true);
    set({
      chess,
      pieces,
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: "w",
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: [],
      pendingPromotion: null,
      captureSequence: null,
      isActionLocked: false,
      movingPieceId: null,
      isAiThinking: false,
      isGameStarted: false,
      isSpectator: false,
      isMenuDemo: true,
      lobbyMode: "menu",
      isPaused: false,
      clockRunning: false,
      timeWhiteMs: get().clockPresetMinutes * 60 * 1000,
      timeBlackMs: get().clockPresetMinutes * 60 * 1000,
      lastClockTick: Date.now(),
      perspective: "w",
    });
  },
  resetMenuDemo: () => {
    const { chess, pieces } = createInitialPosition();
    set({
      chess,
      pieces,
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: "w",
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: [],
      pendingPromotion: null,
      captureSequence: null,
      isActionLocked: false,
      movingPieceId: null,
      isAiThinking: false,
      isGameStarted: false,
      isSpectator: false,
      isMenuDemo: true,
      lobbyMode: "menu",
      isPaused: false,
      clockRunning: false,
      timeWhiteMs: get().clockPresetMinutes * 60 * 1000,
      timeBlackMs: get().clockPresetMinutes * 60 * 1000,
      lastClockTick: Date.now(),
      perspective: "w",
    });
    soundSynth.setMuted(true);
  },
  stopMenuDemo: () => {
    const { soundEnabled } = get();
    soundSynth.setMuted(!soundEnabled);
    set({ isMenuDemo: false });
  },
  returnToMenu: () => {
    if (get().isMenuDemo) soundSynth.setMuted(!get().soundEnabled);
    const newChess = new Chess();
    const presetMs = get().clockPresetMinutes * 60 * 1000;
    set({
      chess: newChess,
      pieces: initializePieces(newChess),
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      turn: "w",
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      winner: null,
      history: [],
      pendingPromotion: null,
      captureSequence: null,
      isActionLocked: false,
      movingPieceId: null,
      timeWhiteMs: presetMs,
      timeBlackMs: presetMs,
      lastClockTick: Date.now(),
      perspective: "w",
      isGameStarted: false,
      isSpectator: false,
      isMenuDemo: false,
      lobbyMode: "menu",
      lobbyName: "",
      clockRunning: false,
      isAiThinking: false,
      isPaused: false,
      onlineRoomCode: null,
      onlinePlayerSide: null,
    });
  },
  enterSpectator: (lobbyName) => {
    set({
      gameMode: "online",
      isSpectator: true,
      isGameStarted: true,
      lobbyMode: "game",
      lobbyName,
      clockRunning: true,
      lastClockTick: Date.now(),
      onlineRoomCode: null,
      onlinePlayerSide: null,
    });
  },
  pauseGame: () => {
    const state = get();
    if (!state.isGameStarted || state.isSpectator || state.gameMode === "online" || state.pauseCredits <= 0) return;
    set({
      isPaused: true,
      clockRunning: false,
      pauseCredits: state.pauseCredits - 1,
      pauseDeadline: Date.now() + 30_000,
      pauseSecondsRemaining: 30,
    });
  },
  resumeGame: () => {
    if (!get().isGameStarted || get().isSpectator || get().winner) return;
    set({ isPaused: false, clockRunning: true, lastClockTick: Date.now() });
  },
  togglePause: () => {
    if (get().isPaused) get().resumeGame();
    else get().pauseGame();
  },
  tickPause: () => {
    const state = get();
    if (!state.isPaused || state.pauseDeadline === 0) return;
    const remaining = Math.max(0, Math.ceil((state.pauseDeadline - Date.now()) / 1000));
    if (remaining === 0) {
      set({ isPaused: false, clockRunning: true, lastClockTick: Date.now(), pauseDeadline: 0, pauseSecondsRemaining: 0 });
    } else if (remaining !== state.pauseSecondsRemaining) {
      set({ pauseSecondsRemaining: remaining });
    }
  },
  setPlayerSide: (side) => {
    if (get().gameMode === "online") return;
    if (side === "random") {
      set({
        selectedSide: "random",
      });
      return;
    }
    set({
      selectedSide: side,
      playerSide: side === "cyan" ? "w" : "b",
      perspective: side === "cyan" ? "w" : "b",
    });
  },
  openSettings: () => set({ isSettingsOpen: true }),
  closeSettings: () => set({ isSettingsOpen: false }),
  toggleSettings: () => set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),
  setSoundVolume: (volume) => {
    const safeVolume = Math.min(100, Math.max(0, volume));
    set({ soundVolume: safeVolume, soundEnabled: safeVolume > 0 });
    soundSynth.setVolume(safeVolume / 100);
    if (get().isMenuDemo) soundSynth.setMuted(true);
  },
  setLanguage: (language) => set({ language }),
  setOnlineRoom: (code, side) => set({
    onlineRoomCode: code,
    onlinePlayerSide: side,
  }),
}));
