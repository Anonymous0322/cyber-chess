import { create } from "zustand";
import type { Color, PieceSymbol } from "chess.js";

/* ------------------------------------------------------------------ */
/* PAYLOADS                                                            */
/* ------------------------------------------------------------------ */

export interface BurstPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  /** Approximate piece height, used to scale the shatter. */
  height?: number;
}

export interface SlashPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  /** Horizontal attack direction (normalised x/z). */
  direction?: [number, number, number];
  /** Height of the blade path through the defender. */
  height?: number;
  /** Scale of the arc, derived from the defender silhouette. */
  scale?: number;
  /** Execution finisher: two crossing arcs instead of one. */
  double?: boolean;
  /** Strike 1 horizontal cleave sweep instead of vertical/diagonal. */
  horizontal?: boolean;
  /** Diagonal roll tilt in radians for the Samurai cleave. */
  tilt?: number;
}

export interface TrailPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  direction?: [number, number, number];
  height?: number;
}

/** Dota 2 Defense Tower plasma orb + sustained laser bombardment (Rook). */
export interface TowerLaserPayload {
  key: number;
  origin: [number, number, number];
  target: [number, number, number];
  color: Color;
  chargeDuration: number;
  beamDuration: number;
}

/** Arcane Mage swirling energy sphere + high-energy blast (Queen). */
export interface ArcaneCastPayload {
  key: number;
  origin: [number, number, number];
  target: [number, number, number];
  color: Color;
  chargeDuration: number;
  travelDuration: number;
}

/** Swirling energy ribbons that spiral around a warrior as it awakens. */
export interface VortexPayload {
  key: number;
  position: [number, number, number];
  color: Color;
}

/** Molten sparks thrown off by a heavy blade impact. */
export interface SparksPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  direction: [number, number, number];
  count: number;
  steel?: boolean;
}

/** Two-half diagonal bisection before fracturing into debris chunks. */
export interface BisectPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  pieceType: PieceSymbol;
  height: number;
  direction: [number, number, number];
  cutSlideDir: [number, number, number];
  duration: number;
}

/** Glowing magma cracks burned across the defender's armour. */
export interface LavaPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  direction: [number, number, number];
  height: number;
  scale: number;
}

/** The enemy's crown / head launched off by the execution cleave. */
export interface DecapPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  height: number;
  direction: [number, number, number];
}

/** Temporary molten crater burned into the captured square. */
export interface CraterPayload {
  key: number;
  position: [number, number, number];
  color: Color;
}

/** Rising embers around a victorious warrior. */
export interface EmberPayload {
  key: number;
  position: [number, number, number];
  color: Color;
}

/** Footstep dust & spark puff kicked up on the tile during sprint. */
export interface FootstepPayload {
  key: number;
  position: [number, number, number];
  color: Color;
  direction: [number, number, number];
}

interface FxState {
  burst: BurstPayload | null;
  slash: SlashPayload | null;
  trail: TrailPayload | null;
  vortex: VortexPayload | null;
  sparks: SparksPayload | null;
  lava: LavaPayload | null;
  decap: DecapPayload | null;
  crater: CraterPayload | null;
  embers: EmberPayload | null;
  footstep: FootstepPayload | null;
  bisect: BisectPayload | null;
  towerLaser: TowerLaserPayload | null;
  arcaneCast: ArcaneCastPayload | null;

