export function drumPose(delta, reducedMotion = false) {
  if (reducedMotion) return { x: 0, y: -delta * 3.8, z: 0, rotateX: 0, rotateY: 0 };
  const angle = delta * 0.58;
  return {
    x: (1 - Math.cos(angle)) * 1.6 + delta * 0.2,
    y: -Math.sin(angle) * 7.6,
    z: (Math.cos(angle) - 1) * 7.6,
    rotateX: angle,
    rotateY: -0.16 + Math.sin(angle) * 0.2,
  };
}

export function drumDelta(index, phase, count) {
  return ((index - phase + count / 2) % count + count) % count - count / 2;
}

// Finish fading out before the adjacent description starts fading in.
export function descriptionOpacity(phase) {
  return Math.min(1, Math.max(0, (0.5 - Math.abs(phase)) / 0.2));
}

export function aboutScrollState(offset, step, count, showFooter) {
  if (showFooter) return { phase: Math.max(0, Math.min(count - 1, offset / step)), shift: 0 };
  const cycle = count * step;
  const shift = offset < cycle * 0.5 ? cycle : offset > cycle * 2.5 ? -cycle : 0;
  return { phase: (offset + shift) / step - count, shift };
}

export function cardPointerTilt(x, y) {
  return {
    x: Math.max(-0.05, Math.min(0.05, (y - 0.5) * 0.1)),
    y: Math.max(-0.07, Math.min(0.07, -(x - 0.5) * 0.14)),
  };
}
