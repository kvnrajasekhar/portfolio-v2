import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { PILLARS, HERO_TIMING, getHeroFrame } from './heroTimeline';
import './identity.css';
import HeroLoader from './HeroLoader';

const IdentityCanvas = lazy(() => import('./IdentityCanvas'));
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}
function introSeen() {
  try { return sessionStorage.getItem('heroIntroPlayed') === 'true'; }
  catch { return false; }
}
export default function HeroSection() {
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(() => introSeen() || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'settled' : 'intro');
  const [loading, setLoading] = useState(() => !introSeen() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finishLoading = useCallback(() => setLoading(false), []);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(null);
  const [active, setActive] = useState(null);
  const root = useRef(null);
  const timeline = useRef({ time: 0, reduced: false, pointer: [0, 0] });
  const modeRef = useRef(mode);
  const settle = useCallback(() => {
    modeRef.current = 'settled';
    timeline.current.time = HERO_TIMING.end;
    setMode('settled'); setSelected(null); setActive(null);
    try { sessionStorage.setItem('heroIntroPlayed', 'true'); } catch { /* Storage can be disabled. */ }
  }, []);
  const fail = useCallback(() => { setFailed(true); settle(); }, [settle]);
  useEffect(() => {
    timeline.current.reduced = reduced;
    if (reduced) {
      const id = requestAnimationFrame(settle);
      return () => cancelAnimationFrame(id);
    }
  }, [reduced, settle]);
  useEffect(() => {
    if (!loading || ready || failed) return;
    let timer;
    const watch = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(fail, 8000);
    };
    watch();
    document.addEventListener('visibilitychange', watch);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', watch); };
  }, [ready, loading, failed, fail]);
  useEffect(() => {
    if (loading || !ready || mode === 'settled') return;
    let frame; let previous;
    const tick = (now) => {
      const delta = previous === undefined ? 0 : (now - previous) / 1000;
      previous = now;
      if (!document.hidden) {
        if (modeRef.current === 'intro' || modeRef.current === 'assembling') timeline.current.time += delta;
        if (modeRef.current === 'exploding') {
          timeline.current.time = Math.max(HERO_TIMING.hold, timeline.current.time - delta * 3.2);
          if (timeline.current.time <= HERO_TIMING.hold) { modeRef.current = 'exploded'; setMode('exploded'); }
        }
      }
      const t = timeline.current.time; const f = getHeroFrame(t);
      if (root.current) {
        root.current.style.setProperty('--developed', `${f.developed * 100}%`);
        root.current.style.setProperty('--name-opacity', f.developed);
        root.current.style.setProperty('--label-opacity', f.labels);
        root.current.style.setProperty('--cast-opacity', f.cast);
        root.current.dataset.phase = f.phase;
      }
      if (t >= HERO_TIMING.end) { settle(); return; }
      if (timeline.current.reduced && modeRef.current === 'exploded') return;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const visibility = () => { previous = undefined; };
    document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility); };
  }, [mode, ready, loading, settle]);
  useEffect(() => {
    const scroll = () => { if (window.scrollY > 80 && modeRef.current !== 'settled') settle(); };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, [settle]);
  const explode = () => {
    if (failed) return;
    setSelected(null);
    timeline.current.time = reduced ? HERO_TIMING.hold : HERO_TIMING.sheen;
    modeRef.current = reduced ? 'exploded' : 'exploding'; setMode(modeRef.current);
  };
  const assemble = () => {
    if (reduced) { settle(); return; }
    setSelected(null); timeline.current.time = HERO_TIMING.converge;
    modeRef.current = 'assembling'; setMode('assembling');
  };
  const held = ['exploded', 'exploding'].includes(mode);
  const select = (index) => { setSelected(index); setActive(index); };
  return (
    <section ref={root} className="identity-hero" data-theme={theme} data-mode={mode}
      data-focus={active === 5} data-ready={ready} aria-labelledby="hero-name"
      onKeyDown={(event) => { if (event.key === 'Escape' && held) assemble(); }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch' || reduced) return;
        const box = root.current.getBoundingClientRect(); const x = (event.clientX - box.left) / box.width;
        timeline.current.pointer = [(x - .5) * 2, ((event.clientY - box.top) / box.height - .5) * 2];
        root.current.style.setProperty('--polish-x', `${x * 100}%`);
      }} onPointerLeave={() => { timeline.current.pointer = [0, 0]; }}>
      {loading && <HeroLoader ready={ready || failed} theme={theme} onComplete={finishLoading} />}
      <div className="identity-grain" aria-hidden="true" />
      <div className="identity-stage">
        {(loading || mode !== 'settled' || ready) && !failed && <div className="identity-canvas" aria-hidden="true">
          <SceneBoundary onFailure={fail}><Suspense fallback={null}>
            <IdentityCanvas timeline={timeline} isDark={theme === 'dark'} active={active}
              held={held} running={mode !== 'settled'} onReady={markReady} onFailure={fail} onSelect={select}
              onHover={(index) => setActive(index ?? selected)} />
          </Suspense></SceneBoundary>
        </div>}
        <div className="identity-labels" aria-hidden={!held} inert={!held ? true : undefined}>
          <svg className="identity-leaders" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
            {PILLARS.map((p, i) => <g key={p.id} className={`leader leader-${i}`}>
              <path d={`M ${p.side === 'left' ? 260 : 740},${p.row * 150 + 150} H ${p.side === 'left' ? 420 : 580}`} />
              <circle cx={p.side === 'left' ? 420 : 580} cy={p.row * 150 + 150} r="2" />
            </g>)}
          </svg>
          {PILLARS.map((p, i) => <button key={p.id} type="button" className={`identity-pillar pillar-${i}`}
            style={{ '--row': p.row, '--spot-delay': `${i * .18}s` }} data-side={p.side}
            aria-label={`${p.id} // ${p.label}`} aria-pressed={selected === i} onClick={() => select(i)}
            onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(selected)}
            onFocus={() => setActive(i)} onBlur={() => setActive(selected)}>
            <span className="pillar-number">{p.id} //</span><span className="pillar-full-label">{p.label}</span>
            <span className="pillar-short-label" aria-hidden="true">{p.short}</span>
          </button>)}
        </div>
        <div className="identity-reticle" aria-hidden="true" />
        <div className="identity-lockup">
          <h1 id="hero-name" className="identity-name"><button type="button" onClick={explode}
            disabled={mode !== 'settled' || failed} aria-label="Rajasekhar — explore my six personal pillars" aria-describedby="hero-replay-hint">
            {[...'Rajasekhar'].map((letter, i) => <span className="identity-letter" key={i}>{letter}</span>)}<span className="identity-baseline" aria-hidden="true" />
          </button></h1>
          <div className="identity-specular" aria-hidden="true" />
          <Motion.p className="identity-tagline" initial={false}
            animate={{ opacity: mode === 'settled' ? 1 : 0, y: mode === 'settled' ? 0 : 8 }}
            transition={{ duration: reduced ? .3 : .5 }}>Code, curiosity, and consistency — that’s me.</Motion.p>
          <button id="hero-replay-hint" className="identity-replay-hint" type="button" onClick={explode}
            disabled={mode !== 'settled' || failed} aria-hidden={mode !== 'settled' || failed}>
            <span aria-hidden="true">↻</span>
            <span className="replay-desktop">Click my name to replay the burst</span>
            <span className="replay-mobile">Tap my name to replay the burst</span>
          </button>
        </div>
        {held && active !== null && <div className="identity-note" role="status">
          <span>{PILLARS[active].id} // {PILLARS[active].label}</span><p>{PILLARS[active].note}</p>
        </div>}
      </div>
      <footer className="identity-rail">
        <div className="identity-index" aria-label="Personal pillars">
          {PILLARS.map((p, i) => <button key={p.id} type="button"
            onPointerEnter={() => { setActive(i); root.current.style.setProperty('--echo', i === 4 ? 'var(--identity-amber)' : 'var(--identity-edge)'); }}
            onPointerLeave={() => { setActive(selected); root.current.style.setProperty('--echo', 'transparent'); }}
            onClick={() => { if (mode === 'settled') explode(); select(i); }}>{p.short}</button>)}
        </div>
        <button className="identity-scroll" type="button" aria-label="Scroll to the next section"
          onClick={() => { settle(); window.scrollTo({ top: root.current.offsetTop + root.current.offsetHeight, behavior: reduced ? 'instant' : 'smooth' }); }}>
          <span aria-hidden="true" />SCROLL</button>
        <button className="identity-action" type="button" disabled={failed}
          onClick={mode === 'settled' ? explode : held ? assemble : settle}>
          {mode === 'settled' ? '↻ Explode View' : held ? 'Assemble' : 'Skip →'}</button>
      </footer>
    </section>
  );
}
