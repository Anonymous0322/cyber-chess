"use client";

import { Environment, Grid, Lightformer, Sparkles } from "@react-three/drei";
import { CYAN, CRIMSON } from "./PieceGeometry";

export function SceneEnvironment() {
  return (
    <>
      <color attach="background" args={["#04060a"]} />
      <fog attach="fog" args={["#04060a", 22, 52]} />

      {/* Procedural studio environment (no external HDR assets) */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#a8dce8"
          position={[0, 5, 7]}
          scale={[11, 2.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#d96b7e"
          position={[0, 5, -7]}
          scale={[11, 2.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={3.1}
          color="#f4f8fc"
          position={[0, 9.5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#80a4cc"
          position={[-8, 3, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 3, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#e8cfb2"
          position={[8, 3, -2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 3, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Grounded PBR lighting rig */}
      <ambientLight intensity={0.44} color="#a6bccb" />
      <hemisphereLight args={["#4b6c7e", "#120609", 0.68]} />
      <directionalLight
        position={[7, 14, 6]}
        intensity={3.1}
        color="#f2f6fa"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-8, 8, -7]} intensity={0.85} color="#cfa0aa" />
      <directionalLight position={[6, 4, -8]} intensity={0.55} color="#9cc2d4" />
      <pointLight position={[0, 6, 6.5]} intensity={14} distance={18} color={CYAN} />
      <pointLight position={[0, 6, -6.5]} intensity={12} distance={18} color={CRIMSON} />
      <pointLight position={[0, 8, 0]} intensity={16} distance={16} color="#dce8f2" />

      <Grid
        position={[0, -0.56, 0]}
        args={[44, 44]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#0d2028"
        sectionSize={4}
        sectionThickness={0.95}
        sectionColor="#133340"
        fadeDistance={36}
        fadeStrength={1.35}
        infiniteGrid
      />

      <Sparkles
        count={45}
        scale={[16, 7, 16]}
        position={[0, 3, 0]}
        size={1.5}
        speed={0.2}
        opacity={0.14}
        color="#7ad6e6"
      />
      <Sparkles
        count={32}
        scale={[16, 6, 16]}
        position={[0, 2.4, 0]}
        size={1.2}
        speed={0.18}
        opacity={0.1}
        color="#d9687d"
      />
    </>
  );
}
