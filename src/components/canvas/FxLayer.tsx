"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useFxStore } from "@/store/useFxStore";
import { AMBER, CYAN, CRIMSON } from "./PieceGeometry";

/** Hard cap for the crystal shatter pool. Each capture spawns 44-53 shards. */
const MAX_SHARDS = 72;
const MAX_TRAILS = 48;
const TRAIL_LIFE = 0.34;
const MAX_SPARKS = 110;
const MAX_EMBERS = 64;
const MAX_FOOTSTEPS = 48;

const MAGMA = 0xff6a1a;

/** Collect every material attached under a group (the FX rigs are fixed). */
function collectMaterials(root: THREE.Object3D): THREE.Material[] {
  const found = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material;
    if (Array.isArray(mat)) mat.forEach((m) => found.add(m));
    else if (mat) found.add(mat);
  });
  return [...found];
}

/** Shared emissive material used by the one-shot FX rigs. */
function AdditiveMaterial({
  name,
  color = AMBER,
  opacity = 0,
  doubleSide = false,
}: {
  name?: string;
  color?: number;
  opacity?: number;
  doubleSide?: boolean;
}) {
  return (
    <meshBasicMaterial
      name={name}
      color={color}
      transparent
      opacity={opacity}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      side={doubleSide ? THREE.DoubleSide : THREE.FrontSide}
      toneMapped={false}
    />
  );
}


interface Shard {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  spin: THREE.Vector3;
  size: number;
  life: number;
  maxLife: number;
}

interface TrailRecord {
  position: THREE.Vector3;
  yaw: number;
  height: number;
  born: number;
}

interface SparkParticle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  spin: THREE.Vector3;
  size: number;
  life: number;
  maxLife: number;
}

interface EmberParticle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  size: number;
  life: number;
  maxLife: number;
}

export function FxLayer() {
  return (
    <>
      <Shards />
      <BisectEffect />
      <Shockwave />
      <SlashEffect />
      <FootstepPuffs />
      <TowerLaserEffect />
      <ArcaneMageEffect />
      <ImpactSparks />
      <LavaCracks />
      <FlyingCrown />
      <ScorchedCrater />
      <VictoryEmbers />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3D LAVA-EDGED CRYSTAL SHATTER                                       */
/* ------------------------------------------------------------------ */
function Shards() {
  const burst = useFxStore((s) => s.burst);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const shards = useRef<Shard[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fadeTween = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    if (!burst || !meshRef.current) return;
    const accent = burst.color === "w" ? CYAN : CRIMSON;
    if (matRef.current) {
      matRef.current.color.setHex(0xffffff);
      matRef.current.emissive.setHex(0xc94f18);
      matRef.current.emissiveIntensity = 1.05;

      fadeTween.current?.kill();
      fadeTween.current = gsap.to(matRef.current, {
        emissiveIntensity: 0.08,
        duration: 0.85,
        ease: "power2.out",
      });
    }

    // 44-53 low-poly lava-edged chunks per captured piece
    const count = 44 + Math.floor(Math.random() * 10);
    const pieceHeight = burst.height ?? 0.9;

    shards.current = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 6.2;
      return {
        position: new THREE.Vector3(
          burst.position[0] + (Math.random() - 0.5) * 0.4,
          pieceHeight * 0.3 + Math.random() * pieceHeight * 0.66,
          burst.position[2] + (Math.random() - 0.5) * 0.4
        ),
        velocity: new THREE.Vector3(
          Math.cos(angle) * speed,
          2.2 + Math.random() * 5.6,
          Math.sin(angle) * speed
        ),
        rotation: new THREE.Euler(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20
        ),
        size: 0.052 + Math.random() * 0.095,
        life: 0,
        maxLife: 1.25 + Math.random() * 0.75,
      };
    });

    // Hide all instances until the next frame positions them, avoiding a
    // one-frame flash of full-size shards at the world origin. Instance
    // colours alternate between the faction accent and white-hot magma.
    const mesh = meshRef.current;
    const isWhite = burst.color === "w";
    const obsidian = new THREE.Color(isWhite ? 0x45525e : 0x1a1518);
    const titanium = new THREE.Color(isWhite ? 0x627382 : 0x2a2024);
    const scorched = new THREE.Color(0x282320);
    const dullEmber = new THREE.Color(0xa64218);
    const mutedAccent = new THREE.Color(accent).multiplyScalar(0.45);
    for (let i = 0; i < MAX_SHARDS; i++) {
      const p = shards.current[i];
      if (p) dummy.position.copy(p.position);
      else dummy.position.set(0, -50, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(
        i,
        i % 5 === 0
          ? dullEmber
          : i % 5 === 1
          ? mutedAccent
          : i % 2 === 0
          ? obsidian
          : i % 3 === 0
          ? scorched
          : titanium
      );
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [burst, dummy]);

  useEffect(() => {
    return () => {
      fadeTween.current?.kill();
    };
  }, []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const list = shards.current;
    if (list.length === 0) {
      mesh.count = 0;
      return;
    }

    mesh.count = list.length;
    const step = Math.min(delta, 0.033);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life += step;

      if (p.life >= p.maxLife) {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.velocity.y -= 15.5 * step;
      p.position.addScaledVector(p.velocity, step);
      if (p.position.y < 0.04) {
        p.position.y = 0.04;
        p.velocity.y = Math.abs(p.velocity.y) * 0.48;
        p.velocity.x *= 0.7;
        p.velocity.z *= 0.7;
      }

      p.rotation.x += p.spin.x * step;
      p.rotation.y += p.spin.y * step;
      p.rotation.z += p.spin.z * step;

      const t = p.life / p.maxLife;
      // Scale-down as the shard cools
      const scale = p.size * (1 - t * t);
      dummy.position.copy(p.position);
      dummy.rotation.copy(p.rotation);
      dummy.scale.setScalar(Math.max(scale, 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_SHARDS]}
      count={0}
      frustumCulled={false}
      castShadow={false}
    >
      <tetrahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        ref={matRef}
        color={0xffffff}
        emissive={0xc94f18}
        emissiveIntensity={1.05}
        metalness={0.78}
        roughness={0.34}
        flatShading
      />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* TWO-HALF CLEAN DIAGONAL BISECTION BEFORE FRACTURE                   */
/* ------------------------------------------------------------------ */
function BisectEffect() {
  const bisect = useFxStore((s) => s.bisect);
  const rootRef = useRef<THREE.Group>(null);
  const lowerRef = useRef<THREE.Group>(null);
  const upperRef = useRef<THREE.Group>(null);

  const upperState = useRef({
    active: false,
    elapsed: 0,
    duration: 0.28,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(),
    spin: new THREE.Vector3(),
  });

  useEffect(() => {
    const root = rootRef.current;
    const lower = lowerRef.current;
    const upper = upperRef.current;
    if (!bisect || !root || !lower || !upper) return;

    const isWhite = bisect.color === "w";
    const armorColor = isWhite ? 0x5c6d7b : 0x1d171b;
    const trimColor = isWhite ? 0xaec0cf : 0x825965;
    const accent = isWhite ? CYAN : CRIMSON;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) return;
      if (mat.name === "armor") {
        mat.color.setHex(armorColor);
        mat.emissive.setHex(accent);
        mat.emissiveIntensity = 0.03;
      } else if (mat.name === "trim") {
        mat.color.setHex(trimColor);
        mat.emissive.setHex(accent);
        mat.emissiveIntensity = 0.08;
      } else if (mat.name === "moltenCut") {
        mat.color.setHex(0xff8c38);
        mat.emissive.setHex(0xff5e14);
        mat.emissiveIntensity = 1.45;
      }
    });

    const [dx, , dz] = bisect.direction;
    const yaw = Math.atan2(dx, dz);
    const h = bisect.height;
    const scaleY = h / 1.0;

    root.position.set(bisect.position[0], 0, bisect.position[2]);
    root.rotation.set(0, yaw, 0);
    root.visible = true;

    lower.position.set(0, 0, 0);
    lower.rotation.set(0, 0, 0);
    lower.scale.set(1, scaleY, 1);

    const [sx, sy, sz] = bisect.cutSlideDir;
    const st = upperState.current;
    st.active = true;
    st.elapsed = 0;
    st.duration = bisect.duration;
    st.pos.set(0, h * 0.48, 0);
    st.vel.set(sx * 1.45, Math.max(0.35, sy * 0.55), sz * 1.45);
    st.rot.set(0, 0, 0);
    st.spin.set(1.6, 0.7, -2.9);

    upper.position.copy(st.pos);
    upper.rotation.copy(st.rot);
    upper.scale.set(1, scaleY, 1);

    const tl = gsap.timeline();
    // Subtle jolt recoil on the lower planted half
    tl.to(lower.rotation, { x: -0.09, z: 0.06, duration: 0.09, ease: "power2.out" }, 0);
    tl.to(lower.rotation, { x: 0.02, z: 0, duration: 0.16, ease: "power2.inOut" }, 0.09);
    tl.call(
      () => {
        st.active = false;
        root.visible = false;
      },
      undefined,
      bisect.duration + 0.02
    );

    return () => {
      tl.kill();
    };
  }, [bisect]);

  useFrame((_, delta) => {
    const st = upperState.current;
    const upper = upperRef.current;
    if (!st.active || !upper) return;

    const step = Math.min(delta, 0.033);
    st.elapsed += step;
    st.vel.y -= 5.8 * step;
    st.pos.addScaledVector(st.vel, step);
    st.rot.x += st.spin.x * step;
    st.rot.y += st.spin.y * step;
    st.rot.z += st.spin.z * step;

    upper.position.copy(st.pos);
    upper.rotation.copy(st.rot);
  });

  return (
    <group ref={rootRef} visible={false} position={[0, -50, 0]}>
      {/* Lower severed base + torso up to diagonal cut plane */}
      <group ref={lowerRef}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.27, 0.1, 24]} />
          <meshStandardMaterial name="trim" color={0x627382} metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow>
          <cylinderGeometry args={[0.145, 0.21, 0.36, 24]} />
          <meshStandardMaterial name="armor" color={0x627382} metalness={0.82} roughness={0.25} />
        </mesh>
        {/* Glowing molten-steel diagonal cut face on lower half */}
        <mesh position={[0, 0.45, 0]} rotation={[0.42, 0, -0.46]}>
          <cylinderGeometry args={[0.15, 0.15, 0.018, 24]} />
          <meshStandardMaterial
            name="moltenCut"
            color={0xff8c38}
            emissive={0xff5e14}
            emissiveIntensity={1.45}
            metalness={0.4}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Upper severed torso + crown sliding off along diagonal cut angle */}
      <group ref={upperRef}>
        {/* Matching molten-steel diagonal cut face on bottom of upper half */}
        <mesh position={[0, 0.01, 0]} rotation={[0.42, 0, -0.46]}>
          <cylinderGeometry args={[0.148, 0.148, 0.018, 24]} />
          <meshStandardMaterial
            name="moltenCut"
            color={0xff8c38}
            emissive={0xff5e14}
            emissiveIntensity={1.45}
            metalness={0.4}
            roughness={0.25}
          />
        </mesh>
        {/* Upper torso & shoulder armor */}
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.115, 0.148, 0.28, 24]} />
          <meshStandardMaterial name="armor" color={0x627382} metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.115, 0.04, 24]} />
          <meshStandardMaterial name="trim" color={0xc2d0dc} metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Severed head / crown silhouette */}
        <mesh position={[0, 0.43, 0]} castShadow>
          <sphereGeometry args={[0.11, 20, 16]} />
          <meshStandardMaterial name="armor" color={0x627382} metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.075, 0.055, 18]} />
          <meshStandardMaterial name="trim" color={0xc2d0dc} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* GROUND SHOCKWAVE                                                    */
