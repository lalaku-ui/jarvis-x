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
  const pointer = useRef({ x: 0, y: 0 });
  const gesture = useRef({ grabbed: false, x: 0, y: 0 });
  const invalidate = useRef<() => void>(() => {});
  const inViewport = useRef(false);
  const container = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState(true);
  const [draggingNow, setDraggingNow] = useState(false);
  const pieces = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

  useFrame((state, delta) => {
    invalidate.current = state.invalidate;
    if (!inViewport.current || !group.current || !layers.current) return;
    if (!draggingNow) target.current.x += delta * 0.18;
    group.current.rotation.y += (target.current.x - group.current.rotation.y) * 0.075;
    group.current.rotation.x += (target.current.y - group.current.rotation.x) * 0.075;
    group.current.rotation.z += (Math.sin(state.clock.elapsedTime * 0.23) * 0.025 - group.current.rotation.z) * 0.035;
    layers.current.children.forEach((layer, i) => {
      const factor = exploded ? 1 : 0;
      const angle = i * 2.399963;
      const distance = (0.1 + Math.floor(i / 3) * 0.17) * factor;
      const targetX = Math.cos(angle) * distance;
      const targetY = Math.sin(angle) * distance;
      const targetZ = (i % 2 ? 1 : -1) * distance * 0.82;
      layer.position.x += (targetX - layer.position.x) * 0.055;
      layer.position.y += (targetY - layer.position.y) * 0.055;
      layer.position.z += (targetZ - layer.position.z) * 0.055;
      layer.scale.setScalar(1 + factor * 0.012);
    });
    state.invalidate();
  });

  const setRotation = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingNow) return;
    const deltaX = event.clientX - pointer.current.x;
    const deltaY = event.clientY - pointer.current.y;
    pointer.current = { x: event.clientX, y: event.clientY };
    target.current.x += deltaX * 0.009;
    target.current.y += deltaY * 0.008;
  };

  useEffect(() => {
    if (!container.current || !('IntersectionObserver' in window)) {
      inViewport.current = true;
      invalidate.current();
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      inViewport.current = entry.isIntersecting;
      if (entry.isIntersecting) invalidate.current();
    }, { rootMargin: '100px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const trackGesture = (event: Event) => {
      const { x, y, pinching } = (event as CustomEvent<{ x: number; y: number; pinching: boolean }>).detail;
      const bounds = container.current?.getBoundingClientRect();
      if (!pinching) {
        gesture.current.grabbed = false;
        return;
      }
      if (!bounds) return;
      const inside = x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
      if (!gesture.current.grabbed && inside) {
        gesture.current.grabbed = true;
        gesture.current.x = x;
        gesture.current.y = y;
      }
      if (!gesture.current.grabbed) return;
      target.current.x += (x - gesture.current.x) * 0.009;
      target.current.y += (y - gesture.current.y) * 0.008;
      gesture.current.x = x;
      gesture.current.y = y;
    };
    window.addEventListener('jarvis-gesture', trackGesture);
    return () => window.removeEventListener('jarvis-gesture', trackGesture);
  }, []);

  return (
    <div
      ref={container}
      className={`reactor-wrap ${dragging || draggingNow ? 'is-dragging' : ''}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { x: event.clientX, y: event.clientY };
        setDraggingNow(true);
        onPointerDown(event);
      }}
      onPointerMove={(event) => setRotation(event)}
      onPointerUp={() => { setDraggingNow(false); onPointerUp(); }}
      onPointerCancel={() => { setDraggingNow(false); onPointerUp(); }}
      role="img"
      aria-label="Interactive three-dimensional arc reactor. Drag to rotate."
    >
      {webgl ? (
        <Canvas
          frameloop="demand"
          dpr={window.devicePixelRatio > 1.75 ? 1 : [1, 1.4]}
          camera={{ position: [0, 0, 6.2], fov: 38 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          fallback={<div className="webgl-fallback" role="status">WebGL 2 is unavailable. Enable hardware acceleration or use pointer and touch controls.</div>}
          onError={(event) => {
            console.error('Three.js canvas initialization failed.', event);
            setWebgl(false);
          }}
          onCreated={({ gl }) => {
            gl.setClearColor('#000000', 0);
            console.info('Three.js WebGL renderer initialized.', {
              webgl2: gl.capabilities.isWebGL2,
              canvas: [gl.domElement.width, gl.domElement.height],
            });
            gl.domElement.addEventListener('webglcontextlost', (event) => {
              event.preventDefault();
              console.error('Three.js WebGL context was lost.');
              setWebgl(false);
            }, { once: true });
          }}
        >
          <ambientLight intensity={0.75} />
          <pointLight position={[0, 1, 4]} color="#86e6ff" intensity={28} />
          <pointLight position={[-3, -2, 1]} color="#157dff" intensity={14} />
          <pointLight position={[2, 2, -3]} color="#179fff" intensity={22} />
          <pointLight position={[0, -3, 4]} color="#d9f8ff" intensity={8} />
          <group ref={group}>
            <group ref={layers}>
              <group>
                <mesh><torusGeometry args={[1.23, 0.085, 24, 160]} /><meshStandardMaterial color="#9bb5c9" metalness={0.72} roughness={0.3} emissive="#0d1b27" emissiveIntensity={0.35} /></mesh>
                <mesh><torusGeometry args={[1.15, 0.024, 12, 128]} /><meshStandardMaterial color="#d8e8ee" metalness={0.86} roughness={0.24} /></mesh>
                <mesh><torusGeometry args={[1.3, 0.024, 12, 128]} /><meshStandardMaterial color="#314f64" metalness={0.96} roughness={0.2} /></mesh>
                {pieces.map((piece) => (
                  <group key={`outer-bolt-${piece}`} rotation={[0, 0, (piece / 12) * Math.PI * 2]}>
                    <mesh position={[0, 1.23, 0]}><cylinderGeometry args={[0.033, 0.033, 0.025, 8]} /><meshStandardMaterial color="#d6e4e9" metalness={0.9} roughness={0.25} /></mesh>
                  </group>
                ))}
              </group>
              <group>
                <mesh rotation={[0, 0, Math.PI / 12]}><torusGeometry args={[0.98, 0.035, 16, 128]} /><meshStandardMaterial color="#50d9ff" metalness={0.8} emissive="#078eff" emissiveIntensity={2.5} /></mesh>
                <mesh rotation={[0, 0, -Math.PI / 12]}><torusGeometry args={[0.91, 0.018, 10, 96]} /><meshStandardMaterial color="#adf1ff" metalness={0.7} emissive="#36bfff" emissiveIntensity={1.4} /></mesh>
              </group>
              <group>
                <mesh><torusGeometry args={[0.74, 0.105, 24, 128]} /><meshStandardMaterial color="#64889f" metalness={0.68} roughness={0.32} emissive="#091b2c" emissiveIntensity={0.4} /></mesh>
                <mesh><torusGeometry args={[0.61, 0.025, 12, 96]} /><meshStandardMaterial color="#bdcbd1" metalness={0.9} roughness={0.23} /></mesh>
                {pieces.map((piece) => (
                  <group key={`coil-${piece}`} rotation={[0, 0, (piece / 12) * Math.PI * 2]}>
                    <mesh position={[0, 0.71, 0.05]}><boxGeometry args={[0.12, 0.3, 0.13]} /><meshStandardMaterial color="#627c8c" metalness={0.88} roughness={0.28} /></mesh>
                  </group>
                ))}
              </group>
              <group>
                <mesh><torusGeometry args={[0.49, 0.035, 16, 100]} /><meshStandardMaterial color="#a7edff" metalness={0.7} emissive="#36bfff" emissiveIntensity={4} /></mesh>
                {pieces.map((piece) => (
                  <group key={`circuit-${piece}`} rotation={[0, 0, (piece / 12) * Math.PI * 2]}>
                    <mesh position={[0, 0.47, 0.1]}><boxGeometry args={[0.045, 0.24, 0.025]} /><meshBasicMaterial color="#74dcff" /></mesh>
                  </group>
                ))}
              </group>
              <group>
                <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.33, 0.37, 0.2, 64]} /><meshStandardMaterial color="#163b57" metalness={0.8} emissive="#05aaff" emissiveIntensity={2.6} transparent opacity={0.88} /></mesh>
                <mesh><torusGeometry args={[0.32, 0.022, 12, 80]} /><meshStandardMaterial color="#b5edfc" metalness={0.85} emissive="#1596d6" emissiveIntensity={1.6} /></mesh>
              </group>
              {pieces.map((piece) => {
                const angle = (piece / 12) * Math.PI * 2;
                return (
                  <group key={`support-${piece}`} rotation={[0, 0, angle]}>
                    <mesh position={[0, 0.57, 0]} rotation={[0, 0, -Math.PI / 2]}><cylinderGeometry args={[0.022, 0.035, 0.25, 12]} /><meshStandardMaterial color="#98b2c2" metalness={0.94} roughness={0.2} /></mesh>
                    <mesh position={[0, 0.4, 0.14]}><sphereGeometry args={[0.032, 16, 12]} /><meshBasicMaterial color="#8deaff" /></mesh>
                  </group>
                );
              })}
              <group>
                <mesh><torusGeometry args={[0.25, 0.025, 16, 96]} /><meshBasicMaterial color="#cbf7ff" /></mesh>
                <mesh position={[0, 0, 0.015]}><circleGeometry args={[0.19, 64]} /><meshBasicMaterial color="#46cfff" transparent opacity={0.66} /></mesh>
                <pointLight position={[0, 0, 0.35]} color="#38caff" intensity={2} distance={1.6} />
              </group>
            </group>
          </group>
        </Canvas>
      ) : <div className="webgl-fallback" role="alert">Three.js could not initialize WebGL. Enable hardware acceleration or use pointer and touch controls.</div>}
      <div className="reactor-halo" />
      <span className="reactor-axis">DRAG TO ROTATE · {exploded ? 'EXPLODED VIEW' : '360° INSPECTION'}</span>
    </div>
  );
}
