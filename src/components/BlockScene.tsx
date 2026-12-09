import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { CuboidCollider, Physics, RigidBody } from "@react-three/rapier";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { useOrderStore } from "../store";
import type { Order } from "../types";
import { OrderBlock } from "./OrderBlock";
import { PerformanceManager, useRenderProfile } from "./PerformanceManager";

type PhysicsOrder = Order & { isNew?: boolean };

function Sculpture({ lowPower }: { lowPower: boolean }) {
  const history = useOrderStore((state) => state.history);
  const queue = useOrderStore((state) => state.queue);
  const ambient = useOrderStore((state) => state.isAmbient);
  const landOrder = useOrderStore((state) => state.landOrder);
  const [blocks, setBlocks] = useState<PhysicsOrder[]>(() =>
    history.slice(-6).map((order) => ({ ...order, isNew: false })),
  );
  const spawned = useRef<string | null>(null);
  const group = useRef<THREE.Group>(null);

  useEffect(() => {
    const validIds = new Set([...history.map((item) => item.id), ...queue.map((item) => item.id)]);
    setBlocks((current) => current.filter((item) => validIds.has(item.id)).slice(-6));
  }, [history, queue]);

  useEffect(() => {
    const next = queue[0];
    if (!next) return;
    const timer = window.setTimeout(() => {
      spawned.current = next.id;
      setBlocks((current) =>
        current.some((item) => item.id === next.id)
          ? current
          : [...current.slice(-5), { ...next, isNew: true }],
      );
    }, 280);
    return () => window.clearTimeout(timer);
  }, [queue]);

  const onLand = useCallback(
    (id: string) => {
      setBlocks((current) =>
        current.map((item) => (item.id === id ? { ...item, isNew: false } : item)),
      );
      landOrder(id);
      spawned.current = null;
    },
    [landOrder],
  );

  useFrame((state, delta) => {
    if (group.current) {
      const target = ambient ? Math.sin(state.clock.elapsedTime * 0.18) * 0.07 : 0;
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, target, 1.4, delta);
      group.current.position.y = THREE.MathUtils.damp(
        group.current.position.y,
        ambient ? 0.08 : 0,
        1.2,
        delta,
      );
    }
    const targetY = 3.2 + Math.max(0, blocks.length - 4) * 0.34;
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetY, 1.8, delta);
    state.camera.lookAt(0, 3.1, 0);
  });

  return (
    <>
      <color attach="background" args={["#EEF2FB"]} />
      <ambientLight intensity={1.45} />
      <hemisphereLight args={["#FFFFFF", "#C8D7F2", 1.2]} />
      <directionalLight
        position={[-4, 9, 6]}
        intensity={3.2}
        castShadow={!lowPower}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <spotLight position={[6, 8, 4]} angle={0.45} penumbra={0.8} intensity={15} color="#DCE3F1" />

      <group ref={group}>
        {blocks.map((order, index) => (
          <OrderBlock
            key={order.id}
            order={order}
            index={index}
            active={order.id === blocks[blocks.length - 1]?.id}
            isNew={Boolean(order.isNew)}
            onLand={onLand}
          />
        ))}
      </group>

      <RigidBody type="fixed" friction={0.9} restitution={0.05}>
        <CuboidCollider args={[7, 0.18, 3.2]} position={[0, -0.2, 0]} />
        <mesh position={[0, -0.38, 0]} receiveShadow>
          <boxGeometry args={[14, 0.38, 6.4]} />
          <meshStandardMaterial color="#E4EAF6" roughness={0.85} />
        </mesh>
      </RigidBody>
      {!lowPower && (
        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.36}
          scale={12}
          blur={2.8}
          far={8}
          frames={1}
        />
      )}
    </>
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn("POTON 3D scene unavailable", error, info.componentStack);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function FallbackScene() {
  const history = useOrderStore((state) => state.history);
  const orders = history.slice(-6);
  return (
    <div className="fallback-scene">
      {orders.map((order, index) => (
        <div
          className={`fallback-block ${index === orders.length - 1 ? "is-active" : ""}`}
          style={{
            transform: `translateX(${(index % 2 ? 1 : -1) * 5}px) rotate(${index % 2 ? 0.8 : -0.8}deg)`,
          }}
          key={order.id}
        >
          {order.number}
        </div>
      ))}
    </div>
  );
}

export function BlockScene() {
  const profile = useRenderProfile();
  const webglAvailable = useRef(Boolean(document.createElement("canvas").getContext("webgl2")));

  return (
    <section className="scene-shell" aria-label="Physical order stack">
      <div className="scene-index">STACK / 01—06</div>
      <PerformanceManager lowPower={profile.lowPower} />
      <SceneErrorBoundary fallback={<FallbackScene />}>
        {webglAvailable.current ? (
          <Canvas
            dpr={profile.dpr}
            shadows={profile.shadows}
            orthographic
            camera={{ position: [0, 3.3, 11], zoom: 76, near: 0.1, far: 100 }}
            gl={{ antialias: !profile.lowPower, alpha: false, powerPreference: "high-performance" }}
          >
            <Physics gravity={[0, -9.81, 0]} timeStep={1 / 60}>
              <Sculpture lowPower={profile.lowPower} />
            </Physics>
          </Canvas>
        ) : (
          <FallbackScene />
        )}
      </SceneErrorBoundary>
    </section>
  );
}
