import Phaser from 'phaser';
import { project, HOOP } from '../core/math.ts';
export class Court {
    scene: Phaser.Scene;
    background: Phaser.GameObjects.Image;
    title: Phaser.GameObjects.Text;
    sign: Phaser.GameObjects.Text;
    net: Phaser.GameObjects.Graphics;
    rim: Phaser.GameObjects.Graphics;
    crowd: Phaser.GameObjects.Container[] = [];
    lights: Phaser.GameObjects.Arc[] = [];
    dust: Phaser.GameObjects.Arc[] = [];
    board: Phaser.GameObjects.Container;
    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.background = scene.add.image(640, 360, 'court').setDisplaySize(1280, 720).setDepth(-100);
        const g = scene.add.graphics().setDepth(-20);
        const path = (points: {
            x: number;
            y: number;
        }[], close = false) => { g.beginPath(); points.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); if (close)
            g.closePath(); g.strokePath(); };
        g.lineStyle(2.6, 0xf3dfbf, .72);
        path([project(-7.5, 0), project(7.5, 0), project(7.5, 14), project(-7.5, 14)], true);
        g.fillStyle(0xd67a50, .22);
        g.fillPoints([project(-2.45, 0), project(2.45, 0), project(2.45, 5.8), project(-2.45, 5.8)], true);
        path([project(-2.45, 0), project(-2.45, 5.8), project(2.45, 5.8), project(2.45, 0)]);
        const arc = (cx: number, cy: number, r: number, a: number, b: number) => Array.from({ length: 65 }, (_, i) => project(cx + Math.cos(a + (b - a) * i / 64) * r, cy + Math.sin(a + (b - a) * i / 64) * r));
        path(arc(0, HOOP.y, 6.75, 0, Math.PI));
        path([project(-6.75, 0), project(-6.75, HOOP.y)]);
        path([project(6.75, 0), project(6.75, HOOP.y)]);
        path(arc(0, 5.8, 1.8, 0, Math.PI * 2));
        path(arc(0, HOOP.y, 1.25, 0, Math.PI));
        for (let y = 1; y < 5; y++) {
            path([project(-2.45, y), project(-2.7, y)]);
            path([project(2.45, y), project(2.7, y)]);
        }
        this.title = scene.add.text(640, 600, 'SUNSET PARK', { fontFamily: 'Arial', fontStyle: '900', fontSize: '31px', color: '#e0d6b1' }).setOrigin(.5).setAlpha(.18).setDepth(-10);
        const pole = scene.add.graphics().setDepth(1);
        pole.fillStyle(0x1d3036);
        pole.fillRect(633, 153, 15, 145);
        pole.fillStyle(0x506970);
        pole.fillRect(634, 150, 5, 144);
        pole.lineStyle(7, 0x1c303b);
        pole.lineBetween(640, 170, 640, 118);
        this.board = scene.add.container(640, 131).setDepth(290);
        const b = scene.add.graphics();
        b.fillStyle(0x85c9d3, .23);
        b.fillRoundedRect(-57, -40, 114, 69, 3);
        b.lineStyle(4, 0xe2e9df, .9);
        b.strokeRoundedRect(-57, -40, 114, 69, 3);
        b.lineStyle(2, 0xf8e8ce);
        b.strokeRect(-23, -11, 46, 32);
        b.lineStyle(1, 0xe3fbfc, .3);
        b.lineBetween(-47, -30, -23, 16);
        this.board.add(b);
        this.net = scene.add.graphics().setDepth(291);
        this.rim = scene.add.graphics().setDepth(295);
        for (let i = 0; i < 12; i++) {
            const x = i < 6 ? 100 + i * 51 : 895 + (i - 6) * 49, y = 260 + (i % 3) * 5;
            const person = scene.add.container(x, y).setDepth(-5);
            const id = ['jay', 'ace', 'ghost', 'sky', 'rex', 'blaze'][i % 6];
            const part = (frame: string, x: number, y: number, w: number, h: number) => { const image = scene.add.image(x, y, id, frame).setDisplaySize(w, h); person.add(image); return image; };
            part('thigh', -4, -19, 17, 20);
            part('thigh', 4, -19, 17, 20);
            part('shin', -4, -6, 14, 19);
            part('shin', 4, -6, 14, 19);
            part('foot', -5, 2, 14, 10);
            part('foot', 5, 2, 14, 10);
            part('shorts', 0, -26, 20, 16);
            part('body', 0, -39, 24, 30);
            part('head', 0, -58, 18, 18);
            const left = part('arm', -11, -36, 15, 24).setRotation(.25);
            const right = part('arm', 11, -36, 15, 24).setRotation(-.25);
            part('forearm', -14, -23, 15, 19);
            part('forearm', 14, -23, 15, 19);
            person.setData('arms', [left, right]);
            this.crowd.push(person);
        }
        for (let i = 0; i < 24; i++) {
            const p = scene.add.circle(70 + Math.random() * 1140, 170 + Math.random() * 450, Math.random() * 1.4 + .4, 0xffd8a0, .18).setDepth(1000);
            this.dust.push(p);
        }
        this.sign = scene.add.text(1030, 205, 'SUNSET\nSTREET LEAGUE', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', align: 'center', color: '#f0d483', backgroundColor: '#213137', padding: { x: 15, y: 7 } }).setRotation(-.02).setDepth(0);
    }
    update(time: number, net: number) {
        const pos = project(0, HOOP.y, HOOP.z);
        const shake = Math.sin(time * 36) * net * 2;
        this.board.rotation = shake * .002;
        this.net.clear().lineStyle(1.2, 0xf5eee0, .75);
        for (let i = 0; i <= 8; i++) {
            const x = -15 + i * 3.75;
            this.net.lineBetween(pos.x + x, pos.y + 2, pos.x + x * .65 + shake, pos.y + 25 + net * 13);
            if (i < 8)
                this.net.lineBetween(pos.x + x, pos.y + 2, pos.x + (x + 7) * .65 + shake, pos.y + 25 + net * 13);
        }
        this.net.lineBetween(pos.x - 13, pos.y + 12, pos.x + 13, pos.y + 12);
        this.net.lineBetween(pos.x - 10 + shake, pos.y + 25 + net * 13, pos.x + 10 + shake, pos.y + 25 + net * 13);
        this.rim.clear().lineStyle(5, 0x813a29).strokeEllipse(pos.x, pos.y, 35, 11).lineStyle(3, 0xff9a54).strokeEllipse(pos.x, pos.y - 1, 35, 11);
        this.crowd.forEach((p, i) => { p.y = 260 + (i % 3) * 5 + Math.sin(time * (net > 0 ? 12 : 2) + i) * (net > 0 ? 8 : 1.5); const arms = p.getData('arms') as Phaser.GameObjects.Image[]; arms.forEach((a, j) => a.rotation = (j ? -.25 : .25) + Math.sin(time * (net > 0 ? 12 : 2) + i) * (net > 0 ? .7 : .07)); });
        this.dust.forEach((p, i) => { p.x += Math.sin(time * .2 + i) * .05; p.y += Math.cos(time * .3 + i) * .04; });
    }
}
