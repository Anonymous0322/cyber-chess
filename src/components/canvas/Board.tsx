"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useCursor } from "@react-three/drei";
import type { Square } from "chess.js";
import { squareToCoords } from "@/utils/chessLogic";
import { useChessStore } from "@/store/useChessStore";
import { CYAN, CRIMSON } from "./PieceGeometry";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

function squares(): { square: Square; isLight: boolean }[] {
  const list: { square: Square; isLight: boolean }[] = [];
  for (let rank = 8; rank >= 1; rank--) {
    for (let file = 0; file < 8; file++) {
      list.push({
        square: `${FILES[file]}${rank}` as Square,
        isLight: (file + rank) % 2 === 0,
      });
    }
  }
  return list;
}

const SQUARES = squares();

function createLabelTexture(text: string, accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, 128, 128);
  ctx.font = "700 62px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = accent;
  ctx.shadowBlur = 9;
  ctx.fillStyle = accent;
  ctx.fillText(text.toUpperCase(), 64, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function CoordinateLabel({ text, position, accent }: { text: string; position: [number, number, number]; accent: string }) {
  const texture = useMemo(() => createLabelTexture(text, accent), [text, accent]);
  if (!texture) return null;
  return (
    <group position={position} scale={[0.52, 0.52, 0.52]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.72, 0.72]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={0.88}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function BoardCoordinates() {
  const labels: ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    const fileX = squareToCoords(`${FILES[i]}1` as Square)[0];
    const rankZ = squareToCoords(`a${8 - i}` as Square)[2];
    labels.push(
      <CoordinateLabel key={`file-bottom-${i}`} text={FILES[i]} position={[fileX, 0.012, 4.16]} accent="#62eaff" />,
      <CoordinateLabel key={`file-top-${i}`} text={FILES[i]} position={[fileX, 0.012, -4.16]} accent="#62eaff" />,
      <CoordinateLabel key={`rank-left-${i}`} text={String(8 - i)} position={[-4.16, 0.012, rankZ]} accent="#ff6b82" />,
      <CoordinateLabel key={`rank-right-${i}`} text={String(8 - i)} position={[4.16, 0.012, rankZ]} accent="#ff6b82" />
    );
  }
  return <group>{labels}</group>;
}

export function Board() {
  const selectSquare = useChessStore((s) => s.selectSquare);
  const selectedSquare = useChessStore((s) => s.selectedSquare);
  const validMoves = useChessStore((s) => s.validMoves);
  const lastMove = useChessStore((s) => s.lastMove);
  const chess = useChessStore((s) => s.chess);
  const historyLength = useChessStore((s) => s.history.length);
  const isCheck = useChessStore((s) => s.isCheck);
  const turn = useChessStore((s) => s.turn);
  const isActionLocked = useChessStore((s) => s.isActionLocked);

  const [hovered, setHovered] = useState<Square | null>(null);
  useCursor(Boolean(hovered) && !isActionLocked, "pointer");

  const tapStart = useRef<{ x: number; y: number } | null>(null);

  const materials = useMemo(() => {
    const dark = new THREE.MeshStandardMaterial({
      color: 0x0a141d,
      metalness: 0.72,
      roughness: 0.32,
      envMapIntensity: 0.9,
    });
    const light = new THREE.MeshStandardMaterial({
      color: 0x1c3140,
      metalness: 0.62,
      roughness: 0.36,
      envMapIntensity: 1,
    });
    return { dark, light };
  }, []);

  const frameMaterials = useMemo(() => {
    const metal = new THREE.MeshStandardMaterial({
      color: 0x354754,
      metalness: 1,
      roughness: 0.26,
      envMapIntensity: 1.1,
    });
    const cyan = new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: CYAN,
      emissiveIntensity: 0.78,
      metalness: 0.5,
      roughness: 0.28,
    });
    const crimson = new THREE.MeshStandardMaterial({
      color: CRIMSON,
      emissive: CRIMSON,
      emissiveIntensity: 0.78,
      metalness: 0.5,
      roughness: 0.28,
    });
    return { metal, cyan, crimson };
  }, []);

  const captureTargets = useMemo(() => {
    if (!selectedSquare) return new Set<Square>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    return new Set(moves.filter((m) => m.captured).map((m) => m.to as Square));
    // historyLength keeps this in sync with chess.js's mutable instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSquare, historyLength]);

  const checkSquare = useMemo(() => {
    if (!isCheck) return null;
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (p && p.type === "k" && p.color === chess.turn()) {
          return `${FILES[f]}${8 - r}` as Square;
        }
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheck, historyLength]);

  const accent = turn === "w" ? CYAN : CRIMSON;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    tapStart.current = {
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
    };
  };

  const handlePointerUp = (square: Square) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const start = tapStart.current;
    tapStart.current = null;
    if (!start) return;
    const dist = Math.hypot(
      e.nativeEvent.clientX - start.x,
      e.nativeEvent.clientY - start.y
    );
    // Ignore OrbitControls drags so rotation never triggers a move.
    if (dist > 9) return;
    selectSquare(square);
  };

  return (
    <group>
      {/* Outer metallic frame */}
      <mesh position={[0, -0.19, 0]} receiveShadow material={frameMaterials.metal}>
        <boxGeometry args={[9.15, 0.18, 9.15]} />
      </mesh>
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <boxGeometry args={[8.9, 0.12, 8.9]} />
        <meshStandardMaterial color={0x05080b} metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Accent light strips: cyan = White side, crimson = Black side */}
      <mesh position={[0, -0.085, 4.32]} material={frameMaterials.cyan}>
        <boxGeometry args={[8.4, 0.035, 0.055]} />
      </mesh>
      <mesh position={[0, -0.085, -4.32]} material={frameMaterials.crimson}>
        <boxGeometry args={[8.4, 0.035, 0.055]} />
      </mesh>
      <mesh position={[4.32, -0.085, 0]} material={frameMaterials.cyan}>
        <boxGeometry args={[0.055, 0.035, 8.4]} />
      </mesh>
      <mesh position={[-4.32, -0.085, 0]} material={frameMaterials.crimson}>
        <boxGeometry args={[0.055, 0.035, 8.4]} />
      </mesh>

      <BoardCoordinates />

      {/* Corner posts */}
      {[
        [4.28, 4.28],
        [4.28, -4.28],
        [-4.28, 4.28],
        [-4.28, -4.28],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.04, z]} material={frameMaterials.metal}>
          <boxGeometry args={[0.14, 0.26, 0.14]} />
        </mesh>
      ))}

      {/* Tiles */}
      {SQUARES.map(({ square, isLight }) => {
        const [x, , z] = squareToCoords(square);
        return (
          <mesh
            key={square}
            position={[x, -0.075, z]}
            receiveShadow
            material={isLight ? materials.light : materials.dark}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp(square)}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(square);
            }}
            onPointerOut={() => setHovered(null)}
          >
            <boxGeometry args={[0.985, 0.15, 0.985]} />
          </mesh>
        );
      })}

      {/* Hover highlight */}
      {hovered && (
        <mesh
          position={[
            squareToCoords(hovered)[0],
            0.006,
            squareToCoords(hovered)[2],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.94, 0.94]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0.07}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Last move trail */}
      {lastMove &&
        [lastMove.from, lastMove.to].map((sq, i) => {
          const [x, , z] = squareToCoords(sq);
          return (
            <mesh
              key={`${sq}-${i}`}
              position={[x, 0.008, z]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.9, 0.9]} />
              <meshBasicMaterial
                color={0x6b7bff}
                transparent
                opacity={0.13}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          );
        })}

      {/* Selected square frame */}
      {selectedSquare && <SelectedSquare square={selectedSquare} color={accent} />}

      {/* Check alarm under king */}
      {checkSquare && <CheckGlow square={checkSquare} />}

      {/* Legal move / capture indicators */}
      {validMoves.map((sq) => (
        <MoveIndicator
          key={`${sq}-${captureTargets.has(sq) ? "cap" : "move"}`}
          square={sq}
          isCapture={captureTargets.has(sq)}
          color={accent}
        />
      ))}

      {/* Tap outside the board clears the selection */}
      <mesh
        position={[0, -0.4, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={() => selectSquare(null)}
      >
        <planeGeometry args={[60, 60]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SelectedSquare({ square, color }: { square: Square; color: number }) {
  const [x, , z] = squareToCoords(square);
  return (
    <group position={[x, 0.009, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.94, 0.94]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {[
        [0, 0.46, 0.94, 0.05],
        [0, -0.46, 0.94, 0.05],
        [0.46, 0, 0.05, 0.94],
        [-0.46, 0, 0.05, 0.94],
      ].map(([px, pz, w, d], i) => (
        <mesh key={i} position={[px, 0, pz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function MoveIndicator({
  square,
  isCapture,
  color,
}: {
  square: Square;
  isCapture: boolean;
  color: number;
}) {
  const [x, , z] = squareToCoords(square);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const pulse = 0.85 + Math.sin(t * 3.4) * 0.15;
    ref.current.scale.setScalar(pulse);
  });

  return (
    <group ref={ref} position={[x, 0.012, z]}>
      {isCapture ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.34, 0.43, 32]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.92}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.25, 24]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.08}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      ) : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.11, 0.17, 24]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.82}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.035, 12]} />
            <meshBasicMaterial
              color={0xeaffff}
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
      <pointLight color={color} intensity={0.35} distance={0.9} position={[0, 0.15, 0]} />
    </group>
  );
}

function CheckGlow({ square }: { square: Square }) {
  const [x, , z] = squareToCoords(square);
  const mat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.opacity = 0.18 + Math.sin(clock.elapsedTime * 6) * 0.12;
  });

  return (
    <mesh position={[x, 0.01, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.95, 0.95]} />
      <meshBasicMaterial
        ref={mat}
        color={0xff1e3c}
        transparent
        opacity={0.25}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}
