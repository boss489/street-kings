export const STAT_KEYS = ['Speed', 'Acceleration', 'Agility', 'Stamina', 'Strength', 'Jump', 'Dribble', 'Passing', 'MidRange', 'ThreePoint', 'Layup', 'Dunk', 'Steal', 'Block', 'Rebound', 'Defense', 'Balance'] as const;
export type Stat = typeof STAT_KEYS[number];
export type Stats = Record<Stat, number>;
export interface Character {
    id: string;
    name: string;
    position: string;
    height: number;
    color: string;
    skin: string;
    hair: string;
    number: string;
    skill: string;
    bio: string;
    cost: number;
    stats: Stats;
}
const roster = [
    ['jay', 'JAY', 'PG', 178, '#f7873e', '#a96c48', '#252530', '03', 'Lightning Drive', '코트의 리듬을 바꾸는 번개 같은 첫걸음.', 0, [94, 96, 95, 87, 47, 70, 96, 92, 76, 73, 86, 51, 81, 40, 47, 70, 85]],
    ['ace', 'ACE', 'SG', 187, '#c7ec63', '#d8a27a', '#533729', '11', 'Deep Range', '라인 너머에서도 흔들리지 않는 자신감.', 0, [80, 82, 84, 81, 57, 73, 83, 78, 91, 97, 78, 63, 65, 54, 58, 69, 91]],
    ['rex', 'REX', 'SF', 196, '#ff7359', '#8f573b', '#211d24', '23', 'Sky Rotation', '하늘에서 완성되는 스트리트의 새로운 전설.', 700, [84, 85, 82, 87, 84, 94, 83, 76, 80, 73, 90, 97, 72, 81, 82, 86, 88]],
    ['tank', 'TANK', 'PF', 202, '#e4b854', '#b57b59', '#332626', '34', 'Earth Breaker', '골밑을 울리는 한 번의 포효.', 900, [60, 68, 58, 91, 98, 85, 57, 67, 72, 38, 88, 95, 48, 86, 95, 86, 92]],
    ['titan', 'TITAN', 'C', 216, '#87c1e7', '#75513c', '#171b23', '55', 'No Fly Zone', '이 코트의 하늘은 그의 것이다.', 1200, [49, 51, 48, 88, 96, 86, 43, 68, 68, 30, 85, 93, 40, 99, 99, 97, 94]],
    ['ghost', 'GHOST', 'PG', 181, '#c0a0f1', '#e4b18a', '#d5d5de', '07', 'Phantom Step', '눈 깜짝할 사이, 이미 지나간 잔상.', 1400, [96, 95, 99, 83, 44, 78, 98, 86, 80, 78, 85, 59, 98, 45, 49, 85, 83]],
    ['blaze', 'BLAZE', 'SG', 191, '#fb6575', '#a96b45', '#a33f29', '24', 'Hot Streak', '한 번 뜨거워지면 멈출 수 없는 손끝.', 1600, [85, 83, 85, 92, 65, 79, 84, 77, 95, 94, 83, 72, 71, 58, 65, 75, 88]],
    ['sky', 'SKY', 'SF', 194, '#65d3c7', '#c68a62', '#24283d', '08', 'Air Walker', '중력보다 자유로운 공중의 아티스트.', 1800, [88, 89, 91, 84, 67, 99, 90, 80, 84, 80, 98, 92, 74, 83, 82, 81, 95]]
] as const;
export const CHARACTERS: Character[] = roster.map(r => ({ id: r[0], name: r[1], position: r[2], height: r[3], color: r[4], skin: r[5], hair: r[6], number: r[7], skill: r[8], bio: r[9], cost: r[10], stats: Object.fromEntries(STAT_KEYS.map((k, i) => [k, r[11][i]])) as Stats }));
export const character = (id: string) => CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0];
export const REGIONS = [['SUNSET PARK', '동네 공원', '공원에서 시작된 우리들의 이야기.', '#c97c54'], ['SCHOOL YARD', '학교 운동장', '빠른 패스로 학교의 챔피언을 넘어서라.', '#a79d64'], ['COASTLINE', '해변 코트', '파도처럼 유연한 개인기의 무대.', '#3fbfcd'], ['UNDERPASS', '고가도로 아래', '강한 접촉에도 중심을 잃지 마라.', '#75828d'], ['HIGH RISE', '옥상 코트', '도시 위에서 더 멀리 쏴라.', '#c594ab'], ['NEON BLOCK', '네온 야간 코트', '빛보다 빠른 드리블.', '#806bde'], ['IRON WORKS', '폐공장 코트', '림이 흔들리는 파워 게임.', '#a46b56'], ['VARSITY', '대학 체육관', '팀워크를 증명할 시간.', '#ad8d69'], ['PRO ARENA', '프로 경기장', '모든 시선이 당신을 향한다.', '#697fbc'], ['WORLD FINALS', '월드 챔피언십', '마지막 휘슬, 새로운 전설.', '#cbb260']];
export const COURT_ASSETS = ['sunset-park', 'school-yard', 'coastline', 'underpass', 'high-rise', 'neon-block', 'iron-works', 'varsity', 'pro-arena', 'world-finals'];
export type Mode = 'quick' | 'story' | 'duel' | 'three' | 'dunk' | 'streak' | 'practice';
export const MODES: [
    Mode,
    string,
    string
][] = [['quick', '2대2 일반 경기', '3분 · 11점 선취'], ['duel', '1대1 스트리트', '개인기와 수비의 대결'], ['three', '3점슛 대회', '60초 · 5개 슈팅 스팟'], ['dunk', '덩크 콘테스트', '60초 · 타이밍과 스타일'], ['streak', '연승 도전', '승리할수록 강해지는 상대'], ['practice', '자유 연습', '시간 제한 없이 나만의 리듬']];
export const MOVES = ['crossover', 'behind', 'between', 'spin', 'hesitation', 'stepback', 'euro'] as const;
export const MOVE_LABELS = ['크로스오버', '비하인드 백', '비트윈 레그', '스핀 무브', '헤지테이션', '스텝백', '유로 스텝'];
export const ACTIONS = ['idle', 'walk', 'run', 'sprint', 'stop', 'turn', 'dribble', 'crossover', 'behind', 'between', 'spin', 'hesitation', 'stepback', 'euro', 'shoot', 'fadeaway', 'bank', 'floater', 'layup', 'reverse', 'doubleclutch', 'hook', 'catchshoot', 'fake', 'dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback', 'pass', 'steal', 'block', 'rebound', 'land', 'fall', 'getup', 'defend'] as const;
export type Action = typeof ACTIONS[number];
export const EQUIPMENT = [{ id: 'shoes', name: 'VOLT / 농구화', price: 180, color: '#d6ff57', slot: 'shoes' }, { id: 'jersey', name: 'MIDNIGHT / 유니폼', price: 260, color: '#75d5e8', slot: 'jersey' }, { id: 'band', name: 'SUNSET / 헤드밴드', price: 100, color: '#ff7552', slot: 'band' }, { id: 'wrist', name: 'COURT / 손목 보호대', price: 100, color: '#eeeecc', slot: 'wrist' }, { id: 'knee', name: 'GUARD / 무릎 보호대', price: 120, color: '#202d38', slot: 'knee' }, { id: 'chain', name: 'STREET / 액세서리', price: 150, color: '#e8bc58', slot: 'chain' }, { id: 'ball', name: 'LIME / 농구공', price: 220, color: '#d1f36a', slot: 'ball' }];
export const DEFAULT_TUNING = { speed: 1, acceleration: 16, deceleration: 18, turnSpeed: 12, jump: 1, jumpTime: 0.8, dribbleHeight: 1.05, dribblePeriod: 0.48, skillDistance: 1.8, skillCooldown: 0.8, gaugeSpeed: 1, perfectWindow: 0.075, gravity: 9.81, bounce: 0.69, rimBounce: 0.64, passSpeed: 12, blockRange: 0.6, stealRange: 1.2, aiReaction: 0.28, aiDecision: 0.35, cameraZoom: 1, shake: 1, slowMotion: 0.6 };
export type Tuning = typeof DEFAULT_TUNING;
export const TUNING_LABELS: Record<keyof Tuning, string> = { speed: '이동속도', acceleration: '가속도', deceleration: '감속도', turnSpeed: '방향 전환', jump: '점프 높이', jumpTime: '점프 시간', dribbleHeight: '드리블 높이', dribblePeriod: '드리블 주기', skillDistance: '개인기 이동', skillCooldown: '개인기 쿨다운', gaugeSpeed: '게이지 속도', perfectWindow: 'PERFECT 범위', gravity: '중력', bounce: '공 반발계수', rimBounce: '림 반발계수', passSpeed: '패스 속도', blockRange: '블록 범위', stealRange: '스틸 범위', aiReaction: '수비 반응 시간', aiDecision: 'AI 판단 주기', cameraZoom: '카메라 확대', shake: '화면 진동', slowMotion: '슬로모션' };
export const TUNING_LIMITS: Record<keyof Tuning, [
    number,
    number,
    number
]> = { speed: [.5, 2, .05], acceleration: [5, 35, 1], deceleration: [5, 35, 1], turnSpeed: [3, 25, 1], jump: [.5, 1.6, .05], jumpTime: [.4, 1.3, .05], dribbleHeight: [.5, 1.4, .05], dribblePeriod: [.28, .8, .02], skillDistance: [.5, 3, .1], skillCooldown: [.3, 2, .1], gaugeSpeed: [.5, 2, .05], perfectWindow: [.025, .2, .005], gravity: [6, 16, .1], bounce: [.3, .9, .01], rimBounce: [.3, .9, .01], passSpeed: [7, 20, 1], blockRange: [.3, 1, .05], stealRange: [.5, 1.8, .05], aiReaction: [.15, .8, .05], aiDecision: [.2, 1, .05], cameraZoom: [.9, 1.1, .01], shake: [0, 2, .1], slowMotion: [.3, 1, .05] };
