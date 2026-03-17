import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import { useRef } from "react";
import type { Group } from "three";
import type { WordDatum } from "../types/word";

type SceneCanvasProps = {
  words: WordDatum[];
};

type WordItemProps = {
  text: string;
  position: [number, number, number];
  color: string;
  fontSize: number;
};

function WordItem({ text, position, color, fontSize }: WordItemProps) {
  const textRef = useRef<any>(null);
  const { camera } = useThree();

  useFrame(() => {
    if (!textRef.current) return;
    textRef.current.quaternion.copy(camera.quaternion);
  });

  return (
    <Text
      ref={textRef}
      position={position}
      fontSize={fontSize}
      color={color}
      anchorX="center"
      anchorY="middle"
    >
      {text}
    </Text>
  );
}

function buildSpherePositions(count: number, radius: number) {
  return Array.from({ length: count }, (_, index) => {
    const phi = Math.acos(1 - (2 * (index + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * (index + 0.5);

    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);

    return [x, y, z] as [number, number, number];
  });
}

function WordCloud({ words }: SceneCanvasProps) {
  const groupRef = useRef<Group>(null);
  const positions = buildSpherePositions(words.length, 2.25);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    groupRef.current.rotation.y += delta * 0.18;
    groupRef.current.rotation.x += delta * 0.04;
  });

  return (
    <group ref={groupRef}>
      {words.map((word, index) => {
        const fontSize = 0.18 + word.weight * 0.012;

        return (
          <WordItem
            key={`${word.text}-${index}`}
            text={word.text}
            position={positions[index]}
            color={word.color ?? "#1f2937"}
            fontSize={fontSize}
          />
        );
      })}
    </group>
  );
}

export default function SceneCanvas({ words }: SceneCanvasProps) {
  return (
    <section className="scene-shell">
      <div className="scene-shell__frame">
        <Canvas camera={{ position: [0, 0, 7], fov: 50 }}>
          <color attach="background" args={["#f7f9ff"]} />
          <ambientLight intensity={1} />
          <directionalLight position={[4, 5, 6]} intensity={1.4} />
          {words.length > 0 ? <WordCloud words={words} /> : null}
          <OrbitControls enableDamping />
        </Canvas>
      </div>
    </section>
  );
}