/* ------------------------------------------------------------------ */
function Shockwave() {
  const burst = useFxStore((s) => s.burst);
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    if (!burst || !meshRef.current || !matRef.current) return;
    const color = burst.color === "w" ? CYAN : CRIMSON;
    matRef.current.color.setHex(color);
    const mesh = meshRef.current;
    mesh.position.set(burst.position[0], 0.03, burst.position[2]);
    mesh.scale.setScalar(0.28);
    matRef.current.opacity = 0.42;

    const tl = gsap.timeline();
    tl.to(mesh.scale, { x: 4.2, y: 4.2, z: 4.2, duration: 0.58, ease: "power3.out" }, 0);
    tl.to(matRef.current, { opacity: 0, duration: 0.58, ease: "power2.out" }, 0);
    return () => {
      tl.kill();
    };
  }, [burst]);

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -50, 0]}>
      <ringGeometry args={[0.6, 0.78, 40]} />
      <meshBasicMaterial
        ref={matRef}
        color={CYAN}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* ENERGY SWORD SLASH (single arc / execution double arc)              */
/* ------------------------------------------------------------------ */
function SlashEffect() {
  const slash = useFxStore((s) => s.slash);
  const groupRef = useRef<THREE.Group>(null);
  const sweep1Ref = useRef<THREE.Group>(null);
  const sweep2Ref = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    const g = groupRef.current;
    const sweep1 = sweep1Ref.current;
    const sweep2 = sweep2Ref.current;
    if (!slash || !g || !sweep1 || !sweep2) return;

    const color = slash.color === "w" ? CYAN : CRIMSON;

    // Materials live in the scene graph; collect them fresh for every strike.
    const byName = new Map<string, THREE.MeshBasicMaterial[]>();
    collectMaterials(g).forEach((m) => {
      const mat = m as THREE.MeshBasicMaterial;
      if (mat.name === "steel") {
        mat.color.setHex(0xfff0d8);
      } else if (mat.name === "ember") {
        mat.color.setHex(0xff8c30);
      } else {
        mat.color.setHex(color);
      }
      const list = byName.get(mat.name) ?? [];
      list.push(mat);
      byName.set(mat.name, list);
    });
    const setOpacity = (name: string, value: number) => {
      byName.get(name)?.forEach((mat) => {
        mat.opacity = value;
      });
    };
    const fade = (name: string, delay: number, duration: number) => {
      byName.get(name)?.forEach((mat) => {
        tl.to(mat, { opacity: 0, duration, ease: "power2.in" }, delay);
      });
    };

    const dir = slash.direction;
    const baseYaw = dir ? Math.atan2(dir[0], dir[2]) : Math.random() * Math.PI * 2;
    const yaw = baseYaw - Math.PI / 2;

    const chest = slash.height ?? 0.64;
    const arcScale = slash.scale ?? 1;

    g.position.set(slash.position[0], chest, slash.position[2]);
    g.rotation.order = "YXZ";
    g.rotation.set(slash.tilt ?? 0, yaw, 0);
    g.scale.setScalar(0.55 * arcScale);
    sweep1.rotation.z = 0.96;
    sweep1.visible = true;
    sweep2.rotation.z = -1.32;
    sweep2.visible = Boolean(slash.double);

    setOpacity("steel", 0.92);
    setOpacity("ember", 0.44);
    setOpacity("flash", 0.55);
    if (lightRef.current) {
      lightRef.current.color.setHex(0xffaa52);
      lightRef.current.intensity = 7.5;
    }

    const flash = flashRef.current;
    if (flash) flash.scale.setScalar(0.2);

    const tl = gsap.timeline();
    tl.to(sweep1.rotation, { z: -1.16, duration: 0.24, ease: "power3.out" }, 0);
    if (slash.double) {
      tl.to(sweep2.rotation, { z: 0.96, duration: 0.26, ease: "power3.out" }, 0.02);
    }
    tl.to(g.scale, { x: 1.38, y: 1.38, z: 1.38, duration: 0.16, ease: "power3.out" }, 0);
    tl.to(g.scale, { x: 1.72, y: 1.72, z: 1.72, duration: 0.22, ease: "power1.out" }, 0.16);
    if (flash) {
      tl.to(flash.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.18, ease: "power3.out" }, 0);
    }

    // Fast clean fade
    fade("steel", 0.1, 0.22);
    fade("ember", 0.1, 0.22);
    fade("flash", 0.04, 0.16);
    if (lightRef.current) {
      tl.to(lightRef.current, { intensity: 0, duration: 0.24, ease: "power2.in" }, 0.06);
    }

    return () => {
      tl.kill();
    };
  }, [slash]);

  const arc = () => (
    <>
      {/* Razor-thin forged steel arc */}
      <mesh>
        <torusGeometry args={[0.56, 0.008, 6, 64, Math.PI * 1.15]} />
        <AdditiveMaterial name="steel" color={0xfff0d8} doubleSide />
      </mesh>
      {/* Subtle hot orange ember edge */}
      <mesh rotation={[0, 0, 0.06]}>
        <torusGeometry args={[0.566, 0.015, 6, 56, Math.PI * 1.04]} />
        <AdditiveMaterial name="ember" color={0xff8c30} doubleSide />
      </mesh>
    </>
  );

  return (
    <group ref={groupRef} position={[0, -50, 0]}>
      <group ref={sweep1Ref}>{arc()}</group>
      <group ref={sweep2Ref} visible={false}>
        {arc()}
      </group>

      {/* Crisp steel impact spark flash */}
      <mesh ref={flashRef}>
        <icosahedronGeometry args={[0.12, 0]} />
        <AdditiveMaterial name="flash" color={0xfff0d8} doubleSide />
      </mesh>

      <pointLight ref={lightRef} color={0xffaa52} intensity={0} distance={4} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* MOTION BLUR SPRINT TRAIL & GHOST AFTERIMAGES                        */
/* ------------------------------------------------------------------ */
function MotionBlurTrail() {
  const trail = useFxStore((s) => s.trail);
  const ghostRef = useRef<THREE.InstancedMesh>(null);
  const ribbonRef = useRef<THREE.InstancedMesh>(null);
  const ghostMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ribbonMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const records = useRef<TrailRecord[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastKey = useRef(-1);

  useEffect(() => {
    if (!trail || lastKey.current === trail.key) return;
    lastKey.current = trail.key;

    const color = trail.color === "w" ? CYAN : CRIMSON;
    ghostMatRef.current?.color.setHex(color);
    ribbonMatRef.current?.color.setHex(color);

    const [dx, , dz] = trail.direction ?? [0, 0, 1];
    const yaw = Math.atan2(dx, dz);

    records.current.push({
      position: new THREE.Vector3(trail.position[0], trail.position[1], trail.position[2]),
      yaw,
      height: trail.height ?? 0.9,
      born: performance.now(),
    });
    if (records.current.length > MAX_TRAILS) records.current.shift();
  }, [trail]);

  useFrame(() => {
    const ghostMesh = ghostRef.current;
    const ribbonMesh = ribbonRef.current;
    if (!ghostMesh || !ribbonMesh) return;

    const now = performance.now();
    records.current = records.current.filter((r) => now - r.born < TRAIL_LIFE * 1000);

    if (records.current.length === 0) {
      ghostMesh.count = 0;
      ribbonMesh.count = 0;
      return;
    }

    const len = records.current.length;
    ghostMesh.count = len;
    ribbonMesh.count = len;

    for (let i = 0; i < len; i++) {
      const rec = records.current[i];
      const age = (now - rec.born) / (TRAIL_LIFE * 1000);
      const fade = Math.max(0.0001, 1 - age);

      // Translucent ghost-afterimage silhouette
      dummy.position.set(rec.position.x, rec.position.y + rec.height * 0.44, rec.position.z);
      dummy.rotation.set(0, rec.yaw, 0);
      dummy.scale.set(0.16 * fade, rec.height * 0.42 * (0.65 + 0.35 * fade), 0.24 * fade);
      dummy.updateMatrix();
      ghostMesh.setMatrixAt(i, dummy.matrix);

      // Elongated horizontal motion-blur speed ribbon stretching behind attacker
      dummy.position.set(rec.position.x, rec.position.y + rec.height * 0.48, rec.position.z);
      dummy.rotation.set(0, rec.yaw, 0);
      dummy.scale.set(0.07 * fade, 0.22 * fade, 0.85 * (0.4 + 0.6 * fade));
      dummy.updateMatrix();
      ribbonMesh.setMatrixAt(i, dummy.matrix);
    }

    ghostMesh.instanceMatrix.needsUpdate = true;
    ribbonMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {/* Translucent ghost-afterimage silhouette */}
      <instancedMesh
        ref={ghostRef}
        args={[undefined, undefined, MAX_TRAILS]}
        count={0}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.7, 1, 2, 12]} />
        <meshBasicMaterial
          ref={ghostMatRef}
          color={CYAN}
          transparent
          opacity={0.055}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={ribbonRef}
        args={[undefined, undefined, MAX_TRAILS]}
        count={0}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          ref={ribbonMatRef}
          color={CYAN}
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* FOOTSTEP DUST & SPARK PUFFS ON SPRINT PLANT                         */
/* ------------------------------------------------------------------ */
function FootstepPuffs() {
  const footstep = useFxStore((s) => s.footstep);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const particles = useRef<SparkParticle[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastKey = useRef(-1);

  useEffect(() => {
    if (!footstep || lastKey.current === footstep.key) return;
    lastKey.current = footstep.key;

    matRef.current?.color.setHex(footstep.color === "w" ? 0x92f0ff : 0xff6e84);

    const [dx, , dz] = footstep.direction;
    for (let i = 0; i < 6; i++) {
      const spreadAngle = (Math.random() - 0.5) * 2.2;
      const cosA = Math.cos(spreadAngle);
      const sinA = Math.sin(spreadAngle);
      const bx = -dx * cosA - -dz * sinA;
      const bz = -dx * sinA + -dz * cosA;
      const speed = 0.5 + Math.random() * 1.1;

      particles.current.push({
        position: new THREE.Vector3(
          footstep.position[0] + (Math.random() - 0.5) * 0.08,
          footstep.position[1],
          footstep.position[2] + (Math.random() - 0.5) * 0.08
        ),
        velocity: new THREE.Vector3(
          bx * speed,
          0.45 + Math.random() * 0.85,
          bz * speed
        ),
        rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
        spin: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, 0),
        size: 0.018 + Math.random() * 0.024,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.16,
      });
    }
    if (particles.current.length > MAX_FOOTSTEPS) {
      particles.current.splice(0, particles.current.length - MAX_FOOTSTEPS);
    }
  }, [footstep]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const list = particles.current;
    if (list.length === 0) {
      mesh.count = 0;
      return;
    }

    const step = Math.min(delta, 0.033);
    const alive: SparkParticle[] = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life += step;
      if (p.life < p.maxLife) {
        p.velocity.y -= 3.2 * step;
        p.position.addScaledVector(p.velocity, step);
        if (p.position.y < 0.01) {
          p.position.y = 0.01;
          p.velocity.y = 0;
        }
        p.rotation.x += p.spin.x * step;
        p.rotation.y += p.spin.y * step;
        alive.push(p);
      }
    }
    particles.current = alive;
    mesh.count = alive.length;

    for (let i = 0; i < alive.length; i++) {
      const p = alive[i];
      const t = p.life / p.maxLife;
      dummy.position.copy(p.position);
      dummy.rotation.copy(p.rotation);
      dummy.scale.setScalar(Math.max(p.size * (1 - t * 0.85), 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_FOOTSTEPS]}
      count={0}
      frustumCulled={false}
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        ref={matRef}
        color={CYAN}
        transparent
        opacity={0.32}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* ROOK - DOTA 2 DEFENSE TOWER PLASMA ORB & SUSTAINED LASER BEAM       */
/* ------------------------------------------------------------------ */
function TowerLaserEffect() {
  const payload = useFxStore((s) => s.towerLaser);
  const rootRef = useRef<THREE.Group>(null);
  const orbRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Group>(null);
  const pulseRing1Ref = useRef<THREE.Mesh>(null);
  const pulseRing2Ref = useRef<THREE.Mesh>(null);
  const impactRef = useRef<THREE.Group>(null);
  const orbLightRef = useRef<THREE.PointLight>(null);
  const hitLightRef = useRef<THREE.PointLight>(null);

  const stateRef = useRef({
    active: false,
    beamActive: false,
    elapsed: 0,
    chargeDuration: 0.5,
    beamDuration: 1.65,
    length: 1,
  });

  useEffect(() => {
    const root = rootRef.current;
    const orb = orbRef.current;
    const beam = beamRef.current;
    const impact = impactRef.current;
    if (!payload || !root || !orb || !beam || !impact) return;

    const accent = payload.color === "w" ? CYAN : CRIMSON;
    const mats = collectMaterials(root) as THREE.MeshBasicMaterial[];
    const orbCoreMats: THREE.MeshBasicMaterial[] = [];
    const orbGlowMats: THREE.MeshBasicMaterial[] = [];
    const beamCoreMats: THREE.MeshBasicMaterial[] = [];
    const beamOuterMats: THREE.MeshBasicMaterial[] = [];

    mats.forEach((mat) => {
      mat.opacity = 0;
      if (mat.name === "orbCore") {
        mat.color.setHex(0xffffff);
        orbCoreMats.push(mat);
      } else if (mat.name === "orbGlow") {
        mat.color.setHex(accent);
        orbGlowMats.push(mat);
      } else if (mat.name === "beamCore") {
        mat.color.setHex(0xffffff);
        beamCoreMats.push(mat);
      } else if (mat.name === "beamOuter") {
        mat.color.setHex(accent);
        beamOuterMats.push(mat);
      }
    });

    if (orbLightRef.current) orbLightRef.current.color.setHex(accent);
    if (hitLightRef.current) hitLightRef.current.color.setHex(0xff842b);

    const oVec = new THREE.Vector3(...payload.origin);
    const tVec = new THREE.Vector3(...payload.target);
    const diff = tVec.clone().sub(oVec);
    const len = Math.max(diff.length(), 0.01);
    const mid = oVec.clone().add(tVec).multiplyScalar(0.5);
    const dir = diff.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    root.visible = true;
    orb.position.copy(oVec);
    orb.scale.setScalar(0.15);

    beam.position.copy(mid);
    beam.quaternion.copy(quat);
    beam.scale.set(1, len, 1);
    beam.visible = false;

    impact.position.copy(tVec);
    impact.visible = false;

    const s = stateRef.current;
    s.active = true;
    s.beamActive = false;
    s.elapsed = 0;
    s.chargeDuration = payload.chargeDuration;
    s.beamDuration = payload.beamDuration;
    s.length = len;

    const tl = gsap.timeline();
    // Phase 1: Ignite plasma orb above tower battlements
    tl.to(orb.scale, { x: 1.05, y: 1.05, z: 1.05, duration: payload.chargeDuration, ease: "back.out(1.7)" }, 0);
    tl.to(orbCoreMats, { opacity: 0.95, duration: 0.22, ease: "power2.out" }, 0);
    tl.to(orbGlowMats, { opacity: 0.85, duration: 0.25, ease: "power2.out" }, 0);
    if (orbLightRef.current) {
      tl.to(orbLightRef.current, { intensity: 16, duration: payload.chargeDuration, ease: "power2.out" }, 0);
    }

    // Phase 2: Fire thick sustained Dota 2 tower plasma laser beam
    const fireAt = payload.chargeDuration;
    tl.call(() => {
      s.beamActive = true;
      beam.visible = true;
      impact.visible = true;
    }, [], fireAt);
    tl.to(beamCoreMats, { opacity: 0.96, duration: 0.08, ease: "power2.out" }, fireAt);
    tl.to(beamOuterMats, { opacity: 0.72, duration: 0.1, ease: "power2.out" }, fireAt);
    if (hitLightRef.current) {
      tl.to(hitLightRef.current, { intensity: 18, duration: 0.12, ease: "power2.out" }, fireAt);
    }

    // Phase 3: End beam on explosion
    const endAt = fireAt + payload.beamDuration;
    tl.to(mats, { opacity: 0, duration: 0.14, ease: "power2.in" }, endAt - 0.14);
    if (orbLightRef.current) tl.to(orbLightRef.current, { intensity: 0, duration: 0.16 }, endAt - 0.14);
    if (hitLightRef.current) tl.to(hitLightRef.current, { intensity: 0, duration: 0.16 }, endAt - 0.14);
    tl.call(() => {
      s.active = false;
      s.beamActive = false;
      beam.visible = false;
      impact.visible = false;
      root.visible = false;
    }, [], endAt);

    return () => {
      tl.kill();
    };
  }, [payload]);

  useFrame((_, delta) => {
    const s = stateRef.current;
    if (!s.active) return;

    s.elapsed += delta;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x += delta * 6.5;
      ring1Ref.current.rotation.y += delta * 4.2;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 7.2;
      ring2Ref.current.rotation.z += delta * 5.1;
    }

    if (s.beamActive && beamRef.current) {
      const pulse = 1 + Math.sin(s.elapsed * 32) * 0.18;
      beamRef.current.scale.set(pulse, s.length, pulse);

      // Energy shock rings racing down the laser shaft from tower orb to target
      const t1 = ((s.elapsed * 3.4) % 1) - 0.5;
      const t2 = ((s.elapsed * 3.4 + 0.5) % 1) - 0.5;
      if (pulseRing1Ref.current) pulseRing1Ref.current.position.y = t1;
      if (pulseRing2Ref.current) pulseRing2Ref.current.position.y = t2;

      if (impactRef.current) {
        const hitScale = 0.85 + Math.sin(s.elapsed * 38) * 0.25;
        impactRef.current.scale.setScalar(hitScale);
      }
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* Battlement Plasma Orb */}
      <group ref={orbRef}>
        <mesh>
          <sphereGeometry args={[0.11, 20, 16]} />
          <AdditiveMaterial name="orbCore" color={0xffffff} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.21, 22, 16]} />
          <AdditiveMaterial name="orbGlow" color={CYAN} />
        </mesh>
        <mesh ref={ring1Ref}>
          <torusGeometry args={[0.26, 0.014, 8, 28]} />
          <AdditiveMaterial name="orbGlow" color={CYAN} />
        </mesh>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[0.2, 0.01, 8, 24]} />
          <AdditiveMaterial name="orbCore" color={0xffffff} />
        </mesh>
        <pointLight ref={orbLightRef} color={CYAN} intensity={0} distance={4} />
      </group>

      {/* Sustained Dota 2 Tower Plasma Beam */}
      <group ref={beamRef} visible={false}>
        <mesh>
          <cylinderGeometry args={[0.044, 0.044, 1, 14]} />
          <AdditiveMaterial name="beamCore" color={0xffffff} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.125, 0.145, 1, 18]} />
          <AdditiveMaterial name="beamOuter" color={CYAN} />
        </mesh>
        <mesh ref={pulseRing1Ref} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.025, 8, 22]} />
          <AdditiveMaterial name="beamCore" color={0xffffff} />
        </mesh>
        <mesh ref={pulseRing2Ref} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.028, 8, 22]} />
          <AdditiveMaterial name="beamOuter" color={CYAN} />
        </mesh>
      </group>

      {/* Target Impact Superheat Flare */}
      <group ref={impactRef} visible={false}>
        <mesh>
          <sphereGeometry args={[0.17, 18, 14]} />
          <AdditiveMaterial name="orbCore" color={0xffffff} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 18, 14]} />
          <AdditiveMaterial name="beamOuter" color={CYAN} />
        </mesh>
        <pointLight ref={hitLightRef} color={0xff842b} intensity={0} distance={4.5} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* QUEEN - ARCANE MAGE SPHERE & HIGH-ENERGY BEAM / PROJECTILE          */
