import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshTransmissionMaterial } from '@react-three/drei';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import * as THREE from 'three';
import { PILLARS, HERO_TIMING, clamp, ease, getHeroFrame } from './heroTimeline';
import { sampleGlyphFace, sculptureScale } from './heroGeometry';

function extrude(points, depth) {
  const shape = new THREE.Shape();
  points.forEach(([x,y],i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled:true, bevelSegments:3, steps:1, bevelSize:.035, bevelThickness:.035, curveSegments:10 });
  geometry.center();
  return geometry;
}
function makeParts() {
  return [
    new THREE.BoxGeometry(.12,1.85,1.95),
    extrude([[-.8,.6],[.8,.6],[.8,.19],[.24,.19],[.24,-.65],[-.24,-.65],[-.24,.19],[-.8,.19]], .72),
    new THREE.BoxGeometry(2.05,.12,1.95),
    extrude([[-.85,.65],[-.43,.65],[-.43,-.3],[.85,-.3],[.85,-.7],[-.85,-.7]], .85),
    extrude([[-.65,.75],[-.24,.75],[-.24,-.22],[.68,-.22],[.68,-.65],[-.65,-.65]], .55),
    new THREE.BoxGeometry(.12,1.85,1.95),
  ];
}
const EXPLODED = [[-1.55,.1,.3],[.22,.65,.1],[0,1.6,0],[-.45,-1.4,.25],[.85,-1.3,-.75],[1.6,.05,-.05]];

