export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export interface Vec {
    x: number;
    y: number;
}
export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const norm = (x: number, y: number): Vec => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
export function randomSeed(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const HOOP = { x: 0, y: 1.65, z: 3.05, r: .225 };
export function project(x: number, y: number, z = 0) { const s = .74 + y * .022; return { x: 640 + x * 64 * s, y: 275 + y * 28 - z * 64 * s, scale: s }; }
export const threePoint = (x: number, y: number) => Math.hypot(x, y - HOOP.y) > 6.75;
