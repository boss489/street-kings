(async()=>{
 const s=window.streetKings.scene,ui=s.ui,backup=structuredClone(ui.profile),checks=[];
 const assert=(ok,name)=>{if(!ok)throw new Error(name);checks.push(name);};
 const step=(seconds)=>{const m=s.match;for(let i=0;i<Math.round(seconds*120);i++){s.controls.update();m.update(1/120);}s.consumeEvents();s.update(s.time.now,16.667);};
 const key=(code,type)=>document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
 try{
  assert(s.game.renderer.type===2,'WebGL renderer');
  ui.start('practice');s.paused=true;step(1.3);const p=s.match.controlled,start=p.x;key('KeyD','keydown');step(.6);key('KeyD','keyup');assert(p.x>start+1,'keyboard movement');
  p.x=0;p.y=9;p.vx=p.vy=0;p.cooldown=0;p.duration=0;s.match.gain(p);key('KeyJ','keydown');step(s.match.ideal(p));const charge=p.charge;key('KeyJ','keyup');assert(p.release,'release begins shot animation');step(.3);assert(s.match.owner===null&&s.match.ball.state==='Shooting','hand release launches physical ball');step(2.5);assert(s.match.score[0]===3,'timed three point shot scores');
  ui.start('quick');s.paused=true;step(1.3);const m=s.match,passer=m.controlled;passer.x=0;passer.y=9;m.players[1].x=3;m.players[1].y=9;m.players[2].x=-6;m.players[2].y=2;m.players[3].x=6;m.players[3].y=2;key('KeyK','keydown');key('KeyK','keyup');step(.8);assert(m.ball.state==='Dribbling'&&m.control===1,'pass catches and switches controlled teammate');
  const player=m.controlled;player.special=100;m.special();assert(player.buff>0&&player.special===0,'signature consumes gauge and activates buff');
  ui.pause();if(!s.paused)ui.pause();const before=m.elapsed;s.update(s.time.now,30);assert(m.elapsed===before,'pause freezes simulation');ui.resume();s.paused=true;
  m.score=[11,4];m.finish();s.consumeEvents();const credits=ui.profile.credits;ui.result(m);assert(ui.profile.credits===credits,'result rewards settle once');
  ui.profile.credits=3000;ui.handle('buyplayer:rex');assert(ui.profile.owned.includes('rex'),'recruit player');const after=ui.profile.credits;ui.handle('buyplayer:rex');assert(ui.profile.credits===after,'duplicate recruitment prevented');ui.selected='rex';ui.handle('teamset:0');assert(ui.profile.team[0]==='rex'&&new Set(ui.profile.team).size===2,'team assignment');
  ui.handle('buy:shoes');assert(ui.profile.equipment.includes('shoes')&&ui.profile.equipped.includes('shoes'),'equipment purchase equips appearance');
  await ui.save();const saved=await new Promise((resolve,reject)=>{const r=indexedDB.open('street-kings',1);r.onsuccess=()=>{const q=r.result.transaction('save').objectStore('save').get('profile');q.onsuccess=()=>{resolve(q.result);r.result.close();};q.onerror=()=>reject(q.error);};r.onerror=()=>reject(r.error);});assert(saved.team[0]==='rex'&&saved.equipment.includes('shoes'),'IndexedDB contains team and equipment');
  ui.lab();s.lab.playing=false;s.lab.action='dunk';s.lab.time=.65;s.renderLab(.016);assert(!!s.labView.current&&Number.isFinite(s.ball.x),'Animation Lab renders articulated pose and ball');
  ui.start('practice');s.paused=true;ui.liveTuning();const slider=document.querySelector('[data-live-tune="gravity"]');slider.value='12';slider.dispatchEvent(new Event('input'));assert(s.match.t.gravity===12,'live tuning changes current simulation');
  return{passed:true,checks,charge,renderer:'WebGL',method:'DOM keyboard and UI handlers; deterministic 120Hz simulation stepping in Orca background tab',performanceMeasured:false};
 }finally{ui.profile=backup;s.profile=backup;await ui.save();ui.home();}
})()
