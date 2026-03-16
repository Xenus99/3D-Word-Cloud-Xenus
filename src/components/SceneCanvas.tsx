import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef } from "react";
import type { Mesh } from "three";

function SpinningBox() {
  const meshRef = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    meshRef.current.rotation.x += delta * 0.5;
    meshRef.current.rotation.y += delta * 0.8;
  });

  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[1.6, 1.6, 1.6]} />
      <meshStandardMaterial color="#3156d3" metalness={0.2} roughness={0.35} />
    </mesh>
  );
}

export default function SceneCanvas() {
  return (
    <section className="scene-shell">
      <div className="scene-shell__frame">
        <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
          <color attach="background" args={["#f7f9ff"]} />
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 4, 5]} intensity={1.2} />
          <directionalLight position={[-3, -2, -4]} intensity={0.5} />
          <SpinningBox />
          <OrbitControls enableDamping />
        </Canvas>
      </div>
    </section>
  );
}
