import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

export function getGlowTexture(hexColor: string, alpha = 1): THREE.CanvasTexture {
  const key = hexColor + '_' + alpha;
  const cached = cache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const c = new THREE.Color(hexColor);
  const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
  grd.addColorStop(0, `rgba(${rgb},${0.85 * alpha})`);
  grd.addColorStop(0.4, `rgba(${rgb},${0.35 * alpha})`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  cache.set(key, tex);
  return tex;
}
