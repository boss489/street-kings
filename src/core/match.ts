import { updateAI } from "../ai/decision.ts";
import { character, MOVES, type Action, type Mode, type Stats, type Tuning } from '../config/data.ts';
import { clamp, distance, HOOP, norm, randomSeed, threePoint } from './math.ts';
import { freshBall, launch, stepBall, type Ball } from '../basketball/physics.ts';
import { statsFor, type Profile } from '../storage/profile.ts';
export interface Player {
    id: number;
    character: string;
    team: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    z: number;
    facing: number;
    hand: number;
    stamina: number;
    special: number;
    buff: number;
    stats: Stats;
    action: Action;
    actionTime: number;
    duration: number;
    cooldown: number;
    charge: number;
    shooting: boolean;
    release: boolean;
    think: number;
    target: {
        x: number;
        y: number;
    };
    skillCount: number;
    lastMove: string;
    points: number;
    assists: number;
    rebounds: number;
    blocks: number;
    steals: number;
    aiState: string;
    gait: number;
    blockContact: boolean;
    catchTime: number;
}
export interface MatchEvent {
    type: string;
    text?: string;
    player?: number;
    value?: number;
}
export interface Controls {
    x: number;
    y: number;
    dash: boolean;
}
export interface MatchOptions {
    mode: Mode;
    difficulty: number;
    stage?: number;
    practiceOpponents?: boolean;
    allAI?: boolean;
    seed?: number;
    streak?: number;
}
export class Match {
    players: Player[] = [];
    ball: Ball = freshBall();
    owner: number | null = 0;
    control = 0;
    possession = 0;
    clear = false;
    score = [0, 0];
    time = 180;
    shotClock = 14;
    phase: 'check' | 'play' | 'over' = 'check';
    phaseTime = 1.2;
    overtime = false;
    elapsed = 0;
    events: MatchEvent[] = [];
    input: Controls = { x: 0, y: 0, dash: false };
    random: () => number;
    lastPass: number | null = null;
    lastShot: number | null = null;
    lastShotTime = 0;
    net = 0;
    combo = 0;
    streak = 0;
    contestShots = 0;
    contestScore = 0;
    resultSettled = false;
    scoredShot = false;
    lastInput = { x: 0, y: 0 };
    t: Tuning;
    profile: Profile;
    options: MatchOptions;
    constructor(profile: Profile, options: MatchOptions) {
        this.profile = profile;
        this.options = options;
        this.t = { ...profile.tuning };
        this.random = randomSeed(options.seed ?? Date.now());
        const stage = options.stage ?? 0;
        this.streak = options.streak ?? 0;
        const enemy = [['rex', 'tank'], ['ace', 'jay'], ['ghost', 'sky'], ['tank', 'titan'], ['ace', 'blaze'], ['ghost', 'jay'], ['rex', 'tank'], ['sky', 'titan'], ['blaze', 'ghost'], ['rex', 'titan']][Math.min(9, Math.floor(stage / 5))];
        const ids = [...profile.team, ...enemy];
        for (let i = 0; i < 4; i++) {
            const stats = i < 2 ? statsFor(profile, ids[i]) : { ...character(ids[i]).stats };
            this.players.push({ id: i, character: ids[i], team: i < 2 ? 0 : 1, x: i % 2 === 0 ? -1.8 : 3.5, y: i < 2 ? 8.9 : 5.8, vx: 0, vy: 0, z: 0, facing: 1, hand: i % 2 ? 1 : -1, stamina: 100, special: 0, buff: 0, stats, action: 'idle', actionTime: 0, duration: 0, cooldown: 0, charge: 0, shooting: false, release: false, think: i * .12, target: { x: 0, y: 8 }, skillCount: 0, lastMove: '', points: 0, assists: 0, rebounds: 0, blocks: 0, steals: 0, aiState: 'CHECK', gait: 0, blockContact: false, catchTime: -10 });
        }
        if (options.mode === 'duel')
            this.players = this.players.filter(p => p.id === 0 || p.id === 2);
        if (options.mode === 'three' || options.mode === 'dunk' || options.mode === 'practice' && !options.practiceOpponents) {
            this.players = this.players.filter(p => p.team === 0);
            if (options.mode !== 'practice')
                this.players = this.players.filter(p => p.id === 0);
        }
        if (['three', 'dunk'].includes(options.mode))
            this.time = 60;
        if (options.mode === 'practice')
            this.time = Infinity;
        this.resetPositions(0);
        this.events.push({ type: 'start', text: 'CHECK BALL' });
    }
    get controlled() { return this.players.find(p => p.id === this.control)!; }
    get offense() { return this.possession === 0; }
    get isolated() { return ['three', 'dunk'].includes(this.options.mode) || this.options.mode === 'practice' && !this.options.practiceOpponents; }
    emit(type: string, text?: string, player?: number, value?: number) { this.events.push({ type, text, player, value }); }
    action(p: Player, a: Action, d = .6) { p.action = a; p.actionTime = 0; p.duration = d; p.blockContact = false; }
    resetPositions(team: number) { this.owner = this.players.find(p => p.team === team)?.id ?? 0; this.possession = team; this.clear = false; this.shotClock = 14; this.lastPass = null; this.ball = freshBall(); this.ball.team = team; for (const p of this.players) {
        p.x = p.id % 2 ? -4 : 0;
        p.y = p.team === team ? (p.id % 2 ? 7.6 : 9.2) : (p.id % 2 ? 5.5 : 7.3);
        p.vx = p.vy = p.z = 0;
        p.shooting = false;
        p.charge = 0;
        this.action(p, 'idle', 0);
    } if (this.isolated) {
        const p = this.players[0];
        p.x = this.options.mode === 'three' ? [-5.8, -3, 0, 3, 5.8][this.contestShots % 5] : 0;
        p.y = this.options.mode === 'dunk' ? 4.5 : this.options.mode === 'three' ? (Math.abs(p.x) > 5 ? 6 : 9) : 8;
        this.owner = p.id;
    } if (team === 0 && !this.profile.settings.fixed)
        this.control = this.owner!; const p = this.players.find(p => p.id === this.owner)!; Object.assign(this.ball, { x: p.x + p.hand * .42, y: p.y, z: 1, state: 'Dribbling', vz: -3 }); }
    turnover(team: number, text: string) { if (this.isolated)
        team = 0; this.phase = 'check'; this.phaseTime = .95; this.resetPositions(team); this.emit('whistle', text); }
    beginShoot(id = this.control) { if (this.phase !== 'play')
        return; const p = this.players.find(p => p.id === id); if (!p)
        return; if (p.release && ['layup', 'reverse'].includes(p.action)) {
        this.action(p, 'doubleclutch', 1.05);
        return;
    } if (this.owner !== p.id) {
        this.block(p);
        return;
    } if (this.clear) {
        this.emit('notice', '3점 라인 밖으로 클리어');
        return;
    } if (p.cooldown > 0 || p.shooting)
        return; p.shooting = true; p.charge = 0; p.release = false; this.action(p, 'shoot', 10); this.ball.state = 'Held'; }
    ideal(p: Player) { return (.65 + (distance(p, HOOP) > 6.75 ? .08 : 0) - (p.stats.MidRange - 70) * .0015) / this.t.gaugeSpeed; }
    releaseShoot(id = this.control) {
        const p = this.players.find(p => p.id === id);
        if (!p || !p.shooting || this.owner !== id)
            return;
        if (p.charge < .13) {
            p.shooting = false;
            this.action(p, 'fake', .36);
            p.cooldown = .28;
            this.ball.state = 'Dribbling';
            this.ball.vz = -3;
            this.emit('fake');
            return;
        }
        p.shooting = false;
        p.release = true;
        const d = distance(p, HOOP), running = Math.hypot(p.vx, p.vy) > 2.8;
        let type: Action = d < 2.8 ? (running || this.options.mode === 'dunk' ? 'dunk' : 'layup') : (p.vy > 1 ? 'fadeaway' : p.lastMove === 'stepback' ? 'fadeaway' : 'shoot');
        if (type === 'dunk') {
            type = p.character === 'tank' ? 'power' : p.character === 'rex' && p.buff > 0 ? '360' : p.character === 'sky' ? 'tomahawk' : p.id === this.control && this.input.x > .4 ? 'windmill' : p.id === this.control && this.input.x < -.4 ? 'tomahawk' : p.id === this.control && this.input.y > .4 ? 'reverseDunk' : 'dunk';
        }
        else if (d < 4 && d >= 2.8)
            type = 'floater';
        else if (d > 4 && d < 6.5 && Math.abs(p.x) > 2.1)
            type = 'bank';
        if (type === 'layup' && p.y < 2.7)
            type = 'reverse';
        if (type === 'layup' && p.stats.Strength > 90)
            type = 'hook';
        if (type === 'shoot' && this.elapsed - p.catchTime < 1.4 && this.lastPass !== null)
            type = 'catchshoot';
        if (p.buff > 0 && p.character === 'sky')
            type = 'doubleclutch';
        this.action(p, type, ['dunk', 'power', '360', 'tomahawk', 'windmill', 'reverseDunk'].includes(type) ? 1.05 : .85);
        p.stamina = Math.max(0, p.stamina - (type.includes('dunk') || type === 'power' ? 14 : 4));
        p.cooldown = .7;
    }
    shootBall(p: Player) {
        const d = distance(p, HOOP);
        const defenders = this.players.filter(q => q.team !== p.team);
        const nearest = Math.min(9, ...defenders.map(q => distance(p, q)));
        const contest = clamp((1.65 - nearest) / 1.65, 0, 1);
        const perfectWindow = this.t.perfectWindow * (.55 + p.stats.MidRange / 140) * (p.buff > 0 ? 1.6 : 1) * (1 - contest * .32);
        const error = p.charge - this.ideal(p);
        const abs = Math.abs(error);
        const perfect = abs < perfectWindow;
        const label = perfect ? 'PERFECT' : abs < .16 ? 'GOOD' : error < -.28 ? 'TOO EARLY' : error < 0 ? 'EARLY' : error > .3 ? 'TOO LATE' : 'LATE';
        const skill = d > 6.75 ? p.stats.ThreePoint : d < 3 ? p.stats.Layup : p.stats.MidRange;
        const variation = perfect ? .018 : .09 + abs * .85 + (100 - skill) * .0018 + contest * .3 + (100 - p.stamina) * .0015;
        let dx = (this.random() - .5) * variation * 2, dy = (this.random() - .5) * variation * 2;
        if (d > 8.5 && !perfect) {
            dx *= 1.7;
            dy *= 1.7;
        }
        if (p.buff > 0 && p.character === 'ace') {
            dx *= .55;
            dy *= .55;
        }
        const dunk = ['dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback'].includes(p.action);
        const hand = this.handAnchor(p);
        Object.assign(this.ball, { x: hand.x, y: hand.y, z: hand.z, state: dunk ? 'Dunking' : 'Shooting', team: p.team, points: threePoint(p.x, p.y) ? 3 : 2, rimHits: 0 });
        if (dunk) {
            this.ball.x = p.x;
            this.ball.y = p.y - .18;
            this.ball.z = 3.38;
            dx *= .25;
            dy *= .25;
            launch(this.ball, { x: dx, y: HOOP.y + dy, z: 2.95 }, .18, this.t.gravity);
        }
        else if (p.action === 'bank') {
            const duration = 1.1, virtualY = 1.18 - (HOOP.y - 1.18) / .72;
            launch(this.ball, { x: dx, y: virtualY + dy, z: 3.05 }, duration, this.t.gravity);
        }
        else
            launch(this.ball, { x: dx, y: HOOP.y + dy, z: 3.05 }, clamp(.88 + d * .046 + (p.action === 'floater' ? .14 : 0) + (p.character === 'ace' && p.buff > 0 ? .25 : 0), .9, 1.55), this.t.gravity);
        this.owner = null;
        p.release = false;
        this.scoredShot = false;
        this.lastShot = p.id;
        this.lastShotTime = this.elapsed;
        this.emit('shot', label, p.id, perfect ? 1 : 0);
        if (perfect)
            p.special = clamp(p.special + 10, 0, 100);
        if (contest > .4)
            this.emit('notice', 'CONTESTED');
        else if (!perfect)
            this.emit('notice', 'OPEN SHOT');
        this.contestShots++;
    }
    handAnchor(p: Player) { const shooting = p.shooting || p.release; const high = shooting ? clamp(p.shooting ? p.charge / this.ideal(p) : 1, 0, 1) : 0; return { x: p.x + p.hand * (shooting ? .12 : .43), y: p.y - .05, z: (shooting ? 1.2 + high * .9 : this.t.dribbleHeight) + p.z }; }
    pass(id = this.control, lob = false) { const p = this.players.find(p => p.id === id); if (!p || this.phase !== 'play')
        return; if (this.owner !== id) {
        if (p.team === 0) {
            const next = this.players.find(q => q.team === 0 && q.id !== id);
            if (next)
                this.control = next.id;
            if (this.owner !== null) {
                const holder = this.players.find(q => q.id === this.owner);
                if (holder?.team === 0)
                    this.pass(holder.id, lob);
            }
        }
        return;
    } const mate = this.players.find(q => q.team === p.team && q.id !== id); if (!mate || p.cooldown > 0)
        return; const a = this.handAnchor(p); Object.assign(this.ball, { x: a.x, y: a.y, z: 1.5, state: 'Passing', team: p.team, points: 2, lob }); const secs = clamp(distance(p, mate) / (this.t.passSpeed * (.7 + p.stats.Passing / 300)), .24, .75); launch(this.ball, { x: mate.x + mate.vx * secs * .7, y: mate.y + mate.vy * secs * .7, z: lob ? 2.5 : 1.2 }, lob ? secs + .3 : secs, this.t.gravity); this.owner = null; p.shooting = false; this.lastPass = p.id; this.action(p, 'pass', .45); p.cooldown = .35; this.emit('pass', lob ? 'ALLEY-OOP' : undefined, p.id); }
    skill(id = this.control, forced?: Action) {
        const p = this.players.find(p => p.id === id);
        if (!p || p.cooldown > 0 || this.phase !== 'play')
            return;
        if (this.owner !== id) {
            this.steal(p);
            return;
        }
        if (p.stamina < 12)
            return;
        const input = p.id === this.control ? this.input : { x: p.hand, y: -1 };
        let a: Action = forced ?? (input.y > .4 ? 'stepback' : Math.abs(input.x) > .3 ? 'crossover' : MOVES[p.skillCount % MOVES.length]);
        if (p.lastMove === a)
            p.skillCount++;
        else
            p.skillCount = 1;
        p.lastMove = a;
        p.hand *= -1;
        p.stamina -= 12;
        p.cooldown = this.t.skillCooldown;
        this.action(p, a, .55);
        const dir = norm(input.x || p.hand, input.y || -.2);
        const speed = this.t.skillDistance * 5 * (.7 + p.stats.Dribble / 200);
        p.vx = (a === 'stepback' ? dir.x * .3 : dir.x) * speed;
        p.vy = a === 'stepback' ? speed : dir.y * speed;
        const d = this.players.filter(q => q.team !== p.team).sort((a, b) => distance(a, p) - distance(b, p))[0];
        if (d && distance(d, p) < 1.7) {
            const opposing = d.vx * dir.x + d.vy * dir.y < 0;
            const chance = clamp(.28 + (p.stats.Dribble - d.stats.Defense) / 160 + (opposing ? .24 : 0) - p.skillCount * .06 + (p.stamina - 60) * .002 + (p.stats.Balance - d.stats.Balance) * .001, .06, .8);
            if (this.random() < chance) {
                this.action(d, 'fall', .85);
                d.cooldown = .9;
                d.vx = -dir.x * .8;
                d.vy = .4;
                p.special = clamp(p.special + 12, 0, 100);
                this.emit('ankle', 'ANKLE BREAK', p.id);
            }
            else
                this.emit('move', a.toUpperCase(), p.id);
        }
        else
            this.emit('move', a.toUpperCase(), p.id);
    }
    steal(p: Player) { if (p.cooldown > 0)
        return; p.cooldown = .75; p.stamina = Math.max(0, p.stamina - 5); this.action(p, 'steal', .45); const o = this.players.find(q => q.id === this.owner); if (!o || o.team === p.team || distance(p, o) > this.t.stealRange)
        return; const exposed = this.ball.z < .6 && distance(p, this.ball) < 1.2; const chance = clamp(.1 + (exposed ? .43 : 0) + (p.stats.Steal - o.stats.Dribble) / 200 + (100 - o.stamina) * .003, .03, .8); if (this.random() < chance) {
        p.steals++;
        p.special = clamp(p.special + 20, 0, 100);
        this.gain(p);
        this.emit('steal', 'STEAL', p.id);
    } }
    block(p: Player) { if (p.cooldown > 0 || p.stamina < 7)
        return; this.action(p, this.owner === null && this.ball.state === 'Rebounding' ? 'rebound' : 'block', this.t.jumpTime); p.cooldown = this.t.jumpTime + .15; p.stamina -= 7; }
    special(id = this.control) { const p = this.players.find(p => p.id === id); if (!p || p.special < 100 || this.phase !== 'play')
        return; p.special = 0; p.buff = 8; this.emit('special', character(p.character).skill, p.id); if (['jay', 'ghost'].includes(p.character) && this.owner === id) {
        p.cooldown = 0;
        this.skill(id, p.character === 'ghost' ? 'spin' : 'crossover');
        p.vy = -8;
    } if (['rex', 'tank', 'sky'].includes(p.character) && this.owner === id && distance(p, HOOP) < 4) {
        this.beginShoot(id);
        p.charge = this.ideal(p);
        this.releaseShoot(id);
    } }
    gain(p: Player) { const old = this.possession, wasLob = this.ball.state === 'Passing' && this.ball.lob && this.ball.z > 1.65 && distance(p, HOOP) < 3, wasPutback = this.ball.state === 'Rebounding' && p.z > .3 && distance(p, HOOP) < 2, wasShot = ['Shooting', 'Rebounding', 'Deflected', 'Dunking'].includes(this.ball.state); if (wasShot) {
        p.rebounds++;
        p.special = clamp(p.special + 15, 0, 100);
        this.emit('rebound', 'REBOUND', p.id);
        this.shotClock = p.team === old ? 10 : 14;
    } if (p.team !== old) {
        this.clear = true;
        this.shotClock = 14;
    } p.catchTime = this.elapsed; this.possession = p.team; this.owner = p.id; this.ball.state = 'Dribbling'; this.ball.vz = -3; this.ball.team = p.team; this.ball.age = 0; p.charge = 0; p.shooting = false; if (p.team === 0 && !this.profile.settings.fixed)
        this.control = p.id; this.action(p, 'dribble', 0); if (wasLob || wasPutback) {
        p.release = true;
        p.charge = this.ideal(p);
        this.action(p, wasLob ? 'alleyoop' : 'putback', 1.05);
        this.ball.state = 'Held';
        this.emit('notice', wasLob ? 'ALLEY-OOP' : 'PUTBACK');
    } }
    scoreBasket() {
        if (this.scoredShot)
            return;
        this.scoredShot = true;
        const team = this.ball.team;
        const points = this.ball.points;
        this.score[team] += points;
        this.net = 1;
        const shooter = this.players.find(p => p.id === this.lastShot);
        if (shooter) {
            shooter.points += points;
            shooter.special = clamp(shooter.special + 23, 0, 100);
        }
        const passer = this.players.find(p => p.id === this.lastPass);
        if (passer && passer.id !== shooter?.id) {
            passer.assists++;
            passer.special = clamp(passer.special + 15, 0, 100);
        }
        const dunk = ['Dunking'].includes(this.ball.state) || !!shooter && ['dunk', 'power', '360', 'tomahawk', 'alleyoop', 'putback'].includes(shooter.action);
        this.contestScore += this.options.mode === 'dunk' ? Math.round(65 + (shooter?.stats.Dunk ?? 60) * .2 + (dunk ? 15 : 0)) : points;
        this.emit(dunk ? 'dunk' : 'score', dunk ? 'SLAM DUNK' : this.time <= .1 ? 'BUZZER BEATER' : `+${points}`, shooter?.id, points);
        if (!this.isolated && (this.score[team] >= 11 || this.overtime || this.time <= 0))
            this.finish();
        else {
            this.phase = 'check';
            this.phaseTime = dunk ? 1.55 : 1.15;
            this.possession = this.isolated ? 0 : 1 - team;
            this.owner = null;
        }
    }
    finish() { if (this.phase === 'over')
        return; if (this.options.mode === 'practice')
        return; if (this.score[0] === this.score[1] && !this.isolated) {
        this.overtime = true;
        this.time = Infinity;
        this.emit('notice', 'OVERTIME · 다음 득점 승리');
        return;
    } this.phase = 'over'; this.emit('end', this.score[0] > this.score[1] || this.isolated ? 'YOU WIN' : 'NEXT TIME'); }
    update(dt: number) {
        if (this.phase === 'over')
            return;
        this.elapsed += dt;
        this.net = Math.max(0, this.net - dt * 1.6);
        if (this.phase === 'check') {
            this.phaseTime -= dt;
            if (this.phaseTime <= 0) {
                this.resetPositions(this.possession);
                this.phase = 'play';
                this.emit('start', 'PLAY BALL');
            }
            else if (this.owner === null)
                stepBall(this.ball, dt, this.t);
            return;
        }
        this.time = Math.max(0, this.time - dt);
        this.shotClock -= dt;
        if (this.shotClock <= 0 && this.owner !== null && !this.isolated) {
            this.turnover(1 - this.possession, 'SHOT CLOCK · 공격권 전환');
            return;
        }
        if (this.time === 0 && !(this.owner === null && ['Shooting', 'Dunking', 'Scored'].includes(this.ball.state))) {
            this.finish();
            if ((this.phase as string) === 'over')
                return;
        }
        for (const p of this.players) {
            p.cooldown = Math.max(0, p.cooldown - dt);
            p.buff = Math.max(0, p.buff - dt);
            p.actionTime += dt;
            if (p.shooting) {
                p.charge += dt;
                if (p.charge > 1.6 / this.t.gaugeSpeed)
                    this.releaseShoot(p.id);
            }
            const dunk = ['dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback'].includes(p.action);
            const jump = ['block', 'rebound', 'shoot', 'fadeaway', 'floater', 'layup', 'doubleclutch', 'hook', 'reverse', 'bank', 'catchshoot'].includes(p.action) || dunk;
            if (jump && !p.shooting) {
                const progress = clamp(p.actionTime / p.duration, 0, 1);
                p.z = Math.sin(Math.PI * progress) * (dunk ? 1.65 : .5 + p.stats.Jump * .006) * this.t.jump * (.7 + p.stamina * .003);
                if (dunk && p.release) {
                    const pull = Math.min(1, dt * 7);
                    p.x += (HOOP.x - p.x) * pull;
                    p.y += (HOOP.y + .18 - p.y) * pull;
                }
            }
            else
                p.z = 0;
            if (p.release && p.actionTime > (dunk ? .5 : p.action === 'doubleclutch' ? .42 : .23))
                this.shootBall(p);
            if (p.actionTime >= p.duration && !p.shooting && !p.release && p.duration > 0) {
                p.duration = 0;
                p.z = 0;
                this.action(p, 'land', .16);
                if (p.action === 'land' && p.cooldown <= 0)
                    p.duration = 0;
            }
            if (p.id !== this.control || this.options.allAI)
                updateAI(this, p, dt);
            else
                this.move(p, this.input.x, this.input.y, this.input.dash, dt);
            p.stamina = clamp(p.stamina + dt * (Math.hypot(p.vx, p.vy) > 5 ? -10 + p.stats.Stamina * .04 : 3 + p.stats.Stamina * .025), 0, 100);
            p.gait += Math.hypot(p.vx, p.vy) * dt * .31;
            if (p.duration <= 0 && !p.shooting) {
                p.action = Math.hypot(p.vx, p.vy) > 4.9 ? 'sprint' : Math.hypot(p.vx, p.vy) > .5 ? 'run' : this.owner === p.id ? 'dribble' : p.team !== this.possession ? 'defend' : 'idle';
            }
            p.x = clamp(p.x + p.vx * dt, -7.1, 7.1);
            p.y = clamp(p.y + p.vy * dt, .5, 13.6);
            if (Math.abs(p.vx) > .4)
                p.facing = p.vx > 0 ? 1 : -1;
        }
        this.separate();
        const owner = this.players.find(p => p.id === this.owner);
        if (owner) {
            if (this.clear && threePoint(owner.x, owner.y)) {
                this.clear = false;
                this.emit('notice', 'CLEARED · 공격 시작');
            }
            const a = this.handAnchor(owner);
            if (owner.shooting || owner.release) {
                this.ball.state = 'Held';
                Object.assign(this.ball, { x: a.x, y: a.y, z: a.z });
            }
            else {
                this.ball.state = 'Dribbling';
                const side = this.players.filter(p => p.team !== owner.team).sort((a, b) => distance(a, owner) - distance(b, owner))[0];
                if (side && distance(side, owner) < 1.6 && owner.duration === 0)
                    owner.hand = side.x > owner.x ? -1 : 1;
                const a = this.handAnchor(owner);
                this.ball.vx = (a.x - this.ball.x) * 18 + owner.vx;
                this.ball.vy = (a.y - this.ball.y) * 18 + owner.vy;
                const ev = stepBall(this.ball, dt, this.t);
                if (ev.includes('floor'))
                    this.emit('bounce', undefined, owner.id, Math.abs(this.ball.vz));
                if (this.ball.z >= a.z && this.ball.vz > 0) {
                    this.ball.z = a.z;
                    this.ball.vz = -Math.sqrt(Math.max(1, 2 * this.t.gravity * a.z * (1 / (this.t.bounce * this.t.bounce) - 1))) * (.48 / this.t.dribblePeriod);
                }
            }
        }
        else {
            const ev = stepBall(this.ball, dt, this.t);
            for (const e of ev) {
                if (e === 'score') {
                    this.scoreBasket();
                    return;
                }
                if (e === 'out') {
                    this.turnover(1 - this.possession, 'OUT OF BOUNDS');
                    return;
                }
                if (e === 'rim' || e === 'board' || e === 'floor')
                    this.emit(e);
            }
            for (const p of this.players) {
                const d = distance(p, this.ball);
                if (!p.blockContact && ['block', 'rebound'].includes(p.action) && p.actionTime > .12 && p.actionTime < p.duration * .8 && d < this.t.blockRange * (.7 + p.stats.Block / 250) * (p.buff > 0 && p.character === 'titan' ? 1.7 : 1) && Math.abs(this.ball.z - (character(p.character).height / 100 + .35 + p.z)) < .48 && p.team !== this.ball.team && this.ball.age > .04) {
                    if (this.ball.vz < 0 && this.ball.z > 3.05 && distance(this.ball, HOOP) < .8) {
                        this.emit('notice', 'GOALTENDING');
                        this.scoreBasket();
                        return;
                    }
                    p.blockContact = true;
                    this.ball.vx = p.facing * 4;
                    this.ball.vy = 5;
                    this.ball.vz = 2;
                    this.ball.state = 'Deflected';
                    p.blocks++;
                    p.special = clamp(p.special + 25, 0, 100);
                    this.emit('block', 'BLOCK', p.id);
                    p.cooldown = .8;
                }
                const canCatch = this.ball.age > .22 && this.ball.state !== 'Scored' && this.ball.z < 1.85 + p.z && d < (.45 + p.stats.Rebound * .002) && (this.ball.state === 'Passing' || this.ball.vz < 0 || this.ball.z < .35);
                if (canCatch && !(p.id === this.lastShot && this.elapsed - this.lastShotTime < .75)) {
                    if (this.ball.state === 'Passing' && p.team !== this.ball.team) {
                        p.steals++;
                        this.emit('steal', 'INTERCEPTION', p.id);
                    }
                    this.gain(p);
                    break;
                }
            }
            if (this.owner === null && this.ball.age > 6)
                this.turnover(1 - this.possession, 'CHECK BALL');
        }
    }
    move(p: Player, x: number, y: number, dash: boolean, dt: number) { if (p.shooting || p.release || p.action === 'fall') {
        p.vx *= Math.exp(-dt * 12);
        p.vy *= Math.exp(-dt * 12);
        return;
    } if (p.duration > 0 && MOVES.includes(p.action as typeof MOVES[number]) && p.actionTime < .3)
        return; const len = Math.min(1, Math.hypot(x, y)), d = norm(x, y); const speed = (3.5 + p.stats.Speed * .025) * this.t.speed * (dash && p.stamina > 10 ? 1.34 : 1) * (.62 + p.stamina * .0038) * (p.buff > 0 && ['jay', 'ghost'].includes(p.character) ? 1.25 : 1); const turning = p.vx * d.x + p.vy * d.y < 0; const acceleration = len ? (turning ? this.t.turnSpeed * (.5 + p.stats.Agility / 100) : this.t.acceleration * (.6 + p.stats.Acceleration / 200)) : this.t.deceleration; const k = Math.min(1, dt * acceleration); p.vx += (d.x * len * speed - p.vx) * k; p.vy += (d.y * len * speed - p.vy) * k; }
    separate() { for (let i = 0; i < this.players.length; i++)
        for (let j = i + 1; j < this.players.length; j++) {
            const a = this.players[i], b = this.players[j], d = distance(a, b);
            if (d < .7 && a.z < .5 && b.z < .5) {
                const n = d > .001 ? norm(a.x - b.x, a.y - b.y) : { x: 1, y: 0 };
                const mass = a.stats.Strength / (a.stats.Strength + b.stats.Strength);
                const push = (.7 - d) * .55;
                a.x += n.x * push * (1 - mass);
                a.y += n.y * push * (1 - mass);
                b.x -= n.x * push * mass;
                b.y -= n.y * push * mass;
            }
        } }
}
