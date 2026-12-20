import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLoadingProgress } from './loadingProgress';

export default function HeroLoader({ ready, theme, onComplete }) {
  const [progress, setProgress] = useState(0);
  const startedAt = useRef(null);

  useEffect(() => {
    const app = document.getElementById('root');
    const previousInert = app.inert;
    const previousOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    app.inert = true;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      app.inert = previousInert;
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, []);

  useEffect(() => {
    const now = performance.now();
    startedAt.current ??= now;
    const readyAt = ready ? Math.max(800, now - startedAt.current) : null;
    let frame;
    let finishTimer;
    const tick = (time) => {
      const value = getLoadingProgress(time - startedAt.current, readyAt);
      setProgress(value);
      if (value === 100) finishTimer = setTimeout(onComplete, 180);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); clearTimeout(finishTimer); };
  }, [ready, onComplete]);

  return createPortal(
    <div className="hero-loader" data-theme={theme}>
      <div className="hero-loader-content" role="progressbar" aria-label="Preparing portfolio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span className="hero-loader-label">Preparing portfolio</span>
        <span className="hero-loader-count">{progress}<span>%</span></span>
        <div className="hero-loader-track" aria-hidden="true"><span style={{ transform: `scaleX(${progress / 100})` }} /></div>
      </div>
    </div>,
    document.body
  );
}
