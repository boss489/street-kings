import Phaser from 'phaser';
import { character } from '../config/data.ts';
import { project, type Vec } from '../core/math.ts';
import { pose, blendPose, type Pose } from '../animation/skeleton.ts';
import type { Player, Match } from '../core/match.ts';
const frames: {
    [key: string]: [
        number,
        number,
        number,
        number
    ];
} = { head: [0, 0, 64, 64], body: [64, 0, 64, 88], shorts: [128, 0, 64, 54], arm: [192, 0, 64, 64], forearm: [256, 0, 64, 64], hand: [320, 0, 64, 40], thigh: [384, 0, 64, 64], shin: [448, 0, 64, 64], foot: [0, 96, 64, 48], headBack: [64, 96, 64, 64], bodyBack: [128, 96, 64, 88] };
export function prepareAtlases(scene: Phaser.Scene) { for (const id of ['jay', 'ace', 'rex', 'tank', 'titan', 'ghost', 'blaze', 'sky']) {
    const texture = scene.textures.get(id);
    for (const [name, rect] of Object.entries(frames))
        texture.add(name, 0, rect[0] * 2, rect[1] * 2, rect[2] * 2, rect[3] * 2);
} }
export class PlayerView {
    scene: Phaser.Scene;
    parts: Record<string, Phaser.GameObjects.Image> = {};
    shadow: Phaser.GameObjects.Ellipse;
    marker: Phaser.GameObjects.Ellipse;
    label: Phaser.GameObjects.Text;
    debug: Phaser.GameObjects.Graphics;
    gear: Phaser.GameObjects.Graphics;
    current?: Pose;
    char: string;
    lastAction = '';
    scale = 1;
    constructor(scene: Phaser.Scene, id: string) {
        this.scene = scene;
        this.char = id;
        this.gear = scene.add.graphics();
        this.shadow = scene.add.ellipse(0, 0, 45, 13, 0x111a25, .3);
        this.marker = scene.add.ellipse(0, 0, 48, 17).setStrokeStyle(2, 0xe0ff61, .95);
        this.debug = scene.add.graphics();
        this.label = scene.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#fff5dd', stroke: '#19262b', strokeThickness: 3 }).setOrigin(.5, 0);
        for (const side of ['l', 'r'])
            for (const [part, frame] of Object.entries({ thigh: 'thigh', shin: 'shin', foot: 'foot', arm: 'arm', forearm: 'forearm', hand: 'hand' }))
                this.parts[side + part] = scene.add.image(0, 0, id, frame);
        for (const key of ['shorts', 'body', 'head'])
            this.parts[key] = scene.add.image(0, 0, id, key);
    }
    draw(p: Player, match: Match | undefined, delta: number, options: {
        x?: number;
        y?: number;
        scale?: number;
        debug?: boolean;
        selected?: boolean;
        ball?: Vec;
    } = {}) {
        const c = character(p.character);
        const build = .82 + c.stats.Strength * .003;
        const back = p.vy < -.05;
        this.parts.head.setFrame(back ? 'headBack' : 'head').setFlipX(p.facing < 0);
        this.parts.body.setFrame(back ? 'bodyBack' : 'body');
        const world = project(p.x, p.y, p.z);
        const s = (options.scale ?? world.scale * .82) * (c.height / 187);
        this.scale = s;
        const px = options.x ?? world.x, py = options.y ?? world.y;
        let ball: Vec | undefined = options.ball;
        if (match?.owner === p.id && (p.shooting || p.release || match.ball.z >= match.t.dribbleHeight * .68)) {
            const b = project(match.ball.x, match.ball.y, match.ball.z);
            ball = { x: (b.x - px) / s, y: (b.y - py) / s };
        }
        const next = pose({ action: p.action, time: p.actionTime, duration: p.duration, speed: Math.hypot(p.vx, p.vy), gait: p.gait, facing: p.facing, hand: p.hand, charge: p.shooting ? p.charge : 0, jump: p.z, variant: ['jay', 'ace', 'rex', 'tank', 'titan', 'ghost', 'blaze', 'sky'].indexOf(p.character), ball });
        this.current = this.current ? blendPose(this.current, next, Math.min(1, delta * 22)) : next;
        const q = this.current;
        const base = 100 + p.y * 10;
        const at = (key: string, v: Vec, depth: number, width: number, height: number, angle = 0, originY = .5) => { this.parts[key].setPosition(px + v.x * s, py + v.y * s).setOrigin(.5, originY).setDisplaySize(width * s, height * s).setRotation(angle).setDepth(base + depth).setAlpha(1); };
        const limb = (key: string, a: Vec, b: Vec, width: number, depth: number) => { const len = Math.hypot(b.x - a.x, b.y - a.y); at(key, { x: a.x, y: a.y }, depth, width * build, len * 1.24, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, .09); };
        for (let i = 0; i < 2; i++) {
            const k = i ? 'r' : 'l';
            limb(k + 'thigh', q.hips[i], q.knees[i], 37, 1 + i * .02);
            limb(k + 'shin', q.knees[i], q.feet[i], 32, 2 + i * .02);
            at(k + 'foot', { x: q.feet[i].x + 3 * p.facing, y: q.feet[i].y - 1 }, 3, 35, 26, 0, .65);
        }
        at('shorts', { x: q.pelvis.x, y: q.pelvis.y + 13 }, 4, 45 * build, 38);
        at('body', { x: q.chest.x - q.lean * .3, y: q.chest.y + 13 }, 5, 49 * build, 65, q.lean * .012);
        at('head', q.head, 8, 35, 35, q.lean * .007);
        for (let i = 0; i < 2; i++) {
            const k = i ? 'r' : 'l';
            limb(k + 'arm', q.shoulders[i], q.elbows[i], 33, 6 + i * .02);
            limb(k + 'forearm', q.elbows[i], q.hands[i], 32, 7 + i * .02);
            at(k + 'hand', q.hands[i], 9, 24, 15, Math.atan2(q.hands[i].y - q.elbows[i].y, q.hands[i].x - q.elbows[i].x) - Math.PI / 2, .15);
        }
        if (match?.profile.equipped.includes('jersey') && p.team === 0)
            this.parts.body.setTint(0xa4dfe8);
        else
            this.parts.body.clearTint();
        for (const side of ['l', 'r']) {
            this.parts[side + 'foot'].setTint(match?.profile.equipped.includes('shoes') && p.team === 0 ? 0xddff75 : 0xffffff);
            this.parts[side + 'shin'].setTint(match?.profile.equipped.includes('knee') && p.team === 0 ? 0x8394a0 : 0xffffff);
            this.parts[side + 'forearm'].setTint(match?.profile.equipped.includes('wrist') && p.team === 0 ? 0xe4f0cb : 0xffffff);
        }
        this.parts.head.clearTint();
        const gear = this.gear.clear().setDepth(base + 11);
        if (p.team === 0 && match) {
            const equipped = match.profile.equipped;
            if (equipped.includes('band')) {
                gear.lineStyle(3 * s, 0xffa56e);
                gear.lineBetween(px + (q.head.x - 9) * s, py + (q.head.y - 3) * s, px + (q.head.x + 9) * s, py + (q.head.y - 3) * s);
            }
            if (equipped.includes('chain')) {
                gear.lineStyle(1.4 * s, 0xeac65d);
                gear.beginPath();
                gear.moveTo(px + (q.chest.x - 9) * s, py + (q.chest.y - 1) * s);
                gear.lineTo(px + q.chest.x * s, py + (q.chest.y + 12) * s);
                gear.lineTo(px + (q.chest.x + 9) * s, py + (q.chest.y - 1) * s);
                gear.strokePath();
            }
            if (equipped.includes('knee'))
                for (const k of q.knees) {
                    gear.fillStyle(0x293d45);
                    gear.fillEllipse(px + k.x * s, py + k.y * s, 11 * s, 10 * s);
                    gear.lineStyle(1 * s, 0xb7c8bc);
                    gear.strokeEllipse(px + k.x * s, py + k.y * s, 8 * s, 7 * s);
                }
        }
        this.shadow.setPosition(px, py + p.z * 64 * world.scale + 3).setScale(s * (1 - p.z * .12), s).setAlpha(.28 / (1 + p.z)).setDepth(base - 10);
        this.marker.setPosition(px, py + p.z * 64 * world.scale + 3).setScale(s).setVisible(options.selected ?? match?.control === p.id).setDepth(base - 9).setStrokeStyle(2, p.team === 0 ? 0xe0ff61 : 0xff846d);
        this.label.setText(c.name).setPosition(px, py + p.z * 64 * world.scale + 13 * s).setScale(Math.max(.7, s)).setDepth(base + 12).setColor(p.team === 0 ? '#ecffd2' : '#ffba9c');
        this.debug.clear().setDepth(1000);
        if (options.debug) {
            const g = this.debug;
            g.lineStyle(1, 0xd4ff4d, .9);
            const line = (a: Vec, b: Vec) => g.lineBetween(px + a.x * s, py + a.y * s, px + b.x * s, py + b.y * s);
            line(q.pelvis, q.spine);
            line(q.spine, q.chest);
            line(q.chest, q.neck);
            line(q.neck, q.head);
            for (let i = 0; i < 2; i++) {
                line(q.shoulders[i], q.elbows[i]);
                line(q.elbows[i], q.hands[i]);
                line(q.hips[i], q.knees[i]);
                line(q.knees[i], q.feet[i]);
                for (const v of [q.shoulders[i], q.elbows[i], q.hands[i], q.hips[i], q.knees[i], q.feet[i]]) {
                    g.fillStyle(0xf9ff98);
                    g.fillCircle(px + v.x * s, py + v.y * s, 2.5);
                }
                g.lineStyle(2, 0x64e9d7);
                g.strokeCircle(px + q.hands[i].x * s, py + q.hands[i].y * s, 8);
                g.lineStyle(2, 0xff8b57);
                g.strokeEllipse(px + q.feet[i].x * s, py + q.feet[i].y * s, 22, 7);
            }
        }
    }
    destroy() { Object.values(this.parts).forEach(p => p.destroy()); this.shadow.destroy(); this.marker.destroy(); this.label.destroy(); this.debug.destroy(); this.gear.destroy(); }
}
