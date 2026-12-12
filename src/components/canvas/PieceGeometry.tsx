"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import type { Color, PieceSymbol } from "chess.js";

export const CYAN = 0x2fe4ff;
export const CRIMSON = 0xff2a4d;
export const AMBER = 0xffa62b;

/* ------------------------------------------------------------------ */
/* COMBAT RIG CONSTANTS                                                */
/* ------------------------------------------------------------------ */

/** Neutral emissive intensity for the statue pose (~63% lower for gritty realism). */
export const GLOW_REST = 0.95;
/** Combat flare for the visor / chest core. */
export const GLOW_COMBAT = 2.15;
/** Arms are folded inside the statue silhouette until combat begins. */
export const ARM_HIDDEN_SCALE = 0.001;
/** Generic legs are tucked up inside the robe until combat begins. */
export const LEG_HIDDEN_SCALE_Y = 0.56;
/** The knight's forelegs are visible at all times in their resting stance. */
export const KNIGHT_LEG_REST_X = 0.24;

const RADIAL = 28;

export interface SprintGaitState {
  active: boolean;
  phase: number;
  cadence: number;
  weight: number;
  color: Color;
  dirX: number;
  dirZ: number;
  lastStepHalf: number;
  isLeaper: boolean;
}

export function createDefaultSprintState(): SprintGaitState {
  return {
    active: false,
    phase: 0,
    cadence: 16,
    weight: 0,
    color: "w",
    dirX: 0,
    dirZ: 1,
    lastStepHalf: -1,
    isLeaper: false,
  };
}

/**
 * Every piece exposes the same articulated skeleton. The camera director
 * animates these nodes directly during a capture cinematic.
 */
export interface PieceRig {
  root: THREE.Group | null;
  base: THREE.Group | null;
  torso: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  leftKnee: THREE.Group | null;
  rightKnee: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  weapon: THREE.Group | null;
  shield: THREE.Group | null;
  glow: THREE.MeshStandardMaterial | null;
  kind: PieceSymbol;
  height: number;
  sprint: SprintGaitState;
}

interface RigConfig {
  /** Height of the hip / torso pivot. */
  hip: number;
  shoulderY: number;
  shoulderX: number;
  legX: number;
  /** Visible leg length when fully extended. */
  legLength: number;
  /** Approximate silhouette height, used to frame close-ups & katana scale. */
  height: number;
}

const RIG_CONFIG: Record<PieceSymbol, RigConfig> = {
  p: { hip: 0.28, shoulderY: 0.42, shoulderX: 0.145, legX: 0.078, legLength: 0.26, height: 0.74 },
  r: { hip: 0.36, shoulderY: 0.5, shoulderX: 0.215, legX: 0.105, legLength: 0.34, height: 0.94 },
  n: { hip: 0.27, shoulderY: 0.36, shoulderX: 0.14, legX: 0.095, legLength: 0.24, height: 0.88 },
  b: { hip: 0.36, shoulderY: 0.49, shoulderX: 0.155, legX: 0.09, legLength: 0.34, height: 1.18 },
  q: { hip: 0.4, shoulderY: 0.62, shoulderX: 0.175, legX: 0.098, legLength: 0.38, height: 1.28 },
  k: { hip: 0.44, shoulderY: 0.66, shoulderX: 0.205, legX: 0.11, legLength: 0.42, height: 1.42 },
};

const BASE_CONFIG: Record<PieceSymbol, { radius: number; studs: number }> = {
  p: { radius: 0.245, studs: 0 },
  r: { radius: 0.275, studs: 6 },
  n: { radius: 0.26, studs: 4 },
  b: { radius: 0.26, studs: 4 },
  q: { radius: 0.285, studs: 5 },
  k: { radius: 0.3, studs: 6 },
};

export function accentColor(color: Color) {
  return color === "w" ? CYAN : CRIMSON;
}

let cachedBrushedTex: THREE.CanvasTexture | null = null;
let cachedShadowTex: THREE.CanvasTexture | null = null;

function getBrushedMetalTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (cachedBrushedTex) return cachedBrushedTex;

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#b8b8b8";
  ctx.fillRect(0, 0, size, size);

  // Subtle anisotropic brushed titanium grain
  for (let y = 0; y < size; y++) {
    const shade = 155 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 14 + Math.random() * 44;
    const v = 130 + Math.floor(Math.random() * 110);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  cachedBrushedTex = tex;
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (cachedShadowTex) return cachedShadowTex;

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.88)");
  grad.addColorStop(0.45, "rgba(0, 0, 0, 0.55)");
  grad.addColorStop(0.75, "rgba(0, 0, 0, 0.18)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedShadowTex = tex;
  return tex;
}

