import { clamp, lerp, smooth, type Vec } from '../core/math.ts';
import type { Action } from '../config/data.ts';
export const JOINTS = ['Root', 'Pelvis', 'Spine', 'Chest', 'Neck', 'Head', 'LeftShoulder', 'LeftUpperArm', 'LeftForearm', 'LeftHand', 'RightShoulder', 'RightUpperArm', 'RightForearm', 'RightHand', 'LeftHip', 'LeftKnee', 'LeftFoot', 'RightHip', 'RightKnee', 'RightFoot'] as const;
export interface Pose {
    root: Vec;
    pelvis: Vec;
    spine: Vec;
    chest: Vec;
    neck: Vec;
    head: Vec;
    shoulders: Vec[];
    elbows: Vec[];
    hands: Vec[];
    hips: Vec[];
    knees: Vec[];
    feet: Vec[];
    jump: number;
    lean: number;
}
export interface PoseInput {
    action: Action;
    time: number;
    duration: number;
    speed: number;
    gait: number;
    facing: number;
    hand: number;
    charge: number;
    jump: number;
    variant: number;
    ball?: Vec;
}
export function twoBone(root: Vec, end: Vec, a: number, b: number, bend: number): Vec { const dx = end.x - root.x, dy = end.y - root.y; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + .01, a + b - .01); const base = Math.atan2(dy, dx); const offset = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return { x: root.x + Math.cos(base + offset * bend) * a, y: root.y + Math.sin(base + offset * bend) * a }; }
export function pose(input: PoseInput): Pose {
    const { action: a, time: t, speed, gait, facing: face, variant } = input;
    const u = clamp(t / (input.duration || 1), 0, 1);
    const run = clamp(speed / 5.5, 0, 1);
    const phase = gait * Math.PI * 2;
    const breathe = Math.sin(t * 2.7 + variant) * 1.3;
    const defense = a === 'defend';
    const skill = ['crossover', 'between', 'behind', 'spin', 'stepback', 'euro', 'hesitation'].includes(a);
    const shoot = ['shoot', 'fadeaway', 'bank', 'floater', 'layup', 'reverse', 'doubleclutch', 'hook', 'catchshoot', 'fake'].includes(a);
    const dunk = ['dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback'].includes(a);
    const air = ['block', 'rebound'].includes(a) || shoot || dunk;
    const anticipation = air ? Math.sin(Math.PI * clamp(u / .2, 0, 1)) * 12 : 0;
    const landing = a === 'land' ? Math.sin(Math.PI * u) * 11 : 0;
    let crouch = (defense ? 12 : 0) + (skill ? 8 : 0) + anticipation + landing + run * 5;
    let sway = Math.sin(phase) * run * 3 + (skill ? Math.sin(u * Math.PI * 2) * 10 : 0);
    let lean = face * (run * 6 + (a === 'steal' ? 13 : 0)) + (a === 'fadeaway' ? -Math.sin(u * Math.PI) * 9 : 0);
    if (a === 'fall') {
        crouch = 42 * Math.sin(Math.PI * u);
        lean = -face * 20 * Math.sin(Math.PI * u);
    }
    const pelvis = { x: sway, y: -66 + crouch + Math.abs(Math.sin(phase)) * run * 2 };
    const spine = { x: sway + lean * .45, y: pelvis.y - 15 };
    const chest = { x: sway + lean, y: pelvis.y - 38 + breathe };
    const neck = { x: chest.x + lean * .12, y: chest.y - 13 };
    const head = { x: neck.x, y: neck.y - 15 };
    const width = 16 + (variant % 3) * 1.1;
    const shoulders = [{ x: chest.x - width, y: chest.y + 1 }, { x: chest.x + width, y: chest.y + 1 }];
    const hips = [{ x: pelvis.x - 10, y: pelvis.y + 2 }, { x: pelvis.x + 10, y: pelvis.y + 2 }];
    const feet = [0, 1].map(i => {
        const side = i === 0 ? -1 : 1;
        const ph = phase + i * Math.PI;
        const swing = Math.sin(ph);
        const lift = Math.max(0, Math.cos(ph)) * run * 13;
        let x = side * (defense ? 24 : 15) + swing * run * 20 * face;
        let y = -lift;
        if (skill) {
            x += side * Math.sin(u * Math.PI) * 12;
            y -= Math.max(0, Math.sin(u * Math.PI * 2 + i * Math.PI)) * 12;
        }
        if (input.jump > .15) {
            x = side * (dunk ? 18 : 12) + Math.sin(u * 6 + i) * 10;
            y = dunk ? (-3 - (i ? 27 : 0) * Math.sin(u * Math.PI)) : -1;
        }
        return { x, y };
    });
    const knees = hips.map((h, i) => twoBone(h, feet[i], 35, 34, i === 0 ? 1 : -1));
    const hands = shoulders.map((s, i) => { const side = i === 0 ? -1 : 1; return { x: s.x + side * (defense ? 25 : 8) + Math.sin(phase + i * Math.PI) * run * 18, y: s.y + (defense ? 12 : 40) - Math.cos(phase + i * Math.PI) * run * 8 }; });
    if (shoot) {
        const rise = input.charge > 0 ? smooth(input.charge / .65) : smooth(u / .27);
        hands[0] = { x: head.x - 9, y: lerp(chest.y + 18, head.y - 15, rise) };
        hands[1] = { x: head.x + 10, y: lerp(chest.y + 13, head.y - 18, rise) };
        if (u > .3 && input.charge === 0)
            hands[1].y -= 6;
    }
    if (dunk) {
        const arc = Math.sin(u * Math.PI);
        hands[1] = { x: chest.x + 25 * Math.sin(u * 5), y: head.y - 15 - arc * 22 };
        hands[0] = { x: chest.x - 22, y: head.y - (a === 'power' ? 20 : -25) * arc };
        if (a === 'tomahawk')
            hands[1].x = chest.x - 15 * Math.sin(u * 6);
        if (a === 'windmill') {
            hands[1].x = chest.x + 48 * Math.cos(u * 7);
            hands[1].y = chest.y + 48 * Math.sin(u * 7);
        }
        if (a === '360') {
            const twist = Math.cos(u * Math.PI * 2);
            shoulders[0].x = chest.x - width * twist;
            shoulders[1].x = chest.x + width * twist;
        }
    }
    if (a === 'block' || a === 'rebound') {
        hands[0] = { x: head.x - 18, y: head.y - 38 * Math.sin(Math.PI * u) };
        hands[1] = { x: head.x + 13, y: head.y - 43 * Math.sin(Math.PI * u) };
    }
    if (a === 'pass') {
        hands[0] = { x: chest.x - 10 + face * 28 * Math.sin(Math.PI * u), y: chest.y + 8 };
        hands[1] = { x: chest.x + 10 + face * 28 * Math.sin(Math.PI * u), y: chest.y + 8 };
    }
    if (a === 'steal')
        hands[face > 0 ? 1 : 0] = { x: chest.x + face * 53 * Math.sin(Math.PI * u), y: chest.y + 24 };
    if (input.ball) {
        const idx = input.hand > 0 ? 1 : 0;
        hands[idx] = { x: input.ball.x, y: input.ball.y - 6 };
        if (shoot)
            hands[1 - idx] = { x: input.ball.x - 10 * input.hand, y: input.ball.y };
    }
    const elbows = shoulders.map((s, i) => twoBone(s, hands[i], 29, 27, hands[i].y < s.y - 8 ? (i === 0 ? -1 : 1) : (i === 0 ? 1 : -1)));
    // Clamp hand reach to anatomical limb lengths after ball targeting.
    hands.forEach((h, i) => { const e = elbows[i], d = Math.hypot(h.x - e.x, h.y - e.y); if (d > 27) {
        h.x = e.x + (h.x - e.x) * 27 / d;
        h.y = e.y + (h.y - e.y) * 27 / d;
    } });
    return { root: { x: 0, y: 0 }, pelvis, spine, chest, neck, head, shoulders, elbows, hands, hips, knees, feet, jump: input.jump, lean };
}
export function blendPose(a: Pose, b: Pose, t: number): Pose { const out = structuredClone(b); const blend = (u: Vec, v: Vec) => ({ x: lerp(u.x, v.x, t), y: lerp(u.y, v.y, t) }); for (const k of ['root', 'pelvis', 'spine', 'chest', 'neck', 'head'] as const)
    out[k] = blend(a[k], b[k]); for (const k of ['shoulders', 'elbows', 'hands', 'hips', 'knees', 'feet'] as const)
    out[k] = a[k].map((v, i) => blend(v, b[k][i])); return out; }