/* ------------------------------------------------------------------ */
function ArcaneMageEffect() {
  const payload = useFxStore((s) => s.arcaneCast);
  const rootRef = useRef<THREE.Group>(null);
  const chargeOrbRef = useRef<THREE.Group>(null);
  const sigil1Ref = useRef<THREE.Mesh>(null);
  const sigil2Ref = useRef<THREE.Mesh>(null);
  const projectileRef = useRef<THREE.Group>(null);
  const beamTrailRef = useRef<THREE.Mesh>(null);
  const chargeLightRef = useRef<THREE.PointLight>(null);
  const projLightRef = useRef<THREE.PointLight>(null);

  const stateRef = useRef({ active: false, elapsed: 0 });

  useEffect(() => {
    const root = rootRef.current;
    const chargeOrb = chargeOrbRef.current;
    const projectile = projectileRef.current;
    const beamTrail = beamTrailRef.current;
    if (!payload || !root || !chargeOrb || !projectile || !beamTrail) return;

    const accent = payload.color === "w" ? CYAN : CRIMSON;
    const mats = collectMaterials(root) as THREE.MeshBasicMaterial[];
    const coreMats: THREE.MeshBasicMaterial[] = [];
    const auraMats: THREE.MeshBasicMaterial[] = [];

    mats.forEach((mat) => {
      mat.opacity = 0;
      if (mat.name === "core") {
        mat.color.setHex(0xffffff);
        coreMats.push(mat);
      } else if (mat.name === "aura") {
        mat.color.setHex(accent);
        auraMats.push(mat);
      }
    });

    if (chargeLightRef.current) chargeLightRef.current.color.setHex(accent);
    if (projLightRef.current) projLightRef.current.color.setHex(accent);

    const oVec = new THREE.Vector3(...payload.origin);
    const tVec = new THREE.Vector3(...payload.target);
    const diff = tVec.clone().sub(oVec);
    const len = Math.max(diff.length(), 0.01);
    const mid = oVec.clone().add(tVec).multiplyScalar(0.5);
    const dir = diff.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    root.visible = true;
    chargeOrb.position.copy(oVec);
    chargeOrb.scale.setScalar(0.12);
    chargeOrb.visible = true;

    projectile.position.copy(oVec);
    projectile.quaternion.copy(quat);
    projectile.visible = false;

    beamTrail.position.copy(mid);
    beamTrail.quaternion.copy(quat);
    beamTrail.scale.set(0.15, len, 0.15);
    beamTrail.visible = false;

    stateRef.current.active = true;
    stateRef.current.elapsed = 0;

    const tl = gsap.timeline();
    // Phase 1: Charge swirling arcane sphere above Queen's raised hands
    tl.to(chargeOrb.scale, { x: 1.15, y: 1.15, z: 1.15, duration: payload.chargeDuration, ease: "back.out(1.6)" }, 0);
    tl.to(coreMats, { opacity: 0.96, duration: 0.2, ease: "power2.out" }, 0);
    tl.to(auraMats, { opacity: 0.78, duration: 0.24, ease: "power2.out" }, 0);
    if (chargeLightRef.current) {
      tl.to(chargeLightRef.current, { intensity: 14, duration: payload.chargeDuration, ease: "power2.out" }, 0);
    }

    // Phase 2: Blast high-energy arcane projectile & trail beam across board
    const fireAt = payload.chargeDuration;
    tl.call(() => {
      chargeOrb.visible = false;
      projectile.visible = true;
      beamTrail.visible = true;
    }, [], fireAt);
    tl.to(projectile.position, {
      x: tVec.x,
      y: tVec.y,
      z: tVec.z,
      duration: payload.travelDuration,
      ease: "power2.in",
    }, fireAt);
    tl.to(beamTrail.scale, { x: 1.25, z: 1.25, duration: payload.travelDuration * 0.45, ease: "power2.out" }, fireAt);
    if (projLightRef.current) {
      tl.to(projLightRef.current, { intensity: 16, duration: 0.12 }, fireAt);
    }

    // Fade out right after impact
    const endAt = fireAt + payload.travelDuration;
    tl.to(mats, { opacity: 0, duration: 0.16, ease: "power2.in" }, endAt);
    if (chargeLightRef.current) tl.to(chargeLightRef.current, { intensity: 0, duration: 0.16 }, endAt);
    if (projLightRef.current) tl.to(projLightRef.current, { intensity: 0, duration: 0.16 }, endAt);
    tl.call(() => {
      stateRef.current.active = false;
      projectile.visible = false;
      beamTrail.visible = false;
      root.visible = false;
    }, [], endAt + 0.18);

    return () => {
      tl.kill();
    };
  }, [payload]);

  useFrame((_, delta) => {
    if (!stateRef.current.active) return;
    stateRef.current.elapsed += delta;
    if (sigil1Ref.current) {
      sigil1Ref.current.rotation.z += delta * 7.5;
      sigil1Ref.current.rotation.x += delta * 3.8;
    }
    if (sigil2Ref.current) {
      sigil2Ref.current.rotation.y -= delta * 8.2;
      sigil2Ref.current.rotation.z -= delta * 4.4;
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* Swirling Arcane Charge Sphere */}
      <group ref={chargeOrbRef} visible={false}>
        <mesh>
          <sphereGeometry args={[0.12, 20, 16]} />
          <AdditiveMaterial name="core" color={0xffffff} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.23, 22, 16]} />
          <AdditiveMaterial name="aura" color={CYAN} />
        </mesh>
        <mesh ref={sigil1Ref}>
          <torusGeometry args={[0.31, 0.015, 8, 32]} />
          <AdditiveMaterial name="aura" color={CYAN} />
        </mesh>
        <mesh ref={sigil2Ref}>
          <torusGeometry args={[0.25, 0.01, 8, 28]} />
          <AdditiveMaterial name="core" color={0xffffff} />
        </mesh>
        <pointLight ref={chargeLightRef} color={CYAN} intensity={0} distance={4.5} />
      </group>

      {/* High-Energy Arcane Projectile */}
      <group ref={projectileRef} visible={false}>
        <mesh>
          <sphereGeometry args={[0.14, 18, 14]} />
          <AdditiveMaterial name="core" color={0xffffff} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.25, 20, 14]} />
          <AdditiveMaterial name="aura" color={CYAN} />
        </mesh>
        <mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.18, 0.65, 16]} />
          <AdditiveMaterial name="aura" color={CYAN} />
        </mesh>
        <pointLight ref={projLightRef} color={CYAN} intensity={0} distance={4.5} />
      </group>

      {/* Arcane Beam Trail */}
      <mesh ref={beamTrailRef} visible={false}>
        <cylinderGeometry args={[0.075, 0.075, 1, 14]} />
        <AdditiveMaterial name="aura" color={CYAN} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* AWAKENING ENERGY VORTEX                                             */