interface PieceMaterials {
  body: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  glow: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  katanaSteel: THREE.MeshStandardMaterial;
  katanaEdge: THREE.MeshStandardMaterial;
  halo: THREE.MeshBasicMaterial;
}

function usePieceMaterials(color: Color): PieceMaterials {
  return useMemo(() => {
    const accent = accentColor(color);
    const isWhite = color === "w";
    const brushedMap = getBrushedMetalTexture();

    // Brushed dark titanium / Damascus steel (white) or carved obsidian (black)
    const body = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x627382 : 0x1e181d,
      emissive: accent,
      emissiveIntensity: 0.03,
      metalness: isWhite ? 0.84 : 0.78,
      roughness: isWhite ? 0.24 : 0.27,
      bumpMap: brushedMap,
      bumpScale: 0.0045,
      roughnessMap: brushedMap,
      flatShading: false,
      envMapIntensity: 1.8,
    });
    // Machined Damascus / dark gunmetal trim with subtle accent anodizing
    const trim = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xc2d0dc : 0x996b78,
      emissive: accent,
      emissiveIntensity: 0.09,
      metalness: 0.92,
      roughness: 0.19,
      bumpMap: brushedMap,
      bumpScale: 0.0025,
      flatShading: false,
      envMapIntensity: 1.95,
    });
    // Matte forged iron / carbon joints & recesses
    const dark = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x12181f : 0x140c10,
      emissive: accent,
      emissiveIntensity: 0.02,
      metalness: 0.74,
      roughness: 0.36,
      flatShading: false,
      envMapIntensity: 1.1,
    });
    // Grounded recessed energy inlay (toned down ~63% from arcade bloom)
    const glow = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: GLOW_REST,
      metalness: 0.38,
      roughness: 0.18,
      flatShading: false,
    });
    // Forged dark-steel katana blade body
    const katanaSteel = new THREE.MeshStandardMaterial({
      color: 0x262d34,
      metalness: 0.94,
      roughness: 0.18,
      bumpMap: brushedMap,
      bumpScale: 0.003,
      envMapIntensity: 2.1,
    });
    // Razor-thin subtle glowing katana cutting edge (emissiveIntensity: 0.65)
    const katanaEdge = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xaeefff : 0xff94a8,
      emissive: accent,
      emissiveIntensity: 0.65,
      metalness: 0.65,
      roughness: 0.16,
    });
    const halo = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { body, trim, glow, dark, katanaSteel, katanaEdge, halo };
  }, [color]);
}

function buildLathe(points: [number, number][], segments = RADIAL): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

interface PieceModelProps {
  type: PieceSymbol;
  color: Color;
  ghosted?: boolean;
  onRig?: (rig: PieceRig) => void;
}

export function PieceModel({ type, color, onRig }: PieceModelProps) {
  const m = usePieceMaterials(color);
  const cfg = RIG_CONFIG[type];

  const baseRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const weaponRef = useRef<THREE.Group>(null);
  const shieldRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    if (!onRig) return;
    onRig({
      root: null,
      base: baseRef.current,
      torso: torsoRef.current,
      leftLeg: leftLegRef.current,
      rightLeg: rightLegRef.current,
      leftKnee: leftKneeRef.current,
      rightKnee: rightKneeRef.current,
      leftArm: leftArmRef.current,
      rightArm: rightArmRef.current,
      weapon: weaponRef.current,
      shield: shieldRef.current,
      glow: m.glow,
      kind: type,
      height: cfg.height,
      sprint: createDefaultSprintState(),
    });
  }, [onRig, m, type, cfg.height]);

  const baseCfg = BASE_CONFIG[type];
  const base = <PlinthBase m={m} radius={baseCfg.radius} studs={baseCfg.studs} />;

  const arms = (
    <>
      <Arm
        m={m}
        side={-1}
        groupRef={leftArmRef}
        position={[-cfg.shoulderX, cfg.shoulderY, 0]}
      >
        <TowerShield m={m} groupRef={shieldRef} size={cfg.hip} />
      </Arm>
      <Arm
        m={m}
        side={1}
        groupRef={rightArmRef}
        position={[cfg.shoulderX, cfg.shoulderY, 0]}
      >
        <EnergyKatana m={m} groupRef={weaponRef} warriorHeight={cfg.height} />
      </Arm>
    </>
  );

  if (type === "n") {
    return (
      <group>
        <group ref={baseRef}>{base}</group>

        {/* Warhorse forelegs stay visible and articulate during gallop */}
        <KnightForeleg m={m} side={-1} groupRef={leftLegRef} />
        <KnightForeleg m={m} side={1} groupRef={rightLegRef} />

        <group ref={torsoRef} position={[0, cfg.hip, 0]}>
          <group position={[0, -cfg.hip, 0]}>
            <KnightBody m={m} />
            {arms}
          </group>
        </group>
      </group>
    );
  }

  return (
    <group>
      <group ref={baseRef}>{base}</group>

      <group ref={torsoRef} position={[0, cfg.hip, 0]}>
        <group position={[0, -cfg.hip, 0]}>
          <PieceBody type={type} m={m} />
          {arms}
        </group>
      </group>

      <Leg
        m={m}
        groupRef={leftLegRef}
        kneeRef={leftKneeRef}
        position={[-cfg.legX, cfg.hip, 0]}
        length={cfg.legLength}
      />
      <Leg
        m={m}
        groupRef={rightLegRef}
        kneeRef={rightKneeRef}
        position={[cfg.legX, cfg.hip, 0]}
        length={cfg.legLength}
      />
    </group>
  );
}

