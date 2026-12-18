import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBall,launch,stepBall} from '../src/basketball/physics.ts';
import {DEFAULT_TUNING as t} from '../src/config/data.ts';
import {threePoint,HOOP} from '../src/core/math.ts';
function shoot(x=0,y=9,tx=0,ty=HOOP.y){const b=freshBall();Object.assign(b,{x,y,z:2.1,state:'Shooting'});launch(b,{x:tx,y:ty,z:3.05},1.3,t.gravity);const events:string[]=[];for(let i=0;i<400;i++)events.push(...stepBall(b,1/120,t));return{b,events};}
test('clean shot scores exactly once and reproduces its trajectory',()=>{const a=shoot(),b=shoot();assert.equal(a.events.filter(e=>e==='score').length,1);assert.deepEqual(a,b);});
test('front and rear rim contacts deflect the ball',()=>{for(const y of [HOOP.y+.225,HOOP.y-.225]){const b=freshBall();Object.assign(b,{x:0,y,z:3.4,vz:-4,state:'Shooting'});const ev=[];for(let i=0;i<30;i++)ev.push(...stepBall(b,1/120,t));assert.ok(ev.includes('rim'));assert.ok(b.rimHits>0);}});
test('backboard reflects incoming velocity',()=>{const b=freshBall();Object.assign(b,{x:.6,y:1.4,z:3.4,vy:-12,state:'Shooting'});const ev=stepBall(b,.03,t);assert.ok(ev.includes('board'));assert.ok(b.vy>0);});
test('fast ball cannot tunnel through rim',()=>{const b=freshBall();Object.assign(b,{x:.225,y:HOOP.y,z:4,vz:-85,state:'Shooting'});assert.ok(stepBall(b,.02,t).includes('rim'));});
test('upward passage through hoop is not a basket',()=>{const b=freshBall();Object.assign(b,{x:0,y:HOOP.y,z:2.95,vz:3,state:'Shooting'});assert.ok(!stepBall(b,.05,t).includes('score'));});
test('airball stays scoreless',()=>{assert.ok(!shoot(0,9,1.5,HOOP.y).events.includes('score'));});
test('three point classification uses world distance',()=>{assert.equal(threePoint(0,8.39),false);assert.equal(threePoint(0,8.41),true);assert.equal(threePoint(6.76,HOOP.y),true);});
test('bank shot rebounds from board into the rim',()=>{const b=freshBall();Object.assign(b,{x:0,y:5,z:2.1,state:'Shooting'});launch(b,{x:0,y:1.18-(HOOP.y-1.18)/.72,z:3.05},1.1,t.gravity);const ev=[];for(let i=0;i<300;i++)ev.push(...stepBall(b,1/120,t));assert.ok(ev.includes('board'));assert.ok(ev.includes('score'));});
