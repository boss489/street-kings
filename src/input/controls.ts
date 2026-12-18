import type { Match } from '../core/match.ts';
export class Controls {
    match?: Match;
    keys = new Set<string>();
    x = 0;
    y = 0;
    dash = false;
    pause: () => void;
    wake: () => void;
    joyId: number | null = null;
    origin = { x: 0, y: 0 };
    passTime = 0;
    buffer?: {
        code: string;
        expires: number;
    };
    constructor(pause: () => void, wake: () => void) { this.pause = pause; this.wake = wake; window.addEventListener('keydown', e => { if (e.target instanceof HTMLElement && e.target.matches('input,select,textarea'))
        return; if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'ShiftLeft', 'ShiftRight', 'Escape'].includes(e.code)) {
        e.preventDefault();
        if (!this.keys.has(e.code)) {
            this.wake();
            if (e.code === 'Escape')
                this.pause();
            else
                this.press(e.code);
        }
        this.keys.add(e.code);
    } }); window.addEventListener('keyup', e => { this.keys.delete(e.code); this.release(e.code); }); window.addEventListener('blur', () => this.reset()); document.addEventListener('visibilitychange', () => { if (document.hidden)
        this.reset(); }); }
    press(code: string) { const m = this.match; if (!m)
        return; if (['KeyJ', 'KeyL'].includes(code) && m.controlled.cooldown > 0 && m.controlled.cooldown < .12) {
        this.buffer = { code, expires: performance.now() + 120 };
        return;
    } if (code === 'KeyJ')
        m.beginShoot(); if (code === 'KeyK')
        this.passTime = performance.now(); if (code === 'KeyL')
        m.skill(); if (code === 'Space')
        m.special(); }
    release(code: string) { if (this.buffer?.code === code)
        this.buffer = undefined; if (code === 'KeyJ')
        this.match?.releaseShoot(); if (code === 'KeyK')
        this.match?.pass(undefined, performance.now() - this.passTime > 350); }
    bind(root: HTMLElement) {
        const zone = root.querySelector<HTMLElement>('#joystick');
        const nub = root.querySelector<HTMLElement>('#stick');
        if (zone && nub) {
            zone.onpointerdown = e => { e.preventDefault(); this.wake(); if (this.joyId !== null)
                return; this.joyId = e.pointerId; zone.setPointerCapture(e.pointerId); const r = zone.getBoundingClientRect(); this.origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; this.moveJoy(e, nub); };
            zone.onpointermove = e => { if (e.pointerId === this.joyId)
                this.moveJoy(e, nub); };
            const stop = (e: PointerEvent) => { if (e.pointerId !== this.joyId)
                return; this.joyId = null; this.x = this.y = 0; nub.style.transform = 'translate(-50%,-50%)'; };
            zone.onpointerup = stop;
            zone.onpointercancel = stop;
            zone.onlostpointercapture = stop;
        }
        for (const button of root.querySelectorAll<HTMLElement>('[data-control]')) {
            const code = button.dataset.control!;
            button.onpointerdown = e => { e.preventDefault(); this.wake(); button.setPointerCapture(e.pointerId); button.classList.add('pressed'); if (code === 'ShiftLeft')
                this.dash = true;
            else
                this.press(code); };
            const up = () => { button.classList.remove('pressed'); if (code === 'ShiftLeft')
                this.dash = false;
            else
                this.release(code); };
            button.onpointerup = up;
            button.onpointercancel = () => { button.classList.remove('pressed'); if (code === 'ShiftLeft')
                this.dash = false; if (code === 'KeyJ')
                this.cancelShoot(); };
            button.onlostpointercapture = () => button.classList.remove('pressed');
        }
    }
    moveJoy(e: PointerEvent, nub: HTMLElement) { const dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y, len = Math.hypot(dx, dy), radius = Math.min(42, window.innerHeight * .095), k = Math.min(1, radius / (len || 1)); this.x = dx * k / radius; this.y = dy * k / radius; nub.style.transform = `translate(calc(-50% + ${dx * k}px),calc(-50% + ${dy * k}px))`; }
    update() { if (this.buffer) {
        if (performance.now() > this.buffer.expires)
            this.buffer = undefined;
        else if (this.match && this.match.controlled.cooldown <= 0) {
            const code = this.buffer.code;
            this.buffer = undefined;
            this.press(code);
        }
    } if (this.match)
        this.match.input = { x: this.x + (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0), y: this.y + (this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('KeyW') ? 1 : 0), dash: this.dash || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') }; }
    cancelShoot() { const m = this.match; if (m?.controlled.shooting) {
        const p = m.controlled;
        p.shooting = false;
        p.charge = 0;
        m.action(p, 'idle', 0);
        m.ball.state = 'Dribbling';
        m.ball.vz = -3;
    } }
    reset() { this.buffer = undefined; this.keys.clear(); this.x = this.y = 0; this.dash = false; this.joyId = null; this.cancelShoot(); this.update(); }
}
