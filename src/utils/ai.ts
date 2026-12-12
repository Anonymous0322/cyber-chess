import { Chess, Move } from "chess.js";

// Piece values for evaluation
const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Simplified positional tables to encourage controlling the center and piece development
const PAWN_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -100000 : 100000;
  }
  if (chess.isDraw()) return 0;

  let totalEvaluation = 0;
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let val = PIECE_VALUES[piece.type] || 0;

        // Position bonus
        if (piece.type === "p") {
          const tableRow = piece.color === "w" ? r : 7 - r;
          val += PAWN_TABLE[tableRow][c];
        } else if (piece.type === "n") {
          const tableRow = piece.color === "w" ? r : 7 - r;
          val += KNIGHT_TABLE[tableRow][c];
        }

        if (piece.color === "w") {
          totalEvaluation += val;
        } else {
          totalEvaluation -= val;
        }
      }
    }
  }

  return totalEvaluation;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = chess.moves({ verbose: true });

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function findBestMove(
  chess: Chess,
  depth = 2,
  randomizeWithin = 0
): Move | null {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  // Shuffle legal moves to vary the search order without using an invalid comparator.
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }

  const isMaximizing = chess.turn() === "w";
  let bestValue = isMaximizing ? -Infinity : Infinity;
  const scoredMoves: { move: Move; value: number }[] = [];

  for (const move of moves) {
    chess.move(move);
    const value = minimax(chess, depth - 1, -Infinity, Infinity, !isMaximizing);
    chess.undo();

    scoredMoves.push({ move, value });
    if (isMaximizing) {
      bestValue = Math.max(bestValue, value);
    } else {
      bestValue = Math.min(bestValue, value);
    }
  }

  const candidates = randomizeWithin > 0
    ? scoredMoves.filter(({ value }) =>
        isMaximizing
          ? value >= bestValue - randomizeWithin
          : value <= bestValue + randomizeWithin
      )
    : scoredMoves.filter(({ value }) => value === bestValue);

  return candidates[Math.floor(Math.random() * candidates.length)].move;
}
