"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BoardPiece } from "@/utils/chessLogic";
import { squareToCoords } from "@/utils/chessLogic";
import {
  getContactShadowTexture,
  KNIGHT_LEG_REST_X,
  PieceModel,
  type PieceRig,
} from "./PieceGeometry";
import { pieceRegistry } from "./pieceRegistry";
import { useChessStore } from "@/store/useChessStore";
import { useFxStore } from "@/store/useFxStore";

interface PieceProps {
  piece: BoardPiece;
}

export function Piece({ piece }: PieceProps) {
  const group = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rigRef = useRef<PieceRig | null>(null);
  const isSelected = useChessStore((s) => s.selectedSquare === piece.square);
  const isLocked = useChessStore((s) => s.isActionLocked);

  const shadowTex = useMemo(() => getContactShadowTexture(), []);

  // Initial spawn position - kept stable so React never snaps the piece
  // after a move; movement is handled imperatively for smooth gliding.
  const [spawn] = useState(() => squareToCoords(piece.square));

  // Keep one stable rig object per piece so the registry never holds a stale
  // skeleton after a promotion re-renders the model with a new piece type.
  const handleRig = useCallback((incoming: PieceRig) => {
    const current = rigRef.current;
    if (current) {
      const root = current.root;
      const sprint = current.sprint;
      Object.assign(current, incoming);
      current.root = root;
      current.sprint = sprint;
    } else {
      rigRef.current = incoming;
    }
  }, []);

  useEffect(() => {
    const g = group.current;
    const rig = rigRef.current;
    if (!g || !rig) return;
    rig.root = g;
    pieceRegistry.set(piece.id, rig);
    return () => {
      if (pieceRegistry.get(piece.id) === rig) pieceRegistry.delete(piece.id);
    };
  }, [piece.id, piece.type]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;

    const step = Math.min(delta, 0.05);
    const [tx, , tz] = squareToCoords(piece.square);

    // Grow in on mount
    const targetScale = isSelected ? 1.06 : 1;
    const s = THREE.MathUtils.damp(g.scale.x, targetScale, 10, step);
    g.scale.setScalar(s);

    // Keep contact shadow anchored on the board tile beneath the piece
    if (shadowRef.current && shadowMatRef.current) {
      const heightAboveBoard = Math.max(0, g.position.y);
      shadowRef.current.position.y = 0.004 - g.position.y;
      const shadowScale = THREE.MathUtils.clamp(1 - heightAboveBoard * 0.38, 0.45, 1);
      shadowRef.current.scale.setScalar(shadowScale);
      shadowMatRef.current.opacity = THREE.MathUtils.clamp(
        0.72 - heightAboveBoard * 0.42,
        0.16,
        0.72
      );
    }

    // Continuous articulated running biomechanics during combat approach
    const rig = rigRef.current;
    if (rig && (rig.sprint.active || rig.sprint.weight > 0.002)) {
      const sp = rig.sprint;
      sp.weight = THREE.MathUtils.damp(sp.weight, sp.active ? 1 : 0, 14, step);
      const w = sp.weight;

      if (sp.active) {
        sp.phase += step * sp.cadence;
      }

      const sinP = Math.sin(sp.phase);
      const cosP = Math.cos(sp.phase);

      if (sp.isLeaper) {
        // Warhorse gallop stride
        if (rig.leftLeg) {
          rig.leftLeg.rotation.x = KNIGHT_LEG_REST_X + (-0.32 + sinP * 0.62) * w;
        }
        if (rig.rightLeg) {
          rig.rightLeg.rotation.x =
            KNIGHT_LEG_REST_X + (-0.32 + Math.sin(sp.phase + 0.85) * 0.62) * w;
        }
        if (rig.torso) {
          rig.torso.rotation.set((-0.24 + cosP * 0.14) * w, -sinP * 0.08 * w, 0);
        }
        g.position.y = (0.04 + Math.abs(Math.sin(sp.phase * 0.5)) * 0.22) * w;
      } else {
        // True bipedal heavy-armored samurai sprint cycle
        if (rig.leftLeg) {
          rig.leftLeg.rotation.x = sinP * 0.85 * w;
        }
        if (rig.rightLeg) {
          rig.rightLeg.rotation.x = -sinP * 0.85 * w;
        }
        // Natural knee flexion during swing recovery
        if (rig.leftKnee) {
          rig.leftKnee.rotation.x = Math.max(0, -sinP * 0.78) * w;
        }
        if (rig.rightKnee) {
          rig.rightKnee.rotation.x = Math.max(0, sinP * 0.78) * w;
        }
        // ~22 deg forward sprint lean + subtle stride torso twist
        if (rig.torso) {
          rig.torso.rotation.set(
            (0.384 + Math.abs(cosP) * 0.05) * w,
            -sinP * 0.16 * w,
            sinP * 0.045 * w
          );
        }
        // Counter-pumping arms: left guard forward, right katana angled back
        if (rig.leftArm) {
          rig.leftArm.rotation.set((-1.15 - sinP * 0.62) * w, 0, -0.34 * w);
        }
        if (rig.rightArm) {
          rig.rightArm.rotation.set((-0.58 + sinP * 0.54) * w, 0, 0.28 * w);
        }
        // Vertical bounce synced so y=0 at every foot plant (cosP = 0 -> sinP = +-1)
        g.position.y = Math.abs(cosP) * 0.085 * w;
      }

      // Emit footstep dust/spark puff on the board tile as each foot plants
      if (sp.active) {
        const half = Math.floor((sp.phase + Math.PI * 0.5) / Math.PI);
        if (half !== sp.lastStepHalf) {
          sp.lastStepHalf = half;
          const sideSign = half % 2 === 0 ? -1 : 1;
          const sideX = -sp.dirZ * sideSign * 0.09;
          const sideZ = sp.dirX * sideSign * 0.09;
          useFxStore
            .getState()
            .triggerFootstep(
              [g.position.x + sideX, 0.016, g.position.z + sideZ],
              sp.color,
              [sp.dirX, 0, sp.dirZ]
            );
        }
      }
    }

    // During the cinematic capture the director owns the attacker transform.
    if (isLocked) return;

    g.position.x = THREE.MathUtils.damp(g.position.x, tx, 7, step);
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, 7, step);
    g.position.y = THREE.MathUtils.damp(g.position.y, isSelected ? 0.14 : 0, 9, step);
  });

  return (
    <group ref={group} position={spawn} scale={0.001}>
      {shadowTex && (
        <mesh
          ref={shadowRef}
          position={[0, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}
        >
          <planeGeometry args={[0.74, 0.74]} />
          <meshBasicMaterial
            ref={shadowMatRef}
            map={shadowTex}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      )}
      <PieceModel type={piece.type} color={piece.color} onRig={handleRig} />
    </group>
  );
}
