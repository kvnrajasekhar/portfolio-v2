import { Component, Suspense, useEffect, useCallback, useId, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function checkWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * Custom calligraphic / kinetic stylized "R" sculpture (slanted forward sweep,
 * fluid teardrop bowl, and curved tapered leg—no boxy rectangular serifs).
 */
function createStylizedRGeometry() {
  const shape = new THREE.Shape();

  // Flowing swept stem & sculpted upper arch with clean bevel waist
  shape.moveTo(-0.72, -1.12);
  shape.bezierCurveTo(-0.6, -0.54, -0.45, 0.16, -0.34, 0.72);
  shape.bezierCurveTo(-0.28, 0.98, -0.36, 1.08, -0.52, 1.14);
  shape.bezierCurveTo(-0.2, 1.18, 0.12, 1.17, 0.36, 1.12);
  shape.bezierCurveTo(0.84, 1.02, 0.98, 0.62, 0.88, 0.26);
  shape.bezierCurveTo(0.79, -0.04, 0.5, -0.16, 0.22, -0.2);
  // Sweeping dynamic S-curved leg
  shape.bezierCurveTo(0.5, -0.48, 0.72, -0.82, 1.04, -1.12);
  shape.bezierCurveTo(0.84, -1.17, 0.64, -1.16, 0.48, -1.1);
  shape.bezierCurveTo(0.24, -0.8, 0.04, -0.46, -0.16, -0.22);
  // Inner stem down to tapered terminal
  shape.bezierCurveTo(-0.24, -0.56, -0.32, -0.86, -0.38, -1.12);
  shape.bezierCurveTo(-0.48, -1.16, -0.6, -1.16, -0.72, -1.12);
  shape.closePath();

  // Swept aerodynamic bowl cutout
  const hole = new THREE.Path();
  hole.moveTo(-0.08, 0.84);
  hole.bezierCurveTo(0.08, 0.85, 0.26, 0.84, 0.38, 0.76);
  hole.bezierCurveTo(0.56, 0.64, 0.56, 0.38, 0.44, 0.22);
  hole.bezierCurveTo(0.32, 0.08, 0.1, 0.08, -0.14, 0.1);
  hole.bezierCurveTo(-0.12, 0.34, -0.1, 0.6, -0.08, 0.84);
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 2,
    bevelSize: 0.075,
    bevelThickness: 0.11,
    curveSegments: 32,
  });

  // A gently sculpted face catches the studio strips instead of reading as a flat silhouette.
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    positions.setZ(i, positions.getZ(i) + Math.sin(x * 2.8 + y * 1.3) * 0.065);
  }
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

function GlassRMesh({ isDark, pointerRef, reducedMotion, scrollProgress, onReady }) {
  const rendered = useRef(false);
  const groupRef = useRef(null);
  const geometry = useMemo(() => createStylizedRGeometry(), []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state) => {
    if (!rendered.current) {
      rendered.current = true;
      onReady();
    }
    const group = groupRef.current;
    if (!group) return;
    if (reducedMotion) {
      group.rotation.set(0.14, -0.36, 0.05);
      return;
    }

    const t = state.clock.getElapsedTime();
    const px = pointerRef?.current?.x ?? 0;
    const py = pointerRef?.current?.y ?? 0;
    const scrollTilt = scrollProgress ? (scrollProgress.get() - 0.5) * 0.45 : 0;

    const targetRotY = -0.32 + Math.sin(t * 0.6) * 0.28 + px * 0.38;
    const targetRotX = 0.16 + Math.cos(t * 0.45) * 0.12 - py * 0.24 + scrollTilt;
    const targetRotZ = Math.sin(t * 0.35) * 0.06;

    group.rotation.x += (targetRotX - group.rotation.x) * 0.06;
    group.rotation.y += (targetRotY - group.rotation.y) * 0.06;
    group.rotation.z += (targetRotZ - group.rotation.z) * 0.06;
    group.position.y = Math.sin(t * 0.9) * 0.07;
  });

  return (
    <group ref={groupRef} scale={1.16}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial
          color={isDark ? "#f0f5f7" : "#50555e"}
          transmission={isDark ? 1 : 0.9}
          thickness={isDark ? 0.48 : 0.6}
          roughness={0.035}
          metalness={0}
          iridescence={0.3}
          specularIntensity={1}
          ior={1.52}
          clearcoat={1}
          clearcoatRoughness={0.025}
          attenuationColor={isDark ? "#edf5ff" : "#343940"}
          attenuationDistance={isDark ? 2.5 : 1.2}
          envMapIntensity={isDark ? 2.2 : 3}
        />
      </mesh>
    </group>
  );
}

