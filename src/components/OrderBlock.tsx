import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Order } from "../types";
import { playCeramicImpact } from "./AudioController";

type OrderBlockProps = {
  order: Order;
  index: number;
  active: boolean;
  isNew: boolean;
  onLand: (id: string) => void;
};

function numberTexture(number: string, active: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = active ? "#FFFFFF" : "#2348E5";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "800 252px Arial, sans-serif";
  context.fillText(number, 512, 255);
  context.font = "700 27px Arial, sans-serif";
  context.letterSpacing = "8px";
  context.fillText("POTON COFFEE", 512, 435);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function OrderBlock({ order, index, active, isNew, onLand }: OrderBlockProps) {
  const body = useRef<RapierRigidBody>(null);
  const landed = useRef(!isNew);
  const spawnedAt = useRef(performance.now());
  const texture = useMemo(() => numberTexture(order.number, active), [order.number, active]);
  const position: [number, number, number] = isNew
    ? [(Math.random() - 0.5) * 1.2, 8.2, (Math.random() - 0.5) * 0.18]
    : [((index % 2) - 0.5) * 0.18, 0.62 + index * 1.14, 0];
  const rotation: [number, number, number] = isNew
    ? [(Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.12]
    : [0, 0, (index % 2 ? 1 : -1) * 0.018];

  const finishLanding = () => {
    if (!isNew || landed.current) return;
    landed.current = true;
    playCeramicImpact(0.8);
    window.setTimeout(() => onLand(order.id), 160);
  };

  useFrame(() => {
    if (!isNew || landed.current || !body.current) return;
    const expectedContactHeight = 0.62 + index * 1.14;
    const hasReachedStack = body.current.translation().y <= expectedContactHeight + 0.28;
    const safetyTimeoutReached = performance.now() - spawnedAt.current > 4_000;
    if (hasReachedStack || safetyTimeoutReached) finishLanding();
  });

  return (
    <RigidBody
      ref={body}
      position={position}
      rotation={rotation}
      mass={2.5}
      restitution={0.12}
      friction={0.85}
      linearDamping={0.15}
      angularDamping={0.4}
      colliders={false}
      ccd
      canSleep
      onCollisionEnter={() => {
        if (!landed.current) finishLanding();
        else if (isNew) playCeramicImpact(0.2);
      }}
    >
      <CuboidCollider args={[2.25, 0.54, 0.68]} />
      <RoundedBox args={[4.5, 1.08, 1.36]} radius={0.12} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={active ? "#2348E5" : "#FDFEFF"}
          roughness={0.3}
          metalness={0}
          clearcoat={0.16}
          clearcoatRoughness={0.72}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0.686]}>
        <planeGeometry args={[3.65, 0.92]} />
        <meshBasicMaterial map={texture} transparent />
      </mesh>
    </RigidBody>
  );
}
