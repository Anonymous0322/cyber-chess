"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import gsap from "gsap";
import { useChessStore } from "@/store/useChessStore";
import { useFxStore } from "@/store/useFxStore";
import { squareToCoords } from "@/utils/chessLogic";
import { pieceRegistry } from "./pieceRegistry";
import { soundSynth } from "@/utils/audio";
import {
  ARM_HIDDEN_SCALE,
  GLOW_COMBAT,
  GLOW_REST,
  KNIGHT_LEG_REST_X,
  LEG_HIDDEN_SCALE_Y,
  type PieceRig,
} from "./PieceGeometry";

/** Fixed ~50 deg angled 3D tactical overview (never 90 deg top-down). */
const ELEVATION = (50 * Math.PI) / 180;
const MIN_POLAR = Math.PI / 2 - (52 * Math.PI) / 180;
const MAX_POLAR = Math.PI / 2 - (48 * Math.PI) / 180;
const ARM_REST_Z = 0.5;

/** Compute a ~50 deg angled tactical overview that frames the entire rectangular board. */
function overviewPosition(
  perspective: "w" | "b",
  aspect: number
): { position: THREE.Vector3; distance: number } {
  const fov = aspect < 0.9 ? 55 : 48;
  const vFov = THREE.MathUtils.degToRad(fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

  const halfWidth = 5.1;
  const halfDepth = 4.8;

  const fitWidthDist = halfWidth / Math.tan(hFov / 2);
  const fitDepthDist = halfDepth / Math.tan(vFov / 2);
  const distance = THREE.MathUtils.clamp(
    Math.max(fitWidthDist, fitDepthDist, 11.4) * 1.05,
    11.4,
    30
  );

  const horizontal = Math.cos(ELEVATION) * distance;
  const y = Math.sin(ELEVATION) * distance;
  const z = perspective === "w" ? horizontal : -horizontal;

  return { position: new THREE.Vector3(0, y, z), distance };
}

/** Put an articulated rig back into its clean statue pose. */
function restoreRig(rig: PieceRig | undefined | null) {
  if (!rig) return;

  rig.sprint.active = false;
  rig.sprint.weight = 0;
  rig.sprint.phase = 0;
  rig.sprint.lastStepHalf = -1;

  if (rig.torso) rig.torso.rotation.set(0, 0, 0);
  if (rig.glow) rig.glow.emissiveIntensity = GLOW_REST;

  if (rig.weapon) {
    rig.weapon.visible = false;
    rig.weapon.scale.setScalar(ARM_HIDDEN_SCALE);
    rig.weapon.rotation.set(0, 0, 0);
  }

  if (rig.shield) {
    rig.shield.visible = true;
  }

  [rig.leftArm, rig.rightArm].forEach((arm, i) => {
    if (!arm) return;
    const side = i === 0 ? -1 : 1;
    arm.visible = false;
    arm.scale.setScalar(ARM_HIDDEN_SCALE);
    arm.rotation.set(0, 0, -side * ARM_REST_Z);
  });

  [rig.leftKnee, rig.rightKnee].forEach((knee) => {
    if (knee) knee.rotation.set(0, 0, 0);
  });

  const isKnight = rig.kind === "n";
  [rig.leftLeg, rig.rightLeg].forEach((leg) => {
    if (!leg) return;
    if (isKnight) {
      leg.visible = true;
      leg.scale.setScalar(1);
      leg.rotation.set(KNIGHT_LEG_REST_X, 0, 0);
    } else {
      leg.visible = false;
      leg.scale.set(1, LEG_HIDDEN_SCALE_Y, 1);
      leg.rotation.set(0, 0, 0);
    }
  });

  if (rig.base) {
    rig.base.position.set(0, 0, 0);
    rig.base.scale.set(1, 1, 1);
  }

  if (rig.root) {
    rig.root.rotation.set(0, 0, 0);
    rig.root.position.y = 0;
  }
}

export function CameraDirector() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const lookTarget = useRef(new THREE.Vector3(0, 0.2, 0));
  const busy = useRef(false);
  const initialized = useRef(false);

  const perspective = useChessStore((s) => s.perspective);
  const capture = useChessStore((s) => s.captureSequence);
  const isActionLocked = useChessStore((s) => s.isActionLocked);
  const lobbyMode = useChessStore((s) => s.lobbyMode);
  const completeCapture = useChessStore((s) => s.completeCaptureSequence);

  const aspect = size.width && size.height ? size.width / size.height : 1.6;

  const overview = useMemo(
    () => overviewPosition(perspective, aspect),
    [perspective, aspect]
  );

  const fov = aspect < 0.9 ? 55 : 48;

  useEffect(() => {
    gsap.ticker.lagSmoothing(0);
  }, []);

  useEffect(() => {
    if (lobbyMode === "game") return;
    const controls = controlsRef.current;
    const menuOverview = overviewPosition("w", aspect);

    gsap.killTweensOf(camera.position);
    camera.position.copy(menuOverview.position);
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.set(0, 0.2, 0);
      controls.enabled = false;
      controls.update();
    }
  }, [lobbyMode, aspect, camera]);

  // Keep projection + fov in sync with viewport aspect
  useEffect(() => {
    if (!camera.isPerspectiveCamera) return;
    // eslint-disable-next-line react-hooks/immutability
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }, [camera, fov]);

  // Overview positioning ONLY on initial load, viewport resize, or perspective flip.
  // Normal (non-capturing) moves never trigger any camera movement or tilt.
  useEffect(() => {
    if (useChessStore.getState().captureSequence || busy.current) return;
    const controls = controlsRef.current;
    const target = overview.position;

    if (useChessStore.getState().lobbyMode === "menu") {
      gsap.killTweensOf(camera.position);
      camera.position.copy(target);
      camera.lookAt(0, 0.2, 0);
      if (controls) {
        controls.target.set(0, 0.2, 0);
        controls.enabled = false;
        controls.update();
      }
      return;
    }

    if (!initialized.current) {
      initialized.current = true;
      camera.position.copy(target);
      camera.lookAt(0, 0.2, 0);
      if (controls) {
        controls.target.set(0, 0.2, 0);
        controls.enabled = true;
        controls.update();
      }
      return;
    }

    if (camera.position.distanceTo(target) < 0.02) return;

    if (controls) controls.enabled = false;
    const tween = gsap.to(camera.position, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: 0.75,
      ease: "power2.inOut",
      onUpdate: () => {
        camera.lookAt(0, 0.2, 0);
      },
      onComplete: () => {
        if (controls) {
          controls.target.set(0, 0.2, 0);
          controls.enabled = !busy.current;
          controls.update();
        }
      },
    });

    return () => {
      tween.kill();
    };
  }, [overview.position, camera]);

  // Re-enable orbit controls when a capture sequence ends
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.enabled =
      lobbyMode === "game" && !isActionLocked && !busy.current;
  }, [isActionLocked, lobbyMode]);

  /* ------------------------------------------------------------------ */
  /* CLASS-SPECIFIC SINGLE-STRIKE EXECUTION DIRECTOR                     */
  /* - Normal speed run/charge -> sudden slow-mo (0.22) ONLY at strike  */
  /* - Crisp 0.09s impact freeze-frame (hit-stop) on detonation/cleave  */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!capture) return;

    const controls = controlsRef.current;
    if (controls) controls.enabled = false;
    busy.current = true;

    const attacker = pieceRegistry.get(capture.attackerId);
    const defender = pieceRegistry.get(capture.defenderId);
    const attackerRoot = attacker?.root ?? null;
    const defenderRoot = defender?.root ?? null;

    // Hide all bystander pieces during combat so the low-angle shot is 100% clean
    const hiddenBystanders: THREE.Group[] = [];
    pieceRegistry.forEach((rig, id) => {
      if (id !== capture.attackerId && id !== capture.defenderId && rig.root) {
        if (rig.root.visible) {
          rig.root.visible = false;
          hiddenBystanders.push(rig.root);
        }
      }
    });
    if (attackerRoot) attackerRoot.visible = true;
    if (defenderRoot) defenderRoot.visible = true;

    const restoreBystanders = () => {
      hiddenBystanders.forEach((root) => {
        root.visible = true;
      });
    };

    const [ex, , ez] = capture.effectPos;
    const [fx, , fz] = squareToCoords(capture.fromSquare);
    const [lx, , lz] = squareToCoords(capture.toSquare);

    const rawDir = new THREE.Vector3(ex - fx, 0, ez - fz);
    const attackLength = Math.max(rawDir.length(), 0.001);
    const dir = rawDir.clone().normalize();
    const yaw = Math.atan2(dir.x, dir.z);

    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const mid = new THREE.Vector3((fx + ex) / 2, 0, (fz + ez) / 2);

    // Stay on the side of the attack line closest to the current camera
    if (side.dot(camera.position.clone().sub(mid)) < 0) side.negate();

    const defenderHeight = defender?.height ?? 0.95;
    const attackerHeight = attacker?.height ?? 0.95;
    const defenderChest = THREE.MathUtils.clamp(defenderHeight * 0.54, 0.34, 0.85);
    const midChest = (defenderChest + attackerHeight * 0.52) * 0.5;

    const isRook = capture.attackerType === "r";
    const isQueen = capture.attackerType === "q";
    const isRanged = isRook || isQueen;

    const sideDistance = isRanged
      ? THREE.MathUtils.clamp(2.9 + attackLength * 0.65, 3.4, 7.8)
      : THREE.MathUtils.clamp(2.5 + attackLength * 0.58, 3.0, 7.2);

    const swoopPos = new THREE.Vector3(
      mid.x + side.x * sideDistance,
      isRanged ? 0.96 : 0.84,
      mid.z + side.z * sideDistance
    );

    const look = lookTarget.current;
    look.set(mid.x, midChest, mid.z);

    const startFov = camera.fov;
    const closeFov = Math.min(Math.max(startFov + 8, 56), 63);

    const applyLook = () => camera.lookAt(look);
    const updateProjection = () => camera.updateProjectionMatrix();

    const defenderHome = new THREE.Vector3(ex, 0, ez);
    let slowTween: gsap.core.Tween | null = null;
    let hitStopCall: gsap.core.Tween | null = null;
    let completed = false;
    let killed = false;

    const tl = gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        completed = true;
        busy.current = false;

        restoreRig(attacker);
        restoreBystanders();
        if (attackerRoot) {
          attackerRoot.visible = true;
          attackerRoot.position.set(lx, 0, lz);
          attackerRoot.rotation.set(0, 0, 0);
        }

        camera.position.copy(overview.position);
        camera.fov = fov;
        camera.lookAt(0, 0.2, 0);
        look.set(0, 0.2, 0);
        camera.updateProjectionMatrix();

        if (controlsRef.current) {
          controlsRef.current.enabled =
            useChessStore.getState().lobbyMode === "game";
          controlsRef.current.target.set(0, 0.2, 0);
          controlsRef.current.update();
        }

        completeCapture();
      },
    });

    const enterSlowMo = () => {
      slowTween?.kill();
      slowTween = gsap.to(tl, {
        timeScale: 0.22,
        duration: 0.05,
        ease: "power2.out",
      });
    };

    const exitSlowMo = () => {
      slowTween?.kill();
      tl.timeScale(1);
    };

    const triggerHitStop = () => {
      tl.pause();
      hitStopCall?.kill();
      hitStopCall = gsap.delayedCall(0.09, () => {
        if (!killed) tl.play();
      });
    };

    /* ---------------------------------------------------------------- */
    /* 1. LOW-ANGLE SIDE PROFILE SWOOP (NORMAL SPEED)                   */
    /* ---------------------------------------------------------------- */
    tl.to(
      camera.position,
      {
        x: swoopPos.x,
        y: swoopPos.y,
        z: swoopPos.z,
        duration: 0.5,
        ease: "power3.inOut",
        onUpdate: applyLook,
      },
      0
    );
    tl.to(
      camera,
      {
        fov: closeFov,
        duration: 0.5,
        ease: "power3.inOut",
        onUpdate: updateProjection,
      },
      0
    );
    tl.to(look, { x: mid.x, y: midChest, z: mid.z, duration: 0.5, ease: "power3.inOut" }, 0);

    if (attackerRoot) {
      tl.call(
        () => {
          if (attackerRoot) attackerRoot.rotation.y = yaw;
        },
        [],
        0.24
      );
      tl.to(
        attackerRoot.position,
        { x: fx, z: fz, y: 0, duration: 0.14, ease: "power2.out" },
        0.24
      );
    }

    if (defenderRoot) {
      tl.call(
        () => {
          if (defenderRoot) defenderRoot.rotation.y = yaw + Math.PI;
        },
        [],
        0.35
      );
    }
    if (defender?.glow) {
      tl.to(defender.glow, { emissiveIntensity: GLOW_COMBAT, duration: 0.22, ease: "power2.out" }, 0.4);
    }

    /* ================================================================ */
    /* A. ROOK: DOTA 2 DEFENSE TOWER PLASMA LASER BOMBARDMENT           */
    /*    Normal speed charge-up -> slow-mo (0.22) ONLY at beam impact  */
    /* ================================================================ */
    if (isRook) {
      const orbOrigin: [number, number, number] = [fx, 0.96, fz];
      const beamTarget: [number, number, number] = [ex, defenderChest, ez];

      // Normal speed orb charge-up above castle battlements
      if (attacker?.glow) {
        tl.to(attacker.glow, { emissiveIntensity: 7.5, duration: 0.56, ease: "power2.in" }, 0.44);
      }
      tl.call(
        () => {
          soundSynth.playCharge();
          useFxStore
            .getState()
            .triggerTowerLaser(orbOrigin, beamTarget, capture.attackerColor, 0.58, 0.92);
        },
        [],
        0.46
      );

      // Beam fires at normal speed (1.04s)
      tl.call(
        () => {
          soundSynth.playAttackLaser();
        },
        [],
        1.04
      );

      const towerFocusPos = new THREE.Vector3(
        ex - dir.x * 0.4 + side.x * Math.min(sideDistance * 0.78, 3.8),
        0.82,
        ez - dir.z * 0.4 + side.z * Math.min(sideDistance * 0.78, 3.8)
      );
      tl.to(
        camera.position,
        {
          x: towerFocusPos.x,
          y: towerFocusPos.y,
          z: towerFocusPos.z,
          duration: 0.36,
          ease: "power1.inOut",
          onUpdate: applyLook,
        },
        0.92
      );
      tl.to(look, { x: ex, y: defenderChest, z: ez, duration: 0.36, ease: "power1.inOut" }, 0.92);

      // Slow-motion (0.22) triggered ONLY at exact beam impact / superheat moment
      tl.call(enterSlowMo, [], 1.08);
      tl.call(
        () => {
          const fxs = useFxStore.getState();
          soundSynth.playBoom();
          fxs.triggerLava(
            [ex, 0, ez],
            capture.attackerColor,
            [dir.x, 0, dir.z],
            defenderChest,
            THREE.MathUtils.clamp(defenderHeight, 0.75, 1.45)
          );
          fxs.triggerSparks([ex, defenderChest, ez], capture.attackerColor, [dir.x, 0.4, dir.z], 42);
        },
        [],
        1.09
      );
      if (defender?.glow) {
        tl.to(defender.glow, { emissiveIntensity: 9.8, duration: 0.14, ease: "power2.in" }, 1.08);
      }
      if (defenderRoot) {
        tl.to(
          defenderRoot.position,
          { x: ex + 0.04, z: ez + 0.04, duration: 0.02, repeat: 6, yoyo: true, ease: "none" },
          1.08
        );
      }

      // Detonation: restore 1.0x speed, 0.09s hit-stop, shatter into tumbling chunks + magma crater
      tl.call(
        () => {
          exitSlowMo();
          soundSynth.playClash();
          triggerHitStop();
        },
        [],
        1.24
      );
      tl.call(
        () => {
          const fxs = useFxStore.getState();
          soundSynth.playBoom();
          soundSynth.playShatter();
          fxs.triggerBurst([ex, 0, ez], capture.defenderColor, defenderHeight);
          fxs.triggerCrater([ex, 0, ez], capture.defenderColor);
          if (defenderRoot) defenderRoot.visible = false;
          if (defender?.glow) defender.glow.emissiveIntensity = GLOW_REST;
        },
        [],
        1.25
      );

      tl.to(
        camera.position,
        { x: "+=0.14", y: "+=0.09", duration: 0.03, repeat: 5, yoyo: true, ease: "none", onUpdate: applyLook },
        1.26
      );

      // Rook glides smoothly into conquered square
      if (attackerRoot) {
        tl.to(attackerRoot.position, { y: 0.14, duration: 0.18, ease: "power2.out" }, 1.44);
        tl.to(attackerRoot.position, { x: lx, z: lz, duration: 0.46, ease: "power2.inOut" }, 1.48);
        tl.to(attackerRoot.position, { y: 0, duration: 0.2, ease: "power2.in" }, 1.78);
        tl.to(attackerRoot.rotation, { y: 0, duration: 0.35, ease: "power2.inOut" }, 1.62);
      }
      if (attacker?.glow) {
        tl.to(attacker.glow, { emissiveIntensity: GLOW_REST, duration: 0.4, ease: "power2.out" }, 1.62);
      }
      tl.call(
        () => {
          useFxStore.getState().triggerEmbers([lx, 0, lz], capture.attackerColor);
        },
        [],
        1.72
      );

      tl.call(restoreBystanders, [], 2.02);
      tl.to(
        camera.position,
        {
          x: overview.position.x,
          y: overview.position.y,
          z: overview.position.z,
          duration: 0.62,
          ease: "power2.inOut",
          onUpdate: applyLook,
        },
        2.02
      );
      tl.to(camera, { fov, duration: 0.62, ease: "power2.inOut", onUpdate: updateProjection }, 2.02);
      tl.to(look, { x: 0, y: 0.2, z: 0, duration: 0.62, ease: "power2.inOut" }, 2.02);
    }

    /* ================================================================ */
    /* B. QUEEN: ARCANE MAGE LEVITATION & ENERGY BLAST                  */
    /*    Normal speed charge & launch -> slow-mo (0.22) ONLY on impact */
    /* ================================================================ */
    else if (isQueen) {
      const orbOrigin: [number, number, number] = [
        fx + dir.x * 0.24,
        1.22,
        fz + dir.z * 0.24,
      ];
      const blastTarget: [number, number, number] = [ex, defenderChest, ez];

      tl.call(
        () => {
          soundSynth.playCharge();
        },
        [],
        0.14
      );

      if (attacker) {
        if (attackerRoot) {
          tl.to(attackerRoot.position, { y: 0.28, duration: 0.42, ease: "power2.out" }, 0.38);
        }
        if (attacker.base) {
          tl.to(attacker.base.position, { y: -0.09, duration: 0.3, ease: "power2.inOut" }, 0.38);
          tl.to(attacker.base.scale, { y: 0.62, duration: 0.3, ease: "power2.inOut" }, 0.38);
        }
        if (attacker.glow) {
          tl.to(attacker.glow, { emissiveIntensity: 6.8, duration: 0.38, ease: "power2.out" }, 0.42);
        }

        if (attacker.weapon) attacker.weapon.visible = false;
        if (attacker.shield) attacker.shield.visible = false;
        [attacker.leftArm, attacker.rightArm].forEach((arm, idx) => {
          if (!arm) return;
          const s = idx === 0 ? -1 : 1;
          tl.call(
            () => {
              arm.visible = true;
              arm.scale.setScalar(ARM_HIDDEN_SCALE);
              if (attacker.weapon) attacker.weapon.visible = false;
              if (attacker.shield) attacker.shield.visible = false;
            },
            [],
            0.4
          );
          tl.to(arm.scale, { x: 1, y: 1, z: 1, duration: 0.24, ease: "back.out(2.2)" }, 0.42);
          tl.to(arm.rotation, { x: -2.05, z: s * 0.32, duration: 0.32, ease: "power2.out" }, 0.45);
        });
        if (attacker.torso) {
          tl.to(attacker.torso.rotation, { x: -0.18, duration: 0.32, ease: "power2.out" }, 0.44);
        }
      }

      // Normal speed arcane charge (0.54s) and fast blast travel (0.24s)
      tl.call(
        () => {
          useFxStore
            .getState()
            .triggerArcaneCast(orbOrigin, blastTarget, capture.attackerColor, 0.54, 0.26);
        },
        [],
        0.5
      );

      // Launch blast at normal speed (1.04s)
      tl.call(
        () => {
          soundSynth.playAttackLaser();
        },
        [],
        1.04
      );
      if (attacker?.torso) {
        tl.to(attacker.torso.rotation, { x: 0.25, duration: 0.16, ease: "power3.out" }, 1.04);
      }
      if (attacker?.leftArm) {
        tl.to(attacker.leftArm.rotation, { x: -1.32, z: -0.16, duration: 0.16, ease: "power3.out" }, 1.04);
      }
      if (attacker?.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -1.32, z: 0.16, duration: 0.16, ease: "power3.out" }, 1.04);
      }

      const mageFocusPos = new THREE.Vector3(
        ex - dir.x * 0.4 + side.x * Math.min(sideDistance * 0.8, 3.8),
        0.84,
        ez - dir.z * 0.4 + side.z * Math.min(sideDistance * 0.8, 3.8)
      );
      tl.to(
        camera.position,
        {
          x: mageFocusPos.x,
          y: mageFocusPos.y,
          z: mageFocusPos.z,
          duration: 0.34,
          ease: "power2.out",
          onUpdate: applyLook,
        },
        0.96
      );
      tl.to(look, { x: ex, y: defenderChest, z: ez, duration: 0.34, ease: "power2.out" }, 0.96);

      // Slow-motion (0.22) ONLY at exact blast impact / detonation moment (1.26s)
      tl.call(enterSlowMo, [], 1.25);
      tl.call(
        () => {
          const fxs = useFxStore.getState();
          fxs.triggerLava(
            [ex, 0, ez],
            capture.attackerColor,
            [dir.x, 0, dir.z],
            defenderChest,
            THREE.MathUtils.clamp(defenderHeight, 0.75, 1.45)
          );
          fxs.triggerSparks([ex, defenderChest, ez], capture.attackerColor, [dir.x, 0.5, dir.z], 48);
        },
        [],
        1.26
      );

      // Detonation: restore 1.0x speed, 0.09s hit-stop, shatter + crater
      tl.call(
        () => {
          exitSlowMo();
          soundSynth.playBoom();
          triggerHitStop();
        },
        [],
        1.36
      );
      tl.call(
        () => {
          const fxs = useFxStore.getState();
          soundSynth.playShatter();
          fxs.triggerBurst([ex, 0, ez], capture.defenderColor, defenderHeight);
          fxs.triggerCrater([ex, 0, ez], capture.defenderColor);
          if (defenderRoot) defenderRoot.visible = false;
          if (defender?.glow) defender.glow.emissiveIntensity = GLOW_REST;
        },
        [],
        1.37
      );

      tl.to(
        camera.position,
        { x: "+=0.14", y: "+=0.1", duration: 0.03, repeat: 5, yoyo: true, ease: "none", onUpdate: applyLook },
        1.38
      );

      // Queen lowers arms, glides cleanly onto conquered square, and descends gently
      if (attacker) {
        if (attacker.torso) {
          tl.to(attacker.torso.rotation, { x: 0, duration: 0.28, ease: "power2.out" }, 1.54);
        }
        [attacker.leftArm, attacker.rightArm].forEach((arm, idx) => {
          if (!arm) return;
          const s = idx === 0 ? -1 : 1;
          tl.to(arm.rotation, { x: 0, z: -s * ARM_REST_Z, duration: 0.24, ease: "power2.inOut" }, 1.54);
          tl.to(arm.scale, { x: ARM_HIDDEN_SCALE, y: ARM_HIDDEN_SCALE, z: ARM_HIDDEN_SCALE, duration: 0.16, ease: "power2.in" }, 1.72);
          tl.call(() => { arm.visible = false; }, [], 1.88);
        });
        if (attacker.base) {
          tl.to(attacker.base.position, { y: 0, duration: 0.28, ease: "power2.inOut" }, 1.82);
          tl.to(attacker.base.scale, { y: 1, duration: 0.28, ease: "power2.inOut" }, 1.82);
        }
        if (attacker.glow) {
          tl.to(attacker.glow, { emissiveIntensity: GLOW_REST, duration: 0.35, ease: "power2.out" }, 1.82);
        }
      }
      if (attackerRoot) {
        tl.to(attackerRoot.position, { x: lx, z: lz, duration: 0.52, ease: "power2.inOut" }, 1.58);
        tl.to(attackerRoot.position, { y: 0, duration: 0.26, ease: "power2.in" }, 1.88);
        tl.to(attackerRoot.rotation, { y: 0, duration: 0.35, ease: "power2.inOut" }, 1.82);
      }
      tl.call(
        () => {
          useFxStore.getState().triggerEmbers([lx, 0, lz], capture.attackerColor);
        },
        [],
        1.92
      );

      tl.call(restoreBystanders, [], 2.22);
      tl.to(
        camera.position,
        {
          x: overview.position.x,
          y: overview.position.y,
          z: overview.position.z,
          duration: 0.62,
          ease: "power2.inOut",
          onUpdate: applyLook,
        },
        2.22
      );
      tl.to(camera, { fov, duration: 0.62, ease: "power2.inOut", onUpdate: updateProjection }, 2.22);
      tl.to(look, { x: 0, y: 0.2, z: 0, duration: 0.62, ease: "power2.inOut" }, 2.22);
    }

    /* ================================================================ */
    /* C. SAMURAI SINGLE-STRIKE EXECUTION (PAWN / KNIGHT / BISHOP / KING)*/
    /*    1. Normal-speed legged sprint (0.85s - 1.45s proportional)     */
    /*    2. Sudden slow-mo (0.22) ONLY on plant, twist & katana cleave  */
    /*    3. Crisp 0.09s hit-stop + directional sparks + shatter/recoil  */
    /* ================================================================ */
    else {
      const isLeaper = capture.attackerType === "n";
      const sprintDuration = THREE.MathUtils.clamp(0.78 + attackLength * 0.11, 0.85, 1.45);
      const sprintStart = 0.46;
      const sprintEnd = sprintStart + sprintDuration;
      const coilEnd = sprintEnd + 0.14;
      const impactAt = coilEnd + 0.11;

      const strikeX = ex - dir.x * 0.56;
      const strikeZ = ez - dir.z * 0.56;
      const strikeMid = new THREE.Vector3(ex - dir.x * 0.5, 0, ez - dir.z * 0.5);

      const trackPos = new THREE.Vector3(
        strikeMid.x + side.x * Math.min(sideDistance * 0.82, 3.6),
        0.68,
        strikeMid.z + side.z * Math.min(sideDistance * 0.82, 3.6)
      );

      tl.call(
        () => {
          soundSynth.playCharge();
        },
        [],
        0.1
      );

      // Transform into armored Samurai with shield & proportional energy katana
      if (attacker) {
        if (attacker.base) {
          tl.to(attacker.base.position, { y: -0.135, duration: 0.26, ease: "power3.inOut" }, 0.3);
          tl.to(attacker.base.scale, { y: 0.5, duration: 0.26, ease: "power3.inOut" }, 0.3);
        }
        if (attacker.glow) {
          tl.to(attacker.glow, { emissiveIntensity: GLOW_COMBAT, duration: 0.2, ease: "power2.out" }, 0.32);
        }

        if (attacker.shield) attacker.shield.visible = true;
        [attacker.leftArm, attacker.rightArm].forEach((arm) => {
          if (!arm) return;
          tl.call(
            () => {
              arm.visible = true;
              arm.scale.setScalar(ARM_HIDDEN_SCALE);
              if (attacker.shield) attacker.shield.visible = true;
            },
            [],
            0.32
          );
          tl.to(arm.scale, { x: 1, y: 1, z: 1, duration: 0.2, ease: "back.out(2.2)" }, 0.34);
        });

        if (attacker.weapon) {
          const weapon = attacker.weapon;
          tl.call(
            () => {
              weapon.visible = true;
              weapon.scale.setScalar(ARM_HIDDEN_SCALE);
            },
            [],
            0.36
          );
          tl.to(weapon.scale, { x: 1, y: 1, z: 1, duration: 0.2, ease: "back.out(2.5)" }, 0.38);
        }

        if (!isLeaper) {
          [attacker.leftLeg, attacker.rightLeg].forEach((leg) => {
            if (!leg) return;
            tl.call(
              () => {
                leg.visible = true;
                leg.scale.set(1, LEG_HIDDEN_SCALE_Y, 1);
              },
              [],
              0.32
            );
            tl.to(leg.scale, { y: 1, duration: 0.2, ease: "power2.out" }, 0.34);
          });
        }

        // Start continuous useFrame running gait at normal speed (timeScale 1.0)
        tl.call(
          () => {
            attacker.sprint.active = true;
            attacker.sprint.phase = 0;
            attacker.sprint.cadence = isLeaper ? 15 : 16.5;
            attacker.sprint.color = capture.attackerColor;
            attacker.sprint.dirX = dir.x;
            attacker.sprint.dirZ = dir.z;
            attacker.sprint.lastStepHalf = -1;
            attacker.sprint.isLeaper = isLeaper;
          },
          [],
          sprintStart
        );

        if (attackerRoot) {
          tl.to(
            attackerRoot.position,
            {
              x: strikeX,
              z: strikeZ,
              duration: sprintDuration,
              ease: "power1.inOut",
            },
            sprintStart
          );
        }
      }

      // Defender braces for the incoming sprint
      if (defender?.torso) {
        tl.to(defender.torso.rotation, { x: -0.22, duration: 0.26, ease: "power2.out" }, 0.48);
      }

      // Camera tracks the normal-speed run into low blade-level close-up
      tl.to(
        camera.position,
        {
          x: trackPos.x,
          y: trackPos.y,
          z: trackPos.z,
          duration: sprintDuration * 0.92,
          ease: "power1.inOut",
          onUpdate: applyLook,
        },
        sprintStart
      );
      tl.to(
        look,
        { x: ex - dir.x * 0.25, y: defenderChest, z: ez - dir.z * 0.25, duration: sprintDuration * 0.92, ease: "power1.inOut" },
        sprintStart
      );

      // 2. PLANT FRONT FOOT & TRIGGER SUDDEN SLOW-MOTION (0.22) ONLY AT STRIKE
      tl.call(
        () => {
          if (attacker) {
            attacker.sprint.active = false;
            attacker.sprint.weight = 0;
          }
          enterSlowMo();
        },
        [],
        sprintEnd
      );

      // Plant front leg forward, back leg pushing off, coil torso & raise katana
      if (!isLeaper) {
        if (attacker?.leftLeg) {
          tl.to(attacker.leftLeg.rotation, { x: 0.68, duration: 0.08, ease: "power2.out" }, sprintEnd);
        }
        if (attacker?.leftKnee) {
          tl.to(attacker.leftKnee.rotation, { x: 0.24, duration: 0.08, ease: "power2.out" }, sprintEnd);
        }
        if (attacker?.rightLeg) {
          tl.to(attacker.rightLeg.rotation, { x: -0.62, duration: 0.08, ease: "power2.out" }, sprintEnd);
        }
        if (attacker?.rightKnee) {
          tl.to(attacker.rightKnee.rotation, { x: 0.36, duration: 0.08, ease: "power2.out" }, sprintEnd);
        }
      }
      if (attackerRoot) {
        tl.to(attackerRoot.position, { y: 0.26, duration: 0.14, ease: "power2.out" }, sprintEnd);
      }
      if (attacker?.torso) {
        tl.to(attacker.torso.rotation, { x: 0.14, y: 0.84, z: -0.12, duration: 0.14, ease: "power2.out" }, sprintEnd);
      }
      if (attacker?.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -2.52, z: 0.78, duration: 0.14, ease: "power2.out" }, sprintEnd);
      }
      if (attacker?.leftArm) {
        tl.to(attacker.leftArm.rotation, { x: -1.38, z: -0.32, duration: 0.14, ease: "power2.out" }, sprintEnd);
      }

      // Ferocious full-body diagonal katana execution cleave
      tl.call(() => soundSynth.playSlashWhoosh(true), [], coilEnd);
      if (attacker?.torso) {
        tl.to(attacker.torso.rotation, { x: 0.68, y: -0.95, z: 0.16, duration: 0.11, ease: "power4.in" }, coilEnd);
      }
      if (attacker?.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -0.28, z: -1.18, duration: 0.11, ease: "power4.in" }, coilEnd);
      }
      if (attacker?.leftArm) {
        tl.to(attacker.leftArm.rotation, { x: -0.42, z: -0.78, duration: 0.11, ease: "power3.in" }, coilEnd);
      }
      if (attackerRoot) {
        tl.to(
          attackerRoot.position,
          { x: lx, z: lz, y: 0.04, duration: 0.12, ease: "power3.in" },
          coilEnd
        );
      }

      // 3. BLADE CONTACT: RESTORE 1.0x, 0.09s HIT-STOP, DIRECTIONAL SPARKS & SHATTER
      const cutSprayDir: [number, number, number] = [
        dir.x * 0.8 + side.x * 1.35,
        0.95,
        dir.z * 0.8 + side.z * 1.35,
      ];

      tl.call(
        () => {
          exitSlowMo();
          const fxs = useFxStore.getState();
          soundSynth.playClash();
          fxs.triggerSlash(
            [ex, 0, ez],
            capture.attackerColor,
            [dir.x, 0, dir.z],
            defenderChest,
            THREE.MathUtils.clamp(defenderHeight * 1.12, 0.78, 1.55),
            false,
            false,
            0.56
          );
          fxs.triggerSparks([ex, defenderChest, ez], capture.attackerColor, cutSprayDir, 54);
          fxs.triggerLava(
            [ex, 0, ez],
            capture.attackerColor,
            [dir.x, 0, dir.z],
            defenderChest,
            THREE.MathUtils.clamp(defenderHeight, 0.72, 1.42)
          );
          triggerHitStop();
        },
        [],
        impactAt
      );

      // Post-hit-stop detonation: flying crown, 44+ heavy tumbling chunks, magma crater
      tl.call(
        () => {
          const fxs = useFxStore.getState();
          soundSynth.playBoom();
          soundSynth.playShatter();
          if (capture.defenderType !== "p" && capture.defenderType !== "n") {
            fxs.triggerDecap([ex, 0, ez], capture.defenderColor, defenderHeight, [dir.x, 0, dir.z]);
          }
          fxs.triggerBurst([ex, 0, ez], capture.defenderColor, defenderHeight);
          fxs.triggerCrater([ex, 0, ez], capture.defenderColor);
          if (defenderRoot) defenderRoot.visible = false;
          if (defender?.glow) defender.glow.emissiveIntensity = GLOW_REST;
        },
        [],
        impactAt + 0.01
      );

      // Heavy impact camera shake + physical follow-through recoil
      tl.to(
        camera.position,
        { x: "+=0.17", y: "+=0.11", duration: 0.028, repeat: 5, yoyo: true, ease: "none", onUpdate: applyLook },
        impactAt + 0.01
      );
      if (attacker?.torso) {
        tl.to(attacker.torso.rotation, { x: 0.42, y: -1.08, z: 0.18, duration: 0.12, ease: "power2.out" }, impactAt + 0.01);
        tl.to(attacker.torso.rotation, { x: 0.12, y: -0.22, z: 0, duration: 0.24, ease: "power2.out" }, impactAt + 0.14);
      }
      if (attacker?.rightArm) {
        tl.to(attacker.rightArm.rotation, { x: -0.18, z: -1.32, duration: 0.12, ease: "power2.out" }, impactAt + 0.01);
        tl.to(attacker.rightArm.rotation, { x: -0.5, z: -0.45, duration: 0.24, ease: "power2.out" }, impactAt + 0.14);
      }
      if (attackerRoot) {
        tl.to(attackerRoot.position, { x: lx, y: 0, z: lz, duration: 0.22, ease: "power2.out" }, impactAt + 0.02);
      }

      // Morph back to clean chess silhouette & return to ~50 deg tactical overview
      const recoverAt = impactAt + 0.36;
      const returnAt = impactAt + 0.82;

      tl.call(
        () => {
          useFxStore.getState().triggerEmbers([lx, 0, lz], capture.attackerColor);
        },
        [],
        impactAt + 0.2
      );

      if (attackerRoot) {
        tl.to(attackerRoot.rotation, { y: 0, duration: 0.32, ease: "power2.inOut" }, recoverAt);
      }
      if (attacker) {
        if (attacker.torso) {
          tl.to(attacker.torso.rotation, { x: 0, y: 0, z: 0, duration: 0.28, ease: "power2.out" }, recoverAt);
        }
        if (attacker.weapon) {
          tl.to(
            attacker.weapon.scale,
            { x: ARM_HIDDEN_SCALE, y: ARM_HIDDEN_SCALE, z: ARM_HIDDEN_SCALE, duration: 0.16, ease: "power2.in" },
            recoverAt + 0.08
          );
          tl.call(() => { if (attacker.weapon) attacker.weapon.visible = false; }, [], recoverAt + 0.25);
        }
        if (attacker.rightArm) {
          tl.to(attacker.rightArm.rotation, { x: 0, z: -ARM_REST_Z, duration: 0.24, ease: "power2.inOut" }, recoverAt + 0.04);
          tl.to(attacker.rightArm.scale, { x: ARM_HIDDEN_SCALE, y: ARM_HIDDEN_SCALE, z: ARM_HIDDEN_SCALE, duration: 0.16, ease: "power2.in" }, recoverAt + 0.2);
          tl.call(() => { if (attacker.rightArm) attacker.rightArm.visible = false; }, [], recoverAt + 0.36);
        }
        if (attacker.leftArm) {
          tl.to(attacker.leftArm.rotation, { x: 0, z: ARM_REST_Z, duration: 0.24, ease: "power2.inOut" }, recoverAt + 0.04);
          tl.to(attacker.leftArm.scale, { x: ARM_HIDDEN_SCALE, y: ARM_HIDDEN_SCALE, z: ARM_HIDDEN_SCALE, duration: 0.16, ease: "power2.in" }, recoverAt + 0.2);
          tl.call(() => { if (attacker.leftArm) attacker.leftArm.visible = false; }, [], recoverAt + 0.36);
        }

        if (!isLeaper) {
          [attacker.leftLeg, attacker.rightLeg].forEach((leg) => {
            if (!leg) return;
            tl.to(leg.rotation, { x: 0, duration: 0.2, ease: "power2.out" }, recoverAt + 0.04);
            tl.to(leg.scale, { y: LEG_HIDDEN_SCALE_Y, duration: 0.18, ease: "power2.in" }, recoverAt + 0.2);
            tl.call(() => { leg.visible = false; }, [], recoverAt + 0.38);
          });
          [attacker.leftKnee, attacker.rightKnee].forEach((knee) => {
            if (knee) tl.to(knee.rotation, { x: 0, duration: 0.2, ease: "power2.out" }, recoverAt + 0.04);
          });
        } else {
          if (attacker.leftLeg) {
            tl.to(attacker.leftLeg.rotation, { x: KNIGHT_LEG_REST_X, duration: 0.26, ease: "power2.inOut" }, recoverAt + 0.04);
          }
          if (attacker.rightLeg) {
            tl.to(attacker.rightLeg.rotation, { x: KNIGHT_LEG_REST_X, duration: 0.26, ease: "power2.inOut" }, recoverAt + 0.04);
          }
        }

        if (attacker.base) {
          tl.to(attacker.base.position, { y: 0, duration: 0.26, ease: "power2.inOut" }, recoverAt + 0.14);
          tl.to(attacker.base.scale, { y: 1, duration: 0.26, ease: "power2.inOut" }, recoverAt + 0.14);
        }
        if (attacker.glow) {
          tl.to(attacker.glow, { emissiveIntensity: GLOW_REST, duration: 0.3, ease: "power2.out" }, recoverAt + 0.14);
        }
      }

      tl.call(restoreBystanders, [], returnAt);
      tl.to(
        camera.position,
        {
          x: overview.position.x,
          y: overview.position.y,
          z: overview.position.z,
          duration: 0.62,
          ease: "power2.inOut",
          onUpdate: applyLook,
        },
        returnAt
      );
      tl.to(camera, { fov, duration: 0.62, ease: "power2.inOut", onUpdate: updateProjection }, returnAt);
      tl.to(look, { x: 0, y: 0.2, z: 0, duration: 0.62, ease: "power2.inOut" }, returnAt);
    }

    return () => {
      killed = true;
      hitStopCall?.kill();
      tl.kill();
      slowTween?.kill();
      busy.current = false;
      restoreBystanders();

      if (!completed) {
        restoreRig(attacker);
        if (attackerRoot) {
          attackerRoot.visible = true;
          attackerRoot.position.set(fx, 0, fz);
          attackerRoot.rotation.set(0, 0, 0);
        }
        if (defenderRoot) {
          defenderRoot.visible = true;
          defenderRoot.rotation.set(0, 0, 0);
          defenderRoot.position.copy(defenderHome);
        }
        restoreRig(defender);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capture]);

  const baseAzimuth = perspective === "w" ? 0 : Math.PI;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={lobbyMode === "game"}
      enablePan={false}
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={0.55}
      zoomSpeed={0.7}
      minDistance={overview.distance * 0.88}
      maxDistance={overview.distance * 1.15}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      minAzimuthAngle={baseAzimuth - 0.32}
      maxAzimuthAngle={baseAzimuth + 0.32}
      target={[0, 0.2, 0]}
    />
  );
}
