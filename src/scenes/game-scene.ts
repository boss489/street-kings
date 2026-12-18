import Phaser from 'phaser';
import { Court } from '../court/court.ts';
import { labBallSample } from '../debug/lab.ts';
import { PlayerView, prepareAtlases } from '../characters/player-view.ts';
import { CHARACTERS, character, COURT_ASSETS, REGIONS, type Action } from '../config/data.ts';
import { Match, type MatchOptions, type Player } from '../core/match.ts';
import { project, clamp, HOOP } from '../core/math.ts';
import { Sound } from '../audio/sound.ts';
import { Controls } from '../input/controls.ts';
import type { UI } from '../ui/ui.ts';
import type { Profile } from '../storage/profile.ts';
export class GameScene extends Phaser.Scene {
    onReady?: () => void;
    ui!: UI;
    profile!: Profile;
    court!: Court;
    views: PlayerView[] = [];
    match?: Match;
    controls!: Controls;
    soundFX = new Sound();
    ball!: Phaser.GameObjects.Image;
    shadow!: Phaser.GameObjects.Ellipse;
    gauge!: Phaser.GameObjects.Graphics;
    trail!: Phaser.GameObjects.Graphics;
    accumulator = 0;
    paused = false;
    page = 'home';
    lab = { character: 'jay', action: 'dribble' as Action, direction: 0, speed: 1, playing: true, loop: true, debug: true, trails: true, collision: true, time: 0 };
    labPlayer?: Player;
    labView?: PlayerView;
    history: {
        x: number;
        y: number;
    }[] = [];
    cameraKick = 0;
    impactTimer = 0;
    courtIndex = 0;
    lastAction = '';
    constructor() { super('court'); }
    preload() { const base = import.meta.env.BASE_URL; this.load.image('court', base + 'assets/sunset-park.png'); this.load.svg('ball', base + 'assets/ball.svg', { width: 128, height: 128 }); for (const c of CHARACTERS)
        this.load.svg(c.id, base + `assets/players/${c.id}.svg`, { width: 1024, height: 384 }); }
    create() { prepareAtlases(this); this.court = new Court(this); this.shadow = this.add.ellipse(0, 0, 19, 6, 0x15292b, .4).setDepth(90); this.ball = this.add.image(0, 0, 'ball').setDisplaySize(18, 18).setDepth(500); this.gauge = this.add.graphics().setDepth(1000); this.trail = this.add.graphics().setDepth(499); this.controls = new Controls(() => this.ui?.pause(), () => { this.soundFX.unlock(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && this.page === 'match' && !this.paused)
        this.ui?.pause(); }); this.onReady?.(); }
    start(profile: Profile, options: MatchOptions) { this.profile = profile; this.clearViews(); this.match = new Match(profile, options); this.setCourt(options.mode === 'story' ? Math.min(9, Math.floor((options.stage ?? 0) / 5)) : 0); this.controls.match = this.match; this.views = this.match.players.map(p => new PlayerView(this, p.character)); this.paused = false; this.page = 'match'; this.accumulator = 0; this.history = []; this.soundFX.enabled = profile.settings.sound; this.soundFX.music = profile.settings.music; this.soundFX.unlock(); }
    setCourt(index: number) { this.courtIndex = index; const key = index === 0 ? 'court' : COURT_ASSETS[index]; const apply = () => { if (this.courtIndex !== index)
        return; this.court.background.setTexture(key).setDisplaySize(1280, 720); this.court.title.setText(REGIONS[index][0]); this.court.sign.setText(REGIONS[index][0] + '\nSTREET LEAGUE'); }; if (this.textures.exists(key))
        apply();
    else {
        this.load.image(key, import.meta.env.BASE_URL + 'assets/' + key + '.png');
        this.load.once('complete', apply);
        this.load.start();
    } }
    clearViews() { this.views.forEach(v => v.destroy()); this.views = []; this.labView?.destroy(); this.labView = undefined; }
    show(page: string) { this.page = page; this.setCourt(0); this.cameras.main.setZoom(1); this.paused = true; this.controls?.reset(); if (this.controls)
        this.controls.match = undefined; this.clearViews(); this.gauge?.clear(); this.trail?.clear(); this.ball?.setVisible(false); this.shadow?.setVisible(false); if (page === 'lab' || page === 'roster' || page === 'team') {
        this.createLabPlayer();
    } }
    createLabPlayer() { this.labView?.destroy(); const m = new Match(this.profile, { mode: 'practice', difficulty: 0 }); this.labPlayer = m.players[0]; this.labPlayer.character = this.lab.character; this.labView = new PlayerView(this, this.lab.character); this.lab.time = 0; }
    update(_time: number, deltaMs: number) {
        const dt = Math.min(.05, deltaMs / 1000);
        if (!this.court)
            return;
        this.court.update(this.time.now / 1000, this.match?.net ?? 0);
        this.soundFX.enabled = this.profile?.settings.sound ?? true;
        this.soundFX.music = this.profile?.settings.music ?? true;
        if (this.page === 'lab' || this.page === 'roster' || this.page === 'team') {
            this.renderLab(dt);
            return;
        }
        if (this.page !== 'match' || !this.match)
            return;
        const m = this.match;
        if (!this.paused) {
            this.controls.update();
            this.impactTimer = Math.max(0, this.impactTimer - dt);
            this.accumulator += dt * (this.impactTimer > .2 ? 0 : this.impactTimer > 0 ? m.t.slowMotion : 1);
            while (this.accumulator >= 1 / 120) {
                m.update(1 / 120);
                this.accumulator -= 1 / 120;
            }
            this.consumeEvents();
        }
        m.players.forEach((p, i) => this.views[i].draw(p, m, dt));
        const b = project(m.ball.x, m.ball.y, m.ball.z), ground = project(m.ball.x, m.ball.y);
        this.ball.setVisible(true).setPosition(b.x, b.y).setDisplaySize(17 * b.scale, 17 * b.scale).setRotation(m.ball.spin).setDepth(110 + m.ball.y * 10 + (m.ball.z > 2 ? 140 : 0)).setTint(this.profile.equipped.includes('ball') ? 0xdeff76 : 0xffffff);
        this.shadow.setVisible(true).setPosition(ground.x, ground.y + 3).setScale(ground.scale / (1 + m.ball.z * .12)).setAlpha(.43 / (1 + m.ball.z * .7)).setDepth(88 + m.ball.y * 10);
        this.history.push({ x: b.x, y: b.y });
        if (this.history.length > 12)
            this.history.shift();
        this.trail.clear();
        if (['Shooting', 'Dunking', 'Deflected'].includes(m.ball.state)) {
            this.history.forEach((v, i) => { this.trail.fillStyle(m.ball.state === 'Deflected' ? 0x8df3ed : 0xffcc76, i / 100); this.trail.fillCircle(v.x, v.y, i * .4); });
        }
        this.drawGauge();
        this.ui?.updateHUD(m);
        this.cameraKick = Math.max(0, this.cameraKick - dt * 3);
        if (!this.profile.settings.reducedMotion)
            this.cameras.main.setZoom(m.t.cameraZoom + this.cameraKick * .025);
    }
    drawGauge() { this.gauge.clear(); const m = this.match!, p = m.controlled; if (!p.shooting)
        return; const pos = project(p.x, p.y, 2.4 + p.z), x = pos.x - 40, y = pos.y - 15, progress = clamp(p.charge / 1.25, 0, 1); this.gauge.fillStyle(0x0c2029, .92).fillRoundedRect(x - 3, y - 3, 86, 15, 6); this.gauge.fillStyle(0xffffff, .25).fillRect(x, y, 80, 8); const ideal = m.ideal(p) / 1.25; this.gauge.fillStyle(0xdcff64).fillRect(x + (ideal - m.t.perfectWindow / 1.25) * 80, y, m.t.perfectWindow / 1.25 * 160, 8); this.gauge.fillStyle(0xff8a52).fillRect(x, y, progress * 80, 3); this.gauge.fillStyle(0xffffff).fillRect(x + progress * 80 - 1, y - 3, 3, 14); }
    consumeEvents() { const m = this.match!; for (const e of m.events.splice(0)) {
        this.soundFX.play(e.type, e.value);
        if (e.text)
            this.ui?.notify(e.text, e.type);
        if (['dunk', 'block', 'ankle', 'special'].includes(e.type) && !this.profile.settings.reducedMotion) {
            this.cameraKick = 1;
            if (e.type === 'dunk' || e.type === 'block')
                this.impactTimer = .245;
            this.cameras.main.shake(e.type === 'dunk' ? 180 : 90, .003 * m.t.shake);
        }
        if (['score', 'dunk', 'block', 'steal', 'special'].includes(e.type)) {
            const p = m.players.find(p => p.id === e.player);
            const pos = p ? project(p.x, p.y, 1) : project(0, HOOP.y, 3);
            for (let i = 0; i < 15; i++) {
                const dot = this.add.circle(pos.x, pos.y, 2 + Math.random() * 3, e.type === 'block' ? 0x72e8e8 : 0xe7ff72).setDepth(1200);
                this.tweens.add({ targets: dot, x: pos.x + (Math.random() - .5) * 130, y: pos.y - 10 - Math.random() * 80, alpha: 0, scale: 0, duration: 400 + Math.random() * 250, onComplete: () => dot.destroy() });
            }
        }
        if (e.type === 'end')
            this.ui?.result(m);
    } }
    renderLab(dt: number) {
        if (!this.labView || !this.labPlayer)
            return;
        const l = this.lab, p = this.labPlayer;
        if (l.playing)
            l.time += dt * l.speed;
        if (l.time > 1.4) {
            if (l.loop)
                l.time %= 1.4;
            else {
                l.time = 1.4;
                l.playing = false;
            }
        }
        p.action = this.page === 'lab' ? l.action : 'dribble';
        p.actionTime = l.time;
        p.duration = 1.4;
        p.gait = l.time * 2;
        p.hand = l.direction < 0 ? -1 : 1;
        const direction = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: .7, y: -.7 }, { x: 0, y: -1 }, { x: -.7, y: -.7 }, { x: -1, y: 0 }, { x: -.7, y: .7 }, { x: .7, y: .7 }][l.direction] ?? { x: 1, y: 0 };
        p.facing = direction.x < 0 ? -1 : 1;
        const moving = ['walk', 'run', 'sprint', 'crossover', 'stepback', 'spin', 'euro'].includes(p.action);
        p.vx = direction.x * (moving ? 5 : .1);
        p.vy = direction.y * (moving ? 5 : .1);
        const jump = ['shoot', 'dunk', 'power', 'tomahawk', 'windmill', '360', 'block', 'rebound', 'layup', 'alleyoop', 'putback'].includes(p.action);
        p.z = jump ? Math.max(0, Math.sin((l.time - .15) / 1.2 * Math.PI)) * (p.action === 'dunk' ? 1.5 : .8) : 0;
        const sample = labBallSample(p.action, l.time, p.hand, this.profile.tuning), bp = project(sample.ball.x, sample.ball.y, sample.ball.z), origin = project(0, ['dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback'].includes(p.action) ? sample.ball.y : 4.5), local = { x: (bp.x - origin.x) / origin.scale / .82, y: (bp.y - origin.y) / origin.scale / .82 + p.z * 64 / .82 };
        const floor = this.page === 'lab' ? 640 : 580, previewScale = this.page === 'lab' ? 1.9 : 2.5, jumpOffset = p.z * 64 / .82 * previewScale * (character(p.character).height / 187);
        this.labView.draw(p, undefined, dt, { x: this.page === 'lab' ? 800 : 900, y: floor - jumpOffset, scale: previewScale, debug: this.page === 'lab' && l.debug, selected: true, ball: sample.contact ? local : undefined });
        const s = this.labView.scale;
        let x = (this.page === 'lab' ? 800 : 900) + local.x * s, y = floor - jumpOffset + local.y * s;
        this.ball.setVisible(true).setPosition(x, y).setDisplaySize(37, 37).setRotation(l.time * 9).setDepth(700);
        this.shadow.setVisible(true).setPosition(x, floor).setScale(1.9).setAlpha(.3);
        this.gauge.clear();
        if (l.collision && this.page === 'lab') {
            this.gauge.lineStyle(1, 0x68ebdd).strokeCircle(x, y, 20);
            this.gauge.lineStyle(1, 0xff8e65).strokeEllipse(800, floor, 70, 22);
        }
        if (l.trails && this.page === 'lab') {
            this.history.push({ x, y });
            if (this.history.length > 45)
                this.history.shift();
            this.trail.clear().lineStyle(1.5, 0xf8d55d, .65);
            this.history.forEach((v, i) => { if (i)
                this.trail.lineBetween(this.history[i - 1].x, this.history[i - 1].y, v.x, v.y); });
        }
        else
            this.trail.clear();
        const meter = document.querySelector('#lab-meter');
        if (meter)
            meter.textContent = `${l.time.toFixed(3)}s  ·  점프 ${p.z.toFixed(2)}m  ·  ${Math.round(l.time * 60)} 프레임`;
    }
}
