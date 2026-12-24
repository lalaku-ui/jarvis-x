import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group } from 'three';

export interface ReactorProps {
  exploded: boolean;
  dragging: boolean;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
}

export default function Reactor3D({ exploded, dragging, onPointerDown, onPointerUp }: ReactorProps) {
  const group = useRef<Group>(null);
  const layers = useRef<Group>(null);
  const target = useRef({ x: 0, y: 0 });
  const container = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState(true);
  const pieces = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

  useFrame(({ clock }) => {
    if (!group.current || !layers.current) return;
    group.current.rotation.y += (target.current.x - group.current.rotation.y) * 0.055;
    group.current.rotation.x += (target.current.y - group.current.rotation.x) * 0.055;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.23) * 0.025;
    layers.current.children.forEach((layer, i) => {
      const factor = exploded ? 1 : 0;
      const distance = Math.sin((i / 8) * Math.PI) * 0.78 * factor;
      layer.position.z += ((i % 2 ? 1 : -1) * distance - layer.position.z) * 0.045;
      layer.scale.setScalar(1 + factor * 0.025);
    });
  });

  const setRotation = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    target.current.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 1.25;
    target.current.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.9;
  };

  useEffect(() => {
    const trackGesture = (event: Event) => {
      const { x, y, pinching } = (event as CustomEvent<{ x: number; y: number; pinching: boolean }>).detail;
      const bounds = container.current?.getBoundingClientRect();
      if (!pinching || !bounds || x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
      target.current.x = ((x - bounds.left) / bounds.width - 0.5) * 1.25;
      target.current.y = ((y - bounds.top) / bounds.height - 0.5) * 0.9;
    };
    window.addEventListener('jarvis-gesture', trackGesture);
    return () => window.removeEventListener('jarvis-gesture', trackGesture);
  }, []);

  return (
    <div
      ref={container}
      className={`reactor-wrap ${dragging ? 'is-dragging' : ''}`}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); onPointerDown(event); setRotation(event); }}
      onPointerMove={(event) => { if (event.buttons || dragging) setRotation(event); }}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="img"
      aria-label="Interactive three-dimensional arc reactor. Drag to rotate."
    >
      {webgl ? (
        <Canvas
          dpr={[1, 1.6]}
          camera={{ position: [0, 0, 6.2], fov: 38 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          fallback={<div className="webgl-fallback">3D rendering is unavailable on this device.</div>}
          onCreated={({ gl }) => {
            gl.setClearColor('#000000', 0);
            gl.domElement.addEventListener('webglcontextlost', (event) => { event.preventDefault(); setWebgl(false); });
          }}
        >
          <ambientLight intensity={0.75} />
          <pointLight position={[0, 1, 4]} color="#86e6ff" intensity={28} />
          <pointLight position={[-3, -2, 1]} color="#157dff" intensity={14} />
          <pointLight position={[2, 2, -3]} color="#179fff" intensity={22} />
          <group ref={group}>
            <group ref={layers}>
              <mesh><torusGeometry args={[1.23, 0.085, 16, 120]} /><meshStandardMaterial color="#9bb5c9" metalness={0.94} roughness={0.2} /></mesh>
              <mesh rotation={[0, 0, Math.PI / 12]}><torusGeometry args={[0.98, 0.035, 12, 96]} /><meshStandardMaterial color="#50d9ff" metalness={0.8} emissive="#078eff" emissiveIntensity={2.5} /></mesh>
              <mesh><torusGeometry args={[0.74, 0.105, 16, 100]} /><meshStandardMaterial color="#64889f" metalness={0.9} roughness={0.25} /></mesh>
              <mesh><torusGeometry args={[0.49, 0.035, 12, 80]} /><meshStandardMaterial color="#a7edff" metalness={0.7} emissive="#36bfff" emissiveIntensity={4} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.17, 48]} /><meshStandardMaterial color="#163b57" metalness={0.8} emissive="#05aaff" emissiveIntensity={2.6} transparent opacity={0.88} /></mesh>
              {pieces.map((piece) => {
                const angle = (piece / 12) * Math.PI * 2;
                return (
                  <group key={piece} rotation={[0, 0, angle]}>
                    <mesh position={[0, 1.06, 0.05]} rotation={[0, 0, -Math.PI / 12]}>
                      <boxGeometry args={[0.21, 0.29, 0.14]} />
                      <meshStandardMaterial color={piece % 2 ? '#738a9b' : '#b9c6cc'} metalness={0.92} roughness={0.23} />
                    </mesh>
                    <mesh position={[0, 0.65, 0.12]}><sphereGeometry args={[0.045, 12, 10]} /><meshBasicMaterial color="#8deaff" /></mesh>
                  </group>
                );
              })}
              <mesh><torusGeometry args={[0.25, 0.025, 10, 64]} /><meshBasicMaterial color="#cbf7ff" /></mesh>
              <mesh position={[0, 0, 0.015]}><circleGeometry args={[0.19, 48]} /><meshBasicMaterial color="#46cfff" transparent opacity={0.66} /></mesh>
            </group>
          </group>
        </Canvas>
      ) : <div className="fallback-reactor" aria-label="Reactor visual fallback"><span /><span /><span /></div>}
      <div className="reactor-halo" />
      <span className="reactor-axis">DRAG TO ROTATE · {exploded ? 'EXPLODED VIEW' : '360° INSPECTION'}</span>
    </div>
  );
}