  triggerBurst: (
    position: [number, number, number],
    color: Color,
    height?: number
  ) => void;
  triggerSlash: (
    position: [number, number, number],
    color: Color,
    direction?: [number, number, number],
    height?: number,
    scale?: number,
    double?: boolean,
    horizontal?: boolean,
    tilt?: number
  ) => void;
  triggerTrail: (
    position: [number, number, number],
    color: Color,
    direction?: [number, number, number],
    height?: number
  ) => void;
  triggerVortex: (position: [number, number, number], color: Color) => void;
  triggerSparks: (
    position: [number, number, number],
    color: Color,
    direction?: [number, number, number],
    count?: number,
    steel?: boolean
  ) => void;
  triggerLava: (
    position: [number, number, number],
    color: Color,
    direction?: [number, number, number],
    height?: number,
    scale?: number
  ) => void;
  triggerDecap: (
    position: [number, number, number],
    color: Color,
    height?: number,
    direction?: [number, number, number]
  ) => void;
  triggerCrater: (position: [number, number, number], color: Color) => void;
  triggerEmbers: (position: [number, number, number], color: Color) => void;
  triggerFootstep: (
    position: [number, number, number],
    color: Color,
    direction?: [number, number, number]
  ) => void;
  triggerBisect: (
    position: [number, number, number],
    color: Color,
    pieceType: PieceSymbol,
    height: number,
    direction: [number, number, number],
    cutSlideDir: [number, number, number],
    duration?: number
  ) => void;
  triggerTowerLaser: (
    origin: [number, number, number],
    target: [number, number, number],
    color: Color,
    chargeDuration?: number,
    beamDuration?: number
  ) => void;
  triggerArcaneCast: (
    origin: [number, number, number],
    target: [number, number, number],
    color: Color,
    chargeDuration?: number,
    travelDuration?: number
  ) => void;
}

let fxKey = 0;

const FORWARD: [number, number, number] = [0, 0, 1];

export const useFxStore = create<FxState>((set) => ({
  burst: null,
  slash: null,
  trail: null,
  vortex: null,
  sparks: null,
  lava: null,
  decap: null,
  crater: null,
  embers: null,
  footstep: null,
  bisect: null,
  towerLaser: null,
  arcaneCast: null,

  triggerBurst: (position, color, height) =>
    set({ burst: { key: ++fxKey, position, color, height } }),

  triggerSlash: (position, color, direction, height, scale, double, horizontal, tilt) =>
    set({
      slash: {
        key: ++fxKey,
        position,
        color,
        direction: direction ?? FORWARD,
        height,
        scale,
        double,
        horizontal,
        tilt,
      },
    }),

  triggerTrail: (position, color, direction, height) =>
    set({
      trail: {
        key: ++fxKey,
        position,
        color,
        direction: direction ?? FORWARD,
        height: height ?? 0.9,
      },
    }),

  triggerVortex: (position, color) =>
    set({ vortex: { key: ++fxKey, position, color } }),

  triggerSparks: (position, color, direction, count = 34, steel = false) =>
    set({
      sparks: {
        key: ++fxKey,
        position,
        color,
        direction: direction ?? FORWARD,
        count,
        steel,
      },
    }),

  triggerLava: (position, color, direction, height = 0.6, scale = 1) =>
    set({
      lava: {
        key: ++fxKey,
        position,
        color,
        direction: direction ?? FORWARD,
        height,
        scale,
      },
    }),

  triggerDecap: (position, color, height = 1, direction) =>
    set({
      decap: {
        key: ++fxKey,
        position,
        color,
        height,
        direction: direction ?? FORWARD,
      },
    }),

  triggerCrater: (position, color) =>
    set({ crater: { key: ++fxKey, position, color } }),

  triggerEmbers: (position, color) =>
    set({ embers: { key: ++fxKey, position, color } }),

  triggerFootstep: (position, color, direction) =>
    set({
      footstep: {
        key: ++fxKey,
        position,
        color,
        direction: direction ?? FORWARD,
      },
    }),

  triggerBisect: (position, color, pieceType, height, direction, cutSlideDir, duration = 0.28) =>
    set({
      bisect: {
        key: ++fxKey,
        position,
        color,
        pieceType,
        height,
        direction,
        cutSlideDir,
        duration,
      },
    }),

  triggerTowerLaser: (origin, target, color, chargeDuration = 0.5, beamDuration = 1.65) =>
    set({
      towerLaser: {
        key: ++fxKey,
        origin,
        target,
        color,
        chargeDuration,
        beamDuration,
      },
    }),

  triggerArcaneCast: (origin, target, color, chargeDuration = 0.55, travelDuration = 1.35) =>
    set({
      arcaneCast: {
        key: ++fxKey,
        origin,
        target,
        color,
        chargeDuration,
        travelDuration,
      },
    }),
}));
