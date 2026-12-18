import { freshBall, launch, stepBall } from '../basketball/physics.ts';
import { HOOP } from '../core/math.ts';
import type { Action, Tuning } from '../config/data.ts';
export function labBallSample(action: Action, time: number, hand: number, t: Tuning) {
    const b = freshBall();
    b.x = hand * .43;
    b.y = 4.5;
    b.z = t.dribbleHeight;
    b.vz = -3;
    const shooting = ['shoot', 'fadeaway', 'bank', 'floater', 'layup', 'reverse', 'doubleclutch', 'hook', 'catchshoot'].includes(action), dunk = ['dunk', 'power', 'tomahawk', 'windmill', 'reverseDunk', '360', 'alleyoop', 'putback'].includes(action);
    const release = dunk ? .65 : .4;
    if (shooting || dunk) {
        b.state = 'Held';
        b.x = hand * .12;
        b.z = 2.1 + Math.max(0, Math.sin((Math.min(time, release) - .15) / 1.2 * Math.PI)) * (dunk ? 1.5 : .8);
        if (time >= release) {
            b.state = dunk ? 'Dunking' : 'Shooting';
            if (dunk) {
                b.x = 0;
                b.y = HOOP.y;
                b.z = 3.38;
            }
            launch(b, { x: 0, y: HOOP.y, z: dunk ? 2.95 : 3.05 }, dunk ? .18 : 1.05, t.gravity);
            for (let elapsed = release; elapsed < time; elapsed += 1 / 120)
                stepBall(b, Math.min(1 / 120, time - elapsed), t);
        }
        return { ball: b, contact: time < release };
    }
    b.state = 'Dribbling';
    for (let elapsed = 0; elapsed < time; elapsed += 1 / 120) {
        stepBall(b, Math.min(1 / 120, time - elapsed), t);
        if (b.z >= t.dribbleHeight && b.vz > 0) {
            b.z = t.dribbleHeight;
            b.vz = -Math.sqrt(Math.max(1, 2 * t.gravity * t.dribbleHeight * (1 / (t.bounce * t.bounce) - 1))) * (.48 / t.dribblePeriod);
        }
    }
    return { ball: b, contact: b.z > t.dribbleHeight * .65 };
}
