import { Canvas, useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import * as THREE from "three";
import type { WordDatum } from "../types/word";
import "../scene.css";


type SceneCanvasProps = {
  words: WordDatum[];
};

type RoadWord = WordDatum & {
  z: number;
  x: number;
  y: number;
};

const CAMERA_START_Z = 10;
const WORD_GAP = 20;
const SUN_OFFSET = 34;
const CAMERA_SUN_OFFSET = 12;

function buildRoadWords(words: WordDatum[]): RoadWord[] {
  const sorted = [...words].sort((a, b) => b.weight - a.weight);

  return sorted.map((word, index) => {
    const lane = index % 3;
    const laneOffset = lane === 0 ? -2.4 : lane === 1 ? 0 : 2.4;
    const jitter = ((index % 2 === 0 ? 1 : -1) * (0.15 * (index % 4)));
    const z = -index * WORD_GAP;
    const y = 1.3 + Math.min(word.weight * 0.018, 1.5);

    return {
      ...word,
      x: laneOffset + jitter,
      y,
      z,
    };
  });
}

function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      if (maxScroll <= 0) {
        setProgress(0);
        return;
      }

      setProgress(window.scrollY / maxScroll);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return progress;
}

function CameraFacingWord({
  text,
  position,
  color,
  fontSize,
}: {
  text: string;
  position: [number, number, number];
  color: string;
  fontSize: number;
}) {
  const textRef = useRef<any>(null);

  useFrame(({ camera }) => {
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
      outlineWidth={0.02}
      outlineColor="#111827"
    >
      {text}
    </Text>
  );
}

function Road({
  words,
  roadLength,
}: {
  words: RoadWord[];
  roadLength: number;
}) {
  const roadRef = useRef<Mesh>(null);
  const stripeGroupRef = useRef<Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const drift = Math.sin(t * 0.15) * 0.035;

    if (roadRef.current) {
      roadRef.current.position.x = drift;
    }

    if (stripeGroupRef.current) {
      stripeGroupRef.current.position.x = drift;
    }
  });

  const stripeCount = Math.ceil(roadLength / 12);

  return (
    <group>
      <mesh
        ref={roadRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, -roadLength / 2]}
      >
        <planeGeometry args={[10, roadLength]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>

      <group ref={stripeGroupRef}>
        {Array.from({ length: stripeCount }).map((_, index) => (
          <mesh
            key={index}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0, -index * 12]}
          >
            <planeGeometry args={[0.18, 4.2]} />
            <meshBasicMaterial color="#ffe7a3" />
          </mesh>
        ))}
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, -0.02, -roadLength / 2]}>
        <planeGeometry args={[4, roadLength]} />
        <meshStandardMaterial color="#355e3b" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, -0.02, -roadLength / 2]}>
        <planeGeometry args={[4, roadLength]} />
        <meshStandardMaterial color="#355e3b" />
      </mesh>

      {words.map((word, index) => {
        const fontSize = 0.42 + word.weight * 0.02;

        return (
          <CameraFacingWord
            key={`${word.text}-${index}`}
            text={word.text}
            position={[word.x, word.y, word.z]}
            color={word.color ?? "#ffffff"}
            fontSize={fontSize}
          />
        );
      })}
    </group>
  );
}

function CameraRig({
  scrollProgress,
  words,
  sunZ,
}: {
  scrollProgress: number;
  words: RoadWord[];
  sunZ: number;
}) {
  useFrame((state) => {
    if (words.length === 0) {
      state.camera.position.z = THREE.MathUtils.lerp(
        state.camera.position.z,
        CAMERA_START_Z,
        0.08
      );
      state.camera.position.y = THREE.MathUtils.lerp(
        state.camera.position.y,
        1.4,
        0.08
      );
      state.camera.lookAt(0, 1.2, -20);
      return;
    }

    const segmentCount = words.length + 1;
    const scaledProgress = scrollProgress * segmentCount;
    const segmentIndex = Math.min(Math.floor(scaledProgress), segmentCount - 1);
    const segmentT = scaledProgress - segmentIndex;

    let fromZ: number;
    let toZ: number;

    if (segmentIndex === 0) {
      fromZ = CAMERA_START_Z;
      toZ = words[0].z + 6;
    } else if (segmentIndex < words.length) {
      fromZ = words[segmentIndex - 1].z + 6;
      toZ = words[segmentIndex].z + 6;
    } else {
      fromZ = words[words.length - 1].z + 6;
      toZ = sunZ + CAMERA_SUN_OFFSET;
    }

    const targetZ = THREE.MathUtils.lerp(fromZ, toZ, segmentT);

    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      targetZ,
      0.08
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      1.45,
      0.08
    );
    state.camera.lookAt(0, 1.3, state.camera.position.z - 16);
  });

  return null;
}

function Sunset({ sunZ }: { sunZ: number }) {
  return (
    <group position={[0, 5.5, sunZ]}>
      <mesh>
        <sphereGeometry args={[4.5, 32, 32]} />
        <meshBasicMaterial color="#ffb347" />
      </mesh>
    </group>
  );
}

export default function SceneCanvas({ words }: SceneCanvasProps) {
  const scrollProgress = useScrollProgress();
  const roadWords = useMemo(() => buildRoadWords(words), [words]);

  const lastWordZ =
    roadWords.length > 0 ? roadWords[roadWords.length - 1].z : -40;
  const sunZ = lastWordZ - SUN_OFFSET;
  const roadLength = Math.abs(sunZ) + 80;

  return (
    <section className="scene-shell">
      <div className="scene-shell__frame">
        <Canvas camera={{ position: [0, 1.4, CAMERA_START_Z], fov: 45 }}>
          <color attach="background" args={["#f97316"]} />
          <fog attach="fog" args={["#f59e0b", 24, Math.abs(sunZ) + 60]} />
          <ambientLight intensity={1.05} />
          <directionalLight position={[0, 8, 6]} intensity={1.7} color="#fff4d6" />
          <directionalLight position={[-4, 3, -10]} intensity={0.55} color="#ff9966" />

          <CameraRig scrollProgress={scrollProgress} words={roadWords} sunZ={sunZ} />
          <Sunset sunZ={sunZ} />
          <Road words={roadWords} roadLength={roadLength} />
        </Canvas>
      </div>
    </section>
  );
}
