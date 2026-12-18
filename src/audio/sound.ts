export class Sound {
    context?: AudioContext;
    volume?: GainNode;
    enabled = true;
    music = true;
    beat = 0;
    timer?: number;
    noise?: AudioBuffer;
    unlock() { if (!this.context) {
        this.context = new AudioContext();
        this.volume = this.context.createGain();
        this.volume.gain.value = .28;
        this.volume.connect(this.context.destination);
        this.noise = this.context.createBuffer(1, this.context.sampleRate * .6, this.context.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < d.length; i++)
            d[i] = Math.random() * 2 - 1;
    } if (this.context.state === 'suspended')
        void this.context.resume(); if (!this.timer)
        this.timer = window.setInterval(() => this.tick(), 180); }
    tone(f: number, len: number, type: OscillatorType = 'sine', vol = .4, end = f) { if (!this.context || !this.enabled || !this.volume)
        return; const c = this.context, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.volume); o.start(t); o.stop(t + len); }
    hiss(len = .1, vol = .15, f = 1600) { if (!this.context || !this.enabled || !this.noise || !this.volume)
        return; const c = this.context, s = c.createBufferSource(), g = c.createGain(), filter = c.createBiquadFilter(); s.buffer = this.noise; filter.type = 'bandpass'; filter.frequency.value = f; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + len); s.connect(filter); filter.connect(g); g.connect(this.volume); s.start(); s.stop(c.currentTime + len); }
    play(type: string, value = 1) { if (type === 'bounce') {
        this.tone(170, .11, 'sine', Math.min(.5, .12 + value * .04), 48);
        this.hiss(.035, .13, 700);
    }
    else if (type === 'rim' || type === 'board') {
        this.tone(type === 'rim' ? 390 : 120, .25, 'triangle', .4, 100);
        this.hiss(.09, .2, 900);
    }
    else if (type === 'dunk' || type === 'block') {
        this.tone(100, .35, 'sine', 1, 28);
        this.hiss(.35, .6, 650);
        this.tone(450, .3, 'triangle', .13, 80);
    }
    else if (type === 'score') {
        this.hiss(.3, .6, 3200);
        [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, .3, 'sine', .3), i * 80));
    }
    else if (type === 'shot' || type === 'pass') {
        this.hiss(.11, .15, 2200);
    }
    else if (type === 'steal' || type === 'move' || type === 'ankle') {
        this.tone(740, .11, 'triangle', .12, 1100);
        this.hiss(.1, .15, 2400);
    }
    else if (type === 'start' || type === 'whistle') {
        this.tone(1600, .18, 'sine', .14, 1650);
    }
    else if (type === 'end') {
        this.tone(155, .6, 'sawtooth', .22, 145);
    }
    else if (type === 'special') {
        [220, 330, 440, 880].forEach((f, i) => setTimeout(() => this.tone(f, .25, 'sawtooth', .1), i * 75));
    }
    else
        this.tone(420, .06, 'sine', .1, 620); }
    tick() { if (!this.music || document.hidden)
        return; const b = this.beat++ % 32; if (b % 4 === 0)
        this.tone(100, .18, 'sine', .24, 35); if (b % 8 === 4)
        this.hiss(.12, .13, 1800); if (b % 2 === 0)
        this.hiss(.035, .04, 7500); if (b % 4 === 2)
        this.tone([55, 55, 65.4, 73.4][Math.floor(b / 8)], .28, 'triangle', .1); }
}
