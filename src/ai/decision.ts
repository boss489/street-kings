import { clamp, distance, HOOP, norm } from "../core/math.ts";
import { MOVES } from "../config/data.ts";
import type { Match, Player } from "../core/match.ts";
export function updateAI(match: Match, p: Player, dt: number) {
    p.think -= dt;
    const difficulty = match.options.difficulty;
    const owner = match.players.find(q => q.id === match.owner);
    if (p.think <= 0) {
        p.think = match.t.aiDecision + match.random() * .15 + (3 - difficulty) * .06;
        if (match.owner === null) {
            const flight = Math.max(0, (match.ball.vz + Math.sqrt(Math.max(0, match.ball.vz * match.ball.vz + 2 * match.t.gravity * (match.ball.z - 1.2)))) / match.t.gravity);
            p.target = { x: clamp(match.ball.x + match.ball.vx * flight, -6.8, 6.8), y: clamp(match.ball.y + match.ball.vy * flight, .8, 13) };
            p.aiState = 'REBOUND';
        }
        else if (owner?.id === p.id) {
            p.aiState = match.clear ? 'CLEAR' : 'ATTACK';
            if (match.clear)
                p.target = { x: p.x >= 0 ? 4.8 : -4.8, y: 8.7 };
            else {
                const defenders = match.players.filter(q => q.team !== p.team);
                const nearest = Math.min(9, ...defenders.map(q => distance(p, q)));
                const d = distance(p, HOOP);
                const shooter = p.stats.ThreePoint > 89;
                const target = shooter ? { x: p.x > 0 ? 3.7 : -3.7, y: 8 } : { x: p.x * .4, y: 2.6 };
                p.target = target;
                const open = nearest > 1.4;
                if (!p.shooting && p.cooldown <= 0) {
                    if (match.shotClock < 2.8 || d < 2.5 || open && d < 8 || shooter && d > 6.75 && nearest > 1) {
                        match.beginShoot(p.id);
                    }
                    else if (match.random() < .24 && match.players.some(q => q.team === p.team && q.id !== p.id)) {
                        match.pass(p.id, match.random() < .12 && difficulty > 1);
                    }
                    else if (nearest < 1.2 && match.random() < .35 + difficulty * .12)
                        match.skill(p.id, MOVES[Math.floor(match.random() * MOVES.length)]);
                }
            }
        }
        else if (p.team === match.possession) {
            const side = owner && owner.x > 0 ? -1 : 1;
            const cut = Math.sin(match.elapsed * .6 + p.id) > 0.55;
            p.aiState = cut ? 'CUT' : 'SPACE';
            p.target = { x: cut ? side * 1.8 : side * 5, y: cut ? 3 : 7.8 };
        }
        else if (owner) {
            const mate = match.players.find(q => q.team === owner.team && q.id !== owner.id);
            const defender = match.players.filter(q => q.team === p.team).sort((a, b) => distance(a, owner) - distance(b, owner))[0];
            const mark = defender?.id === p.id ? owner : mate ?? owner;
            const line = norm(HOOP.x - mark.x, HOOP.y - mark.y);
            p.target = { x: mark.x + line.x * .95, y: mark.y + line.y * .95 };
            p.aiState = 'GUARD';
            if (distance(p, owner) < 1.2 && match.random() < .12 + difficulty * .05)
                match.steal(p);
        }
    }
    if (p.shooting && p.charge >= match.ideal(p) + (match.random() - .5) * [.55, .32, .2, .13][difficulty])
        match.releaseShoot(p.id);
    // Opponents observe elapsed windup, never the player's input or charge target.
    if (owner && owner.team !== p.team && owner.shooting && owner.actionTime > match.t.aiReaction + (3 - difficulty) * .1 && distance(p, owner) < 1.45 && p.cooldown <= 0)
        match.block(p);
    const d = distance(p, p.target), dir = norm(p.target.x - p.x, p.target.y - p.y);
    match.move(p, d > .22 ? dir.x : 0, d > .22 ? dir.y : 0, p.aiState === 'REBOUND' || p.aiState === 'ATTACK' && p.stats.Dunk > 85, dt);
    if (p.special >= 100 && p.aiState === 'ATTACK')
        match.special(p.id);
}
