import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Line } from "@react-three/drei";
import * as THREE from "three";
import { cardPointerTilt, drumDelta, drumPose } from "./aboutMotion";

class DrumBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function usePoster(section, isDark) {
  const invalidate = useThree(state => state.invalidate);
  const poster = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 600; canvas.height = 760;
    const context = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const paint = image => {
      context.clearRect(0, 0, 600, 760);
      context.fillStyle = isDark ? "rgba(6,14,22,.16)" : "rgba(245,250,255,.16)";
      context.fillRect(0, 0, 600, 760);
      context.fillStyle = isDark ? "rgba(255,255,255,.7)" : "rgba(10,18,18,.7)";
      context.font = "24px Arial, sans-serif";
      if (!/^\d{2}$/.test(section.year)) context.fillText(section.year, 36, 52);
      if (image) {
        const scale = Math.max(528 / image.naturalWidth, 350 / image.naturalHeight);
        context.save(); context.beginPath(); context.rect(36, 90, 528, 350); context.clip();
        context.drawImage(image, 300 - image.naturalWidth * scale / 2, 265 - image.naturalHeight * scale / 2, image.naturalWidth * scale, image.naturalHeight * scale);
        context.restore();
      }
      context.fillStyle = isDark ? "#ffffff" : "#0a1212";
      context.font = "500 48px Arial, sans-serif";
      const lines = []; let line = "";
      for (const word of section.title.split(" ")) {
        if (line && context.measureText(line + " " + word).width > 528) { lines.push(line); line = word; }
        else line += (line ? " " : "") + word;
      }
      lines.push(line);
      lines.forEach((text, index) => context.fillText(text, 36, 540 + index * 56));
      context.fillStyle = isDark ? "rgba(255,255,255,.25)" : "rgba(10,18,18,.25)";
      context.fillRect(36, 670, 528, 1);
      context.font = "18px Arial, sans-serif";
      context.fillText(section.category, 36, 708);
      const sheen = context.createLinearGradient(0, 0, 600, 760);
      sheen.addColorStop(0, "rgba(255,255,255,0)");
      sheen.addColorStop(.26, "rgba(255,255,255,0)");
      sheen.addColorStop(.34, "rgba(255,255,255,.16)");
      sheen.addColorStop(.42, "rgba(255,255,255,0)");
      sheen.addColorStop(.7, "rgba(255,255,255,.06)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = sheen; context.fillRect(0, 0, 600, 760);
      texture.needsUpdate = true;
    };
    paint();
    return { texture, paint };
  }, [section, isDark]);
  useEffect(() => {
    const image = new Image(); image.crossOrigin = "anonymous";
    image.onload = () => { poster.paint(image); invalidate(); }; image.src = section.image;
    return () => { image.onload = null; poster.texture.dispose(); };
  }, [poster, section.image, invalidate]);
  return poster.texture;
}