function PieceBody({ type, m }: { type: PieceSymbol; m: PieceMaterials }) {
  switch (type) {
    case "p":
      return <PawnBody m={m} />;
    case "r":
      return <RookBody m={m} />;
    case "b":
      return <BishopBody m={m} />;
    case "q":
      return <QueenBody m={m} />;
    case "k":
      return <KingBody m={m} />;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* ARTICULATED LIMBS & PROPORTIONAL ENERGY KATANA (~0.65x HEIGHT)      */
/* ------------------------------------------------------------------ */

function Arm({
  m,
  side,
  groupRef,
  position,
  children,
}: {
  m: PieceMaterials;
  side: 1 | -1;
  groupRef: RefObject<THREE.Group | null>;
  position: [number, number, number];
  children?: ReactNode;
}) {
  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, 0, -side * 0.5]}
      visible={false}
      scale={ARM_HIDDEN_SCALE}
    >
      {/* Sleek shoulder pauldron */}
      <mesh castShadow material={m.body}>
        <sphereGeometry args={[0.058, 16, 12]} />
      </mesh>
      <mesh
        position={[side * 0.008, 0.022, 0]}
        rotation={[0, 0, side * 0.32]}
        castShadow
        material={m.trim}
      >
        <boxGeometry args={[0.105, 0.024, 0.095]} />
      </mesh>
      <mesh position={[side * 0.02, 0.012, 0.028]} material={m.glow}>
        <sphereGeometry args={[0.016, 12, 10]} />
      </mesh>

      {/* Upper arm */}
      <mesh position={[0, -0.088, 0]} castShadow material={m.body}>
        <cylinderGeometry args={[0.026, 0.034, 0.13, 14]} />
      </mesh>

      {/* Elbow joint */}
      <mesh position={[0, -0.158, 0]} material={m.trim}>
        <sphereGeometry args={[0.026, 12, 10]} />
      </mesh>

      {/* Forearm */}
      <mesh position={[0, -0.215, 0.004]} castShadow material={m.body}>
        <cylinderGeometry args={[0.024, 0.03, 0.105, 14]} />
      </mesh>

      {/* Cyber gauntlet */}
      <mesh position={[0, -0.276, 0.012]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.032, 0.036, 0.054, 14]} />
      </mesh>
      <mesh position={[0, -0.276, 0.04]} material={m.glow}>
        <boxGeometry args={[0.03, 0.012, 0.012]} />
      </mesh>

      {children}
    </group>
  );
}

