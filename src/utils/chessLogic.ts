import { Chess, Square, PieceSymbol, Color } from "chess.js";

export const BOARD_SIZE = 8;
export const TILE_SIZE = 1.0;

export interface BoardPiece {
  id: string; // Unique ID to track animations across moves (e.g. "w_p_e2")
  type: PieceSymbol; // 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  color: Color; // 'w' | 'b'
  square: Square;
  hasMoved?: boolean;
}

export interface CaptureEvent {
  id: string;
  attackerId: string;
  attackerType: PieceSymbol;
  attackerColor: Color;
  defenderId: string;
  defenderType: PieceSymbol;
  defenderColor: Color;
  fromSquare: Square;
  toSquare: Square;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  effectPos: [number, number, number];
  promotion?: PieceSymbol;
}

// Map chess algebraic square ('e4') to 3D world coordinates [x, y, z]
export function squareToCoords(square: Square, elevation = 0): [number, number, number] {
  const file = square.charCodeAt(0) - 97; // 'a' -> 0, 'h' -> 7
  const rank = parseInt(square[1], 10) - 1; // '1' -> 0, '8' -> 7

  const x = (file - 3.5) * TILE_SIZE;
  const z = (3.5 - rank) * TILE_SIZE;
  return [x, elevation, z];
}

// Map 3D coordinates [x, z] back to square ('e4')
export function coordsToSquare(x: number, z: number): Square | null {
  const file = Math.round(x / TILE_SIZE + 3.5);
  const rank = Math.round(3.5 - z / TILE_SIZE);

  if (file < 0 || file > 7 || rank < 0 || rank > 7) {
    return null;
  }

  const fileChar = String.fromCharCode(97 + file);
  const rankChar = (rank + 1).toString();
  return `${fileChar}${rankChar}` as Square;
}

// Generate unique ID for pieces initially on board
export function initializePieces(chess: Chess): BoardPiece[] {
  const pieces: BoardPiece[] = [];
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (piece) {
        const fileChar = String.fromCharCode(97 + f);
        const rankChar = (8 - r).toString();
        const sq = `${fileChar}${rankChar}` as Square;
        pieces.push({
          id: `${piece.color}_${piece.type}_${sq}`,
          type: piece.type,
          color: piece.color,
          square: sq,
        });
      }
    }
  }

  return pieces;
}

// Calculate captured pieces list & material advantage
export function getCapturedPieces(currentPieces: BoardPiece[]) {
  const initialCount: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
    b: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
  };

  const currentCount: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };

  currentPieces.forEach((p) => {
    currentCount[p.color][p.type]++;
  });

  const capturedWhite: PieceSymbol[] = [];
  const capturedBlack: PieceSymbol[] = [];

  const pieceOrder: PieceSymbol[] = ["q", "r", "b", "n", "p"];

  pieceOrder.forEach((type) => {
    const diffW = initialCount.w[type] - currentCount.w[type];
    for (let i = 0; i < diffW; i++) capturedWhite.push(type);

    const diffB = initialCount.b[type] - currentCount.b[type];
    for (let i = 0; i < diffB; i++) capturedBlack.push(type);
  });

  const pieceValues: Record<PieceSymbol, number> = {
    p: 1,
    n: 3,
    b: 3,
    r: 5,
    q: 9,
    k: 0,
  };

  let whiteMaterial = 0;
  let blackMaterial = 0;

  currentPieces.forEach((p) => {
    if (p.color === "w") whiteMaterial += pieceValues[p.type];
    else blackMaterial += pieceValues[p.type];
  });

  return {
    capturedWhite, // Pieces White has lost
    capturedBlack, // Pieces Black has lost
    advantage: whiteMaterial - blackMaterial, // Positive = White ahead, Negative = Black ahead
  };
}