function GlassRFallback({ isDark }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 180 220"
      className="h-full w-full drop-shadow-2xl"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-edge`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#5cbdb9" stopOpacity="0.9" />
          <stop offset="65%" stopColor="#fbe3e8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#f7c4a0" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`${id}-fill`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop
            offset="0%"
            stopColor={isDark ? "#ffffff" : "#1d222b"}
            stopOpacity={isDark ? "0.65" : "0.92"}
          />
          <stop
            offset="100%"
            stopColor={isDark ? "#a5e8ff" : "#07080b"}
            stopOpacity={isDark ? "0.16" : "0.96"}
          />
        </linearGradient>
      </defs>
      <path
        d="M36 196 C46 144 58 84 68 38 C72 22 62 18 48 14 C74 12 104 14 124 20 C160 30 166 64 156 94 C147 118 122 126 98 128 C122 150 140 174 166 196 L124 196 C104 170 88 142 74 126 L60 196 Z M84 42 L76 104 C98 104 120 100 124 78 C128 56 116 44 84 42 Z"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-edge)`}
        strokeWidth="3"
        fillRule="evenodd"
      />
    </svg>
  );
}

export default function StylizedR3D({
  isDark = true,
  reducedMotion = false,
  className = "",
  scrollProgress = null,
}) {
  const [webglReady] = useState(() =>
    typeof window !== "undefined" ? checkWebGLAvailable() : false
  );
  const pointerRef = useRef({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
  };

  if (!webglReady) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <GlassRFallback isDark={isDark} />
      </div>
    );
  }

  return (
    <div
      className={`relative select-none ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Stylized 3D glass R monogram"
    >
      {!ready && <div className="absolute inset-0"><GlassRFallback isDark={isDark} /></div>}
      <CanvasErrorBoundary fallback={<GlassRFallback isDark={isDark} />}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4.2], fov: 38 }}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          style={{ background: "transparent" }}
        >
          <ambientLight intensity={isDark ? 0.24 : 0.9} />
          <directionalLight position={[4, 5, 5]} intensity={3.2} color="#ffffff" />
          <directionalLight position={[-4, -2, 4]} intensity={2.2} color="#dce9f4" />
          <directionalLight position={[3, -4, 2]} intensity={1.9} color="#ffffff" />

          <Suspense fallback={null}>
            <Environment key={isDark ? "env-dark" : "env-light"} resolution={256} frames={1}>
              <Lightformer
                form="rect"
                intensity={isDark ? 4 : 3}
                color="#ffffff"
                scale={[7.5, 1.3, 1]}
                position={[0, 2.8, 2.5]}
                rotation={[0.45, 0, -0.45]}
              />
              <Lightformer
                form="rect"
                intensity={isDark ? 3 : 2}
                color="#dce9f4"
                scale={[1.2, 7, 1]}
                position={[-3.4, 0, 1.5]}
                rotation={[0, 0.9, 0]}
              />
              <Lightformer
                form="rect"
                intensity={isDark ? 3 : 2}
                color="#ffffff"
                scale={[1.2, 7, 1]}
                position={[3.4, 0.4, 1.5]}
                rotation={[0, -0.9, 0]}
              />
              <Lightformer
                form="rect"
                intensity={isDark ? 4.2 : 2.8}
                color="#e8edf2"
                scale={[6, 1.0, 1]}
                position={[0, -3.0, 2.2]}
                rotation={[-0.6, 0, 0.25]}
              />
              <Lightformer
                form="ring"
                intensity={isDark ? 3.2 : 2.0}
                color="#ffffff"
                scale={[5.5, 5.5, 1]}
                position={[0, 0, -3.5]}
              />
              <Lightformer form="rect" intensity={6} color="#ffffff"
                scale={[0.8, 6, 1]} position={[-2, -0.8, 4]} rotation={[0, 0, -0.45]} />
            </Environment>
            <GlassRMesh
              isDark={isDark}
              onReady={handleReady}
              pointerRef={pointerRef}
              reducedMotion={reducedMotion}
              scrollProgress={scrollProgress}
            />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
