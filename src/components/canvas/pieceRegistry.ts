import type { PieceRig } from "./PieceGeometry";

/**
 * Central registry that maps a piece id to its live articulated rig.
 * Used by the cinematic capture director to animate the attacker and
 * defender imperatively without re-rendering React.
 */
export const pieceRegistry = new Map<string, PieceRig>();