/* ------------------------------------------------------------------ */
function AwakeningVortex() {
  const vortex = useFxStore((s) => s.vortex);
  const groupRef = useRef<THREE.Group>(null);

  const ribbons = useMemo(() => {
    const geometries: THREE.BufferGeometry[] = [];
    for (let r = 0; r < 3; r++) {
      const points: THREE.Vector3[] = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        const a = t * Math.PI * 4.4 + (r * Math.PI * 2) / 3;
        const radius = 0.15 + t * 0.42;
        points.push(new THREE.Vector3(Math.cos(a) * radius, t * 1.28, Math.sin(a) * radius));
      }
      geometries.push(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 72, 0.014, 3, false)
      );
    }
    return geometries;
  }, []);

  useEffect(() => {
    const g = groupRef.current;
    if (!vortex || !g) return;

    const color = vortex.color === "w" ? CYAN : CRIMSON;
    const mats = collectMaterials(g) as THREE.MeshBasicMaterial[];
    mats.forEach((mat) => {
      mat.color.setHex(color);
      mat.opacity = 0;
    });

    const fade = { value: 0 };
    const applyFade = () => {
      mats.forEach((mat) => {
        mat.opacity = fade.value;
      });
    };

    g.position.set(vortex.position[0], 0, vortex.position[2]);
    g.rotation.set(0, Math.random() * Math.PI * 2, 0);
    g.scale.setScalar(0.62);
    g.visible = true;

    const tl = gsap.timeline();
    tl.to(
      fade,
      { value: 0.8, duration: 0.16, ease: "power2.out", onUpdate: applyFade },
      0
    );
    tl.to(
      g.rotation,
      { y: g.rotation.y + Math.PI * 2.6, duration: 0.95, ease: "power1.out" },
      0
    );
    tl.to(
      g.scale,
      { x: 1.4, y: 1.65, z: 1.4, duration: 0.95, ease: "power2.out" },
      0
    );
    tl.to(g.position, { y: 0.26, duration: 0.95, ease: "power2.out" }, 0);
    tl.to(
      fade,
      { value: 0, duration: 0.4, ease: "power2.in", onUpdate: applyFade },
      0.55
    );
    tl.call(
      () => {
        g.visible = false;
      },
      undefined,
      1.0
    );

    return () => {
      tl.kill();
    };
  }, [vortex]);

  return (
    <group ref={groupRef} visible={false} position={[0, -50, 0]}>
      {ribbons.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <AdditiveMaterial color={CYAN} doubleSide />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* MOLTEN IMPACT SPARKS                                                */
/* ------------------------------------------------------------------ */
function ImpactSparks() {
  const sparks = useFxStore((s) => s.sparks);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const particles = useRef<SparkParticle[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!sparks || !meshRef.current) return;

    const sparkHex = sparks.steel
      ? 0xffb34d
      : sparks.color === "w"
      ? 0x7ecce0
      : 0xe67a42;
    matRef.current?.color.setHex(sparkHex);

    const count = Math.min(sparks.count, MAX_SPARKS);
    const [dx, dy, dz] = sparks.direction;

    particles.current = Array.from({ length: count }, () => {
      const speed = 2.2 + Math.random() * 4.4;
      return {
        position: new THREE.Vector3(
          sparks.position[0] + (Math.random() - 0.5) * 0.14,
          sparks.position[1] + (Math.random() - 0.5) * 0.16,
          sparks.position[2] + (Math.random() - 0.5) * 0.14
        ),
        velocity: new THREE.Vector3(
          dx * speed + (Math.random() - 0.5) * 2.2,
          dy * speed * 0.8 + 0.9 + Math.random() * 2.8,
          dz * speed + (Math.random() - 0.5) * 2.2
        ),
        rotation: new THREE.Euler(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 22
        ),
        size: (sparks.steel ? 0.008 : 0.011) + Math.random() * (sparks.steel ? 0.02 : 0.026),
        life: 0,
        maxLife: 0.3 + Math.random() * 0.36,
      };
    });

    const mesh = meshRef.current;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = particles.current[i];
      if (p) dummy.position.copy(p.position);
      else dummy.position.set(0, -50, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [sparks, dummy]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const list = particles.current;
    if (list.length === 0) {
      mesh.count = 0;
      return;
    }

    mesh.count = list.length;
    const step = Math.min(delta, 0.033);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life += step;

      if (p.life >= p.maxLife) {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.velocity.y -= 7.5 * step;
      p.position.addScaledVector(p.velocity, step);
      if (p.position.y < 0.02) {
        p.position.y = 0.02;
        p.velocity.y = Math.abs(p.velocity.y) * 0.3;
        p.velocity.x *= 0.6;
        p.velocity.z *= 0.6;
      }
      p.rotation.x += p.spin.x * step;
      p.rotation.y += p.spin.y * step;
      p.rotation.z += p.spin.z * step;

      const t = p.life / p.maxLife;
      dummy.position.copy(p.position);
      dummy.rotation.copy(p.rotation);
      dummy.scale.setScalar(Math.max(p.size * (1 - t), 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_SPARKS]}
      count={0}
      frustumCulled={false}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        ref={matRef}
        color={AMBER}
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* MAGMA CRACKS BURNED ACROSS THE DEFENDER                             */
/* ------------------------------------------------------------------ */
function LavaCracks() {
  const lava = useFxStore((s) => s.lava);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const cracks = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, i) => {
        const angle = (i / 9) * Math.PI * 2 + (((i * 37) % 10) / 10) * 0.42;
        const len = 0.1 + (((i * 53) % 7) / 7) * 0.16;
        return { angle, len };
      }),
    []
  );

  useEffect(() => {
    const g = groupRef.current;
    if (!lava || !g) return;

    const mats = collectMaterials(g) as THREE.MeshBasicMaterial[];
    mats.forEach((m) => {
      m.opacity = 0;
    });

    const [dx, , dz] = lava.direction;
    const yaw = Math.atan2(-dx, -dz);
    const offset = 0.235;

    g.position.set(
      lava.position[0] - dx * offset,
      lava.height,
      lava.position[2] - dz * offset
    );
    g.rotation.set(0, yaw, 0);
    g.scale.setScalar(THREE.MathUtils.clamp(lava.scale, 0.7, 1.5) * 0.95);
    g.visible = true;
    if (lightRef.current) lightRef.current.intensity = 0;

    const tl = gsap.timeline();
    tl.to(mats, { opacity: 0.95, duration: 0.1, ease: "power2.out" }, 0);
    if (lightRef.current) {
      tl.to(lightRef.current, { intensity: 4.5, duration: 0.14, ease: "power2.out" }, 0);
    }
    tl.to(mats, { opacity: 0.42, duration: 0.45, ease: "power2.inOut" }, 0.18);
    tl.to(mats, { opacity: 0, duration: 0.45, ease: "power2.in" }, 0.88);
    if (lightRef.current) {
      tl.to(lightRef.current, { intensity: 0, duration: 0.7, ease: "power2.in" }, 0.5);
    }
    tl.call(
      () => {
        g.visible = false;
      },
      undefined,
      1.35
    );

    return () => {
      tl.kill();
    };
  }, [lava]);

  return (
    <group ref={groupRef} visible={false} position={[0, -50, 0]}>
      {cracks.map((c, i) => (
        <mesh
          key={i}
          position={[Math.cos(c.angle) * c.len * 0.5, Math.sin(c.angle) * c.len * 0.5, 0]}
          rotation={[0, 0, c.angle - Math.PI / 2]}
        >
          <boxGeometry args={[0.016, c.len, 0.006]} />
          <AdditiveMaterial name="lava" color={0xff7a1e} doubleSide />
        </mesh>
      ))}
      <mesh>
        <circleGeometry args={[0.085, 10]} />
        <AdditiveMaterial name="lava" color={0xff7a1e} doubleSide />
      </mesh>
      <pointLight ref={lightRef} color={0xff7a1e} intensity={0} distance={1.9} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* FLYING CROWN / HEAD                                                 */
/* ------------------------------------------------------------------ */
interface CrownState {
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
  maxLife: number;
  bounces: number;
  baseScale: number;
}

function FlyingCrown() {
  const decap = useFxStore((s) => s.decap);
  const groupRef = useRef<THREE.Group>(null);

  const bandMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: CRIMSON,
        emissive: CRIMSON,
        emissiveIntensity: 1.5,
        metalness: 0.9,
        roughness: 0.2,
        flatShading: true,
      }),
    []
  );
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: CRIMSON,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  );

  const state = useRef<CrownState>({
    active: false,
    position: new THREE.Vector3(0, -50, 0),
    velocity: new THREE.Vector3(),
    rotation: new THREE.Vector3(),
    spin: new THREE.Vector3(),
    life: 0,
    maxLife: 1.9,
    bounces: 0,
    baseScale: 1,
  });

  useEffect(() => {
    if (!decap) return;
    const [dx, , dz] = decap.direction;
    const s = state.current;

    s.active = true;
    s.position.set(
      decap.position[0],
      decap.height * 0.82 + 0.12,
      decap.position[2]
    );
    s.velocity.set(
      dx * 1.35 + (Math.random() - 0.5) * 0.9,
      3.4,
      dz * 1.35 + (Math.random() - 0.5) * 0.9
    );
    s.rotation.set(0, Math.random() * Math.PI, 0);
    s.spin.set(
      (Math.random() - 0.5) * 7,
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 8
    );
    s.life = 0;
    s.bounces = 0;
    s.baseScale = THREE.MathUtils.clamp(0.72 + decap.height * 0.34, 0.8, 1.32);

    const accent = decap.color === "w" ? CYAN : CRIMSON;
    bandMat.color.setHex(accent);
    bandMat.emissive.setHex(accent);
    glowMat.color.setHex(accent);

    if (groupRef.current) {
      groupRef.current.visible = true;
      groupRef.current.scale.setScalar(s.baseScale);
    }
  }, [decap, bandMat, glowMat]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    const s = state.current;
    if (!g || !s.active) return;

    const step = Math.min(delta, 0.033);
    s.life += step;
    s.velocity.y -= 9.5 * step;
    s.position.addScaledVector(s.velocity, step);

    if (s.position.y < 0.11) {
      s.position.y = 0.11;
      if (s.bounces < 2) {
        s.bounces += 1;
        s.velocity.y = Math.abs(s.velocity.y) * 0.42;
        s.velocity.x *= 0.65;
        s.velocity.z *= 0.65;
      } else {
        s.velocity.set(0, 0, 0);
      }
    }

    s.rotation.x += s.spin.x * step;
    s.rotation.y += s.spin.y * step;
    s.rotation.z += s.spin.z * step;

    g.position.copy(s.position);
    g.rotation.set(s.rotation.x, s.rotation.y, s.rotation.z);

    const t = s.life / s.maxLife;
    const shrink = t > 0.7 ? Math.max(0.001, 1 - (t - 0.7) / 0.3) : 1;
    g.scale.setScalar(s.baseScale * shrink);

    if (s.life >= s.maxLife) {
      s.active = false;
      g.visible = false;
    }
  });

  return (
    <group ref={groupRef} visible={false} position={[0, -50, 0]}>
      {/* Crown band */}
      <mesh castShadow material={bandMat}>
        <cylinderGeometry args={[0.1, 0.088, 0.062, 6]} />
      </mesh>
      {/* Crown spikes */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={`crown-spike-${i}`}
            position={[Math.cos(a) * 0.07, 0.085, Math.sin(a) * 0.07]}
            rotation={[Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18]}
            material={glowMat}
          >
            <coneGeometry args={[0.024, 0.11, 4]} />
          </mesh>
        );
      })}
      {/* Molten core */}
      <mesh position={[0, 0.01, 0]} material={glowMat}>
        <octahedronGeometry args={[0.05, 0]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* SCORCHED MAGMA CRATER DECAL                                         */
/* ------------------------------------------------------------------ */
function ScorchedCrater() {
  const crater = useFxStore((s) => s.crater);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const cracks = useMemo(
    () =>
      Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2 + (((i * 41) % 9) / 9) * 0.4;
        const len = 0.12 + (((i * 29) % 8) / 8) * 0.26;
        return { angle, len };
      }),
    []
  );

  useEffect(() => {
    const g = groupRef.current;
    if (!crater || !g) return;

    const mats = collectMaterials(g) as THREE.MeshBasicMaterial[];
    const discMats: THREE.MeshBasicMaterial[] = [];
    const glowMats: THREE.MeshBasicMaterial[] = [];
    mats.forEach((m) => {
      m.opacity = 0;
      if (m.name === "disc") discMats.push(m);
      else glowMats.push(m);
    });

    g.position.set(crater.position[0], 0.012, crater.position[2]);
    g.rotation.set(0, Math.random() * Math.PI * 2, 0);
    g.scale.setScalar(0.28);
    g.visible = true;
    if (lightRef.current) lightRef.current.intensity = 0;

    const tl = gsap.timeline();
    tl.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.32, ease: "back.out(1.5)" }, 0);
    tl.to(discMats, { opacity: 0.78, duration: 0.22, ease: "power2.out" }, 0);
    tl.to(glowMats, { opacity: 0.34, duration: 0.2, ease: "power2.out" }, 0.04);
    if (lightRef.current) {
      tl.to(lightRef.current, { intensity: 2.8, duration: 0.28, ease: "power2.out" }, 0.04);
    }
    tl.to(glowMats, { opacity: 0, duration: 1.6, ease: "power2.in" }, 2.2);
    tl.to(discMats, { opacity: 0, duration: 1.5, ease: "power2.in" }, 2.7);
    if (lightRef.current) {
      tl.to(lightRef.current, { intensity: 0, duration: 1.6, ease: "power2.in" }, 2.2);
    }
    tl.call(
      () => {
        g.visible = false;
      },
      undefined,
      4.3
    );

    return () => {
      tl.kill();
    };
  }, [crater]);

  return (
    <group ref={groupRef} visible={false} position={[0, -50, 0]}>
      {/* Charred scorch disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.44, 26]} />
        <meshBasicMaterial name="disc" color={0x0a0504} transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Molten rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.25, 0.35, 30]} />
        <AdditiveMaterial name="glow" color={0xff7a24} doubleSide />
      </mesh>
      {/* Cracks radiating across the tile */}
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        {cracks.map((c, i) => (
          <mesh
            key={i}
            position={[Math.cos(c.angle) * c.len * 0.5, Math.sin(c.angle) * c.len * 0.5, 0]}
            rotation={[0, 0, c.angle - Math.PI / 2]}
          >
            <boxGeometry args={[0.02, c.len, 0.007]} />
            <AdditiveMaterial name="glow" color={0xff7a24} doubleSide />
          </mesh>
        ))}
      </group>
      <pointLight ref={lightRef} color={0xff7a24} intensity={0} distance={3.2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* VICTORY EMBERS                                                      */
/* ------------------------------------------------------------------ */
function VictoryEmbers() {
  const embers = useFxStore((s) => s.embers);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const particles = useRef<EmberParticle[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!embers || !meshRef.current) return;

    matRef.current?.color.setHex(embers.color === "w" ? 0x9df6ff : 0xffb35a);

    const count = Math.min(MAX_EMBERS, 42);
    particles.current = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.1 + Math.random() * 0.32;
      return {
        position: new THREE.Vector3(
          embers.position[0] + Math.cos(angle) * radius,
          0.04 + Math.random() * 0.5,
          embers.position[2] + Math.sin(angle) * radius
        ),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.35,
          0.5 + Math.random() * 1.2,
          (Math.random() - 0.5) * 0.35
        ),
        size: 0.012 + Math.random() * 0.024,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.9,
      };
    });

    const mesh = meshRef.current;
    for (let i = 0; i < MAX_EMBERS; i++) {
      const p = particles.current[i];
      if (p) dummy.position.copy(p.position);
      else dummy.position.set(0, -50, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [embers, dummy]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const list = particles.current;
    if (list.length === 0) {
      mesh.count = 0;
      return;
    }

    mesh.count = list.length;
    const step = Math.min(delta, 0.033);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life += step;

      if (p.life >= p.maxLife) {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.position.addScaledVector(p.velocity, step);
      p.velocity.x += Math.sin(p.life * 6 + i) * 0.12 * step;

      const t = p.life / p.maxLife;
      dummy.position.copy(p.position);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(p.size * (1 - t * 0.8), 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_EMBERS]}
      count={0}
      frustumCulled={false}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        ref={matRef}
        color={AMBER}
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
