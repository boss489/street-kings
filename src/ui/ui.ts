import { CHARACTERS, character, REGIONS, MODES, EQUIPMENT, STAT_KEYS, ACTIONS, TUNING_LABELS, TUNING_LIMITS, DEFAULT_TUNING, type Mode, type Action, type Stat, type Tuning } from '../config/data.ts';
import { saveProfile, storageWarning, statsFor, validateProfile, validateTuning, type Profile } from '../storage/profile.ts';
import type { GameScene } from '../scenes/game-scene.ts';
import type { Match } from '../core/match.ts';
import { icon } from './icons.ts';
import { mission, BOSS_RECRUITS } from '../progression/rewards.ts';
const asset = (s: string) => import.meta.env.BASE_URL + 'assets/' + s;
const btn = (action: string, text: string, ico = '', cls = '') => `<button class="${cls}" data-action="${action}">${ico ? icon(ico) : ''}<span>${text}</span></button>`;
const portrait = (id: string) => `<img class="portrait" alt="${character(id).name}" src="${asset(`players/${id}-portrait.svg`)}">`;
export class UI {
    root: HTMLElement;
    scene: GameScene;
    profile: Profile;
    page = 'home';
    selected = 'jay';
    toastTimer = 0;
    hudTime = 0;
    lastOffense?: boolean;
    practiceOpponents = false;
    lastMode: Mode = 'quick';
    streak = 0;
    currentResult?: Match;
    constructor(root: HTMLElement, scene: GameScene, profile: Profile) { this.root = root; this.scene = scene; this.profile = profile; scene.ui = this; scene.profile = profile; this.selected = profile.team[0]; root.addEventListener('click', e => { const button = (e.target as HTMLElement).closest<HTMLElement>('[data-action]'); if (button && !button.hasAttribute('disabled')) {
        scene.soundFX.unlock();
        scene.soundFX.play('click');
        this.handle(button.dataset.action!);
    } }); this.home(); }
    async save() { await saveProfile(this.profile); if (storageWarning)
        this.toast(storageWarning); }
    header(section = '') { return `<header><button class="brand" data-action="home">${icon('crown')}<span>STREET<span class="brand-light">KINGS</span></span></button>${section ? `<div class="breadcrumb">SUNSET LEAGUE <span>/</span> ${section}</div>` : '<span class="edition">THE COURT IS YOURS.</span>'}<div class="wallet">${icon('coin')}<b>${this.profile.credits.toLocaleString()}</b><span>CR</span></div>${btn('settings', '설정', 'settings', 'icon-button')}</header>`; }
    shell(page: string, title: string, sub: string, body: string) { this.page = page; this.scene.show(page); this.root.innerHTML = `<div class="screen subpage ${page}">${this.header(title)}<div class="page-title">${btn('home', '돌아가기', 'back', 'back-button')}<div><p class="eyebrow">${sub}</p><h1>${title}</h1></div></div>${body}<div id="toast" role="status"></div></div>`; }
    home() { this.page = 'home'; this.scene.show('home'); this.root.innerHTML = `<div class="screen home">${this.header()}<div class="hero-shade"></div><div class="hero-copy"><p class="eyebrow"><span class="live-dot"></span> SUNSET PARK · SEOUL STREET LEAGUE</p><h1>OWN<br>THE <em>COURT.</em></h1><p class="hero-description">해가 지면, 우리의 경기가 시작된다.<br>팀을 만들고 당신만의 플레이를 보여줘.</p><div class="hero-actions">${btn('start:quick', '코트 입장', 'play', 'primary large')}${btn('modes', '다른 경기', 'ball', 'secondary large')}</div><div class="game-meta"><span>2 ON 2</span><i></i><span>3 MINUTES</span><i></i><span>11 POINTS TO WIN</span></div></div><img class="hero-player" src="${asset('jay-keyart.png')}" alt="농구공을 드리블하는 JAY"><div class="hero-tag"><span>THE PLAYMAKER</span><strong>JAY <small>03</small></strong><p>PG · LIGHTNING DRIVE</p></div><div class="home-bottom"><div class="chapter-card" data-action="story" role="button" tabindex="0"><span class="chapter-num">${String(Math.min(10, Math.floor(this.profile.stage / 5) + 1)).padStart(2, '0')}</span><div><p>STREET TO LEGEND</p><strong>${REGIONS[Math.min(9, Math.floor(this.profile.stage / 5))][1]}</strong><small>스토리 모드 · ${Math.min(50, this.profile.stage)}/50 경기</small></div>${icon('map')}</div><nav class="home-nav">${btn('roster', '내 선수', 'team')}${btn('team', '팀 관리', 'shield')}${btn('recruit', '선수 영입', 'bolt')}${btn('shop', '상점', 'shop')}${btn('start:practice', '훈련장', 'ball')}${btn('achievements', '업적', 'cup')}</nav></div><footer><span>WASD 이동 · J 슛 · K 패스 · L 개인기</span><button data-action="lab">ANIMATION LAB</button><button data-action="tuning">개발자 설정</button><span class="version">VOL. 01 / SUNSET EDITION</span></footer><div id="toast" role="status"></div></div>`; this.root.querySelector('.chapter-card')?.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter')
        this.story(); }); if (storageWarning)
        this.toast(storageWarning); }
    modes() { this.shell('modes', '경기 선택', 'FIND YOUR GAME', `<main class="mode-grid">${MODES.map(([id, title, sub], i) => `<button class="mode-card" data-action="start:${id}"><span class="mode-icon">${icon(['team', 'bolt', 'ball', 'crown', 'cup', 'lab'][i])}</span><small>${['STREET MATCH', 'ONE ON ONE', 'BEYOND THE ARC', 'ABOVE THE RIM', 'WIN STREAK', 'FIND YOUR RHYTHM'][i]}</small><h2>${title}</h2><p>${sub}</p><span class="mode-enter">PLAY</span></button>`).join('')}</main><div class="mode-settings"><label>난이도 <select id="difficulty">${['EASY', 'NORMAL', 'HARD', 'EXPERT'].map((s, i) => `<option value="${i}" ${i === this.profile.settings.difficulty ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label><input type="checkbox" id="practice-opponents" ${this.practiceOpponents ? 'checked' : ''}> 연습 상대 선수</label></div>`); this.root.querySelector('#difficulty')?.addEventListener('change', e => { this.profile.settings.difficulty = Number((e.target as HTMLSelectElement).value); void this.save(); }); this.root.querySelector('#practice-opponents')?.addEventListener('change', e => { this.practiceOpponents = (e.target as HTMLInputElement).checked; }); }
    start(mode: Mode) { this.page = 'match'; this.lastMode = mode; this.currentResult = undefined; this.lastOffense = undefined; this.scene.start(this.profile, { mode, difficulty: mode === 'story' ? Math.min(3, Math.floor(this.profile.stage / 15)) : mode === 'streak' ? Math.min(3, Math.floor(this.streak / 2)) : this.profile.settings.difficulty, stage: mode === 'story' ? this.profile.stage : 0, practiceOpponents: this.practiceOpponents, streak: this.streak }); this.matchHUD(); }
    matchHUD() { this.root.innerHTML = `<div class="match-ui"><div class="player-hud"><div id="hud-portrait">${portrait(this.profile.team[0])}</div><div><div class="player-name"><b id="hud-name">JAY</b><span id="hud-pos">PG</span></div><div class="bar stamina"><i id="hud-stamina"></i></div><div class="bar special"><i id="hud-special"></i></div></div></div><div class="scoreboard"><div class="team-score"><small>STREET KINGS</small><b id="our-score">00</b></div><div class="match-clock"><span id="clock">3:00</span><small id="match-type">FIRST TO 11</small><div class="shot-clock"><span>SHOT CLOCK</span><b id="shot-clock">14</b></div></div><div class="team-score away"><small>RIVAL CREW</small><b id="their-score">00</b></div></div><div class="match-tools">${btn('pause', '일시정지', 'pause', 'icon-button')}${btn('help', '조작법', '', 'help-button')}${btn('livetune', '실시간 설정', 'settings', 'icon-button')}</div><div id="event-banner" aria-live="polite"></div><div id="possession-tip"></div><div id="joystick" aria-label="이동 조이스틱"><div class="joy-ring"></div><div id="stick"></div><small>MOVE</small></div><div class="action-controls"><button class="control special-control" data-control="Space" aria-label="필살기">${icon('bolt')}<b>S</b><small>필살기</small></button><button class="control dash-control" data-control="ShiftLeft" aria-label="대시">${icon('bolt')}<b>D</b><small id="dash-label">대시</small></button><button class="control skill-control" data-control="KeyL" aria-label="개인기 또는 스틸">${icon('bolt')}<b>C</b><small id="skill-label">개인기</small></button><button class="control pass-control" data-control="KeyK" aria-label="패스 또는 선수 전환">${icon('pass')}<b>B</b><small id="pass-label">패스</small></button><button class="control shoot-control" data-control="KeyJ" aria-label="슛 또는 블록">${icon('ball')}<b>A</b><small id="shoot-label">슛</small></button></div><div class="match-caption"><b id="court-name">SUNSET PARK</b><span id="court-mode">2 ON 2 / STREET LEAGUE</span></div><div id="toast" role="status"></div><div id="overlay"></div></div>`; this.scene.controls.match = this.scene.match; this.scene.controls.bind(this.root); }
    updateHUD(m: Match) {
        if (this.page !== 'match')
            return;
        const p = m.controlled, c = character(p.character);
        const set = (id: string, value: string) => { const el = document.getElementById(id); if (el && el.textContent !== value)
            el.textContent = value; };
        set('hud-name', c.name);
        set('hud-pos', c.position);
        set('court-name', REGIONS[this.scene.courtIndex][0]);
        set('court-mode', m.options.mode==='duel'?'1 ON 1 / STREET LEAGUE':m.options.mode==='practice'?'FREE PRACTICE':m.options.mode==='three'?'3 POINT CONTEST':m.options.mode==='dunk'?'DUNK CONTEST':'2 ON 2 / STREET LEAGUE');
        set('our-score', String(m.score[0]).padStart(2, '0'));
        set('their-score', String(m.score[1]).padStart(2, '0'));
        set('clock', m.time === Infinity ? (m.overtime ? 'OT' : '연습') : `${Math.floor(m.time / 60)}:${String(Math.ceil(m.time % 60)).padStart(2, '0')}`);
        set('shot-clock', String(Math.max(0, Math.ceil(m.shotClock))).padStart(2, '0'));
        set('match-type', m.options.mode === 'three' ? '3 POINT CONTEST' : m.options.mode === 'dunk' ? `STYLE ${m.contestScore}` : m.overtime ? 'GOLDEN BASKET' : 'FIRST TO 11');
        set('possession-tip', mission(m).title ? mission(m).title + ' · ' + mission(m).progress + '/' + mission(m).target : m.phase === 'check' ? 'CHECK BALL · 준비' : m.clear ? '3점 라인 밖으로 공을 가져가세요' : m.owner === m.control ? '슛 버튼을 누르고 초록 구간에서 놓으세요' : m.offense ? '빈 공간으로 이동하세요' : '골대와 공격자 사이를 지키세요');
        const a = document.getElementById('hud-stamina'), b = document.getElementById('hud-special');
        if (a)
            a.style.width = p.stamina + '%';
        if (b)
            b.style.width = p.special + '%';
        const sp = this.root.querySelector('.special-control');
        sp?.classList.toggle('ready', p.special >= 100);
        const img = document.querySelector<HTMLImageElement>('#hud-portrait img');
        if (img && img.alt !== c.name) {
            img.src = asset(`players/${p.character}-portrait.svg`);
            img.alt = c.name;
        }
        if (this.lastOffense !== m.offense) {
            this.lastOffense = m.offense;
            set('shoot-label', m.offense ? '슛' : '블록');
            set('pass-label', m.offense ? '패스' : '선수 전환');
            set('skill-label', m.offense ? '개인기' : '스틸');
            set('dash-label', m.offense ? '대시' : '밀착 수비');
            this.root.querySelector('.shoot-control')?.classList.toggle('defense', !m.offense);
        }
    }
    notify(text: string, type: string) { if (type === 'move' && this.scene.match?.controlled.id !== this.scene.match?.owner)
        return; const banner = document.getElementById('event-banner'); if (!banner)
        return; banner.textContent = text; banner.className = 'show ' + type; clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => banner.classList.remove('show'), type === 'special' ? 1800 : 1100); }
    toast(text: string) { let t = document.getElementById('toast'); if (!t) {
        t = document.createElement('div');
        t.id = 'toast';
        this.root.append(t);
    } t.textContent = text; t.classList.add('visible'); setTimeout(() => t?.classList.remove('visible'), 2600); }
    pause() { if (this.page !== 'match')
        return; const s = this.scene, m = s.match; if (!m || m.phase === 'over')
        return; if (s.paused) {
        this.resume();
        return;
    } s.paused = true; s.controls.reset(); s.controls.match = undefined; this.overlay(`<p class="eyebrow">TAKE A BREATHER</p><h1>TIME OUT.</h1><p>코트는 잠깐 쉬어도 괜찮아.</p><div class="modal-actions">${btn('resume', '경기 계속', 'play', 'primary')}${btn('restart', '다시 시작', 'ball', 'secondary')}${btn('help', '조작 방법', '', 'secondary')}${btn('home', '메인 화면', '', 'text-button')}</div>`); }
    resume() { this.scene.paused = false; this.scene.accumulator = 0; document.getElementById('overlay')!.innerHTML = ''; this.scene.controls.match = this.scene.match; }
    overlay(html: string) { let el = document.getElementById('overlay'); if (!el) {
        el = document.createElement('div');
        el.id = 'overlay';
        this.root.append(el);
    } el.innerHTML = `<div class="modal-backdrop"><section class="modal">${html}</section></div>`; }
    help() { if (this.page === 'match') {
        this.scene.paused = true;
        this.scene.controls.reset();
    } this.overlay(`<p class="eyebrow">MAKE YOUR MOVE</p><h2>손끝에서 시작되는 플레이</h2><div class="help-grid"><p><kbd>W A S D</kbd> 이동 · 왼쪽 조이스틱</p><p><kbd>J / A</kbd> 누르고 초록 구간에서 놓기 · 슛</p><p><kbd>K / B</kbd> 패스 · 수비 시 선수 전환</p><p><kbd>L / C</kbd> 개인기 · 수비 시 스틸</p><p><kbd>SHIFT / D</kbd> 대시 · 수비 시 밀착</p><p><kbd>SPACE / S</kbd> 게이지 100%에서 필살기</p></div><p class="muted">골대 근처 대시 + 슛: 덩크 / 뒤로 이동 + 개인기: 스텝백<br>짧게 슛: 페이크 / 패스 길게: 앨리웁 패스<br>수비에서 공을 얻으면 3점 라인 밖으로 클리어하세요.</p>${btn(this.page === 'match' ? 'resume' : 'home', '알겠어요', '', 'primary')}`); }
    result(m: Match) { if (m.resultSettled)
        return; m.resultSettled = true; this.currentResult = m; this.scene.paused = true; this.scene.controls.reset(); const objective = mission(m), won = (m.score[0] > m.score[1] || m.isolated) && objective.complete; const friendly = m.players.filter(p => p.team === 0); const assists = friendly.reduce((n, p) => n + p.assists, 0), blocks = friendly.reduce((n, p) => n + p.blocks, 0), rebounds = friendly.reduce((n, p) => n + p.rebounds, 0), steals = friendly.reduce((n, p) => n + p.steals, 0); const first = this.profile.wins === 0 && won ? 100 : 0; const reward = (won ? 120 : 55) + m.score[0] * 5 + assists * 8 + blocks * 10 + rebounds * 5 + steals * 8 + first + (won ? this.streak * 20 : 0); this.profile.credits += reward; if (won)
        this.profile.wins++;
    else
        this.profile.losses++; if (this.lastMode === 'streak') {
        this.streak = won ? this.streak + 1 : 0;
        this.profile.bestStreak = Math.max(this.profile.bestStreak, this.streak);
    } if (won && this.lastMode === 'story') {
        if (this.profile.stage % 5 === 4) {
            const recruit = BOSS_RECRUITS[Math.min(9, Math.floor(this.profile.stage / 5))];
            if (!this.profile.owned.includes(recruit))
                this.profile.owned.push(recruit);
        }
        this.profile.stage = Math.min(50, this.profile.stage + 1);
    } for (const id of this.profile.team) {
        this.profile.xp[id] = (this.profile.xp[id] ?? 0) + (won ? 100 : 50) + m.score[0] * 5;
        this.profile.levels[id] = Math.min(20, Math.floor(this.profile.xp[id] / 200) + 1);
    } void this.save(); this.overlay(`<p class="eyebrow">${this.lastMode === 'three' ? 'BEYOND THE ARC' : this.lastMode === 'dunk' ? 'ABOVE THE RIM' : 'SUNSET STREET LEAGUE'}</p><h1 class="result-title">${won ? 'COURT<br>CONQUERED.' : 'RUN IT<br>BACK.'}</h1><div class="result-score"><b>${m.score[0]}</b><span>:</span><b>${m.score[1]}</b></div><p>${won ? '코트가 당신의 이름을 기억할 거예요.' : objective.title && !objective.complete ? '미션 미완료 · ' + objective.title : '다음 플레이는 더 강하게.'}</p><div class="result-stats"><span><b>${assists}</b>어시스트</span><span><b>${blocks}</b>블록</span><span><b>${rebounds}</b>리바운드</span><span><b>${steals}</b>스틸</span></div><div class="reward">${icon('coin')} +${reward} CR <small>경기 보상${first ? ' · 첫 승 보너스' : ''}</small></div>${this.lastMode === 'dunk' ? `<p>스타일 점수 ${m.contestScore}</p>` : ''}<div class="modal-actions inline">${btn('restart', this.lastMode === 'story' && won ? '다음 경기' : '다시 한 경기', 'play', 'primary')}${btn('home', '로비로', '', 'secondary')}</div>`); }
    roster(kind = 'roster') { const selected = character(this.selected), stats = statsFor(this.profile, this.selected), owned = this.profile.owned.includes(selected.id); this.scene.lab.character = selected.id; this.shell(kind, kind === 'recruit' ? '선수 영입' : kind === 'team' ? '팀 관리' : '내 선수', kind === 'recruit' ? 'BUILD YOUR CREW' : 'THE PEOPLE OF THE COURT', `<main class="roster-layout"><div class="player-list">${CHARACTERS.map(c => `<button class="player-row ${c.id === this.selected ? 'active' : ''}" data-action="select:${c.id}">${portrait(c.id)}<div><strong>${c.name}</strong><span>${c.position} · ${c.height}cm</span></div><small>${this.profile.team.includes(c.id) ? 'STARTER' : this.profile.owned.includes(c.id) ? 'OWNED' : c.cost + ' CR'}</small></button>`).join('')}</div><div class="player-detail"><p class="eyebrow">${selected.position} / ${selected.height} CM</p><h2 style="color:${selected.color}">${selected.name}<span>${selected.number}</span></h2><p>${selected.bio}</p><div class="signature">${icon('bolt')}<div><small>SIGNATURE SKILL</small><b>${selected.skill}</b></div></div><p class="level">LV. ${this.profile.levels[selected.id] ?? 1} <span>${this.profile.xp[selected.id] ?? 0} XP</span></p><div class="stats">${(['Speed', 'Dribble', 'ThreePoint', 'Dunk', 'Defense', 'Rebound'] as Stat[]).map(k => `<div><span>${k}</span><i style="--stat:${stats[k]}%;--color:${selected.color}"></i><b>${stats[k]}</b></div>`).join('')}</div><div class="roster-actions">${owned ? `${btn('teamset:0', '주전으로 선택', 'check', 'primary')}${btn('teamset:1', '동료로 선택', 'team', 'secondary')}${btn('train', '능력치 훈련', '', 'secondary')}` : btn('buyplayer:' + selected.id, `${selected.cost} CR · 영입하기`, 'coin', 'primary')}${btn('preview', '애니메이션 보기', 'play', 'text-button')}</div></div><div class="roster-preview"><span class="vertical-label">${selected.name} / STREET KINGS</span>${kind === 'recruit' ? `<img class="recruit-portrait" src="${asset(`players/${selected.id}-portrait.svg`)}" alt="${selected.name}">` : ''}</div></main>`); }
    train() { const p = this.profile, c = character(this.selected); if (!p.owned.includes(c.id))
        return; const stats = statsFor(p, c.id); this.overlay(`<p class="eyebrow">PLAYER DEVELOPMENT</p><h2>${c.name} · 능력치 훈련</h2><p>1 포인트당 80 CR · 선수 기본 능력 +15 한도</p><div class="training-stats">${STAT_KEYS.map(k => `<button data-action="upgrade:${k}" ${stats[k] >= Math.min(99, c.stats[k] + 15) ? 'disabled' : ''}><span>${k}</span><b>${stats[k]}</b><small>+1 / 80 CR</small></button>`).join('')}</div>${btn('roster', '완료', '', 'primary')}`); }
    story() { const region = Math.min(9, Math.floor(this.profile.stage / 5)); this.shell('story', '스트리트에서 전설로', 'STREET TO LEGEND', `<main class="story-layout"><div class="story-intro"><p class="eyebrow">CHAPTER ${String(region + 1).padStart(2, '0')}</p><h2>${REGIONS[region][0]}</h2><p>${REGIONS[region][2]}</p><div class="story-progress"><i style="width:${this.profile.stage / 50 * 100}%"></i></div><p>${this.profile.stage} / 50 경기 완료</p>${btn('start:story', this.profile.stage >= 50 ? '챔피언십 다시 도전' : '다음 경기 시작', 'play', 'primary large')}<p class="muted">3번의 일반 경기 · 특수 도전 · 보스팀<br>보스 승리 후 다음 지역이 열립니다.</p></div><div class="regions">${REGIONS.map((r, i) => `<div class="region ${i === region ? 'current' : ''} ${i > region ? 'locked' : ''}"><span>${String(i + 1).padStart(2, '0')}</span><div><b>${r[0]}</b><small>${r[1]}</small><div class="stages">${Array.from({ length: 5 }, (_, j) => `<i class="${i * 5 + j < this.profile.stage ? 'complete' : ''}">${j === 4 ? icon('crown') : i * 5 + j < this.profile.stage ? icon('check') : j === 3 ? 'M' : j + 1}</i>`).join('')}</div></div>${i > region ? icon('lock') : icon('ball')}</div>`).join('')}</div></main>`); }
    shop() { this.shell('shop', '코트 위의 스타일', 'LOOK GOOD. PLAY GREAT.', `<main class="shop-grid">${EQUIPMENT.map(e => `<article class="shop-card"><div class="item-art" style="--item:${e.color}">${icon(e.id === 'ball' ? 'ball' : e.id === 'jersey' ? 'team' : e.id === 'shoes' ? 'bolt' : 'shield')}</div><small>STREET ESSENTIALS</small><h2>${e.name}</h2><p>${this.profile.equipment.includes(e.id) ? '보유 중 · 팀 선수 외형 적용' : e.price + ' CR'}</p>${btn((this.profile.equipment.includes(e.id) ? 'equip:' : 'buy:') + e.id, this.profile.equipped.includes(e.id) ? '장착 해제' : this.profile.equipment.includes(e.id) ? '장착하기' : '구매하기', this.profile.equipped.includes(e.id) ? 'check' : 'shop', this.profile.equipped.includes(e.id) ? 'secondary' : 'primary')}</article>`).join('')}</main>`); }
    achievements() { const goals = [['FIRST BLOOD', '첫 승리', this.profile.wins, 1], ['STREET REGULAR', '10번의 승리', this.profile.wins, 10], ['THE COLLECTOR', '8명의 선수 영입', this.profile.owned.length, 8], ['UNSTOPPABLE', '5연승 달성', this.profile.bestStreak, 5], ['WORLD KING', '스토리 50경기 완료', this.profile.stage, 50], ['FRESH FIT', '장비 7개 수집', this.profile.equipment.length, 7]]; this.shell('achievements', '코트의 기록', 'LEAVE YOUR LEGACY', `<main class="achievement-grid">${goals.map(([name, sub, n, max]) => `<article class="achievement ${Number(n) >= Number(max) ? 'unlocked' : ''}">${icon(Number(n) >= Number(max) ? 'cup' : 'lock')}<small>${name}</small><h2>${sub}</h2><p>${Math.min(Number(n), Number(max))} / ${max}</p><div class="story-progress"><i style="width:${Math.min(100, Number(n) / Number(max) * 100)}%"></i></div></article>`).join('')}</main>`); }
    settings() { this.shell('settings', '게임 설정', 'YOUR GAME. YOUR RULES.', `<main class="settings-panel">${([['sound', '효과음'], ['music', '배경 음악'], ['fixed', '특정 선수 고정 조작'], ['reducedMotion', '카메라 진동 줄이기']] as const).map(([key, label]) => `<label class="setting-row"><span>${label}</span><input type="checkbox" data-setting="${key}" ${this.profile.settings[key] ? 'checked' : ''}></label>`).join('')}<label class="setting-row"><span>AI 난이도</span><select id="settings-difficulty">${['EASY', 'NORMAL', 'HARD', 'EXPERT'].map((v, i) => `<option value="${i}" ${i === this.profile.settings.difficulty ? 'selected' : ''}>${v}</option>`).join('')}</select></label><div class="settings-links">${btn('help', '조작 방법', 'ball', 'secondary')}${btn('lab', 'Animation Lab', 'lab', 'secondary')}${btn('tuning', '개발자 설정', 'settings', 'secondary')}${btn('export', '진행 상황 내보내기', '', 'secondary')}<label class="button secondary">진행 상황 불러오기<input type="file" id="import-save" accept="application/json" hidden></label></div><p class="muted">진행 상황은 이 브라우저에 자동 저장됩니다.<br>다른 기기로 옮기거나 브라우저 데이터를 지우기 전에 내보내기 해주세요.</p><p id="save-status" role="status">${storageWarning || '자동 저장 사용 중 · IndexedDB'}</p></main>`); this.root.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(el => el.onchange = () => { const key = el.dataset.setting as 'sound' | 'music' | 'fixed' | 'reducedMotion'; this.profile.settings[key] = el.checked; void this.save(); }); this.root.querySelector<HTMLSelectElement>('#settings-difficulty')!.onchange = e => { this.profile.settings.difficulty = Number((e.target as HTMLSelectElement).value); void this.save(); }; this.root.querySelector<HTMLInputElement>('#import-save')!.onchange = async (e) => { try {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file)
            return;
        if (file.size > 100000)
            throw Error();
        const value = JSON.parse(await file.text());
        if (value.version !== 1 || !Array.isArray(value.owned))
            throw Error();
        this.profile = validateProfile(value);
        this.scene.profile = this.profile;
        await this.save();
        this.settings();
        this.toast('진행 상황을 불러왔습니다.');
    }
    catch {
        this.toast('올바른 STREET KINGS 저장 파일이 아닙니다.');
    } }; }
    lab() { this.scene.lab.character = this.selected; this.shell('lab', 'Animation Lab', 'MOTION STUDY / FRAME BY FRAME', `<aside class="lab-panel"><label>선수<select id="lab-character">${CHARACTERS.map(c => `<option value="${c.id}" ${c.id === this.selected ? 'selected' : ''}>${c.name} · ${c.position}</option>`).join('')}</select></label><label>애니메이션<select id="lab-action">${ACTIONS.map(a => `<option ${a === this.scene.lab.action ? 'selected' : ''}>${a}</option>`).join('')}</select></label><label>방향<select id="lab-direction">${['정면', '우측', '우상', '후면', '좌상', '좌측', '좌하', '우하'].map((s, i) => `<option value="${i}">${s}</option>`).join('')}</select></label><label>재생 속도<select id="lab-speed">${[.1, .25, .5, 1, 1.5, 2].map(n => `<option value="${n}" ${n === this.scene.lab.speed ? 'selected' : ''}>${n} ×</option>`).join('')}</select></label><div class="lab-play">${btn('labplay', '재생 / 정지', 'play', 'secondary')}${btn('labstep', '1 프레임', '', 'secondary')}</div>${(['loop', 'debug', 'trails', 'collision'] as const).map((key, i) => `<label class="check-row"><input type="checkbox" id="lab-${key}" ${this.scene.lab[key] ? 'checked' : ''}> ${['반복 재생', '관절 · 손 · 발 접지', '공 이동 궤적', '충돌 영역'][i]}</label>`).join('')}<p id="lab-meter"></p><p class="muted">IK · 20개 관절 + 분절 텍스처<br>상체 / 하체 독립 포즈 · 보간 블렌딩</p></aside><div class="lab-label"><p>ANATOMY OF THE GAME</p><strong id="lab-action-label">${this.scene.lab.action.toUpperCase()}</strong></div>`); const l = this.scene.lab; this.root.querySelector<HTMLSelectElement>('#lab-character')!.onchange = e => { l.character = (e.target as HTMLSelectElement).value; this.selected = l.character; this.scene.createLabPlayer(); }; this.root.querySelector<HTMLSelectElement>('#lab-action')!.onchange = e => { l.action = (e.target as HTMLSelectElement).value as Action; l.time = 0; this.scene.history = []; document.getElementById('lab-action-label')!.textContent = l.action.toUpperCase(); }; this.root.querySelector<HTMLSelectElement>('#lab-speed')!.onchange = e => l.speed = Number((e.target as HTMLSelectElement).value); this.root.querySelector<HTMLSelectElement>('#lab-direction')!.onchange = e => { const n = Number((e.target as HTMLSelectElement).value); l.direction = n; }; for (const key of ['loop', 'debug', 'trails', 'collision'] as const)
        this.root.querySelector<HTMLInputElement>('#lab-' + key)!.onchange = e => { l[key] = (e.target as HTMLInputElement).checked; }; }
    tuning() { this.shell('tuning', '실시간 게임 설정', 'TUNE THE FEEL', `<main class="tuning-grid">${(Object.keys(DEFAULT_TUNING) as (keyof Tuning)[]).map(k => { const [min, max, step] = TUNING_LIMITS[k]; return `<label><span>${TUNING_LABELS[k]}</span><output id="out-${k}">${this.profile.tuning[k]}</output><input type="range" data-tune="${k}" min="${min}" max="${max}" step="${step}" value="${this.profile.tuning[k]}"></label>`; }).join('')}</main><div class="tuning-actions">${btn('testtune', '설정으로 연습', 'play', 'primary')}${btn('exporttune', 'JSON 내보내기', '', 'secondary')}<label class="button secondary">JSON 불러오기<input id="import-tune" type="file" accept="application/json" hidden></label>${btn('resettune', '기본값', '', 'secondary')}</div>`); this.root.querySelectorAll<HTMLInputElement>('[data-tune]').forEach(el => el.oninput = () => { const k = el.dataset.tune as keyof Tuning; this.profile.tuning[k] = Number(el.value); document.getElementById('out-' + k)!.textContent = el.value; if (this.scene.match)
        this.scene.match.t[k] = Number(el.value); void this.save(); }); this.root.querySelector<HTMLInputElement>('#import-tune')!.onchange = async (e) => { try {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f || f.size > 50000)
            return;
        this.profile.tuning = validateTuning(JSON.parse(await f.text()));
        await this.save();
        this.tuning();
        this.toast('설정을 불러왔습니다.');
    }
    catch {
        this.toast('유효한 JSON 파일을 선택해주세요.');
    } }; }
    liveTuning() { if (document.getElementById('live-tuning')) {
        document.getElementById('live-tuning')?.remove();
        return;
    } const panel = document.createElement('aside'); panel.id = 'live-tuning'; panel.innerHTML = `<div class="tuner-title"><b>LIVE TUNING</b>${btn('closetune', '닫기', 'close', 'icon-button')}</div><p>변경 즉시 현재 경기에 반영됩니다.</p>${(Object.keys(DEFAULT_TUNING) as (keyof Tuning)[]).map(k => { const [min, max, step] = TUNING_LIMITS[k]; return `<label><span>${TUNING_LABELS[k]}</span><output>${this.profile.tuning[k]}</output><input type="range" data-live-tune="${k}" min="${min}" max="${max}" step="${step}" value="${this.profile.tuning[k]}"></label>`; }).join('')}${btn('exporttune', 'JSON 내보내기', '', 'secondary')}`; this.root.append(panel); panel.querySelectorAll<HTMLInputElement>('[data-live-tune]').forEach(el => el.oninput = () => { const k = el.dataset.liveTune as keyof Tuning; this.profile.tuning[k] = Number(el.value); this.scene.match!.t[k] = Number(el.value); el.parentElement!.querySelector('output')!.textContent = el.value; void this.save(); }); }
    download(data: unknown, name: string) { const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    handle(action: string) { const [verb, arg] = action.split(':'); if (verb === 'start') {
        this.start(arg as Mode);
        return;
    } switch (verb) {
        case 'home':
            this.home();
            break;
        case 'modes':
            this.modes();
            break;
        case 'roster':
        case 'team':
        case 'recruit':
            this.roster(verb);
            break;
        case 'select':
            this.selected = arg;
            this.roster(this.page);
            break;
        case 'teamset': {
            const index = Number(arg), old = this.profile.team[index], existing = this.profile.team.indexOf(this.selected);
            if (existing >= 0)
                this.profile.team[existing] = old;
            this.profile.team[index] = this.selected;
            void this.save();
            this.roster(this.page);
            this.toast('팀 편성을 저장했습니다.');
            break;
        }
        case 'buyplayer': {
            const c = character(arg);
            if (this.profile.owned.includes(c.id))
                break;
            if (this.profile.credits < c.cost) {
                this.toast('크레딧이 부족합니다. 경기에 도전해보세요.');
                break;
            }
            this.profile.credits -= c.cost;
            this.profile.owned.push(c.id);
            void this.save();
            this.roster('recruit');
            this.toast(`${c.name} 선수가 합류했습니다.`);
            break;
        }
        case 'train':
            this.train();
            break;
        case 'upgrade': {
            const stat = arg as Stat, c = character(this.selected);
            if (!STAT_KEYS.includes(stat) || !this.profile.owned.includes(c.id))
                break;
            if (this.profile.credits < 80) {
                this.toast('80 CR이 필요합니다.');
                break;
            }
            const n = this.profile.upgrades[c.id]?.[stat] ?? 0;
            if (c.stats[stat] + n >= Math.min(99, c.stats[stat] + 15))
                break;
            this.profile.credits -= 80;
            (this.profile.upgrades[c.id] ??= {})[stat] = n + 1;
            void this.save();
            this.train();
            break;
        }
        case 'story':
            this.story();
            break;
        case 'shop':
            this.shop();
            break;
        case 'buy': {
            const item = EQUIPMENT.find(e => e.id === arg);
            if (!item || this.profile.equipment.includes(arg))
                break;
            if (this.profile.credits < item.price) {
                this.toast('크레딧이 부족합니다.');
                break;
            }
            this.profile.credits -= item.price;
            this.profile.equipment.push(arg);
            this.profile.equipped.push(arg);
            void this.save();
            this.shop();
            break;
        }
        case 'equip':
            if (this.profile.equipment.includes(arg)) {
                const i = this.profile.equipped.indexOf(arg);
                if (i >= 0)
                    this.profile.equipped.splice(i, 1);
                else
                    this.profile.equipped.push(arg);
                void this.save();
                this.shop();
            }
            break;
        case 'achievements':
            this.achievements();
            break;
        case 'settings':
            this.settings();
            break;
        case 'help':
            this.help();
            break;
        case 'pause':
            this.pause();
            break;
        case 'resume':
            this.resume();
            break;
        case 'restart':
            this.start(this.lastMode);
            break;
        case 'preview':
        case 'lab':
            this.lab();
            break;
        case 'labplay':
            this.scene.lab.playing = !this.scene.lab.playing;
            break;
        case 'labstep':
            this.scene.lab.playing = false;
            this.scene.lab.time = (this.scene.lab.time + 1 / 60) % 1.4;
            break;
        case 'tuning':
            this.tuning();
            break;
        case 'livetune':
            this.liveTuning();
            break;
        case 'closetune':
            document.getElementById('live-tuning')?.remove();
            break;
        case 'testtune':
            this.start('practice');
            break;
        case 'export':
            this.download(this.profile, 'street-kings-save.json');
            break;
        case 'exporttune':
            this.download(this.profile.tuning, 'street-kings-tuning.json');
            break;
        case 'resettune':
            this.profile.tuning = { ...DEFAULT_TUNING };
            void this.save();
            this.tuning();
            break;
    } }
}
