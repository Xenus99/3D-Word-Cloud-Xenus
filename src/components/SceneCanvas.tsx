import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import type { Group, Mesh, Texture } from "three";
import * as THREE from "three";
import { TextureLoader } from "three";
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
const WHEEL_SENSITIVITY = 0.0007;
const DISPLAY_FONT_URL =
  "https://cdn.jsdelivr.net/npm/@fontsource/baloo-2@5.0.20/files/baloo-2-latin-700-normal.woff";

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

function getHeatmapColor(weight: number, minWeight: number, maxWeight: number) {
  if (maxWeight === minWeight) {
    return "#84cc16";
  }

  const normalized = (weight - minWeight) / (maxWeight - minWeight);
  const hue = normalized * 120;
  const color = new THREE.Color().setHSL(hue / 360, 0.72, 0.32);

  return `#${color.getHexString()}`;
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
    <group ref={textRef} position={position}>
      <Text
        position={[0, 0, 0]}
        font={DISPLAY_FONT_URL}
        fontSize={fontSize}
        color={color}
        anchorX="center"
        anchorY="middle"
        fillOpacity={1}
        outlineWidth={0.028}
        outlineBlur={0.018}
        outlineColor="rgba(255,255,255,0.95)"
        strokeWidth={0.01}
        strokeColor="#ffffff"
      >
        {text}
      </Text>
    </group>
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
  const roadCenterZ = CAMERA_START_Z - roadLength / 2;
  const weights = words.map((word) => word.weight);
  const maxWeight = weights.length > 0 ? Math.max(...weights) : 1;
  const minWeight = weights.length > 0 ? Math.min(...weights) : 1;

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
        position={[0, -0.01, roadCenterZ]}
      >
        <planeGeometry args={[10, roadLength]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>

      <group ref={stripeGroupRef}>
        {Array.from({ length: stripeCount }).map((_, index) => (
          <mesh
            key={index}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0, CAMERA_START_Z - index * 12]}
          >
            <planeGeometry args={[0.18, 4.2]} />
            <meshBasicMaterial color="#ffe7a3" />
          </mesh>
        ))}
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, -0.02, roadCenterZ]}>
        <planeGeometry args={[4, roadLength]} />
        <meshStandardMaterial color="#355e3b" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, -0.02, roadCenterZ]}>
        <planeGeometry args={[4, roadLength]} />
        <meshStandardMaterial color="#355e3b" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.25, 0.01, roadCenterZ]}>
        <planeGeometry args={[0.9, roadLength]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.25, 0.01, roadCenterZ]}>
        <planeGeometry args={[0.9, roadLength]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>

      {words.map((word, index) => {
        const fontSize = 0.42 + word.weight * 0.02;

        return (
          <CameraFacingWord
            key={`${word.text}-${index}`}
            text={word.text}
            position={[word.x, word.y, word.z]}
            color={getHeatmapColor(word.weight, minWeight, maxWeight)}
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
        1.15,
        0.08
      );
      state.camera.lookAt(0, 0.95, -20);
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
      1.18,
      0.08
    );
    state.camera.lookAt(0, 1.0, state.camera.position.z - 16);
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

function SunsetBackdrop() {
  const texture = useLoader(TextureLoader, "/sunset.png");

  texture.colorSpace = THREE.SRGBColorSpace;

  return <primitive attach="background" object={texture as Texture} />;
}

function Clouds({ sunZ }: { sunZ: number }) {
  const cloudBanks = useMemo(
    () => [
      {
        x: -8,
        y: 8.8,
        z: sunZ + 22,
        scale: 1.15,
        puffs: [
          [-1.8, 0.2, 0, 1.4],
          [-0.7, 0.55, 0.25, 1.75],
          [0.75, 0.35, -0.1, 1.6],
          [1.95, 0.05, 0.1, 1.2],
        ],
      },
      {
        x: 7.5,
        y: 9.4,
        z: sunZ + 12,
        scale: 0.95,
        puffs: [
          [-1.5, 0.15, 0.2, 1.2],
          [-0.3, 0.5, 0, 1.55],
          [1.0, 0.28, -0.15, 1.45],
          [2.0, 0.0, 0.1, 1.05],
        ],
      },
      {
        x: -2.2,
        y: 10.6,
        z: sunZ - 6,
        scale: 0.72,
        puffs: [
          [-1.2, 0.05, 0, 1.0],
          [-0.1, 0.4, 0.15, 1.3],
          [1.0, 0.18, -0.05, 1.15],
        ],
      },
    ],
    [sunZ]
  );

  return (
    <group>
      {cloudBanks.map((cloud, cloudIndex) => (
        <group
          key={`cloud-${cloudIndex}`}
          position={[cloud.x, cloud.y, cloud.z]}
          scale={cloud.scale}
        >
          {cloud.puffs.map(([x, y, z, radius], puffIndex) => (
            <mesh
              key={`cloud-${cloudIndex}-puff-${puffIndex}`}
              position={[x, y, z]}
            >
              <sphereGeometry args={[radius, 20, 20]} />
              <meshStandardMaterial
                color="#fff7ed"
                transparent
                opacity={0.9}
                roughness={0.95}
                metalness={0}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function SceneCanvas({ words }: SceneCanvasProps) {
  const [travelProgress, setTravelProgress] = useState(0);
  const roadWords = useMemo(() => buildRoadWords(words), [words]);

  const lastWordZ =
    roadWords.length > 0 ? roadWords[roadWords.length - 1].z : -40;
  const sunZ = lastWordZ - SUN_OFFSET;
  const roadLength = Math.abs(sunZ) + 80;

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    event.preventDefault();

    setTravelProgress((current) =>
      THREE.MathUtils.clamp(
        current + event.deltaY * WHEEL_SENSITIVITY,
        0,
        1
      )
    );
  }

  return (
    <section className="scene-shell">
      <div className="scene-shell__frame" onWheel={handleWheel}>
        <Canvas camera={{ position: [0, 1.4, CAMERA_START_Z], fov: 45 }}>
          <Suspense fallback={<color attach="background" args={["#f97316"]} />}>
            <SunsetBackdrop />
          </Suspense>
          <fog attach="fog" args={["#f59e0b", 24, Math.abs(sunZ) + 60]} />
          <ambientLight intensity={1.05} />
          <directionalLight position={[0, 8, 6]} intensity={1.7} color="#fff4d6" />
          <directionalLight position={[-4, 3, -10]} intensity={0.55} color="#ff9966" />

          <CameraRig scrollProgress={travelProgress} words={roadWords} sunZ={sunZ} />
          <Sunset sunZ={sunZ} />
          <Clouds sunZ={sunZ} />
          <Road words={roadWords} roadLength={roadLength} />
        </Canvas>
      </div>
    </section>
  );
}
