import { HOOP, clamp } from '../core/math.ts';
import type { Tuning } from '../config/data.ts';
export type BallState = 'Held' | 'Dribbling' | 'Passing' | 'Shooting' | 'Dunking' | 'Deflected' | 'Rebounding' | 'LooseBall' | 'Scored';
export interface Ball {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    spin: number;
    state: BallState;
    scored: boolean;
    team: number;
    points: number;
    rimHits: number;
    age: number;
    lob: boolean;
}
export const freshBall = (): Ball => ({ x: 0, y: 9, z: 1, vx: 0, vy: 0, vz: 0, spin: 0, state: 'Held', scored: false, team: 0, points: 2, rimHits: 0, age: 0, lob: false });
export function launch(b: Ball, target: {
    x: number;
    y: number;
    z: number;
}, seconds: number, gravity: number) { b.vx = (target.x - b.x) / seconds; b.vy = (target.y - b.y) / seconds; b.vz = (target.z - b.z + .5 * gravity * seconds * seconds) / seconds; b.scored = false; b.age = 0; }
export type PhysicsEvent = 'floor' | 'rim' | 'board' | 'score' | 'out';
// Substeps keep travel below a ball radius, including fast deflections.
export function stepBall(b: Ball, dt: number, t: Tuning): PhysicsEvent[] {
    const events: PhysicsEvent[] = [];
    if (b.state === 'Held')
        return events;
    const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy, b.vz) * dt / .065)), h = dt / n;
    for (let i = 0; i < n; i++) {
        const ox = b.x, oy = b.y, oz = b.z;
        b.age += h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h - .5 * t.gravity * h * h;
        b.vz -= t.gravity * h;
        b.spin += h * (b.state === 'Shooting' ? -12 : 9);
        if (b.state !== 'Dribbling') {
            if (oy > 1.18 && b.y <= 1.18 && b.z > 2.7 && b.z < 3.95 && Math.abs(b.x) < .99) {
                b.y = 1.19;
                b.vy = Math.abs(b.vy) * .72;
                events.push('board');
            }
            const rr = Math.hypot(b.x - HOOP.x, b.y - HOOP.y), dz = b.z - HOOP.z;
            const torus = Math.hypot(rr - HOOP.r, dz);
            if (torus < .137 && rr > .11) {
                const nx = rr ? b.x / rr : 1, ny = rr ? (b.y - HOOP.y) / rr : 0;
                const radial = rr - HOOP.r;
                const len = Math.hypot(radial, dz) || .001;
                const ux = nx * radial / len, uy = ny * radial / len, uz = dz / len;
                const dot = b.vx * ux + b.vy * uy + b.vz * uz;
                if (dot < 0) {
                    b.vx -= (1 + t.rimBounce) * dot * ux;
                    b.vy -= (1 + t.rimBounce) * dot * uy;
                    b.vz -= (1 + t.rimBounce) * dot * uz;
                    b.rimHits++;
                    events.push('rim');
                }
                const pen = .138 - torus;
                b.x += ux * pen;
                b.y += uy * pen;
                b.z += uz * pen;
            }
            if (!b.scored && oz > HOOP.z && b.z <= HOOP.z && b.vz < 0) {
                const f = (oz - HOOP.z) / (oz - b.z);
                if (Math.hypot(ox + (b.x - ox) * f, oy + (b.y - oy) * f - HOOP.y) < .126) {
                    b.scored = true;
                    b.state = 'Scored';
                    events.push('score');
                }
            }
        }
        if (b.z < .12) {
            b.z = .12;
            if (b.vz < -.4)
                events.push('floor');
            b.vz = Math.abs(b.vz) * t.bounce;
            b.vx *= .87;
            b.vy *= .87;
            if (b.vz < .4)
                b.vz = 0;
            if (b.state === 'Shooting' || b.state === 'Deflected')
                b.state = 'Rebounding';
        }
        if (Math.abs(b.x) > 7.8 || b.y < -.1 || b.y > 14.3) {
            b.x = clamp(b.x, -7.7, 7.7);
            b.y = clamp(b.y, 0, 14.2);
            events.push('out');
            break;
        }
    }
    return [...new Set(events)];
}
