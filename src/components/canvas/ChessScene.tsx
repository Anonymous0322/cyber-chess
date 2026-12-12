"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useChessStore } from "@/store/useChessStore";
import { Board } from "./Board";
import { Piece } from "./Piece";
import { SceneEnvironment } from "./SceneEnvironment";
import { FxLayer } from "./FxLayer";
import { CameraDirector } from "./CameraDirector";

function Scene() {
  const pieces = useChessStore((s) => s.pieces);

  return (
    <>
      <SceneEnvironment />
      <Board />
      {pieces.map((piece) => (
        <Piece key={piece.id} piece={piece} />
      ))}
      <FxLayer />
      <CameraDirector />
    </>
  );
}

export default function ChessScene() {
  const selectSquare = useChessStore((s) => s.selectSquare);

  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 2]}
      shadows="percentage"
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      }}
      camera={{ position: [0, 9.2, 7.7], fov: 48, near: 0.1, far: 120 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.94;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      onPointerMissed={() => selectSquare(null)}
      style={{ touchAction: "none" }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}
