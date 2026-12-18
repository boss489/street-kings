import { CHARACTERS, character, DEFAULT_TUNING, TUNING_LIMITS, STAT_KEYS, type Tuning, type Stat } from '../config/data.ts';
export interface Profile {
    version: 1;
    credits: number;
    owned: string[];
    team: string[];
    levels: Record<string, number>;
    xp: Record<string, number>;
    upgrades: Record<string, Partial<Record<Stat, number>>>;
    equipment: string[];
    equipped: string[];
    stage: number;
    wins: number;
    losses: number;
    bestStreak: number;
    settings: {
        sound: boolean;
        music: boolean;
        difficulty: number;
        fixed: boolean;
        reducedMotion: boolean;
    };
    tuning: Tuning;
}
export const freshProfile = (): Profile => ({ version: 1, credits: 400, owned: ['jay', 'ace'], team: ['jay', 'ace'], levels: {}, xp: {}, upgrades: {}, equipment: [], equipped: [], stage: 0, wins: 0, losses: 0, bestStreak: 0, settings: { sound: true, music: true, difficulty: 1, fixed: false, reducedMotion: false }, tuning: { ...DEFAULT_TUNING } });
export function validateTuning(v: unknown): Tuning { const result = { ...DEFAULT_TUNING }; if (!v || typeof v !== 'object')
    return result; for (const key of Object.keys(result) as (keyof Tuning)[]) {
    const n = (v as Record<string, unknown>)[key], [min, max] = TUNING_LIMITS[key];
    if (typeof n === 'number' && Number.isFinite(n))
        result[key] = Math.max(min, Math.min(max, n));
} return result; }
export function validateProfile(value: unknown): Profile {
    const p = freshProfile();
    if (!value || typeof value !== 'object')
        return p;
    const v = value as Partial<Profile>;
    for (const key of ['credits', 'stage', 'wins', 'losses', 'bestStreak'] as const)
        if (typeof v[key] === 'number' && Number.isFinite(v[key]))
            p[key] = Math.min(key === 'stage' ? 50 : 1e7, Math.max(0, Math.floor(v[key]!)));
    if (Array.isArray(v.owned))
        p.owned = [...new Set(['jay', 'ace', ...v.owned.filter(id => CHARACTERS.some(c => c.id === id))])];
    if (Array.isArray(v.team)) {
        const team = [...new Set(v.team.filter(id => p.owned.includes(id)))];
        p.team = [team[0] ?? 'jay', team[1] ?? p.owned.find(id => id !== team[0]) ?? 'ace'];
    }
    for (const key of ['levels', 'xp'] as const)
        if (v[key] && typeof v[key] === 'object')
            for (const id of p.owned) {
                const n = v[key]![id];
                if (typeof n === 'number' && Number.isFinite(n))
                    p[key][id] = Math.max(0, Math.min(key === 'levels' ? 20 : 1e6, Math.floor(n)));
            }
    if (v.upgrades && typeof v.upgrades === 'object')
        for (const id of p.owned) {
            p.upgrades[id] = {};
            for (const stat of STAT_KEYS) {
                const n = v.upgrades[id]?.[stat];
                if (typeof n === 'number' && Number.isFinite(n))
                    p.upgrades[id][stat] = Math.max(0, Math.min(15, Math.floor(n)));
            }
        }
    const ids = ['shoes', 'jersey', 'band', 'wrist', 'knee', 'chain', 'ball'];
    if (Array.isArray(v.equipment))
        p.equipment = [...new Set(v.equipment.filter(id => ids.includes(id)))];
    if (Array.isArray(v.equipped))
        p.equipped = [...new Set(v.equipped.filter(id => p.equipment.includes(id)))];
    if (v.settings) {
        for (const k of ['sound', 'music', 'fixed', 'reducedMotion'] as const)
            if (typeof v.settings[k] === 'boolean')
                p.settings[k] = v.settings[k]!;
        if (typeof v.settings.difficulty === 'number')
            p.settings.difficulty = Math.max(0, Math.min(3, Math.floor(v.settings.difficulty)));
    }
    p.tuning = validateTuning(v.tuning);
    return p;
}
export function statsFor(p: Profile, id: string) { const stats = { ...character(id).stats }; for (const k of STAT_KEYS)
    stats[k] = Math.min(Math.min(99, stats[k] + 15), stats[k] + (p.upgrades[id]?.[k] ?? 0)); return stats; }
let db: IDBDatabase | undefined;
export let storageWarning = '';
export async function loadProfile(): Promise<Profile> { try {
    db = await new Promise((resolve, reject) => { const req = indexedDB.open('street-kings', 1); req.onupgradeneeded = () => req.result.createObjectStore('save'); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    return await new Promise((resolve, reject) => { const r = db!.transaction('save').objectStore('save').get('profile'); r.onsuccess = () => resolve(validateProfile(r.result)); r.onerror = () => reject(r.error); });
}
catch {
    storageWarning = '브라우저 저장소를 사용할 수 없어 이번 접속에서만 저장됩니다.';
    return freshProfile();
} }
export async function saveProfile(p: Profile) { if (!db)
    return; try {
    await new Promise<void>((resolve, reject) => { const tx = db!.transaction('save', 'readwrite'); tx.objectStore('save').put(structuredClone(p), 'profile'); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); });
}
catch {
    storageWarning = '저장에 실패했습니다. 설정에서 진행 상황을 내보내 주세요.';
} }