function GlassCard({ section, index, count, progress, geometry, frame, rim, isDark, reducedMotion, onOpen, boundsRef, loop, hoveredIndex, highlightedIndex, onHover, onAnchor }) {
  const group = useRef(null);
  const hovered = hoveredIndex === index;
  const tiltTarget = useRef({ x: 0, y: 0 });
  const tilt = useRef({ x: 0, y: 0 });
  const texture = usePoster(section, isDark);
  const { camera, gl, invalidate } = useThree();
  useEffect(() => {
    const measure = () => {
      group.current.updateWorldMatrix(true, false);
      const viewport = gl.domElement.getBoundingClientRect();
      const points = [[-1.078, 1.183], [1.078, 1.183], [-1.078, -.245], [1.078, -.245]].map(([x,y]) => {
        const p = new THREE.Vector3(x,y,.16).applyMatrix4(group.current.matrixWorld).project(camera);
        return { x: viewport.left + (p.x + 1) * viewport.width / 2, y: viewport.top + (1 - p.y) * viewport.height / 2 };
      });
      const left = Math.min(...points.map(p => p.x)), top = Math.min(...points.map(p => p.y));
      return { left, top, width: Math.max(...points.map(p => p.x)) - left, height: Math.max(...points.map(p => p.y)) - top };
    };
    const bounds = boundsRef.current;
    bounds.set(section.slug, measure);
    return () => { bounds.delete(section.slug); document.body.style.cursor = ""; };
  }, [boundsRef, section.slug, camera, gl]);
  useFrame((_, dt) => {
    const phase = progress.get() * (count - 1);
    const delta = loop ? drumDelta(index, phase, count) : index - phase;
    const pose = drumPose(delta, reducedMotion);
    group.current.position.set(pose.x, pose.y, pose.z);
    const target = hovered && !reducedMotion ? tiltTarget.current : { x: 0, y: 0 };
    tilt.current.x = THREE.MathUtils.damp(tilt.current.x, target.x, 12, Math.min(dt,.05));
    tilt.current.y = THREE.MathUtils.damp(tilt.current.y, target.y, 12, Math.min(dt,.05));
    group.current.rotation.set(pose.rotateX + tilt.current.x, pose.rotateY + tilt.current.y, 0);
    if (Math.abs(tilt.current.x-target.x)+Math.abs(tilt.current.y-target.y)>.0001) invalidate();
    if (index === highlightedIndex) {
      group.current.updateWorldMatrix(true,false);
      const anchor = new THREE.Vector3(1.25,0,.19).applyMatrix4(group.current.matrixWorld).project(camera);
      const rect = gl.domElement.getBoundingClientRect();
      onAnchor({ x:rect.left+(anchor.x+1)*rect.width/2, y:rect.top+(1-anchor.y)*rect.height/2 });
    }
    group.current.visible = Math.abs(delta) < 2.65;
  });
  return (
    <group ref={group} onClick={event => { event.stopPropagation(); onOpen(section.slug); }}
      onPointerOver={event => { event.stopPropagation(); onHover(index); invalidate(); document.body.style.cursor = "pointer"; }}
      onPointerMove={event => { event.stopPropagation(); if (event.uv) tiltTarget.current = cardPointerTilt(event.uv.x,event.uv.y); onHover(index); invalidate(); }}
      onPointerOut={() => { onHover(null,index); invalidate(); document.body.style.cursor = ""; }}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial color={isDark ? "#617e93" : "#d6e4e9"} transparent opacity={isDark ? .16 : .22}
          transmission={.9} thickness={.18} roughness={.075} ior={1.48} metalness={0}
          clearcoat={1} iridescence={1} envMapIntensity={hovered ? 1.1 : .8} />
      </mesh>
      <mesh geometry={frame}>
        <meshPhysicalMaterial color="#d5ecff" transparent opacity={.5} transmission={.55}
          thickness={.14} roughness={.03} ior={1.5} clearcoat={1} metalness={.05}
          iridescence={1} iridescenceIOR={1.4} iridescenceThicknessRange={[120,700]} envMapIntensity={hovered ? 2.6 : 2} />
      </mesh>
      <mesh position={[0,0,.16]}>
        <planeGeometry args={[2.45,3.1]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <Line points={rim.points} vertexColors={rim.colors} lineWidth={1.4} transparent opacity={1} toneMapped={false} />
    </group>
  );
}

function DrumScene(props) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => props.progress.on("change", () => invalidate()), [props.progress, invalidate]);
  useEffect(() => invalidate(), [invalidate, props.highlightedIndex, props.hoveredIndex, props.reducedMotion]);
  const { geometry, frame, rim } = useMemo(() => {
    const shape = new THREE.Shape();
    const x = -1.225, y = -1.55, w = 2.45, h = 3.1, r = 0.055;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.11, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035,
      bevelSegments: 3, steps: 1, curveSegments: 6,
    });
    const frameShape = shape.clone();
    const hole = new THREE.Path();
    hole.moveTo(x + 0.045, y + 0.045);
    hole.lineTo(x + 0.045, y + h - 0.045);
    hole.lineTo(x + w - 0.045, y + h - 0.045);
    hole.lineTo(x + w - 0.045, y + 0.045);
    hole.closePath();
    frameShape.holes.push(hole);
    const frame = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.025,
      bevelSegments: 3, steps: 1, curveSegments: 6,
    });
    const points = shape.getPoints(48).map(p => [p.x, p.y, 0.19]);
    const colors = points.map((_, i) => new THREE.Color().setHSL(i / points.length, 0.85, 0.65));
    return { geometry, frame, rim: { points, colors } };
  }, []);
  useEffect(() => () => { geometry.dispose(); frame.dispose(); }, [geometry, frame]);
  return (
    <>
      <ambientLight intensity={0.5} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={4} color="white" position={[-3, 1, 5]} scale={[1, 10, 1]} rotation={[0, 0.3, -0.4]} />
        <Lightformer form="rect" intensity={3} color="#d8efff" position={[4, 0, 3]} scale={[1, 9, 1]} rotation={[0, -0.5, 0.3]} />
        <Lightformer form="rect" intensity={2} color="white" position={[0, 5, 3]} scale={[9, 0.6, 1]} />
      </Environment>
      {props.sections.map((section, index) => (
        <GlassCard key={section.slug} {...props} section={section} index={index}
          count={props.sections.length} geometry={geometry} frame={frame} rim={rim} />
      ))}
    </>
  );
}

export default function AboutCardDrum(props) {
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const fallback = <div className="about-drum-fallback">{props.sections.map((section, index) => props.renderCard(section,index,false))}</div>;
  return (
    <DrumBoundary fallback={fallback}>
      <Canvas frameloop="demand" dpr={[1,1.5]} camera={{ position: [0,0,compact ? 17.2 : 15], fov: 38 }} gl={{ alpha: true, antialias: true }}>
        <Suspense fallback={null}><DrumScene {...props} /></Suspense>
      </Canvas>
      <div className="about-drum-accessible">{props.sections.map((section,index) => props.renderCard(section,index,true))}</div>
    </DrumBoundary>
  );
}