function Assembly({ timeline, isDark, active, held, onSelect, onHover, onReady }) {
  const { size, camera, gl } = useThree();
  const font = useLoader(FontLoader, '/fonts/cormorant-hero.json');
  const root = useRef(), shell = useRef(), shellMaterial = useRef(), inner = useRef();
  const parts = useRef([]), letters = useRef([]), tiles = useRef(), motes = useRef();
  const anchors = useRef([]), labels = useRef([]), targets = useRef([]), section = useRef();
  const pixelScale = useRef(1);
  const palette = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return Object.fromEntries(['glass','edge','amber','crystal','ink','smoke','channel'].map(key =>
      [key,css.getPropertyValue(`--identity-${isDark?'dark':'light'}-${key}`).trim()]));
  },[isDark]);
  const geometry = useMemo(() => makeParts(),[]);
  const outlines = useMemo(() => geometry.map(g => new THREE.EdgesGeometry(g,30)),[geometry]);
  const shellEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(2.2,2.2,2.2)),[]);
  const glyphs = useMemo(() => [...'Rajasekhar'].map(c => new TextGeometry(c,{font,size:1,depth:.07,curveSegments:10,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:3})),[font]);
  const samples = useMemo(() => glyphs.flatMap((g,letter) => sampleGlyphFace(g,size.width<768?28:56,letter+11).map((point,n) => ({ point,letter,source:(letter+n)%6,seed:(n*17+letter*13)%97/97 }))),[glyphs,size.width]);
  const channels = useMemo(() => Array.from({length:9},(_,i) => {
    const r = .48+(i%3)*.19, z = -.46+Math.floor(i/3)*.46;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-r,-r,z),new THREE.Vector3(r,-r,z),new THREE.Vector3(r,r,z),new THREE.Vector3(-r,r,z),
    ],true,'catmullrom',.08),64,.009,4,true);
  }),[]);
  const dummy = useMemo(() => new THREE.Object3D(),[]);
  const scratch = useMemo(() => ({ a:new THREE.Vector3(), b:new THREE.Vector3(), c:new THREE.Vector3(), end:new THREE.Vector3(), color:new THREE.Color() }),[]);
  const [fontReady,setFontReady] = useState(false);
  useEffect(() => {
    let cancelled=false;
    document.fonts.load('600 100px "Cormorant Garamond"').then(() => {if(!cancelled)setFontReady(true);});
    return () => {cancelled=true;};
  },[]);
  useLayoutEffect(() => {
    if(!fontReady)return;
    // R3F cameras are mutable scene objects, not React state.
    // eslint-disable-next-line react-hooks/immutability
    camera.zoom=size.height/7;
    camera.updateProjectionMatrix();
    const host=gl.domElement.closest('.identity-hero');
    if(!host)return;
    section.current=host;
    const rect=gl.domElement.getBoundingClientRect();
    const baseline=host.querySelector('.identity-baseline').getBoundingClientRect().top;
    pixelScale.current=parseFloat(getComputedStyle(host.querySelector('.identity-name')).fontSize)*.72*7/size.height;
    targets.current=[...host.querySelectorAll('.identity-letter')].map(el => {
      const box=el.getBoundingClientRect();
      return new THREE.Vector3((box.left-rect.left-size.width/2)*7/size.height,(size.height/2-baseline+rect.top)*7/size.height,0);
    });
    anchors.current=[...host.querySelectorAll('.identity-leaders g')];
    labels.current=[...host.querySelectorAll('.identity-pillar')];
  },[fontReady,size,camera,gl]);
  useEffect(() => {
    if(!fontReady)return;
    const id=requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(id);
  },[fontReady,onReady]);
  useEffect(() => () => [...geometry,...outlines,...glyphs,...channels,shellEdges].forEach(g=>g.dispose()),[geometry,outlines,glyphs,channels,shellEdges]);

  useFrame(({clock},delta) => {
    if(!section.current?.isConnected || !root.current)return;
    const t=timeline.current.time, f=getHeroFrame(t), reduced=timeline.current.reduced;
    const mobile=size.width<768, scale=sculptureScale(size.width,size.height);
    const quiet=reduced || active===5;
    const float=quiet?0:Math.sin(clock.elapsedTime*.85)*.045;
    const shrink=1-ease((t-HERO_TIMING.converge)/.6);
    const damp=1-Math.exp(-delta*9);
    const aim=scratch.a.set(7*(1-f.cast),5.2*(1-f.cast),10+4*f.cast);
    camera.position.lerp(aim,reduced?1:damp); camera.lookAt(0,0,0); camera.updateMatrixWorld();
    root.current.rotation.set(quiet?0:timeline.current.pointer[1]*.035,quiet?0:timeline.current.pointer[0]*.055,0);
    root.current.position.y=float;
    root.current.scale.setScalar(scale);
    shell.current.visible=t<HERO_TIMING.burst+.22;
    shell.current.scale.setScalar(1-.08*f.expansion);
    shellMaterial.current.opacity=.78*(1-ease((t-HERO_TIMING.burst)/.2));
    shellMaterial.current.emissiveIntensity=.06+(reduced?0:Math.pow(Math.max(0,Math.sin(t*5)),6)*.18);
    inner.current.visible=shrink>.005;
    inner.current.scale.setScalar((.82+.25*f.expansion)*shrink);
    inner.current.children.forEach(child => { if(child.material) child.material.opacity=(child.isLineSegments?.07:.36)*shrink; });
    geometry.forEach((_,i) => {
      const part=parts.current[i]; if(!part)return;
      const p=PILLARS[i];
      const iso=EXPLODED[i];
      const [x,y,z]=iso;
      const launch=f.expansion;
      part.position.set(THREE.MathUtils.lerp(iso[0]*.35,x,launch),THREE.MathUtils.lerp(iso[1]*.35,y,launch),THREE.MathUtils.lerp(iso[2]*.35,z,launch));
      part.position.multiplyScalar(1+.14*launch);
      if(held && active===i)part.position.z+=.18;
      part.scale.setScalar(Math.max(.001,shrink*(.65+.35*launch)));
      part.visible=t>=HERO_TIMING.burst && shrink>.005;
      part.rotation.set(0,i===4?-.5:0,0);
      const material=part.children[0].material;
      material.opacity=(held && active!==null && active!==i?.24:1)*shrink;
      material.emissiveIntensity=.03+(held&&active===i?.12:0);
      if(anchors.current[i]) {
        part.updateWorldMatrix(true,false); part.getWorldPosition(scratch.b); scratch.b.project(camera);
        const px=(scratch.b.x*.5+.5)*1000, py=(-scratch.b.y*.5+.5)*600;
        const g=anchors.current[i];
        const left=p.side==='left';
        const path=mobile
          ? `M ${left?200:800} ${(p.row+1)*150} H ${left?260:740} L ${px} ${py}`
          : `M ${left?245:755} ${py} H ${px}`;
        g.querySelector('path').setAttribute('d',path);
        const circle=g.querySelector('circle');circle.setAttribute('cx',px);circle.setAttribute('cy',py);
        if(!mobile)labels.current[i].style.top=`${py/6}%`;
      }
    });
    root.current.updateMatrixWorld(true);
    tiles.current.visible=t>=HERO_TIMING.converge && t<HERO_TIMING.end;
    samples.forEach((sample,i) => {
      const target=targets.current[sample.letter];if(!target)return;
      const u=ease((t-HERO_TIMING.converge-sample.seed*.22)/1.38);
      const sourceGeometry=geometry[sample.source].attributes.position;
      const v=Math.floor(sample.seed*(sourceGeometry.count-1));
      scratch.a.fromBufferAttribute(sourceGeometry,v);
      scratch.b.set(...EXPLODED[sample.source]).multiplyScalar(1.14);
      scratch.a.add(scratch.b);root.current.localToWorld(scratch.a);
      scratch.end.copy(sample.point).multiplyScalar(pixelScale.current).add(target);
      scratch.b.copy(scratch.a).multiplyScalar(.45); scratch.b.y+=Math.sin(sample.seed*Math.PI*2)*1.2;
      scratch.c.copy(scratch.end);scratch.c.y+=(sample.seed-.5)*.8;scratch.c.z+=.8;
      const v1=1-u;
      dummy.position.copy(scratch.a).multiplyScalar(v1*v1*v1).addScaledVector(scratch.b,3*v1*v1*u).addScaledVector(scratch.c,3*v1*u*u).addScaledVector(scratch.end,u*u*u);
      dummy.rotation.set((1-u)*sample.seed*8,(1-u)*sample.seed*12,(1-u)*sample.seed*6);
      const tileSize=(mobile?.027:.037)*(1-.7*clamp((t-5.05)/.45));
      dummy.scale.set(tileSize,tileSize*.7,tileSize*.24);dummy.updateMatrix();tiles.current.setMatrixAt(i,dummy.matrix);
      scratch.color.set(i%3===0?palette.crystal:palette.channel);tiles.current.setColorAt(i,scratch.color);
    });
    tiles.current.instanceMatrix.needsUpdate=true;
    if(tiles.current.instanceColor)tiles.current.instanceColor.needsUpdate=true;
    tiles.current.material.opacity=1-clamp((t-5.35)/.4);
    glyphs.forEach((_,i) => {
      const letter=letters.current[i], target=targets.current[i];if(!letter||!target)return;
      letter.visible=t>4.65 && t<HERO_TIMING.end;
      letter.position.copy(target);letter.scale.setScalar(pixelScale.current);
      letter.material.opacity=ease((t-4.65)/.5)*(1-f.developed);
    });
    motes.current.visible=t>HERO_TIMING.burst && t<HERO_TIMING.converge;
    for(let i=0;i<64;i++) {
      const angle=i*2.39996, r=1.7+(i%7)*.14;
      dummy.position.set(Math.cos(angle)*r,Math.sin(angle)*r+(quiet?0:Math.sin(clock.elapsedTime*.3+i)*.06),Math.sin(i*1.7)*1.5);
      dummy.scale.setScalar(i%5===0?.018:.007);dummy.updateMatrix();motes.current.setMatrixAt(i,dummy.matrix);
    }
    motes.current.instanceMatrix.needsUpdate=true;
  });
  return <>
    <ambientLight intensity={isDark?.55:1.2}/>
    <directionalLight position={[2,5,6]} intensity={3}/>
    <directionalLight position={[-4,1,3]} intensity={2} color={palette.channel}/>
    <pointLight position={[0,.4,1]} intensity={isDark?1.5:.4} distance={5} color={palette.channel}/>
    <Environment resolution={128} frames={1}>
      <Lightformer intensity={4} position={[0,5,-3]} scale={[12,3,1]}/>
      <Lightformer intensity={5} position={[-5,1,2]} rotation={[0,Math.PI/2,0]} scale={[2,7,1]}/>
      <Lightformer intensity={3} position={[4,-2,3]} rotation={[0,-Math.PI/3,0]} scale={[2,5,1]}/>
    </Environment>
    <group ref={root}>
      <group ref={shell}>
        <mesh><boxGeometry args={[2.2,2.2,2.2]}/><meshPhysicalMaterial ref={shellMaterial} color={palette.smoke} emissive={palette.channel} transparent opacity={.78} transmission={.35} roughness={.18} thickness={1} ior={1.48} clearcoat={1}/></mesh>
        <lineSegments geometry={shellEdges}><lineBasicMaterial color={palette.channel} transparent opacity={.45}/></lineSegments>
      </group>
      <group ref={inner}>
        {channels.map((g,i)=><mesh key={i} geometry={g} rotation={i%3===0?[Math.PI/2,0,0]:i%3===1?[0,Math.PI/2,0]:[0,0,0]}>
          <meshBasicMaterial color={palette.channel} transparent opacity={.5}/>
        </mesh>)}
        {[.68,1.02].map(r=><lineSegments key={r} geometry={shellEdges} scale={r/1.1}><lineBasicMaterial color={palette.edge} transparent opacity={.08}/></lineSegments>)}
        {[[-.8,.8,.65],[.75,-.7,.7],[-.8,-.4,-.7],[.7,.8,-.65]].map((p,i)=><mesh key={i} position={p} rotation={[0,i*.4,.12]}><boxGeometry args={[.3,.09,.48]}/><meshPhysicalMaterial color={palette.crystal} transparent opacity={.45} transmission={.8} roughness={.15} thickness={.2}/></mesh>)}
      </group>
      {geometry.map((g,i)=><group key={i} ref={el=>{parts.current[i]=el;}}
        onPointerOver={held?event=>{event.stopPropagation();onHover(i);}:undefined}
        onPointerOut={held?()=>onHover(null):undefined}
        onClick={held?event=>{event.stopPropagation();onSelect(i);}:undefined}>
        <mesh geometry={g}><MeshTransmissionMaterial color={palette.glass} transparent opacity={1} samples={size.width<768?4:6} resolution={size.width<768?256:512} roughness={i===5?.025:.045} transmission={1} thickness={.32} ior={1.45} chromaticAberration={.012} anisotropicBlur={.015} temporalDistortion={0} clearcoat={1} envMapIntensity={1.3} emissive={palette.channel} emissiveIntensity={.015}/></mesh>
        <lineSegments geometry={outlines[i]}><lineBasicMaterial color={palette.edge} transparent opacity={.7}/></lineSegments>
        {i===5 && Array.from({length:10},(_,n)=><mesh key={n} position={[.075,-.7+n*.15,.7]}><boxGeometry args={[.008,.008,n%3===0?.18:.09]}/><meshBasicMaterial color={palette.edge}/></mesh>)}
      </group>)}
      <instancedMesh ref={motes} args={[null,null,64]} frustumCulled={false}><icosahedronGeometry args={[1,0]}/><meshBasicMaterial color={palette.edge} transparent opacity={.35}/></instancedMesh>
    </group>
    <instancedMesh ref={tiles} args={[null,null,samples.length]} frustumCulled={false} visible={false}><boxGeometry args={[1,1,1]}/><meshPhysicalMaterial color={palette.crystal} roughness={.32} metalness={.2} transparent opacity={1}/></instancedMesh>
    {glyphs.map((g,i)=><mesh key={i} ref={el=>{letters.current[i]=el;}} geometry={g} visible={false}><meshPhysicalMaterial color={palette.crystal} transparent roughness={.65} metalness={.1} clearcoat={.6}/></mesh>)}
  </>;
}

export default function IdentityCanvas(props) {
  const cleanup = useRef(() => {});
  const host = useRef();
  const rendering = useVisibility(host);
  useEffect(() => () => cleanup.current(), []);
  return <div ref={host} className="identity-webgl">
    <Canvas orthographic camera={{position: [7,5.2,10], zoom: 80, near: .1, far: 60}}
      dpr={[1, 1.5]} frameloop={!rendering || !props.running ? 'never' : props.timeline.current.reduced ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
      onCreated={({gl}) => {
        gl.setClearColor(0x000000, 0);
        const lost = (event) => { event.preventDefault(); props.onFailure(); };
        gl.domElement.addEventListener('webglcontextlost', lost);
        cleanup.current = () => gl.domElement.removeEventListener('webglcontextlost', lost);
      }}>
      <Suspense fallback={null}><Assembly {...props} /></Suspense>
    </Canvas>
  </div>;
}
function useVisibility(host) {
  const [rendering, setRendering] = useState(true);
  useEffect(() => {
    let intersecting = true;
    const update = () => setRendering(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; update(); });
    if (host.current) observer.observe(host.current);
    document.addEventListener('visibilitychange', update);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, [host]);
  return rendering;
}
