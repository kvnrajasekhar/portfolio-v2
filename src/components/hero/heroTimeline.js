export const PILLARS = [
  { id: '01', label: 'Software Developer', short: 'Dev', side: 'left', row: 1, position: [-1.35, .05, .3], note: 'Turning ideas into software, one thoughtful iteration at a time.' },
  { id: '02', label: 'Backend Systems & APIs', short: 'Systems', side: 'right', row: 0, position: [.25, .65, 0], note: 'The quiet systems that make everything else work.' },
  { id: '03', label: '0-to-1 R&D', short: 'R&D', side: 'left', row: 0, position: [-.4, 1.55, -.1], note: 'Following curiosity from an open question to a working first version.' },
  { id: '04', label: 'Architecting Practical Tech', short: 'Architecture', side: 'left', row: 2, position: [-.65, -1.25, .3], note: 'Clear structures. Useful tradeoffs. Technology with a purpose.' },
  { id: '05', label: 'Personal Fitness', short: 'Fitness', side: 'right', row: 2, position: [.45, -.75, .4], note: 'Progress comes from showing up, in training and in building.' },
  { id: '06', label: 'Discipline & Focus', short: 'Focus', side: 'right', row: 1, position: [1.45, .05, -.2], note: 'Less noise. Deliberate attention. Consistent effort.' },
];
export const clamp = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => 1 - Math.pow(1 - clamp(v), 3);
export const HERO_TIMING = { burst: .85, read: 1.9, converge: 3.65, sheen: 5.3, end: 6.0, hold: 2.4 };
export function getHeroFrame(time) {
  const { burst, read, converge, sheen, end } = HERO_TIMING;
  return {
    expansion: ease((time - burst) / (read - burst)),
    labels: ease((time - burst - .12) / .65) * (1 - clamp((time - converge) / .18)),
    cast: ease((time - converge) / (sheen - converge)),
    developed: clamp((time - sheen) / (end - sheen)),
    phase: time < burst ? 'monolith' : time < read ? 'burst' : time < converge ? 'breath' : 'convergence',
  };
}