function Leg({
  m,
  groupRef,
  kneeRef,
  position,
  length,
}: {
  m: PieceMaterials;
  groupRef: RefObject<THREE.Group | null>;
  kneeRef: RefObject<THREE.Group | null>;
  position: [number, number, number];
  length: number;
}) {
  return (
    <group
      ref={groupRef}
      position={position}
      visible={false}
      scale={[1, LEG_HIDDEN_SCALE_Y, 1]}
    >
      {/* Thigh */}
      <mesh position={[0, -length * 0.3, 0]} castShadow material={m.body}>
        <cylinderGeometry args={[0.036, 0.048, length * 0.56, 14]} />
      </mesh>

      {/* Articulated knee pivot wrapping shin & armored boot */}
      <group ref={kneeRef} position={[0, -length * 0.58, 0]}>
        <mesh material={m.trim}>
          <sphereGeometry args={[0.032, 12, 10]} />
        </mesh>

        {/* Shin */}
        <mesh position={[0, -length * 0.21, 0.006]} castShadow material={m.body}>
          <cylinderGeometry args={[0.025, 0.035, length * 0.44, 14]} />
        </mesh>
        <mesh position={[0, -length * 0.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glow}>
          <torusGeometry args={[0.032, 0.005, 8, 18]} />
        </mesh>

        {/* Armored greave foot */}
        <mesh position={[0, -length * 0.42, 0.032]} castShadow material={m.trim}>
          <boxGeometry args={[0.066, 0.032, 0.12]} />
        </mesh>
      </group>
    </group>
  );
}

function KnightForeleg({
  m,
  side,
  groupRef,
}: {
  m: PieceMaterials;
  side: 1 | -1;
  groupRef: RefObject<THREE.Group | null>;
}) {
  return (
    <group
      ref={groupRef}
      position={[side * 0.095, 0.22, 0.125]}
      rotation={[KNIGHT_LEG_REST_X, 0, 0]}
    >
      <mesh castShadow material={m.body}>
        <cylinderGeometry args={[0.036, 0.048, 0.21, 16]} />
      </mesh>
      <mesh position={[0, -0.11, 0.012]} material={m.trim}>
        <cylinderGeometry args={[0.03, 0.042, 0.045, 16]} />
      </mesh>
    </group>
  );
}

/**
 * Forged dark-steel samurai katana scaled proportionally to ~0.65x of warrior height,
 * with only a razor-thin, subtle glowing edge line (emissiveIntensity: 0.65).
 */
function EnergyKatana({
  m,
  groupRef,
  warriorHeight,
}: {
  m: PieceMaterials;
  groupRef: RefObject<THREE.Group | null>;
  warriorHeight: number;
}) {
  const katanaScale = warriorHeight * 0.65;

  return (
    <group ref={groupRef} position={[0, -0.295, 0.022]} visible={false} scale={ARM_HIDDEN_SCALE}>
      <group scale={katanaScale}>
        {/* Tsuka (wrapped dark grip) */}
        <mesh position={[0, -0.02, 0]} material={m.dark}>
          <cylinderGeometry args={[0.02, 0.022, 0.16, 14]} />
        </mesh>
        {/* Kashira forged pommel */}
        <mesh position={[0, 0.068, 0]} material={m.trim}>
          <cylinderGeometry args={[0.024, 0.022, 0.024, 14]} />
        </mesh>
        {/* Compact dark steel Tsuba guard */}
        <mesh position={[0, -0.105, 0]} material={m.trim}>
          <cylinderGeometry args={[0.058, 0.058, 0.015, 20]} />
        </mesh>

        {/* Forged dark-steel blade flat & spine (mune) */}
        <mesh position={[0, -0.47, -0.002]} material={m.katanaSteel}>
          <boxGeometry args={[0.013, 0.72, 0.036]} />
        </mesh>
        {/* Machined steel spine ridge */}
        <mesh position={[0, -0.47, -0.018]} material={m.trim}>
          <boxGeometry args={[0.015, 0.72, 0.008]} />
        </mesh>
        {/* Razor-thin subtle glowing cutting edge */}
        <mesh position={[0, -0.47, 0.018]} material={m.katanaEdge}>
          <boxGeometry args={[0.005, 0.72, 0.006]} />
        </mesh>
        {/* Forged steel kissaki point */}
        <mesh
          position={[0, -0.885, 0]}
          rotation={[Math.PI, 0, 0]}
          scale={[0.38, 1, 1.05]}
          material={m.katanaSteel}
        >
          <coneGeometry args={[0.021, 0.11, 10]} />
        </mesh>
        <mesh
          position={[0, -0.885, 0.014]}
          rotation={[Math.PI, 0, 0]}
          scale={[0.25, 1, 0.3]}
          material={m.katanaEdge}
        >
          <coneGeometry args={[0.012, 0.11, 8]} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* TOWER SHIELD - compact cyber buckler on left forearm                */
/* ------------------------------------------------------------------ */

function TowerShield({
  m,
  groupRef,
  size,
}: {
  m: PieceMaterials;
  groupRef: RefObject<THREE.Group | null>;
  size: number;
}) {
  const s = THREE.MathUtils.clamp(size / 0.38, 0.68, 1.05);

  return (
    <group ref={groupRef} position={[0, -0.2, 0.065]} scale={s}>
      <mesh castShadow material={m.dark}>
        <cylinderGeometry args={[0.105, 0.105, 0.024, 18]} />
      </mesh>
      <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]} material={m.trim}>
        <torusGeometry args={[0.095, 0.012, 8, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.02]} material={m.glow}>
        <sphereGeometry args={[0.036, 14, 12]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* SHARED PLINTH BASE                                                  */
/* ------------------------------------------------------------------ */

function PlinthBase({
  m,
  radius = 0.26,
  studs = 0,
}: {
  m: PieceMaterials;
  radius?: number;
  studs?: number;
}) {
  return (
    <group>
      {/* Soft holographic under-halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={m.halo}>
        <circleGeometry args={[radius * 1.48, 36]} />
      </mesh>

      {/* Bottom beveled skirt */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow material={m.dark}>
        <cylinderGeometry args={[radius * 0.94, radius * 1.12, 0.06, RADIAL]} />
      </mesh>
      {/* Main smooth tier */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow material={m.body}>
        <cylinderGeometry args={[radius * 0.8, radius * 0.95, 0.048, RADIAL]} />
      </mesh>
      {/* Upper bevel collar */}
      <mesh position={[0, 0.116, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[radius * 0.68, radius * 0.81, 0.03, RADIAL]} />
      </mesh>
      {/* Bright energy ring */}
      <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glow}>
        <torusGeometry args={[radius * 0.65, 0.009, 10, 32]} />
      </mesh>

      {/* Accent bevel studs */}
      {studs > 0 &&
        Array.from({ length: studs }).map((_, i) => {
          const a = (i / studs) * Math.PI * 2;
          return (
            <mesh
              key={`stud-${i}`}
              position={[
                Math.cos(a) * radius * 0.88,
                0.064,
                Math.sin(a) * radius * 0.88,
              ]}
              castShadow
              material={m.trim}
            >
              <sphereGeometry args={[0.017, 10, 8]} />
            </mesh>
          );
        })}
    </group>
  );
}

function EnergyBand({
  m,
  y,
  radius,
  tube = 0.008,
  segments = 32,
  vertical = false,
}: {
  m: PieceMaterials;
  y: number;
  radius: number;
  tube?: number;
  segments?: number;
  vertical?: boolean;
}) {
  return (
    <mesh
      position={[0, y, 0]}
      rotation={vertical ? [0, Math.PI / 2, 0] : [Math.PI / 2, 0, 0]}
      material={m.glow}
    >
      <torusGeometry args={[radius, tube, 10, segments]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* 1. PAWN - compact rounded cyber-sentinel with visor slit            */
/* ------------------------------------------------------------------ */
function PawnBody({ m }: { m: PieceMaterials }) {
  const shaftGeo = useMemo(
    () =>
      buildLathe([
        [0.175, 0.14],
        [0.185, 0.17],
        [0.145, 0.24],
        [0.105, 0.34],
        [0.09, 0.42],
        [0.125, 0.455],
        [0.125, 0.48],
        [0.085, 0.495],
      ]),
    []
  );

  return (
    <group>
      {/* Smooth tapered cyber-sentinel body */}
      <mesh geometry={shaftGeo} castShadow receiveShadow material={m.body} />

      {/* Collar trim & glowing waist belt */}
      <mesh position={[0, 0.468, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.128, 0.128, 0.026, RADIAL]} />
      </mesh>
      <EnergyBand m={m} y={0.31} radius={0.12} tube={0.0075} />

      {/* Compact rounded dome helmet */}
      <mesh position={[0, 0.605, 0]} scale={[1, 1.04, 1.04]} castShadow material={m.body}>
        <sphereGeometry args={[0.128, 28, 22]} />
      </mesh>

      {/* Curved dark visor mask & glowing horizontal visor slit */}
      <mesh position={[0, 0.605, 0.008]} material={m.dark}>
        <cylinderGeometry args={[0.129, 0.129, 0.052, 24, 1, false, -0.78, 1.56]} />
      </mesh>
      <mesh position={[0, 0.606, 0.011]} material={m.glow}>
        <cylinderGeometry args={[0.131, 0.131, 0.018, 24, 1, false, -0.62, 1.24]} />
      </mesh>

      {/* Subtle rounded dorsal crest */}
      <mesh position={[0, 0.72, -0.02]} rotation={[-0.22, 0, 0]} castShadow material={m.trim}>
        <boxGeometry args={[0.026, 0.055, 0.1]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 2. ROOK - unmistakable crenellated castle tower with glowing core   */
/* ------------------------------------------------------------------ */
function RookBody({ m }: { m: PieceMaterials }) {
  const towerGeo = useMemo(
    () =>
      buildLathe([
        [0.225, 0.14],
        [0.235, 0.18],
        [0.205, 0.25],
        [0.182, 0.45],
        [0.188, 0.56],
        [0.232, 0.635],
        [0.244, 0.675],
        [0.244, 0.705],
        [0.175, 0.705],
        [0.175, 0.66],
        [0, 0.66],
      ]),
    []
  );

  const merlons = 6;

  return (
    <group>
      {/* Smooth beveled castle tower shaft */}
      <mesh geometry={towerGeo} castShadow receiveShadow material={m.body} />

      {/* Tower trim band & glowing turret ring */}
      <mesh position={[0, 0.615, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.226, 0.195, 0.036, RADIAL]} />
      </mesh>
      <EnergyBand m={m} y={0.37} radius={0.196} tube={0.009} />
      <EnergyBand m={m} y={0.688} radius={0.248} tube={0.0085} />

      {/* 4 vertical arrow-slit energy ports on tower wall */}
      {[0, 1, 2, 3].map((i) => (
        <group key={`slit-${i}`} rotation={[0, (i / 4) * Math.PI * 2, 0]}>
          <mesh position={[0, 0.44, 0.188]} material={m.dark}>
            <boxGeometry args={[0.048, 0.18, 0.018]} />
          </mesh>
          <mesh position={[0, 0.44, 0.194]} material={m.glow}>
            <boxGeometry args={[0.022, 0.15, 0.014]} />
          </mesh>
        </group>
      ))}

      {/* 6 unmistakable crenellated castle battlements (merlons) */}
      {Array.from({ length: merlons }).map((_, i) => {
        const a = (i / merlons) * Math.PI * 2;
        return (
          <group key={`merlon-${i}`} rotation={[0, a, 0]}>
            <mesh position={[0, 0.765, 0.205]} castShadow material={m.body}>
              <boxGeometry args={[0.105, 0.12, 0.072]} />
            </mesh>
            <mesh position={[0, 0.832, 0.205]} castShadow material={m.trim}>
              <boxGeometry args={[0.114, 0.022, 0.08]} />
            </mesh>
          </group>
        );
      })}

      {/* Glowing plasma energy core inside the top battlements */}
      <mesh position={[0, 0.785, 0]} material={m.glow}>
        <sphereGeometry args={[0.074, 22, 16]} />
      </mesh>
      <mesh position={[0, 0.785, 0]} rotation={[0.45, 0, 0.35]} material={m.trim}>
        <torusGeometry args={[0.112, 0.009, 10, 28]} />
      </mesh>
      <mesh position={[0, 0.785, 0]}>
        <sphereGeometry args={[0.115, 18, 14]} />
        <meshBasicMaterial
          color={m.glow.color}
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 3. KNIGHT - clean sculpted armored horse head, neck, and mane       */
/* ------------------------------------------------------------------ */
function KnightBody({ m }: { m: PieceMaterials }) {
  const horseGeo = useMemo(() => {
    const shape = new THREE.Shape();
    // Profile in (x = forward +Z, y = height)
    shape.moveTo(-0.145, 0.25);
    shape.bezierCurveTo(-0.175, 0.42, -0.14, 0.62, -0.04, 0.78);
    shape.quadraticCurveTo(0.05, 0.81, 0.14, 0.72);
    shape.lineTo(0.255, 0.59);
    shape.quadraticCurveTo(0.275, 0.545, 0.235, 0.51);
    shape.lineTo(0.145, 0.515);
    shape.quadraticCurveTo(0.06, 0.56, 0.03, 0.49);
    shape.bezierCurveTo(0.085, 0.41, 0.13, 0.33, 0.135, 0.25);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.024,
      bevelSegments: 5,
      curveSegments: 20,
    });
    // Rotate so +X becomes +Z forward, and center on X=0
    extrude.translate(0, 0, -0.055);
    extrude.rotateY(-Math.PI / 2);
    extrude.computeVertexNormals();
    return extrude;
  }, []);

  return (
    <group>
      {/* Smooth armored chest & haunch */}
      <mesh position={[0, 0.24, -0.015]} castShadow receiveShadow material={m.body}>
        <cylinderGeometry args={[0.165, 0.215, 0.2, RADIAL]} />
      </mesh>
      <EnergyBand m={m} y={0.275} radius={0.188} tube={0.0085} />

      {/* Rear haunch legs */}
      {[-1, 1].map((s) => (
        <group key={`rear-leg-${s}`} position={[s * 0.105, 0.22, -0.11]} rotation={[-0.22, 0, 0]}>
          <mesh castShadow material={m.body}>
            <cylinderGeometry args={[0.038, 0.05, 0.2, 16]} />
          </mesh>
          <mesh position={[0, -0.105, 0.01]} material={m.trim}>
            <cylinderGeometry args={[0.032, 0.044, 0.045, 16]} />
          </mesh>
        </group>
      ))}

      {/* Sculpted armored horse neck & head */}
      <mesh geometry={horseGeo} castShadow receiveShadow material={m.body} />

      {/* Sleek armored brow & muzzle ridge */}
      <mesh position={[0, 0.675, 0.155]} rotation={[0.72, 0, 0]} castShadow material={m.trim}>
        <boxGeometry args={[0.088, 0.22, 0.036]} />
      </mesh>
      <mesh position={[0, 0.35, 0.145]} rotation={[-0.3, 0, 0]} castShadow material={m.trim}>
        <boxGeometry args={[0.145, 0.14, 0.055]} />
      </mesh>

      {/* Segmented cyber-mane along the neck crest */}
      {[0, 1, 2, 3, 4].map((i) => (
        <group
          key={`mane-${i}`}
          position={[0, 0.36 + i * 0.092, -0.145 + i * 0.022]}
          rotation={[0.44 - i * 0.08, 0, 0]}
        >
          <mesh castShadow material={m.trim}>
            <boxGeometry args={[0.044, 0.095, 0.055]} />
          </mesh>
          <mesh position={[0, 0, -0.028]} material={m.glow}>
            <boxGeometry args={[0.02, 0.08, 0.012]} />
          </mesh>
        </group>
      ))}

      {/* Sculpted pointed ears */}
      {[-1, 1].map((s) => (
        <mesh
          key={`ear-${s}`}
          position={[s * 0.052, 0.825, -0.025]}
          rotation={[0.2, 0, -s * 0.18]}
          castShadow
          material={m.trim}
        >
          <coneGeometry args={[0.024, 0.1, 14]} />
        </mesh>
      ))}

      {/* Glowing cyber-visor eyes */}
      {[-1, 1].map((s) => (
        <mesh
          key={`eye-${s}`}
          position={[s * 0.072, 0.66, 0.135]}
          rotation={[0.35, s * 0.3, 0]}
          material={m.glow}
        >
          <boxGeometry args={[0.022, 0.02, 0.058]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 4. BISHOP - tall pointed miter dome with glowing vertical slit      */
/* ------------------------------------------------------------------ */
function BishopBody({ m }: { m: PieceMaterials }) {
  const bodyGeo = useMemo(
    () =>
      buildLathe([
        [0.195, 0.14],
        [0.205, 0.18],
        [0.155, 0.3],
        [0.115, 0.48],
        [0.095, 0.64],
        [0.142, 0.68],
        [0.142, 0.705],
        [0.1, 0.72],
      ]),
    []
  );

  const miterGeo = useMemo(
    () =>
      buildLathe([
        [0.102, 0.71],
        [0.145, 0.79],
        [0.142, 0.89],
        [0.112, 0.99],
        [0.064, 1.07],
        [0.018, 1.13],
        [0, 1.145],
      ]),
    []
  );

  return (
    <group>
      {/* Sleek robed shaft */}
      <mesh geometry={bodyGeo} castShadow receiveShadow material={m.body} />

      {/* Collar & waist energy bands */}
      <mesh position={[0, 0.692, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.146, 0.146, 0.026, RADIAL]} />
      </mesh>
      <EnergyBand m={m} y={0.38} radius={0.138} tube={0.008} />
      <EnergyBand m={m} y={0.72} radius={0.165} tube={0.0075} />

      {/* Tall pointed miter dome */}
      <mesh geometry={miterGeo} castShadow receiveShadow material={m.body} />

      {/* Recessed miter cleft & unmistakable glowing vertical slit */}
      <mesh position={[0, 0.91, 0.118]} rotation={[-0.16, 0, 0]} material={m.dark}>
        <boxGeometry args={[0.044, 0.25, 0.045]} />
      </mesh>
      <mesh position={[0, 0.91, 0.136]} rotation={[-0.16, 0, 0]} material={m.glow}>
        <boxGeometry args={[0.02, 0.22, 0.02]} />
      </mesh>

      {/* Front robe vertical energy seam */}
      <mesh position={[0, 0.48, 0.112]} rotation={[-0.1, 0, 0]} material={m.glow}>
        <boxGeometry args={[0.016, 0.24, 0.014]} />
      </mesh>

      {/* Miter apex finial orb */}
      <mesh position={[0, 1.16, 0]} material={m.glow}>
        <sphereGeometry args={[0.036, 18, 14]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 5. QUEEN - tall slender regal figure with a 5-point crown           */
/* ------------------------------------------------------------------ */
function QueenBody({ m }: { m: PieceMaterials }) {
  const gownGeo = useMemo(
    () =>
      buildLathe([
        [0.215, 0.14],
        [0.225, 0.18],
        [0.165, 0.34],
        [0.108, 0.54],
        [0.095, 0.64],
        [0.132, 0.76],
        [0.082, 0.84],
        [0.125, 0.875],
        [0.125, 0.9],
        [0.074, 0.915],
      ]),
    []
  );

  const crownPoints = 5;

  return (
    <group>
      {/* Tall slender regal gown & bodice */}
      <mesh geometry={gownGeo} castShadow receiveShadow material={m.body} />

      {/* Waist energy belt & collar trim */}
      <EnergyBand m={m} y={0.58} radius={0.106} tube={0.0085} />
      <mesh position={[0, 0.885, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.13, 0.13, 0.024, RADIAL]} />
      </mesh>

      {/* Delicate sternum arcane core & floating halo */}
      <mesh position={[0, 0.75, 0.128]} material={m.glow}>
        <sphereGeometry args={[0.026, 16, 12]} />
      </mesh>
      <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glow}>
        <torusGeometry args={[0.168, 0.007, 10, 32]} />
      </mesh>

      {/* Slender head */}
      <mesh position={[0, 0.985, 0]} scale={[1, 1.08, 1]} castShadow material={m.body}>
        <sphereGeometry args={[0.088, 24, 18]} />
      </mesh>
      <mesh position={[0, 0.99, 0.008]} material={m.glow}>
        <cylinderGeometry args={[0.09, 0.09, 0.015, 22, 1, false, -0.55, 1.1]} />
      </mesh>

      {/* Coronet band */}
      <mesh position={[0, 1.065, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.122, 0.096, 0.044, RADIAL]} />
      </mesh>

      {/* 5-point regal crown */}
      {Array.from({ length: crownPoints }).map((_, i) => {
        const a = (i / crownPoints) * Math.PI * 2;
        return (
          <group key={`crown-${i}`} rotation={[0, a, 0]}>
            <mesh position={[0, 1.15, 0.106]} rotation={[0.14, 0, 0]} castShadow material={m.trim}>
              <coneGeometry args={[0.026, 0.135, 14]} />
            </mesh>
            <mesh position={[0, 1.225, 0.116]} material={m.glow}>
              <sphereGeometry args={[0.022, 14, 12]} />
            </mesh>
          </group>
        );
      })}

      {/* Central sovereign orb */}
      <mesh position={[0, 1.15, 0]} material={m.glow}>
        <sphereGeometry args={[0.044, 18, 14]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 6. KING - tallest sovereign with unmistakable 3D cross finial       */
/* ------------------------------------------------------------------ */
function KingBody({ m }: { m: PieceMaterials }) {
  const robeGeo = useMemo(
    () =>
      buildLathe([
        [0.235, 0.14],
        [0.245, 0.18],
        [0.185, 0.34],
        [0.138, 0.54],
        [0.172, 0.74],
        [0.188, 0.84],
        [0.105, 0.89],
        [0.155, 0.925],
        [0.155, 0.955],
        [0.092, 0.97],
      ]),
    []
  );

  return (
    <group>
      {/* Towering sovereign robe & chest */}
      <mesh geometry={robeGeo} castShadow receiveShadow material={m.body} />

      {/* Belt, collar & chest core */}
      <EnergyBand m={m} y={0.54} radius={0.146} tube={0.0095} />
      <mesh position={[0, 0.94, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.16, 0.16, 0.03, RADIAL]} />
      </mesh>
      <mesh position={[0, 0.76, 0.168]} material={m.glow}>
        <sphereGeometry args={[0.036, 16, 12]} />
      </mesh>
      <mesh position={[0, 0.76, 0.165]} rotation={[0, 0, 0]} material={m.trim}>
        <torusGeometry args={[0.056, 0.007, 8, 24]} />
      </mesh>

      {/* Broad sovereign shoulder pauldrons */}
      {[-1, 1].map((s) => (
        <mesh
          key={`king-pauldron-${s}`}
          position={[s * 0.182, 0.81, 0]}
          rotation={[0, 0, s * 0.28]}
          castShadow
          material={m.trim}
        >
          <cylinderGeometry args={[0.068, 0.088, 0.085, 16]} />
        </mesh>
      ))}

      {/* Sovereign armored helm */}
      <mesh position={[0, 1.045, 0]} scale={[1, 1.08, 1]} castShadow material={m.body}>
        <sphereGeometry args={[0.098, 24, 18]} />
      </mesh>
      <mesh position={[0, 1.05, 0.008]} material={m.glow}>
        <cylinderGeometry args={[0.101, 0.101, 0.018, 24, 1, false, -0.58, 1.16]} />
      </mesh>

      {/* Crown rim */}
      <mesh position={[0, 1.13, 0]} castShadow material={m.trim}>
        <cylinderGeometry args={[0.138, 0.112, 0.052, RADIAL]} />
      </mesh>
      <EnergyBand m={m} y={1.158} radius={0.136} tube={0.0075} />

      {/* Unmistakable 3D cross finial on top */}
      <group position={[0, 1.29, 0]}>
        {/* Vertical pillar */}
        <mesh castShadow material={m.trim}>
          <boxGeometry args={[0.048, 0.25, 0.048]} />
        </mesh>
        {/* Horizontal crossbar */}
        <mesh position={[0, 0.035, 0]} castShadow material={m.trim}>
          <boxGeometry args={[0.21, 0.048, 0.048]} />
        </mesh>
        {/* Glowing inner energy cross */}
        <mesh material={m.glow}>
          <boxGeometry args={[0.024, 0.265, 0.054]} />
        </mesh>
        <mesh position={[0, 0.035, 0]} material={m.glow}>
          <boxGeometry args={[0.225, 0.024, 0.054]} />
        </mesh>
      </group>
    </group>
  );
}
