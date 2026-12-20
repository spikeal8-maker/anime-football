const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const F=require('./dist/core');
const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
const setup=()=>F.newCareer(rows);
test('GDD roster: two squads, 22 unique players, right names and roles',()=>{const m=F.match(setup(),rows,11);assert.equal(m.players.length,22);assert.equal(new Set(m.players.map(p=>p.id)).size,22);assert.deepEqual(m.players.filter(p=>p.role==='GK').map(p=>p.name),['Кай Шторм','Оскар Норд']);});
test('Weather preference changes effective skills in opposite directions and does not mutate career',()=>{const s=setup(),a=s.p[8],g=s.p[0],x=JSON.stringify(s);assert(F.skill(a,'shot','дождь')<F.skill(a,'shot','солнце'));assert(F.skill(g,'save','дождь')>F.skill(g,'save','солнце'));assert.equal(JSON.stringify(s),x);});
test('Two skipped days are a grace period; form and base decline separately and training restores form',()=>{const s=setup(),p=s.p[8],b=p.skills.shot;F.advance(s);F.advance(s);assert.equal(p.form,1);F.advance(s);assert(p.form<1);assert(p.skills.shot<b);const before=p.form;assert(F.train(s,p.id,'aim',.9)>0);assert(p.form>before);assert.equal(p.last,s.day);assert.equal(s.records[p.id+':aim'],90)});
test('Repeated training costs energy, yields diminishing gain and 4th attempt does not charge',()=>{const s=setup(),p=s.p[8],a=F.train(s,p.id,'aim',1),b=F.train(s,p.id,'aim',1),c=F.train(s,p.id,'aim',1);assert(a>b&&b>c);assert.equal(F.train(s,p.id,'aim',1),null);assert.equal(p.energy,56)});
test('City events cost stated coins once and relationship belongs to chosen player',()=>{const s=setup(),p=s.p[8],q=s.p[0];assert(F.visit(s,p.id,'date'));assert(!F.visit(s,p.id,'date'));assert.equal(s.coins,940);assert.equal(p.relation,25);assert.equal(q.relation,15);assert(F.visit(s,p.id,'psych'));assert.equal(s.coins,940);});
test('A defender physically closes and freezes fixed step until tactical choice; resolution cannot replay',()=>{const m=F.match(setup(),rows,123),p=F.get(m,m.owner),o=m.players.find(q=>q.team===1&&q.slot===6);o.x=p.x+1.6;o.y=p.y;m.cool=0;F.step(m,1/30,{x:1});assert.equal(m.phase,'DECISION');const x=JSON.stringify(m),id=m.snap.id;F.step(m,1,{x:1,y:1});assert.equal(JSON.stringify(m),x);const ev=F.resolve(m,id,0);assert(ev);assert.equal(F.resolve(m,id,0),null);assert.equal(m.events.length,1);});
test('Same seed and frozen decision yields exactly the same event',()=>{let m=F.match(setup(),rows,0x5377);assert(F.open(m,'manual'));let n=structuredClone(m);assert.deepEqual(F.resolve(m,m.snap.id,1),F.resolve(n,n.snap.id,1));assert.deepEqual(m,n)});
test('Shot shows product of actual targeting, block and save chances; special spends energy once',()=>{const m=F.match(setup(),rows,11),p=F.get(m,m.owner);p.x=88;p.y=33;assert(F.open(m,'manual'));const opts=m.snap.opts,k=opts.findIndex(o=>o.k==='shot'&&o.super),z=opts[k];assert(k>=0);assert.equal(z.p,z.parts[0]*(1-z.parts[1])*(1-z.parts[2]));const id=m.snap.id;F.resolve(m,id,k);assert.equal(p.spent,16);assert.equal(F.resolve(m,id,k),null);assert.equal(p.spent,16)});
test('Actual full clock: kickoff, freeze, both halves, then one settlement',()=>{const s=setup(),m=F.match(s,rows,51);let i=0,halfCount=0;while(m.phase!=='FINISHED'&&i++<10000){if(m.phase==='HALF_TIME'){halfCount++;assert(F.half(m));continue}if(m.phase==='DECISION'){F.resolve(m,m.snap.id,0);continue}F.step(m,1/30,{x:.55,y:0,sprint:i%40<15});}assert.equal(halfCount,1);assert.equal(m.phase,'FINISHED');assert.equal(m.time,m.duration);const cost=F.settle(s,m);assert([70,100,150].includes(cost));assert.equal(s.played,1);assert.equal(F.settle(s,m),false);assert.equal(s.coins,1000+cost)});
test('An actual free ball crossing in goal scores once and a sideline crossing awards restart',()=>{const m=F.match(setup(),rows,9);m.owner=null;m.ball={x:104.9,y:34,vx:12,vy:0};F.step(m,1/30);assert.deepEqual(m.score,[1,0]);F.step(m,1/30);assert.deepEqual(m.score,[1,0]);m.phase='LIVE';m.owner=null;m.lastTouch=0;m.ball={x:60,y:67.9,vx:0,vy:12};F.step(m,1/30);assert.equal(m.restartTeam,1);assert.match(m.log[0],/Вбрасывание/)});
test('Opening starts in crossing distance and forward movement triggers a duel with a shot',()=>{const m=F.warmup(F.match(setup(),rows,123));let i=0;while(m.phase==='LIVE'&&i++<100)F.step(m,1/30,{x:1});assert.equal(m.phase,'DECISION');assert(m.snap.opts.some(x=>x.k==='shot'));assert(m.snap.opts.some(x=>x.k==='pass'));assert(m.snap.opts.some(x=>x.k==='dribble'));assert(m.time<3)});
test('Training improves the same displayed shot chance in a matched opening',()=>{const plain=setup(),trained=structuredClone(plain);assert(F.train(trained,'P09','aim',1));const setupShot=s=>{const m=F.warmup(F.match(s,rows,31));F.open(m,'manual');return m.snap.opts.find(x=>x.k==='shot'&&!x.super).p};trained.p[8].energy=plain.p[8].energy;assert(setupShot(trained)>setupShot(plain));const skipped=setup();for(let x=0;x<5;x++) F.advance(skipped);skipped.weather=plain.weather;for(const k of ['energy','happy','mot','conf','stress','focus'])skipped.p[8][k]=plain.p[8][k];assert(setupShot(skipped)<setupShot(plain));});
test('City dialogue choice changes independent affinity/trust and does not award twice or gate free recovery',()=>{const s=setup();assert(F.waitCity(s,'P09','emilia'));const a=F.talk(s,'P09','emilia',0);assert.deepEqual([a.trust,a.interest,a.chapter],[12,5,1]);assert.equal(F.talk(s,'P09','emilia',1),false);assert.equal(F.bond(s.p[8],'mia').trust,0);assert.equal(F.bond(s.p[0],'emilia').trust,0);assert(F.visit(s,'P09','psych'));assert.equal(s.coins,1000);});
const L=require('./dist/season');
test('Double round robin means all 56 directed matches and four clubs pairs each of 14 rounds',()=>{assert.equal(L.games.length,14);const played=new Set();for(const round of L.games){assert.equal(round.length,4);assert.equal(new Set(round.flatMap(x=>[x.home,x.away])).size,8);for(const g of round)played.add(g.home+':'+g.away)}assert.equal(played.size,56)});
test('Legacy save begins a league without importing friendly results; calendar does not create simulated results in advance',()=>{const s=setup();s.played=4;s.points=12;s.day=7;assert.equal(L.next(s).day,8);assert.equal(L.available(s),null);assert(L.standings(L.ensure(s)).every(x=>x.p===0));F.advance(s);assert(L.available(s));assert.equal(L.ensure(s).results.length,0);});
test('Actual integrated league engine result records four unique fixtures and then has a rest day',()=>{const s=setup();L.ensure(s);F.advance(s);const f=L.available(s);let m=F.match({...s,weather:f.weather},L.opponentRows(rows,f.opponent),51);m.fixture=f.key;let frames=0;while(m.phase!=='FINISHED'&&frames++<10000){if(m.phase==='HALF_TIME')F.half(m);else if(m.phase==='DECISION')F.resolve(m,m.snap.id,0);else F.step(m,1/30,{x:1});}
assert.equal(m.phase,'FINISHED');assert(F.settle(s,m));assert(L.record(s,m));assert(!L.record(s,m));assert.equal(L.ensure(s).results[0].matches.length,4);assert(L.standings(L.ensure(s)).every(x=>x.p===1));assert.equal(L.available(s),null);assert.equal(L.next(s).round,2);const t=L.standings(L.ensure(s)).find(t=>t.id==='ray');assert.equal(t.gf,m.score[0]);assert.equal(t.ga,m.score[1]);assert.equal(t.pts,s.points)});
test('An abandoned or friendly match cannot change the competitive table',()=>{const s=setup();L.ensure(s);F.advance(s);const f=L.available(s);assert(!L.record(s,{phase:'PAUSED',fixture:f.key,matchId:'m1',score:[4,0]}));assert(!L.record(s,{phase:'FINISHED',matchId:'friendly',score:[3,0]}));assert.equal(L.ensure(s).results.length,0)});
test('Home and away goals, season award once and restart retains old league rank',()=>{const s=setup(),l=L.ensure(s);for(let i=0;i<14;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'L-'+i,score:[2,0]}));const g=l.results[i].matches[0];assert.equal(f.home==='ray'?g.goalsHome:g.goalsAway,2)}const ours=L.standings(l).find(t=>t.id==='ray');assert.equal(ours.rank,1);assert.equal(ours.pts,42);assert.equal(l.award,450);assert.equal(s.coins,1450);assert(!L.record(s,{phase:'FINISHED',fixture:'L1-R14',matchId:'last',score:[3,0]}));assert(L.rollSeason(s));assert(!L.rollSeason(s));assert.equal(s.league.number,2);assert.equal(s.leagueHistory[0].rank,1);assert.equal(s.coins,1450)});
test('Rest-day task awards only once, match-day and wrong action awards nothing',()=>{const s=setup();assert.equal(L.daily(s,'recovery'),0);assert.equal(L.daily(s,'training'),50);assert.equal(L.daily(s,'training'),0);F.advance(s);assert(L.available(s));assert.equal(L.daily(s,'recovery'),0);assert.equal(s.coins,1050)});
test('Opponents have distinct 11-player names and roster IDs; player club remains original',()=>{const names=new Set();for(const c of L.clubs.slice(1)){const out=L.opponentRows(rows,c);assert.deepEqual(out.slice(0,11),rows.slice(0,11));assert.equal(new Set(out.map(x=>x[0])).size,22);for(const p of out.slice(11)){assert(!names.has(p[1]));names.add(p[1])}}assert.equal(names.size,77)});
const Turn=require('./dist/turn');
test('Pondering and pointer planning keep minute, positions and random state identical',()=>{const m=F.match(setup(),rows,778);const g=Turn.create(m,{short:true}),a=Turn.active(g);const frozen=JSON.stringify(m);assert(Turn.plan(g,a.x+20,a.y+3));assert(Turn.opts(g).some(x=>x.id==='pass'));assert.equal(JSON.stringify(m),frozen);assert(distTo(a,g.plan)<=Turn.speed(g,a)+1e-8);assert.equal(g.round,0);function distTo(x,y){return Math.hypot(x.x-y.x,x.y-y.y)}})
test('One accepted command produces at most one opponent answer and one discrete match-clock step',()=>{const m=F.match(setup(),rows,55),g=Turn.create(m,{short:true}),id=g.serial;
assert.equal(Turn.commit(g,id,'fake'),false);assert.equal(m.time,0);assert(Turn.commit(g,id,'pass'));assert.equal(g.round,1);assert.equal(m.time,m.duration/6);assert(g.last.user);assert(g.last.rival);const state=JSON.stringify(m);assert(!Turn.commit(g,id,'pass'));assert(!Turn.commit(g,id+1,'pass'));assert.equal(state,JSON.stringify(m));assert(Turn.complete(g));assert(!Turn.commit(g,id,'pass'));assert.equal(state,JSON.stringify(m));});
test('Touch target must be an eligible teammate; rivals and excessive passes cannot change selectable options',()=>{const g=Turn.create(F.match(setup(),rows,33),{short:true});assert(!Turn.target(g,'P20'));assert(Turn.target(g,'P10'));assert.equal(Turn.opts(g).find(q=>q.id==='pass').to,'P10');const a=Turn.active(g);assert(!Turn.target(g,'P01'));assert.equal(Turn.opts(g).find(q=>q.id==='pass').to,'P10');assert(!Turn.plan(g,NaN,a.y));});
test('Turn-format game completes 18 commands, changes halves once and integrates with season settlement',()=>{const s=setup();L.ensure(s);F.advance(s);const fx=L.available(s),m=F.match({...s,weather:fx.weather},L.opponentRows(rows,fx.opponent),62);m.fixture=fx.key;const g=Turn.create(m);let halftime=0;for(let i=0;i<18;i++){if(g.phase==='half'){halftime++;assert(Turn.half(g));assert.equal(m.half,2)}const o=Turn.opts(g).find(q=>q.id==='shot')??Turn.opts(g)[0];assert(Turn.commit(g,g.serial,o.id));assert(Turn.complete(g));assert.equal(g.round,i+1)}assert.equal(halftime,1);assert.equal(g.phase,'end');assert.equal(m.phase,'FINISHED');assert(F.settle(s,m));assert(L.record(s,m));assert.equal(L.ensure(s).results.length,1);assert(!L.record(s,m));});
test('Shot probability equals actual hit, block and save formula; the special consumes energy only once',()=>{const g=Turn.create(F.match(setup(),rows,10),{short:true}),o=Turn.opts(g).find(x=>x.id==='dragon');assert(o);assert.equal(o.p,o.parts[0]*(1-o.parts[1])*(1-o.parts[2]));const p=Turn.active(g),id=g.serial;let f=Turn.commit(g,id,'dragon');assert(f.special);assert.equal(p.spent,16);assert.equal(Turn.commit(g,id,'dragon'),false);assert.equal(p.spent,16)})
test('Pass selector shows eligible short, lofted and leading options; changing an intended target changes the actual quote',()=>{
 const g=Turn.create(F.match(setup(),rows,778),{short:true}),a=Turn.active(g),near=F.get(g.m,'P10'),far=F.get(g.m,'P03');near.x=a.x+11;near.y=a.y+4;far.x=a.x-37;far.y=a.y+1;
 assert(Turn.target(g,near.id));const short=Turn.opts(g).find(x=>x.id==='pass'),lead=Turn.opts(g).find(x=>x.id==='through');assert.equal(short.to,near.id);assert.equal(lead.to,near.id);assert(lead.landing.x>near.x);
 assert(Turn.target(g,far.id));assert(!Turn.opts(g).some(x=>x.id==='pass'||x.id==='through'));const loft=Turn.opts(g).find(x=>x.id==='loft');assert.equal(loft.to,far.id);assert.notEqual(short.p,loft.p);assert.equal(Turn.commit(g,g.serial,'loft',near.id),false);assert.equal(g.round,0);
 const fx=Turn.commit(g,g.serial,'loft',far.id);assert(fx.user.label.includes(far.name));assert.equal(fx.mid.intended,far.id);
});
test('Receiver is never silently replaced if an explicitly chosen route becomes invalid',()=>{
 const g=Turn.create(F.match(setup(),rows,981),{short:true}),a=Turn.active(g),p=F.get(g.m,'P10');assert(Turn.target(g,p.id));p.x=.8;p.y=a.y;
 assert.equal(Turn.availableReceiver(g),null);assert(!Turn.opts(g).some(q=>q.to));assert(!Turn.commit(g,g.serial,'pass',p.id));assert.equal(g.round,0);
});
test('Completed through ball places exact named target ahead and subsequent planning clears the old selection',()=>{
 const g=Turn.create(F.match(setup(),rows,0),{short:true}),a=Turn.active(g),p=F.get(g.m,'P10');p.x=a.x+8;p.y=a.y+13;assert(Turn.target(g,p.id));
 const op=Turn.opts(g).find(x=>x.id==='through');assert(op);const x0=p.x;const fx=Turn.commit(g,g.serial,'through',p.id);assert.equal(fx.user.result,'успех');assert.equal(fx.mid.owner,p.id);assert(fx.mid.p[p.id].x>x0);assert(Turn.complete(g));assert.equal(g.target,null);
});
const Squad=require('./dist/squad');
test('Legacy save gets six stable reserves and three valid eleven-player formations without resetting progress',()=>{const s=setup();s.coins=637;s.p[8].energy=51;Squad.ensure(s);Squad.ensure(s);assert.equal(Squad.pool(s).length,17);for(const name of ['433','442','352']){assert(Squad.select(s,name));const x=Squad.shape(s);assert.equal(new Set(x.map(q=>q.id)).size,11);assert(x.every(q=>q.role===q.p.role))}assert.equal(s.coins,637);assert.equal(s.p[8].energy,51);});
test('Starting XI changes only eligible roles and is remembered independently per formation',()=>{const s=setup();Squad.ensure(s);Squad.select(s,'442');const before=Squad.sheet(s).slice(),idx=Squad.shape(s).findIndex(x=>x.role==='FW');assert.equal(Squad.replace(s,idx,'P23'),false);assert.equal(Squad.replace(s,idx,'P28'),before[idx]);Squad.select(s,'352');Squad.select(s,'442');assert.equal(Squad.sheet(s)[idx],'P28');const m=Squad.dress(s,F.match(s,rows,1));assert.equal(m.formation,'442');assert(m.players.find(x=>x.id==='P28'&&x.team===0));assert.equal(m.players.filter(x=>x.team===0&&x.role==='MF').length,4);assert.equal(m.players.filter(x=>x.team===0).length,11);});
test('Halftime substitution keeps 11, preserves slot and removes replaced player from targets; all three changes bounded',()=>{const s=setup();Squad.select(s,'442');const m=Squad.dress(s,F.match(s,rows,9)),g=Turn.create(m);assert(!Squad.substitute(g,'P09','P28'));g.phase='half';g.round=9;const old=F.get(m,'P09');old.spent=19;assert(Squad.substitute(g,'P09','P28'));assert(!F.get(m,'P09'));const incoming=F.get(m,'P28');assert.equal(incoming.slot,old.slot);assert.equal(incoming.hx,old.hx);assert.equal(incoming.entered,9);assert(!Squad.substitute(g,'P28','P09'));assert(!Squad.substitute(g,'P01','P24'));assert(Squad.substitute(g,'P01','P23'));assert(Squad.substitute(g,'P02','P24'));assert(!Squad.substitute(g,'P03','P25'));assert.equal(m.players.filter(p=>p.team===0).length,11);assert.equal(m.subs.length,3);assert(Turn.half(g));assert.equal(g.m.players.find(q=>q.id==='P28').hx,105-old.hx);});
test('After substitution settlement applies minutes to participants and not unused reserves',()=>{const s=setup();Squad.select(s,'442');const m=Squad.dress(s,F.match(s,rows,91)),g=Turn.create(m);g.phase='half';g.round=9;assert(Squad.substitute(g,'P09','P28'));m.phase='FINISHED';const a=Squad.known(s,'P09'),b=Squad.known(s,'P28'),unused=Squad.known(s,'P23');assert(F.settle(s,m));assert.equal(a.energy,89.5);assert.equal(b.energy,89.5);assert.equal(unused.energy,92);assert(!F.settle(s,m));});
const Ref=require('./dist/ref');
test('Offside at moment of pass: same line, behind ball, own half, restart exemptions and restored attack direction',()=>{
 const o=[{x:101},{x:82},{x:78}], b={x:74};assert(Ref.offside(b,{x:82.25},o,1));assert(!Ref.offside(b,{x:82},o,1));assert(!Ref.offside({x:86},{x:85},o,1));assert(!Ref.offside(b,{x:52.5},o,1));assert(!Ref.offside(b,{x:85},o,1,'corner'));assert(!Ref.offside(b,{x:85},o,1,'goalkick'));assert(!Ref.offside(b,{x:85},o,1,'throwin'));assert(Ref.offside(b,{x:85},o,1,'free'));assert(Ref.offside({x:31},{x:20},o.map(x=>({x:105-x.x})),-1));});
function offsideFixture(seed=0){const g=Turn.create(F.match(setup(),rows,seed),{short:true}),m=g.m;const p=F.get(m,'P10');p.x=86;p.y=35;const enemies=m.players.filter(x=>x.team===1);for(let i=0;i<enemies.length;i++){enemies[i].x=i===0?99:80-i*.5;enemies[i].y=i===0?34:12+i*3.92}assert(Turn.target(g,p.id));return [g,p]}
test('Successful pass to offside recipient stops play, skips AI, and yields one separate restart',()=>{
 const [g,p]=offsideFixture();const x=Turn.opts(g).find(a=>a.id==='through');assert(x?.offside);const fx=Turn.commit(g,g.serial,'through',p.id);assert.equal(fx.user.result,'офсайд при приёме');assert.equal(fx.rival,null);assert.equal(g.restart.kind,'offside');assert.equal(g.restart.team,1);assert.equal(g.round,1);assert(Turn.complete(g));assert.deepEqual(Turn.opts(g).map(a=>a.id),['resumeAway']);assert(Turn.commit(g,g.serial,'resumeAway'));assert.equal(g.round,2);
});
test('Onside run behind the defensive line is legal when onside at the kick snapshot',()=>{
 const [g,p]=offsideFixture();p.x=78;const x=Turn.opts(g).find(a=>a.id==='through');assert(x.landing.x>80);assert(!x.offside);const f=Turn.commit(g,g.serial,'through',p.id);assert.equal(f.user.result,'успех');assert.equal(f.mid.owner,p.id);assert.equal(f.mid.p[p.id].x,x.landing.x);assert.notEqual(g.restart?.kind,'offside');
});
test('An intercepted pass no longer penalises intended receiver merely standing offside',()=>{
 const [g,p]=offsideFixture(1900);const op=Turn.opts(g).find(a=>a.id==='pass');assert(op.offside);const f=Turn.commit(g,g.serial,'pass',p.id);assert.equal(f.user.result,'потеря мяча');assert.notEqual(g.restart?.kind,'offside');
});
test('Foul position uses both axes and booking yields a second yellow only when reckless again',()=>{
 assert(Ref.penalty({x:16.5,y:54.16},1));assert(!Ref.penalty({x:16.6,y:34},1));assert(!Ref.penalty({x:11,y:55},1));assert(Ref.penalty({x:94,y:34},-1));const q={};assert.equal(Ref.sanction(q,false),null);assert.equal(Ref.sanction(q,true),'жёлтая карточка');assert(!q.sentOff);assert.equal(Ref.sanction(q,true),'вторая жёлтая, удаление');assert(q.sentOff);
});
test('Failed risky tackle in the box can cause penalty and second yellow; removed player cannot defend or receive',()=>{
 let got;for(let seed=0;seed<5000&&got===undefined;seed++){
  const s=setup(),m=F.match(s,rows,seed),d=F.get(m,'P02'),o=F.get(m,'P20');d.x=15;d.y=35;d.yellows=1;o.x=10;o.y=35;m.owner=o.id;m.control=d.id;m.ball={x:o.x,y:o.y};const g=Turn.create(m);assert(Turn.target(g,d.id));
  const op=Turn.opts(g).find(a=>a.id==='slide');if(!op)continue;
  const f=Turn.commit(g,g.serial,'slide');
  if(g.restart?.kind==='pen'&&d.sentOff)got={g,d,f}
 }
 assert(got);const {g,d,f}=got;assert.equal(f.rival,null);assert(f.user.result.includes('удаление'));assert(!f.end.p[d.id]);assert(Turn.complete(g));assert(!Turn.target(g,d.id));assert.equal(Turn.opts(g).filter(a=>a.pen).length,3);const before=g.m.score.reduce((a,b)=>a+b);assert(Turn.commit(g,g.serial,'pen-left'));assert(g.m.score.reduce((a,b)=>a+b)-before<=1);
});
test('A penalty awarded on last exchange is played before final whistle without adding ordinary turns',()=>{
 const g=Turn.create(F.match(setup(),rows,51));const o=F.get(g.m,'P20');g.m.owner=o.id;g.m.control='P01';g.round=18;g.phase='show';g.restart={kind:'pen',team:1,point:{x:11,y:34},message:'пенальти'};
 assert(Turn.complete(g));assert(g.extension);assert.equal(g.phase,'choose');assert(Turn.commit(g,g.serial,'pen-mid'));assert.equal(g.round,18);assert(Turn.complete(g));assert.equal(g.phase,'end');assert.equal(g.m.phase,'FINISHED');
});
test('Ball exit awards the opposite team a throw-in at the first crossed line',()=>{
 assert.deepEqual(Ref.exit({x:100,y:3},{x:109,y:-10},0,0),{kind:'throwin',team:1,point:{x:100+9*3/13,y:0}});
 assert.deepEqual(Ref.exit({x:61,y:66},{x:61,y:69},1,0),{kind:'throwin',team:0,point:{x:61,y:68}});
 assert.equal(Ref.exit({x:50,y:34},{x:51,y:68},0,0),null);
});
test('Defender last touch awards corner; attacker last touch awards goal kick in both halves',()=>{
 for(const right of [0,1]){
  assert.deepEqual(Ref.exit({x:100,y:9},{x:106,y:8},1-right,right),{kind:'corner',team:right,point:{x:105,y:0}});
  assert.deepEqual(Ref.exit({x:100,y:62},{x:106,y:63},right,right),{kind:'goalkick',team:1-right,point:{x:99.5,y:41}});
  assert.deepEqual(Ref.exit({x:3,y:55},{x:-1,y:53},right,right),{kind:'corner',team:1-right,point:{x:0,y:68}});
 }
});
test('Clearance stops the exchange, then player chooses how to defend the throw-in',()=>{
 const g=Turn.create(F.match(setup(),rows,19)),a=F.get(g.m,'P02');
 a.x=16;a.y=31;g.m.owner=g.m.control=a.id;g.m.ball={x:16,y:31};
 const fx=Turn.commit(g,g.serial,'clear-touch');assert(fx);assert.equal(fx.rival,null);assert.equal(g.restart.kind,'throwin');assert.equal(g.restart.team,1);
 assert.equal(g.restart.point.y,0);assert.equal(g.round,1);assert(Turn.complete(g));
 const frozen=JSON.stringify(g.m);assert.deepEqual(Turn.opts(g).map(x=>x.id),['read-short','read-long']);assert.equal(JSON.stringify(g.m),frozen);
 const next=Turn.commit(g,g.serial,'read-short');assert.equal(next.rival.label,'Вбрасывание');assert.equal(g.round,2);assert.equal(g.restart,null);
});
function findRestart(kind,team){
 for(let seed=0;seed<1500;seed++){
  const m=F.match(setup(),rows,seed*619),g=Turn.create(m,{short:true}),p=Turn.own(g);
  if(team===0&&kind==='goalkick'){const rival=F.get(m,'P20');rival.x=23;rival.y=34;m.owner=rival.id;m.ball={x:23,y:34};assert(Turn.target(g,'P02'))}
  else {p.x=90;p.y=30;m.ball={x:90,y:30};}
  const fx=Turn.commit(g,g.serial,team===0&&kind==='goalkick'?'close':'shot');
  if(g.restart?.kind===kind&&g.restart.team===team)return [g,fx];
 }
 throw Error(kind+' not reached');
}
test('Missed shot awards away goal kick and a deflected shot opens an addressable attacking corner',()=>{
 const [away,f1]=findRestart('goalkick',1);assert.match(f1.user.result,/мимо.*Удар от ворот/);assert.equal(f1.rival,null);assert.equal(Turn.own(away).role,'GK');assert(Turn.complete(away));
 assert(Turn.commit(away,away.serial,'read-long').rival);
 const [g,fx]=findRestart('corner',0);assert.match(fx.user.result,/Угловой/);assert.equal(fx.rival,null);assert(Turn.complete(g));
 const rs=Turn.receivers(g).filter(z=>z.options.length);assert(rs.length>=2);
 assert(Turn.target(g,rs[0].id));const old=Turn.opts(g)[0];
 assert(Turn.target(g,rs[1].id));assert(!Turn.commit(g,g.serial,old.id,old.to));
 const cmd=Turn.opts(g)[0];assert.equal(cmd.to,rs[1].id);assert(!cmd.offside);
 assert.match(Turn.commit(g,g.serial,cmd.id,cmd.to).user.label,new RegExp(F.get(g.m,cmd.to).name));
});
test('Our goalkeeper can choose an exact recipient after the opponent misses',()=>{
 const [g,fx]=findRestart('goalkick',0);assert.match(fx.rival.result,/мимо.*Удар от ворот/);
 assert.equal(Turn.own(g).role,'GK');assert(Turn.complete(g));
 const receiver=Turn.receivers(g).find(r=>r.options.some(q=>q.id==='restart-long'));assert(receiver);assert(Turn.target(g,receiver.id));
 const cmd=Turn.opts(g).find(q=>q.id==='restart-long');assert.equal(cmd.to,receiver.id);assert(!cmd.offside);
 assert(Turn.commit(g,g.serial,cmd.id,receiver.id));
});
const Market=require('./dist/market');
test('Scout quote is free; one fixed-price in-game contract creates a persistent bench player',()=>{
 const s=setup(),before=JSON.stringify(s);
 assert.equal(Market.quote(s,'P29').fee,1000);assert.equal(JSON.stringify(s),before);
 const p=Market.sign(s,'P29');assert.equal(s.coins,0);assert.equal(p.id,'P29');
 assert.equal(Market.sign(s,p.id),null);assert.equal(Market.sign(s,'P30'),null);
 const r=JSON.parse(JSON.stringify(s));const m=Squad.dress(r,F.match(r,rows,42));
 assert.equal(m.bench.filter(a=>a.id===p.id).length,1);assert.equal(r.marketHistory.length,1);
 assert(Squad.replace(r,0,p.id));Squad.dress(r,m);
 assert.equal(m.players[0].id,p.id);assert.equal(m.players[0].number,29);
 assert.equal(new Set(m.players.slice(0,11).map(a=>a.number)).size,11);
 assert(Turn.create(m));assert(F.train(r,p.id,'keeper',1)>0);
});
test('Newcomers train up to their actual scouted potential and do not inherit missed days',()=>{
 const s=setup();s.day=23;const p=Market.sign(s,'P29');
 assert.equal(p.last,23);p.skills.save=91.9;
 assert(Math.abs(F.train(s,p.id,'keeper',1)-.1)<1e-8);
 assert.equal(F.train(s,p.id,'keeper',1),0);assert.equal(p.skills.save,92);
});
test('Transfer ledger prevents unaffordable, locked, and over-cap transactions',()=>{
 const s=setup();s.coins=10000;
 assert.equal(Market.sign(s,'P33'),null);assert.equal(Market.sign(s,'bogus'),null);
 for(const id of ['P29','P30','P31'])assert(Market.sign(s,id));
 const before=JSON.stringify(s);assert.equal(Squad.pool(s).length,20);
 assert.equal(Market.sign(s,'P32'),null);assert.equal(JSON.stringify(s),before);
 assert.equal(s.coins,6750);assert.equal(s.marketHistory.length,3);
});
test('Sale rejects starters; verified reserve sale clears saved formations and cannot mint coins',()=>{
 const s=setup();assert(Market.sign(s,'P30'));assert(Squad.replace(s,1,'P30'));
 assert.equal(Market.sell(s,'P30'),null);assert.equal(s.coins,0);
 assert(Squad.select(s,'442'));s.selected='P30';assert.equal(Market.sell(s,'P30'),650);
 assert.equal(Market.sell(s,'P30'),null);assert.equal(s.selected,'P09');
 assert(!Squad.sheet(s,'433').includes('P30'));assert.equal(Squad.sheet(s,'433').length,11);
 assert.equal(Market.sign(s,'P30'),null);assert.equal(s.coins,650);
});
const Academy=require('./dist/academy');
function graduate(s,id){const c=Academy.find(id);assert(Academy.start(s,id));
 for(const [i,r] of c.rounds.entries())assert(Academy.choose(s,c.id,i,r[5]).correct);
 return Academy.attempt(s,id);
}
test('Three academy scenarios save in order and qualifying does not spend coins or auto-enroll',()=>{
 let s=setup();const c=Academy.find('P37');assert.equal(Academy.enroll(s,c.id),null);
 const a=Academy.start(s,c.id);assert.equal(Academy.start(s,c.id),a);
 assert.equal(Academy.choose(s,c.id,1,1),null);
 assert.deepEqual(Academy.choose(s,c.id,0,0),{option:0,correct:true});
 assert.equal(Academy.choose(s,c.id,0,0),null);
 s=JSON.parse(JSON.stringify(s));assert.equal(Academy.attempt(s,c.id).answers.length,1);
 assert(Academy.choose(s,c.id,1,1).correct);assert(!Academy.choose(s,c.id,2,1).correct);
 assert.equal(Academy.status(s,c.id),'ready');assert(!Squad.known(s,c.id));assert.equal(s.coins,1000);
 const p=Academy.enroll(s,c.id);assert.equal(p.id,c.id);assert(p.academy);assert.equal(p.conf,74);assert.equal(p.potential,96);
 assert.equal(Academy.enroll(s,c.id),null);assert.equal(s.coins,1000);assert.equal(Market.exitQuote(s,c.id),null);
});
test('Failed trial cannot be retried the same day, starts clean tomorrow, and never buffs the team',()=>{
 const s=setup(),t=JSON.stringify(s.p);const c=Academy.find('P35');Academy.start(s,c.id);
 c.rounds.forEach((r,i)=>Academy.choose(s,c.id,i,(r[5]+1)%3));
 assert.equal(Academy.status(s,c.id),'retry');assert.equal(Academy.start(s,c.id),null);
 assert.equal(Academy.enroll(s,c.id),null);assert.equal(JSON.stringify(s.p),t);
 F.advance(s);assert.deepEqual(Academy.start(s,c.id).answers,[]);
});
test('Academy and transfers share the cap; a passed result survives a blocked admission',()=>{
 const s=setup();s.coins=5000;for(const id of ['P29','P30','P31'])assert(Market.sign(s,id));
 graduate(s,'P37');assert.equal(Academy.status(s,'P37'),'full');const old=JSON.stringify(s);
 assert.equal(Academy.enroll(s,'P37'),null);assert.equal(JSON.stringify(s),old);
 assert(Market.sell(s,'P29'));assert(Academy.enroll(s,'P37'));assert.equal(Squad.pool(s).length,20);
});
test('Academy graduate can enter a real league game as a substitute and act under the same ID',()=>{
 const s=setup();L.ensure(s);graduate(s,'P37');assert(Academy.enroll(s,'P37'));F.advance(s);
 const f=L.available(s),m=Squad.dress(s,F.match({...s,weather:f.weather},L.opponentRows(rows,f.opponent),95));m.fixture=f.key;
 const g=Turn.create(m);assert(m.bench.some(x=>x.id==='P37'));
 while(g.phase==='choose'){
  const x=Turn.opts(g)[0];assert(Turn.commit(g,g.serial,x.id));assert(Turn.complete(g));
 }
 assert.equal(g.phase,'half');assert(Squad.substitute(g,'P06','P37'));assert(Turn.half(g));
 assert(Turn.target(g,'P37'));assert(Turn.commit(g,g.serial,'cover'));assert.equal(g.fx.actor,'P37');
});
function finishDivision(s,win){
 const n=L.ensure(s).number;
 for(let i=0;i<14;i++){const f=L.next(s);s.day=f.day;
  assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'ladder-'+n+'-'+i,score:win?[6,0]:[0,6]}));
 }
 return L.outcome(L.ensure(s));
}
test('Season ladder keeps 56 unique directed fixtures per tier and different opponent IDs',()=>{
 const opponents=[];
 for(const d of L.ladder){
  const l={number:1,level:d.level,startDay:1};
  const pairs=new Set(L.rounds(l).flat().map(x=>x.home+':'+x.away));assert.equal(pairs.size,56);
  assert.equal(new Set(L.rounds(l).flat().flatMap(x=>[x.home,x.away])).size,8);
  const f=L.fixture(l,0);assert(d.clubs.includes(f.opponent));opponents.push(f.opponent.id);
 }
 assert.equal(new Set(opponents).size,4);
});
test('Legacy league without level retains played rounds, budget and exact oldest fixture keys',()=>{
 const s=setup();L.ensure(s);F.advance(s);const f=L.available(s);
 assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'legacy-fixture',score:[2,0]}));
 delete s.league.level;const old=JSON.parse(JSON.stringify(s)),coins=old.coins;
 const l=L.ensure(old);assert.equal(l.level,0);assert.equal(l.results[0].matches[0].goalsHome,2);
 assert.equal(old.coins,coins);assert.equal(L.next(old).key,'L1-R2');assert.equal(L.rollSeason(old),false);
});
test('Promotion changes the next clubs and keeps trained roster, academy and exact saved budget',()=>{
 let s=setup();L.ensure(s);graduate(s,'P37');assert(Academy.enroll(s,'P37'));
 assert(F.train(s,'P37','pass',1));const from=L.next(s).opponent;
 assert.deepEqual(finishDivision(s,true),{from:0,to:1,rank:1,movement:'up'});
 const balance=s.coins;const p=structuredClone(Squad.known(s,'P37'));assert(L.rollSeason(s));assert(!L.rollSeason(s));
 s=JSON.parse(JSON.stringify(s));assert.equal(L.ensure(s).level,1);assert.equal(s.coins,balance);
 assert.deepEqual(Squad.known(s,p.id),p);assert.equal(s.leagueHistory[0].movement,'up');
 const f=L.next(s);assert.notEqual(f.opponent.id,from.id);assert.equal(f.day,s.day+1);assert.match(f.key,/D1/);
 const m=Squad.dress(s,F.match(s,L.opponentRows(rows,f.opponent),52));
 assert(m.bench.some(x=>x.id===p.id));assert(m.players.some(x=>x.id===L.opponentRows(rows,f.opponent)[12][0]));
});
test('Relegation respects bottom boundary, and top-tier title archives exactly once',()=>{
 const s=setup();const l=L.ensure(s);l.level=1;assert.equal(finishDivision(s,false).movement,'down');
 assert(L.rollSeason(s));assert.equal(s.league.level,0);
 assert.equal(finishDivision(s,false).movement,'stay');assert(L.rollSeason(s));assert.equal(s.league.level,0);
 s.league.level=3;assert.equal(finishDivision(s,true).movement,'champion');assert(L.rollSeason(s));
 assert.equal(s.league.level,3);assert.equal(s.worldTitles,1);assert(!L.rollSeason(s));assert.equal(s.worldTitles,1);
});
const Cup=require('./dist/cup');
test('Cup uses free days and advancing from quarters leaves championship standings unchanged',()=>{
 const s=setup();L.ensure(s);const w=Cup.next(s);assert.equal(w.day,5);assert(!Cup.available(s));
 s.day=w.day;assert(L.available(s));assert(!Cup.available(s));
 for(let day=2;day<=4;day+=2){s.day=day;const f=L.available(s);assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'league-before-'+day,score:[1,0]}));}
 s.day=w.day;const t=JSON.stringify(L.standings(L.ensure(s))),m={phase:'FINISHED',cupKey:w.key,players:[],score:[1,1],extraTime:true,penalties:[5,4]};
 assert.deepEqual(Cup.record(s,m),{win:true,award:80,finished:false});assert.equal(Cup.record(s,m),false);
 assert.equal(JSON.stringify(L.standings(L.ensure(s))),t);assert.equal(s.coins,1080);
 assert.equal(Cup.next(s).title,'Полуфинал');assert.equal(Cup.ensure(s).rounds[0][0].penalties[0],5);
});
test('Unresolved draws and abandoned cups are rejected; defeat resolves the remaining bracket once',()=>{
 const s=setup();L.ensure(s);L.ensure(s).startDay=-50;L.ensure(s).results=Array.from({length:14},()=>({matches:[]}));
 const w=Cup.available(s);const m={phase:'FINISHED',cupKey:w.key,players:[],score:[0,0]};
 assert.equal(Cup.record(s,m),false);m.score=[0,1];m.phase='LIVE';assert.equal(Cup.record(s,m),false);
 m.phase='FINISHED';assert.deepEqual(Cup.record(s,m),{win:false,award:0,finished:true});assert.equal(Cup.record(s,m),false);
 const c=Cup.ensure(s);assert(c.eliminated);assert.notEqual(c.winner,'ray');assert.deepEqual(c.rounds.map(r=>r.length),[4,2,1]);assert.equal(s.coins,1000);assert.equal(s.played,0);
});
test('Cup champion earns 80 + 120 + 240 without touching standard league rewards or duplicating the title',()=>{
 const s=setup();L.ensure(s).startDay=-50;L.ensure(s).results=Array.from({length:14},()=>({matches:[]}));
 for(let i=0;i<3;i++){const f=Cup.available(s),m=F.match(s,rows,100+i);m.phase='FINISHED';m.cupKey=f.key;m.score=[2,1];
  assert.equal(F.settle(s,m),false);assert(Cup.record(s,m));assert.equal(Cup.record(s,m),false);
 }
 assert.equal(s.cupTitles,1);assert.equal(Cup.ensure(s).winner,'ray');assert.equal(s.coins,1440);assert.equal(s.played,0);
});
test('Cup plays two extra halves at the original rate then alternates real penalty directions without changing score',()=>{
 const m=F.match(setup(),rows,314);m.cupKey='C-test';
 // Create the actual cup state at a simulated regulation whistle.
 const cup=Turn.create(m);cup.round=18;cup.phase='show';m.half=2;
 assert(Turn.complete(cup));assert.equal(cup.phase,'extraStart');assert.equal(Turn.minutes(cup),90);
 assert(Turn.half(cup));assert.equal(m.half,1);assert.equal(cup.maxTurns,24);
 cup.round=21;cup.phase='show';assert(Turn.complete(cup));assert.equal(cup.phase,'half');assert.equal(Turn.minutes(cup),105);assert(Turn.half(cup));assert.equal(m.half,2);
 cup.round=24;cup.phase='show';assert(Turn.complete(cup));assert.equal(cup.phase,'shoot');assert.equal(Turn.minutes(cup),120);
 let turns=0;
 while(cup.phase==='shoot'&&turns<100){const id=cup.serial,memo=m.seed;assert.equal(Turn.kickout(cup,id,7),false);assert.equal(m.seed,memo);
  const x=Turn.kickout(cup,id,turns%3);assert.equal(x.team,turns%2);assert.equal(Turn.kickout(cup,id,0),false);turns++;}
 assert.equal(cup.phase,'end');assert.equal(m.phase,'FINISHED');assert.deepEqual(m.score,[0,0]);assert.notEqual(m.penalties[0],m.penalties[1]);
});
test('Sudden death waits for both kicks at an equal 4–4',()=>{
 const m=F.match(setup(),rows,17);m.cupKey='test';const g=Turn.create(m);
 g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 g.shoot.goals=[4,4];g.shoot.counts=[5,5];g.shoot.team=0;
 assert(Turn.kickout(g,g.serial,1));assert.equal(g.phase,'shoot');assert.equal(g.shoot.team,1);
 assert(Turn.kickout(g,g.serial,1));assert.equal(g.shoot.counts[0],g.shoot.counts[1]);
 assert.equal(g.phase,g.shoot.goals[0]===g.shoot.goals[1]?'shoot':'end');
});
const Story=require('./dist/story');
test('A narrative choice changes real match skills, persists once, and does not alter economy or fixture',()=>{
 let s=setup();const f=L.next(s),p=Story.hero(s),expected=Story.effects(p,Story.find('locker').options[0]);
 const before=F.skill(p,'shot',f.weather),receipt=Story.choose(s,'locker','breathe');
 assert.deepEqual(receipt.delta,expected);assert(F.skill(p,'shot',f.weather)>before);assert.equal(s.coins,1000);assert.equal(s.day,1);
 const g=Turn.create(Squad.dress(s,F.match({...s,weather:f.weather},rows,67)));
 assert.equal(F.get(g.m,p.id).focus,p.focus);assert.equal(F.get(g.m,p.id).stress,p.stress);
 s=JSON.parse(JSON.stringify(s));const frozen=JSON.stringify(s);
 assert.equal(Story.choose(s,'locker','play'),null);assert.equal(JSON.stringify(s),frozen);
 assert.equal(L.next(s).key,f.key);assert.equal(Story.status(s,'locker'),'seen');
});
test('Story chapters unlock from championship receipts, not rehearsals; selections have different costs',()=>{
 const s=setup(),other=setup();assert(Story.choose(s,'locker','breathe'));assert(Story.choose(other,'locker','play'));
 assert.notEqual(Story.hero(s).energy,Story.hero(other).energy);
 assert.notEqual(Story.callback(s,Story.find('photos')),Story.callback(other,Story.find('photos')));
 assert.equal(Story.choose(s,'photos','listen'),null);
 const demo=F.match(s,rows,4);demo.phase='FINISHED';assert(F.settle(s,demo));assert.equal(Story.status(s,'photos'),'locked');
 F.advance(s);const f=L.available(s);assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'story-qualifying',score:[2,0]}));
 assert.equal(Story.status(s,'photos'),'ready');const e=Story.choose(s,'photos','listen');
 assert.equal(F.bond(Story.hero(s),'emilia').trust,6);assert(e.delta.some(d=>d.k==='emilia'&&d.to===6));
 assert.equal(Story.status(s,'rain'),'locked');assert.equal(Story.status(s,'station'),'locked');
});
test('Reading a completed scene and inspecting other choices do not reapply any emotional changes',()=>{
 const s=setup();assert(Story.choose(s,'locker','play'));const snapshot=JSON.stringify(s);
 for(const c of Story.chapters){Story.entry(s,c.id);for(const o of c.options)Story.effects(Story.hero(s),o);}
 assert.equal(JSON.stringify(s),snapshot);
});
const MatchSave=require('./dist/matchsave');
test('Reload preserves chosen recipient, move, serial and RNG before committing the turn',()=>{
 let s=setup();const g=Turn.create(F.match(s,rows,31),{short:true});assert(MatchSave.begin(s,g,'short'));
 assert.equal(MatchSave.begin(s,g,'short'),null);
 const a=Turn.active(g);assert(Turn.plan(g,a.x+5,a.y+2));assert(Turn.target(g,'P10'));
 assert(MatchSave.update(s,g));const wire=JSON.stringify(s),saved=MatchSave.read(JSON.parse(wire)).g;
 assert.equal(saved.target,'P10');assert.deepEqual(saved.plan,g.plan);assert.equal(saved.m.seed,g.m.seed);
 const o=Turn.opts(saved).find(o=>o.to==='P10');assert(o);assert(Turn.commit(saved,saved.serial,o.id,o.to));
});
test('Restoring an animated turn does not roll again and preserves the same next turn',()=>{
 const s=setup(),g=Turn.create(F.match(s,rows,29));assert(MatchSave.begin(s,g,'friendly'));
 const serial=g.serial,o=Turn.opts(g)[0];assert(Turn.commit(g,serial,o.id));assert(MatchSave.update(s,g));
 const saved=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert.equal(saved.phase,'show');assert.equal(Turn.commit(saved,serial,o.id),false);
 Turn.complete(g);Turn.complete(saved);assert.deepEqual(saved,g);
});
test('Halftime lineup change persists and terminal settlement across refresh runs only once',()=>{
 let s=setup(),m=Squad.dress(s,F.match(s,rows,66)),g=Turn.create(m);MatchSave.begin(s,g,'friendly');
 g.phase='half';g.round=9;assert(Squad.substitute(g,'P09','P28'));
 s=JSON.parse(JSON.stringify(s));g=MatchSave.read(s).g;assert.equal(g.m.subs[0].inId,'P28');assert(Turn.half(g));
 g.round=18;g.phase='show';Turn.complete(g);
 assert(MatchSave.update(s,g));assert.equal(MatchSave.settle(s,g,(r)=>F.settle(s,r)),100);
 s=JSON.parse(JSON.stringify(s));g=MatchSave.read(s).g;
 assert.equal(MatchSave.settle(s,g,()=>{assert.fail('duplicate reward')}),100);
 assert.equal(s.coins,1100);assert.equal(s.played,1);
 assert(MatchSave.clear(s,g.m.matchId));assert.equal(MatchSave.read(s),null);
});
test('Cup shootout restores the exact next kicker and prior series score',()=>{
 const s=setup(),m=F.match(s,rows,113);m.cupKey='C-test';const g=Turn.create(m);MatchSave.begin(s,g,'cup');
 g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 assert(Turn.kickout(g,g.serial,1));const p=Turn.shooter(g);
 const restore=MatchSave.read(JSON.parse(JSON.stringify(s))).g;assert.equal(restore.shoot.team,1);
 assert.equal(Turn.shooter(restore).id,p.id);assert.deepEqual(restore.shoot.goals,g.shoot.goals);
 assert(Turn.kickout(restore,restore.serial,2));
});
const Pitch=require('./dist/pitch');
test('Resolving nearby shirts uses IDs, never silently selects one of two overlapping teammates',()=>{
 const list=[{id:'P10',x:150,y:90},{id:'P11',x:154,y:89},{id:'rival',x:151,y:90,eligible:false}];
 assert.deepEqual(Pitch.hit(list,150,90,{touch:true}),{kind:'choice',ids:['P10','P11']});
 assert.deepEqual(Pitch.hit([...list].reverse(),150,90,{touch:true}),{kind:'choice',ids:['P10','P11']});
 assert.deepEqual(Pitch.hit(list,137,90,{touch:false,scale:3}),{kind:'empty',ids:[]});
 assert.deepEqual(Pitch.hit([...list,{id:'P06',x:100,y:100}],100,100,{touch:true}),{kind:'direct',ids:['P06']});
});
test('Pitch tags stay inside the field on both viewport edges',()=>{
 for(const dim of [[345,330],[695,375],[1180,560]])for(const y of [0,dim[1]])for(const x of [0,dim[0]]){
  const [w,h]=dim,r=Pitch.label(x,y,w,h,100,x===0);
  assert(r.left>=4&&r.top>=4);assert(r.left+r.width<=w-4&&r.top+r.height<=h-4);
 }
});
const Cinema=require('./dist/cinema');
test('The five signature moves map to different art and keeper, defence, midfield and forward cues',()=>{
 const glyphs=new Set(),roles=new Set();
 for(const move of ['dragon','ghost','split','wall','hands']){
  const d=Cinema.describe({move,special:true,user:{result:'сейв'}},{name:'Игрок',team:0},{name:'Другой',team:move==='split'?0:1});
  assert.equal(d.teammate,move==='split');assert.equal(d.feedback,'сейв');assert.match(Cinema.frame(d,'',''),new RegExp(d.label));
  glyphs.add(d.icon);roles.add(d.role);
 }
 assert.equal(glyphs.size,5);assert.equal(roles.size,4);assert.equal(Cinema.describe({move:'shot',special:false},{name:'Игрок'},null),null);
 assert(Cinema.describe({special:true,user:{label:'Пас вразрез → Рен'}},{name:'Игрок'},null));
});
test('Cinematic descriptions and skipping the replay never recompute the accepted special move',()=>{
 const g=Turn.create(F.match(setup(),rows,10),{short:true}),a=Turn.active(g);
 const fx=Turn.commit(g,g.serial,'dragon');assert.equal(fx.move,'dragon');assert.equal(a.spent,16);
 const before=JSON.stringify(g.m), seed=g.m.seed;assert(Cinema.describe(fx,a,F.get(g.m,fx.foe)));
 assert.equal(JSON.stringify(g.m),before);assert(Turn.complete(g));assert(!Turn.complete(g));
 assert.equal(a.spent,16);assert.equal(g.m.seed,seed);assert.equal(g.round,1);
});
function resonanceFixture(seed,experience=2){
 const m=F.match(setup(),rows,seed),g=Turn.create(m,{short:true}),a=Turn.own(g),b=F.get(m,'P10');
 a.bond=b.bond=66;b.x=a.x+9;b.y=a.y+4;
 for(const p of m.players.filter(x=>x.team===1)){p.x=p.role==='GK'?100:90;p.y=34+(p.slot%2?1:-1)*p.slot*2}
 m.links[F.pairKey(a.id,b.id)]=experience;
 assert(Turn.target(g,b.id));return {g,a,b};
}
test('Double Resonance binds both exact participants and only unlocks for a practiced energetic pair',()=>{
 const {g,a,b}=resonanceFixture(1,1);
 assert(!Turn.opts(g).some(o=>o.id==='resonance'));
 g.m.links[F.pairKey(a.id,b.id)]=2;
 const combo=Turn.opts(g).find(o=>o.id==='resonance');assert(combo);assert.equal(combo.to,b.id);assert.equal(combo.p,combo.p1*combo.p2);
 const state=JSON.stringify(g.m);assert(!Turn.commit(g,g.serial,'resonance','P11'));assert.equal(JSON.stringify(g.m),state);
 b.spent=b.energy-23;assert(!Turn.opts(g).some(o=>o.id==='resonance'));
});
test('Double Resonance returns the ball in one committed turn and spends both specials only once',()=>{
 const {g,a,b}=resonanceFixture(0), c=Turn.opts(g).find(o=>o.id==='resonance');
 assert(c&&!c.offside&&!c.returnFlag);const start=g.serial;
 const fx=Turn.commit(g,start,'resonance',b.id);assert.match(fx.user.result,/стенка удалась/);
 assert.equal(fx.mid.owner,b.id);assert.equal(fx.end.p[a.id].x,c.landing.x);assert.equal(fx.to,b.id);assert.equal(g.round,1);
 assert.equal(a.spent,16);assert.equal(b.spent,16);assert(g.m.superUsed[a.id]);assert(g.m.superUsed[b.id]);assert(!Turn.commit(g,start,'resonance',b.id));
});
test('Only completed legal passes train exact pairs; a finished match carries the learning to the next roster',()=>{
 const {g,a,b}=resonanceFixture(0,0),m=g.m;
 assert(Turn.commit(g,g.serial,'pass',b.id));const key=F.pairKey(a.id,b.id);assert.equal(m.links[key],1);
 assert.equal(m.links[F.pairKey(a.id,'P11')],undefined);
 const s=setup();m.phase='FINISHED';assert(F.settle(s,m));
 const next=F.match(JSON.parse(JSON.stringify(s)),rows,51);assert.equal(next.links[key],1);
 const [off,p]=offsideFixture(1900);assert(Turn.commit(off,off.serial,'pass',p.id));assert.equal(off.m.links[F.pairKey('P09',p.id)],undefined);
});
const Plans=require('./dist/tactics');
test('4–2–3–1 has two distinct midfielder lines and eleven eligible starters',()=>{
 const s=setup();assert(Squad.select(s,'4231'));const q=Squad.shape(s),m=Squad.dress(s,F.match(s,rows,22));
 assert.equal(q.length,11);assert.equal(new Set(q.map(p=>p.id)).size,11);
 assert.equal(q.filter(p=>p.role==='MF'&&p.x===30).length,2);assert.equal(q.filter(p=>p.role==='MF'&&p.x===42).length,3);
 assert.equal(m.players.filter(p=>p.team===0&&p.role==='FW').length,1);
});
test('Choosing tactics changes match probabilities without advancing clock, moving players or rolling RNG',()=>{
 const s=setup();const make=style=>{const m=F.match({...s,playStyle:style},rows,67),g=Turn.create(m,{short:true});assert(Turn.target(g,'P10'));return g;};
 const normal=make('balanced'),keep=make('possession'),fast=make('counter');const receive=(g,id)=>Turn.opts(g).find(q=>q.id===id).p;
 assert(receive(keep,'pass')>receive(normal,'pass'));assert(receive(keep,'hold')>receive(normal,'hold'));assert(receive(fast,'hold')<receive(normal,'hold'));assert(receive(fast,'through')>receive(normal,'through'));
 for(const g of [normal,keep,fast]){assert.equal(g.m.seed,normal.m.seed);assert.equal(g.m.time,0);assert.deepEqual(Turn.snap(g),Turn.snap(normal))}
});
test('Tactical settings survive persistence; a halftime change does not overwrite the season default',()=>{
 const s=setup();assert(Plans.set(s,'press'));assert(!Plans.set(s,'fake'));const g=Turn.create(F.match(s,rows,44));
 assert(!Plans.swap(g,'block'));g.phase='half';g.round=9;assert(Plans.swap(g,'block'));assert.equal(g.m.playStyle,'block');
 assert.equal(s.playStyle,'press');assert(Turn.half(g));assert.equal(g.m.playStyle,'block');
 const restored=JSON.parse(JSON.stringify(g));assert.equal(restored.m.playStyle,'block');assert.deepEqual(Plans.read(undefined),Plans.plans.balanced);
});
test('Press improves tackle probability but spends extra energy; low block shifts the line towards our goal',()=>{
 const make=style=>{const m=F.match({...setup(),playStyle:style},rows,38),g=Turn.create(m),p=F.get(m,'P02'),o=F.get(m,'P20');p.x=28;p.y=17;o.x=32;o.y=17;m.owner=o.id;m.ball={x:o.x,y:o.y};assert(Turn.target(g,p.id));return {g,p,o};};
 const press=make('press'),normal=make('balanced'),block=make('block');
 const steal=x=>Turn.opts(x.g).find(op=>op.id==='tackle').p;assert(steal(press)>steal(normal));
 const shape=x=>Plans.shape(x.g.m,x.p,x.o,1);
 assert(shape(block).x<shape(normal).x);assert(Math.abs(shape(block).y-34)<Math.abs(shape(normal).y-34));
 assert(Turn.commit(press.g,press.g.serial,'cover'));assert(Turn.commit(normal.g,normal.g.serial,'cover'));assert.equal(press.p.spent-normal.p.spent,2);
});
const Plan=require('./dist/training');
test('weekly schedules use role defaults, preserve independent edits and repeat after day 7',()=>{
 const s=setup();assert.equal(Plan.options(s,'P01')[0],'keeper');assert.equal(Plan.options(s,'P09')[0],'aim');
 assert(Plan.edit(s,'P09',0,'pass'));assert.equal(Plan.options(s,'P01')[0],'keeper');
 assert.equal(Plan.edit(s,'P09',0,'constructor'),false);
 for(let i=0;i<7;i++)F.advance(s);
 const q=JSON.parse(JSON.stringify(s));assert.equal(Plan.week(q),1);assert.equal(Plan.options(q,'P09')[0],'pass');assert.equal(Plan.receipt(q,'P09'),null);
});
test('auto-training uses .55 once, no record, real stat gain and fixed energy cost',()=>{
 const s=setup(),p=s.p[8],x=p.skills.shot;
 const r=Plan.apply(s,p.id);assert.equal(r.mode,'auto');assert.equal(r.energy,-12);assert(r.gain>0);assert.equal(p.skills.shot,x+r.gain);
 assert.equal(s.records[p.id+':aim'],undefined);assert.equal(Plan.apply(s,p.id),null);assert.equal(p.energy,80);
 assert.equal(Plan.edit(s,p.id,0,'rest'),false);assert.equal(Plan.receipt(JSON.parse(JSON.stringify(s)),p.id).mode,'auto');
});
test('completing the planned drill manually prevents a duplicate automatic session',()=>{
 const s=setup(),p=s.p[8];assert.equal(Plan.finish(s,p.id,'aim',.8),false);const result=F.train(s,p.id,'aim',.8);
 assert(Plan.finish(s,p.id,'aim',result));assert.equal(Plan.apply(s,p.id),null);assert.equal(s.records[p.id+':aim'],80);
});
test('rest is real recovery only if no drill was played; training resumes the next day',()=>{
 const s=setup(),p=s.p[8];p.energy=35;p.stress=45;assert(Plan.edit(s,p.id,0,'rest'));
 assert.deepEqual(Plan.apply(s,p.id),{k:'rest',mode:'rest',gain:0,energy:16});assert.equal(p.stress,33);
 assert.equal(F.train(s,p.id,'aim',1),null);assert.equal(Plan.apply(s,p.id),null);F.advance(s);assert(F.train(s,p.id,'aim',1)>0);
 const b=setup();F.train(b,'P09','aim',.6);assert(Plan.edit(b,'P09',0,'rest'));assert.equal(Plan.status(b,'P09'),'worked');assert.equal(Plan.apply(b,'P09'),null);
});
test('bundled academy UI persists plan choice and one automatic session across reload',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const el=()=>({innerHTML:'',handlers:{},children:[],addEventListener(k,f){this.handlers[k]=f},querySelector(){return null},insertAdjacentHTML(){}});
  const map=new Map(), get=k=>{if(!map.has(k))map.set(k,el());return map.get(k)};
  const box=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  box.window=box;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],box);
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
  return get('#root');
 }
 const view=boot();assert.match(view.innerHTML,/План на неделю/);
 view.handlers.change({target:{matches:()=>true,dataset:{planSlot:'0'},value:'pass'}});
 assert.match(view.innerHTML,/value="pass" selected/);
 view.handlers.click({target:{closest:()=>({dataset:{action:'runTrainingPlan'}})}});
 assert.match(view.innerHTML,/Автотренировка: 55%/);assert.doesNotMatch(view.innerHTML,/>Провести автотренировку</);
 const s=JSON.parse(saved.get('rising-stars-v1'));assert.equal(s.p[8].energy,80);assert.equal(s.trainingPlan.P09.days[0].k,'pass');assert.equal(s.records['P09:pass'],undefined);
 assert.match(boot().innerHTML,/Автотренировка: 55%/);
});
const ReadPlay=require('./dist/readplay');
test('T13 uses deterministic five unique snapshots, one answer per round and true 0 to 100 grading',()=>{
 const g=ReadPlay.create(19),same=ReadPlay.create(19),different=ReadPlay.create(33);
 assert.deepEqual(g,same);assert.notDeepEqual(g.rounds.map(x=>x.title),different.rounds.map(x=>x.title));assert.equal(ReadPlay.score(g),null);
 assert.equal(ReadPlay.next(g),false);const titles=new Set();
 for(let i=0;i<5;i++){const r=ReadPlay.current(g);titles.add(r.title);assert(ReadPlay.choose(g,r.choices.find(c=>c[2]===100)[0]));assert.equal(ReadPlay.choose(g,r.choices[0][0]),false);assert(ReadPlay.next(g))}
 assert.equal(titles.size,5);assert.equal(ReadPlay.score(g),1);assert.equal(ReadPlay.next(g),false);assert.equal(ReadPlay.current(g),undefined);
});
test('bundled T13 holds the result, supports cancel, and applies the accepted hour once',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();let fail=false;
 const el=()=>({innerHTML:'',handlers:{},children:[],addEventListener(k,f){this.handlers[k]=f},querySelector(){return null},insertAdjacentHTML(){}});
 const map=new Map(), get=k=>{if(!map.has(k))map.set(k,el());return map.get(k)};
 const box=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>{if(fail)throw Error('quota');saved.set(k,v)}}});
 box.window=box;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],box);
 const root=get('#root'),act=(event,node,id)=>node.handlers.click({target:{closest:()=>({dataset:{[event]:id}})}});
 act('tab',get('#tabs'),'academy');assert.match(root.innerHTML,/Чтение игры/);
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),before=read().p[8].energy;
 const answer=()=>{const v='readChoice:'+vm.runInContext('ReadPlay.current(d.game).choices.find(c=>c[2]===100)[0]',box);act('action',root,v);act('action',root,v);act('action',root,'readNext')};
 const begin=()=>{act('action',root,'drill:readplay');act('action',root,'readLevel:hard');answer();assert.match(root.innerHTML,/Проба без начисления/);assert.equal(read().p[8].energy,before);act('action',root,'readRated');assert.equal(vm.runInContext('d.game.level',box),'hard');for(let i=0;i<5;i++)answer();};
 const baseline=read();
 begin();assert.match(root.innerHTML,/Результат ещё не применён/);assert.deepEqual(read(),baseline);
 act('action',root,'closeDrill');act('action',root,'claimDrill');assert.deepEqual(read(),baseline);
 begin();assert.match(root.innerHTML,/опыт \+10/);fail=true;act('action',root,'claimDrill');assert.match(root.innerHTML,/Энергия не списана/);assert.deepEqual(read(),baseline);fail=false;act('action',root,'claimDrill');act('action',root,'claimDrill');act('action',root,'readNext');
 assert.match(root.innerHTML,/энергия −12/);assert.equal(read().p[8].energy,before-12);assert.equal(read().trained['P09:readplay'],1);assert.equal(read().records['P09:readplay:hard'],100);assert.equal(read().records['P09:readplay:easy'],undefined);
 assert.equal(read().trainingHours.byPlayer.P09.length,1);const [event]=read().trainingHours.byPlayer.P09;
 assert.equal(event.key,'readplay');assert.equal(event.end-event.start,60);
 assert.equal(read().p[8].matchXp,10);
});
test('club facilities upgrade only the quoted tier once, persist and never allow debt or skipping',()=>{
 const s=setup();assert.equal(F.baseLevel(s),0);assert.equal(F.improveBase(s,1),false);
 assert.equal(F.improveBase(s,0).price,1000);assert.equal(s.coins,0);assert.equal(F.improveBase(s,0),false);
 assert.equal(F.improveBase(s,1),false);const q=JSON.parse(JSON.stringify(s));assert.equal(F.baseLevel(q),1);q.coins=7500;
 assert.equal(F.improveBase(q,1).boost,15);assert.equal(F.improveBase(q,2).boost,23);assert.equal(q.coins,0);assert.equal(F.improveBase(q,3),false);
});
test('facilities increase actual skill gains by advertised bonus without inflating energy, record or match skill directly',()=>{
 const a=setup(),b=setup();F.improveBase(b,0);
 assert.equal(F.skill(a.p[8],'shot',a.weather),F.skill(b.p[8],'shot',b.weather));
 const x=F.train(a,'P09','aim',.7),y=F.train(b,'P09','aim',.7);
 assert(Math.abs(y/x-1.08)<1e-10);assert.equal(a.p[8].energy,b.p[8].energy);assert.equal(a.records['P09:aim'],b.records['P09:aim']);
 const c=setup(),d=setup();F.improveBase(d,0);
 const c1=Plan.apply(c,'P09'),d1=Plan.apply(d,'P09');assert(Math.abs(d1.gain/c1.gain-1.08)<1e-10);assert.equal(d.records['P09:aim'],undefined);
});
test('starter can captain; bench or sent-off captain hands over without losing club preference',()=>{
 const s=setup();Squad.ensure(s);assert.equal(Squad.clubCaptain(s).id,'P02');assert.equal(Squad.appoint(s,'P24'),false);
 assert(Squad.appoint(s,'P09'));const g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 assert.equal(Squad.matchCaptain(g.m).id,'P09');
 g.phase='half';g.round=9;assert(Squad.substitute(g,'P09','P28'));
 assert.equal(Squad.matchCaptain(g.m).id,'P02');F.get(g.m,'P02').sentOff=true;
 assert.equal(Squad.matchCaptain(g.m).role,'MF');assert.equal(s.captain,'P09');
});
test('captain talk is limited to regulation halftime, persists, improves live teammates without reroll or extra turn',()=>{
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 assert.equal(Squad.rally(g),null);
 g.phase='half';g.round=9;g.m.phase='HALF_TIME';const before=g.m.seed,serial=g.serial,p=F.get(g.m,'P09'),r=F.get(g.m,'P10'),rival=g.m.players.find(q=>q.team===1),old=F.skill(p,'shot',g.m.weather);
 r.sentOff=true;const m0=r.mot,m1=rival.mot;const speech=Squad.rally(g);
 assert.deepEqual(speech,{id:'P02',name:'Дан Рок',mot:7,stress:5,reached:9});assert(F.skill(p,'shot',g.m.weather)>old);assert.equal(r.mot,m0);assert.equal(rival.mot,m1);
 assert.equal(g.round,9);assert.equal(g.m.seed,before);assert.equal(g.serial,serial);assert.deepEqual(g.m.score,[0,0]);
 const saveBox={};MatchSave.begin(saveBox,g,'friendly');const restored=MatchSave.read(JSON.parse(JSON.stringify(saveBox))).g;
 assert.equal(Squad.rally(restored),null);assert.equal(restored.captainTalk.id,'P02');assert.equal(F.get(restored.m,'P09').mot,p.mot);assert.equal(s.p[8].mot,77);
 g.captainTalk=null;g.extra=true;assert.equal(Squad.rally(g),null);
});
test('city cinema waits for opening, credits mood once at the stated cost and advances only that player',()=>{
 const s=setup(),p=s.p[8];assert.equal(F.cityStatus(s,p.id,'cinema').reason,'early');assert.equal(F.visit(s,p.id,'cinema'),false);
 assert.equal(s.coins,1000);assert(F.waitCity(s,p.id,'cinema'));assert.equal(F.cityMinute(s,p.id),960);assert.equal(F.waitCity(s,p.id,'cinema'),false);
 assert(F.visit(s,p.id,'cinema'));assert.equal(s.coins,960);assert.equal(F.cityMinute(s,p.id),1080);assert.equal(p.happy,89);
 assert.equal(F.cityMinute(s,'P01'),480);assert.equal(F.visit(s,p.id,'cinema'),false);
 const restored=JSON.parse(JSON.stringify(s));assert.equal(F.cityMinute(restored,p.id),1080);F.advance(restored);assert.equal(F.cityMinute(restored,p.id),480);
});
test('clinic closing and evening dialogue reject before changing time, coins or player stats',()=>{
 const s=setup(),p=s.p[8];p.energy=35;assert(F.waitCity(s,p.id,'clinic'));assert(F.visit(s,p.id,'clinic'));
 assert.equal(F.cityMinute(s,p.id),585);assert.equal(p.energy,47);assert.equal(p.medicalUntil,2);
 const b=setup();b.cityTimes={P09:1075};assert.equal(F.visit(b,'P09','clinic'),false);assert.equal(F.cityMinute(b,'P09'),1075);
 b.cityTimes.P09=1360;assert.equal(F.talk(b,'P09','emilia',0),false);assert.equal(F.cityMinute(b,'P09'),1360);assert.equal(F.bond(b.p[8],'emilia').trust,0);
});
const Reports=require('./dist/matchreport');
test('real turns archive a single score-checked report after the match, but not during it or in tutorial',()=>{
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 assert.equal(Reports.record(s,g,'friendly'),false);
 for(let i=0;i<60&&g.phase!=='end';i++){if(g.phase==='half'){Turn.half(g);continue}const o=Turn.opts(g).find(q=>q.id==='shot')??Turn.opts(g)[0];assert(Turn.commit(g,g.serial,o.id));assert(Turn.complete(g));}
 assert.equal(g.phase,'end');const n=Reports.record(s,g,'friendly');assert(n.turns.length>=18);assert.equal(n.turns[0].minute,5);assert(!n.partial);assert.equal(n.turns.at(-1).minute,90);assert.deepEqual(n.turns.at(-1).score,n.score);
 assert.equal(Reports.record(s,g,'friendly'),false);assert.equal(Reports.record(s,g,'short'),false);
 const r=Reports.find(JSON.parse(JSON.stringify(s)),g.m.matchId);assert.deepEqual(r,n);assert.equal(r.turns.filter(x=>x.goal==='our').length,r.score[0]);
});
test('legacy mid-match restoration labels its first newly tracked move as partial',()=>{
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 const run=()=>{const o=Turn.opts(g).find(q=>q.id==='shot')??Turn.opts(g)[0];assert(Turn.commit(g,g.serial,o.id));assert(Turn.complete(g));};
 run();delete g.timeline;delete g.timelinePartial;run();assert(g.timelinePartial);assert.equal(g.timeline[0].minute,10);
});
const RivalTactics=require("./dist/tactics");
test('rival profiles match all eight club styles; late leading and trailing plans diverge with no RNG',()=>{
 const keys=new Set(L.division(0).clubs.map(x=>RivalTactics.rivalKey(x.style)));assert.equal(keys.size,8);
 const m={rivalPlan:'high',score:[1,0]};assert.equal(RivalTactics.response(m,70).press,7);assert.equal(RivalTactics.response(m,75).press,10);
 m.score=[0,1];assert.equal(RivalTactics.response(m,75).press,5);assert.equal(RivalTactics.response(m,75).depth,0);
 assert.equal(RivalTactics.response({score:[1,0]},85).press,0);
 const owner={team:0,x:45,y:34},p={team:1,hx:80,hy:17};
 const a=RivalTactics.shape({rivalPlan:'block',score:[0,0]},p,owner,-1,50),b=RivalTactics.shape({rivalPlan:'high',score:[0,0]},p,owner,-1,50);
 assert(a.x>b.x);assert(Math.abs(a.y-34)<Math.abs(b.y-34));
});
test('same accepted user action at 10.4 metres triggers a real high-press challenge the balanced rival does not make',()=>{
 const m=F.match(setup(),rows,22);m.rivalPlan='balance';const g=Turn.create(m),p=Turn.active(g);
 for(const q of m.players.filter(x=>x.team===1)){q.x=84;q.y=60;}const a=m.players.find(q=>q.team===1&&q.role==='DF');a.x=p.x+10.4;a.y=p.y;
 const h=structuredClone(g);h.m.rivalPlan='high';
 const x=Turn.commit(g,g.serial,'hold'),y=Turn.commit(h,h.serial,'hold');
 assert.equal(x.user.result,y.user.result);assert.equal(x.rival.result,'защитник приблизился');assert.equal(x.rival.p,null);assert(y.rival.p>0);
 assert.equal(g.round,1);assert.equal(h.round,1);
});
test('perspective projects and unprojects the same points across portrait, desktop and zoom',()=>{
 for(const [w,h,portrait] of [[340,220,true],[960,520,false],[624,258,false]])for(const [center,zoom] of [[undefined,1],[{x:70,y:20},1.43]]){
  const c=Pitch.camera(w,h,portrait,center,zoom);
  for(const [x,y] of [[0,0],[0,68],[105,0],[105,68],[49,23],[52.5,34],[100,39]]){
   const drawn=c.v(x,y);const q=c.inverse(...drawn);assert(Math.abs(q.x-x)<1e-8);assert(Math.abs(q.y-y)<1e-8);
   if(zoom===1){assert(drawn[0]>0&&drawn[0]<w);assert(drawn[1]>0&&drawn[1]<h)}
  }
  const span=xs=>Math.abs(c.v(...xs[0])[0]-c.v(...xs[1])[0]);
  assert(portrait?span([[0,0],[0,68]])>span([[105,0],[105,68]]):span([[0,68],[105,68]])>span([[0,0],[105,0]]));
 }
});
test('manual threshold opens space pass for midfield only; automatic drills and low scores do not',()=>{
 const s=setup(),p=s.p[6];assert(!F.canSpacePass(s,p));assert(F.train(s,p.id,'pass',.95,{record:false})>0);assert(!F.canSpacePass(s,p));
 F.train(s,p.id,'pass',.79);assert(!F.canSpacePass(s,p));F.train(s,p.id,'readplay',.8);assert(F.canSpacePass(s,p));
 F.train(s,'P09','pass',1);assert(!F.canSpacePass(s,s.p[8]));
 const q=JSON.parse(JSON.stringify(s)),m=Squad.dress(q,F.match(q,rows,22));assert.equal(F.get(m,p.id).spacePass,true);
});
test('space pass needs explicit legal recipient and enough energy, advances one turn and charges 20 once',()=>{
 const s=setup(),id='P07';F.train(s,id,'pass',1);const g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 const p=F.get(g.m,id),b=F.get(g.m,'P10');p.x=46;p.y=33;b.x=64;b.y=26;g.m.owner=id;g.m.control=id;g.m.ball={x:p.x,y:p.y};
 for(const x of g.m.players.filter(x=>x.team===1)){x.x=87;x.y=50;}
 assert(!Turn.opts(g).some(x=>x.id==='spacepass'));assert(Turn.target(g,b.id));
 const option=Turn.opts(g).find(x=>x.id==='spacepass');assert.equal(option.to,b.id);assert.equal(option.landing.x,72.5);assert(!option.offside);assert.equal(option.superCost,20);
 const energy=p.energy;p.energy=27;assert(!Turn.opts(g).some(x=>x.id==='spacepass'));p.energy=energy;
 const version=g.serial;assert.equal(Turn.commit(g,version,'spacepass','P11'),false);const fx=Turn.commit(g,version,'spacepass',b.id);
 assert(fx.special);assert.equal(fx.to,b.id);assert.equal(p.spent,20);assert.equal(g.round,1);assert.equal(Turn.commit(g,version,'spacepass',b.id),false);
 assert.equal(Cinema.describe(fx,p,b).other,b.name);
});
test('daily shot training does not protect neglected passing, and profile keeps exact separate trends',()=>{
 const s=setup(),p=s.p[8],pas=p.skills.pass;F.train(s,p.id,'aim',1);F.advance(s);F.train(s,p.id,'aim',1);F.advance(s);F.train(s,p.id,'aim',1);
 const a=p.skills.shot;F.advance(s);assert.equal(p.skills.shot,a);assert(p.skills.pass<pas);assert.equal(F.skillTrend(p,'shot',s.day).days,1);assert.equal(F.skillTrend(p,'shot',s.day).delta,0);assert(F.skillTrend(p,'pass',s.day).delta<0);
 const old=p.skills.pass;F.train(s,p.id,'pass',1);assert(p.skills.pass>old);assert.equal(F.skillTrend(p,'pass',s.day).days,0);assert(F.skillTrend(p,'pass',s.day).delta>0);
});
test('dribbling strengthens pace and control; planned medical rest prevents all decay that day',()=>{
 const s=setup(),p=s.p[8],start=p.skills.pace;F.train(s,p.id,'dribble',1);assert(p.skills.pace>start);assert(F.skillTrend(p,'hold',s.day).delta>0);
 F.advance(s);F.advance(s);assert(Plan.edit(s,p.id,2,'rest'));assert(Plan.apply(s,p.id));
 const before=JSON.stringify(p.skills);F.advance(s);assert.equal(JSON.stringify(p.skills),before);assert(F.skillTrend(p,'pass',s.day).rest);
 const q=JSON.parse(JSON.stringify(s));F.advance(q);assert(q.p[8].skills.pass<p.skills.pass);
});
test('Sofia respects a refusal, does not take currency, and her second scene resolves exactly once',()=>{
 const s=setup();assert.equal(F.meeting(s,'P09','sofia').reason,'early');assert.equal(F.talk(s,'P09','sofia',2),false);assert(F.waitCity(s,'P09','sofia'));assert.equal(F.cityMinute(s,'P09'),600);
 const decline=F.talk(s,'P09','sofia',2);assert.equal(decline.chapter,1);assert.match(decline.last.text,/Не буду/);assert.equal(s.coins,1000);assert.equal(F.talk(s,'P09','sofia',0),false);
 F.advance(s);F.waitCity(s,'P09','sofia');const end=F.talk(s,'P09','sofia',0);assert.equal(end.chapter,2);assert.equal(end.trust,26);
 const q=JSON.parse(JSON.stringify(s));assert.equal(F.meeting(q,'P09','sofia').reason,'finished');assert.equal(F.talk(q,'P09','sofia',1),false);
});
test('Akira choices have different outcomes; the recovery path reaches actual skill protection',()=>{
 const a=setup(),b=setup();for(const s of [a,b]){F.advance(s);F.advance(s);F.waitCity(s,'P09','akira')}
 const x=F.talk(a,'P09','akira',1),y=F.talk(b,'P09','akira',0);
 assert.equal(x.last.until,4);assert(!y.last.until);assert.equal(F.bond(b.p[0],'akira').chapter,0);
 F.advance(a);F.advance(b);assert.equal(F.skillTrend(a.p[8],'pass',a.day).delta,0);assert(F.skillTrend(b.p[8],'pass',b.day).delta<0);
});
test('Victoria opens club kits after episode two with no charge; selection snapshots into match and does not change RNG or skills',()=>{
 const s=setup();assert(!F.equipKit(s,'dawn'));assert.equal(F.clubKit(s),'classic');
 F.waitCity(s,'P09','victoria');assert.equal(F.talk(s,'P09','victoria',1).chapter,1);assert(!F.equipKit(s,'mint'));
 F.advance(s);F.waitCity(s,'P09','victoria');assert(F.talk(s,'P09','victoria',2).last.kit);assert(F.equipKit(s,'mint'));assert.equal(s.coins,1000);
 const m=Squad.dress(s,F.match(s,rows,22)),p=F.get(m,'P09'),q=JSON.parse(JSON.stringify(s));assert.equal(m.clubKit,'mint');assert.equal(F.clubKit(q),'mint');
 F.equipKit(s,'classic');const other=Squad.dress(s,F.match(s,rows,22));assert.equal(m.clubKit,'mint');assert.equal(F.skill(p,'shot',m.weather),F.skill(F.get(other,'P09'),'shot',m.weather));assert.equal(m.seed,other.seed);
});
test('Luna has a separate time-gated branch whose outcome changes focus, not other NPC trust',()=>{
 const s=setup(),p=s.p[8];assert.equal(F.meeting(s,p.id,'luna').reason,'early');assert(F.waitCity(s,p.id,'luna'));const r=F.talk(s,p.id,'luna',0);
 assert(r.last.effects.focus>0);assert(r.last.effects.stress<0);assert.equal(F.bond(p,'victoria').trust,0);assert.equal(F.cityMinute(s,p.id),990);
});
test('a second yellow earns one suspension; reserve selection and consumption respect official completion',()=>{
 const s=setup();Squad.ensure(s);const starts=Squad.sheet(s).slice();
 const old=Squad.dress(s,F.match(s,rows,22),s.formation,true),a=F.get(old,'P09');
 Ref.sanction(a,true);assert(!a.sentOff);Ref.sanction(a,true);assert(a.sentOff);
 assert.equal(Squad.discipline(s,old,'league'),false);old.phase='FINISHED';
 assert(Squad.discipline(s,old,'league'));assert(Squad.suspension(s,a.id));assert.equal(Squad.discipline(s,old,'league'),false);
 const friendly=Squad.dress(s,F.match(s,rows,23));friendly.phase='FINISHED';assert(F.get(friendly,a.id));assert.equal(Squad.discipline(s,friendly,'friendly'),false);assert(Squad.suspension(s,a.id));
 const next=Squad.dress(s,F.match(s,rows,24),s.formation,true);assert(!F.get(next,a.id));assert(!next.bench.some(x=>x.id===a.id));assert.equal(next.players.filter(x=>x.team===0).length,11);assert.deepEqual(Squad.sheet(s),starts);
 assert.equal(Squad.discipline(s,next,'cup'),false);assert(Squad.suspension(s,a.id));next.phase='FINISHED';
 assert.deepEqual(Squad.discipline(s,next,'cup').served,[a.id]);assert(!Squad.suspension(s,a.id));assert(F.get(Squad.dress(s,F.match(s,rows,25),s.formation,true),a.id));
});
test('stale or suspended goalkeepers are never selected for the next official squad; emergency cover is playable',()=>{
 const s=setup();s.suspensions={P01:1,P23:1};const m=Squad.dress(s,F.match(s,rows,22),s.formation,true);
 assert.deepEqual(m.serving,['P01','P23']);assert.equal(m.players.filter(p=>p.team===0&&p.role==='GK').length,1);assert(!m.players.some(p=>m.serving.includes(p.id)));
 const g=Turn.create(m),p=Turn.active(g);p.x=88;p.y=34;m.ball={x:p.x,y:p.y};m.players.find(x=>x.team===1&&x.role==='GK').sentOff=true;
 assert(Turn.opts(g).some(x=>x.id==='shot'));assert(Turn.commit(g,g.serial,'shot'));
});
test('fatigued player can receive a seeded knock after a real opponent foul, but a fresh player cannot',()=>{
 const s={...setup(),weather:'дождь'},m=Squad.dress(s,F.match(s,rows,Math.imul(57,2654435761)),s.formation,true),g=Turn.create(m),a=Turn.active(g);a.energy=22;a.skills.hold=100;
 for(const x of m.players.filter(x=>x.team===1)){x.x=87;x.y=50;}const rival=m.players.find(x=>x.team===1&&x.role==='DF');rival.x=a.x+3.1;rival.y=a.y;rival.skills.tackle=20;
 const fresh=structuredClone(g);Turn.active(fresh).energy=100;
 const receipt=Turn.commit(g,g.serial,'hold');assert.match(receipt.rival.result,/повреждение/);assert(a.strain);assert.equal(g.round,1);
 Turn.commit(fresh,fresh.serial,'hold');assert(!fresh.m.strains?.length);
 assert.deepEqual(Squad.settleInjuries(s,m),[]);m.phase='FINISHED';
 assert(Squad.settleInjuries(s,m).length);assert(F.inRehab(s.p[8],s.day));assert.equal(F.train(s,'P09','aim',1),null);
 assert(!F.get(Squad.dress(s,F.match(s,rows,29),s.formation,true),'P09'));
 const p=s.p[8],until=p.injuryUntil;assert(F.waitCity(s,'P09','clinic'));assert(F.visit(s,'P09','clinic'));assert.equal(p.injuryUntil,until-1);
 assert.deepEqual(Squad.settleInjuries(s,m),[]);assert.equal(p.injuryUntil,until-1);assert.equal(F.visit(s,'P09','clinic'),false);
});
test('Stadium upgrade persists; an official home fixture pays the kickoff rate exactly once',()=>{
 const Stadium=require('./dist/stadium'),s=setup();
 assert.equal(Stadium.level(s),0);assert.equal(Stadium.improve(s,0).seats,1600);assert.equal(s.coins,150);
 assert.equal(Stadium.improve(s,0),null);assert.equal(Stadium.improve(s,1),null);
 const save=JSON.parse(JSON.stringify(s)),f=L.next(save);assert.equal(f.home,'ray');
 const m={fixture:f.key,phase:'LIVE',stadium:Stadium.snapshot(save,f)};
 assert.equal(Stadium.settle(save,m,f),0);
 save.stadiumLevel=2;m.phase='FINISHED';
 assert.equal(Stadium.settle(save,m,f),60);assert.equal(m.gateIncome,60);
 assert.equal(Stadium.settle(JSON.parse(JSON.stringify(save)),m,f),0);assert.equal(save.coins,210);
});
test('Stadium rejects away, friendly, different fixture and legacy mid-match; cup home uses accepted cup key',()=>{
 const Stadium=require('./dist/stadium'),s=setup(),f={home:'ray',key:'C1-D0-R0'},a={...f,home:'nord'};
 assert.equal(Stadium.snapshot(s,a),null);assert.equal(Stadium.snapshot(s,null),null);
 const m={cupKey:f.key,phase:'FINISHED'};
 assert.equal(Stadium.settle(s,m,f),0);
 m.stadium=Stadium.snapshot(s,f);assert.equal(Stadium.settle(s,m,a),0);
 assert.equal(Stadium.settle(s,m,{...f,key:'C1-D0-R1'}),0);
 assert.equal(Stadium.settle(s,m,f),25);assert.equal(s.coins,1025);
});
test('Bundled city UI quotes, cancels and purchases stadium level, then shows official receipts after reload',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],style:{setProperty(){}},querySelectorAll(){return []},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const act=(action)=>get('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'city'}})}});act('map:stad');act('travel:stad');
  return {act,ctx,ui:()=>get('#city-actions').innerHTML};
 }
 const a=boot();assert.match(a.ui(),/800 мест/);a.act('previewStadium:0');
 assert.match(a.ui(),/останется 150/);a.act('cancelStadium');
 assert.match(a.ui(),/Расширить трибуны/);a.act('previewStadium:0');a.act('confirmStadium:0');
 assert.match(a.ui(),/1600 мест/);const b=boot();assert.match(b.ui(),/1600 мест/);
 assert.equal(JSON.parse(saved.get('rising-stars-v1')).coins,150);
 const result=vm.runInContext(`
   (()=>{League.ensure(s);F.advance(s);const f=League.available(s);
   const m=F.match(s,rows,102);m.fixture=f.key;m.stadium=Stadium.snapshot(s,f);m.phase='FINISHED';
   const earned=applyMatchResult(m,'league'),again=applyMatchResult(m,'league');save();
   return [earned,m.gateIncome,again,s.coins];})()
 `,b.ctx);
 assert.deepEqual([...result],[160,60,false,310]);assert.match(boot().ui(),/Последняя выручка: \+60/);
});
test('Emilia preserves old trust and affinity; yesterday’s exact choice changes today’s exhibition scene',()=>{
 const s=setup(),p=s.p[8];p.social={emilia:{trust:31,interest:8,chapter:5}};
 assert.equal(F.bond(p,'emilia').chapter,0);assert.equal(F.bond(p,'emilia').trust,31);
 assert.equal(F.meeting(s,p.id,'emilia').reason,'early');assert(F.waitCity(s,p.id,'emilia'));
 const a=F.talk(s,p.id,'emilia',1);assert.equal(a.trust,47);assert.equal(a.interest,16);
 assert.equal(F.talk(s,p.id,'emilia',0),false);
 const revived=JSON.parse(JSON.stringify(s)),q=revived.p[8];F.advance(revived);assert(F.waitCity(revived,q.id,'emilia'));
 assert.match(F.social.emilia.stages[1].follow[F.bond(q,'emilia').last.choice],/Болельщики согласились/);
 assert.equal(F.talk(revived,q.id,'emilia',2).chapter,2);assert.equal(F.meeting(revived,q.id,'emilia').reason,'finished');assert.equal(revived.coins,1000);
});
test('Mia’s practice has a real energy requirement and her no-load conversation is independent',()=>{
 const s=setup(),p=s.p[8];p.energy=4;assert(F.waitCity(s,p.id,'mia'));
 assert.equal(F.talk(s,p.id,'mia',1),false);assert.equal(F.cityMinute(s,p.id),540);
 const easy=F.talk(s,p.id,'mia',2);assert.equal(easy.chapter,1);assert.equal(p.energy,4);
 assert.equal(F.bond(p,'emilia').trust,0);F.advance(s);assert(F.waitCity(s,p.id,'mia'));
 assert.equal(F.talk(s,p.id,'mia',1).chapter,2);
 const b=setup(),q=b.p[8],e=q.energy;assert(F.waitCity(b,q.id,'mia'));assert.equal(F.talk(b,q.id,'mia',1).last.effects.energy,-7);assert.equal(q.energy,e-7);
});
test('Bundled city UI: Emilia opens at 10, keeps response, and resumes the chosen exhibit branch on day two',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],style:{setProperty(){}},querySelectorAll(){return []},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const act=(action)=>get('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'city'}})}});act('map:park');act('travel:park');
  return {act,ui:()=>get('#root').innerHTML,actions:()=>get('#city-actions').innerHTML};
 }
 const a=boot();assert.match(a.actions(),/10:00 · Эмилия/);a.act('waitMeeting:emilia');a.act('meet:emilia');
 assert.match(a.ui(),/Готовлю выставку/);a.act('talk:emilia:1');assert.match(a.ui(),/сперва спрашиваем/);
 const b=boot();assert.match(b.actions(),/Разговор: Эмилия/);
 b.act('advance');b.act('map:park');b.act('travel:park');b.act('waitMeeting:emilia');b.act('meet:emilia');
 assert.match(b.ui(),/Болельщики согласились на снимок/);b.act('talk:emilia:0');assert.match(b.ui(),/История завершена/);
 assert.equal(JSON.parse(saved.get('rising-stars-v1')).coins,1000);
});
test('One-day team assignment covers reserve, never rewrites completed or repeating plans, and restores after week rollover',()=>{
 const T=require('./dist/training'),s=setup();
 const bench=structuredClone(s.p[2]);bench.id='PT99';s.reserve=[bench];const original=T.options(s,bench.id);
 const k=T.options(s,s.p[0].id)[0];assert(T.apply(s,s.p[0].id));assert.equal(T.receipt(s,s.p[0].id).k,k);
 const before=JSON.stringify(s),preview=T.teamPlan(s,0,'rest');assert.equal(preview.done,1);
 assert.equal(JSON.stringify(s),before);
 assert(T.assign(s,0,'rest'));assert.equal(T.options(s,bench.id)[0],'rest');
 assert.equal(T.options(s,s.p[0].id)[0],k);assert.deepEqual(T.options(s,bench.id).slice(1),original.slice(1));
 assert.equal(bench.energy,s.p[2].energy);
 const reloaded=JSON.parse(JSON.stringify(s));assert.equal(T.override(reloaded,bench.id,0),'rest');
 assert.equal(T.assign(s,0,'rest').changes.length,0);
 for(let i=0;i<7;i++)F.advance(reloaded);
 assert.equal(T.override(reloaded,bench.id,0),undefined);assert.deepEqual(T.options(reloaded,bench.id),original);
});
test('Role assignment schedules the actual GK, DF, MF and FW exercise and permits a later personal edit',()=>{
 const T=require('./dist/training'),s=setup();F.advance(s);
 assert.equal(T.teamPlan(s,0,'roles'),null);assert.equal(T.assign(s,1,'injected'),null);
 const req={GK:'keeper',DF:'tackle',MF:'pass',FW:'aim'};
 assert(T.assign(s,2,'roles').changes.length>0);
 for(const p of s.p)assert.equal(T.options(s,p.id)[2],req[p.role]);
 const p=s.p[0];assert(T.edit(s,p.id,2,'rest'));assert.equal(T.override(s,p.id,2),undefined);
 assert.equal(T.options(s,p.id)[2],'rest');assert.equal(T.options(s,s.p[1].id)[2],'tackle');
});
test('Bundled team plan UI previews before writing and keeps the selected day after reloading the saved plan',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
  return {act,ui:()=>a.innerHTML,change:value=>a.handlers.change({target:{id:'team-plan-day',value}})};
 }
 const a=boot(),b=saved.get('rising-stars-v1');a.change('1');a.act('previewTeamPlan:1:rest');
 assert.match(a.ui(),/Отдых · день 2/);assert.equal(saved.get('rising-stars-v1'),b);
 a.act('applyTeamPlan:1:rest');assert.match(a.ui(),/ещё не выполнены/);
 const s=JSON.parse(saved.get('rising-stars-v1'));assert.equal(s.trainingPlan.P09.overrides[1],'rest');assert.equal(s.p[8].energy,92);
 assert.match(boot().ui(),/Разовое командное назначение/);
});
test('Opt-in team autoplan runs leaving the day once, excludes the controlled player and respects match day',()=>{
 const T=require('./dist/training'),s=setup();
 const a=s.p[8],b=s.p[0],inj=s.p[2];inj.injuryUntil=3;
 assert.equal(T.endDay(s,a.id),null);
 s.teamAutoTraining=true;const e=a.energy,g=b.energy,before=b.skills.save;
 const first=T.endDay(s,a.id);
 assert.equal(a.energy,e);assert.equal(b.energy,g-12);assert(b.skills.save>before);
 assert.equal(first.results.find(x=>x.id===inj.id).skip,'injured');
 assert.equal(s.records[b.id+':keeper'],undefined);assert.equal(s.coins,1000);
 assert.equal(T.endDay(s,a.id),null);
 F.advance(s);const last=b.energy;assert.equal(T.endDay(s,a.id,{matchDay:true}).results.length,0);assert.equal(b.energy,last);
});
test('Auto-rest applies a one-time day assignment to reserve and does not rerun an already recorded manual exercise',()=>{
 const T=require('./dist/training'),s=setup();s.teamAutoTraining=true;
 const [a,b]=s.p;s.reserve=[{...structuredClone(s.p[2]),id:'QA01',energy:52,stress:32}];
 assert(T.apply(s,b.id));const before=b.energy;
 assert(T.assign(s,0,'rest'));
 const r=T.endDay(s,a.id);assert.equal(r.results.find(x=>x.id===b.id).skip,'done');assert.equal(b.energy,before);
 const bench=s.reserve[0];assert.equal(bench.energy,68);assert.equal(bench.stress,20);
 const copy=JSON.parse(JSON.stringify(s));assert.equal(T.endDay(copy,a.id),null);assert.equal(copy.teamTrainingLast.results.find(x=>x.id===bench.id).mode,'rest');
});
test('Bundled academy autoplan is opt-in and its end-of-day execution remains visible after reload',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
  return {act,ui:()=>a.innerHTML};
 }
 const a=boot();assert.match(a.ui(),/Автоплан: выключен/);
 a.act('toggleTeamAuto');assert.match(a.ui(),/Автоплан: включён/);
 a.act('advance');assert.match(a.ui(),/Итоги автоплана · день 1/);
 const state=JSON.parse(saved.get('rising-stars-v1'));assert.equal(state.day,2);
 assert(state.teamTrainingLast.results.some(x=>x.mode==='auto'));
 assert(!state.teamTrainingLast.results.some(x=>x.id===state.selected));
 assert.match(boot().ui(),/Итоги автоплана · день 1/);
});
test('City routes quote arrival without changing clocks; only confirmed travel moves a given hero',()=>{
 const s=setup(),a=s.p[8],b=s.p[0];const before=JSON.stringify(s);
 assert.deepEqual(F.travelOffer(s,a.id,'park'),{from:'home',to:'park',minutes:15,arrival:495,allowed:true});assert.equal(JSON.stringify(s),before);
 assert.equal(F.travel(s,a.id,'park').arrival,495);assert.equal(F.travel(s,a.id,'park'),null);
 assert.equal(F.travel(s,a.id,'clinic').arrival,525);assert.equal(F.cityPlace(s,b.id),'home');assert.equal(F.cityMinute(s,b.id),480);
 const copy=JSON.parse(JSON.stringify(s));assert.equal(F.cityPlace(copy,a.id),'clinic');
 copy.cityTimes[a.id]=1360;assert.equal(F.travelOffer(copy,a.id,'gift').allowed,false);assert.equal(F.travel(copy,a.id,'gift'),null);assert.equal(F.cityPlace(copy,a.id),'clinic');
 assert.equal(F.travel(copy,a.id,'stad').arrival,1375);assert.equal(F.travel(copy,a.id,'__proto__'),null);
 F.advance(copy);assert.equal(F.cityPlace(copy,a.id),'home');assert.equal(F.cityMinute(copy,a.id),480);
});
test('Cosmetic garage buys once, needs opening hours and changes neither training skills nor travel rate',()=>{
 const s=setup(),p=s.p[8];s.coins=6000;const stat=JSON.stringify(p.skills);
 assert.equal(F.buyVehicle(s,p.id,'sunset'),false);
 assert(F.travel(s,p.id,'dealer'));assert.equal(F.vehicleOffer(s,p.id,'sunset').reason,'early');
 assert(F.waitCity(s,p.id,'dealer'));assert.equal(F.vehicleOffer(s,p.id,'night').reason,'budget');
 assert(F.buyVehicle(s,p.id,'sunset'));assert.equal(s.coins,1000);assert.equal(F.cityMinute(s,p.id),630);
 assert.equal(F.equippedVehicle(s).name,'Купе «Закат»');assert.equal(F.buyVehicle(s,p.id,'sunset'),false);
 assert.equal(F.equipVehicle(s,'night'),false);assert.equal(F.travelOffer(s,p.id,'park').minutes,15);
 assert.equal(JSON.stringify(p.skills),stat);const copy=JSON.parse(JSON.stringify(s));
 assert(F.equipVehicle(copy,'walk'));assert.equal(F.equippedVehicle(copy),null);assert(F.ownVehicle(copy,'sunset'));
});
test('Bundled city UI buys transport only after quote confirmation and displays it after reload',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8');const saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'city'}})}});
  return {act,ctx,ui:()=>a.innerHTML,actions:()=>get('#city-actions').innerHTML};
 }
 const a=boot();vm.runInContext('s.coins=6000;save()',a.ctx);
 a.act('map:dealer');assert.match(a.actions(),/прибытие в 08:15/);a.act('travel:dealer');
 assert.match(a.actions(),/Подождать до 10:00/);a.act('waitCity:dealer');a.act('quoteVehicle:sunset');
 assert.match(a.actions(),/Останется 1000/);assert.equal(JSON.parse(saved.get('rising-stars-v1')).coins,6000);
 a.act('buyVehicle:sunset');assert.match(a.ui(),/Транспорт: Купе «Закат»/);
 const b=boot();assert.match(b.ui(),/10:30/);assert.match(b.ui(),/walker-car/);
 assert.equal(JSON.parse(saved.get('rising-stars-v1')).coins,1000);
});
test('A real accepted exact pass records one attempt and completion; a stale duplicate records nothing',()=>{
 const s=setup(),id='P07';F.train(s,id,'pass',1);
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 const p=F.get(g.m,id),b=F.get(g.m,'P10');p.x=46;p.y=33;b.x=64;b.y=26;g.m.owner=id;g.m.control=id;g.m.ball={x:p.x,y:p.y};
 for(const x of g.m.players.filter(x=>x.team===1)){x.x=87;x.y=50;}
 assert(Turn.target(g,b.id));const v=g.serial;
 assert.equal(Turn.commit(g,v,'spacepass','P11'),false);assert.equal(g.m.playerStats,undefined);
 assert(Turn.commit(g,v,'spacepass',b.id));assert.deepEqual(g.m.playerStats[id],{passes:1,completed:1});
 assert.equal(Turn.commit(g,v,'spacepass',b.id),false);assert.deepEqual(g.m.playerStats[id],{passes:1,completed:1});
});
test('A goal from an actual shot is attributed to the shooter; stats settle once, and friendlies and shootouts are excluded',()=>{
 const S=require('./dist/playerstats'),s=setup();
 let g,p;
 for(let seed=1;seed<100;seed++){const m=F.match(s,rows,seed);g=Turn.create(m);p=Turn.active(g);p.x=98;p.y=34;
   for(const q of m.players.filter(x=>x.team===1)){if(q.role!=='GK'){q.x=70;q.y=60;}}
   assert(Turn.commit(g,g.serial,'shot'));if(m.score[0]>0)break;
 }
 assert.equal(g.m.score[0],1);assert.deepEqual(g.m.playerStats[p.id],{shots:1,goals:1});
 assert.equal(S.settle(s,g.m),false);
 g.m.phase='FINISHED';assert.equal(S.settle(s,g.m),false);g.m.fixture='L1-R1';
 g.m.penalties=[5,4];assert(S.settle(s,g.m));
 const copy=JSON.parse(JSON.stringify(s));assert.equal(S.settle(copy,g.m),false);
 assert.deepEqual(S.current(copy,p.id),{tracked:1,shots:1,goals:1,passes:0,completed:0,tackles:0,saves:0});
 assert.deepEqual(S.current(copy,'P01'),{tracked:1,shots:0,goals:0,passes:0,completed:0,tackles:0,saves:0});
 copy.league={number:2};assert.equal(S.current(copy,p.id).shots,0);
});
test('Presentation defaults are silent; exact preferences save independently and no move means no cue',()=>{
 const P=require('./dist/presentation'),s=setup();
 assert.deepEqual(P.read(s),{volume:0,music:0,reduce:false,lite:false,contrast:false,weatherFX:true,practiceTempo:100});assert.equal(P.setting(s,'volume',1),false);
 assert(P.setting(s,'volume',50));assert(P.setting(s,'reduce',true));
 assert.deepEqual(P.read(JSON.parse(JSON.stringify(s))),{volume:50,music:0,reduce:true,lite:false,contrast:false,weatherFX:true,practiceTempo:100});
 assert.equal(P.cue(null),null);assert.equal(P.cue({move:'cover'}),null);
 assert.equal(P.cue({move:'slide',user:{label:'Подкат',result:'жёлтая карточка'}}),'whistle');
 assert.equal(P.cue({before:{score:[0,0]},end:{score:[1,0]},special:true,shotResult:'гол'}),'goal');
 assert.equal(P.cue({special:true}),'special');assert.equal(P.cue({shotResult:'сейв'}),'shot');
});
test('Sound graph is only created for explicit nonzero playback and schedules a finite three-note goal',()=>{
 const vm=require('node:vm');let contexts=0;const emitted=[];
 class AudioStub{
  constructor(){contexts++;this.state='running';this.currentTime=2;this.destination={};}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}
  createOscillator(){return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(t){this.a=t},stop(t){emitted.push([this.a,t])}}}
 }
 const ctx=vm.createContext({AudioContext:AudioStub});vm.runInContext(fs.readFileSync('dist/presentation.js','utf8'),ctx);
 assert.equal(ctx.Presentation.play('goal',0),false);assert.equal(ctx.Presentation.play(null,50),false);
 assert.equal(contexts,0);assert(ctx.Presentation.play('goal',50));assert.equal(contexts,1);assert.equal(emitted.length,3);
 assert(emitted.every(([a,b])=>b>a&&b-a<.6));assert(ctx.Presentation.play('shot',25));assert.equal(contexts,1);
});
test('Bundled settings UI switches short replays and survives reopening the game',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8'),saved=new Map();
 function boot(){
  const nodes=new Map();
  function get(k){
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});
   return nodes.get(k);
  }
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
  ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
  get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'settings'}})}});
  return {act,ui:()=>a.innerHTML,volume:value=>a.handlers.change({target:{id:'game-volume',value}})};
 }
 const a=boot();assert.match(a.ui(),/id="game-volume"><option value="0" selected>Выключены/);
 a.volume('50');a.act('reducePresentation');a.act('litePresentation');assert.match(boot().ui(),/data-action="litePresentation" aria-pressed="true"><span>Облегчённая графика<\/span><b>Вкл/);
 assert.match(a.ui(),/data-action="reducePresentation" aria-pressed="true"><span>Короткие повторы<\/span><b>Вкл/);assert.match(boot().ui(),/50" selected/);
});
test('Calendar weather allows all seven regimes with plausible seasonal frequencies and arena profiles',()=>{
 const count=(season,arena)=>{const counts={};for(let y=0;y<100;y++)for(let d=1;d<=28;d++){
  const w=F.forecastWeather(y*112+season*28+d,arena);counts[w]=(counts[w]??0)+1;
 }return counts;};
 const summer=count(0,'aurora'),port=count(0,'port'),ember=count(0,'ember'),fall=count(1,'aurora'),winter=count(2,'aurora'),spring=count(3,'aurora');
 assert.deepEqual(new Set(Object.keys({...summer,...fall,...winter,...spring})),new Set(Object.keys(F.weather)));
 assert.equal(summer['снег'],undefined);assert.equal(winter['жара'],undefined);assert.equal(winter['гроза'],undefined);
 assert(summer['солнце']>1400&&summer['гроза']>20&&summer['гроза']<200);
 assert(port['ветер']>summer['ветер']);assert(ember['жара']>summer['жара']);assert(fall['дождь']>summer['дождь']);assert(winter['снег']>500);
 assert.deepEqual([1,29,57,85,113].map(F.forecastSeason),['лето','осень','зима','весна','лето']);
});
test('Weather calendar is pinned to venue and scheduled day; the opening season does not get stuck in rain',()=>{
 const s=setup(),l=L.ensure(s),snapshot=structuredClone(l);
 const fixtures=Array.from({length:14},(_,i)=>L.fixture(l,i));
 const wet=fixtures.map(f=>+['гроза','дождь'].includes(f.weather));
 assert.equal(s.weather,'солнце');assert.equal(fixtures[0].weather,'солнце');
 assert(wet.reduce((a,b)=>a+b)>=2&&wet.reduce((a,b)=>a+b)<=4);assert(!wet.join('').includes('111'));
 assert(fixtures.every(f=>f.weather===F.forecastWeather(f.day,f.arena)));
 const predicted=L.next(s);s.day=predicted.day+2;s.played=4;assert.deepEqual(L.available(s),predicted);
 assert.deepEqual(Array.from({length:14},(_,i)=>L.fixture(snapshot,i)),fixtures);
 const cup=require('./dist/cup').next(s);assert.equal(cup.weather,F.forecastWeather(cup.day,cup.arena));
 const a=setup(),b=setup();b.played=5;for(let i=0;i<32;i++){F.advance(a);F.advance(b);assert.equal(a.weather,b.weather);}
});
test('Weather actually affects long passes, visibility penalty and spent energy without changing chosen receiver',()=>{
 const getGame=w=>{const s=setup(),m=F.match({...s,weather:w},rows,29),g=Turn.create(m),p=Turn.active(g),b=F.get(m,'P10');
  p.x=50;p.y=25;b.x=73;b.y=45;m.ball.x=p.x;m.ball.y=p.y;
  for(const z of m.players){z.like='';z.dislike='';if(z.team===1){z.x=95;z.y=60}}
  assert(Turn.target(g,b.id));return {g,p,b};};
 const pick=(g,id)=>Turn.opts(g).find(x=>x.id===id);
 const s=getGame('солнце'),w=getGame('ветер'),f=getGame('туман');
 assert.equal(pick(w.g,'loft').to,s.b.id);
 assert(pick(w.g,'loft').p<pick(s.g,'loft').p);assert.equal(pick(w.g,'pass').p,pick(s.g,'pass').p);
 assert(pick(f.g,'pass').p<pick(s.g,'pass').p);
 const h=getGame('жара');assert(Turn.commit(s.g,s.g.serial,'hold'));assert(Turn.commit(h.g,h.g.serial,'hold'));assert.equal(h.p.spent,s.p.spent*1.35);
 const clear=getGame('солнце'),snow=getGame('снег');Turn.plan(clear.g,90,25);Turn.plan(snow.g,90,25);assert(snow.g.plan.x<clear.g.plan.x);
});
function flank(seed,receiverX=92){
 const s=setup(),m=F.match({...s,weather:'солнце'},rows,seed),g=Turn.create(m);
 const p=Turn.active(g),b=F.get(m,'P10');p.x=82;p.y=8;b.x=receiverX;b.y=31;m.ball.x=p.x;m.ball.y=p.y;
 for(const z of m.players.filter(x=>x.team===1)){z.x=z.role==='GK'?102:96;z.y=z.role==='GK'?34:56;}
 return {g,p,b,m};
}
test('An exact flank cross grants the receiver one next-turn header only if possession survives',()=>{
 let f;
 for(let seed=1;seed<350;seed++){
  const t=flank(seed);assert(!Turn.opts(t.g).some(x=>x.id==='cross'));
  assert(Turn.target(t.g,t.b.id));assert.equal(Turn.opts(t.g).find(x=>x.id==='cross').to,t.b.id);
  const v=t.g.serial;assert.equal(Turn.commit(t.g,v,'cross','P11'),false);assert.equal(t.g.round,0);
  assert(Turn.commit(t.g,v,'cross',t.b.id));assert.equal(t.g.round,1);
  if(t.g.air){f=t;break;}
 }
 assert(f);assert.equal(f.g.air.receiver,f.b.id);assert.equal(f.m.playerStats[f.p.id].completed,1);
 const resumed=JSON.parse(JSON.stringify(f.g));Turn.complete(resumed);
 const head=Turn.opts(resumed).find(x=>x.id==='header');assert(head&&head.p>0&&head.p<1);
 assert(Turn.commit(resumed,resumed.serial,'header'));assert.equal(resumed.m.playerStats[f.b.id].shots,1);
 assert.equal(resumed.air,null);assert.equal(resumed.round,2);Turn.complete(resumed);assert(!Turn.opts(resumed).some(x=>x.id==='header'));
});
test('A cross is not offered for a central passer or a receiver outside the box',()=>{
 const a=flank(5,86);assert(Turn.target(a.g,a.b.id));assert(!Turn.opts(a.g).some(x=>x.id==='cross'));
 const b=flank(5);b.p.y=19;assert(Turn.target(b.g,b.b.id));assert(!Turn.opts(b.g).some(x=>x.id==='cross'));
});
test('Offside or defending interruption ends the high ball without allocating a follow-up header',()=>{
 let flagged=false, stopped=false;
 for(let seed=1;seed<4500&&!(flagged&&stopped);seed+=29){
  const a=flank(seed);for(const q of a.m.players.filter(q=>q.team===1&&q.role!=='GK'))q.x=88;
  assert(Turn.target(a.g,a.b.id));assert(Turn.opts(a.g).find(x=>x.id==='cross').offside);
  const x=Turn.commit(a.g,a.g.serial,'cross',a.b.id);
  if(x.user.result.includes('офсайд')){assert.equal(a.g.restart.kind,'offside');assert.equal(a.g.air,null);flagged=true;}
  const b=flank(seed);assert(Turn.target(b.g,b.b.id));
  const y=Turn.commit(b.g,b.g.serial,'cross',b.b.id);
  if(y.user.result!=='навес дошёл до '+b.b.name||y.rival?.result==='перехват'){assert.equal(b.g.air,null);stopped=true;}
 }
 assert(flagged&&stopped);
});
function freeNear(seed,kind='free',x=80){
 const s=setup(),m=F.match({...s,weather:'солнце'},rows,seed),g=Turn.create(m),p=Turn.active(g);
 p.x=x;p.y=27;m.ball={x:p.x,y:p.y};g.restart={kind,team:0,point:{x:p.x,y:p.y}};
 for(const q of m.players.filter(x=>x.team===1)){q.x=q.role==='GK'?103:91;q.y=q.role==='GK'?32:36;}
 return {g,p};
}
test('Direct free kick offers both distinct corners and preserves the exact shot path through one turn',()=>{
 const a=freeNear(11),options=Turn.opts(a.g);
 const near=options.find(x=>x.id==='free-near'),far=options.find(x=>x.id==='free-far');
 assert(near&&far);assert.notEqual(near.goalY,far.goalY);
 assert.equal(near.p,near.parts[0]*(1-near.parts[1])*(1-near.parts[2]));
 assert(options.some(x=>x.to));
 let result;
 for(let seed=1;seed<7000;seed+=37){
  const b=freeNear(seed),v=b.g.serial;
  const replay=Turn.commit(b.g,v,'free-far');assert(replay);assert.equal(b.g.round,1);
  assert.equal(Turn.commit(b.g,v,'free-far'),false);
  assert.equal(b.g.m.playerStats[b.p.id].shots,1);
  if(replay.shotResult==='гол'){result=replay;break;}
 }
 assert(result);assert.equal(result.mid.ball.y,far.goalY);
});
test('Indirect free kick after offside and distant free kicks must be passed, not shot directly',()=>{
 for(const item of [freeNear(11,'offside'),freeNear(11,'free',54)]){
  assert(Turn.opts(item.g).some(x=>x.to));assert(!Turn.opts(item.g).some(x=>x.id.startsWith('free-')));
  assert.equal(Turn.commit(item.g,item.g.serial,'free-far'),false);assert.equal(item.g.round,0);
 }
});
test('Drawn offside line equals actual enforcement in either direction and follows the ball when it is ahead',()=>{
 const Ref=require('./dist/ref');const right=[{x:100},{x:84},{x:95,sentOff:true},{x:79}];
 assert.equal(Ref.offsideLine({x:71},right,1),84);
 assert.equal(Ref.offside({x:71},{x:84},right),false);
 assert.equal(Ref.offside({x:71},{x:84.2},right),true);
 assert.equal(Ref.offsideLine({x:88},right,1),88);
 assert.equal(Ref.offsideLine({x:21},right.map(q=>({...q,x:105-q.x})),-1),21);
 assert(Ref.offside({x:21},{x:19},right.map(q=>({...q,x:105-q.x})),-1));
 for(const k of ['corner','goalkick','throwin'])assert.equal(Ref.offsideLine({x:88},right,1,k),null);
});
test('On-field guide appears only for explicit recipients and matches the frozen option without spending a turn',()=>{
 const {g,m,b}=flank(17);for(const q of m.players.filter(x=>x.team===1&&x.role!=='GK'))q.x=88;
 assert.equal(Turn.passingGuide(g),null);assert(Turn.target(g,b.id));
 const saved=JSON.parse(JSON.stringify(g));assert.deepEqual(Turn.passingGuide(saved),{line:88,target:b.id,offside:true});
 assert.equal(Turn.opts(saved).find(x=>x.id==='cross').offside,true);assert.equal(saved.round,0);
 saved.restart={kind:'corner',team:0};assert.equal(Turn.passingGuide(saved),null);
});
test('World final opens two days after top-division first place and separately settles only once',()=>{
 const W=require('./dist/worldfinal'),s=setup();
 const l=L.ensure(s);l.level=3;
 assert.equal(W.next(s),null);
 for(let i=0;i<14;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'W-L-'+i,score:[5,0]}));}
 const f=W.next(s),p=L.standings(l).find(x=>x.rank===2);
 assert.equal(f.opponent.id,p.id);assert.equal(f.neutral,true);assert.equal(W.available(s),null);
 const m=F.match(s,L.opponentRows(rows,f.opponent),11);m.worldKey=f.key;
 s.day=f.day;assert(W.available(s));const g=Turn.create(m);assert(g.cup);
 const frozenTable=JSON.stringify(L.standings(l)),coins=s.coins;
 m.phase='FINISHED';m.score=[2,2];assert.equal(W.record(s,m),null);
 const player=s.p[8];player.happy=64;player.conf=60;
 m.players.find(x=>x.id===player.id).penaltyConfidenceLoss=12;
 m.penalties=[5,4];const receipt=W.record(s,m);assert.equal(receipt.earned,650);assert.equal(s.worldFinalTitles,1);
 assert.equal(player.happy,84);assert.equal(player.conf,63);assert.equal(m.titleMorale,true);
 assert.equal(JSON.stringify(L.standings(l)),frozenTable);assert.equal(s.coins,coins+650);
 const reloaded=JSON.parse(JSON.stringify(s));assert.equal(W.record(reloaded,m),null);assert.equal(W.next(reloaded),null);
 assert.equal(reloaded.worldFinals.length,1);assert.equal(reloaded.worldFinalTitles,1);
});
test('Saved world final reopens under its own kind, and completion recap uses world report rather than cup',()=>{
 const M=require('./dist/matchsave'),R=require('./dist/matchreport'),s=setup(),m=F.match(s,rows,22);
 m.worldKey='W1-final';const g=Turn.create(m);assert(M.begin(s,g,'world'));
 const reloaded=JSON.parse(JSON.stringify(s));assert.equal(M.read(reloaded).kind,'world');
 const end=M.read(reloaded).g;end.phase='end';end.m.phase='FINISHED';
 assert(R.record(reloaded,end,'world'));assert.equal(R.all(reloaded)[0].kind,'world');
});
test('Bundled season page shows world final dates, blocks rollover and displays the won cup receipt',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),fixture=setup();
 L.ensure(fixture).level=3;for(let i=0;i<14;i++){const f=L.next(fixture);fixture.day=f.day;assert(L.record(fixture,{phase:'FINISHED',fixture:f.key,matchId:'WL'+i,score:[5,0]}));}
 saved.set('rising-stars-v1',JSON.stringify(fixture));
 const nodes=new Map();
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'league'}})}});
 assert.match(a.innerHTML,/Матч за мировой трофей/);assert.doesNotMatch(a.innerHTML,/Начать сезон 2/);
 act('rollSeason');assert.equal(JSON.parse(saved.get('rising-stars-v1')).league.number,1);
 act('advance');act('advance');assert.match(a.innerHTML,/Играть мировой финал/);
 const n=vm.runInContext(`(()=>{const f=WorldFinal.available(s),m=F.match(s,League.opponentRows(rows,f.opponent),22);
   m.worldKey=f.key;m.phase='FINISHED';m.score=[2,1];const n=applyMatchResult(m,'world');save();render();return n;})()`,ctx);
 assert.equal(n,650);assert.match(a.innerHTML,/Мировой финал: победа/);assert.match(a.innerHTML,/Начать сезон 2/);
});
test('Signal drill has twenty deterministic cues; duplicate clicks, early and late clicks do not score',()=>{
 const A=require('./dist/signal'),g=A.create(483),all=A.create(483);
 assert.deepEqual(g,all);assert.equal(g.cards.length,20);assert.equal(g.cards.filter(x=>x==='Звезда').length,10);
 assert.equal(A.press(g,-1),false);assert.equal(A.result(g,29999),null);
 for(const [i,c] of g.cards.entries())if(c==='Звезда'){assert(A.press(g,i*1500));assert.equal(A.press(g,i*1500+30),false);}
 assert.equal(A.press(g,30000),false);
 assert.deepEqual(A.result(g,30000),{hit:10,falseHits:0,missed:0,score:1});
 for(let i=0;i<20;i++)A.press(all,i*1500);
 assert.deepEqual(A.result(all,30000),{hit:10,falseHits:10,missed:0,score:0});
 assert.equal(A.create(2,true).cards.length,4);
});
test('Signal training improves focus with one real energy charge but never changes passing or shooting',()=>{
 const s=setup(),p=s.p[8],before=JSON.stringify(p.skills),energy=p.energy,focus=p.focus;
 assert.equal(F.train(s,p.id,'signal',1),3);assert.equal(p.focus,focus+3);assert.equal(p.energy,energy-12);
 assert.equal(s.records[p.id+':signal'],100);assert.equal(JSON.stringify(p.skills),before);
 p.injuryUntil=3;assert.equal(F.train(s,p.id,'signal',1),null);assert.equal(p.energy,energy-12);
});
test('Bundled signal game completes a free practice then a timed scored run with only one debit',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),energy=read().p[8].energy;
 const play=(count)=>{
  act('signalStart');const begun=now+900;
  for(let i=0;i<count;i++){
   now=begun+i*1500;vm.runInContext('signalTick(performance.now())',ctx);
   if(get('#signal-cue').textContent.includes('Звезда')){act('signalHit');act('signalHit');}
  }
  now=begun+count*1500;vm.runInContext('signalTick(performance.now())',ctx);
  assert.match(a.innerHTML,/100%/);
 };
 act('drill:signal');play(4);assert.match(a.innerHTML,/Проба без начисления/);assert.equal(read().p[8].energy,energy);
 act('signalRated');play(20);assert.match(a.innerHTML,/Результат ещё не применён/);assert.equal(read().p[8].energy,energy);act('closeDrill');assert.equal(read().p[8].energy,energy);act('drill:signal');act('signalLevel:hard');play(4);act('signalRated');assert.equal(vm.runInContext('d.drill.level',ctx),'hard');play(20);act('claimDrill');act('claimDrill');assert.match(a.innerHTML,/Концентрация \+3,00/);assert.equal(read().p[8].energy,energy-12);assert.equal(read().trainingHours.byPlayer.P09[0].end-read().trainingHours.byPlayer.P09[0].start,60);
 vm.runInContext('signalTick(performance.now()+1000)',ctx);assert.equal(read().trained['P09:signal'],1);assert.equal(read().records['P09:signal:hard'],100);assert.equal(read().records['P09:signal:easy'],undefined);
});
test('Camera zones switch ends with play direction and minimap shares projected field geometry',()=>{
 const Pitch=require('./dist/pitch'),ball={x:83,y:6};
 assert.deepEqual(Pitch.zoneCenter('attack',1,ball),{x:80,y:34});assert.deepEqual(Pitch.zoneCenter('attack',-1,ball),{x:25,y:34});
 assert.deepEqual(Pitch.zoneCenter('ball',1,ball),{x:80,y:16});
 for(const [w,h,portrait] of [[340,220,true],[960,520,false],[624,258,false]]){
  const center=Pitch.zoneCenter('defence',1,ball),p=Pitch.camera(w,h,portrait,center,1.43),o=Pitch.overview(p,104,66);
  assert.deepEqual(o.map(105,68),[104,66]);assert.equal(o.frame.length,4);
  assert(o.frame.every(({x,y})=>x>=0&&x<=105&&y>=0&&y<=68));
  const xy=p.v(27,30),actual=p.inverse(...xy);assert(Math.abs(actual.x-27)<1e-8&&Math.abs(actual.y-30)<1e-8);
 }
});
test('Pair drill rotates who passes, scores the exact open beat, and applies chemistry only to that pair once',()=>{
 const D=require('./dist/pairdrill'),s=setup(),a=s.p[8],b=s.p[9],other=s.p[10],e=a.energy;
 function play(g){
  for(let i=0;i<g.sequence.length;i++){
   const q=D.current(g);assert.equal(q.swapped,i%2===1);
   while(!D.current(g).open)assert(D.choose(g,'wait'));
   assert(D.choose(g,'pass'));assert.equal(D.choose(g,'pass'),false);assert(D.next(g));
  }
  return g;
 }
 assert.equal(D.settle(s,play(D.create(7,true)),a.id,b.id),null);assert.equal(a.energy,e);
 const rated=play(D.create(7)),key=F.pairKey(a.id,b.id);
 assert.deepEqual(D.settle(s,rated,a.id,b.id),{hit:5,old:0,now:1,start:480,end:540});assert.equal(a.energy,e-8);
 assert.equal(s.links[F.pairKey(a.id,other.id)],undefined);assert.equal(D.settle(s,rated,a.id,b.id),null);
 assert.equal(D.settle(s,rated,a.id,other.id),null);assert.equal(F.match(s,rows,22).links[key],1);
 F.advance(s);assert.equal(D.settle(s,play(D.create(9)),a.id,b.id).now,2);
});
test('A pass made before or after the signal earns no score, and goalkeepers cannot enter the pair session',()=>{
 const D=require('./dist/pairdrill'),g=D.create(3,true),s=setup();assert(D.choose(g,'pass'));assert(D.next(g));assert.equal(D.result(g),0);
 const b=D.create(4,true);while(!D.current(b).past)assert(D.choose(b,'wait'));assert(D.choose(b,'pass'));assert(D.next(b));assert.equal(D.result(b),0);
 assert.equal(D.available(s,s.p[0].id,s.p[8].id),null);
});
test('Emilia’s exhibit books tomorrow, blocks overlapping events, and rewards only the invited hero once',()=>{
 const s=setup(),a=s.p[8],b=s.p[0];assert.equal(F.reserveExhibit(s,a.id),null);
 assert(F.waitCity(s,a.id,'emilia'));assert(F.talk(s,a.id,'emilia',1));F.advance(s);
 assert(F.waitCity(s,a.id,'emilia'));assert(F.talk(s,a.id,'emilia',0));assert(F.travel(s,a.id,'park'));
 assert.equal(F.reserveExhibit(s,a.id).day,3);assert.equal(F.attendExhibit(s,a.id),null);
 F.advance(s);s.cityTimes={P09:1120,P01:1120};assert.equal(F.cityStatus(s,a.id,'park').reason,'exhibit');assert.equal(F.cityStatus(s,b.id,'park').reason,'ready');
 assert.equal(F.travelOffer(s,a.id,'cinema').reason,'exhibit');assert.equal(F.travel(s,a.id,'cinema'),null);
 s.cityTimes.P09=1110;assert.equal(F.travel(s,a.id,'cinema').arrival,1140);
 const save=JSON.parse(JSON.stringify(s)),p=save.p[8],before=p.happy;
 assert.equal(F.attendExhibit(save,a.id).print,'«Город после свистка»');assert.equal(F.cityMinute(save,a.id),1200);
 assert.equal(p.happy,before+8);assert.equal(F.attendExhibit(save,a.id),null);assert.equal(save.coins,1000);
});
test('Exhibit cancellation is immediate and leaves the evening free',()=>{
 const s=setup(),p=s.p[8];p.social={emilia:{track:1,chapter:2}};s.exhibits={P09:{day:1}};s.cityTimes={P09:1120};
 assert.equal(F.cityStatus(s,p.id,'park').reason,'exhibit');assert(F.cancelExhibit(s,p.id));assert.equal(F.cityStatus(s,p.id,'park').reason,'ready');
});
test('Bundled city UI displays the booked exhibition and makes the chosen picture revisit-able',()=>{
 const vm=require('node:vm');const index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),sample=setup();
 L.ensure(sample).startDay=2; // Day 2 is a genuine rest day for this exhibition scenario.
 sample.p[8].social={emilia:{track:1,chapter:2,last:{choice:2}}};sample.cityPlaces={P09:'park'};
 saved.set('rising-stars-v1',JSON.stringify(sample));const nodes=new Map();
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const a=get('#root'),act=(action)=>a.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'city'}})}});
 const ui=()=>get('#city-actions').innerHTML;
 assert.match(ui(),/Записаться на завтра/);act('reserveExhibit');assert.match(ui(),/День 2 · 19:00/);
 act('advance');
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 assert.match(a.innerHTML,/Маршрут к выставке/);
 const before=JSON.parse(saved.get('rising-stars-v1'));act('exhibitRoute');assert.deepEqual(JSON.parse(saved.get('rising-stars-v1')),before);
 assert.match(ui(),/Маршрут: Дом → Кино/);assert.match(ui(),/прибытие в 08:30/);act('travel:cinema');
 assert.match(ui(),/Посетить выставку · бесплатно/);act('attendExhibit');assert.match(ui(),/Снимок без подписи/);
 assert.equal(JSON.parse(saved.get('rising-stars-v1')).cityTimes.P09,1200);assert.doesNotMatch(ui(),/Посетить выставку · бесплатно/);
});
test('Mia’s tournament gates registration, yields to official play, and credits distinct rounds once',()=>{
 const C=require('./dist/community'),s=setup(),p=s.p[8];
 assert.equal(C.enter(s,p.id),null);
 p.social={mia:{track:1,chapter:2}};assert.equal(C.enter(s,p.id),null);
 assert(F.travel(s,p.id,'team'));assert(C.enter(s,p.id));assert.equal(C.enter(s,p.id),null);
 const l=L.ensure(s);F.advance(s);assert(L.available(s));assert.equal(C.available(s),null);
 const league=L.available(s);assert(L.record(s,{phase:'FINISHED',fixture:league.key,score:[2,0],matchId:'LC1'}));s.lastOfficialMatchDay=s.day;
 assert.equal(C.available(s),null);F.advance(s);const semi=C.available(s);assert.equal(semi.title,'Полуфинал');
 const frozen=JSON.stringify(l.results),initial=s.coins,m=F.match(s,rows,22);
 m.communityKey=semi.key;const g=Turn.create(m);assert(g.cup);m.phase='FINISHED';m.score=[2,2];
 assert.equal(C.record(s,m),null);m.penalties=[5,4];assert.equal(C.record(s,m).award,60);assert.equal(C.record(s,m),null);
 const copy=JSON.parse(JSON.stringify(s));copy.day++;const next=L.available(copy);
 assert(L.record(copy,{phase:'FINISHED',fixture:next.key,score:[2,0],matchId:'LC2'}));copy.lastOfficialMatchDay=copy.day;copy.day++;
 const c=require('./dist/cup'),fCup=c.available(copy);assert(fCup);const cupMatch=F.match(copy,rows,18);cupMatch.cupKey=fCup.key;cupMatch.phase='FINISHED';cupMatch.score=[0,1];assert(c.record(copy,cupMatch));copy.lastOfficialMatchDay=copy.day;copy.day++;
 const nextLeague=L.available(copy);assert(L.record(copy,{phase:'FINISHED',fixture:nextLeague.key,score:[2,0],matchId:'LC3'}));copy.lastOfficialMatchDay=copy.day;copy.day++;
 const final=C.available(copy);assert.equal(final.title,'Финал');const last=F.match(copy,rows,25);last.communityKey=final.key;last.phase='FINISHED';last.score=[2,1];
 assert.equal(C.record(copy,last).award,180);assert.equal(C.next(copy),null);assert.equal(copy.communityCup.status,'won');
 assert.equal(copy.coins,initial+240);assert.equal(JSON.stringify(l.results),frozen);
});
test('Losing a community semifinal ends the event without awarding or affecting a league fixture',()=>{
 const C=require('./dist/community'),s=setup(),p=s.p[8];p.social={mia:{track:1,chapter:2}};
 F.travel(s,p.id,'team');assert(C.enter(s,p.id));F.advance(s);L.ensure(s).startDay+=4;
 const f=C.available(s),m=F.match(s,rows,21);m.communityKey=f.key;m.phase='FINISHED';m.score=[0,1];
 assert.equal(C.record(s,m).award,0);assert.equal(s.communityCup.status,'lost');assert.equal(C.next(s),null);assert.equal(L.ensure(s).results.length,0);
});
test('Career acceptance from labeled late-season save: finish league through a real turn, play final, preserve win or loss after reload',()=>{
 const W=require('./dist/worldfinal'),M=require('./dist/matchsave'),R=require('./dist/matchreport'),s=setup();
 const table=L.ensure(s);table.level=3;
 for(let i=0;i<13;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'setup-'+i,score:[6,0]}));}
 const f=L.next(s);s.day=f.day;
 const runLast=(club,fixture,kind,goal)=>{
  const m=F.match({...club,weather:'солнце'},L.opponentRows(rows,fixture.opponent),5516+goal[0]);m.opponentName=fixture.opponent.name;
  if(kind==='world')m.worldKey=fixture.key;else m.fixture=fixture.key;
  const g=Turn.create(m);g.round=17;g.m.score=[...goal];
  assert(M.begin(club,g,kind));const state=JSON.parse(JSON.stringify(club)),live=M.read(state).g;
  assert(Turn.commit(live,live.serial,'hold'));assert(Turn.complete(live));assert.equal(live.phase,'end');
  return {state,live};
 };
 const last=runLast(s,f,'league',[5,0]);
 assert.equal(M.settle(last.state,last.live,(m)=>L.record(last.state,m)?1:0),1);
 assert(M.clear(last.state,last.live.m.matchId));assert.equal(L.outcome(last.state.league).rank,1);
 const w=W.next(last.state),rowsBefore=JSON.stringify(last.state.league.results);last.state.day=w.day;
 for(const won of [true,false]){
  const branch=runLast(structuredClone(last.state),w,'world',won?[4,0]:[0,4]);
  const settle=(m,k)=>{const row=W.record(branch.state,m);assert(row);assert(R.record(branch.state,branch.live,k));return row.earned;};
  const earned=M.settle(branch.state,branch.live,settle);assert.equal(earned,won?650:150);
  const copy=JSON.parse(JSON.stringify(branch.state));
  assert.equal(M.settle(copy,M.read(copy).g,()=>{throw Error('second grant')}),earned);
  assert.equal(copy.worldFinalTitles??0,won?1:0);assert.equal(copy.worldFinals[0].won,won);
  assert.equal(R.all(copy)[0].kind,'world');assert.equal(JSON.stringify(copy.league.results),rowsBefore);
 }
});
test('Lite rendering cuts pixel count and decoration without changing the actual tactical turn',()=>{
 const P=require('./dist/presentation'),s=setup();
 assert.deepEqual(P.graphics(false,3),{dpr:2,crowd:true,grass:true,weather:true,cinema:true});
 P.setting(s,'lite',true);assert.deepEqual(P.graphics(P.read(JSON.parse(JSON.stringify(s))).lite,3),{dpr:1,crowd:false,grass:false,weather:false,cinema:false});
 const uiOnly=Turn.create(F.match(s,rows,122));const normal=Turn.create(F.match(setup(),rows,122));
 assert.deepEqual(Turn.opts(uiOnly),Turn.opts(normal));assert.deepEqual(Turn.commit(uiOnly,uiOnly.serial,'hold'),Turn.commit(normal,normal.serial,'hold'));
});
test('Form explanation uses the exact preexisting multipliers and isolates weather, fatigue and in-match strain',()=>{
 const s=setup(),p=s.p[8];p.like='солнце';p.dislike='дождь';
 for(const weather of ['солнце','дождь','туман']){
  const y=F.condition(p,weather),expected=F.clamp(p.skills.shot*p.form*(.55+.002*y.happy+.002*y.mot+.0015*y.conf-.0018*y.stress)*(.65+.0035*p.energy)*y.factor*(.86+.002*y.focus));
  const x=F.skillFactors(p,'shot',weather);
  assert(Math.abs(x.value-expected)<1e-10);assert.equal(x.value,F.skill(p,'shot',weather));
 }
 assert(F.skillFactors(p,'shot','дождь',20).energy<F.skillFactors(p,'shot','дождь',0).energy);
 const injured={...p,strain:true},full=F.skillFactors(p,'shot','дождь');
 assert.equal(F.skillFactors(injured,'shot','дождь').strain,.88);assert(Math.abs(F.skill(injured,'shot','дождь')-full.value*.88)<1e-10);
 assert.equal(F.skillFactors(p,'pace','дождь').focus,1);
});
test('Penalty drill rewards actual goals for right angle and timing, with narrower later windows and no duplicate shots',()=>{
 const P=require('./dist/pentrain'),g=P.create(271);
 assert(g.rounds.at(-1).width<g.rounds[0].width);assert.equal(P.kick(g,0),null);
 for(const q of g.rounds){
  assert(P.choose(g,(q.bias+1)%3));const x=q.goal*q.period/2;assert.equal(P.kick(g,x).type,'гол');
  assert.equal(P.kick(g,x),null);assert(P.next(g));
 }
 assert.equal(P.score(g),1);
 const a=P.create(271,true),q=P.current(a);
 P.choose(a,q.bias);assert.equal(P.kick(a,q.goal*q.period/2).type,'сейв');P.next(a);assert.equal(P.score(a),0);
 const b=P.create(271,true);P.choose(b,(q.bias+1)%3);assert.equal(P.kick(b,0).type,'мимо');
});
test('Penalty keyboard shortcut reaches a live drill without hijacking native Space, mixed focus, or browser shortcuts',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync(require.resolve('./dist/app'),'utf8');
 const start=source.indexOf("document.addEventListener('keydown',e=>{const k=e.key.toLowerCase()");
 const end=source.indexOf("document.addEventListener('keyup'",start);
 let handle,inside=true;const actions=[],d={k:'penlab',game:{i:0,log:[]}};
 vm.runInNewContext(source.slice(start,end),{document:{addEventListener:(k,fn)=>{handle=fn;}},d,root:{contains:()=>inside},act:key=>actions.push(key)});
 const event=(key,extra={})=>{let cancelled=false;handle({key,target:{matches:()=>false},preventDefault:()=>{cancelled=true;},...extra});return cancelled};
 assert(event('3'));assert.deepEqual(actions,['penLane:2']);assert(!event(' '));assert(!event('1',{ctrlKey:true}));
 inside=false;assert(!event('2'));inside=true;d.game.log[0]={type:'гол'};assert(!event('2'));
 assert.deepEqual(actions,['penLane:2']);
});
test('Keep-ups: nonuniform 20-beat rhythm, separate exact and late marks, no double hits, actual control gain',()=>{
 const R=require('./dist/rhythm'),g=R.create(729),s=setup(),p=s.p[8],e=p.energy;
 assert.equal(g.beats.length,20);
 assert(new Set(g.beats.slice(1).map((b,i)=>b.at-g.beats[i].at)).size>3);
 const [a,b]=g.beats;assert.equal(R.tap(g,a.at-a.ideal-1),null);assert.equal(R.tap(g,a.at),100);
 assert.equal(R.tap(g,a.at+8),null);assert.equal(R.tap(g,b.at+b.ideal+1),50);
 assert.equal(R.result(g,b.at),null);
 const last=g.beats.at(-1),r=R.result(g,last.at+last.late);
 assert.deepEqual(r,{perfect:1,late:1,missed:18,score:.075});
 const previous=p.skills.hold,gain=F.train(s,p.id,'rhythm',r.score);
 assert(gain>0);assert(p.skills.hold>previous);assert.equal(p.energy,e-12);
 assert.equal(R.create(729,true).beats.length,4);
});
test('Bundled keep-ups goes from free trial to 20 touches and charges energy once',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),energy=read().p[8].energy;
 const play=count=>{
  act('rhythmStart');const t=now,timing=vm.runInContext('d.drill.beats',ctx);
  assert.equal(timing.length,count);
  for(const beat of timing){now=t+beat.at;vm.runInContext('rhythmTick(performance.now())',ctx);assert.match(get('#rhythm-cue').textContent,/СЕЙЧАС/);act('rhythmHit');act('rhythmHit');}
  now+=timing.at(-1).late;vm.runInContext('rhythmTick(performance.now())',ctx);
  assert.match(panel.innerHTML,/100%/);
 };
 act('drill:rhythm');act('rhythmLevel:hard');play(4);assert.match(panel.innerHTML,/Проба без начисления/);assert.equal(read().p[8].energy,energy);
 act('rhythmRated');play(20);assert.match(panel.innerHTML,/Выйти без начисления/);assert.equal(read().p[8].energy,energy);act('claimDrill');act('claimDrill');assert.match(panel.innerHTML,/Контроль \+/);assert.equal(read().p[8].energy,energy-12);
 vm.runInContext('rhythmTick(performance.now()+1000)',ctx);assert.equal(read().trained['P09:rhythm'],1);assert.equal(read().records['P09:rhythm:hard'],100);
});
test('Keeper catch distinguishes holding, deflection, miss and expiry over ten varied balls',()=>{
 const C=require('./dist/catchdrill'),g=C.create(352);
 assert.equal(g.shots.length,10);assert.equal(new Set(g.shots.map(q=>q.height)).size,2);assert(new Set(g.shots.map(q=>q.arrival)).size>3);
 const a=C.shot(g);assert.equal(C.catchBall(g,a.arrival),null);
 assert(C.choose(g,'lane',a.lane));assert(C.choose(g,'height',a.height));
 assert.equal(C.catchBall(g,a.arrival).result,100);assert.equal(C.catchBall(g,a.arrival),null);assert(C.next(g));
 const b=C.shot(g);C.choose(g,'lane',b.lane);C.choose(g,'height',1-b.height);assert.equal(C.catchBall(g,b.arrival).result,50);C.next(g);
 const c=C.shot(g);C.choose(g,'lane',(c.lane+1)%3);C.choose(g,'height',c.height);assert.equal(C.catchBall(g,c.arrival).result,0);C.next(g);
 while(C.shot(g)){const q=C.shot(g);assert.equal(C.catchBall(g,q.arrival,true),null);assert.equal(C.catchBall(g,q.arrival+1000,true).result,0);C.next(g);}
 assert.equal(C.score(g),.15);assert.equal(C.create(352,true).shots.length,2);
});
test('Bundled keeper controls finish free and rated attempts independently and debit once',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',style:{},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),energy=read().p[8].energy;
 const play=count=>{
  for(let i=0;i<count;i++){
   act('catchLaunch');const b=vm.runInContext('CatchDrill.shot(d.game)',ctx);
   act('catchLane:'+b.lane);act('catchHeight:'+b.height);now+=b.arrival;
   vm.runInContext('catchFrame(performance.now())',ctx);assert.match(get('#catch-cue').textContent,/ЛОВИ/);
   act('catchHit');act('catchHit');assert.match(panel.innerHTML,/Поймал · 100/);act('catchNext');
  }
  assert.match(panel.innerHTML,new RegExp('Поймано: '+count+' · отбито: 0 · пропущено: 0'));
 };
 act('drill:catchlab');play(2);assert.match(panel.innerHTML,/Проба без начисления/);assert.equal(read().p[8].energy,energy);
 act('catchRated');play(10);assert.match(panel.innerHTML,/Выйти без начисления/);assert.equal(read().p[8].energy,energy);act('closeDrill');act('claimDrill');assert.equal(read().p[8].energy,energy);assert.equal(F.cityMinute(read(),'P09'),480);act('drill:catchlab');act('catchLevel:hard');play(2);act('catchRated');assert.match(panel.innerHTML,/Сложно/);play(10);act('claimDrill');act('claimDrill');assert.equal(read().records['P09:catchlab:hard'],100);assert.equal(read().records['P09:catchlab:normal'],undefined);assert.match(panel.innerHTML,/Сейв \+/);assert.equal(read().p[8].energy,energy-12);
 act('catchNext');assert.equal(read().trained['P09:catchlab'],1);assert.equal(F.cityMinute(read(),'P09'),540);
 act('closeDrill');assert.match(panel.innerHTML,/08:00–09:00<\/b> · Ловля мяча/);
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'city'}})}});
 assert.match(panel.innerHTML,/08:00–09:00<\/b> · Ловля мяча/);
});
test('Accepted training spends one hero hour and cannot consume a booked exhibition or hours after closing',()=>{
 const s=setup(),p=s.p[8];s.cityTimes={[p.id]:1100};s.exhibits={[p.id]:{day:s.day}};
 const e=p.energy;assert.equal(F.timedTrainingOffer(s,p.id).reason,'exhibit');
 assert.equal(F.timedTrain(s,p.id,'penlab',1),null);assert.equal(p.energy,e);assert.equal(F.cityMinute(s,p.id),1100);
 s.cityPlaces={[p.id]:'cinema'};s.cityTimes[p.id]=1080;assert.equal(F.timedTrainingOffer(s,p.id).reason,'ready');
 const q=F.timedTrain(s,p.id,'penlab',1);assert.deepEqual([q.start,q.end],[1080,1140]);assert.equal(p.energy,e-12);
 assert.equal(F.cityMinute(JSON.parse(JSON.stringify(s)),p.id),1140);assert.equal(F.cityMinute(s,s.p[7].id),480);
 const reopened=JSON.parse(JSON.stringify(s));assert.equal(F.trainingAgenda(reopened,p.id)[0].key,'penlab');
 assert.deepEqual(F.trainingAgenda(reopened,s.p[7].id),[]);
 F.advance(reopened);assert.deepEqual(F.trainingAgenda(reopened,p.id),[]);
 s.cityTimes[p.id]=1350;assert.equal(F.timedTrainingOffer(s,p.id).reason,'closed');
 assert.equal(F.timedTrain(s,p.id,'penlab',1),null);assert.equal(p.energy,e-12);
 s.cityTimes[p.id]=1250;p.energy=1;assert.equal(F.timedTrain(s,p.id,'penlab',1),null);assert.equal(F.cityMinute(s,p.id),1250);
});
test('Saved tempo slows only free trials; visual and scoring time agree and rated pace stays fixed',()=>{
 const P=require('./dist/presentation'),R=require('./dist/rhythm'),C=require('./dist/catchdrill'),s=setup();
 assert.equal(P.setting(s,'practiceTempo',50),false);assert(P.setting(s,'practiceTempo',65));
 const restored=JSON.parse(JSON.stringify(s));assert.equal(P.read(restored).practiceTempo,65);
 assert.equal(P.practiceElapsed(restored,false,1000),1000);
 assert.equal(P.practiceElapsed(restored,true,1000),650);
 const g=R.create(729,true),beat=g.beats[0],t=beat.at/.65;
 assert.equal(R.tap(g,P.practiceElapsed(restored,true,t)),100);
 const c=C.create(341,true),b=C.shot(c);C.choose(c,'lane',b.lane);C.choose(c,'height',b.height);
 const elapsed=P.practiceElapsed(restored,c.practice,b.arrival/.65);
 assert.equal(C.cue(c,elapsed).ready,true);assert.equal(C.catchBall(c,elapsed).result,100);
});
test('Exhibition transit uses the same city route: 18:30 finish fits, 19:00 off-site does not',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 p.social={...(p.social??{}),emilia:{track:1,chapter:2}};
 s.cityPlaces={[id]:'academy'};s.cityTimes={[id]:1080};s.exhibits={[id]:{day:s.day}};
 const before=JSON.stringify(s),q=F.timedTrainingOffer(s,id);
 assert.equal(q.reason,'travel');assert.equal(q.travel,30);assert.equal(q.leaveBy,1110);
 assert.equal(F.timedTrain(s,id,'penlab',1),null);assert.equal(JSON.stringify(s),before);
 s.cityTimes[id]=1050;const energy=p.energy;
 assert.equal(F.timedTrain(s,id,'penlab',1).end,1110);assert.equal(p.energy,energy-12);
 const reopened=JSON.parse(JSON.stringify(s));assert.equal(F.trainingAgenda(reopened,id).length,1);
 assert.equal(F.travelOffer(reopened,id,'cinema').arrival,1140);assert(F.travel(reopened,id,'cinema'));
 assert(F.attendExhibit(reopened,id));assert.equal(F.cityMinute(reopened,id),1200);
 const onSite=JSON.parse(before);onSite.cityPlaces[id]='cinema';
 assert.equal(F.timedTrain(onSite,id,'penlab',1).end,1140);
});
test('City activity and a detour preserve the booking, but the route to the venue is still reachable',()=>{
 const s=setup(),id=s.p[8].id;s.exhibits={[id]:{day:s.day}};s.cityPlaces={[id]:'park'};s.cityTimes={[id]:1095};
 const before=JSON.stringify(s);
 assert.equal(F.cityStatus(s,id,'park').reason,'exhibit');assert(!F.visit(s,id,'park'));
 assert.equal(F.travelOffer(s,id,'home').arrival,1110);assert(F.travelOffer(s,id,'home').allowed);
 assert.equal(F.travelOffer(s,id,'dealer').arrival,1110);assert(F.travelOffer(s,id,'dealer').allowed);
 assert.equal(F.travelOffer(s,id,'stad').arrival,1125);assert(!F.travel(s,id,'stad'));assert.equal(JSON.stringify(s),before);
 assert.equal(F.travelOffer(s,id,'cinema').arrival,1125);assert(F.travel(s,id,'cinema'));
});
test('Stands read the frozen home fixture snapshot; touring venues and prior saves do not inherit improvements',()=>{
 const S=require('./dist/stadium'),s=setup();
 const opener={home:'ray',key:'LS-7'},home={stadium:S.snapshot(s,opener)};
 assert.deepEqual([S.standProfile(home).seats,S.standProfile(home).rows],[800,3]);
 assert(S.improve(s,0));const after={stadium:S.snapshot(s,opener)};
 assert.deepEqual([S.standProfile(after).seats,S.standProfile(after).rows],[1600,4]);
 assert(S.standProfile(after).endCrowd>S.standProfile(home).endCrowd);
 assert.equal(S.standProfile(JSON.parse(JSON.stringify(home))).seats,800);
 const away={stadium:S.snapshot(s,{home:'sora',key:'LS-8'})};
 assert.equal(S.standProfile(away).seats,null);
 assert.equal(S.standProfile({}).sideCrowd,S.standProfile(away).sideCrowd);
});
test('Pinned ground type affects real planned distance for both sides, combines with weather and survives save',()=>{
 const s=setup();s.weather='дождь';const original=F.match(s,rows,409),clone=k=>Turn.create({...structuredClone(original),surface:k});
 const home=clone('aurora'),port=clone('port'),garden=clone('garden'),legacy=clone(undefined);
 for(const id of [original.players[8].id,original.players[19].id]){
  const sk=(g)=>Turn.speed(g,F.get(g.m,id));
  assert.equal(sk(home),sk(legacy));assert(sk(port)>sk(home));assert(sk(garden)<sk(home));
 }
 const plan=g=>{assert(Turn.plan(g,102,34));return g.plan.x};
 assert(plan(port)>plan(home));assert(plan(garden)<plan(home));
 const M=require('./dist/matchsave');assert(M.begin(s,garden,'friendly'));
 const restored=M.read(JSON.parse(JSON.stringify(s))).g;
 assert.equal(restored.m.surface,'garden');assert.equal(plan(restored),plan(garden));
});
test('Home crowd affects the actual pass odds but not movement, player stats or old away saves',()=>{
 const S=require('./dist/stadium'),s=setup(),m=F.match(s,rows,122);s.stadiumLevel=3;
 const home={...structuredClone(m),stadium:S.snapshot(s,{key:'fixture-1',home:'ray'})};home.homeSupport=S.crowdSupport(home);
 const baseline=Turn.create(structuredClone(m)),boosted=Turn.create(home);
 assert.equal(home.homeSupport,4);assert.equal(S.crowdSupport(m),0);
 const target=m.players[6].id;
 const odds=g=>{assert(Turn.target(g,target));return Turn.opts(g).find(o=>o.id==='pass')?.p;};
 const normal=odds(baseline),supported=odds(boosted);
 assert(Number.isFinite(normal)&&supported>normal);
 assert.equal(Turn.speed(baseline,Turn.active(baseline)),Turn.speed(boosted,Turn.active(boosted)));
 assert.deepEqual(Turn.active(baseline).skills,Turn.active(boosted).skills);
 const legacy={...structuredClone(m),stadium:home.stadium};assert.equal(odds(Turn.create(legacy)),normal);
});
test('Fixture time changes the stadium atmosphere but never tactical choices and persists on resumed match',()=>{
 const S=require('./dist/stadium'),s=setup();
 const times=[1,2,3].map(day=>S.fixtureLight({day}));
 assert.deepEqual(times,['day','dusk','night']);
 assert.equal(S.fixtureLight({day:1,neutral:true}),'night');
 assert.equal(S.fixtureLight({day:3,community:true}),'day');
 assert.equal(S.lightProfile({}),null);
 const games=times.map(k=>Turn.create({...F.match(s,rows,22),kickoffLight:k}));
 assert.deepEqual(games.map(g=>S.lightProfile(g.m).label),['15:00','18:00','20:00']);
 assert.equal(new Set(games.map(g=>S.lightProfile(g.m).sky[0])).size,3);
 assert.deepEqual(Turn.opts(games[0]),Turn.opts(games[2]));
 const M=require('./dist/matchsave');assert(M.begin(s,games[2],'friendly'));
 assert.equal(S.lightProfile(M.read(JSON.parse(JSON.stringify(s))).g.m).label,'20:00');
});
test('Power drill changes timing and width, scores by force error and rejects repeated impacts',()=>{
 const P=require('./dist/powerdrill'),g=P.create(147);
 assert.equal(g.shots.length,8);assert(g.shots.at(-1).period<g.shots[0].period);assert(g.shots.at(-1).span<g.shots[0].span);
 for(const q of g.shots){assert.equal(P.strike(g,q.aim*q.period).percent,100);assert.equal(P.strike(g,0),null);assert(P.next(g));}
 assert.equal(P.score(g),1);const b=P.create(147,true),q=P.shot(b);
 assert.equal(P.mark(b,-1),null);assert.equal(P.strike(b,(q.aim+q.span/2)*q.period).percent,75);
 assert(P.next(b));assert.equal(P.strike(b,10000).percent,0);assert(P.next(b));assert.equal(P.score(b),.375);
});
test('Sprint penalizes false starts, requires alternating steps and rejects double taps and timeout',()=>{
 const S=require('./dist/sprintdrill'),g=S.create(91),a=S.run(g);
 assert.equal(g.runs.length,3);assert.equal(S.signal(g,a.go-350),'false');assert(S.launch(g,a.go-350));
 assert.equal(g.log[0].label,'Фальстарт');assert(!S.launch(g,a.go));assert(S.next(g));
 const b=S.run(g);assert(S.launch(g,b.go+150));assert(!S.step(g,b.go+155,0));assert(!S.step(g,b.go+400,1));
 for(let i=1;i<=8;i++)assert(S.step(g,b.go+150+i*b.step,(i-1)%2));
 assert.equal(g.log[1].points,100);assert.equal(g.log[1].label,'Финиш');assert(S.next(g));
 const c=S.run(g);assert(S.expire(g,c.go+1601));assert(S.next(g));assert.equal(S.score(g),1/3);
});
test('Bundled sprint trial and three runs settle only after explicit acceptance',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),energy=read().p[8].energy;
 const play=count=>{for(let i=0;i<count;i++){
  act('sprintReady');const q=vm.runInContext('SprintDrill.run(d.game)',ctx);now+=q.go;
  vm.runInContext('sprintFrame(performance.now())',ctx);assert.match(get('#sprint-cue').textContent,/ЗЕЛЁНЫЙ/);act('sprintLaunch');
  for(let n=0;n<8;n++){now+=q.step;act('sprintStep:'+n%2);}
  assert.match(panel.innerHTML,/Финиш · 100/);act('sprintNext');
 }};
 act('drill:sprintlab');assert.match(panel.innerHTML,/Сложность спринта/);act('sprintLevel:hard');play(1);assert.equal(read().p[8].energy,energy);assert.equal(read().records['P09:sprintlab:hard'],undefined);
 act('sprintRated');play(3);assert.equal(read().p[8].energy,energy);
 act('claimDrill');act('claimDrill');assert.equal(read().p[8].energy,energy-12);assert.equal(read().trained['P09:sprintlab'],1);assert.equal(read().records['P09:sprintlab:hard'],100);assert.equal(read().records['P09:sprintlab:normal'],undefined);
 assert.equal(F.cityMinute(read(),'P09'),540);
});
test('Endurance uses elapsed time in the prescribed pace and conserves a finite stamina budget',()=>{
 const E=require('./dist/pacedrill'),a=E.create(23),b=E.create(23);
 assert.equal(E.duration(a),60000);assert.equal(E.duration(E.create(23,true)),9000);
 assert.equal(E.result(a,59999),null);
 for(const [i,pace] of b.targets.entries())assert(E.choose(b,pace,i*b.segment));
 const disciplined=E.result(b,60000),alwaysFast=E.create(23);
 E.choose(alwaysFast,2,0);const reckless=E.result(alwaysFast,60000);
 assert(disciplined>reckless);assert(reckless<.5);
 assert.equal(E.result(b,90000),disciplined);assert.equal(E.choose(b,0,60000),false);
});
test('Bundled endurance completes a free course, then applies a rated result and one energy debit',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),energy=read().p[8].energy;
 const play=()=>{
  act('paceReady');const g=vm.runInContext('d.game',ctx),base=now;
  for(const [i,x] of g.targets.entries()){now=base+i*g.segment;act('pacePick:'+x);assert.match(get('#pace-target').textContent,/Нужный темп/);}
  now=base+g.targets.length*g.segment;vm.runInContext('paceFrame(performance.now())',ctx);
  assert.match(panel.innerHTML,/времени в нужном темпе/);
 };
 act('drill:pacelab');play();assert.equal(read().p[8].energy,energy);
 act('paceRated');play();assert.equal(read().p[8].energy,energy);
 act('claimDrill');act('claimDrill');assert.equal(read().p[8].energy,energy-12);assert.equal(read().trained['P09:pacelab'],1);
});
test('Strength trial tolerates cancel without scoring; all twelve rated repetitions require a valid hold',()=>{
 const A=require('./dist/strengthdrill'),g=A.create(194),first=A.rep(g);
 assert.equal(g.reps.length,12);assert(first.window>g.reps.at(-1).window);
 assert(A.begin(g,400));assert(A.cancel(g));assert.equal(A.release(g,400+first.aim),null);
 assert(A.begin(g,500));assert(!A.begin(g,501));assert(A.release(g,500+first.aim).ok);assert.equal(A.release(g,8000),null);assert(A.next(g));
 for(const [i,q] of g.reps.entries()){if(i===0)continue;assert(A.begin(g,10000));assert.equal(A.release(g,10000+(i===1?10:q.aim)).ok,i!==1);assert(A.next(g));}
 assert.equal(A.score(g),11/12);
 const easy=A.create(194,false,'easy'),hard=A.create(194,false,'hard');
 assert.deepEqual(easy.reps.map(x=>x.aim),hard.reps.map(x=>x.aim));
 for(let i=0;i<12;i++)assert(easy.reps[i].window>g.reps[i].window&&g.reps[i].window>hard.reps[i].window);
 A.begin(easy,0);A.begin(hard,0);
 assert(A.release(easy,first.aim+160).ok);assert(!A.release(hard,first.aim+160).ok);
 assert.equal(A.create(194,false,'unknown').level,'normal');
});
test('Bundled career plays all 14 tactical league fixtures from a fresh save without inserting scores',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map();
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){},body:{classList:{add(){},remove(){}}}},structuredClone,addEventListener(){},requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 const run=code=>vm.runInContext(code,ctx);
 run('Date.now=()=>1893456000000;window.TurnView={...window.TurnView,active:()=>false,shell:(host,m,o)=>{window.acceptedMatch=o;}};');
 const read=()=>JSON.parse(saved.get('rising-stars-v1'));
 let northShown=0,gardenShown=0,auroraShown=0;
 for(let i=0;i<14;i++){
  for(let skipped=0;skipped<5&&run('!League.available(s)');skipped++)act('advance');
  assert(run('!!League.available(s)'));
  const fixture=run('League.next(s)');
  const checkpoint=()=>run('JSON.stringify({day:s.day,formation:s.formation,coins:s.coins,pending:s.pendingMatch})');
  const before=checkpoint();act('openLeague');
  if(fixture.home==='nord'){assert.match(panel.innerHTML,/data-venue-preview="north-port-overhead"[^]+<figcaption>Северный порт<\/figcaption>/);northShown++;}
  else if(fixture.home==='ray'){assert.match(panel.innerHTML,/data-venue-preview="city-aurora-overhead"/);auroraShown++;}
  else if(fixture.home==='sora'){assert.match(panel.innerHTML,/data-venue-preview="district-garden-(?:overhead|snow)"[^]+<figcaption>Сад фонарей<\/figcaption>/);gardenShown++;}
  else assert.doesNotMatch(panel.innerHTML,/data-venue-preview=/);
  assert.match(panel.innerHTML,/<details class="form-details fixture-details"><summary>Условия матча и тактика<\/summary>/);
  if(fixture.home==='sora')assert.match(panel.innerHTML,/Тактика соперника:[^]+data-league-rival="sora"[^]+Погода на иллюстрации не является прогнозом/);
  else assert.doesNotMatch(panel.innerHTML,/data-league-rival=/);
  assert.equal(checkpoint(),before);
  const previewBefore=run('JSON.stringify(s)');run('leagueVenuePreview(League.next(s))');assert.equal(run('JSON.stringify(s)'),previewBefore);
  act('leagueMatch');assert.equal(read().pendingMatch.kind,'league');
  const g=ctx.acceptedMatch.restore;
  assert.equal(g.round,0);
  let guard=0;
  while(g.phase!=='end'&&guard++<52){
   if(g.phase==='half')assert(run('Tactical.half(acceptedMatch.restore)'));
   else if(g.phase==='storm')assert(run('Tactical.resumeStorm(acceptedMatch.restore)'));
   else if(g.phase==='show')assert(run('Tactical.complete(acceptedMatch.restore)'));
   else{
    assert.equal(g.phase,'choose');
    assert(run(`(()=>{const g=acceptedMatch.restore,opts=Tactical.opts(g),id=['shot','dribble','carry','tackle','close','hold'].find(id=>opts.some(o=>o.id===id))??opts[0].id;return Tactical.commit(g,g.serial,id);})()`));
   }
   ctx.acceptedMatch.store(g);
  }
  assert.equal(g.phase,'end');const reward=ctx.acceptedMatch.done(g),snapshot=read();
  assert(reward>=0);assert.equal(snapshot.league.results.length,i+1);assert.equal(snapshot.matchReports.length,i+1);
  assert.equal(ctx.acceptedMatch.done(g),reward);
  assert.equal(read().coins,snapshot.coins);
  ctx.acceptedMatch.exit();
  run("s=JSON.parse(localStorage.getItem('rising-stars-v1'))");
 }
 assert.equal(northShown,1);assert.equal(gardenShown,1);assert.equal(auroraShown,7);
 assert.equal(read().league.results.length,14);
 assert.equal(read().league.results.flatMap(r=>r.matches).length,56);
 assert.equal(run("League.standings(s.league).find(p=>p.id==='ray').p"),14);
 assert(run('!!League.outcome(s.league)'));assert.equal(read().gateHistory.length,7);
 act('openLeague');assert.match(panel.innerHTML,/Сыграно туров: 14 из 14/);
 act('rollSeason');assert.equal(read().league.number,2);assert.equal(read().leagueHistory.length,1);
});
test('Zoom and camera zone are retained across reload without changing the frozen turn or receiver',()=>{
 const s=setup(),M=require('./dist/matchsave'),g=Turn.create(F.match(s,rows,122));
 assert(Turn.target(g,g.m.players[9].id));
 const before={serial:g.serial,round:g.round,score:g.m.score.slice(),seed:g.m.seed,target:g.target,opts:Turn.opts(g)};
 assert.deepEqual(Pitch.savedCamera(g),{setting:'full',zone:'ball'});
 assert(Pitch.setCamera(g,'zoom','attack'));assert(M.begin(s,g,'friendly'));
 const saved=M.read(JSON.parse(JSON.stringify(s))).g;
 assert.deepEqual(Pitch.savedCamera(saved),{setting:'zoom',zone:'attack'});
 assert.deepEqual({serial:saved.serial,round:saved.round,score:saved.m.score,seed:saved.m.seed,target:saved.target,opts:Turn.opts(saved)},before);
 assert(!Pitch.setCamera(saved,'zoom','bogus'));assert(Pitch.setCamera(saved,'full','attack'));
 assert.deepEqual(Pitch.savedCamera(saved),{setting:'full',zone:'ball'});
});
test('Bundled interruption stops active elapsed time without charging and cancels held reps over orientation changes',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),saved=new Map(),nodes=new Map(),events={},screenEvents={};let now=0;
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',handlers:{},children:[],textContent:'',addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});
  return nodes.get(k);
 }
 const doc={hidden:false,querySelector:get,addEventListener(n,f){events[n]=f}};
 const ctx=vm.createContext({document:doc,structuredClone,addEventListener(n,f){screenEvents[n]=f},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const panel=get('#root'),act=(action)=>panel.handlers.click({target:{closest:()=>({dataset:{action}})}});
 get('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'academy'}})}});
 const read=()=>JSON.parse(saved.get('rising-stars-v1')),initial=read().p[8].energy,run=code=>vm.runInContext(code,ctx);
 act('drill:pacelab');act('paceLevel:hard');act('paceReady');now=7500;run('frame(performance.now())');act('paceRated');assert.equal(run('d.game.level'),'hard');act('paceReady');
 now+=1200;run('frame(performance.now())');doc.hidden=true;events.visibilitychange();
 now+=65000;run('frame(performance.now())');doc.hidden=false;events.visibilitychange();
 assert.match(panel.innerHTML,/Начать попытку заново/);assert.doesNotMatch(panel.innerHTML,/Засчитать/);
 act('claimDrill');assert.equal(read().p[8].energy,initial);
 act('restartInterrupted');assert.match(panel.innerHTML,/Зачёт · 60 секунд/);assert.equal(run('d.game.level'),'hard');
 act('paceReady');now+=60000;run('frame(performance.now())');act('claimDrill');act('claimDrill');
 assert.equal(read().p[8].energy,initial-12);assert.equal(read().trained['P09:pacelab'],1);assert(Number.isFinite(read().records['P09:pacelab:hard']));
 act('closeDrill');act('drill:strengthlab');act('strengthLevel:hard');
 assert.match(panel.innerHTML,/Сложно/);assert.equal(run('d.game.level'),'hard');
 act('strengthHold');
 now+=900;screenEvents.orientationchange();
 let state=run('d.game');assert.equal(state.start,null);assert.equal(state.log.length,0);
 run('strengthEnd()');assert.equal(state.log.length,0);assert.equal(read().p[8].energy,initial-12);
 act('strengthHold');now+=run('StrengthDrill.rep(d.game).aim');act('strengthHold');
 assert.equal(state.log.length,1);assert.equal(state.log[0].ok,true);
 act('strengthLevel:easy');assert.equal(run('d.game.level'),'hard');
 act('strengthNext');act('strengthHold');now+=run('StrengthDrill.rep(d.game).aim');act('strengthHold');act('strengthNext');
 assert.equal(read().p[8].energy,initial-12);
 act('strengthRated');assert.equal(run('d.game.level'),'hard');
 for(let i=0;i<12;i++){act('strengthHold');now+=run('StrengthDrill.rep(d.game).aim');act('strengthHold');act('strengthNext');}
 act('claimDrill');act('claimDrill');
 assert.equal(read().p[8].energy,initial-24);
 assert.equal(read().records['P09:strengthlab:hard'],100);
 assert.equal(read().records['P09:strengthlab:easy'],undefined);
});
test('Endurance training makes identical match turns cheaper, but does not increase sprint speed',()=>{
 const old=setup(),trained=structuredClone(old),p=trained.p[8],oldP=old.p[8];
 assert.equal(F.endurance(oldP),60);assert.equal(F.effortFactor(oldP),1);assert(!Object.hasOwn(oldP.skills,'endurance'));
 assert(F.train(trained,p.id,'pacelab',1)>0);assert(F.endurance(p)>60);assert.equal(p.skills.pace,oldP.skills.pace);
 for(const key of ['form','energy','conf','mot','stress'])p[key]=oldP[key];
 const normal=Turn.create(F.match(old,rows,122)),fit=Turn.create(F.match(trained,rows,122));
 assert.equal(Turn.speed(normal,Turn.active(normal)),Turn.speed(fit,Turn.active(fit)));
 assert(Turn.commit(normal,normal.serial,'hold'));assert(Turn.commit(fit,fit.serial,'hold'));
 assert(F.get(fit.m,p.id).spent<F.get(normal.m,p.id).spent);
 assert(F.effortFactor(JSON.parse(JSON.stringify(p)))<1);
});
test('Sprint record unlocks an actual longer run only in a free forward lane for eligible players',()=>{
 const s=setup(),S=require('./dist/squad'),p=s.p[8],gk=s.p[0];
 s.records[p.id+':sprintlab']=79;assert(!F.canSprintMove(s,p));
 s.records[p.id+':sprintlab']=80;s.records[gk.id+':sprintlab']=100;assert(F.canSprintMove(s,p));assert(!F.canSprintMove(s,gk));
 const m=F.match(s,rows,122);assert(S.dress(s,m));
 const a=F.get(m,m.owner);assert(a.sprintMove);
 const defenders=m.players.filter(x=>x.team===1);for(const q of defenders)q.y=66;
 const g=Turn.create(m),opts=Turn.opts(g),rush=opts.find(o=>o.id==='sprintburst');
 assert(rush);assert(rush.d>opts.find(o=>o.id==='run').d+2);assert.equal(rush.superCost,15);
 const block=structuredClone(g);const q=block.m.players.find(q=>q.team===1);q.x=rush.dst.x;q.y=rush.dst.y;
 assert(!Turn.opts(block).some(o=>o.id==='sprintburst'));
 const move=Turn.commit(g,g.serial,'sprintburst');assert(move.special);assert.equal(move.move,'sprintburst');assert.equal(a.spent,15);
 assert.equal(require('./dist/cinema').describe(move,a,null).label,'Рывок I');
 assert(Turn.complete(g));assert(!Turn.opts(g).some(o=>o.id==='sprintburst'));
});
test('Energy preview is read-only and matches both participants’ debits in heat',()=>{
 const {g,a,b}=resonanceFixture(0);g.m.weather='жара';a.skills.endurance=100;
 const o=Turn.opts(g).find(q=>q.id==='resonance'),before=JSON.stringify(g);
 const c=Turn.actionEnergy(g,o);assert.equal(JSON.stringify(g),before);
 assert(Math.abs(c.actor-18.144)<1e-10);assert.equal(c.partner,21.6);
 assert(Turn.commit(g,g.serial,o.id,b.id));assert.equal(a.spent,c.actor);assert.equal(b.spent,c.partner);
});
test('Pressing preview accounts for tactics, capped remaining energy and restart exclusion',()=>{
 const g=Turn.create(F.match(setup(),rows,122)),r=g.m.players.find(q=>q.team===1&&q.role==='FW');
 g.m.owner=r.id;g.m.playStyle='press';g.m.weather='жара';
 const a=Turn.active(g),o=Turn.opts(g).find(q=>q.id==='close')??Turn.opts(g)[0];
 const base=o.super?(o.superCost??16):o.dst?2:1;
 assert.equal(Turn.actionEnergy(g,o).actor,(base+2)*1.35);
 g.restart={kind:'corner',team:1};assert.equal(Turn.actionEnergy(g,o).actor,base*1.35);g.restart=null;
 a.spent=a.energy-.5;assert.equal(Turn.actionEnergy(g,o).actor,.5);
 assert(Turn.opts(g).find(q=>q.id===o.id)?.tired);assert(!Turn.commit(g,g.serial,o.id));assert.equal(a.spent,a.energy-.5);
});
test('Five classic drills separate free trials from rated acceptance, with no charge on exit or double claim',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 for(const k of ['aim','keeper','dribble','pass','tackle']){
  const nodes=new Map(),storage=new Map(),tasks=[];let now=2000;
  const canvas=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  const get=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],getContext:()=>canvas,querySelector:()=>null,addEventListener(){}});return nodes.get(id)};
  const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},setTimeout:f=>tasks.push(f),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
  const run=c=>vm.runInContext(c,ctx),act=x=>run('act('+JSON.stringify(x)+')'),read=()=>JSON.parse(storage.get('rising-stars-v1'));
  const start=read().p[8].energy,play=n=>{act('legacyStart');for(let i=0;i<n;i++){if(k==='aim'){run('d.aim=TargetShot.target(d.aimShot,804)-d.aimShot.wind;d.charged=d.start;d.held=true');now+=804;run('finishAim()');}
   else if(k==='keeper'){now+=run('d.keeper.arrival');act('lane:'+run('d.keeper.lane'));}
   else if(k==='dribble'){act('lane:'+run('d.gate.lane'));now+=run('d.limit')+1;run('drawDrill(performance.now())');}
   else {now+=k==='pass'?run('Array.from({length:420},(_,i)=>i*10).find(t=>PassingDrill.pass(d.pass,t).points===100)'):run('d.duel.centre');act('strike');}
   tasks.splice(0).forEach(f=>f());}assert(run('d.done'));};
  act('drill:'+k);assert.match(get('#root').innerHTML,k==='dribble'?/Трое ворот в пробе/:k==='pass'?/Три передачи в пробе/:k==='keeper'?/Три удара в пробе/:/Две попытки без затрат/);play(['dribble','pass','keeper'].includes(k)?3:2);
  assert.match(get('#drill-buttons').innerHTML,/Проба без начисления/);act('claimDrill');assert.equal(read().p[8].energy,start);
  act('legacyRated');play(k==='dribble'?12:['keeper','pass'].includes(k)?10:k==='tackle'?8:5);assert.match(get('#drill-buttons').innerHTML,/Результат ещё не применён/);act('closeDrill');assert.equal(read().p[8].energy,start);
  act('drill:'+k);if(k==='tackle')act('tackleLevel:hard');if(['dribble','pass','keeper','aim'].includes(k))act('classicLevel:hard');play(['dribble','pass','keeper'].includes(k)?3:2);act('legacyRated');play(k==='dribble'?12:['keeper','pass'].includes(k)?10:k==='tackle'?8:5);act('claimDrill');act('claimDrill');
  assert.equal(read().p[8].energy,start-12);assert.equal(read().trained['P09:'+k],1);if(k==='tackle')assert.equal(read().records['P09:tackle:hard'],100);if(['dribble','pass','keeper','aim'].includes(k)){assert.equal(read().records['P09:'+k],100);assert.equal(read().records['P09:'+k+':hard'],100);assert.equal(read().records['P09:'+k+':normal'],undefined);}
  assert.equal(read().trainingHours.byPlayer.P09[0].end-read().trainingHours.byPlayer.P09[0].start,60);
 }
});
test('Power drill levels change the measured scoring window and speed on the same sequence',()=>{
 const A=require('./dist/powerdrill');
 for(const practice of [true,false]){
  const modes=['easy','normal','hard'].map(k=>A.create(69,practice,k));
  for(let i=0;i<modes[0].shots.length;i++){
   const [easy,normal,hard]=modes.map(g=>g.shots[i]);
   assert.equal(easy.aim,normal.aim);assert.equal(hard.aim,normal.aim);
   assert(easy.period>normal.period&&normal.period>hard.period);
   assert(easy.span>normal.span&&normal.span>hard.span);
  }
  const scores=modes.map(g=>{const q=A.shot(g);return A.strike(g,(q.aim+.09)*q.period).percent});
  assert(scores[0]>scores[1]&&scores[1]>scores[2]);
 }
 assert.equal(A.create(2,false,'__proto__').level,'normal');
});
test('Bundled power trial and rated attempt keep difficulty and save only the accepted level record',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),storage=new Map();let now=1000;
 const get=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],querySelector:()=>null,addEventListener(){}});return nodes.get(id)};
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=c=>vm.runInContext(c,ctx),act=x=>run('act('+JSON.stringify(x)+')'),read=()=>JSON.parse(storage.get('rising-stars-v1'));
 const initial=read().p[8].energy;
 act('drill:powerlab');assert.match(get('#root').innerHTML,/Сложность удара/);act('powerLevel:hard');
 const play=n=>{for(let i=0;i<n;i++){act('powerCharge');act('powerLevel:easy');assert.equal(run('d.game.level'),'hard');now+=run('PowerDrill.shot(d.game).aim*PowerDrill.shot(d.game).period');act('powerStrike');act('powerNext');}};
 play(2);assert.equal(read().records['P09:powerlab:hard'],undefined);
 act('powerRated');assert.equal(run('d.game.level'),'hard');play(8);assert.equal(read().p[8].energy,initial);
 act('claimDrill');act('claimDrill');assert.equal(read().records['P09:powerlab:hard'],100);
 assert.equal(read().records['P09:powerlab:easy'],undefined);assert.equal(read().p[8].energy,initial-12);
});
test('Regulation break recovers up to 15 once on both sides, survives save, never heals substitutions or extra time',()=>{
 const s=setup(),S=require('./dist/squad'),m=S.dress(s,F.match(s,rows,91)),g=Turn.create(m);
 g.phase='half';g.round=9;
 const a=F.get(m,'P10'),b=F.get(m,'P11'),r=m.players.find(q=>q.team===1&&q.role==='FW');
 a.energy=92;a.spent=20;b.energy=98;b.spent=1;r.energy=80;r.spent=5;
 assert(S.substitute(g,'P09','P28'));
 const sub=F.get(m,'P28');sub.energy=80;
 const off=m.players.find(q=>q.team===1&&q.role==='DF');off.sentOff=true;off.spent=16;
 assert.equal(Turn.halftimeEnergy(g,a),15);assert.equal(Turn.halftimeEnergy(g,b),3);assert.equal(Turn.halftimeEnergy(g,sub),0);
 const fresh=JSON.parse(JSON.stringify(g));assert(Turn.half(fresh));
 for(const [id,n] of [[a.id,87],[b.id,100],[r.id,90],[sub.id,80],[off.id,off.energy-16]]){
  const p=F.get(fresh.m,id);assert.equal(p.energy-p.spent,n);
 }
 const restored=JSON.parse(JSON.stringify(fresh));assert(!Turn.half(restored));assert.equal(F.get(restored.m,a.id).spent,5);
 restored.phase='half';restored.m.half=1;restored.extra=true;assert(Turn.half(restored));assert.equal(F.get(restored.m,a.id).spent,5);
 const short=JSON.parse(JSON.stringify(g));short.short=true;assert(Turn.half(short));assert.equal(F.get(short.m,a.id).spent,20);
});
test('Overnight mindset uses individual baselines and a simultaneous snapshot; the preview is read-only and matches next day',()=>{
 const s=setup(),p=s.p[8],same={happy:48,mot:57,conf:80,stress:84,focus:73};
 Object.assign(p,same,{trait:'хладнокровный'});
 const snapshot=JSON.stringify(s),a=F.overnightMind(p),b=F.overnightMind({...p,trait:'эмоциональный'});
 assert.equal(JSON.stringify(s),snapshot);assert.equal(a.base.stress,16);assert.equal(b.base.stress,26);
 assert(a.next.stress<b.next.stress);assert(a.next.focus<p.focus);
 assert.equal(a.next.focus,73+.08*(83-73)+.04*(57-77)-.06*(84-16));
 const career=JSON.parse(snapshot);F.advance(career);for(const [k,n] of Object.entries(a.next))assert.equal(career.p[8][k],n);
 for(let i=0;i<80;i++)F.advance(career);const later=career.p[8];
 assert(later.stress<19&&later.mot>70&&later.focus>74);assert.equal(later.low,0);
 const old=F.overnightMind({trait:'constructor'});assert.deepEqual(old.next,old.base);
});
test('Penalty training grows composure and shot skill; both real pen probabilities respond and survive restore',()=>{
 const s=setup(),t=structuredClone(s),old=s.p[8],trained=t.p[8];
 assert.equal(F.composure(old),65);assert(F.train(t,trained.id,'penlab',1)>0);
 assert(F.composure(trained)>65&&trained.skills.shot>old.skills.shot);
 trained.skills.shot=old.skills.shot;
 for(const k of ['energy','form','conf','mot','stress','focus','happy'])trained[k]=old[k];
 const pen=(career)=>{
  const g=Turn.create(F.match(career,rows,122));const p=F.get(g.m,'P09');g.m.owner=p.id;g.m.control=p.id;g.restart={kind:'pen',team:0};return g;
 };
 assert(Turn.opts(pen(t))[0].p>Turn.opts(pen(s))[0].p);
 const shoot=career=>{
  const g=pen(career),r=F.get(g.m,'P09');g.phase='shoot';g.shoot={order:[[r.id],['P12']],team:0,counts:[0,0],goals:[0,0],entries:[]};return g;
 };
 const before=Turn.shootoutPreview(shoot(s));const after=Turn.shootoutPreview(JSON.parse(JSON.stringify(shoot(t))));
 assert(after.our>before.our);assert.equal(F.composure(after.player),F.composure(trained));
 const g=shoot(t),serial=g.serial;assert(Turn.kickout(g,serial,1));assert(!Turn.kickout(g,serial,1));assert.equal(g.shoot.entries.length,1);
});
test('Penalty miss changes only the taker, once per match, and settles career confidence once after restore',()=>{
 function op(seed){
  const c=setup(),g=Turn.create(F.match(c,rows,seed)),p=F.get(g.m,'P09');
  g.m.owner=p.id;g.m.control=p.id;g.restart={kind:'pen',team:0};return {c,g,p};
 }
 let sample;
 for(let seed=0;seed<100;seed++){const x=op(seed),fx=Turn.commit(x.g,x.g.serial,'pen-left');if(fx.shotResult==='сейв'){sample={...x,seed,fx};break}}
 assert(sample);const {c,g,p,seed,fx}=sample,m=g.m;
 assert.match(fx.user.result,/уверенность −12/);assert.equal(p.conf,61);assert.equal(F.get(m,'P10').conf,73);assert.equal(c.p[8].conf,73);
 assert(!Turn.commit(g,0,'pen-left'));assert.equal(p.conf,61);
 const restored=JSON.parse(JSON.stringify(g));restored.phase='choose';restored.m.seed=seed;restored.m.owner=p.id;restored.m.control=p.id;restored.restart={kind:'pen',team:0};
 assert(Turn.commit(restored,restored.serial,'pen-left'));
 assert.equal(F.get(restored.m,p.id).conf,61);
 restored.m.phase='FINISHED';assert(F.settle(c,restored.m));assert.equal(c.p[8].conf,62);
 assert(!F.settle(c,restored.m));assert.equal(c.p[8].conf,62);
});
test('Keeper difficulty uses the same throws with distinct speed, catch window and delayed hard cue',()=>{
 const A=require('./dist/catchdrill');
 const [easy,normal,hard]=['easy','normal','hard'].map(k=>A.create(3,false,k)),[a,b,c]=[easy,normal,hard].map(A.shot);
 assert.equal(a.lane,c.lane);assert.equal(a.height,c.height);assert(a.arrival>b.arrival&&b.arrival>c.arrival);
 assert(easy.window>normal.window&&normal.window>hard.window);
 assert(A.cue(easy,0).revealed);assert(!A.cue(hard,c.arrival*.4).revealed);assert(A.cue(hard,c.arrival*.43).revealed);
 [easy,normal,hard].forEach(g=>{const x=A.shot(g);A.choose(g,'lane',x.lane);A.choose(g,'height',x.height);});
 assert.equal(A.catchBall(easy,a.arrival-150).result,100);assert.equal(A.catchBall(normal,b.arrival-150).result,100);assert.equal(A.catchBall(hard,c.arrival-150).result,50);
});
test('League kickoff reserves one-hour training and exact travel boundary without spending energy on rejection',()=>{
 const Stadium=require('./dist/stadium'),s=setup(),id=s.p[8].id;
 L.ensure(s);assert.equal(Stadium.kickoffMinute(L.available(s)),null);F.advance(s);
 const f=L.available(s);assert.equal(Stadium.kickoffMinute(f),1080);
 s.cityTimes={[id]:990};s.cityPlaces={[id]:'home'};
 assert.equal(F.timedTrainingOffer(s,id,1080).matchLeave,1050);
 s.cityTimes[id]=991;const old=JSON.stringify(s);assert.equal(F.timedTrainingOffer(s,id,1080).reason,'match');
 assert.equal(F.timedTrain(s,id,'penlab',1,1080),null);assert.equal(JSON.stringify(s),old);
 s.cityTimes[id]=990;assert.equal(F.timedTrain(s,id,'penlab',1,1080).end,1050);
 s.cityTimes[id]=1020;s.cityPlaces[id]='stad';assert.equal(F.timedTrainingOffer(s,id,1080).reason,'ready');
});
test('City match reservation blocks late detours and visits without changing time, but retains the stadium route',()=>{
 const s=setup(),p=s.p[8],id=p.id;s.cityTimes={[id]:1005};s.cityPlaces={[id]:'park'};
 assert.equal(F.travelOffer(s,id,'home',1080).allowed,true);
 assert.equal(F.cityStatus(s,id,'park',1080).reason,'ready');
 s.cityTimes[id]=1006;
 const before=JSON.stringify(s);
 assert.equal(F.cityStatus(s,id,'park',1080).reason,'match');assert(!F.visit(s,id,'park',1080));
 assert.equal(JSON.stringify(s),before);
 s.cityTimes[id]=1036;
 assert.equal(F.travelOffer(s,id,'team',1080).reason,'match');assert.equal(F.travel(s,id,'team',1080),null);
 assert.equal(F.travelOffer(s,id,'stad',1080).allowed,true);
 assert(F.travel(s,id,'stad',1080));assert.equal(F.cityMinute(s,id),1066);
});
test('Finishing a recorded league fixture advances the pinned participant’s city clock once, never on abandonment',()=>{
 const s=setup();L.ensure(s);F.advance(s);const f=L.available(s),id=s.p[8].id,m=F.match(s,rows,31);
 m.fixture=f.key;m.cityFixture={id,key:f.key,day:s.day,kickoff:1080};
 m.score=[1,0];assert(!L.record(s,m));assert.equal(F.cityMinute(s,id),480);
 const saved=JSON.parse(JSON.stringify(m));saved.phase='FINISHED';assert(L.record(s,saved));
 assert.equal(F.cityMinute(s,id),1200);assert.equal(F.cityPlace(s,id),'stad');assert.equal(F.cityMinute(s,s.p[7].id),480);
 assert.equal(F.leagueCityReceipt(JSON.parse(JSON.stringify(s)),id).end,1200);
 assert(F.travel(s,id,'home'));assert(!L.record(s,saved));assert.equal(F.cityMinute(s,id),1230);
 F.advance(s);assert.equal(F.leagueCityReceipt(s,id),null);
});
test('Cup game reserves the pinned city participant’s time through extra time only after an accepted result',()=>{
 const Cup=require('./dist/cup'),Stadium=require('./dist/stadium'),s=setup();
 L.ensure(s);s.day=5;
 // Close the two league rounds due before the first cup date.
 for(let i=0;i<2;i++){const f=L.available(s);assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'cup-setup-'+i,score:[1,0]}));}
 const f=Cup.available(s);assert(f);const id=s.p[8].id,m=F.match(s,rows,31);m.cupKey=f.key;
 m.cityFixture={id,key:f.key,day:s.day,kickoff:Stadium.kickoffMinute(f)};m.score=[1,1];
 m.phase='FINISHED';assert(!Cup.record(s,m));assert.equal(F.cityMinute(s,id),480);
 m.extraTime=true;m.penalties=[5,4];assert(Cup.record(s,m));assert.equal(F.cityMinute(s,id),m.cityFixture.kickoff+150);
 assert.equal(F.leagueCityReceipt(s,id).kind,'cup');assert(!Cup.record(s,m));
});
test('Keeper Wings unlocks from keeper’s rated record and reaches 8–13m only along an open path inside the box',()=>{
 const s=setup(),S=require('./dist/squad'),p=s.p[0];s.records[p.id+':catchlab:easy']=100;s.records[p.id+':catchlab']=100;
 assert(!F.canKeeperWings(s,p));s.records[p.id+':catchlab:normal']=80;assert(F.canKeeperWings(s,p));assert(!F.canKeeperWings(s,s.p[8]));
 const m=S.dress(s,F.match(s,rows,0)),g=Turn.create(m),a=F.get(m,p.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
 m.owner=foe.id;m.control=a.id;for(const z of m.players)z.y=64;
 Object.assign(a,{x:4,y:34});Object.assign(foe,{x:14,y:34});
 const option=Turn.opts(g).find(q=>q.id==='keeperwings');assert(option);assert.equal(option.superCost,13);
 const marker=m.players.find(q=>q.id!==a.id&&q.id!==foe.id);Object.assign(marker,{x:9,y:34});assert(!Turn.opts(g).some(q=>q.id==='keeperwings'));marker.y=64;
 foe.x=17;assert(!Turn.opts(g).some(q=>q.id==='keeperwings'));foe.x=14;
 const fx=Turn.commit(g,g.serial,'keeperwings');assert(fx?.special);assert.equal(a.spent,13);assert(m.superUsed[a.id]);
 assert.equal(fx.mid.owner,a.id);assert.equal(require('./dist/cinema').describe(fx,a,foe).label,'Крылья I');
});
test('Learned move status is read-only and distinguishes empty pitch, low energy, restart and spent allowance',()=>{
 const s=setup(),S=require('./dist/squad'),p=s.p[0];s.records[p.id+':catchlab:normal']=83;
 const g=Turn.create(S.dress(s,F.match(s,rows,0))),m=g.m,a=F.get(m,p.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
 m.owner=foe.id;m.control=a.id;for(const z of m.players)z.y=64;
 Object.assign(a,{x:4,y:34});Object.assign(foe,{x:14,y:34});
 const before=JSON.stringify(g),[ready]=Turn.learnedAvailability(g);assert.equal(JSON.stringify(g),before);
 assert.deepEqual(ready,{name:'Крылья I',ready:true,need:null,cost:13});
 foe.x=19;assert.match(Turn.learnedAvailability(g)[0].need,/8–13/);
 a.spent=a.energy-23;assert.match(Turn.learnedAvailability(g)[0].need,/24 энергии/);
 g.restart={kind:'corner',team:1};assert.match(Turn.learnedAvailability(g)[0].need,/открытой/);
 m.superUsed[a.id]=true;assert.match(Turn.learnedAvailability(g)[0].need,/уже использован/);
});
test('An exhausted player can spend one turn recovering while the opponent still answers, without a refill exploit',()=>{
 const g=Turn.create(F.match(setup(),rows,11)),p=Turn.active(g);
 assert(!Turn.opts(g).some(x=>x.id==='recover'));p.spent=p.energy-12;
 const o=Turn.opts(g).find(q=>q.id==='recover');assert(o);assert.equal(Turn.actionEnergy(g,o).recovery,2);
 const start=g.round,serial=g.serial,prior=p.spent;const fx=Turn.commit(g,serial,'recover');
 assert(fx?.rival);assert.equal(g.round,start+1);assert.equal(p.spent,prior-2);assert(!Turn.commit(g,serial,'recover'));
 const restored=JSON.parse(JSON.stringify(g));assert(Turn.complete(restored));assert.equal(F.get(restored.m,p.id).spent,prior-2);
 const fresh=Turn.create(F.match(setup(),rows,11)),x=Turn.active(fresh);x.energy=8;x.spent=.75;
 const trick=Turn.opts(fresh).find(q=>q.id==='recover');assert.equal(Turn.actionEnergy(fresh,trick).recovery,.75);
 assert(Turn.commit(fresh,fresh.serial,'recover'));assert.equal(x.spent,0);
});
test('At zero energy open play cannot issue paid moves but can safely cede possession and take the AI response',()=>{
 const g=Turn.create(F.match(setup(),rows,11)),p=Turn.active(g);p.energy=0;p.spent=0;
 const opts=Turn.opts(g);assert(opts.find(q=>q.id==='run').tired);assert(opts.find(q=>q.id==='hold').tired);
 const before=JSON.stringify(g);assert(!Turn.commit(g,g.serial,'run'));assert.equal(JSON.stringify(g),before);
 const fx=Turn.commit(g,g.serial,'cede');assert(fx?.rival);assert.notEqual(fx.mid.owner,p.id);assert.equal(p.spent,0);assert.equal(g.round,1);
});
test('New energy rules distinguish pass, finish, and save; an old saved match keeps its original rules',()=>{
 const old=Turn.create(F.match(setup(),rows,11)),g=Turn.create(F.match(setup(),rows,11),{energyRules:2});
 const val=(x,id)=>Turn.actionEnergy(x,{id}).actor;
 assert.equal(val(old,'shot'),1);assert.equal(val(g,'pass'),2);assert.equal(val(g,'shot'),7);assert.equal(val(g,'slide'),6);assert.equal(val(g,'save'),5);
 const charge=(x,label,d)=>Turn.actionEnergy(x,{id:'run',label,d,dst:{x:1,y:1}}).actor;
 assert.equal(charge(g,'Обводка',12),5);assert(Math.abs(charge(g,'Продвинуться',12)-1.8)<1e-8);
 assert.equal(charge(old,'Обводка',12),2);
 const resumed=JSON.parse(JSON.stringify(g));assert.equal(val(resumed,'shot'),7);
 const p=Turn.active(resumed);p.spent=p.energy-5;
 assert(Turn.canAffordAction(resumed,{id:'pass'}));assert(!Turn.canAffordAction(resumed,{id:'shot'}));
});
test('Match keyboard respects the receiver picker, disabled moves, focused controls and browser shortcuts',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const start=source.indexOf('function activeMatchDetails('),end=source.indexOf("document.addEventListener('keydown',key)",start);
 const g={phase:'choose',serial:7};
 const R={g,picker:true,manual:false,host:{querySelector:()=>null},visibleMoves:[{id:'shot',tired:true},{id:'pass',to:'P07'}]},actions=[];
 const box=vm.createContext({R,T:{opts:()=>[{id:'run'},{id:'hold'}]},action:x=>actions.push(x)});
 vm.runInContext(source.slice(start,end),box);
 const fire=(key,extras={},button=false)=>{
  const e={key,target:{matches:()=>false,closest:()=>button?{}:null},preventDefault(){this.defaultPrevented=true;},...extras};
  box.e=e;vm.runInContext('key(e)',box);return !!e.defaultPrevented;
 };
 assert(!fire('2'));assert.deepEqual(actions,[]);
 assert(fire('Escape'));assert.deepEqual(actions,['picker']);actions.length=0;R.picker=false;
 assert(!fire('2',{ctrlKey:true}));assert(!fire('1'));assert(fire('2'));assert.deepEqual(actions,['play:7:pass:P07']);
 actions.length=0;g.phase='half';assert(!fire('Enter',{},true));assert.deepEqual(actions,[]);
 assert(fire('Enter'));assert.deepEqual(actions,['half']);
});
test('Clearing a pinned pass target restores a suggestion without starting a turn or discarding a planned run',()=>{
 const g=Turn.create(F.match(setup(),rows,11),{short:true}),a=Turn.active(g);
 assert(Turn.plan(g,a.x+5,a.y+2));const plan={...g.plan};
 const suggestion=Turn.availableReceiver(g).id;
 const alternate=Turn.receivers(g).find(q=>q.id!==suggestion&&q.options.length);
 assert(alternate);assert(Turn.target(g,alternate.id));
 const option=Turn.opts(g).find(q=>q.to===alternate.id);assert(option);
 const seed=g.m.seed,serial=g.serial,round=g.round;assert(Turn.clearTarget(g));
 assert.equal(Turn.availableReceiver(g).id,suggestion);assert.equal(g.m.seed,seed);assert.equal(g.serial,serial);assert.equal(g.round,round);assert.deepEqual(g.plan,plan);
 assert(!Turn.commit(g,serial,option.id,alternate.id));assert(!Turn.clearTarget(JSON.parse(JSON.stringify(g))));
});
test('Pass-on-run preview uses the exact landing spot, without advancing time or labeling an offside lane',()=>{
 const g=Turn.create(F.match(setup(),rows,11),{short:true}),a=Turn.active(g),b=F.get(g.m,'P10');
 a.x=55;a.y=26;b.x=62;b.y=28;g.m.ball.x=55;g.m.ball.y=26;for(const foe of g.m.players.filter(p=>p.team===1)){foe.x=90;foe.y=55;}
 assert(!Turn.receivingPreview(g));assert(Turn.target(g,b.id));
 const p=Turn.receivingPreview(g);assert(p);assert.deepEqual(p.landing,Turn.opts(g).find(q=>q.id==='through').landing);
 const before=JSON.stringify(g);p.landing.x=1;assert.equal(JSON.stringify(g),before);
 a.spent=a.energy;assert(!Turn.receivingPreview(g));a.spent=0;
 for(const foe of g.m.players.filter(p=>p.team===1))foe.x=57;
 assert(!Turn.receivingPreview(g));
});
test('High contrast is an independent saved option and uses distinct high-contrast shapes',()=>{
 const P=require('./dist/presentation'),s=setup();
 assert.equal(P.read(s).contrast,false);assert(!P.setting(s,'contrast','yes'));assert(P.setting(s,'contrast',true));
 assert.equal(P.read(JSON.parse(JSON.stringify(s))).contrast,true);assert.equal(P.read(s).lite,false);
 assert.equal(P.marker(0),'circle');assert.equal(P.marker(1),'square');
 const c=P.contrastColors,l=x=>{
  const z=x.slice(1).match(/../g).map(a=>parseInt(a,16)/255).map(v=>v<=.04225?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*z[0]+.7152*z[1]+.0762*z[2];
 };
 for(const v of ['line','home','away'])assert((l(c[v])+.05)/(l(c.grass)+.05)>4.5);
});
test('Match menu changes contrast, repaints, and leaves pending turn and camera state untouched',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const start=source.indexOf('function action(value){'),end=source.indexOf('function syncCameraControls',start);
 const g={phase:'choose',serial:4,round:2,target:'P07',m:{seed:6},plan:{x:4,y:3},camera:{view:'zoom',zone:'attack'}}, before=JSON.stringify(g),seen=[];
 const R={g,manual:true,panel:{querySelector:()=>({focus:()=>seen.push('focus')})},opts:{presentation:{contrast:false},setPresentation:(k,v)=>{seen.push([k,v]);return {contrast:v}}}};
 const box=vm.createContext({R,dimensions:()=>seen.push('dimensions'),ui:()=>seen.push('ui'),paint:()=>seen.push('paint')});
 vm.runInContext(source.slice(start,end)+';action("matchContrast");',box);
 assert.equal(JSON.stringify(g),before);assert.equal(R.opts.presentation.contrast,true);
 assert.deepEqual(seen,[['contrast',true],'dimensions','ui','paint','focus']);
});
test('City agenda orders training, a pending official fixture, and a booking without mixing players or days',()=>{
 const s=setup();const id=s.p[8].id;s.exhibits={[id]:{day:s.day}};assert(F.timedTrain(s,id,'penlab',1));
 const fixture={key:'L1-R1',kickoff:1080,label:'Матч'};
 assert.deepEqual(F.cityAgenda(s,id,fixture).map(q=>[q.start,q.kind,q.status]),[[480,'training','done'],[1080,'match','planned'],[1140,'exhibit','planned']]);
 assert.equal(F.cityAgenda(s,s.p[7].id).length,0);
 s.cityTimes[id]=1150;assert.equal(F.cityAgenda(JSON.parse(JSON.stringify(s)),id).at(-1).status,'missed');
 F.advance(s);assert.equal(F.cityAgenda(s,id).length,0);
});
test('Offline worker caches only the game shell, keeps online responses, and does not intercept APIs',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/offline-worker.js','utf8'),origin='https://game.example';
 const events={},keys=new Map([['unrelated',new Map()],['rising-stars-shell-old',new Map()]]);
 const cache={keys:async()=>[...keys.keys()],delete:async k=>keys.delete(k),match:async (url,{cacheName})=>keys.get(cacheName)?.get(url),open:async k=>{
  if(!keys.has(k))keys.set(k,new Map());
  const m=keys.get(k);return {put:async(k,v)=>m.set(k,v),match:async k=>m.get(k)};
 }};
 const stored={ok:true,status:200,headers:{get:()=> 'text/html'},tag:'cached',
  clone(){return {...this,text:async()=>'<small id="game-release" data-release="0836">'};}};
 const online={ok:true,status:200,tag:'online'},unprocessable={ok:false,status:404},outage={ok:false,status:503};
 let incoming=stored,repair=stored;const requests=[];
 const context={URL,AbortController,setTimeout,clearTimeout,caches:cache,self:{location:{origin},clients:{claim:async()=>{}},addEventListener:(k,f)=>events[k]=f},
  fetch:async (x,options)=>{requests.push(x);const next=options?.cache==='reload'?repair:incoming;if(next instanceof Error)throw next;return next;}};
 vm.runInNewContext(source,context);
 let result;const trigger=(name,event)=>{result=undefined;events[name]({...event,respondWith:p=>{result=p},waitUntil:p=>{result=p}});return result;};
 await trigger('install');await trigger('activate');assert(keys.has('unrelated'));assert(!keys.has('rising-stars-shell-old'));assert.equal(requests[0],origin+'/index.html');
 const nav={method:'GET',mode:'navigate',url:origin+'/?qa=1'};incoming=online;assert.equal(await trigger('fetch',{request:nav}),online);
 incoming=new Error('offline');assert.equal(await trigger('fetch',{request:nav}),stored);
 incoming=outage;assert.equal(await trigger('fetch',{request:nav}),stored);
 incoming=unprocessable;assert.equal(await trigger('fetch',{request:nav}),unprocessable);
 assert.equal(trigger('fetch',{request:{...nav,url:origin+'/api/version'}}),undefined);
 assert.equal(trigger('fetch',{request:{...nav,method:'POST'}}),undefined);
 assert.equal(trigger('fetch',{request:{...nav,url:'https://other.example/'}}),undefined);
 assert.equal(trigger('fetch',{request:{...nav,mode:'cors'}}),undefined);
 const current=[...keys.keys()].find(k=>k.startsWith('rising-stars-shell-'));
 keys.delete(current);
 const canonical={...nav,url:origin+'/'};
 const bareOnline={...stored,tag:'live-render'};incoming=bareOnline;
 assert.equal(await trigger('fetch',{request:nav}),bareOnline);
 assert(!keys.has(current),'query-bearing navigation is never cached');
 repair=new Error('cache refill fetch failed');
 assert.equal(await trigger('fetch',{request:canonical}),bareOnline);
 assert(!keys.has(current),'online play survives failure to restore');
 repair=stored;
 assert.equal(await trigger('fetch',{request:canonical}),bareOnline);
 assert.equal(keys.get(current).get(origin+'/'),stored,'only anonymous canonical response was saved');
 incoming=new Error('offline');
 assert.equal(await trigger('fetch',{request:nav}),stored);
 keys.delete(current);
 await assert.rejects(trigger('fetch',{request:nav}),/offline/);
 assert(!keys.has(current),'an offline cache miss does not create an empty cache');
});
test('Offline badge cannot say ready before both worker control and a cached page',()=>{
 const P=require('./dist/presentation');
 assert.equal(P.offlineStatus(false,false,false),'no-support');
 assert.equal(P.offlineStatus(true,false,true),'pending');
 assert.equal(P.offlineStatus(true,true,false),'no-copy');
 assert.equal(P.offlineStatus(true,true,true),'ready');
});
test('Bundled match write keeps a visible warning until storage succeeds, with retry independent of turns',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),storage=new Map();let blocked=false;
 function get(id){
  if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',hidden:true,children:[],handlers:{},addEventListener(n,f){this.handlers[n]=f},focus(){},querySelector(){return null},querySelectorAll(){return[]}});
  return nodes.get(id);
 }
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},
  localStorage:{getItem:k=>storage.get(k),setItem(k,v){if(blocked)throw Error('quota');storage.set(k,v)}}});
 ctx.window=ctx;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 assert.equal(get('#save-recovery').hidden,true);
 blocked=true;
 const unchanged=storage.get('rising-stars-v1');
 assert.equal(vm.runInContext('s.coins=777;matchWrite()',ctx),false);
 assert.equal(get('#save-recovery').hidden,false);
 assert.match(get('#save-recovery-text').textContent,/Прогресс матча не записан/);
 get('#save-retry').handlers.click();
 assert.equal(get('#save-recovery').hidden,false);
 assert.equal(storage.get('rising-stars-v1'),unchanged);
 blocked=false;get('#save-retry').handlers.click();
 assert.equal(get('#save-recovery').hidden,true);
 assert.match(get('#toast').textContent,/Прогресс матча сохранён/);
 const saved=JSON.parse(storage.get('rising-stars-v1'));
 assert.equal(saved.coins,777);assert.equal(saved.day,1);
});
test('Unused reserves lose motivation once per four days in official matches; substitutes and medical rest do not',()=>{
 const s=setup();Squad.select(s,'442');
 const used=Squad.known(s,'P28'),starter=Squad.known(s,'P09'),unused=Squad.known(s,'P23'),injured=Squad.known(s,'P24'),suspended=Squad.known(s,'P25');
 injured.injuryUntil=injured.medicalUntil=s.day+20; s.suspensions={P25:1};
 const snapshot=[used,starter,unused,injured,suspended].map(p=>p.mot);
 const m=Squad.dress(s,F.match(s,rows,91),'442',true),g=Turn.create(m);
 assert.deepEqual(Squad.settleBenchMorale(s,m),[]);
 g.phase='half';g.round=9;assert(Squad.substitute(g,'P09','P28'));
 g.phase='end';m.phase='FINISHED';
 const first=Squad.settleBenchMorale(s,m);assert.deepEqual(first.find(x=>x.name===unused.name),{name:unused.name,loss:15});
 assert.deepEqual([used,starter,unused,injured,suspended].map(p=>p.mot),snapshot.map((v,i)=>i===2?v-15:v));
 assert.deepEqual(Squad.settleBenchMorale(s,m),[]);
 m.benchMorale=first;const report=require('./dist/matchreport').record(s,g,'league');
 assert.deepEqual(report.benchMorale,first);
 const next=JSON.parse(JSON.stringify(s)),reserve=Squad.known(next,'P23');
 const later=(day,official)=>{next.day=day;const x=Squad.dress(next,F.match(next,rows,day),'442',official);x.phase='FINISHED';return Squad.settleBenchMorale(next,x)};
 assert(!later(s.day+3,true).some(x=>x.name===reserve.name));
 assert.deepEqual(later(s.day+4,false),[]);
 assert(later(s.day+4,true).some(x=>x.name===reserve.name&&x.loss===15));
 assert.equal(reserve.mot,snapshot[2]-30);
});
test('Cup final morale is earned only by participants once, and the protocol survives reload',()=>{
 const s=setup();L.ensure(s).startDay=-50;L.ensure(s).results=Array.from({length:14},()=>({matches:[]}));
  Squad.ensure(s);const captain=s.p[8],reserve=Squad.known(s,'P23');captain.happy=40;captain.conf=45;const previous=reserve.mot;
 for(let i=0;i<3;i++){
  const f=Cup.available(s), m=Squad.dress(s,F.match(s,rows,611+i),'442',true);
  m.phase='FINISHED';m.cupKey=f.key;m.score=[2,1];
  assert(Cup.record(s,m));assert.equal(m.titleMorale===true,i===2);
  assert.equal(captain.happy,[49,58,78][i]);assert.equal(captain.conf,[51,57,72][i]);
  assert.equal(reserve.mot,previous);
  assert.equal(Cup.record(s,m),false);
  if(i===2){const R=require('./dist/matchreport');R.record(s,{m,phase:'end'},'cup');assert.equal(R.find(JSON.parse(JSON.stringify(s)),m.matchId).titleMorale,true);}
 }
});
test('Sprint levels change the actual reaction window, step cadence and false start cues',()=>{
 const S=require('./dist/sprintdrill'),[easy,normal,hard]=['easy','normal','hard'].map(level=>S.create(114,false,level));
 const q=S.run(normal);
 assert.equal(S.signal(easy,q.go-650),'wait');
 assert.equal(S.signal(normal,q.go-650),'wait');
 assert.equal(S.signal(hard,q.go-650),'false');
 assert.equal(S.signal(easy,q.go+1700),'go');
 assert.equal(S.signal(normal,q.go+1700),'expired');
 assert.equal(S.signal(hard,q.go+900),'expired');
 assert(S.run(easy).step>q.step&&q.step>S.run(hard).step);
 assert.equal(S.create(114,false,'bad').level,'normal');
});
test('The reserve warning matches actual settlement after planned rest and the four-day grace period',()=>{
 const s=setup();Squad.ensure(s);const safe=Squad.known(s,'P23');const m=()=>{
  const x=Squad.dress(s,F.match(s,rows,820+s.day),'442',true);x.phase='FINISHED';return x;
 };
 assert.equal(Squad.benchMoraleStatus(s,safe).loss,15);
 const Plan=require('./dist/training');
 assert(Plan.edit(s,safe.id,0,'rest'));assert(Plan.apply(s,safe.id));assert.equal(safe.injuryUntil,undefined);
 assert.equal(Squad.benchMoraleStatus(s,safe).reason,'recovery');
 assert(!Squad.settleBenchMorale(s,m()).some(x=>x.name===safe.name));
 s.day=2;assert.equal(Squad.benchMoraleStatus(s,safe).reason,'recovery');
 s.day=3;assert.equal(Squad.benchMoraleStatus(s,safe).reason,'eligible');
 assert(Squad.settleBenchMorale(s,m()).some(x=>x.name===safe.name));
 assert.deepEqual(Squad.benchMoraleStatus(s,safe),{reason:'cooldown',day:7});
 s.day=7;assert.equal(Squad.benchMoraleStatus(s,safe).reason,'eligible');
});
test('Granite I is a learned clean defensive interception in an open lane and spends just one turn',()=>{
 const s=setup(),defender=s.p[1],forward=s.p[8];
 s.records[defender.id+':tackle']=79;assert(!F.canGranite(s,defender));
 s.records[defender.id+':tackle']=80;s.records[forward.id+':tackle']=100;
 assert(F.canGranite(s,defender));assert(!F.canGranite(s,forward));
 const g=Turn.create(Squad.dress(s,F.match(s,rows,0))),m=g.m;
 const a=F.get(m,defender.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
 m.owner=foe.id;m.control=a.id;for(const z of m.players)z.y=65;
 Object.assign(a,{x:31,y:34});Object.assign(foe,{x:36,y:34});
 const option=Turn.opts(g).find(q=>q.id==='granite');
 assert(option);assert.equal(option.superCost,9);assert.match(Turn.learnedAvailability(g)[0].name,/Гранит I/);
 const mark=m.players.find(q=>q.id!==a.id&&q.id!==foe.id);Object.assign(mark,{x:33,y:34});
 assert(!Turn.opts(g).some(q=>q.id==='granite'));mark.y=65;
 a.x=40;assert(!Turn.opts(g).some(q=>q.id==='granite'));a.x=31;
 const fx=Turn.commit(g,g.serial,'granite');
 assert(fx.special);assert.equal(g.round,1);assert.equal(a.spent,9);assert(m.superUsed[a.id]);
 assert.equal(fx.mid.owner,a.id);assert.equal(m.playerStats[a.id].tackles,1);assert(fx.rival);
 assert.equal(require('./dist/cinema').describe(fx,a,foe).label,'Гранит I');
 assert(Turn.complete(g));assert(!Turn.opts(g).some(q=>q.id==='granite'));
});
test('Clean tackle timing cannot score on feints or after the window, and difficulties change the actual geometry and pace',()=>{
 const T=require('./dist/tackledrill');
 const a=T.duel(77,'easy',1),b=T.duel(77,'normal',1),h=T.duel(77,'hard',1);
 assert(a.centre>b.centre&&b.centre>h.centre);
 assert(a.span>b.span&&b.span>h.span);
 const fake=h.centre-h.span-200;assert.equal(T.cue(h,fake),'feint');assert.equal(T.score(h,fake),0);
 assert.equal(T.score(h,h.end+1),0);assert.equal(T.score(h,h.centre+h.span+1),0);
 assert.equal(T.score(h,h.centre+h.span),1);assert.equal(T.position(h,h.centre),300);
});
test('The tackle cue and attempt explain a feint, early and late input without awarding points',()=>{
 const T=require('./dist/tackledrill'),q=T.duel(77,'hard',1);
 assert.match(T.attempt(q,1).feedback,/Рано/);
 assert.match(T.attempt(q,q.centre-q.span-200).feedback,/финт/);
 assert.match(T.attempt(q,q.centre+q.span+1).feedback,/Поздно/);
 assert.deepEqual(T.attempt(q,q.centre),{points:1,feedback:'Чистый отбор · 100%.'});
 assert.match(T.label('between'),/СЛЕДУЮЩАЯ ДУЭЛЬ/);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/id="tackle-strike".*aria-describedby="tackle-cue"/);
});
test('The Granite card opens the selected defender’s free trial and shows separate rated records',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("s.selected='P02';s.records['P02:tackle']=75;s.records['P02:tackle:hard']=75;s.records['P02:tackle:easy']=0;nav('team')");
 assert.match(get('#root').innerHTML,/Текущий рекорд: 75%/);
 run("act('graniteTrain')");
 assert.equal(run('d.id'), 'P02');assert.equal(run('d.practice'),true);
 assert.match(get('#root').innerHTML,/Легко: 0%/);assert.match(get('#root').innerHTML,/Обычно: нет зачёта/);assert.match(get('#root').innerHTML,/Сложно: 75%/);
});
test('Clearing a movement point leaves the recipient, clock, positions and energy untouched',()=>{
 const g=Turn.create(F.match(setup(),rows,192)),a=Turn.active(g);
 const receiver=Turn.receivers(g).find(p=>p.options.length);
 assert(Turn.target(g,receiver.id));assert(Turn.plan(g,a.x+5,a.y+2));assert(g.plan);
 const s=Turn.snap(g),round=g.round,serial=g.serial,minutes=Turn.minutes(g),spent=a.spent;
 assert(Turn.clearPlan(g));assert.equal(g.plan,null);assert.equal(g.target,receiver.id);
 assert.deepEqual(Turn.snap(g),s);assert.equal(g.round,round);assert.equal(g.serial,serial);assert.equal(Turn.minutes(g),minutes);assert.equal(a.spent,spent);
 assert(!Turn.clearPlan(g));assert(Turn.plan(g,a.x+5,a.y));g.restart={kind:'corner',team:0};assert(!Turn.clearPlan(g));
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Снять точку движения/);
});
test('Touch and keyboard nudge the same preview, rotating with the pitch, without spending a move',()=>{
 const h=Turn.create(F.match(setup(),rows,185)),v=structuredClone(h),p=Turn.active(h);
 const to=Turn.receivers(h).find(x=>x.options.length);assert(Turn.target(h,to.id));
 const snap=Turn.snap(h);
 assert(Turn.nudgePlan(h,'right'));assert(Turn.nudgePlan(v,'up',true));
 assert.deepEqual(h.plan,v.plan);assert(h.plan.x>p.x);assert.equal(h.plan.y,p.y);
 assert(Turn.nudgePlan(h,'down'));assert(h.plan.y>p.y);
 assert.equal(h.target,to.id);assert.equal(h.round,0);assert.deepEqual(Turn.snap(h),snap);
 h.restart={kind:'corner',team:0};assert(!Turn.nudgePlan(h,'up'));assert(!Turn.nudgePlan(v,'constructor'));
});
test('The movement pad setting survives saving an unfinished match without changing decisions or old saves',()=>{
 const s=setup(),g=Turn.create(F.match(s,rows,820));
 assert(!Turn.movePadOpen(g));
 assert(MatchSave.begin(s,g,'short'));assert(Turn.setMovePad(g,true));assert(MatchSave.update(s,g));
 const read=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert(Turn.movePadOpen(read));assert.equal(read.serial,1);assert.equal(read.round,0);
 assert.deepEqual(Turn.snap(read),Turn.snap(g));assert(!Turn.setMovePad(read,'true'));
 assert(Turn.setMovePad(read,false));assert(!Turn.movePadOpen(read));
});
test('A real goal changes the scorer’s state once per match and settles that change after reload',()=>{
 const s=setup();
 let g,p,fx,seedBefore,original;
 for(let seed=1;seed<100;seed++){
  const m=F.match(s,rows,seed);
  g=Turn.create(m);p=Turn.active(g);p.x=98;p.y=34;
  for(const q of m.players.filter(x=>x.team===1&&x.role!=='GK')){q.x=70;q.y=60;}
  seedBefore=m.seed;original=p.conf;
  fx=Turn.commit(g,g.serial,'shot');if(m.score[0]>0)break;
 }
 assert.equal(g.m.score[0],1);assert.match(fx.user.result,/уверенность \+6/);
 assert.equal(p.conf,original+6);assert.deepEqual(p.goalMind,{happy:5,mot:4,conf:6,focus:2,stress:-2});
 assert(Turn.complete(g));g.m.owner=p.id;g.m.control=p.id;p.x=98;p.y=34;g.m.seed=seedBefore;
 for(const q of g.m.players.filter(x=>x.team===1&&x.role!=='GK')){q.x=70;q.y=60;}
 const second=Turn.commit(g,g.serial,'shot');assert(second);assert.equal(g.m.score[0],2);assert.equal(p.conf,original+6);
 assert(!/уверенность/.test(second.user.result));g.m.phase='FINISHED';
 const saved=JSON.parse(JSON.stringify(g.m)), career=F.get({players:s.p},p.id), before=career.conf,mot=career.mot;
 assert(F.settle(s,saved));assert.equal(career.conf,before+12);assert.equal(career.mot,mot+4);
 assert(!F.settle(s,saved));assert.equal(career.conf,before+12);
});
test('The match report keeps the real goal mood effect for a replaced player and ignores unsound values',()=>{
 const s=setup(),m=F.match(s,rows,87),g=Turn.create(m),a=Turn.active(g);m.phase='FINISHED';g.phase='end';
 a.goalMind={conf:6,happy:5,mot:0,focus:99,stress:-2};
 m.exited=[a];m.players=m.players.filter(p=>p!==a);
 const R=require('./dist/matchreport'),P=require('./dist/presentation');
 const receipt=R.record(s,g,'league'),persisted=R.find(JSON.parse(JSON.stringify(s)),m.matchId);
 assert.equal(persisted.goalMind[0].name,a.name);assert.equal(receipt.goalMind.length,1);
 assert.deepEqual(P.goalChanges(persisted.goalMind[0].change).map(x=>x.text),['+5','+6','−2']);
 assert.deepEqual(P.goalChanges(null),[]);
});
test('Only the third consecutive league loss affects the participants and the result is not repeated',()=>{
 let s=setup();Squad.ensure(s);const id=s.p[8].id,reserve='P23';
 const before=s.p[8].mot, spare=Squad.known(s,reserve).mot;
 function round(score, i){
  const f=L.next(s);s.day=f.day;
  const m={fixture:f.key,matchId:'streak-'+i,phase:'FINISHED',score,players:[],exited:[{team:0,id}]};
  assert(L.record(s,m));assert.equal(L.record(s,m),false);return m;
 }
 round([0,1],1);round([0,2],2);assert.equal(s.p[8].mot,before);
 const third=round([1,2],3);assert.deepEqual(third.leagueSlump,[{id,name:s.p[8].name,loss:20}]);
 assert.equal(s.p[8].mot,before-20);assert.equal(Squad.known(s,reserve).mot,spare);
 s=JSON.parse(JSON.stringify(s));assert.equal(L.lossStreak(s.league),3);
 assert.equal(round([0,1],4).leagueSlump,undefined);assert.equal(s.p[8].mot,before-20);
 round([1,1],5);assert.equal(L.lossStreak(s.league),0);
 round([0,1],6);round([0,1],7);assert.equal(s.p[8].mot,before-20);
 round([0,1],8);assert.equal(s.p[8].mot,before-40);
 const report=require('./dist/matchreport').record(s,{phase:'end',m:third},'league');assert.equal(report.leagueSlump.length,1);
});
test('A loss report opens the affected player’s psychologist route without paying or starting a visit',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let disk=null;
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,clearTimeout(){},setTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return disk},setItem(k,v){disk=v}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("s.day=1;s.selected='P09';s.p[1].mot=40;s.p[1].stress=30;s.officialFixture=null;const rmatch={matchId:'psych-test',score:[0,1]};rmatch.phase='FINISHED';rmatch.leagueSlump=[{name:s.p[1].name,id:'P02',loss:20}];MatchReport.record(s,{phase:'end',m:rmatch},'league');nav('reports');act('matchReport:'+rmatch.matchId)");
 assert.match(get('#root').innerHTML,/data-action="slumpRoute:0"/);
 const coins=run('s.coins');
 run("act('slumpRoute:0')");
 assert.equal(run("psel().id+':'+routeTo"),'P02:psych');
 assert.equal(run("F.cityPlace(s,'P02')+':'+F.cityMinute(s,'P02')"),'home:480');
 assert.equal(run('s.p[1].mot'),40);
 assert.match(get('#city-actions').innerHTML,/data-action="travel:psych"/);
 run("act('visit:psych');act('travel:psych')");
 assert.equal(run("F.cityPlace(s,'P02')+':'+F.cityMinute(s,'P02')"),'psych:510');
 assert.equal(run('s.p[1].mot'),40);
 assert.match(get('#city-actions').innerHTML,/бесплатно, 60 мин/);
 run("act('visit:psych');act('visit:psych')");
 assert.equal(run("F.cityMinute(s,'P02')"),570);
 assert.equal(run('s.p[1].mot'),49);assert.equal(run('s.p[1].stress'),11);assert.equal(run('s.coins'),coins);
});
test('T06 uses 12 deterministic slalom gates, moves defenders in the advanced section and penalizes contact',()=>{
 const slalom=require('./dist/slalom');
 assert.equal(slalom.count(true),3);assert.equal(slalom.count(false),12);
 for(let seed=1;seed<25;seed++){
  const gates=Array.from({length:12},(_,i)=>slalom.gate(seed,i));
  for (const [i,g] of gates.entries()){
   assert.equal(slalom.resolve(g,g.lane).points,100);
   assert.equal(slalom.resolve(g,g.blocker).points,-50);
   assert.equal(slalom.resolve(g,3-g.lane-g.blocker).points,0);
   assert.equal(g.moving,i>=4);
   if(i)assert(g.duration<=gates[i-1].duration);
  }
  assert.notEqual(slalom.defender(gates[4],0),slalom.defender(gates[4],130));
 }
 const html=fs.readFileSync('dist/index.html','utf8');
 assert.match(html,/Двенадцать ворот/);
 assert.match(html,/Дорожка слалома/);
});
test('T08 passes read the future receiver, wind and moving defender, with reachable scoring in every round',()=>{
 const P=require('./dist/passingdrill');
 assert.equal(P.count(true),3);assert.equal(P.count(false),10);
 for(let seed=1;seed<25;seed++)for(let i=0;i<10;i++){
  const q=P.drill(seed,i),results=Array.from({length:420},(_,j)=>P.pass(q,j*10));
  assert.equal(q.wind===0,i<3);assert.equal(q.intercept,i>=5);
  assert(results.some(r=>r.points===100));assert(results.some(r=>r.points===50));
  if(i>=5)assert(results.some(r=>/перехватил/.test(r.message)));
  const x=P.sample(q,651);
  assert.equal(x.arrival,P.runner(q,651+P.flight));assert.equal(x.goal,300+q.wind);
  assert.equal(P.pass(q,q.limit+1).points,0);
 }
});
test('Music themes are distinct, bounded PCM loops; silence is the old-save default',()=>{
 const M=require('./dist/music'),P=require('./dist/presentation'),s=setup();
 assert.equal(P.read(s).music,0);assert(P.setting(s,'music',50));assert.equal(P.read(s).music,50);assert(!P.setting(s,'music',33));
 const city=M.samples('city',8000),match=M.samples('match',8000);
 assert.notEqual(city.length,match.length);
 for(const a of [city,match]){
  assert(a.length>64000);assert(Math.abs(a[0])<.001);assert(Math.abs(a.at(-1))<.001);
  assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<.9));
  assert(a.some(x=>Math.abs(x)>.2));
 }
});
test('Music is gesture-gated, switches unique loops and stops on mute and background',async()=>{
 const M=require('./dist/music'),sources=[];let instances=0,resume,ctx;
 class Audio {
  constructor(){instances++;ctx=this;this.state='suspended';}
  resume(){return new Promise(ok=>{resume=()=>{this.state='running';ok()}})}
  createBuffer(){return {copyToChannel(){}}}
  createGain(){return {gain:{value:0},connect(){},disconnect(){}}}
  createBufferSource(){const o={connect(){},disconnect(){},start(){this.started=true},stop(){this.stopped=true}};sources.push(o);return o}
 }
 const C=M.makeController(Audio);C.sync('city',50);assert.equal(instances,0);
 C.sync('city',50,{gesture:true});assert.equal(instances,1);
 C.sync('city',50,{hidden:true});resume();await Promise.resolve();assert.equal(sources.length,0);
 C.sync('city',50);C.sync('city',75);assert.equal(ctx.state,'running');assert.equal(sources.length,1);assert(sources[0].started&&sources[0].loop);
 C.sync('match',75);assert(sources[0].stopped);assert.equal(sources.length,2);
 C.sync('match',0);assert(sources[1].stopped);C.sync('match',50,{hidden:true});assert.equal(sources.length,2);
});
test('Slalom and passing difficulty change actual timing, pressure and precision',()=>{
 const S=require('./dist/slalom'),P=require('./dist/passingdrill');
 const a=['easy','normal','hard'];
 const sl=a.map(k=>S.gate(872,4,k)), pass=a.map(k=>P.drill(872,4,k));
 assert(sl[0].duration>sl[1].duration&&sl[1].duration>sl[2].duration);
 assert.deepEqual(sl.map(x=>x.moving),[false,true,true]);
 assert.deepEqual(pass.map(x=>x.intercept),[false,false,true]);
 assert.deepEqual(pass.map(x=>x.exact),[38,25,18]);
 assert.deepEqual(pass.map(x=>Boolean(x.wind)),[true,true,true]);
 for(const level of a)for(let seed=1;seed<25;seed++)for(let i=0;i<10;i++){
  const q=P.drill(seed,i,level);
  assert(Array.from({length:420},(_,j)=>P.pass(q,j*10)).some(x=>x.points===100),[level,seed,i].join(' / '));
 }
});
test('Comet I follows the accepted power-training level, clear close line and shared match limit',()=>{
 const s={...setup(),weather:'дождь'},id=s.p[8].id;
 s.records[id+':powerlab:easy']=100;assert(!F.canComet(s,s.p[8]));
 s.records[id+':powerlab:normal']=79;assert(!F.canComet(s,s.p[8]));
 s.records[id+':powerlab:hard']=80;assert(F.canComet(s,s.p[8]));
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22))),m=g.m,a=Turn.active(g);
 for(const p of m.players) if(p.team===1&&p.role!=='GK')p.y=64;
 Object.assign(a,{x:86,y:34});
 const option=()=>Turn.opts(g).find(q=>q.id==='comet'),comet=option();
 assert(comet);assert.equal(comet.superCost,9);
 assert(comet.p>Turn.opts(g).find(q=>q.id==='shot').p);
 assert(comet.p<Turn.opts(g).find(q=>q.id==='dragon').p);
 assert(comet.p<1);assert.equal(Turn.learnedAvailability(g).find(q=>q.name===F.cometName).ready,true);
 const blocker=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(blocker,{x:93,y:34});assert(!option());blocker.y=64;
 a.x=79;assert(!option());a.x=86;
 assert(!Turn.opts({...g,restart:{kind:'kickoff',team:0}}).some(q=>q.id==='comet'));
 const cost=Turn.actionEnergy(g,comet).actor;
 const fx=Turn.commit(g,g.serial,'comet');
 assert(fx.special);assert.equal(g.round,1);assert.equal(a.spent,cost);assert(m.superUsed[a.id]);
 assert.equal(m.playerStats[a.id].shots,1);assert(fx.rival);
 assert.equal(require('./dist/cinema').describe(fx,a,blocker).label,'Комета I');
 assert(Turn.complete(g));assert(!option());
});
test('The catalogue lists existing match moves only and training opens for the selected eligible player',()=>{
 const A=require('./dist/abilities'),C=require('./dist/cinema'),s=setup();
 const all=A.list(F,s,s.p[8],true);
 assert.deepEqual(all.map(x=>x.key).sort(),Object.keys(C.moves).sort());
 assert.equal(all.length,34);assert.equal(all.find(x=>x.key==="linkwill").status,"locked");assert.equal(all.find(x=>x.key==="linkfocus").status,"locked");assert.equal(all.find(x=>x.key==="pressurebalance").status,"locked");assert.equal(all.find(x=>x.key==="pressureexperience").status,"locked");assert.equal(all.find(x=>x.key==="pressurerhythm").status,"locked");assert.equal(all.find(x=>x.key==='comet').status,'locked');
 s.records[s.p[8].id+':powerlab:normal']=85;
 assert.equal(A.list(F,s,s.p[8]).find(x=>x.key==='comet').status,'learned');
 assert(!A.list(F,s,s.p[0]).some(x=>x.key==='comet'));
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("nav('team');act('openAbilities')");
 assert.match(get('#root').innerHTML,/Комета I/);assert.doesNotMatch(get('#root').innerHTML,/Крылья I/);
 run("act('abilityFilter:all')");assert.match(get('#root').innerHTML,/Крылья I/);
 run("act('abilityDrill:keeperwings')");assert.equal(run('tab'),'abilities');
 run("act('abilityDrill:comet')");assert.equal(run('tab'),'academy');assert.equal(run('d.game.practice'),true);assert.equal(run('d.id'),'P09');
});
test('Squad bench filters preserve the lineup, compare candidates, and keep unavailable players out of new swaps',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{data:new Map(),fail:false,getItem(k){return this.data.get(k)??null},setItem(k,v){if(this.fail)throw Error('write blocked');this.data.set(k,v)}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("nav('team');s.suspensions={P24:1};act('benchRole:DF')");
 assert.match(get('#root').innerHTML,/Запасные · 2 из 6/);assert.match(get('#root').innerHTML,/data-action="pick:P24"/);
 run("act('benchReady')");assert.match(get('#root').innerHTML,/Запасные · 1 из 6/);assert.doesNotMatch(get('#root').innerHTML,/data-action="pick:P24"/);
 const before=run("Squad.shape(s)[1].id");
 run("act('slot:1');act('compareBench:P24');act('startswap:1:P24')");
 assert.match(get('#root').innerHTML,/Сравнить с запасным/);assert.match(get('#root').innerHTML,/следующий официальный матч/);assert.equal(run("Squad.shape(s)[1].id"),before);
 run("act('compareBench:P25')");
 assert.match(get('#root').innerHTML,/Навыки рассчитаны для прогноза/);assert.equal(run("Squad.shape(s)[1].id"),before);
 run("localStorage.fail=true;act('startswap:1:P25')");assert.equal(run("Squad.shape(s)[1].id"),before);
 run("localStorage.fail=false;act('startswap:1:P25')");assert.equal(run("Squad.shape(s)[1].id"),'P25');
});
test('Turn explanations show exact shot outcomes, pass routes and conditional fouls, with no change to the match',()=>{
 const g=Turn.create(F.match(setup(),rows,192));const a=Turn.active(g);Object.assign(a,{x:86,y:34});
 const o=Turn.opts(g).find(q=>q.id==='shot'), original=JSON.stringify(g);
 const x=Turn.explainOption(g,o);assert.equal(x.type,'shot');assert.equal(x.outcomes[0][1],o.p);
 assert(Math.abs(x.outcomes.reduce((r,[,v])=>r+v,0)-1)<1e-10);
 assert.equal(JSON.stringify(g),original);
 const r=Turn.receivers(g).find(z=>z.options.length);assert(Turn.target(g,r.id));
 const pass=Turn.opts(g).find(q=>q.to===r.id&&!q.combo);
 const y=Turn.explainOption(g,pass);assert.equal(y.to,F.get(g.m,r.id).name);assert.equal(y.offside,pass.offside);
 assert.equal(Turn.explainOption(g,{p:.5,foulOnMiss:.25}).foul,.125);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Из чего складывается шанс\?/);
});
test('A stalled game navigation yields to the stored shell and aborts network, but retains network-only startup without a copy',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/offline-worker.js','utf8'),origin='https://game.example';
 let task,cache={tag:'cached'},signal,attempts=0,navigation;
 const timers=new Map();let seq=0,resolve;
 const context={URL,AbortController,caches:{match:async()=>cache},
  setTimeout:(f,ms)=>{assert.equal(ms,2500);timers.set(++seq,f);return seq},clearTimeout:id=>timers.delete(id),
  self:{location:{origin},addEventListener:(name,f)=>{if(name==='fetch')task=f}},fetch:(_,options)=>{
   signal=options?.signal;attempts++;return new Promise(ok=>{resolve=ok;});
  }
 };
 vm.runInNewContext(source,context);
 const call=()=>{task({request:{method:'GET',mode:'navigate',url:origin+'/'},respondWith:p=>{navigation=p}});return navigation};
 const pending=call();await new Promise(setImmediate);assert.equal(attempts,1);assert.equal(timers.size,1);
 timers.values().next().value();assert.equal(await pending,cache);assert(signal.aborted);assert.equal(timers.size,0);
 cache=null;const cold=call();await new Promise(setImmediate);assert.equal(attempts,2);assert.equal(timers.size,0);assert(!signal);
 const trueResponse={status:404};resolve(trueResponse);assert.equal(await cold,trueResponse);
});
test('The squad flags high stress or low motivation without spending time and routes the exact player on demand',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("nav('team')");assert.doesNotMatch(get('#root').innerHTML,/Кому нужен отдых/);
 run("s.p[1].stress=65;s.p[2].mot=35;s.p[1].low=2;render()");
 const html=get('#root').innerHTML;
 assert.match(html,/Кому нужен отдых/);assert.match(html,/Стресс 65/);assert.match(html,/Мотивация 35/);
 assert(!/clubRecovery:P09/.test(html));assert(html.indexOf('clubRecovery:P02')<html.indexOf('clubRecovery:P03'));
 run("act('clubRecovery:P02')");
 assert.equal(run("psel().id+':'+routeTo"),'P02:psych');assert.equal(run("F.cityMinute(s,'P02')"),480);assert.equal(run('s.p[1].stress'),65);
 assert.match(get('#city-actions').innerHTML,/data-action="travel:psych"/);
 assert.equal(F.recoveryNeed({stress:40,mot:61,low:2}).place,'home');
});
test('The recovery forecast respects travel, schedule and stat limits and matches actual confirmed recovery',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 p.mot=97;p.stress=5;p.focus=99;const before=JSON.stringify(s);
 const q=F.recoveryOffer(s,id,'psych',585);
 assert.deepEqual(q,{reason:'ready',from:510,to:570,price:0,effects:{energy:0,happy:0,mot:3,stress:-5,focus:1}});
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(F.recoveryOffer(s,id,'psych',584),{reason:'match'});
 assert(F.travel(s,id,'psych',585));
 assert.deepEqual(F.recoveryOffer(s,id,'psych',585),q);
 assert(F.visit(s,id,'psych',585));assert.equal(F.cityMinute(s,id),570);
 assert.deepEqual([p.mot,p.stress,p.focus],[100,0,100]);assert.equal(s.coins,1000);
 assert.deepEqual(F.recoveryOffer(s,id,'psych'),{reason:'used'});
 assert.equal(F.recoveryOffer(s,id,'cinema'),null);
});
test('The installable shell declares same-origin standalone launch and includes correctly sized icons',()=>{
 const m=JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8')),html=fs.readFileSync('dist/index.html','utf8');
 assert.equal(m.start_url,'/');assert.equal(m.scope,'/');assert.equal(m.display,'standalone');assert(!Object.hasOwn(m,'orientation'));
 assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/);assert.match(html,/id="install-game"[^>]+ hidden/);
 for(const dim of [192,512]){
  const i=m.icons.find(x=>x.sizes===dim+'x'+dim);assert(i);
  const bytes=fs.readFileSync('dist'+i.src);assert.equal(bytes.subarray(1,4).toString(),'PNG');
  assert.equal(bytes.readUInt32BE(16),dim);assert.equal(bytes.readUInt32BE(20),dim);
 }
});
test('The browser install button appears only after eligibility and handles an explicit cancellation',async()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),events={};let prevented=false;
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],textContent:'',addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(k,f){events[k]=f;},requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("nav('settings')");assert.equal(get('#install-game').hidden,true);
 let requests=0;events.beforeinstallprompt({preventDefault(){prevented=true},prompt:async()=>requests++,userChoice:Promise.resolve({outcome:'dismissed'})});
 assert(prevented&&requests===0);assert.equal(get('#install-game').hidden,false);
 await run('installGame()');assert.equal(requests,1);assert.equal(get('#install-game').hidden,true);
 assert.match(get('#install-instructions').textContent,/Установка отменена/);
});
test('T05 has ten graded shots, real feints, three swipe directions and a strict save window',()=>{
 const K=require('./dist/reflexkeeper');assert.equal(K.count(true),3);assert.equal(K.count(false),10);
 const e=K.shot(717,2,'easy'),h=K.shot(717,2,'hard');
 assert.equal(e.fake,null);assert.notEqual(h.fake,h.lane);assert(h.reveal/h.arrival>e.reveal/e.arrival);
 assert.equal(K.save(h,h.arrival,h.lane).points,100);
 assert.equal(K.save(h,h.arrival-h.window-1,h.lane).points,0);
 assert.equal(K.save(h,h.arrival,h.fake).points,0);assert.equal(K.save(h,h.end+1,h.lane).points,0);
 assert.notEqual(K.ball(h,h.reveal*.5).x,300);
 assert.deepEqual([K.gesture(-45,0,360),K.gesture(48,4,360),K.gesture(2,-40,360),K.gesture(4,4,360)],[0,2,1,null]);
});
test('T01 uses moving targets, wind compensation and discrete centre/edge/miss scoring',()=>{
 const T=require('./dist/targetshot'),q=T.shot(426,3,'hard'),t=804;
 const x=T.target(q,t)-q.wind;assert.notEqual(T.target(q,t),T.target(q,t+150));assert(q.wind);
 assert.equal(T.score(q,t,x,804).points,100);assert.equal(T.score(q,t,x+q.centre+1,804).points,60);
 assert.equal(T.score(q,t,x+q.edge+1,804).points,0);assert.equal(T.score(q,t,x,1200).points,0);
 assert.equal(T.count(false),5);
});
test('Keep-ups difficulty changes tempo and precision, and completed runs remain possible at every level',()=>{
 const R=require('./dist/rhythm'),[e,n,h]=['easy','normal','hard'].map(k=>R.create(944,false,k));
 assert(e.beats[3].at>n.beats[3].at&&n.beats[3].at>h.beats[3].at);
 assert(e.beats[0].ideal>n.beats[0].ideal&&n.beats[0].ideal>h.beats[0].ideal);
 for(const g of [e,n,h]){assert.equal(g.beats.length,20);for(const b of g.beats)assert.equal(R.tap(g,b.at),100);assert.equal(R.result(g,g.beats.at(-1).at+g.beats.at(-1).late).score,1);}
});
test('Penalty drill shows the same keeper switch that resolves each penalty, with tighter high difficulty',()=>{
 const P=require('./dist/pentrain'),e=P.create(271,false,'easy'),h=P.create(271,false,'hard'),q=P.current(h);
 assert.equal(e.rounds.length,5);assert(P.current(e).width>q.width);assert(P.current(e).period>q.period);
 const early=q.goal*q.period/2, late=(q.goal+q.width*.8)*q.period/2;
 const a=P.keeper(h,early),b=P.keeper(h,late);
 assert.notEqual(a.lane,b.lane);assert(!a.late&&b.late);
 assert(P.choose(h,a.lane));const result=P.kick(h,late);assert.equal(result.type,'гол');assert.equal(result.dive,b.lane);
 assert(!P.choose(h,a.lane));assert(P.next(h));assert.equal(h.level,'hard');
});
test('A player without enough time sees the reason before a graded drill; replay remains free',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>1},clearTimeout(){},setTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("s.cityTimes={P09:1350};rhythmScreen(true,'hard');d.done=true;d.result={score:1,perfect:4,late:0,missed:0};renderRhythmResult()");
 assert.match(get('#root').innerHTML,/не осталось свободного часа/);
 assert.doesNotMatch(get('#root').innerHTML,/data-action="rhythmRated"/);
 assert.match(get('#root').innerHTML,/Повторить бесплатную пробу/);
 const energy=run("psel().energy");
 run("act('rhythmRated')");assert.equal(run('d.drill.practice'),true);
 run("act('retryFreeTrial')");assert.equal(run('d.drill.level'),'hard');assert.equal(run("psel().energy"),energy);
 assert.equal(run("F.cityMinute(s,'P09')"),1350);
});
test('T14 offers both players one common hour at the later clock, with no partial debit on conflict',()=>{
 const D=require('./dist/pairdrill'),s=setup(),a=s.p[8],b=s.p[9],g=D.create(29);
 for(let i=0;i<5;i++){while(!D.current(g).open)D.choose(g,'wait');D.choose(g,'pass');D.next(g)}
 s.cityTimes={[a.id]:500,[b.id]:860};
 const before=structuredClone(s);
 assert.deepEqual(D.offer(s,a.id,b.id,900),{reason:'match',player:a.id});
 assert.equal(D.settle(s,g,a.id,b.id,900),null);
 assert.deepEqual(s,before);
 assert.deepEqual(D.offer(s,a.id,b.id,1080),{reason:'ready',start:860,end:920});
 assert.equal(D.settle(s,g,a.id,b.id,1080).now,1);
 for(const p of [a,b]){
  assert.equal(p.energy,before.p.find(x=>x.id===p.id).energy-8);
  assert.equal(F.cityMinute(s,p.id),920);
  assert.deepEqual(F.cityAgenda(s,p.id).map(x=>[x.label,x.start,x.end]),[['Пас по сигналу',860,920]]);
 }
 assert.equal(D.settle(s,g,a.id,b.id,1080),null);
});
test('bundled T14 does not debit on leaving or failed persistence and a retry commits both only once',()=>{
 const vm=require('node:vm'), index=fs.readFileSync('dist/index.html','utf8'), saved=new Map(), els=new Map();
 let fail=false;
 const get=k=>{if(!els.has(k))els.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});return els.get(k)};
 const box=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>{if(fail)throw Error('quota');saved.set(k,v)}}});
 box.window=box;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],box);
 const root=get('#root'),act=(event,node,id)=>node.handlers.click({target:{closest:()=>({dataset:{[event]:id}})}});
 act('tab',get('#tabs'),'academy');get('#duo-partner').value='P10';
 const click=id=>act('action',root,id), read=()=>JSON.parse(saved.get('rising-stars-v1'));
 const before=read();
 function episode(){
  let n=0;while(!root.innerHTML.includes('ПАС: партнёр открыт')&&n++<3)click('duoPick:wait');
  assert.match(root.innerHTML,/ПАС: партнёр открыт/);click('duoPick:pass');click('duoNext');
 }
 function graded(){click('duoOpen');click('duoLevel:hard');episode();click('duoRated');assert.equal(vm.runInContext('d.game.level',box),'hard');for(let i=0;i<5;i++)episode();assert.match(root.innerHTML,/Результат ещё не применён/)}
 graded();click('closeDrill');click('duoClaim');assert.deepEqual(read(),before);
 graded();fail=true;click('duoClaim');assert.match(root.innerHTML,/Энергия не списана/);assert.deepEqual(read(),before);
 fail=false;click('duoClaim');click('duoClaim');assert.match(root.innerHTML,/Сыгранность: 0 → 1/);assert.equal(read().pairRecords[F.pairKey('P09','P10')+':hard'],5);
 for(const i of [8,9]){
  assert.equal(read().p[i].energy,before.p[i].energy-8);
  assert.equal(read().trainingHours.byPlayer[before.p[i].id].length,1);
 }
});
test('Luna’s two conversations unlock a free next-day rehearsal for the same hero, only when time permits',()=>{
 const s=setup(),a=s.p[8],b=s.p[9];
 assert.equal(F.lunaRehearsal(s,a.id).reason,'locked');
 assert(F.travel(s,a.id,'cinema'));
 assert(F.waitCity(s,a.id,'luna'));assert(F.talk(s,a.id,'luna',0));
 F.advance(s);assert(F.waitCity(s,a.id,'luna'));assert(F.talk(s,a.id,'luna',0));
 assert.equal(F.lunaRehearsal(s,a.id).reason,'tomorrow');F.advance(s);
 assert.equal(F.lunaRehearsal(s,a.id).reason,'location');
 assert(F.travel(s,a.id,'park'));
 assert.equal(F.lunaRehearsal(s,a.id,780).reason,'match');
 assert.equal(F.attendLunaRehearsal(s,a.id,780),null);
 assert.equal(F.lunaRehearsal(s,b.id).reason,'locked');
 const c=s.coins,energy=a.energy,focus=a.focus,stress=a.stress;
 assert.deepEqual(F.attendLunaRehearsal(s,a.id,900),{day:s.day,start:720,end:780,focus:5,stress:-6});
 assert.equal(s.coins,c);assert.equal(a.energy,energy);assert.equal(a.focus,focus+5);assert.equal(a.stress,stress-6);
 assert.equal(F.cityMinute(s,a.id),780);assert.equal(F.cityMinute(s,b.id),480);
 const saved=JSON.parse(JSON.stringify(s));
 assert.equal(F.lunaRehearsal(saved,a.id).reason,'done');assert.equal(F.attendLunaRehearsal(saved,a.id),null);
 assert.equal(F.cityAgenda(saved,a.id).find(x=>x.kind==='social').label,'Репетиция Луны');
});
test('City gifts have known price and effect, do not advance the relationship chapter, and persist the daily limit',()=>{
 const s=setup(),a=s.p[8],b=s.p[9];
 assert.equal(F.giftOffer(s,a.id,'book').reason,'locked');
 assert(F.travel(s,a.id,'park'));assert(F.waitCity(s,a.id,'emilia'));assert(F.talk(s,a.id,'emilia',0));
 assert(F.travel(s,a.id,'gift'));assert.equal(F.giftOffer(s,b.id,'book').reason,'locked');
 const before=structuredClone(s), old=F.bond(a,'emilia');
 assert.equal(F.giftOffer(s,a.id,'book',690).reason,'match');assert.deepEqual(s,before);
 assert.equal(F.giveGift(s,a.id,'book',690),null);assert.deepEqual(s,before);
 const receipt=F.giveGift(s,a.id,'book',900);
 assert.equal(receipt.price,120);assert.equal(receipt.interest,7);
 assert.equal(s.coins,before.coins-120);assert.equal(F.cityMinute(s,a.id),receipt.end);
 const current=F.bond(a,'emilia');assert.deepEqual(current,{...old,interest:old.interest+7});
 assert.equal(F.giveGift(s,a.id,'flowers'),null);
 const saved=JSON.parse(JSON.stringify(s));
 assert.equal(F.giftOffer(saved,a.id,'flowers').reason,'used');
 assert.equal(F.cityAgenda(saved,a.id).find(x=>x.id==='emilia-gift').label,'Подарок Эмилии · Фотоальбом');
 F.advance(saved);assert(F.travel(saved,a.id,'gift'));
 assert.equal(F.giftOffer(saved,a.id,'postcard').reason,'ready');
});
test('Emilia’s free walk offers meaningful options, cannot displace a match, and does not change the exhibition route',()=>{
 const s=setup(),a=s.p[8],b=s.p[9];
 assert.equal(F.emiliaWalk(s,a.id).reason,'locked');
 assert(F.travel(s,a.id,'park'));assert(F.waitCity(s,a.id,'emilia'));assert(F.talk(s,a.id,'emilia',0));
 const baseline=JSON.parse(JSON.stringify(s)),old=F.bond(a,'emilia');
 assert.equal(F.attendEmiliaWalk(s,a.id,'quiet',690),null);assert.deepEqual(s,baseline);
 assert.equal(F.attendEmiliaWalk(s,a.id,'__proto__',900),null);
 const r=F.attendEmiliaWalk(s,a.id,'quiet',900);
 assert.equal(r.end-r.start,60);assert.equal(r.effects.stress,-8);assert.equal(r.effects.trust,4);
 assert.equal(s.coins,baseline.coins);assert.equal(F.bond(a,'emilia').chapter,old.chapter);
 assert.equal(F.bond(a,'emilia').interest,old.interest);assert.equal(F.bond(a,'emilia').last.choice,old.last.choice);
 const staged=F.attendEmiliaWalk(baseline,a.id,'light',900);
 assert.notDeepEqual(staged.effects,r.effects);assert.equal(staged.effects.focus,5);
 const saved=JSON.parse(JSON.stringify(s));assert.equal(F.attendEmiliaWalk(saved,a.id,'light'),null);
 assert.equal(F.emiliaWalk(saved,b.id).reason,'locked');assert.equal(F.cityAgenda(saved,a.id).find(x=>x.id==='emilia-walk').label,'Прогулка с Эмилией');
});
test('City story directory forecasts route, schedule, and player-specific progress without spending time',()=>{
 const s=setup(),a=s.p[8],b=s.p[9],before=structuredClone(s);
 const q=F.meetingPlan(s,a.id,'emilia',900);
 assert.equal(q.reason,'early');assert.equal(q.pin,'park');assert.equal(q.route.minutes,15);
 assert.equal(q.start,600);assert.equal(q.end,630);assert.deepEqual(s,before);
 assert.equal(F.meetingPlan(s,a.id,'emilia',640).reason,'match');
 assert.equal(F.meetingPlan(s,a.id,'__proto__').reason,'missing');
 assert(F.travel(s,a.id,'park',900));assert(F.waitCity(s,a.id,'emilia',900));assert(F.talk(s,a.id,'emilia',0,900));
 assert.equal(F.meetingPlan(s,a.id,'emilia',900).reason,'used');
 assert.equal(F.meetingPlan(s,a.id,'emilia',900).chapter,1);
 assert.equal(F.meetingPlan(s,b.id,'emilia',900).chapter,0);
 F.advance(s);assert(F.travel(s,a.id,'park',900));assert(F.waitCity(s,a.id,'emilia',900));assert(F.talk(s,a.id,'emilia',0,900));
 assert.equal(F.meetingPlan(s,a.id,'emilia',900).reason,'finished');
});
test('bundled city directory opens Emilia’s route without booking, then preserves the real arrival time',()=>{
 const vm=require('node:vm'), index=fs.readFileSync('dist/index.html','utf8'), saved=new Map(), els=new Map();
 const get=k=>{if(!els.has(k))els.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});return els.get(k)};
 const box=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 box.window=box;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],box);
 const root=get('#root'),act=(event,node,id)=>node.handlers.click({target:{closest:()=>({dataset:{[event]:id}})}});
 act('tab',get('#tabs'),'city');const read=()=>JSON.parse(saved.get('rising-stars-v1')),before=read();
 assert.match(root.innerHTML,/aria-expanded="false" aria-controls="city-story-contacts"/);
 act('action',root,'cityStories');assert.match(root.innerHTML,/aria-expanded="true" aria-controls="city-story-contacts"/);
 act('action',root,'cityContact:emilia');assert.deepEqual(read(),before);assert.match(get('#city-actions').innerHTML,/Маршрут: Дом → Парк/);
 act('action',root,'travel:park');assert.equal(read().cityTimes.P09,495);
 assert.match(get('#city-actions').innerHTML,/Подождать до 10:00/);
 assert.match(root.innerHTML,/aria-expanded="true" aria-controls="city-story-contacts"/);
});
test('GK-003 Dome uses a real hard-mode save record, only covers a direct shot, and shows its actual reply odds',()=>{
 const s=setup(),S=require('./dist/squad'),p=s.p[0];s.records[p.id+':keeper:normal']=100;
 assert(!F.canKeeperDome(s,p));s.records[p.id+':keeper:hard']=80;assert(F.canKeeperDome(s,p));assert(!F.canKeeperDome(s,s.p[8]));
 const g=Turn.create(S.dress(s,F.match(s,rows,0))),m=g.m,a=F.get(m,p.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
 m.owner=foe.id;m.control=a.id;for(const z of m.players)z.y=64;
 Object.assign(a,{x:4,y:33});Object.assign(foe,{x:11,y:34});
 const option=Turn.opts(g).find(q=>q.id==='keeperdome');assert(option);assert.equal(option.superCost,10);
 const e=Turn.explainOption(g,option);assert.equal(e.type,'guard');assert(e.dome<e.normal);
 const marker=m.players.find(q=>q.id!==a.id&&q.id!==foe.id);Object.assign(marker,{x:6,y:34});assert(!Turn.opts(g).some(q=>q.id==='keeperdome'));marker.y=64;
 foe.y=45;assert(!Turn.opts(g).some(q=>q.id==='keeperdome'));foe.y=34;
 const round=g.round,serial=g.serial,fx=Turn.commit(g,serial,'keeperdome');assert(fx?.special);assert.equal(fx.rival.p,e.dome);
 assert.equal(a.spent,10); assert.equal(fx.mid.owner,foe.id);assert.equal(g.round,round+1);assert(!Turn.commit(g,serial,'keeperdome'));
 assert.equal(require('./dist/cinema').describe(fx,a,foe).label,'Купол I');
});
test('Dialogue journal preserves both exact decisions, shows calendar only for that hero/day, and migrates a known old receipt',()=>{
 const s=setup(),a=s.p[8],b=s.p[9];assert(F.travel(s,a.id,'park'));assert(F.waitCity(s,a.id,'emilia'));
 const first=F.talk(s,a.id,'emilia',1);assert.equal(F.dialogueHistory(a,'emilia')[0].picked,first.last.picked);
 assert.equal(F.cityAgenda(s,a.id).find(x=>x.id==='dialogue:emilia:1').start,600);
 delete a.social.emilia.history;delete a.social.emilia.last.start;delete a.social.emilia.last.end;
 assert.equal(F.dialogueHistory(a,'emilia').length,1);assert.equal(F.cityAgenda(s,a.id).length,0);
 F.advance(s);assert(F.travel(s,a.id,'park'));assert(F.waitCity(s,a.id,'emilia'));
 const second=F.talk(s,a.id,'emilia',2);const reopened=JSON.parse(JSON.stringify(s)),hero=reopened.p[8];
 assert.deepEqual(F.dialogueHistory(hero,'emilia').map(x=>[x.day,x.chapter,x.picked]),[[1,1,first.last.picked],[2,2,second.last.picked]]);
 assert.equal(F.dialogueHistory(b,'emilia').length,0);
 assert.equal(F.cityAgenda(reopened,a.id).find(x=>x.id==='dialogue:emilia:2').end,630);
 assert(F.reserveExhibit(reopened,a.id));assert.equal(F.exhibitStatus(reopened,a.id).day,3);
});
test('bundled archive reads a past answer from another location without making a new choice or spending time',()=>{
 const vm=require('node:vm'),index=fs.readFileSync('dist/index.html','utf8'),s=setup();
 const a=s.p[8];assert(F.travel(s,a.id,'park'));assert(F.waitCity(s,a.id,'emilia'));assert(F.talk(s,a.id,'emilia',0));F.advance(s);
 const saved=new Map([['rising-stars-v1',JSON.stringify(s)]]),els=new Map();
 const get=k=>{if(!els.has(k))els.set(k,{innerHTML:'',handlers:{},children:[],addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},insertAdjacentHTML(){}});return els.get(k)};
 const box=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}});
 box.window=box;for(const m of index.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],box);
 const root=get('#root'),act=(event,node,id)=>node.handlers.click({target:{closest:()=>({dataset:{[event]:id}})}});
 act('tab',get('#tabs'),'city');act('action',root,'cityStories');
 assert.match(root.innerHTML,/data-action="cityArchive:emilia"/);const before=saved.get('rising-stars-v1');
 act('action',root,'cityArchive:emilia');assert.match(root.innerHTML,/Снять пустое поле после матча/);
 assert.doesNotMatch(root.innerHTML,/data-action="talk:/);assert.equal(saved.get('rising-stars-v1'),before);
 act('action',root,'backcity');assert.match(root.innerHTML,/Сейчас · Дом/);
});
test('career XP counts actual official appearances once, including substitutions, and caps at level 100',()=>{
 const PS=require('./dist/playerstats'),s=setup();
 const [a,b,c,bench]=s.p;
 assert.deepEqual(PS.progress(a),{xp:0,level:1,toward:0,max:false});
 b.matchXp=90;c.matchXp=9895;
 const m={fixture:'official:1',phase:'FINISHED',official:true,playerStats:{},players:[{id:a.id,team:0},{id:b.id,team:0},{id:bench.id,team:1}],exited:[{id:c.id,team:0},{id:b.id,team:0}],bench:[{id:bench.id}]};
 assert(PS.settle(s,m));assert.deepEqual(PS.progress(a),{xp:30,level:1,toward:30,max:false});
 assert.deepEqual(PS.progress(b),{xp:120,level:2,toward:20,max:false});assert.equal(PS.progress(bench).xp,0);
 assert.deepEqual(PS.progress(c),{xp:9900,level:100,toward:0,max:true});
 const reopened=JSON.parse(JSON.stringify(s));assert(!PS.settle(reopened,m));assert.equal(PS.progress(reopened.p[0]).xp,30);
 assert(PS.settle(reopened,{...m,fixture:'unofficial:1',official:false}));assert.equal(PS.progress(reopened.p[0]).xp,30);
 assert(!PS.settle(reopened,{...m,fixture:'official:2',phase:'LIVE'}));assert.equal(PS.progress(reopened.p[0]).xp,30);
});
test('graded training adds experience once per day above threshold, respecting the level cap',()=>{
 const PS=require('./dist/playerstats'),s=setup(),a=s.p[8],b=s.p[9];
 assert.equal(PS.awardTrainingProgress(a,1,.799),0);
 assert.equal(PS.trainingAward(a,1,.8),10);assert.equal(PS.progress(a).xp,0);
 assert.equal(PS.awardTrainingProgress(a,1,.8),10);
 assert.equal(PS.awardTrainingProgress(a,1,1),0);
 assert.equal(PS.awardTrainingProgress(b,1,1),10);
 const restored=JSON.parse(JSON.stringify(a));
 assert.equal(PS.awardTrainingProgress(restored,1,1),0);assert.equal(PS.awardTrainingProgress(restored,2,.95),10);
 restored.matchXp=9895;assert.equal(PS.awardTrainingProgress(restored,3,1),5);
 assert.equal(PS.progress(restored).level,100);
});
test('DEF-003 Shield requires both career level and hard tackle record and grants the correct throw-in once',()=>{
 const s=setup(),S=require('./dist/squad'),a=s.p[1];
 s.records[a.id+':tackle:hard']=80;a.matchXp=599;assert(!F.canShield(s,a));a.matchXp=600;assert(F.canShield(s,a));
 s.records[a.id+':tackle:hard']=79;assert(!F.canShield(s,a));s.records[a.id+':tackle:hard']=80;
 const g=Turn.create(S.dress(s,F.match(s,rows,0))),m=g.m,p=F.get(m,a.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
 m.owner=foe.id;m.control=p.id;for(const z of m.players)z.y=60;
 Object.assign(p,{x:19,y:5});Object.assign(foe,{x:27,y:5});
 const option=Turn.opts(g).find(q=>q.id==='shield');assert(option);assert.equal(option.superCost,10);
 const marker=m.players.find(q=>q.id!==p.id&&q.id!==foe.id);Object.assign(marker,{x:23,y:5});assert(!Turn.opts(g).some(q=>q.id==='shield'));marker.y=60;
 foe.y=14;assert(!Turn.opts(g).some(q=>q.id==='shield'));foe.y=5;
 m.seed=0;const serial=g.serial,fx=Turn.commit(g,serial,'shield');assert(fx?.special);
 assert.equal(g.restart.kind,'throwin');assert.equal(g.restart.team,0);
 assert.equal(p.spent,10);assert.equal(m.playerStats[p.id].tackles,1);assert(!Turn.commit(g,serial,'shield'));
 assert.equal(require('./dist/cinema').describe(fx,p,foe).label,'Щит I');
});
test('final and historical report preserve exact earned XP and levels without fabricating old or friendly awards',()=>{
 const PS=require('./dist/playerstats'),R=require('./dist/matchreport'),M=require('./dist/matchsave'),s=setup();
 const a=s.p[8],b=s.p[9];a.matchXp=80;
 const m={matchId:'with-xp',fixture:'official:case',score:[2,1],phase:'FINISHED',official:true,playerStats:{},players:[{id:a.id,team:0}],exited:[{id:b.id,team:0}]};
 const g={m,phase:'end',serial:7,round:6,timeline:[]};assert(M.begin(s,g,'league'));
 const settle=(state,game)=>M.settle(state,game,(match,kind)=>{assert(PS.settle(state,match));assert(R.record(state,game,kind));return 150});
 assert.equal(settle(s,g),150);
 assert.deepEqual(m.xpAwards,[{id:a.id,name:a.name,gain:30,before:1,after:2},{id:b.id,name:b.name,gain:30,before:1,after:1}]);
 const reopened=JSON.parse(JSON.stringify(s)),copy=M.read(reopened).g;
 assert.equal(settle(reopened,copy),150);assert.equal(reopened.p[8].matchXp,110);
 assert.deepEqual(R.find(reopened,m.matchId).xpAwards,copy.m.xpAwards);
 reopened.p[8].matchXp=300;
 assert.equal(R.find(reopened,m.matchId).xpAwards[0].after,2);
 const friendly=R.record(reopened,{...g,m:{...m,matchId:'friend'}},'friendly');
 assert.equal(friendly.xpAwards,undefined);
 const legacy=R.record(reopened,{...g,m:{...m,matchId:'legacy',xpAwards:undefined}},'league');
 assert.equal(legacy.xpAwards,undefined);
});
test('Pass chooser can show open, affordable and onside passing lanes without removing explicit selection',()=>{
 const m=F.match(setup(),rows,11),g=Turn.create(m),a=Turn.active(g);
 for(const p of m.players)p.y=62;
 Object.assign(a,{x:53,y:30});const mates=m.players.filter(x=>x.team===0&&x.id!==a.id);
 const [clear,blocked,off]=mates;
 Object.assign(clear,{x:56,y:14});Object.assign(blocked,{x:65,y:30});Object.assign(off,{x:90,y:30});
 Object.assign(m.ball,{x:53,y:30});
 const opponents=m.players.filter(x=>x.team===1);Object.assign(opponents[1],{x:59,y:30});
 for(const p of opponents.slice(2))p.x=76;
 assert(Turn.target(g,clear.id));
 const before=JSON.stringify(g),list=Turn.receiverChoices(g),open=Turn.receiverChoices(g,null,true);
 assert(list.some(x=>x.id===clear.id&&x.open));assert(!open.some(x=>x.id===blocked.id||x.id===off.id));
 assert(list.find(x=>x.id===off.id).offside);assert.deepEqual(Turn.receiverChoices(g,[clear.id]).map(x=>x.id),[clear.id]);
 assert.equal(JSON.stringify(g),before);assert.equal(g.target,clear.id);
 a.spent=a.energy;assert.equal(Turn.receiverChoices(g,null,true).length,0);
 assert.equal(Turn.receiverChoices(g).find(x=>x.id===clear.id).reason,'energy');
});
test('Pinned direct pass highlights the exact same players that the pass engine counts and preserves its filter on reload',()=>{
 const m=F.match(setup(),rows,11),g=Turn.create(m),a=Turn.active(g);
 for(const p of m.players)p.y=62;
 Object.assign(a,{x:53,y:30});const receiver=m.players.find(x=>x.team===0&&x.id!==a.id);
 Object.assign(receiver,{x:65,y:30});Object.assign(m.ball,{x:53,y:30});
 const opponents=m.players.filter(x=>x.team===1);const blocker=opponents[1];
 Object.assign(blocker,{x:59,y:30});for(const p of opponents.slice(2))p.x=76;
 assert.equal(Turn.directPassLane(g),null);
 assert(Turn.target(g,receiver.id));assert(Turn.plan(g,58,25));const position={...g.plan};
 const seed=m.seed,round=g.round,serial=g.serial;
 const lane=Turn.directPassLane(g);
 assert.deepEqual(lane.blockers,[{id:blocker.id,name:blocker.name,x:59,y:30}]);
 assert.equal(Turn.opts(g).find(x=>x.id==='pass').blocks,lane.blockers.length);
 assert(Turn.setOpenPassFilter(g,true));
 assert(!Turn.setOpenPassFilter(g,true));
 assert.equal(m.seed,seed);assert.equal(g.round,round);assert.equal(g.serial,serial);assert.deepEqual(g.plan,position);
 const again=JSON.parse(JSON.stringify(g));assert(Turn.openPassFilter(again));assert.deepEqual(Turn.directPassLane(again),lane);
 assert(Turn.setOpenPassFilter(again,false));assert.equal(again.target,receiver.id);
});
test('a local career copy swaps branches atomically without losing the paused pass target or nesting backups',()=>{
 const s=setup(),M=require('./dist/matchsave'),g=Turn.create(F.match(s,rows,0));
 const mate=Turn.receivers(g).find(x=>x.options.length);assert(Turn.target(g,mate.id));
 assert(M.begin(s,g,'league'));const before=JSON.parse(JSON.stringify(s));
 const copied=M.createBackup(s);assert.deepEqual(JSON.parse(JSON.stringify(s)),before);
 assert.equal(M.backupInfo(copied).day,1);assert.equal(copied.careerBackup.career.careerBackup,undefined);
 copied.day=4;copied.coins=777;assert(M.clear(copied,g.m.matchId));
 const restored=M.swapBackup(JSON.parse(JSON.stringify(copied)));assert.equal(restored.day,1);
 assert.equal(M.read(restored).g.target,mate.id);assert.equal(M.read(restored).g.serial,g.serial);
 const returned=M.swapBackup(restored);assert.equal(returned.day,4);assert.equal(returned.coins,777);assert.equal(M.read(returned),null);
 assert.equal(M.swapBackup(s),null);
});
test('bundled settings require backup swap confirmation and keep both careers unchanged on storage failure',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),saved=new Map();
 let fail=false;
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],textContent:'',addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>{if(fail)throw Error('quota');saved.set(k,v)}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=source=>vm.runInContext(source,ctx),read=()=>JSON.parse(saved.get('rising-stars-v1'));
 run("nav('settings');act('backupCreate');s.day=3;save()");
 const before=read();
 assert.equal(before.careerBackup.career.day,1);
 run("act('backupSwap')");assert.deepEqual(read(),before);
 run("act('backupPreview:restore')");assert.match(get('#root').innerHTML,/Текущая карьера останется в копии/);
 fail=true;run("act('backupSwap')");assert.deepEqual(read(),before);assert.match(get('#root').innerHTML,/Обе версии остались без изменений/);
 fail=false;run("act('backupSwap')");assert.equal(read().day,1);assert.equal(read().careerBackup.career.day,3);
 run("act('backupPreview:restore');act('backupSwap')");assert.equal(read().day,3);
});
test('new match calendar receipts follow actual participants, including substituted and suspended players correctly',()=>{
 const s=setup();L.ensure(s);F.advance(s);
 const f=L.available(s),a=s.p[8],b=s.p[9],unused=s.p[10],satOut=s.p[7];
 const m={fixture:f.key,matchId:'city-participants',phase:'LIVE',score:[2,0],opponentName:f.opponent.name,cityFixture:{id:unused.id,day:s.day,key:f.key,kickoff:1080,participants:true},
  players:[{id:a.id,team:0},{id:unused.id,team:1}],exited:[{id:b.id,team:0},{id:a.id,team:0}],bench:[{id:unused.id},{id:satOut.id}]};
 assert(!L.record(s,m));assert.equal(F.cityMinute(s,a.id),480);
 m.phase='FINISHED';assert(L.record(s,m));
 for(const p of [a,b]){
  assert.equal(F.cityMinute(s,p.id),1200);assert.equal(F.cityPlace(s,p.id),'stad');
  assert.equal(F.cityAgenda(s,p.id).find(x=>x.kind==='match').start,1080);
 }
 for(const p of [unused,satOut])assert.equal(F.leagueCityReceipt(s,p.id),null);
 assert(F.travel(s,a.id,'home'));assert.equal(F.cityMinute(s,a.id),1230);
 assert(F.leagueCityFinish(s,m));assert.equal(F.cityPlace(s,a.id),'home');assert.equal(F.cityMinute(s,a.id),1230);
 assert.equal(F.leagueCityReceipt(JSON.parse(JSON.stringify(s)),a.id).end,1200);
});
test('player rating reflects relevant training separately from weather and real skill ceiling without side effects',()=>{
 const s=setup(),a=s.p[8],keeper=s.p[0];
 assert.equal(F.profileRating(a),a.ovr);assert.equal(F.profileRating(keeper),keeper.ovr);
 assert(F.profileRating(a,a.like)>F.profileRating(a,a.dislike));
 const before=JSON.stringify(s);F.profileRating(a,a.like);F.profileRating(a,a.dislike);assert.equal(JSON.stringify(s),before);
 const base=F.profileRating(a);assert(F.train(s,a.id,'aim',1)>0);assert(F.profileRating(a)>base);
 assert.equal(a.ovr,79);assert.equal(F.potential(a),94);
 a.potential=84;a.skills.shot=83.99;assert(F.train(s,a.id,'aim',1)>0);assert.equal(a.skills.shot,84);
 const g=F.profileRating(keeper);keeper.skills.shot+=5;assert.equal(F.profileRating(keeper),g);
});
test('a complete season keeps its final table and exact 14 club scores after the next season starts',()=>{
 const s=setup();
 for(let i=0;i<14;i++){
  const f=L.next(s);s.day=f.day;
  assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'archive-'+i,score:[3,i%3]}));
 }
 const prev=L.ensure(s),rows=L.standings(prev),cash=s.coins;assert.equal(rows.find(x=>x.id==='ray').rank,1);
 assert(L.rollSeason(s));assert.equal(s.coins,cash);
 const h=s.leagueHistory[0];assert.deepEqual(h.table,rows);assert.equal(h.fixtures.length,14);
 assert.equal(h.fixtures.filter(q=>q.home).length,7);
 assert.deepEqual(h.fixtures.map(q=>q.score),Array.from({length:14},(_,i)=>[3,i%3]));
 assert.equal(h.fixtures.filter(x=>x.opponent.length>0).length,14);
 assert.equal(L.ensure(s).number,2);
 assert.deepEqual(JSON.parse(JSON.stringify(s)).leagueHistory[0],h);
 prev.results[0].matches[0].goalsHome=99;assert.deepEqual(h.fixtures[0].score,[3,0]);
});
test('bundled archive shows actual points and scores, not invented rows for an older summary',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),fixture=setup();
 fixture.leagueHistory=[{number:2,rank:1,award:450,level:0,movement:'up',table:[{id:'ray',name:'Атлетик Рэй',rank:1,pts:42}],fixtures:[{round:1,day:2,home:true,opponent:'Метро Старз',score:[3,1]}]},
                        {number:1,rank:3,award:240,level:0,movement:'stay'}];
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],textContent:'',addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>JSON.stringify(fixture),setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 vm.runInContext("nav('league')",ctx);
 const html=get('#root').innerHTML;
 assert.match(html,/Архив сезонов/);assert.match(html,/<td>Атлетик Рэй<\/td><td>42<\/td>/);
 assert.match(html,/Метро Старз · <b>3 : 1/);assert.match(html,/сохранён итог, но нет таблицы и счёта/);
});
test('club budget ledger matches actual transfers, official rewards and facility expenses without duplicate or rejected charges',()=>{
 const s=setup(),market=require('./dist/market'),stadium=require('./dist/stadium');
 assert.equal(F.coinLedger(s).length,0);assert(market.sign(s,'P29'));assert.equal(s.coins,0);
 assert.equal(F.coinLedger(s)[0].delta,-1000);assert(!market.sign(s,'P30'));
 assert.equal(F.coinLedger(s).length,1);assert(market.sell(s,'P29'));assert.equal(s.coins,650);
 const m={matchId:'budget-match',phase:'FINISHED',opponentName:'Соперник',score:[2,1],players:[]};
 assert.equal(F.settle(s,m),150);assert(!F.settle(s,m));assert.equal(F.coinLedger(s).length,3);
 assert(!stadium.improve(s,0));assert.equal(F.coinLedger(s).length,3);
 F.postCoins(s,50,'План дня','daily');assert(stadium.improve(s,0));assert.equal(s.coins,0);
 const rows=F.coinLedger(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(rows.map(x=>x.delta),[-850,50,150,650,-1000]);
 for(const x of rows)assert.equal(x.before+x.delta,x.after);
 assert.equal(rows[0].after,0);assert.equal(F.postCoins(s,-1,'Нельзя','city'),0);
 assert.equal(F.coinLedger(s).length,5);
});
test('Budget breakdown counts only retained current-season entries, never infers old income from balance',()=>{
 const s=setup();s.league={number:1};F.postCoins(s,400,'Старый матч','match');
 s.league.number=2;
 F.postCoins(s,120,'Матч','match');F.postCoins(s,20,'Трибуны','match');F.postCoins(s,-150,'Контракт','market');
 const saved=JSON.parse(JSON.stringify(s)),before=JSON.stringify(saved);
 assert.deepEqual(F.seasonCashflow(saved),{season:2,income:140,expense:150,net:-10,count:3,categories:{market:{income:0,expense:150},match:{income:140,expense:0}}});
 assert.equal(JSON.stringify(saved),before);
 for(let i=0;i<82;i++)F.postCoins(s,1,'Отметка','daily');
 assert.deepEqual(F.seasonCashflow(s),{season:2,income:80,expense:0,net:80,count:80,categories:{daily:{income:80,expense:0}}});
 assert.equal(F.seasonCashflow(setup()).income,0);
});
test('Bundled season: 14 engine-played matches land once in reports, table and archive after reload',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),scripts=[...bundle.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 let saved=null,nextSeed=2000;
 function boot(){
  const nodes=new Map(),node=sel=>{
   if(!nodes.has(sel))nodes.set(sel,{children:[],innerHTML:'',handlers:{},insertAdjacentHTML(){},addEventListener(k,f){this.handlers[k]=f;},querySelector(){return null}});
   return nodes.get(sel);
  };
  class FixedDate extends Date{static now(){return ++nextSeed;}}
  const ctx=vm.createContext({Date:FixedDate,document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
   structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem:(k,v)=>{saved=v;}}});
  ctx.window=ctx;for(const m of scripts)vm.runInContext(m[1],ctx);
  const run=code=>vm.runInContext(code,ctx);
  run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls; nav("league");');
  return {run,tap:action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}}),html:()=>node('#root').innerHTML};
 }
 let p=boot(),scores=[],moves=0;
 // An old city forecast must not leak into a new match; a paused old match retains its actual weather.
 p.run("s.weather='дождь'; start(true)");
 assert.equal(p.run('matchUI.restore.m.weather'),'солнце');
 const oldSave=JSON.parse(saved);oldSave.pendingMatch.g.m.weather='дождь';
 saved=JSON.stringify(oldSave);p=boot();p.tap('resumeMatch');
 assert.equal(p.run('matchUI.restore.m.weather'),'дождь');
 saved=null;p=boot();

 for(let tour=1;tour<=14;tour++){
  for(let d=0;d<3&&!p.run('League.available(s)');d++)p.tap('advance');
  const weather=p.run('League.next(s).weather');
  p.tap('leagueMatch');assert(p.run('!!globalThis.matchUI'),`kickoff tour ${tour}`);
  assert.equal(p.run('matchUI.restore.m.weather'),weather);

  let halves=0,reloaded=false;
  for(let i=0;i<80;i++){
   const phase=p.run('matchUI.restore.phase');
   if(phase==='end')break;
   if(phase==='show'){
    if(tour===7&&!reloaded){
     const snapshot=p.run('JSON.stringify(matchUI.restore)');
     p=boot();p.tap('resumeMatch');assert.equal(p.run('JSON.stringify(matchUI.restore)'),snapshot);reloaded=true;
    }
    assert(p.run('Tactical.complete(matchUI.restore)'));
   }else if(phase==='half'){halves++;assert(p.run('Tactical.half(matchUI.restore)'));}
   else if(phase==='storm'){
    const frozen=p.run('JSON.stringify(matchUI.restore)');p=boot();p.tap('resumeMatch');
    assert.equal(p.run('JSON.stringify(matchUI.restore)'),frozen);
    assert(p.run('Tactical.resumeStorm(matchUI.restore)'));
   }
   else{
    assert.equal(phase,'choose');
    assert(p.run(`(()=>{const g=matchUI.restore,opts=Tactical.opts(g).filter(x=>Tactical.canAffordAction(g,x));
     const op=opts.find(x=>x.id==='shot')??opts[0];return op&&Tactical.commit(g,g.serial,op.id,op.to);})()`),`action tour ${tour} step ${i}`);moves++;
   }
   p.run('matchUI.store(matchUI.restore)');
  }
  assert.equal(halves,1);assert.equal(p.run('matchUI.restore.phase'),'end');
  scores.push(JSON.parse(p.run('JSON.stringify(matchUI.restore.m.score)')));
  const reward=p.run('matchUI.done(matchUI.restore)');
  const settled=saved;p=boot();p.tap('resumeMatch');
  assert.equal(p.run('matchUI.done(matchUI.restore)'),reward);
  assert.deepEqual(JSON.parse(saved),JSON.parse(settled));
  p.run('matchUI.exit();');assert.equal(p.run('s.league.results.length'),tour);
 }
 assert(moves>=252);assert.equal(p.run('MatchReport.all(s).length'),14);
 p.tap('rollSeason');p=boot();
 assert.equal(p.run('s.league.number'),2);assert.equal(p.run('s.league.results.length'),0);
 assert.deepEqual(JSON.parse(p.run('JSON.stringify(s.leagueHistory[0].fixtures.map(x=>x.score))')),scores);
 assert.equal(p.run('s.leagueHistory[0].table.every(t=>t.p===14)'),true);
 assert.equal([...p.html().matchAll(/Архив сезонов/g)].length,1);
});
test('Transfer UI forecasts balance and retries failed signing or sale without changing squad or ledger',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 let fail=false,saved=null;
 function node(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',children:[],handlers:{},insertAdjacentHTML(_where,html){this.innerHTML+=html;},addEventListener(n,f){this.handlers[n]=f;},querySelector(){return null},showModal(){},remove(){}});
  return nodes.get(k);
 }
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem:(k,v)=>{if(fail)throw Error('quota');saved=v;}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=code=>vm.runInContext(code,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('nav("market");save()');tap('offer:P29');assert.match(node('#root').innerHTML,/Остаток после операции: <b>0 ◈/);
 const initial=saved;fail=true;tap('offersign:P29');
 assert.equal(saved,initial);assert.equal(r('s.coins'),1000);assert.equal(r('Market.signed(s,"P29")'),false);
 assert.match(node('#toast').textContent,/Состав и бюджет не изменились/);
 fail=false;tap('offersign:P29');tap('offersign:P29');
 assert.equal(r('s.coins'),0);assert.equal(r('F.coinLedger(s).length'),1);assert.equal(r('Market.signed(s,"P29")'),true);
 tap('offer:P29');assert.match(node('#root').innerHTML,/Остаток после операции: <b>650 ◈/);
 const bought=saved;fail=true;tap('offersell:P29');
 assert.equal(saved,bought);assert.equal(r('s.coins'),0);assert.equal(r('Market.signed(s,"P29")'),true);
 fail=false;tap('offersell:P29');tap('offersell:P29');
 assert.equal(r('s.coins'),650);assert.equal(r('F.coinLedger(s).length'),2);assert.equal(r('Market.signed(s,"P29")'),false);
});
test('Academy UI commits answers and player once, shows free admission date and original score on roster after reopening',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 let fail=false,saved=null;
 function node(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',children:[],handlers:{},insertAdjacentHTML(_where,html){this.innerHTML+=html;},addEventListener(n,f){this.handlers[n]=f;},querySelector(){return null}});
  return nodes.get(k);
 }
 function boot(){
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem:(k,v)=>{if(fail)throw Error('quota');saved=v;}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return code=>vm.runInContext(code,c);
 }
 const r=boot(),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('nav("academy")');tap('academyview:scout');tap('scoutstart:P37');
 fail=true;tap('scoutchoose:0:0');assert.equal(r('Academy.attempt(s,"P37").answers.length'),0);
 fail=false;
 for(let i=0;i<3;i++){tap('scoutchoose:'+i+':'+i);tap('scoutnext');}
 assert.equal(r('Academy.attempt(s,"P37").answers.length'),3);
 fail=true;tap('scoutenroll:P37');assert.equal(r('Academy.status(s,"P37")'),'ready');
 fail=false;tap('scoutenroll:P37');tap('scoutenroll:P37');
 assert.equal(r('Squad.pool(s).filter(x=>x.id==="P37").length'),1);assert.equal(r('s.coins'),1000);
 const reopen=boot();reopen('nav("team")');
 assert.match(node('#root').innerHTML,/Из академии: 3 из 3 · просмотр в день 1 · в составе с дня 1 · бесплатно/);
});
test('League lineup preview names the exact injury and suspension replacements used at kickoff',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=code=>vm.runInContext(code,c);
 const expected=r(`(()=>{s.p[0].injuryUntil=s.day+2;s.suspensions={P02:1};const p=Squad.matchPlan(s,s.formation,true);
  const m=Squad.dress(s,F.match(s,rows,12),s.formation,true);
  return JSON.stringify([p.slots.map(x=>x.p.name),m.players.filter(x=>x.team===0).map(x=>x.name)]);})()`);
 const [plan,actual]=JSON.parse(expected);assert.deepEqual(plan,actual);assert.equal(plan.length,11);
 const html=r('leagueLineupPreview()');assert.match(html,/замен: 2/);assert.match(html,/травма/);assert.match(html,/дисквалификация/);
 for(const name of actual)assert(html.includes(name));
 assert.doesNotMatch(JSON.stringify(plan),/Кай Шторм/);
 assert.match(r('for(const p of Squad.pool(s))p.injuryUntil=s.day+2;leagueLineupPreview()'),/Нет 11 доступных игроков/);
});
test('League injury recovery can advance one day without skipping or settling the waiting fixture',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',children:[],handlers:{},addEventListener(n,f){this.handlers[n]=f;},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved??null,setItem:(k,v)=>{saved=v;}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=code=>vm.runInContext(code,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('nav("league")');tap('advance');
 const key=r('League.available(s).key');r('for(const p of Squad.pool(s))p.injuryUntil=s.day+1;render()');
 assert.match(node('#root').innerHTML,/Дождаться следующего дня/);assert.doesNotMatch(node('#root').innerHTML,/Играть матч лиги/);
 tap('advance');assert.equal(JSON.parse(saved).day,3);assert.equal(r('League.available(s).key'),key);
 assert.equal(r('s.league.results.length'),0);assert.equal(r('s.coins'),1000);
 assert.match(node('#root').innerHTML,/Играть матч лиги/);
 tap('advance');assert.equal(r('s.day'),3);
});
test('Offline status is reported by the controlling worker for its own cache, not a waiting version',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/offline-worker.js','utf8'),origin='https://game.example';
 const handlers={};let wanted=[],answer,available=false;
 vm.runInNewContext(source,{URL,self:{location:{origin},addEventListener:(k,f)=>{handlers[k]=f}},
  caches:{match:async(url,{cacheName})=>{wanted.push([url,cacheName]);return available?{ok:true,headers:{get:()=>'text/html'},text:async()=>'<small id="game-release" data-release="0836">'}:undefined;}}});
 const ask=async(data='offline-copy-status')=>{let work;handlers.message({data,ports:[{postMessage:x=>{answer=x}}],waitUntil:x=>{work=x}});await work;};
 await ask('other');assert.equal(wanted.length,0);
 await ask();assert.equal(answer.cached,false);assert.equal(answer.release,'0836');
 available=true;await ask();assert.equal(answer.cached,true);
 assert.deepEqual(wanted,[[origin+'/','rising-stars-shell-0836'],[origin+'/','rising-stars-shell-0836']]);
 const html=fs.readFileSync('dist/index.html','utf8');assert.match(html,/data-release="0836"/);
 assert.match(html,/а не текущая/);
});
test('Pass chooser can rank recipients by exact affordable legal chance without making a decision',()=>{
 const g=Turn.create(F.match(setup(),rows,192));
 const active=Turn.active(g);Object.assign(active,{x:54,y:34});
 const partner=Turn.receivers(g).find(z=>z.options.length);assert(partner);assert(Turn.target(g,partner.id));Turn.plan(g,58,32);
 const state=JSON.stringify(g),ranked=Turn.receiverChoices(g,null,false,'chance'),normal=Turn.receiverChoices(g);
 const legal=z=>z.best&&!z.best.offside&&!z.best.returnFlag?z.best.p:-1;
 assert(ranked.length>2);assert(ranked[0].best);
 assert(ranked.every((x,i)=>i===0||legal(ranked[i-1])>=legal(x)));
 assert.deepEqual(ranked.map(x=>x.id).sort(),normal.map(x=>x.id).sort());
 for(const z of ranked)if(legal(z)>=0)assert.equal(legal(z),Math.max(...z.options.filter(o=>!o.combo&&!o.offside&&!o.returnFlag&&Turn.canAffordAction(g,o)).map(o=>o.p)));
 assert.equal(JSON.stringify(g),state);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Выше шанс/);
});
test('The open-line filter recommends only the unobstructed route, even if a blocked pass ranks higher',()=>{
 let compared=0;
 for(let seed=1;seed<12;seed++){
  const g=Turn.create(F.match(setup(),rows,seed));
  const open=Turn.receiverChoices(g,null,true,'chance');
  for(const z of open){
   const legal=z.options.filter(o=>!o.combo&&!o.offside&&!o.returnFlag&&(o.blocks??z.route)===0&&Turn.canAffordAction(g,o));
   assert(legal.includes(z.best));assert.equal(z.best.p,Math.max(...legal.map(o=>o.p)));compared++;
  }
  assert(open.every((x,i)=>i===0||open[i-1].best.p>=x.best.p));
 }
 assert(compared>0);
});
test('Only very short portrait screens repeat score and possession in the scrollable controls',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),css=fs.readFileSync('dist/style.css','utf8'),vm=require('node:vm');
 const score=source.slice(source.indexOf('function actionScore'),source.indexOf('function ui()'));
 const context={Tactical:Turn,Football:F,g:Turn.create(F.match(setup(),rows,11)),clock:'00′ · Ход 1/6'};
 vm.createContext(context);
 let html=vm.runInContext('const T=Tactical,buttonText=x=>x;'+score+'actionScore(g,clock)',context);
 assert.match(html,/Счёт <b>0 : 0/);assert.match(html,/00′ · Ход 1\/6/);assert.match(html,/Мяч: у нас/);
 html=vm.runInContext("g.m.score=[1,2];g.m.owner=g.m.players.find(x=>x.team===1).id;actionScore(g,'45′ · Ход 10/18')",context);
 assert.match(html,/Счёт <b>1 : 2/);assert.match(html,/45′ · Ход 10\/18/);assert.match(html,/Мяч: у соперника/);
 assert.match(css,/\.turn-panel-score\{display:none\}/);
 assert.match(css,/@media\(max-width:620px\) and \(max-height:329px\) and \(orientation:portrait\)\{\s+\.turn-panel-score\{display:flex/);
});
test('Sofia offers a free quiet walk only after a personally played official match, with a durable one-time calendar entry',()=>{
 const s=setup(),p=s.p[8],bench=s.p[6];assert.equal(F.sofiaWalk(s,p.id).reason,'locked');
 for(const q of [p,bench])q.social={sofia:{chapter:2}};
 assert.equal(F.sofiaWalk(s,p.id).reason,'after-match');p.stress=27;
 F.leagueCityFinish(s,{phase:'FINISHED',fixture:'tour-7',opponentName:'Метро',players:[{id:p.id,team:0}],cityFixture:{id:p.id,day:s.day,key:'tour-7',kickoff:900,participants:true}});
 assert.equal(F.sofiaWalk(s,bench.id).reason,'after-match');
 assert.equal(F.sofiaWalk(s,p.id,1040).reason,'match');
 assert.equal(F.sofiaWalk(s,p.id).start,1020);
 assert.deepEqual(F.attendSofiaWalk(s,p.id),{day:1,start:1020,end:1050,match:'tour-7',opponent:'Метро',stress:-8});
 assert.equal(p.stress,19);assert.equal(s.coins,1000);assert.equal(F.cityMinute(s,p.id),1050);
 const revived=JSON.parse(JSON.stringify(s));assert.equal(F.sofiaWalk(revived,p.id).reason,'done');
 assert.equal(F.attendSofiaWalk(revived,p.id),null);
 assert(F.cityAgenda(revived,p.id).some(x=>x.id==='sofia-walk'&&x.start===1020));
});
test('City story directory shows optional outings and previewing a route spends neither time nor coins',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 let saved=null,fail=false;
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){if(fail)throw Error('quota');saved=v;}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=code=>vm.runInContext(code,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('nav("city")');tap('cityStories');assert.doesNotMatch(node('#root').innerHTML,/city-story-event/);
 r('psel().social={luna:{chapter:2},sofia:{chapter:2}};city()');
 assert.match(node('#root').innerHTML,/Репетиция/);assert.match(node('#root').innerHTML,/После выхода на поле в зачётном матче/);
 const initial=r('JSON.stringify(s)');tap('cityStoryEvent:luna');
 assert.equal(r('routeTo'),'park');assert.equal(r('JSON.stringify(s)'),initial);
 assert.match(node('#root').innerHTML,/12:00–13:00/);
 fail=true;tap('travel:park');assert.equal(r('JSON.stringify(s)'),initial);assert.equal(r('routeTo'),'park');
 fail=false;tap('travel:park');assert.equal(r('F.cityPlace(s,psel().id)'),'park');assert.equal(r('F.cityMinute(s,psel().id)'),495);
 tap('lunaRehearsal');assert.equal(r('F.cityMinute(s,psel().id)'),780);
 assert.equal(JSON.parse(saved).lunaRehearsals[r('psel().id')].start,720);
 tap('lunaRehearsal');assert.equal(r('F.cityMinute(s,psel().id)'),780);
});
test('SHOT-003 Thunder I requires level 7, hard shooting credit, and clear long range, then uses one turn',()=>{
 const s={...setup(),weather:'дождь'},p=s.p[8];s.records[p.id+':powerlab:hard']=80;p.matchXp=599;assert(!F.canThunder(s,p));
 p.matchXp=600;s.records[p.id+':powerlab:hard']=79;assert(!F.canThunder(s,p));
 s.records[p.id+':powerlab:hard']=80;assert(F.canThunder(s,p));
 s.records[p.id+':powerlab:normal']=80;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22))),m=g.m,a=Turn.active(g);
 for(const x of m.players)if(x.team===1&&x.role!=='GK')x.y=64;
 Object.assign(a,{x:76,y:34});
 const option=()=>Turn.opts(g).find(q=>q.id==='thunder'),op=option();
 assert(op);assert.equal(op.superCost,10);assert(op.p<1&&op.p>Turn.opts(g).find(q=>q.id==='shot').p);
 assert(!Turn.opts(g).some(q=>q.id==='comet'));
 a.x=86;assert(!option());assert(Turn.opts(g).some(q=>q.id==='comet'));a.x=76;
 const blocker=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(blocker,{x:90,y:34});assert(!option());blocker.y=64;
 const cost=Turn.actionEnergy(g,op).actor,fx=Turn.commit(g,g.serial,'thunder');
 assert(fx.special);assert.equal(g.round,1);assert.equal(a.spent,cost);
 assert.equal(m.playerStats[a.id].shots,1);assert(fx.rival);
 assert.equal(require('./dist/cinema').describe(fx,a,blocker).label,'Гром I');
 assert(Turn.complete(g));assert(!option());
});
test('PASS-002 Orbit I needs a trained level 6 midfielder, explicit switch to a free flank, and one turn',()=>{
 const s=setup(),p=s.p[6];p.matchXp=499;s.records[p.id+':pass']=80;assert(!F.canOrbit(s,p));
 p.matchXp=500;s.records[p.id+':pass']=79;assert(!F.canOrbit(s,p));
 s.records[p.id+':pass']=80;assert(F.canOrbit(s,p));
 const m=Squad.dress(s,F.match(s,rows,22)),a=F.get(m,p.id),b=F.get(m,'P11');
 for(const x of m.players)if(x.team===1)Object.assign(x,{x:91,y:65});
 Object.assign(a,{x:38,y:12});Object.assign(b,{x:54,y:44});
 m.control=m.owner=a.id;m.ball={x:a.x,y:a.y};const g=Turn.create(m);
 const option=()=>Turn.opts(g).find(q=>q.id==='orbit');
 assert(!option());assert(Turn.target(g,b.id));const op=option();assert(op);assert.equal(op.to,b.id);assert.equal(op.superCost,9);
 assert(op.p>Turn.opts(g).find(q=>q.id==='loft').p&&op.p<1);
 const foe=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(foe,{x:46,y:28});assert(!option());Object.assign(foe,{x:91,y:65});
 const cost=Turn.actionEnergy(g,op).actor,fx=Turn.commit(g,g.serial,'orbit',b.id);
 assert(fx.special);assert.equal(fx.to,b.id);assert.equal(g.round,1);assert.equal(a.spent,cost);
 assert.equal(m.playerStats[a.id].passes,1);assert(fx.rival);
 assert.equal(require('./dist/cinema').describe(fx,a,b).label,'Орбита I');assert(Turn.complete(g));assert(!option());
});
test('Catalogue milestones show only records that count, for the selected player and role',()=>{
 const s=setup(),a=require('./dist/abilities'),p=s.p[8],midfielder=s.p[6];p.matchXp=500;
 s.records[p.id+':powerlab:normal']=99;s.records[p.id+':powerlab:hard']=78;
 s.records[midfielder.id+':pass']=95;midfielder.matchXp=500;
 const thunder=a.list(F,s,p).find(o=>o.key==='thunder'),orbit=a.list(F,s,midfielder).find(o=>o.key==='orbit');
 assert.equal(thunder.status,'locked');
 assert.deepEqual(thunder.progress.map(x=>[x.have,x.need,x.unit]),[[6,7,''],[78,80,'%']]);
 assert.equal(orbit.status,'learned');assert.deepEqual(orbit.progress.map(x=>[x.have,x.need]),[[6,6],[95,80]]);
 assert.deepEqual(a.list(F,s,midfielder,true).find(o=>o.key==='thunder').progress,[]);
 const html=fs.readFileSync('dist/index.html','utf8');assert.match(html,/Проба не засчитывается/);
});
test('Catalogue opens the correct scored difficulty without spending energy and refuses blocked attempts',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const c=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=code=>vm.runInContext(code,c);r("nav('team');act('openAbilities')");
 assert.match(get('#root').innerHTML,/abilityRated:thunder[^>]*>К сложному зачёту/);
 r("psel().energy=11;render();act('abilityRated:thunder')");
 assert.equal(r('d'),null);assert.match(get('#toast').textContent,/12 энергии/);
 r("psel().energy=92;act('abilityRated:thunder')");
 assert.equal(r("[d.k,d.game.practice,d.game.level,psel().energy].join(':')"),"powerlab:false:hard:92");
 assert.equal(r("s.records[psel().id+':powerlab:hard']"),undefined);assert.match(get('#root').innerHTML,/8 зачётных ударов/);
});
test('PASSIVE-001 Focus I adds the advertised bonus only to a calm open short pass and spends no special use',()=>{
 const s=setup(),p=s.p[8];p.matchXp=399;assert(!F.canFocusMove(s,p));p.matchXp=400;assert(F.canFocusMove(s,p));
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m),a=Turn.active(g),b=F.get(m,'P11');
 for(const x of m.players)if(x.team===1)Object.assign(x,{x:91,y:65});
 Object.assign(a,{x:50,y:34,focus:97});Object.assign(b,{x:67,y:34});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const option=()=>Turn.opts(g).find(q=>q.id==='pass'),active=option();assert(active.focusBonus>0);
 assert.equal(Turn.explainOption(g,active).focusBonus,active.focusBonus);
 a.focusMove=false;const plain=option();assert(Math.abs(active.p-plain.p-.03)<1e-10);
 assert.deepEqual(Turn.actionEnergy(g,active),Turn.actionEnergy(g,plain));a.focusMove=true;
 const blocker=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(blocker,{x:59,y:34});assert.equal(option().focusBonus,0);
 Object.assign(blocker,{x:91,y:65});a.focus=50;assert.equal(option().focusBonus,0);a.focus=97;
 const fx=Turn.commit(g,g.serial,'pass',b.id);assert(fx);assert.equal(g.round,1);
 assert(!fx.special&&!m.superUsed[a.id]);assert(fx.rival);
});
test('SPD-001 Rocket I adds short economical movement and still uses the shared turn and special limit',()=>{
 const s=setup(),p=s.p[8];p.matchXp=399;assert(!F.canRocket(s,p));p.matchXp=400;assert(F.canRocket(s,p));
 s.records[p.id+':sprintlab']=80;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m),a=Turn.active(g);
 for(const x of m.players)if(x.team===1)Object.assign(x,{x:91,y:65});
 const option=()=>Turn.opts(g).find(q=>q.id==='rocket'),op=option();
 const basic=Turn.opts(g).find(q=>q.id==='run'),sprint=Turn.opts(g).find(q=>q.id==='sprintburst');
 assert(op&&sprint);assert(Math.abs(op.d-basic.d-3)<1e-8);assert(op.d<sprint.d);assert.equal(op.superCost,8);
 assert(Turn.actionEnergy(g,op).actor<Turn.actionEnergy(g,sprint).actor);
 const foe=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(foe,{x:(op.dst.x+a.x)/2,y:(op.dst.y+a.y)/2});assert(!option());Object.assign(foe,{x:91,y:65});
 const fx=Turn.commit(g,g.serial,'rocket');assert(fx.special);assert.equal(g.round,1);
 assert(m.superUsed[a.id]);assert(fx.rival);
 assert.equal(require('./dist/cinema').describe(fx,a,foe).label,'Ракета I');assert(Turn.complete(g));assert(!option());
});
test('The field previews exact acceleration destinations only for an explicit affordable movement plan',()=>{
 const s=setup(),p=s.p[8];p.matchXp=400;s.records[p.id+':sprintlab']=80;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m),a=Turn.active(g);
 for(const x of m.players)if(x.team===1)Object.assign(x,{x:91,y:65});
 assert.deepEqual(Turn.movementAlternatives(g),[]);
 assert(Turn.plan(g,a.x+9,a.y));const original=JSON.stringify(g),options=Turn.opts(g),variants=Turn.movementAlternatives(g,options);
 assert.deepEqual(variants.map(x=>x.id),['sprintburst','rocket']);
 for(const v of variants)assert.deepEqual(v.to,options.find(x=>x.id===v.id).dst);
 assert.equal(JSON.stringify(g),original);
 const rocket=variants.find(x=>x.id==='rocket');rocket.to.x=0;assert.notEqual(options.find(x=>x.id==='rocket').dst.x,0);
 a.energy=5;assert.deepEqual(Turn.movementAlternatives(g),[]);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Разметка поля:/);
});
test('Akira coffee offers a free bounded choice after the story without healing injuries',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 assert.equal(F.akiraCoffee(s,id).reason,'locked');p.social={akira:{chapter:2,last:{day:1}}};
 assert.equal(F.akiraCoffee(s,id).reason,'tomorrow');F.advance(s);assert.equal(F.akiraCoffee(s,id).reason,'location');
 assert(F.travel(s,id,'date'));p.injuryUntil=5;p.energy=40;p.stress=25;p.focus=50;
 assert.equal(F.akiraCoffee(s,id,990).reason,'match');
 const initial=JSON.stringify(s);assert.equal(F.attendAkiraCoffee(s,id,'wrong'),null);assert.equal(JSON.stringify(s),initial);
 const r=F.attendAkiraCoffee(s,id,'pause');
 assert.deepEqual(r,{day:2,start:960,end:990,topic:'pause',focus:0,stress:-8});
 assert.deepEqual([p.injuryUntil,p.energy,p.stress,p.focus,s.coins],[5,40,17,50,1000]);
 assert(F.cityAgenda(s,id).some(x=>x.id==='akira-coffee'&&x.start===960));
 assert.equal(F.attendAkiraCoffee(JSON.parse(JSON.stringify(s)),id,'football'),null);
});
test('City outings quote the actual slot after travel and never propose an impossible outing',()=>{
 const s=setup(),p=s.p[8],id=p.id;p.social={akira:{chapter:2,last:{day:1}}};
 F.advance(s);s.cityTimes={[id]:1075};const first=JSON.stringify(s);
 const q=F.outingOffer(s,id,'akira');
 assert.equal(q.reason,'ready');assert.equal(q.route.minutes,30);assert.deepEqual([q.start,q.end],[1105,1135]);
 assert.equal(F.outingOffer(s,id,'akira',1120).reason,'match');assert.equal(JSON.stringify(s),first);
 s.cityTimes[id]=1085;assert.equal(F.outingOffer(s,id,'akira').reason,'closed');
 s.cityTimes[id]=990;const fit=F.outingOffer(s,id,'akira');assert(F.travel(s,id,'date'));
 const r=F.attendAkiraCoffee(s,id,'football');assert.deepEqual([r.start,r.end],[fit.start,fit.end]);
 assert.equal(F.outingOffer(JSON.parse(JSON.stringify(s)),id,'akira').reason,'done');
});
test('DEF-004 Anchor takes one position-setting turn and can stop a dribble or lose to a feint',()=>{
 const s=setup(),p=s.p.find(x=>x.role==='DF');p.matchXp=699;assert(!F.canAnchor(s,p));
 p.matchXp=700;assert(F.canAnchor(s,p));assert(!F.canAnchor(s,s.p.find(x=>x.role==='FW')));
 const fresh=seed=>{
  const m=Squad.dress(s,F.match(s,rows,22)),a=F.get(m,p.id),foe=m.players.find(q=>q.team===1&&q.role==='FW');
  const g=Turn.create(m);
  for(const z of m.players)Object.assign(z,{x:90,y:64});
  Object.assign(a,{x:35,y:35});Object.assign(foe,{x:42,y:34});foe.skills.pace=55;
  m.seed=seed;m.owner=foe.id;m.control=a.id;m.ball={x:foe.x,y:foe.y};
  return {g,m,a,foe};
 };
 const blockingSeed=Array.from({length:400},(_,i)=>i*31).find(seed=>{
  const branch=fresh(seed);return Turn.commit(branch.g,branch.g.serial,'anchor').rival.result==='Якорь I: остановили обводку';
 });
 assert(Number.isInteger(blockingSeed));
 const {g,m,a,foe}=fresh(blockingSeed),f=()=>Turn.opts(g).find(q=>q.id==='anchor'),q=f();
 assert(q);assert.equal(q.superCost,11);
 assert.deepEqual(q.dst,{x:37,y:34});assert.equal(m.owner,foe.id);
 const before=JSON.stringify(g),preview=Turn.anchorPreview(g);
 assert.deepEqual(preview.to,q.dst);assert.equal(preview.metres,q.d);
 assert.deepEqual(Turn.explainOption(g,q),{type:'position',metres:q.d,dribbleBonus:6});
 preview.to.x=-1;assert.equal(JSON.stringify(g),before);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Якорь I: позиция в/);
 const marked=m.players.find(x=>x.team===0&&x.id!==a.id);
 Object.assign(marked,{x:37,y:34});assert(!f());assert.equal(Turn.anchorPreview(g),null);Object.assign(marked,{x:90,y:64});
 const exhausted=a.energy;a.energy=10;assert(!f()||f().tired);a.energy=exhausted;
 const fx=Turn.commit(g,g.serial,'anchor');
 assert(fx.special);assert.equal(fx.rival.label,'Продвижение');assert.equal(g.round,1);
 assert(m.superUsed[a.id]);assert.equal(m.owner,a.id);assert.equal(fx.rival.result,'Якорь I: остановили обводку');
 assert.equal(require('./dist/cinema').describe(fx,a,foe).label,'Якорь I');
 assert(Turn.complete(g));assert(!Turn.opts(g).some(o=>o.id==='anchor'));
 const high=fresh(0);
 const lost=Turn.commit(high.g,high.g.serial,'anchor');
 assert.equal(lost.rival.result,'соперник прошёл финтом');assert.equal(high.m.owner,high.foe.id);
 assert.equal(high.g.round,1);
 const bypass=fresh(0),target=bypass.m.players.find(q=>q.team===1&&q.role==='MF');
 Object.assign(target,{x:30,y:46});
 const pass=Turn.commit(bypass.g,bypass.g.serial,'anchor');
 assert.equal(pass.rival.label,'Пас соперника');assert.equal(bypass.g.round,1);
 assert.equal(pass.mid.owner,bypass.foe.id);

});
test('Victoria opens her free kit exhibition without replacing any club kit or advancing football',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 assert.equal(F.victoriaShow(s,id).reason,'locked');
 p.social={victoria:{chapter:2,last:{day:1}}};s.kitUnlocked=true;
 assert.equal(F.victoriaShow(s,id).reason,'tomorrow');F.advance(s);
 assert(F.equipKit(s,'dawn'));assert.equal(F.outingOffer(s,id,'victoria').reason,'ready');
 assert(F.travel(s,id,'cinema'));
 assert.equal(F.victoriaShow(s,id,850).reason,'match');
 const initial=JSON.stringify(s);assert.equal(F.attendVictoriaShow(s,id,'classic'),null);assert.equal(JSON.stringify(s),initial);
 assert.deepEqual(F.attendVictoriaShow(s,id,'mint'),{day:2,start:780,end:825,kit:'mint'});
 assert.deepEqual([F.clubKit(s),s.coins,p.energy],['dawn',1000,JSON.parse(initial).p[8].energy]);
 assert(F.cityAgenda(s,id).some(x=>x.id==='victoria-show'&&x.start===780));
 assert.equal(F.attendVictoriaShow(JSON.parse(JSON.stringify(s)),id,'dawn'),null);
});
test('Victoria UI leads from stories to kit choice and persists the exhibition note',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const boot=()=>{
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){saved=v}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return x=>vm.runInContext(x,c);
 };
 let r=boot();const tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('s.kitUnlocked=true;psel().social={victoria:{chapter:2}};nav("city")');tap('cityStories');
 assert.match(node('#root').innerHTML,/Выставка формы/);tap('cityStoryEvent:victoria');assert.equal(r('routeTo'),'cinema');
 tap('travel:cinema');assert.match(node('#city-actions').innerHTML,/13:00–13:45/);tap('victoriaShow:mint');
 r=boot();r('nav("city")');
 assert.match(node('#city-actions').innerHTML,/Первый свет.*Виктория записывает/);
 assert.equal(r('F.clubKit(s)'),'classic');
});
test('Mia offers two free exercises with real skill/energy changes, but never overrides injury or scheduled rest',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 assert.equal(F.miaPractice(s,id).reason,'locked');
 p.social={mia:{track:1,chapter:2,last:{day:1}}};assert.equal(F.miaPractice(s,id).reason,'tomorrow');F.advance(s);
 assert(F.outingOffer(s,id,'mia').route.allowed);assert(F.travel(s,id,'team'));
 p.injuryUntil=3;assert.equal(F.miaPractice(s,id).reason,'injury');p.injuryUntil=2;
 s.trainingPlan={[id]:{week:0,days:[{}, {mode:'rest'}]}};assert.equal(F.miaPractice(s,id).reason,'rest');delete s.trainingPlan;
 p.energy=19;assert.equal(F.miaPractice(s,id).reason,'energy');p.energy=35;
 assert.equal(F.miaPractice(s,id,660).reason,'match');
 const prior=structuredClone(s),pass=p.skills.pass,pace=p.skills.pace;
 assert.deepEqual(F.attendMiaPractice(s,id,'technique'),{day:2,start:600,end:645,key:'technique',energy:5,gain:.75,focus:5,confidence:0});
 assert.deepEqual([p.skills.pass,p.skills.pace,p.energy,s.coins],[pass+.75,pace,30,1000]);
 assert.equal(F.skillTrend(p,'pass',2).delta,.75);
 assert(F.cityAgenda(s,id).some(x=>x.id==='mia-practice'));
 assert.equal(F.attendMiaPractice(JSON.parse(JSON.stringify(s)),id,'intensity'),null);
 const other=F.attendMiaPractice(prior,id,'intensity');assert.equal(other.energy,10);assert.equal(other.confidence,5);
 assert.equal(prior.p[8].skills.pace,pace+.75);assert.equal(prior.p[8].skills.pass,pass);
});
test('Mia practice saves once from the city UI and a storage failure consumes no energy',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null,fail=false;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){if(fail)throw Error('quota');saved=v}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=x=>vm.runInContext(x,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('psel().social={mia:{track:1,chapter:2}};nav("city")');tap('cityStories');
 tap('cityStoryEvent:mia');assert.equal(r('routeTo'),'team');tap('travel:team');
 assert.match(node('#city-actions').innerHTML,/Пас \+0,75 · энергия −5/);const prior=r('JSON.stringify(s)');
 fail=true;tap('miaPractice:technique');assert.equal(r('JSON.stringify(s)'),prior);
 fail=false;tap('miaPractice:technique');const actual=r('JSON.stringify(s)');assert.notEqual(prior,actual);
 assert.match(node('#city-actions').innerHTML,/День 1 · Точность под давлением/);
 tap('miaPractice:intensity');assert.equal(r('JSON.stringify(s)'),actual);
 assert.equal(JSON.parse(saved).miaPractices[r('psel().id')].end,645);
});
test('Cup shootout lets the player choose an eligible first kicker without rolling or spending a kick',()=>{
 const s=setup(),m=F.match(s,rows,113);m.cupKey='C-test';m.players.find(x=>x.id==='P09').sentOff=true;
 const g=Turn.create(m);MatchSave.begin(s,g,'cup');g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 const first=Turn.firstKickerOptions(g);assert(!first.some(p=>p.id==='P09'));
 const replace=first[2],seed=m.seed,old=g.shoot.order[0].slice(),serial=g.serial;
 assert(!Turn.chooseFirstKicker(g,serial,'P09'));assert(Turn.chooseFirstKicker(g,serial,replace.id));
 assert.deepEqual(g.shoot.order[0],[replace.id,...old.filter(id=>id!==replace.id)]);
 assert.equal(g.m.seed,seed);assert.deepEqual(g.shoot.counts,[0,0]);assert.equal(g.round,24);
 assert(!Turn.kickout(g,serial,1));const back=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert.equal(Turn.shooter(back).id,replace.id);
 assert(Turn.kickout(back,back.serial,1));assert.deepEqual(Turn.firstKickerOptions(back),[]);
});
test('Penalty series buttons publish no unpersisted choice or kick after storage fails',()=>{
 const s=setup(),m=F.match(s,rows,113);m.cupKey='C-test';
 const g=Turn.create(m),p=MatchSave.begin(s,g,'cup');g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const start=source.indexOf('function action(value){'),end=source.indexOf('function syncCameraControls',start);
 let fail=true,shots=0;const R={g,m,manual:false,panel:{querySelector:()=>null},opts:{storeDecision:next=>{
  const old=p.g;if(!MatchSave.update(s,next))return false;if(!fail)return true;p.g=old;return false;
 }}};
 const c=vm.createContext({R,T:Turn,structuredClone,Presentation:{play:()=>shots++},ui(){},paint(){}});
 vm.runInContext(source.slice(start,end),c);
 const tap=x=>vm.runInContext('action('+JSON.stringify(x)+')',c),before=JSON.stringify(s),desired=Turn.firstKickerOptions(g)[1].id;
 tap('series-first:'+g.serial+':'+desired);assert.equal(JSON.stringify(s),before);assert.equal(R.g,g);assert(R.seriesError);
 fail=false;tap('series-first:'+g.serial+':'+desired);assert.equal(Turn.shooter(R.g).id,desired);assert(!R.seriesError);
 const kick='series:'+R.g.serial+':1',beforeShot=JSON.stringify(s);
 fail=true;tap(kick);assert.equal(JSON.stringify(s),beforeShot);assert.equal(shots,0);
 fail=false;tap(kick);tap(kick);assert.equal(shots,1);assert.deepEqual(R.g.shoot.counts,[1,0]);
 assert.equal(MatchSave.read(JSON.parse(JSON.stringify(s))).g.shoot.entries[0].name,F.get(m,desired).name);
});
test('Reports reconstruct both teams and the exact shootout tally without fabricating old keeper choices',()=>{
 const R=require('./dist/matchreport'),s=setup(),m=F.match(s,rows,113);m.cupKey='C-test';
 const g=Turn.create(m);g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 const first=Turn.firstKickerOptions(g)[1];assert(Turn.chooseFirstKicker(g,g.serial,first.id));
 let guard=0;while(g.phase==='shoot'&&guard++<50)assert(Turn.kickout(g,g.serial,1));
 assert.equal(g.phase,'end');R.record(s,g,'cup');assert.equal(R.record(s,g,'cup'),false);
 const restored=R.all(JSON.parse(JSON.stringify(s)))[0],report=R.seriesRows(restored.series,restored.penalties);
 assert.equal(report[0].name,first.name);assert.equal(report[0].attempt,1);assert.equal(report[0].lane,'в центр');
 assert.equal(report[1].team,1);assert.equal(report[1].attempt,1);assert.equal(report[1].keeper,'в центр');
 assert.deepEqual(report.at(-1).score,restored.penalties);assert(report.at(-1).decisive);
 assert.equal(report.filter(r=>r.decisive).length,1);
 const legacy=[{name:'Старый отчёт',team:1,goal:false,lane:0}];assert.equal(R.seriesRows(legacy)[0].keeper,null);
 assert(!R.seriesRows(legacy,[2,1])[0].decisive);
});
test('Halftime saves substitutions, tactics, motivation and start atomically, retaining choices after a failure',()=>{
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,22)));
 g.phase='half';g.round=9;g.m.phase='HALF_TIME';
 const p=MatchSave.begin(s,g,'friendly'),vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const start=source.indexOf('function applyBreak('),end=source.indexOf('function syncCameraControls',start);
 let fail=true;const R={g,m:g.m,manual:false,panel:{querySelector:()=>null},opts:{storeDecision:next=>fail?false:MatchSave.update(s,next)}};
 const c=vm.createContext({R,T:Turn,Squad,Tactics:require('./dist/tactics'),structuredClone,ui(){},paint(){},syncAmbient(){}});
 vm.runInContext(source.slice(start,end),c);
 const tap=x=>vm.runInContext('action('+JSON.stringify(x)+')',c);
 const attempt=(a,verify)=>{
  const prior=JSON.stringify(s);fail=true;tap(a);assert(R.breakError);assert.equal(JSON.stringify(s),prior);
  fail=false;tap(a);assert(!R.breakError);assert.notEqual(JSON.stringify(s),prior);assert.equal(p.g,R.g);verify(p.g);
 };
 tap('subout:P09');assert.equal(R.subOut,'P09');
 attempt('subin:P09:P28',g=>assert.equal(g.m.subs[0].inId,'P28'));assert.equal(R.subOut,null);
 attempt('plan:press',g=>assert.equal(g.m.playStyle,'press'));
 attempt('rally',g=>assert.equal(g.captainTalk.id,'P02'));
 const saved=JSON.parse(JSON.stringify(s));
 attempt('half',g=>assert.equal(g.m.half,2));
 const after=JSON.stringify(s);tap('half');assert.equal(JSON.stringify(s),after);
 const restored=MatchSave.read(JSON.parse(after)).g;assert.equal(restored.m.half,2);assert.equal(restored.phase,'choose');assert.equal(restored.m.subs.length,1);
 assert.equal(s.playStyle,saved.playStyle);
});
test('Goal diagrams preserve the actual positions before the shot, not the kickoff that follows',()=>{
 const s={...setup(),weather:'дождь'},R=require('./dist/matchreport');
 let ours,theirs;
 for(let seed=1;seed<500&&(!ours||!theirs);seed++){
  if(!ours){
   const g=Turn.create(F.match(s,rows,seed)),p=Turn.active(g);Object.assign(p,{x:98,y:34});
   for(const q of g.m.players)if(q.team===1&&q.role!=='GK')Object.assign(q,{x:70,y:60});
   assert(Turn.commit(g,g.serial,'shot'));
   if(g.m.score[0])ours={g,scorer:p.name,expected:{x:98,y:34}};
  }
  if(!theirs){
   const g=Turn.create(F.match(s,rows,seed)),p=g.m.players.find(q=>q.team===1&&q.role==='FW');
   for(const q of g.m.players)if(q.team===0&&q.role!=='GK')Object.assign(q,{x:35,y:60});
   Object.assign(p,{x:8,y:34});g.m.owner=p.id;g.m.ball={x:p.x,y:p.y};
   assert(Turn.commit(g,g.serial,'cover'));
   if(g.m.score[1])theirs={g,scorer:p.name,expected:{x:8,y:34}};
  }
 }
 assert(ours&&theirs);
 for(const {g,scorer,expected} of [ours,theirs]){
  g.phase='end';g.m.phase='FINISHED';assert(R.record(s,g,'friendly'));
  const r=R.all(JSON.parse(JSON.stringify(s)))[0],row=r.turns[0],map=R.goalMap(row);
  assert(map);assert.equal(map.scorer,scorer);assert.deepEqual(map.ball,expected);
  assert.equal(map.players.length,22);assert.equal(map.players.find(p=>p.shooter).team,row.goal==='our'?0:1);
  assert.notDeepEqual({x:g.m.ball.x,y:g.m.ball.y},expected);
  map.players[0].x='"><script>';assert.equal(R.goalMap(row),null);
 }
 assert.equal(R.goalMap({goal:'our'}),null);
 assert.match(fs.readFileSync('dist/index.html','utf8'),/Снимок расстановки, не повтор удара/);
});
test('PASSIVE-002 Will is a free four-point boost in the shot actually resolved by the engine',()=>{
 const s=setup(),p=s.p[8];p.matchXp=499;assert(!F.canWillMove(s,p));p.matchXp=500;assert(F.canWillMove(s,p));
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{energyRules:2}),a=Turn.active(g);
 Object.assign(a,{x:86,y:34,energy:40,spent:0,mot:85});
 for(const q of g.m.players)if(q.team===1&&q.role!=='GK')Object.assign(q,{x:75,y:60});
 const option=q=>Turn.opts(q).find(x=>x.id==='shot'),single=option(g),plain=structuredClone(g);
 Turn.active(plain).willMove=false;const base=option(plain);
 assert(Math.abs(single.parts[0]-base.parts[0]-.04)<1e-10);
 assert.deepEqual(single.parts.slice(1),base.parts.slice(1));assert.equal(Turn.explainOption(g,single).willBonus,.04);
 assert.deepEqual(Turn.actionEnergy(g,single),Turn.actionEnergy(plain,base));
 assert(Turn.opts(g).filter(x=>x.id!=='shot').every(x=>!x.willBonus));
 a.mot=79;assert(!option(g).willBonus);a.mot=85;
 a.energy=46;assert(!option(g).willBonus);a.energy=40;
 const foe=g.m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(foe,{x:93,y:34});assert(!option(g).willBonus);
 Object.assign(foe,{x:75,y:60});
 const draw=seed=>((Math.imul(seed,1664525)+1013904233)>>>0)/4294967296;
 const seed=Array.from({length:4000},(_,i)=>i).find(i=>draw(i)>=base.parts[0]&&draw(i)<single.parts[0]);
 assert(seed!==undefined);
 g.m.seed=plain.m.seed=seed;
 assert.match(Turn.commit(plain,plain.serial,'shot').shotResult,/^мимо/);
 assert.doesNotMatch(Turn.commit(g,g.serial,'shot').shotResult,/^мимо/);
 assert(!g.m.superUsed[a.id]);assert.equal(g.round,1);
});
test('PASSIVE-003 Rhythm counts real uninterrupted passes and resets after the next action',()=>{
 const s=setup();for(const p of s.p)p.matchXp=600;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{energyRules:2}),m=g.m;
 const a=Turn.active(g),b=F.get(m,'P06'),c=F.get(m,'P07');
 const away=m.players.filter(x=>x.team===1);
 const clear=()=>{for(const q of away)Object.assign(q,{x:93,y:60});};
 const line=(x,y,target)=>{clear();Object.assign(Turn.active(g),{x,y:34});Object.assign(target,{x,y});};
 const pass=(target)=>{
  assert(Turn.target(g,target.id));m.seed=0;
  const fx=Turn.commit(g,g.serial,'pass',target.id);assert(fx);assert.equal(m.owner,target.id);
  assert(Turn.complete(g));
 };
 line(38,23,b);pass(b);assert.equal(g.cleanPassRun,1);
 line(38,44,c);pass(c);assert.equal(g.cleanPassRun,2);
 clear();const saved=JSON.parse(JSON.stringify(g)),op=Turn.opts(saved).find(o=>o.id==='hold');
 assert(op.rhythmBonus>0&&op.rhythmBonus<=.05);assert.equal(Turn.explainOption(saved,op).rhythmBonus,op.rhythmBonus);
 const alternate=structuredClone(saved);Turn.active(alternate).rhythmMove=false;
 const plain=Turn.opts(alternate).find(o=>o.id==='hold');
 assert(Math.abs(op.p-plain.p-op.rhythmBonus)<1e-10);
 assert.deepEqual(Turn.actionEnergy(saved,op),Turn.actionEnergy(alternate,plain));
 const foe=saved.m.players.find(q=>q.team===1&&q.role==='DF'),actor=Turn.active(saved);
 Object.assign(foe,{x:actor.x+3,y:actor.y});
 assert(!Turn.opts(saved).find(o=>o.id==='hold').rhythmBonus);
 Object.assign(foe,{x:93,y:60});
 assert(Turn.commit(saved,saved.serial,'hold'));assert.equal(saved.cleanPassRun,0);
 assert(!saved.m.superUsed[actor.id]);assert.equal(saved.round,3);
});
test('A failed match-end storage write publishes no reward, result, stats or report; retry persists once',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null,fail=false;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const boot=()=>{
  const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){if(fail)throw Error('quota');saved=v}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return x=>vm.runInContext(x,c);
 };
 let r=boot();
 r(`(()=>{League.ensure(s);F.advance(s);const fx=League.available(s),m=Squad.dress(s,F.match(s,rows,22),s.formation,true);
  m.fixture=fx.key;const g=Tactical.create(m);MatchSave.begin(s,g,'league');
  g.round=18;g.phase='show';m.score=[2,1];Tactical.complete(g);save();})()`);
 const before=r('JSON.stringify(s)'),stored=saved;
 fail=true;assert.equal(r('finalizeMatch(s.pendingMatch.g)'),null);
 assert.equal(r('JSON.stringify(s)'),before);assert.equal(saved,stored);
 fail=false;const earned=r('finalizeMatch(s.pendingMatch.g)');assert(earned>=150);
 const result=r('JSON.stringify(s)'),parsed=JSON.parse(result);
 assert.equal(parsed.coins,1000+earned);assert.equal(parsed.played,1);
 assert.equal(parsed.league.results.length,1);assert.equal(parsed.matchReports.length,1);
 assert(parsed.pendingMatch.settled);assert.equal(r('finalizeMatch(s.pendingMatch.g)'),earned);
 r=boot();assert.equal(r('finalizeMatch(s.pendingMatch.g)'),earned);assert.equal(r('JSON.stringify(s)'),result);
});
test('Resume card shows the saved pass, next penalty taker and unfinished settlement without changing match state',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=x=>vm.runInContext(x,c);
 r(`(()=>{const m=Football.match(s,rows,22);m.cupKey='second';m.venue='Арена <Север>';m.weather='снег';const g=Tactical.create(m);MatchSave.begin(s,g,'cup');Tactical.target(g,'P11');})()`);
 const before=r('JSON.stringify(s)'),card=()=>r('matchBanner(s.pendingMatch)');
 assert.match(card(),/пас: Макс Флинт/);assert.match(card(),/match-resume-meta[^>]*>Кубок · Арена &lt;Север&gt; · снег/);assert.equal(r('JSON.stringify(s)'),before);
 r('career()');
 const paused=node('#root').innerHTML;
 assert.match(paused,/class="panel match-resume home-resume"/);
 assert.equal((paused.match(/data-action="resumeMatch"/g)||[]).length,1);
 assert.doesNotMatch(paused,/home-hero|data-action="leagueMatch"/);
 assert.match(paused,/пас: Макс Флинт/);
 assert.equal(r('JSON.stringify(s)'),before);

 r("(()=>{const g=s.pendingMatch.g;g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Tactical.complete(g);Tactical.kickout(g,g.serial,1);})()");
 assert.match(card(),/пенальти [01] : 0/);
 assert(card().includes('Следующий удар: '+r('Tactical.shooter(s.pendingMatch.g).name')));
 r("s.pendingMatch.g.phase='end';s.pendingMatch.g.m.phase='FINISHED'");
 assert.match(card(),/Итог ещё не записан/);assert.match(card(),/Завершить сохранение/);
 r("s.pendingMatch.settled=true");assert.match(card(),/Итог сохранён/);
});
test('Ability catalogue divides active, passive and locked abilities for the selected player',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=x=>vm.runInContext(x,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('nav("team")');tap('openAbilities');
 tap('abilityMode:passive');const html=()=>node('#root').innerHTML;
 assert.match(html(),/data-action="abilityMode:passive" aria-pressed="true"/);
 assert.match(html(),/Ритм I/);assert.match(html(),/Фокус II/);assert.doesNotMatch(html(),/<h2>Комета I<\/h2>/);assert.equal((html().match(/class="ability-entry"/g)||[]).length,14);
 tap('abilityMode:active');assert.doesNotMatch(html(),/<h2>Ритм I<\/h2>/);
 tap('abilityMode:locked');assert.match(html(),/Как открыть/);assert.doesNotMatch(html(),/<h2>Удар дракона<\/h2>/);
 tap('abilityMode:__proto__');assert.equal(r('abilityMode'),'locked');assert.equal(r('psel().id'),'P09');
});
test('Stadium quote counts only remaining league home dates and reports incremental, not gross, payback',()=>{
 const stadium=require('./dist/stadium'),s=setup(),l=L.ensure(s);
 const fixtures=Array.from({length:14},(_,i)=>L.fixture(l,i));
 const snapshot=JSON.stringify(s),q=stadium.upgradeQuote(s,fixtures);
 assert.deepEqual(q,{current:0,level:1,price:850,balance:150,delta:35,homes:7,extraThisSeason:245,homeGamesToCover:25,support:2});
 assert.equal(JSON.stringify(s),snapshot);
 const home=fixtures.find(f=>f.home==='ray'),away=fixtures.find(f=>f.home!=='ray');
 assert.equal(stadium.upgradeQuote(s,[home,home,away]).homes,1);
 assert.equal(stadium.upgradeQuote(s,[]).extraThisSeason,0);
 s.stadiumLevel=3;assert.equal(stadium.upgradeQuote(s,fixtures),null);
});
test('Stadium purchase preview compares guaranteed amounts and storage failure does not consume coins',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null,fail=false;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,setTimeout(){},clearTimeout(){},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){if(fail)throw Error('quota');saved=v}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=x=>vm.runInContext(x,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r('F.travel(s,psel().id,"stad");nav("city")');tap('previewStadium:0');
 assert.match(node('#city-actions').innerHTML,/до \+245 ◈ сверху/);
 const initial=r('JSON.stringify(s)');
 fail=true;tap('confirmStadium:0');assert.equal(r('JSON.stringify(s)'),initial);assert.equal(r('stadiumQuote'),0);
 fail=false;tap('confirmStadium:0');tap('confirmStadium:0');
 assert.equal(JSON.parse(saved).coins,150);assert.equal(JSON.parse(saved).stadiumLevel,1);
});
test('A supporter greeting requires a played home fixture, changes only that player and survives reload once',()=>{
 const s=setup(),a=s.p[8],b=s.p[7];
 F.leagueCityFinish(s,{phase:'FINISHED',fixture:'home-key',opponentName:'Метро',players:[{id:a.id,team:0}],cityFixture:{id:a.id,day:s.day,key:'home-key',kickoff:900,participants:true}});
 assert.equal(F.fanGreeting(s,a.id).reason,'locked');
 s.gateHistory=[{key:'home-key',coins:25,seats:800}];
 assert.equal(F.fanGreeting(s,b.id).reason,'locked');
 assert.equal(F.fanGreeting(s,a.id,1040).reason,'match');
 a.mot=93;
 const unchanged=[s.coins,a.energy,b.mot];
 assert.deepEqual(F.greetFans(s,a.id),{day:1,key:'home-key',start:1020,end:1050,motivation:7});
 assert.deepEqual([s.coins,a.energy,b.mot],unchanged);assert.equal(a.mot,100);
 assert(F.cityAgenda(s,a.id).some(x=>x.id==='fan-greeting'&&x.start===1020));
 const restored=JSON.parse(JSON.stringify(s));assert.equal(F.greetFans(restored,a.id),null);
 F.advance(restored);assert.equal(F.fanGreeting(restored,a.id).reason,'locked');
});
test('Portable career export snapshots the current match and leaves both browser saves intact',()=>{
 let s=setup();L.ensure(s);F.advance(s);
 const g=Turn.create(F.match(s,rows,22));MatchSave.begin(s,g,'friendly');assert(Turn.target(g,'P11'));
 s=MatchSave.createBackup(s);s.coins=901;s.localeName='Атлетик Рэй';
 const original=JSON.stringify(s),out=MatchSave.portableCareer(s,'0.197'),doc=JSON.parse(out.body);
 assert.equal(out.filename,'rising-stars-season-1-day-2.json');assert.equal(doc.format,'rising-stars-career');
 assert.equal(doc.career.coins,901);assert.equal(doc.career.localeName,'Атлетик Рэй');assert.equal(doc.career.pendingMatch.g.target,'P11');
 assert(!doc.career.careerBackup);assert.equal(JSON.stringify(s),original);assert.equal(s.careerBackup.career.coins,1000);
 assert.equal(MatchSave.portableCareer(s,'../bad'),null);
 s.oversized='я'.repeat(2200000);assert.equal(MatchSave.portableCareer(s,'0.197'),null);
});
test('A portable save can be inspected without returning live state, and incompatible snapshots are rejected',()=>{
 const s=setup();L.ensure(s);F.advance(s);
 const g=Turn.create(F.match(s,rows,22));MatchSave.begin(s,g,'friendly');assert(Turn.target(g,'P11'));
 const before=JSON.stringify(s),raw=MatchSave.portableCareer(s,'0.197').body;
 assert.deepEqual(MatchSave.inspectPortable(raw),{release:'0.197',season:1,day:2,coins:1000,match:{phase:'выбор действия',score:[0,0]}});
 assert.equal(JSON.stringify(s),before);
 for(const edit of [q=>q.version=2,q=>q.career.p[1].id=q.career.p[0].id,q=>q.career.coins=-1,
  q=>q.career.pendingMatch.g.m.score=[1,'x'],q=>q.career.pendingMatch.g.phase='broken',
  q=>q.career.careerBackup={},q=>q.career.extra=JSON.parse('{"__proto__":{}}')]){
  const q=JSON.parse(raw);edit(q);assert.equal(MatchSave.inspectPortable(JSON.stringify(q)),null);
 }
 assert.equal(MatchSave.inspectPortable(raw.slice(0,-2)),null);
 assert.equal(MatchSave.inspectPortable('я'.repeat(2200000)),null);
});
test('Checksummed exports detect a parseable accidental edit without rejecting legacy backups',async()=>{
 const subtle=require('node:crypto').webcrypto.subtle,s=setup();
 const original=JSON.stringify(s),a=await MatchSave.sealPortable(s,'0.197',subtle);
 assert(a);
 const info=await MatchSave.checkPortable(a.body,subtle);assert.equal(info.integrity,'verified');assert.equal(info.coins,1000);assert.equal(JSON.stringify(s),original);
 const outer=JSON.parse(a.body),changed=JSON.parse(outer.payload);changed.career.coins=12;
 outer.payload=JSON.stringify(changed);
 assert.equal(await MatchSave.checkPortable(JSON.stringify(outer),subtle),null);
 assert.equal((await MatchSave.checkPortable(MatchSave.portableCareer(s,'0.193').body,subtle)).integrity,'legacy');
 assert.equal(await MatchSave.sealPortable(s,'0.197',null),null);
});
test('Full reset needs both confirmations, preserves preferences, and never erases progress if saving fails',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null,fail=false;
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null},focus(){}});return nodes.get(k)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},localStorage:{getItem:()=>saved,setItem(k,v){if(fail)throw Error('quota');saved=v}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const r=x=>vm.runInContext(x,c),tap=action=>node('#root').handlers.click({target:{closest:()=>({dataset:{action}})}});
 r(`s.day=20;s.coins=321;s.chapterSeen=true;s.records={'P09:aim':100};s.matchReports=[{id:'m1'}];League.ensure(s);s.league.number=3;
 Presentation.setting(s,'volume',50);Presentation.setting(s,'contrast',true);s=MatchSave.createBackup(s);
 MatchSave.begin(s,Tactical.create(F.match(s,rows,22)),'friendly');save();nav('settings');`);
 const memory=r('JSON.stringify(s)'),starting=saved,box=node('#career-reset-accept');
 tap('confirmReset');assert.equal(saved,starting);
 tap('previewReset');assert.match(node('#root').innerHTML,/Удалить всё прохождение/);tap('confirmReset');assert.equal(saved,starting);
 tap('cancelReset');assert.equal(r('resetIntent'),false);assert.equal(saved,starting);
 tap('previewReset');box.checked=true;fail=true;tap('confirmReset');assert.equal(r('JSON.stringify(s)'),memory);assert.equal(saved,starting);assert.match(node('#root').innerHTML,/Прохождение не удалено/);
 fail=false;tap('confirmReset');const after=JSON.parse(saved);
 assert.equal(after.day,1);assert.equal(after.coins,1000);assert.equal(after.played,0);assert.deepEqual(after.records,{});
 for(const k of ['careerBackup','pendingMatch','matchReports','chapterSeen','league'])assert(!Object.hasOwn(after,k));
 assert.equal(after.presentation.volume,50);assert.equal(after.presentation.contrast,true);
 assert.match(node('#root').innerHTML,/Вечер во дворе/);assert.equal(Story.roadStage(after),'first-ball');
 tap('confirmReset');assert.equal(JSON.stringify(JSON.parse(saved)),JSON.stringify(after));
});
test('A stale open tab cannot resurrect progress after a reset saved in another tab',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');let disk=null,reloads=0;
 const boot=()=>{
  const events={},nodes=new Map(),node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},showModal(){this.open=true;this.shows=(this.shows||0)+1},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(n,f){events[n]=f},location:{reload(){reloads++}},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},localStorage:{getItem:()=>disk,setItem(k,v){disk=v}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return Object.assign(x=>vm.runInContext(x,c),{node,events});
 };
 const a=boot();a('s.coins=2550;save()');const oldTab=boot();
 a("nav('settings');act('previewReset');$('#career-reset-accept').checked=true;act('confirmReset')");
 const reset=disk;assert.equal(JSON.parse(reset).coins,1000);assert(JSON.parse(reset).resetStamp);
 assert.equal(a.node('#stale-career').open,undefined);
 oldTab.events.storage({key:'other',newValue:reset});assert.equal(oldTab.node('#stale-career').open,undefined);
 oldTab.events.storage({key:'rising-stars-v1',newValue:reset});
 assert.equal(oldTab.node('#stale-career').open,true);
 let prevented=false;
 oldTab.node('#stale-career').handlers.cancel({preventDefault(){prevented=true}});assert(prevented);
 assert.equal(oldTab('s.coins=5000;save()'),false);assert.equal(disk,reset);
 assert.equal(oldTab.node('#stale-career').shows,1);
 oldTab.node('#stale-career-reload').handlers.click();assert.equal(reloads,1);
 const reopened=boot();assert(reopened("s.coins=1001;save()"));assert.equal(JSON.parse(disk).coins,1001);
});
test('Endurance has three distinct difficulties while a correct hard run can score perfectly',()=>{
 const P=require('./dist/pacedrill');
 for(let seed=0;seed<25;seed++)for(const [level,segment] of [['easy',6000],['normal',5000],['hard',4000]]){
  const g=P.create(seed,false,level);assert.equal(g.segment,segment);assert.equal(P.duration(g),60000);
  if(level==='hard'){assert.equal(g.targets[0],0);assert.notEqual(g.targets[1],g.targets[2]);}
  for(const [i,target] of g.targets.entries())assert(P.choose(g,target,i*segment));
  assert.equal(P.result(g,60000),1);
 }
});
test('Signal hard mode shows similar distractors and does not accept a hidden star or multiple taps',()=>{
 const S=require('./dist/signal'),g=S.create(23,false,'hard'), easy=S.create(23,false,'easy');
 assert.equal(g.cards.length,20);assert.equal(g.cards.filter(x=>x==='Звезда').length,10);assert(g.cards.includes('Искра'));
 assert(easy.interval>g.interval);assert.equal(S.cue(easy,1600),easy.cards[0]);
 const i=g.cards.indexOf('Звезда'),time=i*g.interval;
 assert.equal(S.cue(g,time+949),'Звезда');assert.equal(S.cue(g,time+950),null);
 assert(!S.press(g,time+950));assert(S.press(g,time+949));assert(!S.press(g,time+949));
});
test('The shot quote reflects real defenders on the trajectory and a clear free kick cannot be blocked',()=>{
 const g=Turn.create(F.match(setup(),rows,123)),p=Turn.active(g);
 Object.assign(p,{x:84,y:34,energy:100});
 const backs=g.m.players.filter(x=>x.team===1&&x.role!=='GK');
 for(const q of backs)Object.assign(q,{x:75,y:60});
 const [near,first,second]=backs;
 Object.assign(near,{x:84,y:37});
 const get=()=>Turn.opts(g).find(o=>o.id==='shot');
 assert.equal(get().parts[1],0);
 Object.assign(first,{x:91,y:34});
 const one=get();assert.equal(one.blocker,first.id);assert.equal(one.screenCount,1);
 near.skills.tackle=100;assert.equal(get().parts[1],one.parts[1]);
 Object.assign(second,{x:96,y:34});assert.equal(get().screenCount,2);assert(get().parts[1]>one.parts[1]);
 Object.assign(first,{x:75,y:60});Object.assign(second,{x:75,y:60});
 g.restart={kind:'free',team:0,x:84,y:34};
 const free=Turn.opts(g).filter(o=>o.id.startsWith('free-'));assert.equal(free.length,2);
 for(const o of free){assert.equal(o.parts[1],0);assert.equal(o.screenCount,0);}
});
test('Ten thousand independent full turns per fixture match the shot breakdown, including zero blocked shots on a clear lane',()=>{
 const trials=10000;
 for(const covered of [false,true]){
  const game=Turn.create(F.match(setup(),rows,39)),p=Turn.active(game);
  Object.assign(p,{x:87,y:34,energy:100});
  const opponents=game.m.players.filter(x=>x.team===1&&x.role!=='GK');
  for(const x of opponents)Object.assign(x,{x:74,y:60});
  if(covered)Object.assign(opponents[2],{x:95,y:34});
  const o=Turn.opts(game).find(q=>q.id==='shot'), details=Turn.explainOption(game,o);
  const keys=['гол','мимо','блок','сейв'];
  const probabilities=details.outcomes.map(x=>x[1]);
  assert(Math.abs(probabilities.reduce((a,b)=>a+b)-1)<1e-12);
  const count=[0,0,0,0];let rng=0x187ace24, paired=null;
  for(let i=0;i<trials;i++){
   rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;
   const g=structuredClone(game);g.m.seed=rng>>>0;
   const fx=Turn.commit(g,g.serial,'shot');
   const slot=keys.findIndex(k=>fx.shotResult.startsWith(k));assert(slot>=0);count[slot]++;
   if(slot===2){assert.equal(fx.foe,opponents[2].id);if(!fx.shotResult.includes(' · '))assert.equal(fx.mid.owner,opponents[2].id);}
   if(i===21)paired=g;
  }
  for(const [i,p] of probabilities.entries())assert(Math.abs(count[i]/trials-p)<=Math.max(.015,3*Math.sqrt(p*(1-p)/trials)),JSON.stringify({covered,kind:keys[i],count:count[i],p}));
  if(!covered)assert.equal(count[2],0);
  assert(covered===false||count.every(c=>c>0),JSON.stringify(count));
  const other=structuredClone(paired);
  other.fx.elapsed=other.fx.duration;assert(Turn.complete(other));assert(Turn.complete(paired));
  assert.deepEqual(paired,other);
 }
});
test('Aiming at either free-kick corner previews the exact endpoint and never commits a move',()=>{
 const {g,p}=freeNear(81);
 const other=g.m.players.filter(q=>q.team===1&&q.role!=='GK');
 for(const q of other)Object.assign(q,{x:79,y:57});
 Object.assign(other[1],{x:95,y:29.8});
 const action=Turn.opts(g).find(o=>o.id==='free-near'), before=JSON.stringify(g);
 const near=Turn.shotLane(g,'free-near'),far=Turn.shotLane(g,'free-far');
 assert.equal(near.to.y,action.goalY);assert.notEqual(near.to.y,far.to.y);
 assert.deepEqual(near.blockers.map(x=>x.id),[other[1].id]);assert.equal(far.blockers.length,0);
 assert.equal(near.chance,action.p);assert.equal(Turn.shotLane(g,'pass'),null);
 assert.equal(JSON.stringify(g),before);
 const id=Turn.opts(g).find(q=>q.to)?.to;
 if(id)assert(Turn.target(g,id));
 const chosen=g.target;Turn.shotLane(g,'free-near');assert.equal(g.target,chosen);
 assert.equal(g.round,0);
});
test('Luna’s concert continues the rehearsal only for the same hero, with fixed calendar time and one lasting decision',()=>{
 const s=setup(),a=s.p[8],b=s.p[9],id=a.id;
 assert.equal(F.lunaConcert(s,id).reason,'locked');
 s.lunaRehearsals={[id]:{day:s.day,start:720,end:780}};
 assert.equal(F.lunaConcert(s,id).reason,'tomorrow');F.advance(s);
 assert.equal(F.lunaConcert(s,id).reason,'location');assert.equal(F.lunaConcert(s,b.id).reason,'locked');
 assert(F.travel(s,id,'cinema'));assert.equal(F.lunaConcert(s,id,1080).reason,'match');
 s.exhibits={[id]:{day:s.day,seen:false}};
 assert(F.waitCity(s,id,'cinema')||F.cityMinute(s,id)>=480);
 const late=structuredClone(s);late.cityTimes[id]=1110;
 assert.equal(F.lunaConcert(late,id).reason,'exhibit');
 const before=JSON.stringify(s);assert.equal(F.attendLunaConcert(s,id,'invalid'),null);assert.equal(JSON.stringify(s),before);
 const copy=structuredClone(s);
 const q=F.attendLunaConcert(s,id,'quiet'),r=F.attendLunaConcert(copy,id,'pulse');
 assert.equal(q.start,1020);assert.equal(q.end,1065);assert.equal(q.effects.focus,5);assert.equal(r.effects.focus,0);
 assert.equal(s.coins,copy.coins);assert.equal(F.cityMinute(s,id),1065);assert.equal(F.cityMinute(s,b.id),480);
 const saved=JSON.parse(JSON.stringify(s));assert.equal(F.lunaConcert(saved,id).reason,'done');
 assert(F.cityAgenda(saved,id).some(x=>x.id==='luna-concert'&&x.start===1020&&x.end===1065));
 assert.equal(F.attendLunaConcert(saved,id,'pulse'),null);
});
test('Phoenix is earned at level eight and can only bend into the open corner opposite the keeper',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 p.matchXp=699;s.records[id+':powerlab:hard']=100;assert(!F.canPhoenix(s,p));
 p.matchXp=700;s.records[id+':powerlab:hard']=79;assert(!F.canPhoenix(s,p));
 s.records[id+':powerlab:hard']=80;assert(F.canPhoenix(s,p));
 const g=Turn.create(Squad.dress(s,F.match(s,rows,247)),{energyRules:2}),a=Turn.active(g);
 Object.assign(a,{x:83,y:34,energy:100,spent:0});
 const [keeper,...backs]=g.m.players.filter(q=>q.team===1).sort((a,b)=>(a.role==='GK'?-1:0)-(b.role==='GK'?-1:0));
 for(const q of backs)Object.assign(q,{x:75,y:53});
 keeper.y=34;
 const shot=()=>Turn.opts(g).find(q=>q.id==='phoenix');
 assert(!shot());keeper.y=38;assert.equal(shot().goalY,31);assert.equal(Turn.shotLane(g,'phoenix').to.y,31);
 Object.assign(backs[1],{x:95,y:32});assert(!shot());Object.assign(backs[1],{x:75,y:53});
 keeper.y=30;assert.equal(shot().goalY,37);
 const o=shot(),cost=Turn.actionEnergy(g,o).actor;
 assert.equal(o.parts[1],0);assert(cost>0&&cost<16);
 const fx=Turn.commit(g,g.serial,'phoenix');assert(fx.special);assert.equal(fx.move,'phoenix');
 assert.equal(a.spent,cost);assert(g.m.superUsed[id]);assert.equal(g.round,1);
 assert.equal(Turn.commit(g,g.serial-1,'phoenix'),false);
});
test('Vortex needs a trained striker, a deliberate lateral lane and no second defender',()=>{
 const s=setup(),p=s.p[8],id=p.id;
 p.matchXp=499;s.records[id+':dribble:hard']=100;assert(!F.canVortex(s,p));
 p.matchXp=500;s.records[id+':dribble:hard']=79;s.records[id+':dribble:easy']=100;assert(!F.canVortex(s,p));
 s.records[id+':dribble:normal']=80;assert(F.canVortex(s,p));
 const g=Turn.create(Squad.dress(s,F.match(s,rows,31)),{energyRules:2}),a=Turn.active(g);
 Object.assign(a,{x:65,y:34,energy:100,spent:0});
 const foes=g.m.players.filter(q=>q.team===1&&q.role!=='GK');for(const q of foes)Object.assign(q,{x:85,y:63});
 const [one,two]=foes;Object.assign(one,{x:69,y:32});
 const get=()=>Turn.opts(g).find(q=>q.id==='vortex');
 assert(!get());assert(Turn.plan(g,71,29));assert(!get());assert(Turn.plan(g,71,40));
 const open=get();assert(open);assert.equal(open.superCost,9);
 Object.assign(two,{x:70,y:40});assert(!get());Object.assign(two,{x:85,y:63});
 const expected=Turn.actionEnergy(g,open).actor, x=a.x, y=a.y, fx=Turn.commit(g,g.serial,'vortex');
 assert(fx.special);assert.equal(fx.move,'vortex');assert.equal(g.round,1);assert.equal(a.spent,expected);assert(g.m.superUsed[id]);
 assert.equal(Turn.commit(g,g.serial-1,'vortex'),false);
 if(fx.mid.owner===id){assert.equal(fx.mid.p[id].x,open.dst.x);assert.equal(fx.mid.p[id].y,open.dst.y);}
 else {assert.equal(fx.mid.owner,one.id);assert.equal(fx.mid.p[id].x,x);assert.equal(fx.mid.p[id].y,y);}
});
test('Read Play hard mode changes decision options while retaining usable descriptions and one best answer',()=>{
 const easy=ReadPlay.create(19,false,'easy'), hard=ReadPlay.create(19,false,'hard'),normal=ReadPlay.create(19);
 for(let i=0;i<5;i++){
  const a=ReadPlay.current(easy),b=ReadPlay.current(hard),c=ReadPlay.current(normal);
  assert.equal(a.title,b.title);assert.notEqual(b.brief,c.brief);assert(a.hint);assert.equal(b.hint,null);
  assert.equal(a.choices.length,3);assert.equal(b.choices.length,4);assert.equal(b.choices.filter(x=>x[2]===100).length,1);
  for(const [g,q] of [[easy,a],[hard,b],[normal,c]]){assert(ReadPlay.choose(g,q.choices.find(x=>x[2]===100)[0]));assert(ReadPlay.next(g));}
 }
 assert.equal(ReadPlay.score(hard),1);
});
test('Guardian learned catch redirects a close attempt to the advertised safe defender, not to the keeper',()=>{
 const s=setup(),p=s.p[0],id=p.id;
 p.matchXp=699;s.records[id+':catchlab:hard']=100;assert(!F.canKeeperGuard(s,p));
 p.matchXp=700;s.records[id+':catchlab:hard']=79;assert(!F.canKeeperGuard(s,p));
 s.records[id+':catchlab:hard']=80;assert(F.canKeeperGuard(s,p));
 const m=Squad.dress(s,F.match(s,rows,247)),g=Turn.create(m,{energyRules:2});
 const goalie=F.get(m,id),enemy=m.players.find(q=>q.team===1&&q.role==='FW'),def=m.players.find(q=>q.team===0&&q.role==='DF');
 for(const q of m.players)Object.assign(q,{x:40,y:61});
 Object.assign(goalie,{x:4,y:34,energy:100});Object.assign(enemy,{x:9,y:34});Object.assign(def,{x:9,y:42});
 m.owner=enemy.id;m.control=goalie.id;g.active=goalie.id;
 const get=()=>Turn.opts(g).find(q=>q.id==='keeperguard');
 const op=get();assert(op);assert.equal(op.clearTo,def.id);assert.equal(op.superCost,11);
 assert.deepEqual(Turn.explainOption(g,op),{type:'keeper-outlet',to:def.name,chance:op.p});
 const second=m.players.find(q=>q.team===1&&q.id!==enemy.id);Object.assign(second,{x:11,y:43});assert(!get());Object.assign(second,{x:40,y:61});
 const rng=seed=>((Math.imul(seed,1664525)+1013904233)>>>0)/4294967296;
 let seed=0;while(rng(seed)>=op.p)seed=(seed+1001)>>>0;
 m.seed=seed;
 const cost=Turn.actionEnergy(g,op).actor,fx=Turn.commit(g,g.serial,'keeperguard');
 assert(fx.special);assert.equal(fx.mid.owner,def.id);assert(m.superUsed[id]);assert.equal(goalie.spent,cost);
 assert.equal(m.playerStats[id].saves,1);assert.equal(g.round,1);
});
test('Pair Drill rejects the convincing first run on hard, allows a deliberate pause and flips sender by seed',()=>{
 const D=require('./dist/pairdrill'),g=D.create(29,false,'hard'), easy=D.create(29,false,'easy');
 assert.equal(D.current(easy).cue,1);assert(D.current(g).swapped);
 while(!D.current(g).feint)assert(D.choose(g,'wait'));
 assert(D.choose(g,'pass'));assert.equal(g.score[0],0);
 assert(D.next(g));assert(!D.current(g).swapped);
 while(!D.current(g).open)assert(D.choose(g,'wait'));
 assert(D.choose(g,'pass'));assert.equal(g.score[1],1);
});
test('A storm stops only an eligible official fixture, retains its exact positions, and resumes once after reload',()=>{
 const MatchReport=require('./dist/matchreport');
 const s=setup(),m=F.match({...s,weather:'гроза'},rows,124);m.official=true;
 const g=Turn.create(m,{weatherRules:1});
 assert([4,5,6].includes(g.stormRound));assert.equal(Turn.create(F.match(s,rows,124),{weatherRules:1}).stormRound,undefined);
 assert.equal(Turn.create(structuredClone(m)).stormRound,undefined);
 while(g.phase==='choose'){
  assert(Turn.commit(g,g.serial,Turn.opts(g).at(-1).id));assert(Turn.complete(g));
  assert(g.round<=6);
 }
 assert.equal(g.phase,'storm');assert.equal(g.m.phase,'WEATHER_HOLD');assert.equal(Turn.opts(g).length,0);
 assert.equal(Turn.commit(g,g.serial,'hold'),false);
 const p=MatchSave.begin(s,g,'league');assert(p);
 const reopened=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert.equal(reopened.phase,'storm');
 const observed=x=>({serial:x.serial,round:x.round,seed:x.m.seed,ball:x.m.ball,score:x.m.score,team:x.m.players.map(p=>[p.id,p.x,p.y,p.spent])});
 const state=structuredClone(observed(reopened));
 assert(Turn.resumeStorm(reopened));assert.deepEqual(observed(reopened),state);
 assert.equal(reopened.phase,'choose');assert(!Turn.resumeStorm(reopened));
 assert.equal(reopened.m.stormDelay.minute,reopened.round*5);
 reopened.phase='end';reopened.m.phase='FINISHED';
 const report=MatchReport.record(s,reopened,'league');assert.deepEqual(report.stormDelay,{round:reopened.round,minute:reopened.round*5});
 assert(!MatchReport.record(s,reopened,'league'));
 const clear=structuredClone(reopened);clear.m.matchId+=':clear';clear.m.weather='солнце';
 assert(!Object.hasOwn(MatchReport.record(s,clear,'league'),'stormDelay'));
});
test('Weather effects stay behind the pitch markers and can be switched off without advancing the turn',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8'),P=require('./dist/presentation'),s=setup();
 assert.equal(P.read(s).weatherFX,true);assert(!P.setting(s,'weatherFX','off'));
 assert.match(source,/data-turn="matchWeather" aria-pressed=/);
 const first=source.indexOf('function paint(ambient=false)'),last=source.indexOf('function buttonText(',first),paint=source.slice(first,last);
 assert(paint.indexOf('weather(c,p)')<paint.indexOf('if(guide)'));assert(paint.indexOf('weather(c,p)')<paint.indexOf('sprite(c,p,x'));
 const g={phase:'choose',serial:5,round:4,target:'P07',m:{seed:6,weather:'гроза'},plan:{x:4,y:3},camera:{view:'zoom',zone:'attack'}}, before=JSON.stringify(g),seen=[];
 const R={g,manual:true,panel:{querySelector:()=>({focus:()=>seen.push('focus')})},opts:{presentation:P.read(s),setPresentation:(k,v)=>{P.setting(s,k,v);return P.read(s);}}};
 const box=vm.createContext({R,dimensions:()=>seen.push('dimensions'),ui:()=>seen.push('ui'),paint:()=>seen.push('paint')});
 vm.runInContext(source.slice(source.indexOf('function action(value){'),source.indexOf('function syncCameraControls'))+';action("matchWeather");',box);
 assert.equal(JSON.stringify(g),before);assert.equal(P.read(JSON.parse(JSON.stringify(s))).weatherFX,false);
 assert.deepEqual(seen,['ui','paint','focus']);
});
test('Rain is one psychological event on match copies: Kai benefits, Alex does not, and reload never doubles either',()=>{
 const s=setup();s.weather='дождь';
 const before=JSON.stringify(s),kai=s.p[0],alex=s.p[8];
 assert.equal(F.weatherPreview(kai,'дождь').disposition,'preferred');
 assert.equal(F.weatherPreview(alex,'дождь').disposition,'disliked');
 for(let i=0;i<2;i++){F.weatherPreview(kai,'дождь');F.weatherPreview(alex,'дождь');}
 assert.equal(JSON.stringify(s),before);
 const make=()=>Turn.create(F.match(s,rows,31),{weatherRules:1}),g=make();
 const wet=F.get(g.m,kai.id),cold=F.get(g.m,alex.id);
 assert.equal(wet.focus,kai.focus+4);assert.equal(cold.focus,alex.focus-8);
 assert.equal(wet.stress,kai.stress-4);assert.equal(cold.stress,alex.stress+10);
 assert.deepEqual(wet.skills,kai.skills);assert.deepEqual(cold.skills,alex.skills);
 assert.equal(F.skillFactors(wet,'save',g.m.weather).weather,1);assert.equal(F.skillFactors(cold,'shot',g.m.weather).weather,1);
 assert(F.skill(wet,'save',g.m.weather)>F.skill(kai,'save',null));
 assert(F.skill(cold,'shot',g.m.weather)<F.skill(alex,'shot',null));
 assert.equal(F.skill(wet,'save',g.m.weather),F.skill(kai,'save',g.m.weather));
 assert.equal(F.skill(cold,'shot',g.m.weather),F.skill(alex,'shot',g.m.weather));
 const plain=make(),temp=structuredClone(s),P=require('./dist/presentation');P.setting(temp,'weatherFX',false);
 const dark=Turn.create(F.match(temp,rows,31),{weatherRules:1});
 assert.deepEqual(Turn.opts(plain),Turn.opts(dark));
 const pass=Turn.opts(plain).find(q=>q.id==='hold');
 assert.deepEqual(Turn.commit(plain,plain.serial,pass.id),Turn.commit(dark,dark.serial,pass.id));
 assert(MatchSave.begin(s,g,'league'));const again=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert(!F.matchWeatherMind(again.m));assert.deepEqual(again,g);
});
test('Footballer state labels track exact thresholds and three consecutive low-motivation days without stacking skill effects',()=>{
 const s=setup(),p=s.p[8],state=q=>F.playingStates(q).map(x=>x.id);
 assert.deepEqual(state({...p,mot:85,conf:85,stress:75,focus:45,energy:25}),['courage','anxious','exhausted']);
 assert.deepEqual(state({...p,mot:84,conf:85,stress:74,focus:45,energy:26}),[]);
 assert.equal(F.recoveryNeed({...p,energy:25}).place,'home');
 for(let i=1;i<=3;i++){p.mot=22;F.advance(s);p.mot=29;assert.equal(state(p).includes('low-drive'),i===3);}
 const copy=JSON.parse(JSON.stringify(s)),a=copy.p[8],plain={...a,lowDriveDays:0};
 assert(state(a).includes('low-drive'));assert.equal(F.skill(a,'shot',null),F.skill(plain,'shot',null));
 assert(!state({...a,mot:31}).includes('low-drive'));
 assert.equal(F.playingStates({...a,energy:40},null,15).some(x=>x.id==='exhausted'),true);
 a.mot=40;F.advance(copy);assert.equal(a.lowDriveDays,0);
});
test('A missed high-probability open shot changes confidence once, unlike a difficult shot or a keeper save',()=>{
 const s=setup();s.weather='солнце';
 const id=s.p[8].id;
 const make=(x,official=true)=>{
  const m=F.match(s,rows,22),g=Turn.create(m),p=Turn.active(g);m.official=official;
  Object.assign(p,{x,y:34,focus:97,energy:100});p.skills.shot=99;p.skills.hold=93;
  for(const z of m.players)if(z.team===1&&z.role!=='GK')Object.assign(z,{x:65,y:65});
  const k=m.players.find(z=>z.team===1&&z.role==='GK');k.skills.save=55;
  return {g,m,p,k};
 };
 const missSeed=1967;
 const {g,m,p}=make(98),before=p.conf;
 const op=Turn.opts(g).find(q=>q.id==='shot');assert(op.p>=.60);
 m.seed=missSeed;assert.match(Turn.commit(g,g.serial,'shot').shotResult,/^мимо/);
 assert.equal(p.conf,before-5);assert.equal(p.missMind.stress,5);
 const again=make(98);again.p.missMind=structuredClone(p.missMind);again.m.seed=missSeed;
 Turn.commit(again.g,again.g.serial,'shot');assert.equal(again.p.conf,before);
 const tough=make(67);tough.p.skills.shot=52;tough.k.skills.save=80;assert(Turn.opts(tough.g).find(q=>q.id==='shot').p<.60);
 tough.m.seed=missSeed;Turn.commit(tough.g,tough.g.serial,'shot');assert(!tough.p.missMind);
 const friendly=make(98,false);friendly.m.seed=missSeed;Turn.commit(friendly.g,friendly.g.serial,'shot');assert(!friendly.p.missMind);
 const saved=make(98),draw=seed=>((Math.imul(seed,1664525)+1013904233)>>>0);
 const parts=Turn.opts(saved.g).find(q=>q.id==='shot').parts;
 const saveSeed=Array.from({length:2000},(_,i)=>i*31).find(seed=>draw(seed)/4294967296<parts[0]&&draw(draw(seed))/4294967296<parts[2]);
 assert(Number.isInteger(saveSeed));saved.m.seed=saveSeed;
 assert.match(Turn.commit(saved.g,saved.g.serial,'shot').shotResult,/^сейв/);assert(!saved.p.missMind);
 const matchReport=require('./dist/matchreport');g.phase='end';m.phase='FINISHED';
 assert.equal(matchReport.record(s,g,'league').missMind[0].lost,5);
 const original=F.get({players:s.p},id).conf;F.matchCondition(s,m,0);assert.equal(s.p[8].conf,original+1-5);
});
test('Home recovery duration trades calendar time for energy without crossing a fixture or charging coins',()=>{
 const s=setup(),a=s.p[8],b=s.p[9],id=a.id;
 a.energy=8;a.stress=60;const original=JSON.stringify(s);
 const choices=['short','nap','long','sleep'].map(x=>F.homeRestOffer(s,id,x));
 assert.deepEqual(choices.map(q=>q.to-q.from),[60,120,240,480]);
 assert.deepEqual(choices.map(q=>q.effects.energy),[30,42,56,75]);assert.equal(JSON.stringify(s),original);
 assert.equal(F.homeRestOffer(s,id,'sleep',960).reason,'match');
 assert.equal(F.takeHomeRest(s,id,'sleep',960),null);assert.equal(JSON.stringify(s),original);
 const record=F.takeHomeRest(s,id,'nap',900);assert.equal(record.end,600);assert.equal(a.energy,50);assert.equal(a.stress,42);assert.equal(s.coins,1000);
 assert.equal(F.cityMinute(s,b.id),480);assert.equal(F.takeHomeRest(s,id,'short'),null);assert(!F.visit(s,id,'home'));
 const saved=JSON.parse(JSON.stringify(s));assert(F.cityAgenda(saved,id).some(x=>x.id==='home-rest'&&x.end===600));
 F.advance(saved);assert.equal(F.homeRestOffer(saved,id,'short').reason,'ready');
});
test('Wet and snowy turf changes the previewed rolling pass, the reception and the saved match consistently',()=>{
 const make=(w,seed,groundRoll=1)=>{
  const g=Turn.create(F.match({...setup(),weather:w},rows,seed),{short:true,groundRoll});
  const a=Turn.active(g),b=F.get(g.m,'P10');Object.assign(a,{x:55,y:26});Object.assign(b,{x:62,y:28});
  Object.assign(g.m.ball,{x:55,y:26});for(const foe of g.m.players.filter(p=>p.team===1))Object.assign(foe,{x:90,y:55});
  assert(Turn.target(g,b.id));return g;
 };
 const clear=Turn.receivingPreview(make('солнце',1)),rain=Turn.receivingPreview(make('дождь',1)),snow=Turn.receivingPreview(make('снег',1));
 assert(rain.metres>clear.metres&&clear.metres>snow.metres);
 assert.equal(Turn.receivingPreview(make('дождь',1,0)).metres,clear.metres);
 for(const w of ['солнце','дождь','снег']){
  let success=false;
  for(let seed=1;seed<100&&!success;seed++){
   const s=setup();assert(MatchSave.begin(s,make(w,seed),'short'));
   const g=MatchSave.read(JSON.parse(JSON.stringify(s))).g;assert.equal(g.groundRoll,1);
   const p=Turn.receivingPreview(g);
   assert(Turn.commit(g,g.serial,'through',p.id));
   if(g.fx.mid.owner!==p.id)continue;
   assert.deepEqual(g.fx.mid.ball,p.landing);success=true;
  }
  assert(success,w);
 }
});
test('Weather fields use seven distinct visible layers without overlapping markers or rebuilding on each turn',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8');
 const colors=[];
 const c={fillRect(){colors.push(this.fillStyle)},stroke(){colors.push(this.strokeStyle)},beginPath(){},moveTo(){},lineTo(){},createLinearGradient(){return {addColorStop:(i,x)=>colors.push(x)}}};
 const R={m:{weather:'солнце'},opts:{presentation:{reduce:true}},g:{fx:{elapsed:0}}};
 const box={R,c,p:{w:360,h:400},path:(_c,_p,pts,fill,stroke)=>colors.push([pts.length,fill,stroke]),color:colors};
 const code=src.slice(src.indexOf('const polyRect='),src.indexOf('function arcWorld'))+
  src.slice(src.indexOf('function seeded('),src.indexOf('function stadium('))+
  src.slice(src.indexOf('function weather(c,'),src.indexOf('function tag('));
 vm.runInNewContext(code+';globalThis.draw=()=>{groundWeather(c,p,R.m.weather);weather(c,p);}',box);
 const seen=Object.keys(F.weather).map(w=>{R.m.weather=w;colors.length=0;box.draw();return JSON.stringify(colors);});
 assert.equal(new Set(seen).size,7);assert.equal(seen[0],'[]');
 assert.match(src,/groundWeather\(c,p,R.m.weather\);\s+const white=/);
 assert.match(src,/else R.bg=null;ui\(\);paint\(\)/);
});
test('The opponent in a new match pays the same heat multiplier and loses long-range accuracy in fog',()=>{
 const make=(weather,x=20,energy=92,fair=1)=>{
  const m=F.match({...setup(),weather},rows,122);
  for(const p of m.players)Object.assign(p,{like:'ветер',dislike:'снег'});
  const g=Turn.create(m,{energyRules:2,weatherFair:fair});
  for(const p of g.m.players)if(p.team===0&&p.role!=='GK')Object.assign(p,{x:40,y:58});
  const rival=g.m.players.find(q=>q.team===1&&q.role==='FW');
  Object.assign(rival,{x,y:34,energy});g.m.owner=rival.id;Object.assign(g.m.ball,{x,y:34});
  const fx=Turn.commit(g,g.serial,'cover');assert(fx);
  return {rival,reply:fx.rival,game:g};
 };
 const sun=make('солнце'),heat=make('жара'),fog=make('туман');
 assert([sun,heat,fog].every(q=>q.reply.label==='Удар соперника'));
 assert(sun.rival.spent>0);assert(Math.abs(heat.rival.spent/sun.rival.spent-1.35)<1e-10);
 assert(fog.reply.p<sun.reply.p);assert.equal(make('туман',10).reply.p,make('солнце',10).reply.p);
 assert.notEqual(make('жара',20,1).reply.label,'Удар соперника');
 const legacy=make('жара',20,1,0);assert.equal(legacy.reply.label,'Удар соперника');assert.equal(legacy.rival.spent,0);
 const s=setup();assert(MatchSave.begin(s,heat.game,'friendly'));
 const saved=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
 assert.equal(saved.weatherFair,1);assert.equal(F.get(saved.m,heat.rival.id).spent,heat.rival.spent);
});
test('Without the ball, both teams cover less ground on soft, snowy turf',()=>{
 const shot=w=>{
  const g=Turn.create(F.match({...setup(),weather:w},rows,124),{weatherFair:1});g.m.surface='garden';
  const a=Turn.active(g);Object.assign(a,{x:60,y:34});Object.assign(g.m.ball,{x:60,y:34});
  const q=Turn.commit(g,g.serial,'hold');assert(q&&!g.restart);
  return [g.fx.mid,g.fx.end,g];
 };
 const [dm,de,dg]=shot('солнце'),[sm,se,sg]=shot('снег');
 for(const team of [0,1]){
  const dist=(q,a,b)=>Math.hypot(a.p[q.id].x-b.p[q.id].x,a.p[q.id].y-b.p[q.id].y);
  const candidates=dg.m.players.filter(q=>q.team===team&&q.role!=='GK'&&q.id!==de.owner&&q.id!==se.owner&&q.id!==dg.fx.actor&&q.id!==sg.fx.actor);
  assert(candidates.some(q=>dist(q,dm,de)>dist(q,sm,se)+.25),team);
 }
});
test('Wind flight pins direction and marks the real reception for long balls without moving short passes',()=>{
 const make=(seed,options={windFlight:1},y=28)=>{
  const g=Turn.create(F.match({...setup(),weather:'ветер'},rows,seed),{short:true,...options});
  const a=Turn.active(g),b=F.get(g.m,'P10');
  Object.assign(a,{x:45,y:26});Object.assign(b,{x:66,y});Object.assign(g.m.ball,{x:45,y:26});
  for(const z of g.m.players)if(z.team===1)Object.assign(z,{x:93,y:55});
  assert(Turn.target(g,b.id));return g;
 };
 const g=make(1),reverse=make(65537),op=(q,id)=>Turn.opts(q).find(x=>x.id===id);
 const first=Turn.windPreview(g),second=Turn.windPreview(reverse);
 assert(first.landing.y<first.from.y&&second.landing.y>second.from.y);
 assert.equal(first.landing.x,first.from.x);assert.equal(op(g,'pass').landing,undefined);
 assert.equal(Turn.windPreview(make(1,{})),null);assert.equal(Turn.windPreview(make(1,{windFlight:1},.9)).landing.y,.8);
 assert.deepEqual(Turn.windPreview(JSON.parse(JSON.stringify(g))),first);
 const old=JSON.stringify(g),o=op(g,'loft');assert.deepEqual(o.landing,first.landing);assert.equal(JSON.stringify(g),old);
 let pass=false;
 for(let seed=1;seed<150&&!pass;seed++){
  const q=make(seed),spot=Turn.windPreview(q),a=Turn.commit(q,q.serial,'loft','P10');
  assert(a);
  if(a.mid.owner!=='P10')continue;
  assert.deepEqual(a.mid.ball,spot.landing);assert.equal(q.round,1);pass=true;
 }
 assert(pass);
});
test('Weather audio has distinct short cues, no autoplay in a hidden tab, and cancels a late resume',async()=>{
 const vm=require('node:vm'),created=[],scheduled=[],doc={hidden:false};let blocked=false,release;
 class Audio {
  constructor(){this.currentTime=1;this.sampleRate=8000;this.state='suspended';created.push(this);}
  resume(){return blocked?new Promise(r=>release=()=>{this.state='running';r()}):Promise.resolve().then(()=>{this.state='running';});}
  createBuffer(_n,size,rate){const d=new Float32Array(size);return {size,rate,getChannelData:()=>d};}
  createBufferSource(){const box={connect(){},disconnect(){box.disconnected=true},start(t){box.time=t;scheduled.push(box)},stop(t){box.stopped=t??true}};return box;}
  createBiquadFilter(){return {frequency:{},connect(){},disconnect(){}};}
  createGain(){return {connect(){},disconnect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}};}
 }
 const box=vm.createContext({document:doc,AudioContext:Audio});
 vm.runInContext(fs.readFileSync('dist/presentation.js','utf8'),box);
 const P=box.Presentation;
 assert(!P.playWeather('дождь',0));assert(!P.playWeather('солнце',100));assert.equal(created.length,0);
 doc.hidden=true;assert(!P.playWeather('дождь',100));assert.equal(created.length,0);
 doc.hidden=false;blocked=true;assert(P.playWeather('дождь',25));P.stopWeather();release();await Promise.resolve();assert.equal(scheduled.length,0);
 for(const w of ['дождь','гроза','ветер'])assert(P.playWeather(w,25));
 assert.deepEqual(scheduled.map(x=>Math.round(x.buffer.size/x.buffer.rate*100)),[66,90,78]);
 assert(scheduled.every(x=>x.buffer.getChannelData(0).some(v=>v!==0)));
 assert(scheduled.slice(0,2).every(x=>x.disconnected));P.stopWeather();assert.equal(scheduled.at(-1).stopped,true);
 const src=fs.readFileSync('dist/turnview.js','utf8');
 assert.match(src,/if\(R\.opts\.storeDecision&&R\.opts\.storeDecision\(next\)!==true\)\{R\.playError=true;ui\(\);return;\}[\s\S]*?stopAmbient\(\);[\s\S]*?Presentation\.playWeather\(m\.weather,volume\)/);
});
test('Fog range indicator matches the exact passing penalty and leaves decisions untouched',()=>{
 const make=(weather,d,restart)=>{
  const g=Turn.create(F.match({...setup(),weather},rows,122),{weatherFair:1});
  for(const z of g.m.players)Object.assign(z,{like:'ветер',dislike:'снег'});
  const a=Turn.active(g),b=F.get(g.m,'P10');
  Object.assign(a,{x:40,y:20});Object.assign(b,{x:40+d,y:20});
  Object.assign(g.m.ball,{x:40,y:20});
  for(const z of g.m.players)if(z.team===1)Object.assign(z,{x:97,y:50});
  if(restart)g.restart={kind:restart,team:0,point:{x:40,y:20}};
  assert(Turn.target(g,b.id));return g;
 };
 for(const [d,lower] of [[15,false],[20,false],[25,true]]){
  for(const [action,restart] of [['pass',null],['restart-short','goalkick']]){
   const sun=make('солнце',d,restart),fog=make('туман',d,restart),before=JSON.stringify(fog);
   const v=Turn.fogView(fog);assert.equal(v.passRange,20);assert.equal(v.shotRange,14);assert.equal(v.outside,lower);
   assert.equal(Turn.fogView(sun),null);const chance=g=>Turn.opts(g).find(o=>o.id===action).p;
   assert(lower?chance(fog)<chance(sun):chance(fog)===chance(sun));
   assert.equal(JSON.stringify(fog),before);
  }
 }
});
test('Replay animates strides and airborne passes without changing the saved action or ground coordinates',()=>{
 const P=require('./dist/pitch'),g=Turn.create(F.match(setup(),rows,11),{short:true});
 const a=Turn.active(g),b=F.get(g.m,'P10');
 Object.assign(a,{x:45,y:20});Object.assign(b,{x:70,y:20});Object.assign(g.m.ball,{x:45,y:20});
 for(const q of g.m.players)if(q.team===1)Object.assign(q,{x:97,y:54});
 assert(Turn.target(g,b.id));assert(Turn.commit(g,g.serial,'loft','P10'));
 assert.deepEqual(P.replayFrame(g.fx).p,g.fx.before.p);
 const frame={...g.fx,elapsed:g.fx.duration*.25},frozen=JSON.stringify(frame);
 const full=P.replayFrame(frame),brief=P.replayFrame(frame,{brief:true});
 assert(full.lift>0&&full.trail);assert(!brief.lift&&!brief.trail);assert.deepEqual(full.ball,brief.ball);
 assert.equal(JSON.stringify(frame),frozen);assert.deepEqual(P.replayFrame({...frame,elapsed:frame.duration}).p,g.fx.end.p);
 const run=Turn.create(F.match(setup(),rows,913),{short:true});for(const foe of run.m.players)if(foe.team===1)Object.assign(foe,{x:86,y:56});assert(Turn.plan(run,65,41));assert(Turn.commit(run,run.serial,'run'));
 const moving=P.replayFrame({...run.fx,elapsed:run.fx.duration*.28});
 assert(moving.gait[run.fx.actor]);assert(Object.keys(P.replayFrame({...run.fx,elapsed:0}).gait).length===0);
});
test('Replay does not shoot the ball back across the field after a goal',()=>{
 const P=require('./dist/pitch');
 const snap=(x,score)=>({p:{P09:{x,y:34}},ball:{x,y:34},who:'P09',owner:'P09',score});
 const f={before:snap(84,[0,0]),mid:snap(105,[1,0]),end:snap(53,[1,0]),duration:1,elapsed:0,shotResult:'гол',move:'shot'};
 assert.equal(P.replayFrame({...f,elapsed:.75}).ball.x,105);
 assert.equal(P.replayFrame({...f,elapsed:.92}).ball.x,53);
 const away={before:snap(20,[0,0]),mid:snap(20,[0,0]),end:snap(52,[0,1]),duration:1,elapsed:0,replyGoal:{x:0,y:34},rival:{label:'Удар соперника'}};
 assert(P.replayFrame({...away,elapsed:.7}).ball.x<20);
 assert.equal(P.replayFrame({...away,elapsed:.85}).ball.x,0);
 assert.deepEqual(P.replayFrame({...away,elapsed:.85}).score,[0,1]);
 assert.equal(P.replayFrame({...away,elapsed:.93}).ball.x,52);
});
test('Shot replays show the actual block and save contact, with separate poses and no early release',()=>{
 const P=require('./dist/pitch'),found={};
 for(let seed=1;seed<500&&!(found.block&&found.save);seed++){
  const g=Turn.create(F.match({...setup(),weather:'солнце'},rows,seed)),a=Turn.active(g);
  Object.assign(a,{x:86,y:34});Object.assign(g.m.ball,{x:86,y:34});
  const targets=g.m.players.filter(p=>p.team===1&&p.role!=='GK');
  for(const z of targets)Object.assign(z,{x:95,y:56});
  Object.assign(targets[0],{x:97,y:34});
  const f=Turn.commit(g,g.serial,'shot');
  if(f.motion?.contact)found[f.motion.contact.kind]=f;
 }
 for(const kind of ['block','save']){
  const f=found[kind];assert(f,kind);
  const c=f.motion.contact;assert.deepEqual(c.point,f.before.p[c.id]);
  const freeze=u=>P.replayFrame({...f,elapsed:f.duration*u});
  assert.deepEqual(freeze(.05).ball,f.before.ball);
  assert.equal(freeze(.32).poses[f.actor].kind,'kick');
  assert.equal(freeze(.32).poses[c.id].kind,kind);
  assert.deepEqual(P.replayFrame({...f,elapsed:f.duration*.32},{brief:true}).poses,{});
  const search=Array.from({length:112},(_,i)=>freeze(i*.005).ball);
  assert(search.some(p=>Math.hypot(p.x-c.point.x,p.y-c.point.y)<.8));
  assert.deepEqual(freeze(1).ball,f.end.ball);
  const contactFrame=Array.from({length:200},(_,i)=>freeze(i*.0028)).find(frame=>frame.touch?.kind===kind);
  if(kind==='save'){
   assert(contactFrame);assert(contactFrame.poses[c.id].dive>.9);
   assert(Math.hypot(contactFrame.ball.x-c.point.x,contactFrame.ball.y-c.point.y)<.6);
   assert.equal(freeze(.05).touch,null);assert.equal(freeze(.55).touch,null);
   assert.deepEqual(P.replayFrame({...f,elapsed:f.duration*.37},{brief:true}).poses,{});
  }else{
   assert(contactFrame);assert(contactFrame.poses[c.id].brace>.9);
   assert(Math.hypot(contactFrame.ball.x-c.point.x,contactFrame.ball.y-c.point.y)<.6);
   assert.equal(contactFrame.touch.dx,f.mid.ball.x-c.point.x);assert.equal(contactFrame.touch.dy,f.mid.ball.y-c.point.y);
   assert.equal(freeze(.05).touch,null);assert.equal(freeze(.55).touch,null);
   assert.equal(freeze(.32).poses[c.id].dive,undefined);
  }
 }
});
test('Atmosphere frames for 30 seconds never change positions, energy, timer, pass choice or turn',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const g=Turn.create(F.match(setup(),rows,131));assert(Turn.target(g,'P10'));
 const before=JSON.stringify(g),R={g,opts:{presentation:{}},ambience:0,ambienceStamp:null};
 let callbacks=new Map(),painted=0,index=0,reduced=false;
 const box={R,document:{hidden:false},matchMedia:()=>({matches:reduced}),
  requestAnimationFrame:f=>{callbacks.set(++index,f);return index;},cancelAnimationFrame:i=>callbacks.delete(i),paint:()=>painted++};
 vm.createContext(box);
 vm.runInContext('let ambientId=0;'+source.slice(source.indexOf('function canAnimateField()'),source.indexOf('function active()'))+';syncAmbient()',box);
 function tick(ts){for(const [id,f] of [...callbacks]){callbacks.delete(id);f(ts);}}
 for(let ms=0;ms<=30000;ms+=16)tick(ms);
 assert.equal(JSON.stringify(g),before);assert(R.ambience>29&&R.ambience<=30);assert(painted>550&&painted<800);
 box.document.hidden=true;vm.runInContext('syncAmbient()',box);assert.equal(callbacks.size,0);
 box.document.hidden=false;R.manual=true;vm.runInContext('syncAmbient()',box);assert.equal(callbacks.size,0);
 R.manual=false;reduced=true;vm.runInContext('syncAmbient()',box);assert.equal(callbacks.size,0);
 reduced=false;vm.runInContext('syncAmbient()',box);assert.equal(callbacks.size,1);
 const control=JSON.parse(before),x=Turn.commit(g,g.serial,'pass','P10'),y=Turn.commit(control,control.serial,'pass','P10');
 assert.deepEqual(x,y);assert.equal(g.round,1);
});
test('Stadium celebrates only the actual scorer side and flags follow the same wind in both orientations',()=>{
 const P=require('./dist/pitch');
 const fx=(score,t)=>({before:{score:[0,0]},end:{score},elapsed:t,duration:1});
 assert.equal(P.crowdReaction(fx([0,0],.99)),null);
 assert.equal(P.crowdReaction(fx([1,0],.55)),null);
 assert.equal(P.crowdReaction(fx([0,1],.82)),null);
 assert.equal(P.crowdReaction(fx([1,0],.60)).side,0);
 assert.equal(P.crowdReaction(fx([0,1],.89)).side,1);
 for(const [w,h,portrait] of [[360,350,true],[745,300,false]]){
  const cam=P.camera(w,h,portrait);
  for(const [x,y] of [[0,0],[105,68]]){
   const f=P.flagDirection(cam,x,y,1,1),b=P.flagDirection(cam,x,y,-1,1);
   assert(Math.abs(Math.hypot(f.x,f.y)-1)<1e-10);
   assert(Math.abs(f.x+b.x)<1e-10&&Math.abs(f.y+b.y)<1e-10);
   assert.deepEqual(P.flagDirection(cam,x,y,0,-1),{x:-1,y:0});
  }
 }
});
test('Zoom follows the visible ball during the replay, without moving fixed zones or input anchors',()=>{
 const P=require('./dist/pitch'),g=Turn.create(F.match(setup(),rows,11),{short:true}),a=Turn.active(g),b=F.get(g.m,'P10');
 Object.assign(a,{x:40,y:20});Object.assign(b,{x:68,y:27});Object.assign(g.m.ball,{x:40,y:20});
 for(const q of g.m.players)if(q.team===1)Object.assign(q,{x:97,y:53});
 assert(Turn.target(g,b.id));assert(Turn.commit(g,g.serial,'loft','P10'));
 const before=JSON.stringify(g),start=P.replayFrame(g.fx).ball,middle=P.replayFrame({...g.fx,elapsed:g.fx.duration*.3}).ball;
 const end=P.replayFrame({...g.fx,elapsed:g.fx.duration}).ball;
 const center=v=>P.replayCameraCenter('ball',1,g.m.ball,v,{grid:1});
 assert.deepEqual(center(start),{x:40,y:20});assert.notDeepEqual(center(middle),center(start));
 assert.notDeepEqual(center(middle),center(end));assert.deepEqual(center(end),P.zoneCenter('ball',1,g.m.ball));
 assert.deepEqual(P.replayCameraCenter('attack',1,g.m.ball,start),P.replayCameraCenter('attack',1,g.m.ball,end));
 assert.deepEqual(P.replayCameraCenter('ball',1,g.m.ball,start,{follow:false}),center(end));
 for(const [w,h,portrait] of [[360,300,true],[740,290,false]]){
  const c=P.camera(w,h,portrait,center(middle),1.43),[x,y]=c.v(middle.x,middle.y);
  assert(x>0&&x<w&&y>0&&y<h);
  const inverse=c.inverse(x,y);assert(Math.abs(inverse.x-middle.x)<1e-8&&Math.abs(inverse.y-middle.y)<1e-8);
 }
 assert.equal(JSON.stringify(g),before);
});
test('Decorative redraws do not resolve tactical options repeatedly or keep a stale receiver',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const g=Turn.create(F.match(setup(),rows,131));assert(Turn.target(g,'P10'));
 let recomputes=0;
 const box=vm.createContext({F,T:{...Turn,opts:g=>{recomputes++;return Turn.opts(g)}},view:{g}});
 vm.runInContext(source.slice(source.indexOf('function fieldGuides('),source.indexOf('function paint(')),box);
 const field=ambient=>vm.runInContext('fieldGuides(view,'+ambient+')',box);
 const first=field(false);assert.equal(first.target,'P10');
 for(let i=0;i<200;i++)assert.equal(field(true),first);
 assert.equal(recomputes,1);
 assert(Turn.target(g,'P11'));assert.equal(field(true).target,'P11');assert.equal(recomputes,2);
 field(false);assert.equal(recomputes,3);
 box.view.g=structuredClone(g);assert.equal(field(true).target,'P11');assert.equal(recomputes,4);
});
test('Reviewing the last action only replays a copy and cannot consume the next planned turn',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const g=Turn.create(F.match(setup(),rows,131));for(const q of g.m.players)if(q.team===1)Object.assign(q,{x:92,y:52});const old=Turn.commit(g,g.serial,'run');assert(old);
 assert(Turn.complete(g));assert(Turn.plan(g,64,42));assert(Turn.target(g,'P10'));assert.equal(g.target,'P10');
 const before=JSON.stringify(g),oldBefore=JSON.stringify(old);
 const R={g,m:g.m,opts:{},previousReplay:old,manual:false,panel:{querySelector:()=>null}};
 let paints=0,writes=0,stops=0,callbacks=new Map(),id=0;
 const box=vm.createContext({R,structuredClone,document:{hidden:false},ui(){},paint(){paints++},stopAmbient(){},syncAmbient(){stops++},byId:()=>null,
  requestAnimationFrame:f=>{callbacks.set(++id,f);return id;},cancelAnimationFrame:i=>callbacks.delete(i),T:{complete:()=>{writes++;throw Error("unexpected turn completion")}}});
 vm.runInContext('let frameId=0;'+source.slice(source.indexOf('function startReview('),source.indexOf('function syncCameraControls()')),box);
 assert(vm.runInContext('startReview()',box));assert.notEqual(R.review.fx,old);
 const step=ts=>{for(const [i,f] of [...callbacks]){callbacks.delete(i);f(ts);}};
 for(let t=0;t<=100;t+=20)step(t);
 box.document.hidden=true;step(1000);assert(R.review);
 box.document.hidden=false;
 vm.runInContext("action('play:2:pass:P10')",box);assert.equal(JSON.stringify(g),before);
 for(let t=1020;t<=2900;t+=20)step(t);
 assert.equal(R.review,null);assert.equal(JSON.stringify(g),before);assert.equal(JSON.stringify(old),oldBefore);
 assert(paints>5);assert.equal(writes,0);assert.equal(stops,1);
 assert(vm.runInContext('startReview()',box));vm.runInContext("action('reviewStop')",box);assert.equal(R.review,null);assert.equal(g.target,'P10');
});
test('Match layout separates camera, canvas, legend, actions and feed into stable columns',()=>{
 const html=fs.readFileSync('dist/turnview.js','utf8'),css=fs.readFileSync('dist/style.css','utf8');
 assert.match(html,/<div class="turn-layout"><section class="turn-field"[^>]+><aside class="camera-tools"/);
 assert.match(html,/id="turn-canvas"[^>]*><\/canvas><div id="turn-cinema" hidden><\/div><div id="series-stage" hidden><\/div><\/div><div id="yard-field-status" hidden aria-live="polite"><\/div><div class="field-key"/);
 assert.match(html,/<\/section><aside class="turn-sidebar"[^>]+><div id="turn-panel"/);
 assert.match(css,/#root \.lineup-visual\{inline-size:100%;max-inline-size:100%;min-inline-size:0\}/);
});
test('Classic training keeps the canvas, play controls and safe exit together',()=>{
 const source=fs.readFileSync('dist/app.js','utf8'), css=fs.readFileSync('dist/style.css','utf8');
 const start=source.slice(source.indexOf('function legacyStart(){'),source.indexOf('function nextDrill('));
 assert.match(start,/<div class="drill-workspace"><canvas.*<\/canvas><div class="drill-actions"><div class="row drill-buttons" id="drill-buttons"><\/div>.*btn\('closeDrill','Выйти без начисления'/);
 assert.match(css,/#root>\.training button\{min-block-size:44px/);
 assert.match(css,/body:has\(#root>\.training\)>#tabs\{display:none\}/);
 assert.match(css,/\.drill-workspace\{grid-template-columns:minmax\(0,1\.8fr\) minmax\(0,1fr\)/);
});
test('Main navigation gives every destination its own icon and limits extra mobile destinations to one disclosure',()=>{
 const html=fs.readFileSync('shell.html','utf8');
 const nav=html.match(/<nav id="tabs"[\s\S]*?<\/nav>/)[0];
 const buttons=[...nav.matchAll(/data-tab="(\w+)">(<svg[\s\S]*?<\/svg>)<span>([^<]+)<\/span>/g)];
 assert.deepEqual(buttons.map(b=>b[1]),['career','league','team','academy','city','market','settings','duel']);
 assert.equal(new Set(buttons.map(b=>b[2])).size,8);
 const styles=fs.readFileSync('dist/style.css','utf8');
 assert.match(styles,/body>#tabs\{position:relative;display:grid;grid-template-columns:repeat\(8,minmax\(0,1fr\)\)/);
 assert.match(styles,/@media\(max-width:920px\)\{\s+body>#tabs\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(nav,/id="more-tabs" aria-expanded="false" aria-controls="extra-tabs"/);
 const app=fs.readFileSync('dist/app.js','utf8');
 const academy=app.slice(app.indexOf('function academyTraining(){'),app.indexOf('function pickExercise('));
 assert(academy.indexOf("'К упражнению'")<academy.indexOf("academyDetail('agenda'"));
 const pen=app.slice(app.indexOf('function renderPen('),app.indexOf('function penFrame('));
 assert.match(pen,/pen-targets[\s\S]*data-action="penKick"[\s\S]*\+setup/);
});

test('Phone match reserves viewport space for the field and the action tray; optional detail follows play',()=>{
 const view=require('node:fs').readFileSync('dist/turnview.js','utf8');
 const style=require('node:fs').readFileSync('dist/identity.css','utf8');
 assert.match(style,/body\.in-turn>main\{height:100dvh/);
 assert.match(style,/\.turn-sidebar\{[^}]*overflow:auto;overscroll-behavior:contain/);
 assert.match(style,/\.turn-field\{[^}]*grid-template-rows:minmax\(0,1fr\)/);
 assert.ok(view.indexOf('class="turn-live-actions"')<view.indexOf('class="turn-extras"'));
 assert.match(view,/splitQuickActions\(act,picked,m.storyFixture==='street'&&attacking&&!g.restart\)/);
 assert.match(view,/P\.parentElement\.scrollTop=0/);
});

test('Match dock shows the main play types in order and does not discard special moves',()=>{
 const view=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const split=vm.runInNewContext(view.slice(view.indexOf('function splitQuickActions('),view.indexOf('function active(){'))+';splitQuickActions;');
 const list=['run','ghost','pass','longpass','shot','dragon','hold'].map(id=>({id}));
 const [quick,more]=split(list,list[3]),ids=xs=>Array.from(xs,x=>x.id);
 assert.deepEqual(ids(quick),['run','longpass','shot','hold']);
 assert.deepEqual(ids(more),['ghost','pass','dragon']);
 assert.equal(new Set([...quick,...more]).size,list.length);
 assert.match(view,/const o=R\.visibleMoves\?\.\[\+k-1\]/);
});

test('Last-turn summary holds the outcome until the replay ends and handles no reply',()=>{
 const view=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const fn=vm.runInNewContext(view.slice(view.indexOf('function receiptLabel('),view.indexOf('let R=null'))+';receiptLabel;');
 const last={user:{result:'гол · уверенность +6'},rival:null},g={last,phase:'show'};
 assert.deepEqual(Array.from(fn(g)),['Розыгрыш…','']);
 g.phase='choose';assert.deepEqual(Array.from(fn(g)),['гол','']);
 g.last.rival={result:'соперник с мячом · риск'};
 assert.deepEqual(Array.from(fn(g)),['гол','соперник с мячом']);
 assert.deepEqual(Array.from(fn({phase:'choose'})),['Пока без ходов','']);
});

test('Football shortcuts commit only visible legal actions and Space needs a destination',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const g={phase:'choose',serial:4},calls=[],R={g,visibleMoves:[{id:'run'},{id:'pass',to:'P10'},{id:'shot',tired:true}]};
 const box=vm.createContext({R,action:x=>calls.push(x)});
 vm.runInContext(source.slice(source.indexOf('function quickShortcut('),source.indexOf('function active(){'))+
                 source.slice(source.indexOf('function activeMatchDetails('),source.indexOf("document.addEventListener('keydown',key)")),box);
 const fire=(key,button=false)=>{const e={key,target:{matches:()=>false,closest:()=>button?{}:null},preventDefault(){this.defaultPrevented=true;}};box.e=e;vm.runInContext('key(e)',box);return !!e.defaultPrevented;};
 assert(!fire(' '));assert(!fire('r'));assert(fire('у'));assert.deepEqual(calls,['play:4:pass:P10']);
 g.plan={x:57,y:30};assert(!fire(' ',true));assert(fire(' '));assert.deepEqual(calls,['play:4:pass:P10','play:4:run:']);
 R.visibleMoves[2].tired=false;assert(fire('к'));assert.equal(calls.at(-1),'play:4:shot:');
 R.moreActions=true;assert(!fire('e'));assert(!fire('r'));
 g.phase='show';R.moreActions=false;assert(!fire('e'));assert.equal(calls.length,3);
});

test('Shootout renders the same three accessible controls ahead of the optional kicker list',()=>{
 const s=setup(),m=F.match(s,rows,113);m.cupKey='C-test';const g=Turn.create(m);
 g.extra=true;g.maxTurns=24;g.round=24;g.phase='show';Turn.complete(g);
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const ctx=vm.createContext({T:Turn,matchIcon:()=>'<svg></svg>'});
 vm.runInContext(source.slice(source.indexOf('function seriesPanel('),source.indexOf('function possessionLabel(')),ctx);
 const closed=ctx.seriesPanel(g,false,false),open=ctx.seriesPanel(g,true,false);
 const buttons=html=>[...html.matchAll(/data-turn="series:[0-9]+:([0-9])" aria-label="([^"]+)"/g)].map(x=>[x[1],x[2]]);
 assert.deepEqual(buttons(closed),[['0','Пробить влево'],['1','Пробить в центр'],['2','Пробить вправо']]);
 assert.deepEqual(buttons(open),buttons(closed));
 assert(!closed.includes('series-lineup'));assert(open.indexOf('series-controls')<open.indexOf('series-lineup'));
 assert(Turn.kickout(g,g.serial,1));const defending=ctx.seriesPanel(g,true,true);
 assert.deepEqual(buttons(defending),[['0','Прыгнуть влево'],['1','Остаться в центре'],['2','Прыгнуть вправо']]);
 assert(!defending.includes('series-lineup'));assert.match(defending,/role="alert"/);
});

test('Possession badge follows the ball rather than the selected player, and hides off live play',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const marks=[0,1].map(()=>({hidden:true,setAttribute(key,v){this[key]=v},removeAttribute(key){delete this[key]}}));
 const host={querySelector:key=>({querySelector:()=>marks[key==='.turn-our'?0:1]})};
 const ctx=vm.createContext({T:{own:g=>g.own}});
 vm.runInContext(source.slice(source.indexOf('function possessionLabel('),source.indexOf('function ui()')),ctx);
 const g={phase:'choose',own:{team:0},selected:{team:0}};
 ctx.syncPossession(host,g,false);assert.deepEqual(marks.map(m=>m.hidden),[false,true]);assert.equal(marks[0]['aria-label'],'Мяч у нас');
 g.own.team=1;ctx.syncPossession(host,g,false);assert.deepEqual(marks.map(m=>m.hidden),[true,false]);assert.equal(marks[1]['aria-label'],'Мяч у соперника');
 for(const phase of ['show','shoot','half']){g.phase=phase;ctx.syncPossession(host,g,false);assert(marks.every(m=>m.hidden));}
 g.phase='choose';ctx.syncPossession(host,g,true);assert(marks.every(m=>m.hidden));
 g.restart={kind:'corner'};ctx.syncPossession(host,g,false);assert(marks.every(m=>m.hidden));
});

test('Shootout close-up only draws the committed shot and never invents historical keeper direction',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const ctx=vm.createContext({});const i=source.indexOf('function seriesStage(');
 vm.runInContext(source.slice(i,source.indexOf('function seriesPanel(',i))+source.slice(source.indexOf('function buttonText('),source.indexOf('function button(')),ctx);
 const g={phase:'shoot',shoot:{entries:[]}},state=JSON.stringify(g);
 const pre=ctx.seriesStage(g);assert.doesNotMatch(pre,/series-flight|Вратарь/);assert.equal(JSON.stringify(g),state);
 g.shoot.entries.push({lane:0,keeperLane:2,goal:true,name:'<&'});
 const goal=ctx.seriesStage(g);assert.match(goal,/&lt;&amp; · Гол/);assert.match(goal,/147 63/);assert.match(goal,/53 51/);
 delete g.shoot.entries[0].keeperLane;const old=ctx.seriesStage(g);
 assert.doesNotMatch(old,/147 63|Вратарь/);
 g.phase='choose';assert.equal(ctx.seriesStage(g),'');
});

test('Shootout shortcuts dispatch one visible direction and ignore repeats, overlays and edits',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const calls=[],control={disabled:false},g={phase:'shoot',serial:7};
 const R={g,panel:{querySelector:selector=>selector.includes('series:7:1')?control:null}};
 const ctx=vm.createContext({R,action:x=>calls.push(x)});
 vm.runInContext(source.slice(source.indexOf('function activeMatchDetails('),source.indexOf("document.addEventListener('keydown',key)")),ctx);
 const fire=(key,extra={})=>{const e={key,target:{matches:()=>false,closest:()=>false},preventDefault(){this.defaultPrevented=true;},...extra};ctx.e=e;vm.runInContext('key(e)',ctx);return !!e.defaultPrevented;};
 assert(!fire('4'));assert(!fire('1'));assert(fire('2'));assert.deepEqual(calls,['series:7:1']);
 assert(!fire('2',{repeat:true}));assert(!fire('2',{ctrlKey:true}));assert(!fire('2',{target:{matches:()=>true}}));
 for(const field of ['seriesPicker','manual','cameraOpen','review']){R[field]=true;assert(!fire('2'));R[field]=false;}
 control.disabled=true;assert(!fire('2'));assert.equal(calls.length,1);
});

test('An older tab cannot overwrite a pass selection or the next saved turn in the same career',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');let disk=null,writes=0;
 const boot=()=>{
  const events={},nodes=new Map(),node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},showModal(){this.open=true;},addEventListener(n,f){this.handlers[n]=f},querySelector(){return null}});return nodes.get(k)};
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(n,f){events[n]=f},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},localStorage:{getItem:()=>disk,setItem(k,v){disk=v;writes++}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return Object.assign(code=>vm.runInContext(code,c),{node,events});
 };
 const a=boot();a("MatchSave.begin(s,Tactical.create(F.match(s,rows,22),{short:true}),'short');save()");
 const count=writes,b=boot();assert.equal(writes,count);
 assert(a("Tactical.target(s.pendingMatch.g,'P11');save()"));const latest=disk;
 assert.equal(b("s.coins=37;save()"),false);assert.equal(disk,latest);
 assert.equal(b.node('#stale-career').open,true);assert.match(b.node('#stale-career-title').textContent,/другой вкладке/);
 const fresh=boot();assert.equal(fresh('s.pendingMatch.g.target'),'P11');
 assert(fresh("let h=s.pendingMatch.g; const q=Tactical.opts(h).find(v=>v.id==='pass'&&v.to==='P11');if(!q)throw Error('Missing pass');Tactical.commit(h,h.serial,q.id,q.to);Tactical.complete(h);save()"));
 const match=JSON.parse(disk).pendingMatch.g;assert.equal(match.round,1);
 a.events.storage({key:'rising-stars-v1',newValue:disk});assert.equal(a.node('#stale-career').open,true);
 assert.equal(a('save()'),false);assert.equal(JSON.parse(disk).pendingMatch.g.round,1);
});

test('A stale HTML release cannot replace the last working offline shell',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/offline-worker.js','utf8'),origin='https://game.example';
 const handlers={},written=[],removed=[];let remote='0760',saved,answer;
 const page=release=>new Response('<!doctype html><small id="game-release" data-release="'+release+'">Game</small>',{headers:{'content-type':'text/html'}});
 vm.runInNewContext(source,{URL,self:{location:{origin},addEventListener:(k,f)=>{handlers[k]=f},clients:{claim(){}}},
  fetch:async()=>page(remote),
  caches:{open:async()=>({put:async(url,response)=>{saved=response;written.push(url)}}),
   match:async()=>saved?.clone(),keys:async()=>['rising-stars-shell-0760','rising-stars-shell-0836'],delete:async key=>removed.push(key)}});
 const event=(type,data={})=>{let work;handlers[type]({...data,waitUntil:x=>{work=x}});return work;};
 await assert.rejects(event('install'),/release mismatch/);assert.deepEqual(written,[]);assert.deepEqual(removed,[]);
 saved=page('0760');await event('message',{data:'offline-copy-status',ports:[{postMessage:x=>answer=x}]});assert.equal(answer.cached,false);
 remote='0836';await event('install');assert.deepEqual(written,[origin+'/']);await event('activate');assert.deepEqual(removed,['rising-stars-shell-0760']);
 await event('message',{data:'offline-copy-status',ports:[{postMessage:x=>answer=x}]});assert.equal(answer.cached,true);
});

test('PASSIVE-004 Experience unlocks at level 8 and boosts only the unmarked through ball actually played',()=>{
 const s=setup(),p=s.p[8],Abilities=require('./dist/abilities'),l=()=>Abilities.list(F,s,p).find(a=>a.key==='steadyexperience');
 p.matchXp=699;assert.equal(l().status,'locked');p.matchXp=700;assert.equal(l().status,'learned');assert.equal(l().cost,0);
 const m=F.match(s,rows,17);assert(Squad.dress(s,m,s.formation,false));assert.equal(F.get(m,p.id).experienceMove,true);
 const {g,a,b}=resonanceFixture(11);a.role='MF';for(const e of g.m.players.filter(q=>q.team===1))Object.assign(e,{x:96,y:60});
 const opt=id=>Turn.opts(g).find(o=>o.id===id);
 const before=opt('through'),split=opt('split'),short=opt('pass');assert(before);assert(split);
 a.experienceMove=true;
 const after=opt('through');assert(after.experienceBonus>0,JSON.stringify({before,after,restart:g.restart,a:a.x,b:b.x}));
 assert(Math.abs(after.p-Math.min(.96,before.p+.06))<1e-10);
 assert.equal(opt('split').p,split.p);assert.equal(opt('pass').p,short.p);
 assert.equal(Turn.explainOption(g,after).experienceBonus,after.experienceBonus);
 const marked=structuredClone(g);const marker=marked.m.players.find(q=>q.team===1&&q.role!=='GK');
 marker.x=a.x;marker.y=a.y+2;
 assert(!Turn.opts(marked).find(q=>q.id==='through').experienceBonus);
 const offside=structuredClone(g);for(const q of offside.m.players.filter(q=>q.team===1&&q.role!=='GK'))q.x=b.x-2;
 const flagged=Turn.opts(offside).find(q=>q.id==='through');assert(flagged.offside);assert(!flagged.experienceBonus);
 const spent=a.spent,cost=Turn.actionEnergy(g,after).actor,result=Turn.commit(g,g.serial,'through',b.id);
 assert.equal(result.user.p,after.p);assert.equal(g.m.superUsed[a.id],undefined);assert.equal(a.spent-spent,cost);
});

test('The match write mutex checks the durable revision after acquisition, before executing the losing tab',async()=>{
 const vm=require('node:vm');const source=fs.readFileSync('dist/app.js','utf8');
 const gate=source.slice(source.indexOf('function withMatchWrite('),source.indexOf('function openMatch('));
 const pending=[];let disk='r17';
 const locks={request(name,opts,fn){assert.equal(name,'career:match-write');assert.equal(opts.mode,'exclusive');return new Promise(ok=>pending.push(()=>ok(fn())));}};
 const prepare=()=>{const ctx=vm.createContext({key:'career',staleCareer:x=>x!=='r17',careerStorage:()=>({getItem:()=>disk}),navigator:{locks},toast(){}});vm.runInContext(gate,ctx);return ctx;};
 const a=prepare(),b=prepare(),commands=[];
 const left=a.withMatchWrite(()=>{commands.push('hold');disk='r18';return true;});
 const right=b.withMatchWrite(()=>{commands.push('pass');disk='wrong';return true;});
 assert.deepEqual(commands,[]);assert.equal(pending.length,2);
 pending.shift()();pending.shift()();
 assert.deepEqual(await Promise.all([left,right]),[true,false]);
 assert.deepEqual(commands,['hold']);assert.equal(disk,'r18');
});

test('PASSIVE-005 Balance helps ordinary dribbling only through an open lane at level 9',()=>{
 const s=setup(),p=s.p[8],menu=require('./dist/abilities');
 p.matchXp=799;assert.equal(menu.list(F,s,p).find(a=>a.key==='steadybalance').status,'locked');
 p.matchXp=800;assert(F.canBalanceMove(s,p));assert.equal(menu.list(F,s,p).find(a=>a.key==='steadybalance').status,'learned');
 const {g,a}=resonanceFixture(11);
 Object.assign(a,{x:52,y:34});Object.assign(g.m.ball,{x:52,y:34});assert(Turn.plan(g,58,34));
 const enemies=g.m.players.filter(q=>q.team===1);enemies.forEach(e=>Object.assign(e,{x:96,y:60}));
 const marker=enemies.find(q=>q.role==='DF');Object.assign(marker,{x:57,y:40});
 const find=(k='run',s=g)=>Turn.opts(s).find(q=>q.id===k),before=find(),ghost=find('ghost');assert(ghost);
 a.balanceMove=true;const after=find();assert(after.balanceBonus>0);
 assert(Math.abs(after.p-Math.min(.96,before.p+.07))<1e-10);
 assert.equal(find('ghost').p,ghost.p);assert.equal(Turn.explainOption(g,after).balanceBonus,after.balanceBonus);
 Object.assign(marker,{x:58,y:36});assert(!find().balanceBonus);
 Object.assign(marker,{x:96,y:60});assert.equal(find().p,1);assert(!find().balanceBonus);
 Object.assign(marker,{x:57,y:40});const result=Turn.commit(g,g.serial,'run');assert.equal(result.user.p,after.p);assert(!g.m.superUsed[a.id]);
});

test('Football report preserves only genuinely unlocked abilities from this official match',()=>{
 const PS=require('./dist/playerstats'),R=require('./dist/matchreport'),Cinema=require('./dist/cinema'),s=setup();
 const a=s.p[8],b=s.p[3],bench=s.p[0];a.matchXp=b.matchXp=690;bench.matchXp=790;
 const m={matchId:'learned-at-final',fixture:'official:unlock',score:[2,1],phase:'FINISHED',official:true,playerStats:{},players:[{id:a.id,team:0},{id:b.id,team:0}]};
 assert(PS.settle(s,m));assert.equal(bench.matchXp,790);
 const author=m.xpAwards.find(x=>x.id===a.id),other=m.xpAwards.find(x=>x.id===b.id);
 assert.deepEqual(Cinema.unlockedLabels(author),['Опыт I']);
 assert.deepEqual(new Set(Cinema.unlockedLabels(other)),new Set(['Опыт I','Якорь I']));
 assert(!author.unlocked.includes('phoenix'),'required training is missing');
 assert.equal(PS.settle(s,m),false);
 const g={m,phase:'end',serial:7,round:18,timeline:[]};assert(R.record(s,g,'league'));
 a.matchXp=930;s.records[a.id+':powerlab:hard']=100;
 const receipt=R.find(JSON.parse(JSON.stringify(s)),m.matchId);
 assert.deepEqual(Cinema.unlockedLabels(receipt.xpAwards.find(x=>x.id===a.id)),['Опыт I']);
 assert.deepEqual(Cinema.unlockedLabels({...author,unlocked:['steadyexperience','constructor','steadyexperience']}),['Опыт I']);
 assert.deepEqual(Cinema.unlockedLabels({}),[]);
});

test('A counted academy session shows new ability only after save and preserves it on reload',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');let disk=null,fail=false;
 const boot=()=>{
  const nodes=new Map(),node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(sel){return {focus(){nodes.get(k).focused=sel}}}});return nodes.get(k)};
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},localStorage:{getItem:()=>disk,setItem(k,v){if(fail)throw Error('quota');disk=v}}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return Object.assign(code=>vm.runInContext(code,c),{node});
 };
 const a=boot();a("s.p[8].matchXp=695;save();nav('academy');beginReadPlay(false,'hard',12);while(ReadPlay.current(d.game)){const options=ReadPlay.current(d.game).choices;ReadPlay.choose(d.game,options.slice().sort((x,y)=>y[2]-x[2])[0][0]);ReadPlay.next(d.game);}finishReadPlay();renderReadPlay()");
 assert.match(a.node('#root').innerHTML,/Результат ещё не применён/);assert.doesNotMatch(a.node('#root').innerHTML,/Открыто: Опыт I/);
 const initial=disk;fail=true;a('claimRecentDrill()');assert.equal(disk,initial);assert.doesNotMatch(a.node('#root').innerHTML,/Открыто: Опыт I/);
 fail=false;a('claimRecentDrill()');assert.match(a.node('#root').innerHTML,/Открыто: Опыт I/);
 const accepted=disk;a('claimRecentDrill()');assert.equal(disk,accepted);
 const b=boot();b("nav('academy')");assert.match(b.node('#root').innerHTML,/Открыто на тренировке:<\/b> <button[^>]+>Опыт I/);
 b("act('trainingUnlock:steadyexperience')");
 assert.equal(b('tab'),'abilities');
 assert.equal(b.node('#root').focused,'[data-ability-card="steadyexperience"]');
 assert.match(b.node('#root').innerHTML,/data-ability-card="steadyexperience"><div[^>]*><h2>Опыт I/);
 b("act('closeAbilities')");
 assert.equal(b('tab'),'academy');
 assert.equal(b.node('#root').focused,'[data-action="trainingUnlock:steadyexperience"]');
 b("s.selected=0;s.p[8].lastTrainingUnlock.unlocked.push('phoenix');act('trainingUnlock:phoenix')");
 assert.equal(b('tab'),'academy');
 assert.equal(disk,accepted);
 assert.equal(JSON.parse(disk).p[8].matchXp,705);
});

test('PASSIVE-006 Focus II improves an ordinary pass under nearby pressure without stacking',()=>{
 const s=setup(),p=s.p[8],menu=require('./dist/abilities'),known=()=>menu.list(F,s,p).find(a=>a.key==='pressurefocus').status;
 p.matchXp=899;assert.equal(known(),'locked');p.matchXp=900;assert.equal(known(),'learned');
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m),a=Turn.active(g),b=F.get(m,'P11');
 assert(a.focusTwo);const enemies=m.players.filter(x=>x.team===1);enemies.forEach(x=>Object.assign(x,{x:91,y:65}));
 const marker=enemies.find(x=>x.role==='DF');Object.assign(marker,{x:47,y:35});
 Object.assign(a,{x:50,y:34,focus:97});Object.assign(b,{x:67,y:34});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const option=(id='pass')=>Turn.opts(g).find(q=>q.id===id);
 a.focusTwo=false;const baseline=option(),through=option('through');assert.equal(baseline.focusBonus,0);
 a.focusTwo=true;a.focusMove=true;const boosted=option();
 assert(Math.abs(boosted.p-Math.min(.96,baseline.p+.05))<1e-10);
 assert(boosted.pressureFocusBonus>0);assert.equal(boosted.focusBonus,0);
 assert.equal(Turn.explainOption(g,boosted).pressureFocusBonus,boosted.pressureFocusBonus);
 assert.deepEqual(Turn.actionEnergy(g,boosted),Turn.actionEnergy(g,baseline));assert.equal(option('through').p,through.p);
 Object.assign(marker,{x:59,y:34});assert(!option().pressureFocusBonus);
 Object.assign(marker,{x:91,y:65});assert(!option().pressureFocusBonus);assert(option().focusBonus>0);
 Object.assign(marker,{x:47,y:35});a.focus=50;assert(!option().pressureFocusBonus);a.focus=97;
 const fx=Turn.commit(g,g.serial,'pass',b.id);assert.equal(fx.user.p,boosted.p);assert.equal(g.round,1);assert(fx.rival);assert(!m.superUsed[a.id]);
});

test('Pitch input distinguishes a tap from swipe, multi-touch, cancellation and non-primary click',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const input=require('node:vm').runInNewContext(source.slice(source.indexOf('function pitchTapInput('),source.indexOf('function pointer('))+';pitchTapInput()');
 const tap=(patch={})=>({isPrimary:true,button:0,pointerType:'touch',pointerId:1,clientX:40,clientY:100,...patch});
 input.start(tap());assert(input.end(tap({clientX:46})));assert(!input.end(tap()));
 input.start(tap());input.move(tap({clientY:118}));assert(!input.end(tap({clientY:101})));
 input.start(tap());assert(!input.end(tap({clientY:113})));
 input.start(tap());input.start(tap({isPrimary:false,pointerId:2}));assert(!input.end(tap()));
 input.start(tap());input.cancel(tap());assert(!input.end(tap()));
 input.start(tap({pointerType:'mouse',button:2}));assert(!input.end(tap({pointerType:'mouse',button:2})));
 input.start(tap({pointerType:'mouse'}));assert(input.end(tap({pointerType:'mouse',clientX:44})));
 assert.match(source,/pointerup',e=>\{if\(input.end\(e\)\)pointer\(e\)/);
});

test('Match action icons distinguish positioning, shot, tackles, saves and review',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const {matchIcons,quickText,movementCaption}=require('node:vm').runInNewContext(source.slice(source.indexOf('const matchIcons='),source.indexOf('function splitQuickActions('))+';({matchIcons,quickText,movementCaption});');
 const control=(id,label,plan)=>Array.from(movementCaption({id,label},plan));
 assert.deepEqual(control('run','Обводка',false),['feint','Финт']);
 assert.deepEqual(control('run','Обводка',true),['feint','Финт']);
 assert.deepEqual(control('run','Продвинуться',true),['play','Бег']);
 assert.deepEqual(control('cover','Сместиться',true),['play','Сдвиг']);
 assert.notEqual(matchIcons.feint,matchIcons.move);
 const keys=['run','pass','shot','tackle','slide','save','loft','restart-short'].map(id=>quickText[id][0]);
 assert.equal(quickText.run[1],'Бег');assert.equal(quickText.cover[1],'Сдвиг');
 assert.equal(new Set(keys).size,keys.length);
 for(const key of [...keys,'arrows','close','analysis'])assert.match(matchIcons[key],/<(?:path|circle)/);
 assert.match(source,/mini\('movePad','arrows'/);assert.match(source,/mini\('clearPlan','close'/);
});

test('Receiver recommendation in picker and quick controls uses the same mode and explicit recipient',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),calls=[];
 const T={receiverChoices(g,ids,open,order){
  calls.push({ids,open,order});assert.equal(ids[0],'P11');assert.equal(ids.length,1);
  if(open&&!g.open)return [];
  return [{best:{id:order==='distance'?'pass':'through',to:'P11'}}];
 }};
 const recommend=require('node:vm').runInNewContext(source.slice(source.indexOf('function recommendedPass('),source.indexOf('function quickShortcut('))+';recommendedPass',{T});
 assert.equal(recommend({},'P11').id,'pass');
 assert.equal(recommend({open:true},'P11',true,'chance').id,'through');
 calls.length=0;assert.equal(recommend({},'P11',true,'chance').to,'P11');
 assert.deepEqual(calls.map(x=>[x.open,x.order]),[[true,'chance'],[false,'chance']]);
 assert.match(source,/recommendedPass\(g,g.target,R.openTargets,R.targetOrder\)/);
 assert.match(source,/if\(at&&!best\)return;\s*if\(T.target\(g,id\)\)/);
});

test('PASSIVE-007 Will II boosts only the on-target chance under pressure without removing blocks',()=>{
 const s=setup(),p=s.p[8],menu=require('./dist/abilities'),known=()=>menu.list(F,s,p).find(a=>a.key==='pressurewill').status;
 p.matchXp=999;assert.equal(known(),'locked');p.matchXp=1000;assert.equal(known(),'learned');
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{energyRules:2}),a=Turn.active(g);
 Object.assign(a,{x:86,y:34,energy:40,spent:0,mot:85});
 const enemies=g.m.players.filter(q=>q.team===1&&q.role!=='GK');enemies.forEach(q=>Object.assign(q,{x:75,y:60}));
 const marker=enemies.find(q=>q.role==='DF');Object.assign(marker,{x:90,y:34});assert(a.willTwo);
 const option=(game=g)=>Turn.opts(game).find(x=>x.id==='shot'),single=option(),plain=structuredClone(g);
 Turn.active(plain).willTwo=false;const base=option(plain);
 assert(base.parts[1]>0);assert(Math.abs(single.parts[0]-base.parts[0]-.06)<1e-10);
 assert.deepEqual(single.parts.slice(1),base.parts.slice(1));assert.equal(Turn.explainOption(g,single).pressureWillBonus,.06);
 assert(!single.willBonus);assert.deepEqual(Turn.actionEnergy(g,single),Turn.actionEnergy(plain,base));
 assert(Turn.opts(g).filter(x=>x.id!=='shot').every(x=>!x.pressureWillBonus));
 a.mot=79;assert(!option().pressureWillBonus);a.mot=85;
 a.energy=46;assert(!option().pressureWillBonus);a.energy=40;
 Object.assign(marker,{x:75,y:60});assert(!option().pressureWillBonus);assert(option().willBonus>0);
 Object.assign(marker,{x:90,y:34});
 const draw=seed=>((Math.imul(seed,1664525)+1013904233)>>>0)/4294967296;
 const seed=Array.from({length:4000},(_,i)=>i).find(i=>draw(i)>=base.parts[0]&&draw(i)<single.parts[0]);
 assert(seed!==undefined);g.m.seed=plain.m.seed=seed;
 assert.match(Turn.commit(plain,plain.serial,'shot').shotResult,/^мимо/);
 assert.doesNotMatch(Turn.commit(g,g.serial,'shot').shotResult,/^мимо/);
 assert(!g.m.superUsed[a.id]);assert.equal(g.round,1);
});

test('Defence keyboard cycles the same eligible players as the picker in distance order',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const T={own:g=>g.ball},F={dist:(p,b)=>Math.hypot(p.x-b.x,p.y-b.y)};
 const {defendingPlayers,nextPlayer}=require('node:vm').runInNewContext(source.slice(source.indexOf('function defendingPlayers('),source.indexOf('function quickShortcut('))+';({defendingPlayers,nextPlayer});',{T,F});
 const p=(id,x,number,team=0,sentOff=false)=>({id,x,y:0,team,number,sentOff});
 const g={ball:{x:0,y:0},m:{players:[p('third',4,8),p('sentOff',1,2,0,true),p('second',4,4),p('first',3,6),p('away',0,1,1)]}};
 const ids=players=>Array.from(players,v=>v.id),list=defendingPlayers(g);
 assert.deepEqual(ids(list),['first','second','third']);
 assert.deepEqual(ids(defendingPlayers(g,['second','third'])),['second','third']);
 assert.equal(nextPlayer(list,'first').id,'second');
 assert.equal(nextPlayer(list,'second').id,'third');
 assert.equal(nextPlayer(list,'third').id,'first');
 assert.equal(nextPlayer([list[0]],'first'),null);
 assert.equal(nextPlayer([],'first'),null);
 assert.match(source,/if\(k==='q'\|\|k==='й'\)[\s\S]*?action\('target:'\+next.id\)/);
});

test('One-tap defence suggestion honors current player, opponent possession and set pieces',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const T={own:g=>g.ball,active:g=>g.active},F={dist:(p,b)=>Math.hypot(p.x-b.x,p.y-b.y)};
 const nearest=require('node:vm').runInNewContext(source.slice(source.indexOf('function defendingPlayers('),source.indexOf('function nextPlayer('))+';nearestDefender;',{T,F});
 const ball={team:1,x:0,y:0},p=(id,x,number,sentOff=false)=>({id,x,y:0,team:0,number,sentOff});
 const a=p('A',22,4),b=p('B',4,7),c=p('C',1,12,true);
 const g={phase:'choose',ball,active:a,m:{players:[a,b,c]}};
 assert.equal(nearest(g).id,'B');
 assert.equal(nearest({...g,active:b}),null);
 assert.equal(nearest({...g,restart:{kind:'free'}}),null);
 assert.equal(nearest({...g,ball:{...ball,team:0}}),null);
 assert.equal(nearest({...g,phase:'show'}),null);
 assert.match(source,/class="turn-target-mini match-clear-target match-nearest" data-turn="target:/);
});

test('New match Experience I adds six to the context score and old saves keep their odds',()=>{
 const {g,a,b}=resonanceFixture(11);
 for(const e of g.m.players.filter(q=>q.team===1))Object.assign(e,{x:96,y:60});
 a.role='MF';a.experienceMove=false;
 const option=(game=g,id='through')=>Turn.opts(game).find(x=>x.id===id);
 const oldBase=option().p,oldSplit=option(g,'split').p;
 a.experienceMove=true;const old=option();assert(Math.abs(old.p-Math.min(.96,oldBase+.06))<1e-10);
 const fresh=Turn.create(structuredClone(g.m),{experienceCurve:1});assert.equal(fresh.experienceCurve,1);
 const deltas=[];
 for(const dist of [13,29]){
  const h=structuredClone(g);h.experienceCurve=fresh.experienceCurve;
  const actor=Turn.active(h);Object.assign(actor,{x:50,y:34});Object.assign(h.m.ball,{x:50,y:34});Object.assign(F.get(h.m,b.id),{x:50+dist,y:34});
  actor.experienceMove=false;const base=option(h),split=option(h,'split');
  assert(base.p>.04&&base.p<.96&&!base.offside);
  actor.experienceMove=true;const boosted=option(h);
  const expected=Math.min(.96,1/(1+Math.exp(-(Math.log(base.p/(1-base.p))+.4))));
  assert(Math.abs(boosted.p-expected)<1e-10);assert.equal(boosted.experienceScoreBonus,6);
  assert.equal(option(h,'split').p,split.p);
  assert.equal(Turn.explainOption(h,boosted).experienceScoreBonus,6);
  deltas.push(boosted.experienceBonus);
  assert.equal(Turn.commit(h,h.serial,'through',b.id).user.p,boosted.p);
 }
 assert(Math.abs(deltas[0]-deltas[1])>.001);
 assert.equal(JSON.parse(JSON.stringify(fresh)).experienceCurve,1);
 assert.equal(option(g,'split').p,oldSplit);assert.equal(option().p,old.p);
});

test('New match Focus levels add 3 or 5 before probability conversion and preserve existing matches',()=>{
 const s=setup();s.p[8].matchXp=900;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{focusCurve:1}),a=Turn.active(g),b=F.get(m,'P11');
 assert.equal(JSON.parse(JSON.stringify(g)).focusCurve,1);
 const enemies=m.players.filter(x=>x.team===1);enemies.forEach(x=>Object.assign(x,{x:91,y:65}));
 const marker=enemies.find(x=>x.role==='DF');
 Object.assign(a,{x:50,y:34,focus:97});Object.assign(b,{x:67,y:34});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const pick=(key='pass')=>Turn.opts(g).find(q=>q.id===key);
 for(const [x,y,bonus] of [[91,65,3],[47,35,5]]){
  Object.assign(marker,{x,y});
  a.focusMove=a.focusTwo=false;const base=pick();
  a.focusMove=a.focusTwo=true;const withSkill=pick();
  assert(base.p>.04&&base.p<.96);
  const expected=Math.min(.96,1/(1+Math.exp(-(Math.log(base.p/(1-base.p))+bonus/15))));
  assert(Math.abs(withSkill.p-expected)<1e-10);
  assert.equal(withSkill.focusScoreBonus,bonus);
  assert.equal(Turn.explainOption(g,withSkill).focusScoreBonus,bonus);
  assert(!withSkill.focusBonus||!withSkill.pressureFocusBonus);
  assert.deepEqual(Turn.actionEnergy(g,base),Turn.actionEnergy(g,withSkill));
  assert.equal(pick('through').focusScoreBonus,undefined);
  delete g.focusCurve;
  const legacy=pick();
  assert(Math.abs(legacy.p-Math.min(.96,base.p+bonus/100))<1e-10);
  assert.equal(legacy.focusScoreBonus,undefined);
  g.focusCurve=1;
 }
 const current=pick();assert.equal(Turn.commit(g,g.serial,'pass',b.id).user.p,current.p);
});

test('New match Will adds 4 or 6 to shot accuracy only, retaining the old saved probability curve',()=>{
 const s=setup();s.p[8].matchXp=1000;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{energyRules:2,willCurve:1}),a=Turn.active(g);
 assert.equal(JSON.parse(JSON.stringify(g)).willCurve,1);
 Object.assign(a,{x:86,y:34,energy:40,spent:0,mot:85});
 const enemies=g.m.players.filter(q=>q.team===1&&q.role!=='GK');enemies.forEach(q=>Object.assign(q,{x:75,y:60}));
 const marker=enemies.find(q=>q.role==='DF'),pick=()=>Turn.opts(g).find(q=>q.id==='shot');
 for(const [x,y,k] of [[75,60,4],[90,34,6]]){
  Object.assign(marker,{x,y});
  a.willMove=a.willTwo=false;const raw=pick();a.willMove=a.willTwo=true;
  const boosted=pick(),p=raw.parts[0];
  const expected=Math.min(.96,1/(1+Math.exp(-(Math.log(p/(1-p))+k/15))));
  assert(Math.abs(boosted.parts[0]-expected)<1e-10);
  assert.deepEqual(boosted.parts.slice(1),raw.parts.slice(1));assert.equal(Turn.explainOption(g,boosted).willScoreBonus,k);
  assert.deepEqual(Turn.actionEnergy(g,boosted),Turn.actionEnergy(g,raw));
  assert(Turn.opts(g).filter(x=>x.id!=='shot').every(x=>!x.willScoreBonus));
  delete g.willCurve;const old=pick();assert(Math.abs(old.parts[0]-Math.min(.96,p+k/100))<1e-10);g.willCurve=1;
 }
 const current=pick();assert.equal(Turn.commit(g,g.serial,'shot').user.p,current.p);
});

test('New match Rhythm and Balance apply their own K bonus while saved games retain additive odds',()=>{
 const {g,a}=resonanceFixture(11);
 const newGame=Turn.create(structuredClone(g.m),{controlCurve:1});assert.equal(JSON.parse(JSON.stringify(newGame)).controlCurve,1);
 Object.assign(a,{x:52,y:34});Object.assign(g.m.ball,{x:52,y:34});assert(Turn.plan(g,58,34));
 const enemies=g.m.players.filter(q=>q.team===1);enemies.forEach(e=>Object.assign(e,{x:96,y:60}));
 const marker=enemies.find(q=>q.role==='DF');Object.assign(marker,{x:57,y:40});
 for(const [move,ability,k] of [['run','balanceMove',7],['hold','rhythmMove',5]]){
  const copy=structuredClone(g);copy.controlCurve=1;copy.cleanPassRun=2;
  const active=Turn.active(copy),o=()=>Turn.opts(copy).find(q=>q.id===move);
  active[ability]=false;const base=o();active[ability]=true;const strong=o();
  assert(base.p>.04&&base.p<.96);
  const expected=Math.min(.96,1/(1+Math.exp(-(Math.log(base.p/(1-base.p))+k/15))));
  assert(Math.abs(strong.p-expected)<1e-10);
  assert.equal(Turn.explainOption(copy,strong).controlScoreBonus,k);
  assert.deepEqual(Turn.actionEnergy(copy,base),Turn.actionEnergy(copy,strong));
  delete copy.controlCurve;assert(Math.abs(o().p-Math.min(.96,base.p+k/100))<1e-10);copy.controlCurve=1;
  assert.equal(Turn.commit(copy,copy.serial,move).user.p,strong.p);
 }
});

test('Match tools share the player row; energy stays legible without using a control row',()=>{
 const js=fs.readFileSync('dist/turnview.js','utf8'),css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(js,/match-player-line.*energyMark/);
 assert.match(js,/nextPage\+extraToggle\+'<\/div><\/div>'/);
 assert.match(js,/aria-controls="turn-analysis"/);
 assert.match(js,/id="turn-analysis"/);
 assert.doesNotMatch(js,/match-detail-switch/);
 assert.match(css,/repeat\(4,minmax\(0,68px\)\)/);
 assert.match(css,/#turn-direction \.turn-dpad button,#turn-panel \.match-command\{min-width:0;min-height:44px\}/);
});

test('Alternatives use small non-overlapping pages and preserve the original command identities',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const vm=require('node:vm');
 const fn=vm.runInNewContext('('+source.match(/function pageOptions[\s\S]*?\n\}/)[0]+')');
 const ops=Array.from({length:8},(_,i)=>({id:'m'+i,to:'p'+i}));
 assert.deepEqual(fn(ops,0).moves,ops.slice(0,3));
 assert.deepEqual(fn(ops,1).moves,ops.slice(3,6));
 assert.deepEqual(fn(ops,2).moves,ops.slice(6));
 assert.equal(fn(ops,88).page,2);assert.equal(fn([],2).total,1);
 assert.equal(fn(ops,1).moves[0],ops[3]);
 assert.match(source,/R\.visibleMoves=variants\?paging\.moves:quick/);
 assert.match(source,/R\.morePage=\(R\.morePage\+1\)%R\.morePages;ui\(\)/);
});

test('Short landscape shares a scoreboard row without removing named match conditions',()=>{
 const js=fs.readFileSync('dist/turnview.js','utf8'),css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(js,/<summary aria-label="Условия" id="turn-context-summary"><span class="turn-context-word">Условия<\/span>/);
 assert.match(css,/#turn-match \.turn-score\{grid-area:1\/1/);
 assert.match(css,/#turn-match \.turn-head\{grid-area:1\/2/);
 assert.match(css,/#turn-match \.turn-layout\{grid-area:2\/1\/3\/3/);
 assert.match(css,/\.turn-context summary\{width:44px;min-height:44px/);
});

test('Rhythm II applies +7 once under marking after two passes in new matches only',()=>{
 const s=setup();s.p[8].matchXp=1099;
 assert.equal(F.canRhythmTwo(s,s.p[8]),false);s.p[8].matchXp=1100;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{controlCurve:1,rhythmTwoRules:1});
 const a=Turn.active(g);assert.equal(a.rhythmMove,true);assert.equal(a.rhythmTwo,true);
 assert.equal(JSON.parse(JSON.stringify(g)).rhythmTwoRules,1);
 const foes=g.m.players.filter(p=>p.team===1);
 foes.forEach(f=>Object.assign(f,{x:91,y:65}));Object.assign(foes.find(f=>f.role==='DF'),{x:a.x+4,y:a.y});
 const hold=game=>Turn.opts(game).find(x=>x.id==='hold');
 g.cleanPassRun=1;const base=hold(g);assert(!base.pressureRhythmBonus);
 g.cleanPassRun=2;const strong=hold(g),p=base.p;
 assert.equal(strong.controlScoreBonus,7);assert(!strong.rhythmBonus);
 assert(Math.abs(strong.p-Math.min(.96,1/(1+Math.exp(-(Math.log(p/(1-p))+7/15)))))<1e-10);
 assert.deepEqual(Turn.actionEnergy(g,strong),Turn.actionEnergy(g,base));
 assert.equal(Turn.explainOption(g,strong).pressureRhythmBonus,strong.pressureRhythmBonus);
 const old=structuredClone(g);delete old.rhythmTwoRules;assert.equal(hold(old).p,base.p);
 const open=structuredClone(g);open.m.players.find(f=>f.team===1&&f.role==='DF').x=a.x+5;
 assert.equal(hold(open).controlScoreBonus,5);assert(!hold(open).pressureRhythmBonus);
 assert.equal(Turn.commit(g,g.serial,'hold').user.p,strong.p);assert.equal(g.cleanPassRun,0);
});

test('Experience II helps only an ordinary through ball under passer pressure on a free route',()=>{
 const s=setup();s.p[8].matchXp=1199;assert(!F.canExperienceTwo(s,s.p[8]));s.p[8].matchXp=1200;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{experienceCurve:1,experienceTwoRules:1}),a=Turn.active(g),b=F.get(m,'P11');
 assert.equal(a.experienceTwo,true);assert.equal(JSON.parse(JSON.stringify(g)).experienceTwoRules,1);
 a.role='MF';Object.assign(a,{x:50,y:34});Object.assign(b,{x:69,y:34});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const enemies=m.players.filter(x=>x.team===1);enemies.forEach(x=>Object.assign(x,{x:91,y:65}));
 const marker=enemies.find(x=>x.role==='DF');Object.assign(marker,{x:47,y:35});
 const option=(game,id='through')=>Turn.opts(game).find(x=>x.id===id);
 const older=structuredClone(g);delete older.experienceTwoRules;
 const old=option(older),next=option(g);assert(old.p>.04&&old.p<.96&&!old.offside);
 assert(Math.abs(next.p-Math.min(.96,1/(1+Math.exp(-(Math.log(old.p/(1-old.p))+8/15)))))<1e-10);
 assert.equal(next.experienceScoreBonus,8);assert(!next.experienceBonus);
 assert.deepEqual(Turn.actionEnergy(g,next),Turn.actionEnergy(older,old));
 assert.equal(Turn.explainOption(g,next).pressureExperienceBonus,next.pressureExperienceBonus);
 for(const id of ['split','pass'])assert.equal(option(g,id).p,option(older,id).p);
 const blocked=structuredClone(g);Object.assign(F.get(blocked.m,marker.id),{x:54,y:34});
 assert.equal(option(blocked).pressureExperienceBonus,undefined);
 const clear=structuredClone(g);Object.assign(F.get(clear.m,marker.id),{x:45,y:34});
 assert.equal(option(clear).experienceScoreBonus,6);
 assert.equal(Turn.commit(g,g.serial,'through',b.id).user.p,next.p);
});

test('Balance II helps ordinary dribble out of pressure, not into a blocked exit or on old saves',()=>{
 const s=setup();s.p[8].matchXp=1299;assert(!F.canBalanceTwo(s,s.p[8]));s.p[8].matchXp=1300;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{controlCurve:1,balanceTwoRules:1}),a=Turn.active(g);
 assert(a.balanceTwo);assert(JSON.parse(JSON.stringify(g)).balanceTwoRules===1);
 Object.assign(a,{x:52,y:34});m.ball={x:a.x,y:a.y};assert(Turn.plan(g,58,34));
 m.players.filter(x=>x.team===1).forEach(x=>Object.assign(x,{x:91,y:65}));
 const marker=m.players.find(x=>x.team===1&&x.role==='DF');Object.assign(marker,{x:50,y:37});
 const option=(game,id='run')=>Turn.opts(game).find(x=>x.id===id);
 const older=structuredClone(g);delete older.balanceTwoRules;
 const old=option(older),next=option(g);assert(old.p>.04&&old.p<.96);
 assert(Math.abs(next.p-Math.min(.96,1/(1+Math.exp(-(Math.log(old.p/(1-old.p))+9/15)))))<1e-10);
 assert.equal(next.controlScoreBonus,9);assert(!next.balanceBonus);
 assert.deepEqual(Turn.actionEnergy(g,next),Turn.actionEnergy(older,old));
 assert.equal(Turn.explainOption(g,next).pressureBalanceBonus,next.pressureBalanceBonus);
 assert.equal(option(g,'ghost').p,option(older,'ghost').p);
 for(const xy of [[57,34],[58,37]]){
  const block=structuredClone(g);Object.assign(F.get(block.m,marker.id),{x:xy[0],y:xy[1]});
  assert.equal(option(block).pressureBalanceBonus,undefined);
 }
 const clear=structuredClone(g);Object.assign(F.get(clear.m,marker.id),{x:57,y:40});
 assert.equal(option(clear).controlScoreBonus,7);
 assert.equal(Turn.commit(g,g.serial,'run').user.p,next.p);
});

test('Focus III is earned by a real completed pass, persists for the receiver and does not stack',()=>{
 const s=setup();for(const p of s.p)p.matchXp=1400;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{focusCurve:1,afterPassRules:1}),m=g.m;
 const a=Turn.active(g),b=F.get(m,'P06'),c=F.get(m,'P07');
 assert(b.focusThree);
 for(const q of m.players.filter(x=>x.team===1))Object.assign(q,{x:93,y:60});
 Object.assign(a,{x:38,y:34});Object.assign(b,{x:38,y:23,focus:99,stress:0,conf:99,mot:99,happy:99});m.ball={x:a.x,y:a.y};
 assert(Turn.target(g,b.id));m.seed=0;
 const first=Turn.commit(g,g.serial,'pass',b.id);assert(first);assert.equal(m.owner,b.id);
 assert.deepEqual(g.afterPass,{receiver:b.id,serial:g.serial});assert(Turn.complete(g));
 const h=JSON.parse(JSON.stringify(g)),recv=Turn.active(h);
 for(const q of h.m.players.filter(x=>x.team===1))Object.assign(q,{x:93,y:60});
 Object.assign(F.get(h.m,c.id),{x:55,y:23});assert(Turn.target(h,c.id));
 const option=(game,id='pass')=>Turn.opts(game).find(x=>x.id===id);
 const older=structuredClone(h);delete older.afterPassRules;
 const old=option(older),next=option(h);assert.equal(old.focusScoreBonus,3);assert.equal(next.focusScoreBonus,7);
 assert(next.linkFocusBonus>0);assert(!next.pressureFocusBonus&&!next.focusBonus);
 assert.deepEqual(Turn.actionEnergy(h,next),Turn.actionEnergy(older,old));
 assert.equal(Turn.explainOption(h,next).linkFocusBonus,next.linkFocusBonus);
 assert.equal(option(h,'through').p,option(older,'through').p);
 const wrong=structuredClone(h);wrong.afterPass.receiver=a.id;
 assert.equal(option(wrong).p,old.p);
 const under=structuredClone(h);const marker=under.m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(marker,{x:recv.x-3,y:recv.y});
 assert.equal(option(under).focusScoreBonus,7);assert(!option(under).pressureFocusBonus);
 assert(Turn.commit(h,h.serial,'hold'));assert.equal(h.afterPass,null);
});

test('Will III boosts only ordinary shot accuracy for the retained recipient on the next turn',()=>{
 const s=setup();s.p[8].matchXp=1499;assert(!F.canWillThree(s,s.p[8]));s.p[8].matchXp=1500;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{willCurve:1,afterPassRules:1,willThreeRules:1}),a=Turn.active(g);
 assert(a.willThree);assert.equal(JSON.parse(JSON.stringify(g)).willThreeRules,1);
 Object.assign(a,{x:82,y:34,mot:90,energy:40,spent:0});m.ball={x:a.x,y:a.y};
 m.players.filter(x=>x.team===1).forEach(x=>Object.assign(x,{x:94,y:61}));
 const marker=m.players.find(x=>x.team===1&&x.role==='DF');Object.assign(marker,{x:86,y:34});
 const option=(game,id='shot')=>Turn.opts(game).find(x=>x.id===id);
 const previous=option(g);assert.equal(previous.willScoreBonus,6);
 g.afterPass={receiver:a.id,serial:g.serial};
 const fresh=option(g),old=structuredClone(g);delete old.willThreeRules;
 const baseline=structuredClone(g);Turn.active(baseline).willTwo=false;delete baseline.willThreeRules;
 const p=option(baseline).parts[0];
 assert(Math.abs(fresh.parts[0]-Math.min(.96,1/(1+Math.exp(-(Math.log(p/(1-p))+8/15)))))<1e-10);
 assert.deepEqual(fresh.parts.slice(1),previous.parts.slice(1));assert(!fresh.pressureWillBonus);
 assert.deepEqual(Turn.actionEnergy(g,fresh),Turn.actionEnergy(old,previous));
 assert.equal(Turn.explainOption(g,fresh).willScoreBonus,8);
 assert(option(g,'dragon')&&option(g,'dragon').p===option(old,'dragon').p);
 g.afterPass.serial--;assert.equal(option(g).p,previous.p);g.afterPass.serial++;
 assert.equal(Turn.commit(g,g.serial,'shot').user.p,fresh.p);assert.equal(g.afterPass,null);
});

test('A real intercepted pass hands control to cover, without another action or changing completed passes',()=>{
 const s=setup();const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{defensiveHandoffRules:1});
 const a=Turn.active(g),b=F.get(m,'P06'),cover=F.get(m,'P04');
 for(const q of m.players)if(q.team===0&&q.id!==a.id)Object.assign(q,{x:20,y:9});
 for(const q of m.players)if(q.team===1)Object.assign(q,{x:97,y:62});
 const interceptor=m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(interceptor,{x:65,y:30});
 Object.assign(a,{x:66,y:34});Object.assign(cover,{x:47,y:31});Object.assign(F.get(m,"P10"),{x:56.5,y:32.3});Object.assign(b,{x:80,y:35});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const pick=()=>Turn.opts(g).find(q=>q.id==='pass');
 const draw=n=>((Math.imul(n,1664525)+1013904233)>>>0)/4294967296;
 const seed=Array.from({length:5000},(_,i)=>i).find(i=>draw(i)>=pick().p&&draw((Math.imul(i,1664525)+1013904233)>>>0)<.1);
 assert(seed!==undefined);
 const legacy=structuredClone(g);delete legacy.defensiveHandoffRules;legacy.m.seed=m.seed=seed;
 const good=structuredClone(g);good.m.seed=0;
 Turn.commit(g,g.serial,'pass',b.id);Turn.commit(legacy,legacy.serial,'pass',b.id);Turn.commit(good,good.serial,'pass',b.id);
 assert.equal(g.m.players.find(q=>q.team===0&&q.id===cover.id).spent,0);
 assert.equal(Turn.own(g).team,1);assert.equal(g.pressOnTurn,g.serial);
 assert(Turn.complete(g)&&Turn.complete(legacy)&&Turn.complete(good));
 assert.equal(Turn.active(g).id,cover.id);assert.notEqual(Turn.active(legacy).id,cover.id);
 assert.equal(Turn.active(good).id,b.id);assert.equal(good.pressOnTurn,null);
 assert.equal(g.round,1);assert.equal(g.timeline.length,1);assert.equal(g.target,null);
 const saved=JSON.parse(JSON.stringify(g));assert.equal(Turn.active(saved).id,cover.id);
 assert(Turn.target(saved,a.id));assert.equal(Turn.active(saved).id,a.id);assert.equal(saved.round,1);
});

test('Defensive retreat is a real separate command toward our goal, with one turn and no free tackle',()=>{
 for(const half of [1,2]){
  const s=setup();const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{retreatRules:1});
  m.half=half;const a=F.get(m,'P04'),foe=m.players.find(q=>q.team===1&&q.role==='MF'),d=half===1?1:-1;
  for(const p of m.players)if(p.team===1)Object.assign(p,{x:92,y:62});
  Object.assign(a,{x:51,y:30});Object.assign(foe,{x:51+7*d,y:35});m.owner=foe.id;m.control=a.id;m.ball={x:foe.x,y:foe.y};
  const get=game=>Turn.opts(game).find(x=>x.id==='retreat');
  assert(Turn.plan(g,51+4*d,30));const safe=get(g),original=a.x;
  assert((safe.dst.x-a.x)*d< -2&&safe.d<=6.01&&safe.p===1);
  assert.notDeepEqual(safe.dst,Turn.opts(g).find(x=>x.id==='cover').dst);
  assert.equal(Turn.explainOption(g,safe).type,'retreat');assert(g.serial===1&&g.round===0);
  const old=structuredClone(g);delete old.retreatRules;assert.equal(get(old),undefined);
  const blocked=structuredClone(g);Object.assign(blocked.m.players.find(q=>q.team===1&&q.role==='DF'),safe.dst);
  assert.equal(get(blocked),undefined);
  const fx=Turn.commit(g,g.serial,'retreat');
  assert.match(fx.user.result,/отошёл к своим воротам/);assert.equal(fx.mid.owner,foe.id);
  assert.equal(fx.mid.p[a.id].x,safe.dst.x);assert.notEqual(a.x,original);
  assert(fx.rival);assert.equal(g.round,1);assert.equal(g.timeline.length,1);
 }
});

test('Shadowing closes the route from the ball to our goal without an automatic tackle',()=>{
 for(const half of [1,2]){
  const s=setup();const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{shadowRules:1});
  m.half=half;const a=F.get(m,'P04'),foe=m.players.find(q=>q.team===1&&q.role==='MF'),home=half===1?0:105,d=half===1?1:-1;
  for(const p of m.players)if(p.id!==a.id&&p.id!==foe.id)Object.assign(p,{x:92,y:62});
  Object.assign(a,{x:51,y:30});Object.assign(foe,{x:51+7*d,y:35});m.owner=foe.id;m.control=a.id;m.ball={x:foe.x,y:foe.y};
  const get=game=>Turn.opts(game).find(x=>x.id==='shadow'),cover=get(g);
  assert(cover&&Math.abs(F.dist(cover.dst,foe)-4.5)<1e-10);
  assert(F.dist(cover.dst,{x:home,y:34})<F.dist(foe,{x:home,y:34}));
  assert(!g.round&&g.serial===1);assert.equal(Turn.explainOption(g,cover).type,'shadow');
  const old=structuredClone(g);delete old.shadowRules;assert.equal(get(old),undefined);
  const blocked=structuredClone(g);Object.assign(blocked.m.players.find(q=>q.team===0&&q.id!==a.id),cover.dst);
  assert.equal(get(blocked),undefined);
  const fx=Turn.commit(g,g.serial,'shadow');
  assert.match(fx.user.result,/между соперником и воротами/);assert.equal(fx.mid.owner,foe.id);
  assert.equal(fx.mid.p[a.id].x,cover.dst.x);assert(fx.rival&&g.round===1&&g.timeline.length===1);
 }
});

test('Reading a passing lane moves the defender and only intercepts the intended missed pass',()=>{
 const s=setup();const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{laneReadRules:1});
 const a=F.get(m,'P04'),near=F.get(m,'P06'),enemies=m.players.filter(q=>q.team===1&&q.role!=='GK'),[foe,receiver]=enemies;
 for(const p of m.players)Object.assign(p,{x:91,y:65});
 Object.assign(foe,{x:60,y:34});Object.assign(receiver,{x:44,y:34});Object.assign(a,{x:52,y:39});Object.assign(near,{x:61,y:35});
 m.owner=foe.id;m.control=a.id;m.ball={x:foe.x,y:foe.y};
 const option=game=>Turn.opts(game).find(x=>x.id==='lane-read');
 const lane=option(g);assert(lane&&lane.laneTarget===receiver.id&&lane.d<=7);
 assert.equal(Turn.explainOption(g,lane).to,receiver.name);
 const previous=structuredClone(g);delete previous.laneReadRules;assert.equal(option(previous),undefined);
 const high=structuredClone(g);
 const roll=x=>((Math.imul(x,1664525)+1013904233)>>>0)/4294967296;
 high.m.seed=Array.from({length:5000},(_,i)=>i).find(i=>roll(i)>.96);
 const fx=Turn.commit(high,high.serial,'lane-read');assert(fx&&fx.mid.owner===foe.id);
 assert.equal(fx.mid.p[a.id].y,lane.dst.y);assert.equal(Turn.own(high).id,a.id);
 assert.match(fx.rival.result,/наш перехват/);assert.equal(high.round,1);
 m.seed=0;const hit=Turn.commit(g,g.serial,'lane-read');assert(hit&&hit.mid.owner===foe.id);
 assert(!hit.rival.result.includes('наш перехват'));assert.equal(g.round,1);
});

test('Rhythm III replaces lower bonuses only for the retained recipient on the next turn',()=>{
 const s=setup();s.p[8].matchXp=1599;assert(!F.canRhythmThree(s,s.p[8]));s.p[8].matchXp=1600;
 const g=Turn.create(Squad.dress(s,F.match(s,rows,22)),{controlCurve:1,rhythmTwoRules:1,rhythmThreeRules:1,afterPassRules:1});
 const a=Turn.active(g);assert(a.rhythmThree);
 g.m.players.filter(q=>q.team===1).forEach(q=>Object.assign(q,{x:91,y:65}));
 const df=g.m.players.find(q=>q.team===1&&q.role==='DF');Object.assign(df,{x:a.x+4,y:a.y});
 const hold=g=>Turn.opts(g).find(q=>q.id==='hold');
 const base=hold(g);g.cleanPassRun=2;
 assert.equal(hold(g).controlScoreBonus,7);
 g.afterPass={receiver:a.id,serial:g.serial};
 const linked=hold(JSON.parse(JSON.stringify(g)));assert.equal(linked.controlScoreBonus,9);
 assert(!linked.pressureRhythmBonus&&!linked.rhythmBonus);
 assert(Math.abs(linked.p-Math.min(.96,1/(1+Math.exp(-(Math.log(base.p/(1-base.p))+9/15)))))<1e-10);
 assert.deepEqual(Turn.actionEnergy(g,linked),Turn.actionEnergy(g,base));
 assert.equal(Turn.explainOption(g,linked).linkRhythmBonus,linked.linkRhythmBonus);
 const old=structuredClone(g);delete old.rhythmThreeRules;assert.equal(hold(old).controlScoreBonus,7);
 old.rhythmThreeRules=1;old.afterPass.receiver='P01';assert.equal(hold(old).controlScoreBonus,7);
 old.afterPass.receiver=a.id;old.afterPass.serial--;assert.equal(hold(old).controlScoreBonus,7);
 g.cleanPassRun=1;assert.equal(hold(g).controlScoreBonus,9);
 assert.equal(Turn.commit(g,g.serial,'hold').user.p,linked.p);assert.equal(g.afterPass,null);
});

test('Live possession loss hands off to goal-side cover even without a pass, but not at a stoppage',()=>{
 const make=(v,action)=>{
  const s=setup(),m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{defensiveHandoffRules:v});
  const a=Turn.active(g),cover=F.get(m,'P04'),decoy=F.get(m,'P10'),enemies=m.players.filter(q=>q.team===1);
  m.players.filter(q=>q.team===0).forEach(q=>Object.assign(q,{x:20,y:9}));
  enemies.forEach(q=>Object.assign(q,{x:97,y:62}));
  Object.assign(enemies.find(q=>q.role==='DF'),{x:65,y:30});Object.assign(a,{x:66,y:34});
  Object.assign(cover,{x:47,y:31});Object.assign(decoy,{x:56.5,y:32.3});m.ball={x:a.x,y:a.y};
  const move=Turn.opts(g).find(q=>q.id===action);assert(move);
  const draw=n=>((Math.imul(n,1664525)+1013904233)>>>0)/4294967296;
  m.seed=Array.from({length:5000},(_,i)=>i).find(i=>draw(i)>move.p&&draw((Math.imul(i,1664525)+1013904233)>>>0)<.1);assert(Number.isInteger(m.seed));
  return {g,cover,move};
 };
 for(const action of ['hold','run','shot']){
  const {g,cover,move}=make(2,action),{g:old}=make(1,action);
  assert(Turn.commit(g,g.serial,action));assert(Turn.commit(old,old.serial,action));
  assert(Turn.complete(g));assert(Turn.complete(old));
  assert.equal(g.round,1);assert.equal(g.timeline.length,1);
  if(action==='shot'){
   assert(g.restart);assert(!g.autoDefender);assert.equal(g.pressOnTurn,null);
  }else{
   assert.equal(Turn.own(g).team,1);assert.equal(Turn.active(g).id,cover.id);
   assert.deepEqual(g.autoDefender,{id:cover.id,serial:g.serial,afterLoss:true});
   assert.equal(cover.spent,0);assert.notEqual(Turn.active(old).id,cover.id);
  }
 }
});

test('Experience III improves a clean through ball only for the latest retained receiver',()=>{
 const s=setup();s.p[8].matchXp=1699;assert(!F.canExperienceThree(s,s.p[8]));s.p[8].matchXp=1700;
 const m=Squad.dress(s,F.match(s,rows,22)),g=Turn.create(m,{experienceCurve:1,experienceTwoRules:1,experienceThreeRules:1,afterPassRules:1}),a=Turn.active(g),b=F.get(m,'P11');
 assert(a.experienceThree);Object.assign(a,{x:50,y:34});Object.assign(b,{x:69,y:34});m.ball={x:a.x,y:a.y};assert(Turn.target(g,b.id));
 const enemies=m.players.filter(x=>x.team===1);enemies.forEach(x=>Object.assign(x,{x:91,y:65}));const marker=enemies.find(x=>x.role==='DF');Object.assign(marker,{x:47,y:35});
 const option=(game,id='through')=>Turn.opts(game).find(x=>x.id===id);
 g.afterPass={receiver:a.id,serial:g.serial};
 const old=structuredClone(g);delete old.experienceThreeRules;
 const linked=option(g);assert.equal(linked.experienceScoreBonus,10);assert.equal(option(old).experienceScoreBonus,8);
 assert(!linked.experienceBonus&&!linked.pressureExperienceBonus);
 assert.deepEqual(Turn.actionEnergy(g,linked),Turn.actionEnergy(old,option(old)));
 assert.equal(Turn.explainOption(g,linked).linkExperienceBonus,linked.linkExperienceBonus);
 for(const id of ['pass','loft'])assert.equal(option(g,id).p,option(old,id).p);
 g.afterPass.serial--;assert.equal(option(g).p,option(old).p);g.afterPass.serial++;
 const screened=structuredClone(g);Object.assign(screened.m.players.find(q=>q.id===marker.id),{x:61,y:34});assert(!option(screened).linkExperienceBonus);
 assert.equal(Turn.commit(g,g.serial,'through',b.id).user.p,linked.p);
});

test('Defensive positioning and the through pass use distinct compact command icons',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const {matchIcons,quickText}=require('node:vm').runInNewContext(source.slice(source.indexOf('const matchIcons='),source.indexOf('function splitQuickActions('))+';({matchIcons,quickText});');
 const keys=['cover','retreat','shadow','lane-read','tackle','slide','hold','through','pass'].map(id=>quickText[id][0]).concat(['play','next']);
 assert.equal(new Set(keys).size,keys.length);
 assert.equal(new Set(keys.map(k=>matchIcons[k])).size,keys.length);
 assert.equal(quickText['lane-read'][1],'Линия');
 assert.match(source,/\[icon,short\]=movementCaption\(x,g\.plan\)/);
 assert.match(source,/mini\('morePage','next'/);
});

test('New career plays the yard and street in order and preserves one branching decision',()=>{
 const s=Story.beginRoad(setup()),old=setup(),coins=s.coins;delete s.campaign.district;assert(Story.pickFirstBall(s,'borrow'));
 assert.equal(Story.roadStage(old),null);assert.equal(Story.roadStage(s),'solo');assert(!Story.roadFixture(s,'yard'));
 assert.equal(Story.soloShot(s,'right').hit,false);
 for(const lane of Story.soloTargets)assert(Story.soloShot(s,lane).hit);
 assert.equal(Story.roadStage(s),'invite');assert(!Story.soloShot(s,'left'));
 const key=F.pairKey('P09','P10');assert(!Story.inviteRoad(s,'nope'));assert(Story.inviteRoad(s,'ren'));
 assert.equal(s.links[key],1);assert(!Story.inviteRoad(s,'leo'));assert.equal(Story.roadStage(s),'pair');
 for(const a of ['feet','right','shot'])assert(Story.pairChoice(s,a).ok);assert.equal(s.links[key],2);assert.equal(Story.roadStage(s),'yard-recruit');assert(Story.pickYard(s,'recruit','dan'));assert(Story.pickYard(s,'captain','dan'));assert(Story.pickYard(s,'role','midfield'));assert.equal(Story.roadStage(s),'yard');
 assert(!Story.roadFixture(s,'street'));assert(!Story.chooseRoad(s,'open'));
 function play(id,seed){
  const round=Story.roadFixture(s,id),m=F.match(s,L.opponentRows(rows,L.club(round.club)),seed);
  m.storyFixture=id;const g=Turn.create(m,{short:true});assert(MatchSave.begin(s,g,'short'));
  assert(!Story.recordRoad(s,m));
  while(g.phase!=='end'){
   if(g.phase==='half'){assert(Turn.half(g));continue;}
   const opt=Turn.opts(g).find(q=>!q.tired);assert(opt);assert(Turn.commit(g,g.serial,opt.id,opt.to??''));assert(Turn.complete(g));
  }
  assert(g.round===6);
  assert.equal(MatchSave.settle(s,g,x=>Story.recordRoad(s,x)?1:0),1);
  assert.equal(MatchSave.settle(s,g,()=>{assert.fail('duplicate match result')}),1);
  assert(!Story.recordRoad(s,m));assert(MatchSave.clear(s,m.matchId));
 }
 play('yard',6284);
 assert.equal(Story.roadStage(JSON.parse(JSON.stringify(s))),'decision');assert(!Story.roadFixture(s,'street'));
 const h=Story.hero(s);h.conf=50;h.energy=55;assert(Story.chooseRoad(s,'trial'));assert.equal(h.conf,58);assert.equal(h.energy,50);
 assert(!Story.chooseRoad(s,'open'));assert.equal(s.campaign.route,'trial');
 play('street',9032);
 assert.equal(Story.roadStage(s),'city');assert.deepEqual(Object.keys(s.campaign.results),['yard','street']);
 assert.equal(s.coins,coins);assert.equal(s.played,0);assert.equal(L.ensure(s).results.length,0);
 assert.equal(Story.road.at(-1).id,'owner');
});

test('Solo introduction migrates only untouched stories and preserves progress across a reload',()=>{
 const s=setup();s.campaign={version:1,results:{},route:null};Story.prepareRoadIntro(s);
 assert.equal(Story.soloShot(s,'left').goals,1);
 const resumed=JSON.parse(JSON.stringify(s));Story.prepareRoadIntro(resumed);
 assert.equal(Story.soloShot(resumed,'right').goals,2);
 assert.equal(Story.soloShot(resumed,'middle').goals,3);
 assert(Story.inviteRoad(resumed,'leo'));assert.equal(resumed.links[F.pairKey('P09','P06')],1);
 const before=setup();before.campaign={version:1,results:{yard:{score:[0,0]}},route:null};Story.prepareRoadIntro(before);
 assert(!before.campaign.solo);assert.equal(Story.roadStage(before),'decision');
 const pending=setup();pending.campaign={version:1,results:{},route:null};pending.pendingMatch={version:1};
 Story.prepareRoadIntro(pending);assert(!pending.campaign.solo);
});

test('City club supplies are optional, settle once and advance only after an actual league receipt',()=>{
 const make=()=>{const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};return s};
 const s=make(),alt=make();alt.coins=12;
 assert.equal(Story.roadStage(s),'city');
 assert(!Story.cityDecision(alt,'repair'));assert.equal(alt.coins,12);
 assert(Story.cityDecision(alt,'borrow'));assert.equal(alt.coins,12);assert.equal(alt.coinLedger,undefined);
 const prev=s.coins;assert(Story.cityDecision(s,'repair'));assert.equal(s.coins,prev-90);assert.equal(s.coinLedger[0].delta,-90);
 assert(!Story.cityDecision(s,'borrow'));assert.equal(s.coinLedger.length,1);
 assert.equal(Story.roadStage(s),'city-debut');
 F.advance(s);const f=L.available(s),m={phase:'FINISHED',fixture:f.key,matchId:'city-debut',score:[1,1],storyCity:true};
 assert(!Story.recordCity(s,m));assert(L.record(s,m));
 assert(!Story.recordCity(s,{...m,storyCity:false}));assert(Story.recordCity(s,m));assert(!Story.recordCity(s,m));
 assert.equal(Story.roadStage(s),'pro');assert.equal(L.ensure(s).results.length,1);
 assert.equal(L.standings(L.ensure(s)).find(x=>x.id==='ray').pts,1);
 assert.equal(JSON.parse(JSON.stringify(s)).campaign.results.city.fixture,f.key);
});

test('First partnership teaches different pass routes and persists one earned link',()=>{
 for(const [friend,player,wrong,right,side] of [['ren','P10','lead','feet','right'],['leo','P06','feet','lead','left']]){
  let s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const x of Story.soloTargets)assert(Story.soloShot(s,x).hit);
  assert(Story.inviteRoad(s,friend));const key=F.pairKey('P09',player);
  assert.equal(Story.pairScene(s).answer,right);assert.equal(s.links[key],1);
  assert.deepEqual(Story.pairChoice(s,wrong),{ok:false,done:false});assert.equal(s.campaign.solo.lesson,0);
  assert(Story.pairChoice(s,right).ok);s=JSON.parse(JSON.stringify(s));
  assert.equal(Story.pairScene(s).answer,side);assert(Story.pairChoice(s,side).ok);
  assert(Story.pairChoice(s,'shot').done);assert.equal(s.links[key],2);assert.equal(Story.pairChoice(s,'shot'),null);
  assert.equal(Story.roadStage(s),'yard-recruit');assert.equal(s.coins,1000);
 }
});

test('Yard captain and protagonist role change the actual match but not the club roster',()=>{
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const x of Story.soloTargets)Story.soloShot(s,x);Story.inviteRoad(s,'ren');for(const a of ['feet','right','shot'])Story.pairChoice(s,a);
 assert(!Story.roadFixture(s,'yard'));assert(!Story.pickYard(s,'role','forward'));assert(Story.pickYard(s,'recruit','dan'));assert(Story.pickYard(s,'captain','dan'));assert(!Story.pickYard(s,'captain','ren'));
 const alt=structuredClone(s);assert(Story.pickYard(alt,'role','forward'));assert(Story.pickYard(s,'role','midfield'));
 for(const [state,role,style] of [[s,'MF','possession'],[alt,'FW','counter']]){
  const m=F.match(state,rows,22);assert(Story.roadFixture(state,'yard'));assert(Story.applyYardSetup(state,m));
  assert.equal(m.players.length,22);assert.equal(new Set(m.players.map(q=>q.id)).size,22);
  assert.equal(new Set(m.players.filter(q=>q.team===0).map(q=>q.slot)).size,11);
  assert.equal(F.get(m,'P09').role,role);assert.equal(Squad.matchCaptain(m).id,'P02');assert.equal(m.playStyle,style);
  const g=Turn.create(m,{short:true});assert.equal(Turn.active(g).id,'P09');
  assert.equal(F.get(m,'P08').role,role==='MF'?'FW':'MF');
  assert.equal(Story.hero(state).role,'FW');assert.equal(state.coins,1000);assert(!state.captain);
 }
});

test('Yard recruiting changes real keeper or defender and loss still advances the story',()=>{
 for(const [choice,canon,absent,local,role] of [['kai','P01','P02','Y102','DF'],['dan','P02','P01','Y101','GK']]){
  let s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const x of Story.soloTargets)Story.soloShot(s,x);Story.inviteRoad(s,'ren');for(const a of ['feet','right','shot'])Story.pairChoice(s,a);
  assert(Story.pickYard(s,'recruit',choice));assert(!Story.pickYard(s,'recruit',choice==='kai'?'dan':'kai'));
  s=JSON.parse(JSON.stringify(s));assert(Story.pickYard(s,'captain',choice));assert(Story.pickYard(s,'role','forward'));
  const m=F.match(s,rows,91);m.storyFixture='yard';assert(Story.applyYardSetup(s,m));
  assert.equal(m.yardRecruit,canon);assert.equal(Squad.matchCaptain(m).id,canon);
  assert(!F.get(m,absent));assert.equal(F.get(m,local).role,role);
  assert.equal(m.players.length,22);assert.equal(new Set(m.players.map(x=>x.id)).size,22);
  assert(s.p.some(x=>x.id===absent));assert(!s.p.some(x=>x.id===local));
  const g=Turn.create(m,{short:true});assert(Turn.commit(g,g.serial,'hold'));assert(Turn.complete(g));
  assert(MatchSave.begin(s,g,'short'));const future=MatchSave.read(JSON.parse(JSON.stringify(s))).g;
  assert.equal(future.m.yardRecruit,canon);assert.equal(future.round,1);
  m.phase='FINISHED';m.score=[0,1];assert(Story.recordRoad(s,m));assert.equal(Story.roadStage(s),'decision');
  assert.equal(s.campaign.results.yard.outcome,'loss');assert.equal(s.coins,1000);
 }
});

test('1,000 league seasons preserve results, squad and money exactly once with bounded save size',()=>{
 const s=Story.beginRoad(setup());L.ensure(s);s.links={'P09:P10':2};const ids=s.p.map(x=>x.id);
 const seen=new Set(),moves=new Set();
 for(let i=0;i<1000;i++){
  const l=L.ensure(s),start=s.coins,mode=i%12;
  while(L.next(s)){
   const f=L.next(s);s.day=f.day;const id='proof-'+f.key;
   assert(!seen.has(id));seen.add(id);
   const score=mode<4?[4,0]:mode<6?[0,4]:[f.round%3,(f.round+1)%3];
   const m={phase:'FINISHED',fixture:f.key,matchId:id,weather:f.weather,score};
   assert(L.record(s,m));assert(!L.record(s,m));
  }
  moves.add(L.outcome(l).movement);assert.equal(s.coins-start,l.award);
  assert(L.rollSeason(s));assert(!L.rollSeason(s));assert.equal(s.league.number,i+2);
 }
 assert.equal(seen.size,14000);assert.deepEqual([...moves].sort(),['champion','down','stay','up']);
 assert.deepEqual(s.p.map(x=>x.id),ids);assert.equal(s.links['P09:P10'],2);
 assert.equal(s.leagueChronicle.length,1000);assert.equal(s.leagueHistory.length,8);
 assert(Buffer.byteLength(JSON.stringify(s))<300000);
 const page=L.archiveFind(s,1);const first=L.archivePage(JSON.parse(JSON.stringify(s)),page).rows.find(x=>x.number===1);
 assert.equal(first.rank,1);assert.equal(first.award,450);assert.equal(first.pts,42);assert.equal(first.w,14);
 assert.equal(L.archiveFind(s,999),null);
});

test('Starting a new archive imports known older results but never invents missing seasons',()=>{
 const s=setup();s.leagueHistory=[{number:42,level:0,rank:3,award:240,movement:'stay'}];
 const l=L.ensure(s);l.number=43;
 while(L.next(s)){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:f.key,score:[2,0]}));}
 assert(L.rollSeason(s));
 assert.deepEqual(s.leagueChronicle.map(x=>x.number),[43,42]);
 assert(!Object.hasOwn(s.leagueChronicle.find(x=>x.number===42),'pts'));assert.equal(L.archiveFind(s,1),null);
});

test('District group, knockout and second chance advance only from real stage receipts',()=>{
 const make=()=>{const s=setup();s.campaign={version:1,route:'open',results:{yard:{matchId:'yard',score:[0,0]}},district:{version:1,group:[],knockout:[],state:'group'}};return s;};
 const send=(s,score,pk)=>{
  const f=Story.roadFixture(s,'street'),m={storyFixture:'street',storyDistrictKey:f.districtKey,phase:'FINISHED',matchId:f.districtKey,score,penalties:pk};
  assert(!Story.recordRoad(s,{...m,storyDistrictKey:'wrong'}));
  if(f.knockout&&score[0]===score[1])assert(!Story.recordRoad(s,{...m,penalties:[2,2]}));
  assert(Story.recordRoad(s,m));assert(!Story.recordRoad(s,m));return f;
 };
 for(const mode of ['win','group-loss','semi-loss','final-loss']){
  const s=make(); for(let i=0;i<3;i++){assert.equal(send(s,mode==='group-loss'?[0,2]:[2,0]).districtKey,'D-G'+(i+1));assert.equal(Story.roadStage(s),'street');}
  const standings=Story.districtTable(s),row=standings.find(x=>x.id==='ray');assert.equal(row.p,3);assert.equal(row.pts,mode==='group-loss'?0:9);
  if(mode==='group-loss'){assert.equal(send(s,[0,3]).districtKey,'D-TRY');assert.equal(s.campaign.results.street.qualification,'trial');}
  else{
   assert.equal(send(s,[1,1],mode==='semi-loss'?[4,5]:[5,4]).districtKey,'D-SF');
   if(mode==='semi-loss'){assert.equal(send(s,[0,3]).districtKey,'D-TRY');assert.equal(s.campaign.results.street.qualification,'trial');}
   else{assert.equal(send(s,[1,1],mode==='final-loss'?[3,5]:[5,3]).districtKey,'D-F');assert.equal(s.campaign.results.street.qualification,mode==='final-loss'?'runner-up':'champion');}
  }
  assert.equal(Story.roadStage(JSON.parse(JSON.stringify(s))),'city');assert.equal(s.coins,1000);assert.equal(s.played,0);
 }
 const s=make(),m=F.match(s,rows,4);m.storyDistrictKnockout=true;
 const g=Turn.create(m,{short:true});g.phase='show';g.round=6;m.score=[0,0];assert(Turn.complete(g));assert.equal(g.phase,'shoot');
 assert.equal(g.round,6);assert(!g.extra);
});

test('National chapter needs an actual promotion after city debut; relegation keeps the historical milestone',()=>{
 const s=setup();s.campaign={version:1,route:'open',city:{route:'borrow'},results:{yard:{},street:{},city:{season:1}}};
 const play=(score,n=14)=>{for(let i=0;i<n;i++){const f=L.next(s);s.day=f.day;
  assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'promotion-'+f.key,score}));}};
 assert.equal(Story.roadStage(s),'pro');play([0,5]);
 assert.equal(L.outcome(s.league).movement,'stay');assert(L.rollSeason(s));assert.equal(Story.roadStage(s),'pro');
 play([5,0],13);assert(!L.rollSeason(s));assert.equal(L.nationalPromotion(s),null);
 play([5,0],1);assert.equal(L.outcome(s.league).movement,'up');assert.equal(Story.roadStage(s),'pro');
 assert(L.rollSeason(s));assert.equal(s.league.level,1);assert.equal(Story.roadStage(s),'national');
 assert.deepEqual(L.nationalPromotion(s),{number:2,level:0,rank:1,movement:'up'});
 const old=JSON.parse(JSON.stringify(s));delete old.campaign.nationalPromotion;old.leagueHistory=[];assert.equal(Story.roadStage(old),'national');
 old.campaign.results.city.season=3;assert.equal(Story.roadStage(old),'pro');
 play([0,5]);assert.equal(L.outcome(s.league).movement,'down');assert(L.rollSeason(s));assert.equal(s.league.level,0);
 const reopened=JSON.parse(JSON.stringify(s));reopened.leagueChronicle=[];reopened.leagueHistory=[];
 assert.equal(Story.roadStage(reopened),'national');assert.equal(L.nationalPromotion(reopened).number,2);
});

test('International away rounds use the host city, local forecast and actual pitch; home rounds keep Aurora',()=>{
 const s=setup(),l=L.ensure(s);l.level=2;
 const all=L.rounds(l).map((_,i)=>L.fixture(l,i));
 const away=all.filter(x=>x.away==='ray'),home=all.filter(x=>x.home==='ray');
 assert.equal(new Set(away.map(x=>x.place)).size,7);
 assert(home.every(x=>x.place===undefined&&x.surface===undefined&&x.weather===F.forecastWeather(x.day,'aurora')));
 assert(away.every(x=>x.weather===F.forecastWeather(x.day,x.climate)));
 const porto=away.find(x=>x.place.includes('Лиссабон')),seoul=away.find(x=>x.place.includes('Сеул'));
 assert.equal(porto.surface,'coastal');assert.equal(seoul.surface,'deep');
 assert(F.surfaceSpeed(porto.surface,'дождь')>F.surfaceSpeed(seoul.surface,'дождь'));
 const tally=(key,w)=>Array.from({length:1120},(_,i)=>F.forecastWeather(i+1,key)).filter(x=>x===w).length;
 assert(tally('atlantic','ветер')>tally('aurora','ветер'));
 assert(tally('continental','снег')>tally('aurora','снег'));
 assert(tally('mediterranean','жара')>tally('aurora','жара'));
 assert.deepEqual(L.fixture(JSON.parse(JSON.stringify(l)),porto.index),porto);
});

test('First ball has three routes, one optional debit and a persistent repair step without buying ability',()=>{
 const make=()=>Story.beginRoad(setup()), buy=make(), repair=make(), loan=make();
 assert.equal(Story.roadStage(buy),'first-ball');assert.equal(Story.soloShot(buy,'left'),null);
 assert(!Story.pickFirstBall(buy,'__proto__'));const skills=JSON.stringify(buy.p);
 assert(Story.pickFirstBall(buy,'buy'));assert.equal(buy.coins,965);assert(!Story.pickFirstBall(buy,'buy'));
 assert.equal(JSON.stringify(buy.p),skills);assert.equal(Story.roadStage(buy),'solo');
 assert(Story.pickFirstBall(repair,'repair'));assert.equal(repair.coins,1000);assert.equal(Story.roadStage(repair),'pump-ball');
 const copy=JSON.parse(JSON.stringify(repair));assert.equal(Story.roadStage(copy),'pump-ball');assert(Story.pumpFirstBall(copy));
 assert(!Story.pumpFirstBall(copy));assert.equal(Story.roadStage(copy),'solo');assert.equal(copy.coins,1000);
 loan.coins=0;assert(!Story.pickFirstBall(loan,'buy'));assert(Story.pickFirstBall(loan,'borrow'));assert.equal(Story.roadStage(loan),'solo');
 for(const s of [buy,copy,loan]){for(const t of Story.soloTargets)assert(Story.soloShot(s,t).hit);assert.equal(Story.roadStage(s),'invite');}
 const old=make();delete old.campaign.firstBall;assert(Story.soloShot(old,'left').hit);Story.prepareRoadIntro(old);assert.equal(old.campaign.solo.goals,1);
});

test('Optional pre-training help persists, improves only the chosen link and changes the team dialogue',()=>{
 const make=id=>{const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const t of Story.soloTargets)Story.soloShot(s,t);assert(Story.inviteRoad(s,id));return s;};
 const ren=make('ren'),leo=make('leo'),noHelp=make('ren');
 assert(Story.friendPrep(ren).can);assert(Story.helpFriend(ren,'friend'));assert(Story.helpFriend(leo,'together'));
 const live=JSON.parse(JSON.stringify(ren));
 assert(!Story.helpFriend(live,'friend'));assert.equal(live.coins,1000);assert.equal(live.campaign.solo.lesson,0);
 assert.equal(F.bond(live.p[8],'P10').trust,8);assert.equal(F.bond(leo.p[8],'P06').trust,4);
 assert.equal(F.bond(live.p[8],'P06').trust,0);assert.match(Story.friendPrep(live).receipt,/Рен/);
 assert.equal(F.match(live,rows,31).links['P09:P10'],2);assert.equal(F.match(noHelp,rows,31).links['P09:P10'],1);
 assert(Story.pairChoice(noHelp,'feet').ok);assert(!Story.helpFriend(noHelp,'friend'));
 for(const step of ['feet','right','shot'])assert(Story.pairChoice(live,step).ok);
 assert.equal(Story.roadStage(live),'yard-recruit');assert.match(Story.friendPrep(live).plan.later,/Рен приводит/);
});

test('Second club purchase requires a recorded world trophy, separate lineup and budget, and each scheduled simulation settles once',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=5000;assert.equal(N.quote(s,'harbor'),null);assert(!N.acquire(s,'harbor'));
 s.worldFinals=[{key:'W4-final',season:4,id:'final-one',score:[3,3],penalties:[4,3],won:true}];
 assert(N.gate(s));assert.equal(N.quote({...s,coins:2849},'harbor').available,false);assert(!N.acquire({...s,pendingMatch:{}},'harbor'));
 const names=s.p.map(x=>x.id);assert(N.acquire(s,'harbor'));assert.equal(s.coins,2600);assert(!N.acquire(s,'cedar'));assert.equal(s.coins,2600);
 const c=N.state(s);assert.equal(c.budget,460);assert(c.players.every(x=>!names.includes(x.id)));assert.deepEqual(s.p.map(x=>x.id),names);
 assert(!N.swap(s,'harbor-2','harbor-13'));assert(N.swap(s,'harbor-2','harbor-12'));assert(!N.swap(s,'harbor-3','harbor-12'));
 const f=N.next(s);assert.equal(N.play(s,f.key),null);s.day=f.day;
 const control=structuredClone(s),beforePeek=JSON.stringify(s);
 const cautious=N.simulationChances(s,'caution'),balanced=N.simulationChances(s,'balanced'),attack=N.simulationChances(s,'attack');
 assert.equal(JSON.stringify(s),beforePeek);assert.equal(N.simulationChances(s,'__proto__'),null);
 assert(attack.attackChance>balanced.attackChance&&balanced.attackChance>cautious.attackChance);
 assert(attack.defenceChance<balanced.defenceChance&&balanced.defenceChance<cautious.defenceChance);
 assert(N.selectPlan(s,'attack'));const r=N.play(s,f.key),base=N.play(control,f.key);
 assert.deepEqual(attack,{attackChance:r.attackChance,defenceChance:r.defenceChance});
 assert(r.attackChance>base.attackChance);assert(r.defenceChance<base.defenceChance);assert.equal(c.budget,r.before+r.income-r.wage);
 assert.equal(s.coins,2600);assert.equal(L.ensure(s).results.length,0);assert.equal(N.play(s,f.key),null);
 const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(N.next(restored),N.next(s));assert.equal(N.state(restored).results.length,1);
 for(let i=0;i<5;i++){const f=N.next(restored);restored.day=f.day;assert(N.play(restored,f.key));}
 assert.equal(N.next(restored),null);assert.equal(N.state(restored).results.length,6);assert.deepEqual(restored.p.map(x=>x.id),names);
});

test('Second club standings settle all four participants and roll 1,000 seasons without replay or changing the primary club',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=5000;s.worldFinals=[{key:'W4-final',season:4,id:'final-one',score:[2,1],won:true}];assert(N.acquire(s,'harbor'));
 const c=N.state(s),original=structuredClone(s.p),roles=c.players.map(x=>x.role),ids=new Set(),levels=new Set();
 delete c.season;delete c.level;assert.equal(N.season(c),1);
 for(let year=1;year<=1000;year++){
  assert.equal(N.season(c),year);assert(!N.roll(s,year));
  for(let turn=0;turn<6;turn++){
   const f=N.next(s);assert(!ids.has(f.key));ids.add(f.key);s.day=f.day;
   assert(N.play(s,f.key));
   assert(N.standings(s).every(x=>x.played===turn+1));
  }
  const done=N.verdict(s),cash=c.budget;levels.add(done.to);
  assert(!N.roll(s,year+1));assert(N.roll(s,year));assert(!N.roll(s,year));
  assert.equal(c.budget,cash);assert(c.archive[0].season===year);
 }
 assert.equal(ids.size,6000);assert(levels.size>1);assert.deepEqual(c.players.map(x=>x.role),roles);assert.equal(new Set(c.lineup).size,11);assert(c.lineup.every(id=>c.players.some(x=>x.id===id)));assert(c.retired.length<=32);
 assert.deepEqual(s.p,original);assert.equal(s.coins,2600);assert.equal(c.archive.length,1000);
 assert.equal(c.archive.filter(row=>Array.isArray(row.cash)).length,128);
 assert.equal(N.archiveBudget(c,N.archiveLookup(c,872)),null);
 assert(N.archiveBudget(c,N.archiveLookup(c,873)));
 assert(Buffer.byteLength(JSON.stringify(s))<100000);assert.equal(N.season(JSON.parse(JSON.stringify(c))),1001);
});

test('Second club plays a real saved 11-on-11 and only its budget settles, once',()=>{
 const N=require('./dist/network'),M=require('./dist/matchsave'),s=setup();
 s.coins=5000;s.worldFinals=[{key:'W4-final',season:4,id:'final-one',score:[2,1],won:true}];assert(N.acquire(s,'cedar'));
 const f=N.next(s);assert(!N.createMatch(s,f.key,21));s.day=f.day;
 const original=JSON.stringify(s.p), m=N.createMatch(s,f.key,21), c=N.state(s);
 assert.equal(m.players.length,22);assert.equal(new Set(m.players.map(x=>x.id)).size,22);
 assert.equal(m.homeName,'Сидар Киото');assert(m.players.filter(x=>x.team===0).every(x=>x.id.startsWith('cedar-')));
 const g=Turn.create(m,{energyRules:2,weatherRules:1});assert(M.begin(s,g,'network'));
 assert.equal(N.play(s,f.key),null);assert.equal(N.recordMatch(s,m),null);
 const replay=JSON.parse(JSON.stringify(s)),saved=M.read(replay).g;assert.equal(saved.m.networkKey,f.key);
 let i=0;
 while(saved.phase!=='end'&&i++<100){
  if(saved.phase==='show')Turn.complete(saved);
  else if(saved.phase==='half')Turn.half(saved);
  else if(saved.phase==='storm')Turn.resumeStorm(saved,saved.serial);
  else if(saved.phase==='choose'){const opt=Turn.opts(saved).find(o=>o.id!=='shootout'&&!o.disabled&&o.id!=='pairpass');assert(opt);assert(Turn.commit(saved,saved.serial,opt.id,opt.to));}
 }
 assert.equal(saved.phase,'end');assert.equal(saved.m.phase,'FINISHED');assert(N.canRecord(replay,saved.m));assert(!N.canRecord(replay,{...saved.m,networkKey:'other'}));
 let count=0;const settle=(m,kind)=>{assert.equal(kind,'network');count++;const r=N.recordMatch(replay,m);assert.equal(r.mode,'played');return r.after-r.before;};
 const earn=M.settle(replay,saved,settle);assert.equal(M.settle(replay,saved,settle),earn);assert.equal(count,1);
 assert.equal(N.state(replay).budget,c.budget+earn);assert.equal(replay.coins,1800);assert.equal(JSON.stringify(replay.p),original);
 assert.equal(N.standings(replay).find(t=>t.own).played,1);
});

test('Second-club players age on completed seasons, veterans mentor, and academy graduates have their own identity and rating',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=5000;s.worldFinals=[{key:'W4-final',season:4,id:'winner',score:[2,1],won:true}];assert(N.acquire(s,'harbor'));
 const c=N.state(s),veteran=c.players[2],reserve=c.players[11],youth=c.players[10],first=s.p.map(x=>[x.id,x.age,x.skills]);
 delete veteran.age;assert.equal(N.age(veteran,2),34);
 const play=()=>{for(let x=0;x<6;x++){const f=N.next(s);s.day=f.day;assert(N.play(s,f.key));}};
 play();assert(N.roll(s,1));const grad=c.players[2];assert.notEqual(grad.id,veteran.id);assert.equal(grad.role,veteran.role);assert(grad.age<=19);assert.notEqual(grad.rating,veteran.rating);
 assert.equal(c.mentor.name,veteran.name);assert.equal(c.retired[0].id,veteran.id);assert.equal(c.lineup[2],grad.id);
 assert.equal(c.players[10].rating,youth.rating+1);assert.equal(c.players[11].rating,reserve.rating);
 play();assert(N.roll(s,2));assert.equal(c.players[2].rating,grad.rating+2);assert.equal(c.players[2].age,grad.age+1);
 assert.deepEqual(s.p.map(x=>[x.id,x.age,x.skills]),first);assert.equal(s.coins,2600);
});

test('A loan reserves the original contract, moves an actual player into one squad, and returns with growth next season',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=5000;s.worldFinals=[{key:'W4-final',season:4,id:'winner',score:[2,1],won:true}];assert(N.acquire(s,'harbor'));
 Squad.ensure(s);const c=N.state(s),original=Squad.known(s,'P24'),before=Squad.contractCount(s),slot=c.lineup[1];
 assert(N.loanOptions(s).some(x=>x.id===original.id));
 const snapshot=JSON.stringify(s),quote=N.loanPreview(s,original.id);
 assert.deepEqual([quote.role,quote.availableFrom,quote.season],['ЗЩ',s.day+1,1]);assert.equal(JSON.stringify(s),snapshot);
 assert(N.loanPlayer(s,original.id));assert.equal(N.loanPreview(s,original.id),null);assert(!N.loanPlayer(s,'P25'));
 assert.equal(c.players.find(p=>p.id===original.id).rating,quote.rating);
 assert.equal(Squad.pool(s).length,before-1);assert.equal(Squad.contractCount(s),before);
 assert(!Squad.known(s,original.id));assert(Squad.loaned(s,original.id));assert(!Squad.matchPlan(s).slots.some(x=>x.id===original.id));
 assert(!N.swap(s,slot,original.id));s.day=N.next(s).day;assert(N.swap(s,slot,original.id));
 const m=N.createMatch(s,N.next(s).key,20);assert.deepEqual(F.get(m,original.id).skills,original.skills);
 for(let i=0;i<6;i++){const f=N.next(s);s.day=f.day;assert(N.play(s,f.key));}
 const saved=JSON.parse(JSON.stringify(s)),day=saved.day;assert(N.roll(saved,1));assert(!Squad.loaned(saved,original.id));
 assert(!N.state(saved).players.some(p=>p.id===original.id));assert.equal(Squad.contractCount(saved),before);
 const returned=Squad.known(saved,original.id);assert.equal(returned.skills.tackle,Math.min(100,original.skills.tackle+1));
 assert.equal(returned.networkPlayedDay,day);assert(!Squad.matchPlan(saved).slots.some(x=>x.id===original.id));
 assert.equal(N.state(saved).lastLoan.starts,6);assert.equal(saved.coins,2600);assert.equal(saved.p.length,11);
});

test('Hosted duel uses distinct invites, concealed choices, atomic turns, reload, and leaves career HTML intact',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');
 sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',token=null,body,from=origin)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:from}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 const home=await call('/');assert.match(await home.text(),/data-release="0836"/);
 assert.equal((await call('/offline-worker.js')).status,200);assert.equal((await call('/duel-client.js')).status,200);
 assert.equal((await call('/api/duel','POST',null,undefined,'https://other.invalid')).status,403);
 const created=await call('/api/duel','POST');assert.equal(created.status,201);const {id,host,guest}=await created.json(),root='/api/duel/'+id;
 assert.notEqual(host,guest);
 assert.equal((await call(root)).status,404);assert.equal((await call(root,'GET','0'.repeat(48))).status,404);
 assert.equal((await call(root+'/move','POST',host,{turn:0,lane:'left'})).status,409);
 assert.equal((await call(root+'/join','POST',host)).status,403);
 assert.equal((await call(root+'/join','POST',guest)).status,200);
 const half=await (await call(root+'/move','POST',host,{turn:0,lane:'left'})).json();
 assert.deepEqual(half.history,[]);assert.deepEqual(half.ready,[true,false]);assert(!JSON.stringify(half).includes('left'));
 const opposing=await (await call(root,'GET',guest)).json();
 assert.equal(opposing.side,1);assert(!JSON.stringify(opposing).includes('left'));
 assert.equal((await call(root+'/move','POST',host,{turn:0,lane:'right'})).status,409);
 assert.equal((await call(root+'/move','POST',guest,{turn:0,lane:'right'})).status,200);
 const first=await (await call(root,'GET',host)).json();
 assert.equal(first.turn,1);assert.deepEqual(first.score,[1,0]);assert.equal(first.history[0].shot,'left');
 for(let turn=1;turn<10;turn++){
  const snaps=await Promise.all([call(root+'/move','POST',host,{turn,lane:'center'}),call(root+'/move','POST',guest,{turn,lane:'center'})]);
  assert(snaps.every(r=>r.status===200));
 }
 const end=await (await call(root,'GET',guest)).json();
 assert.equal(end.turn,10);assert(end.done);assert.deepEqual(end.score,[1,0]);assert.equal(end.history.length,10);
 assert.equal((await call(root+'/move','POST',guest,{turn:10,lane:'right'})).status,409);
 const row=sql.prepare('SELECT host_hash, guest_hash FROM football_duels').get();
 assert.notEqual(row.host_hash,host);assert.notEqual(row.guest_hash,guest);
 sql.prepare('UPDATE football_duels SET expires=0 WHERE id=?').run(id);
 assert.equal((await call(root,'GET',host)).status,404);
});

test('Online field validates 22 players, rejects wrong side/replay, and progresses exactly 28 numbered turns through both halves',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',token=null,body)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:origin}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 const {id,host,guest}=await (await call('/api/field','POST')).json(),url='/api/field/'+id;
 const move=async(token,body)=>call(url+'/move','POST',token,body);
 assert.equal((await call('/api/duel/'+id,'GET',host)).status,404);
 assert.equal((await call(url+'/join','POST',guest)).status,200);
 let v=await (await call(url,'GET',guest)).json();
 assert.equal(v.players.length,22);assert.equal(new Set(v.players.map(p=>p.id)).size,22);assert(!Object.hasOwn(v,'seed'));
 const bad=await move(guest,{turn:0,actor:20,action:'move',direction:'east'});assert.equal(bad.status,409);
 assert.equal((await move(host,{turn:0,actor:20,action:'move',direction:'east'})).status,409);
 const p=await move(host,{turn:0,actor:v.owner,action:'pass',target:6});assert.equal(p.status,200);v=await p.json();assert.equal(v.owner,6);assert.equal(v.turn,1);
 assert.equal((await move(host,{turn:0,actor:9,action:'hold'})).status,409);
 for(let i=1;i<28;i++){
  const side=i%2, k=side===0?host:guest, moves=['up','down','west','east'];
  const players=v.players.filter(x=>x.side===side);
  let next;
  for(const a of players){for(const direction of moves){
   const r=await move(k,{turn:i,actor:a.id,action:'move',direction});
   if(r.ok){next=await r.json();break;}
  }if(next)break;}
  assert(next);assert.equal(next.turn,i+1);v=next;
  if(i===13){assert.equal(v.half,2);assert.equal(v.players.find(x=>x.id===v.owner).side,1);}
 }
 assert(v.done);assert.deepEqual(v.score,[0,0]);assert.equal(v.players.length,22);
 assert.equal((await call(url,'GET',host)).status,200);
 const u=await (await call(url,'GET',guest)).json();assert.deepEqual(u.players,v.players);assert.equal(u.turn,28);
});

test('Field actions: nearby defender takes possession; passing lane blocks and a legal goal resets the teams',async()=>{
 const vm=require('node:vm'), c=vm.createContext({random:()=> '01010101',lanes:['left','center','right']});
 vm.runInContext(fs.readFileSync('worker/field.mjs','utf8')+'\nthis.x={fieldInitial,submitField};',c);
 const {fieldInitial,submitField}=c.x;
 const taker=fieldInitial();taker.join=true;taker.turn=1;const a=taker.players[11],o=taker.players.find(p=>p.id===taker.owner);a.x=o.x+1;a.y=o.y;
 assert(submitField(taker,1,{turn:1,actor:a.id,action:'take'}));assert.equal(taker.owner,a.id);
 const pass=fieldInitial();pass.join=true;const m=pass.players.find(p=>p.id===pass.owner),b=pass.players.find(p=>p.id===6),opp=pass.players[11];opp.x=(m.x+b.x)/2;opp.y=(m.y+b.y)/2;
 assert(submitField(pass,0,{turn:0,actor:m.id,action:'pass',target:b.id}));assert.equal(pass.owner,opp.id);
 const shot=fieldInitial();shot.seed=0;shot.join=true;const p=shot.players.find(p=>p.id===shot.owner);p.x=18.5;p.y=5;
 assert(submitField(shot,0,{turn:0,actor:p.id,action:'shot',lane:'left'}));assert.equal(shot.score[0],1);assert.equal(shot.players.find(x=>x.id===shot.owner).side,1);
});

test('Account rooms require two distinct native identities and recover each seat without its invitation token',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',identity=null,token=null,body)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:origin}:{}),...(identity?{'oai-authenticated-user-id':identity,'oai-authenticated-user-email':identity+'@example.invalid'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 assert.equal((await call('/api/field/account','POST')).status,401);
 const issued=await (await call('/api/field/account','POST','host')).json(),url='/api/field/'+issued.id;
 assert(issued.accounts);assert(!Object.hasOwn(issued,'host'));
 assert.equal((await call(url+'/join','POST',null,issued.guest)).status,401);
 assert.equal((await call(url+'/join','POST','host',issued.guest)).status,403);
 assert.equal((await call(url,'GET','guest')).status,404);
 assert.equal((await call(url+'/join','POST','guest',issued.guest)).status,200);
 assert.equal((await call(url+'/join','POST','third',issued.guest)).status,409);
 assert.equal((await call(url,'GET',null,issued.guest)).status,404);
 const a=await (await call(url,'GET','host')).json(),b=await (await call(url,'GET','guest')).json();
 assert(a.accounts&&b.accounts);assert.equal(a.side,0);assert.equal(b.side,1);assert(!Object.hasOwn(a,'accountHost'));
 const p=await call(url+'/move','POST','host',null,{turn:0,actor:9,action:'pass',target:6});assert.equal(p.status,200);
 assert.equal((await call(url+'/move','POST',null,issued.guest,{turn:1,actor:17,action:'move',direction:'up'})).status,404);
 const r=await (await call('/api/field/account','GET','guest')).json();assert(r.signedIn);assert.equal(r.rooms[0].id,issued.id);assert.equal(r.rooms[0].turn,1);assert.equal(r.rooms[0].yourTurn,true);
 const hostRooms=await (await call('/api/field/account','GET','host')).json();assert.equal(hostRooms.rooms[0].yourTurn,false);
 assert.deepEqual((await (await call('/api/field/account','GET','third')).json()).rooms,[]);
 assert(!sql.prepare('SELECT state FROM football_duels').get().state.includes('@'));
});

test('Co-op shares the home team around one atomic AI answer, alternates separate seats, and finishes the full match',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',identity=null,token=null,body)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:origin}:{}),...(identity?{'oai-authenticated-user-id':identity,'oai-authenticated-user-email':identity+'@example.invalid'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 const d=await (await call('/api/field/account','POST','host',null,{coop:true})).json(),url='/api/field/'+d.id;
 assert.equal((await call(url+'/join','POST','host',d.guest)).status,403);
 assert.equal((await call(url+'/join','POST','friend',d.guest)).status,200);
 let v=await (await call(url,'GET','host')).json();assert(v.coop);assert.equal(v.turn,0);assert.equal(v.sideToAct,0);
 assert.deepEqual(Object.keys(v.movement).map(Number),Array.from({length:11},(_,i)=>i+1));
 assert.deepEqual((await (await call(url,'GET','friend')).json()).movement,{});
 assert(!Object.hasOwn(v.movement[2],'down')); // №3 already occupies (4,4).
 assert.deepEqual(v.movement[2].west,{x:2,y:2});
 const move=(who,body)=>call(url+'/move','POST',who,null,body);
 const occupied=await move('host',{turn:0,actor:2,action:'move',direction:'down'});
 assert.equal(occupied.status,409);
 const unchanged=await occupied.json();assert.equal(unchanged.turn,0);assert.deepEqual(unchanged.players,v.players);
 const first={turn:0,actor:9,action:'pass',target:10};
 assert.equal((await move('friend',first)).status,409);
 assert.equal((await move('host',{turn:0,actor:17,action:'move',direction:'up'})).status,409);
 const firstRes=await move('host',first);assert.equal(firstRes.status,200);v=await firstRes.json();assert.equal(v.turn,2);assert.equal(v.sideToAct,1);assert.match(v.last,/Пас в ноги: Ваша команда №9 → №10\. Ответ ИИ: Отбор: №10 \(ИИ\) забрал мяч у №10 \(Ваша команда\)\./);
 const reload=await (await call(url,'GET','friend')).json();assert.deepEqual(reload.players,v.players);assert.equal(reload.turn,2);
 assert.equal((await move('host',first)).status,409);
 for(let i=1;i<14;i++){
  const who=i%2?'friend':'host';let next;
  for(const a of v.players.filter(x=>x.side===0)){
   for(const direction of ['down','up','east','west']){
    const res=await move(who,{turn:v.turn,actor:a.id,action:'move',direction});
    if(res.ok){next=await res.json();break;}
   }if(next)break;
  }
  assert(next);assert.equal(next.turn,(i+1)*2);v=next;
 }
 assert.equal(v.players.length,22);assert.equal(v.turn,28);assert(v.done);
 const rooms=await (await call('/api/field/account','GET','friend')).json();assert(rooms.rooms[0].coop);assert(rooms.rooms[0].done);assert.equal(rooms.rooms[0].yourTurn,false);
});

test('Co-op teammate can recommend one recipient without moving players or spending a turn, and the hint expires after action',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',token=null,body)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:origin}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 const d=await (await call('/api/field','POST',null,{coop:true})).json(),url='/api/field/'+d.id;assert.equal((await call(url+'/join','POST',d.guest)).status,200);
 const snapshot=await (await call(url,'GET',d.host)).json(),hint={turn:0,type:'pass',player:6};
 assert.equal((await call(url+'/hint','POST',d.host,hint)).status,409);
 assert.equal((await call(url+'/hint','POST',d.guest,{...hint,player:17})).status,409);
 assert.equal((await call(url+'/hint','POST',d.guest,hint)).status,200);
 assert.equal((await call(url+'/hint','POST',d.guest,{...hint,player:7})).status,409);
 const view=await (await call(url,'GET',d.host)).json();
 assert.deepEqual(view.hint,{turn:0,type:'pass',player:6,seat:1});assert.equal(view.turn,snapshot.turn);
 assert.deepEqual(view.score,snapshot.score);assert.deepEqual(view.players,snapshot.players);
 const move=await call(url+'/move','POST',d.host,{turn:0,actor:9,action:'pass',target:6});assert.equal(move.status,200);
 assert.equal((await move.json()).hint,null);
 assert.equal((await call(url+'/hint','POST',d.guest,hint)).status,409);
});

test('Online match HTML and its client ship together so mixed CDN versions cannot break new room startup',async()=>{
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 for(const [path,name] of [['/field','field-client.js'],['/duel','duel-client.js']]){
  const response=await worker.fetch(new Request('https://game.example'+path),{});
  const html=await response.text();assert(response.ok);assert(!html.includes('src="/'+name+'"'));assert(html.includes('sessionStorage'));assert.match(html,/<script>\(\(\)=>/);
 }
});

test('Account host on a second device can replace an unclaimed invite without advancing the match',async()=>{
 const {DatabaseSync}=require('node:sqlite'), sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_duel.sql','utf8'));
 const code=fs.readFileSync('dist/server/index.js');const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'));
 const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
 const origin='https://game.example';
 const call=(path,method='GET',identity=null,token=null,body,from=origin)=>worker.fetch(new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:from}:{}),...(identity?{'oai-authenticated-user-id':identity,'oai-authenticated-user-email':identity+'@example.invalid'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),{DB});
 const d=await (await call('/api/field/account','POST','host',null,{coop:true})).json(),url='/api/field/'+d.id;
 const routes=await (await call('/api/field/account','GET','host')).json();assert.deepEqual(routes.rooms.map(x=>x.id),[d.id]);
 const before=await (await call(url,'GET','host')).json(),cmd={revision:before.revision};
 assert.equal((await call(url+'/reinvite','POST','other',d.guest,cmd)).status,404);
 assert.equal((await call(url+'/reinvite','POST','host',null,cmd,'https://other.invalid')).status,403);
 const replies=await Promise.all([call(url+'/reinvite','POST','host',null,cmd),call(url+'/reinvite','POST','host',null,cmd)]);
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
 const fresh=await replies.find(r=>r.ok).json();assert.notEqual(fresh.guest,d.guest);
 const after=await (await call(url,'GET','host')).json();assert.deepEqual(after,{...before,revision:before.revision+1});
 assert.equal((await call(url+'/join','POST','friend',d.guest)).status,404);
 assert.equal((await call(url+'/join','POST','host',fresh.guest)).status,403);
 assert.equal((await call(url+'/join','POST','friend',fresh.guest)).status,200);
 assert.equal((await call(url+'/reinvite','POST','host',null,{revision:fresh.revision+1})).status,409);
 assert.equal((await call(url+'/reinvite','POST','friend',null,{revision:fresh.revision+1})).status,404);
 const g=await (await call(url,'GET','friend')).json();assert(g.joined&&g.coop);assert.equal(g.side,1);assert.equal(g.turn,0);
 const guestRoom=await (await call('/api/field','POST')).json();
 assert.equal((await call('/api/field/'+guestRoom.id+'/reinvite','POST','host',guestRoom.host,{revision:0})).status,404);
 sql.close();
});

test('Online match puts pitch and accessible action controls before tips and commentary',()=>{
 const html=fs.readFileSync('worker/field.html','utf8'),js=fs.readFileSync('worker/field-client.js','utf8');
 const tags=['id="status"','id="score"','id="pitch"','class="controls"','id="actor"','id="target"','id="pass"','id="take"','id="shot"','id="hold"','id="hints"','id="last"','id="seat"'];
 for(let i=1;i<tags.length;i++)assert(html.indexOf(tags[i])>html.indexOf(tags[i-1]),tags[i]);
 assert.match(html,/<div class="actions-pane">[\s\S]*<div class="controls" id="field-controls">[\s\S]*id="hold"[\s\S]*id="hints"[\s\S]*<\/div><\/div><\/div>\s*<div class="match-note">/);
 assert.match(html,/min-height:44px/);assert.match(html,/\.controls \.row\{flex-wrap:nowrap\}/);
 for(const d of ['west','east','up','down'])assert.match(html,new RegExp('data-move="'+d+'" aria-label="Шаг'));
 assert.match(js,/classList\.toggle\('live-match',!!\(seat&&v\?\.joined\)\)/);
});

test('Online field chooses a receiver locally and requires an explicit pass on the same turn',()=>{
 const js=fs.readFileSync('worker/field-client.js','utf8');
 const targets=[{value:'0'},{value:'6'}],inputs={actor:{value:'9',disabled:false},target:{value:'0',disabled:false,options:targets},pitch:{},lane:{disabled:false,value:'center'},shot:{disabled:false},'field-select-owner':{},pass:{disabled:true}};
 let renders=0,messages=[];
 const m=js.match(/ function selectPass\(id\)[\s\S]+?(?= for\(const b of document\.querySelectorAll)/)[0];
 const view={owner:9,players:[{id:9,side:0},{id:6,side:0},{id:2,side:0},{id:17,side:1}],turn:0};
 new Function('$','v','myTeam','render','notice',m)(id=>inputs[id],view,()=>0,()=>renders++,t=>messages.push(t));
 const tap=id=>inputs.pitch.onclick({target:{closest:()=>({dataset:{player:String(id)}})}});
 tap(2);tap(17);assert.equal(inputs.target.value,'0');assert.equal(renders,0);assert.equal(messages.length,1);
 tap(6);assert.equal(inputs.target.value,'6');assert.equal(inputs.actor.value,'9');assert.equal(renders,1);assert.equal(view.turn,0);
 inputs.actor.disabled=true;inputs.target.value='0';tap(6);assert.equal(inputs.target.value,'0');
 assert.match(js,/const chosen=fresh\?0:Number\(\$\('target'\)\.value\)/);
 assert.match(js,/\$\('pass'\)\.onclick=\(\)=>move\('pass',\{target:Number/);
});

test('First-ball animated prologue embeds illustrated players, exposes three existing routes and supports motion opt-out',()=>{
 const vm=require('node:vm'),s=Story.beginRoad(setup()),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const movie=c.window.YardPrologue.scene(s.coins,Story.firstBalls,false);
 assert.match(movie,/<svg class="yard-art"/);assert.match(movie,/yard-runner/);assert.match(movie,/yard-alex/);
 assert.match(movie,/yard-ball-bounce/);assert.match(movie,/А если и мне попробовать/);
 assert.match(movie,/data-action="skipYardIntro"/);
 assert.deepEqual([...movie.matchAll(/data-action="pickFirstBall:([a-z]+)"/g)].map(x=>x[1]),['borrow','repair','buy']);
 assert.match(c.window.YardPrologue.scene(0,Story.firstBalls,true),/pickFirstBall:buy"[^>]+disabled/);
 assert.match(c.window.YardPrologue.scene(0,Story.firstBalls,true),/class="yard-intro yard-first-touch yard-short yard-prefer-still"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/@keyframes yard-pass-flight/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-intro/);
 assert.equal(Story.roadStage(s),'first-ball');assert.equal(s.coins,1000);
});

test('Playing the intro preview neither reads nor overwrites the existing career save',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],hidden:true,handlers:{},insertAdjacentHTML(){},addEventListener(n,f){this.handlers[n]=f},querySelector(sel){return k==='#tabs'&&sel==='[data-tab="duel"]'?node('duel-tab'):null},focus(){}});return nodes.get(k)};
 let trial=null,access=0;const route=[];node('duel-tab').hidden=false;
 const c=vm.createContext({location:{search:'?intro=1',pathname:'/play-current',assign:p=>route.push(p)},document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},sessionStorage:{getItem:()=>trial,setItem(k,v){assert.equal(k,'rising-stars-prologue-preview-v1');trial=v}},localStorage:{getItem(){access++;throw Error('private career is not part of the preview')},setItem(){access++;throw Error('private career is not writable from preview')}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 assert.equal(node('duel-tab').hidden,true);
 node('#tabs').handlers.click({target:{closest:()=>({dataset:{tab:'duel'}})}});
 assert.deepEqual(route,[]);
 assert.equal(node('#yard-preview-return').hidden,false);assert.equal(node('#yard-preview-return').href,'/play-current');assert.match(node('#root').innerHTML,/Вечер во дворе/);
 node('#root').handlers.click({target:{closest:()=>({dataset:{action:'pickFirstBall:buy'}})}});
 assert.equal(access,0);assert.equal(JSON.parse(trial).coins,965);assert.match(node('#root').innerHTML,/Теперь мяч свой/);
 node('#root').handlers.click({target:{closest:()=>({dataset:{action:'leaveYardRoute'}})}});
 assert.equal(access,0);assert.equal(JSON.parse(trial).coins,965);assert.match(node('#root').innerHTML,/Три удара до темноты/);
 const run=source=>vm.runInContext(source,c);
 run("nav('settings');act('previewReset')");
 assert.match(node('#root').innerHTML,/Сбросить только просмотр пролога/);
 assert.doesNotMatch(node('#root').innerHTML,/Загрузить контрольную копию|Удалить прохождение/);
 run("act('confirmReset')");assert.equal(JSON.parse(trial).coins,965);
 node('#career-reset-accept').checked=true;run("act('confirmReset')");
 assert.equal(access,0);assert.equal(JSON.parse(trial).coins,1000);assert.match(node('#root').innerHTML,/Вечер во дворе/);
});

test('Yard training puts actionable goal zones in the same artwork and animates the saved result',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {drill}=c.window.YardPrologue,labels=Story.soloLabels;
 const before=drill(0,null,'left',labels,null,null,false,'Мяч у Алекса.');
 assert.match(before,/yard-goal-net/);assert.match(before,/data-shot="ready"/);
 assert.match(before,/data-action="roadKick" class="yard-kick" disabled/);
 const aimed=drill(0,'left','left',labels,null,null,false,'');
 assert.match(aimed,/roadAim:left"[^>]+aria-pressed="true"/);
 assert.doesNotMatch(aimed,/roadKick" class="yard-kick" disabled/);
 assert.match(drill(1,null,'right',labels,{lane:'left',hit:true},null,false,''),/data-shot="hit" style="--yard-end-x:232px;--yard-end-y:207px"/);
 assert.match(drill(0,null,'left',labels,{lane:'right',hit:false},null,false,''),/data-shot="miss" style="--yard-end-x:486px;--yard-end-y:246px"/);
 assert.deepEqual([...before.matchAll(/roadAim:(left|middle|right)" style="--yard-zone:([0-9.]+)%/g)].map(m=>m[1]).sort(),Object.keys(labels).sort());
 const end=drill(3,null,undefined,labels,{lane:'middle',hit:true},Story.invites,false,'');
 assert.match(end,/data-shot="hit" style="--yard-end-x:328px;--yard-end-y:207px"/);
 assert.match(drill(3,null,undefined,labels,null,Story.invites,false,''),/yard-art[\s\S]+data-action="roadInvite:ren"/);
 assert.match(end,/3\/3/);assert.match(end,/data-action="roadInvite:ren"/);assert.doesNotMatch(end,/data-action="roadKick"/);
 assert.doesNotMatch(end,/yard-goal-hotspots|data-action="roadAim:/);
 assert.match(end,/<h2 id="yard-title">Кого позвать\?<\/h2>/);
 assert.doesNotMatch(end,/Три удара до темноты|Нажми на игрока или выбери ниже/);
 const reloaded=drill(3,null,undefined,labels,null,Story.invites,true,'');
 assert.doesNotMatch(reloaded,/yard-goal-hotspots|data-action="roadAim:/);
 assert.match(reloaded,/data-action="roadInvite:leo"/);
});

test('The chosen friend arrives in the animated yard; only the saved pass gets a ball path',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {pair}=c.window.YardPrologue,make=friend=>{const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const x of Story.soloTargets)Story.soloShot(s,x);assert(Story.inviteRoad(s,friend));return s;};
 for(const [id,correct,wrong] of [['ren','feet','lead'],['leo','lead','feet']]){
  const s=make(id),first=Story.pairScene(s),friend=Story.invites[id],entry=pair(first,0,friend,'',{arrival:true},false,false);
  assert.match(entry,/data-pair-action="arrival"/);assert.match(entry,/yard-partner-friend/);assert(entry.includes(friend.name.split(' ')[0]));
  assert.match(entry,new RegExp('data-action="roadPair:'+correct+'"'));
  assert(!Story.pairChoice(s,wrong).ok);assert.equal(s.campaign.solo.lesson,0);
  assert.match(pair(first,0,friend,'',null,true,false),/data-pair-action="ready"[\s\S]*Не вышло/);
  assert(Story.pairChoice(s,correct).ok);assert.equal(s.campaign.solo.lesson,1);
  const played=pair(Story.pairScene(s),1,friend,'',{from:first.ball,friendFrom:first.friend,alexFrom:first.our,style:correct},false,false);
  assert.match(played,new RegExp('data-pair-action="pass" data-pair-style="'+correct+'"'));
  assert.match(played,/--yard-from-x:-?\d+px/);
  assert.match(played,id==='ren'?/--yard-run-x:-16px;--yard-run-y:0px/:/--yard-run-x:-36px;--yard-run-y:28px/);
  assert.match(played,id==='ren'?/Рен остановил мяч/:/Лео встретил мяч в свободной зоне/);
  assert.match(pair(Story.pairScene(s),1,friend,'',null,false,false),/data-pair-action="ready"/);
 }
});

test('Final pair goal leads straight into the lineup without replaying the reward',()=>{
 const vm=require('node:vm'), c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const t of Story.soloTargets)Story.soloShot(s,t);
 assert(Story.inviteRoad(s,'ren'));for(const t of ['feet','right'])assert(Story.pairChoice(s,t).ok);
 const q=Story.pairScene(s),out=Story.pairChoice(s,'shot');assert(out.done);
 const keys=JSON.stringify(s.links);assert.equal(Story.roadStage(s),'yard-recruit');
 const options=['recruit','Кого позвать в команду?','Выбери',Story.yardRecruits,Story.invites.ren];
 const animated=c.window.YardPrologue.lineup(...options,{from:q.ball,goal:q.open,friend:q.friend},'',false);
 assert.match(animated,/data-lineup-shot="goal"[\s\S]*Гол! Связка получилась/);
 assert.match(animated,/data-action="yardSetup:recruit:kai"/);
 const withoutReplay=c.window.YardPrologue.lineup(...options,null,'',false);
 assert.match(withoutReplay,/data-lineup-shot="still"/);assert.doesNotMatch(withoutReplay,/Гол! Связка/);
 assert.equal(JSON.stringify(s.links),keys);assert.equal(Story.pairChoice(s,'shot'),null);
});

test('The mobile prologue retains a labeled menu and short landscape places actions alongside the pitch',()=>{
 const sh=fs.readFileSync('shell.html','utf8'),css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(sh,/id="yard-mobile-nav"[^>]+aria-controls="tabs"[^>]+aria-label="Разделы игры"/);
 assert.match(css,/body:has\(#root>\.yard-intro\):not\(:has\(#yard-mobile-nav\[aria-expanded=true\]\)\)>#tabs\{display:none\}/);
 assert.match(css,/\.yard-intro \.yard-window\{grid-column:1;grid-row:1\/3/);
 assert.match(css,/\.yard-intro \.yard-drill-bar\{grid-column:2;grid-row:1/);
});

test('A committed match pass plants the foot, then cushions or intercepts at the actual recipient',()=>{
 const P=require('./dist/pitch'),found={};
 for(let i=1;i<=400&&!(found.receive&&found.intercept);i++){
  const g=Turn.create(F.match(setup(),rows,Math.imul(i,2654435761)>>>0));const a=Turn.active(g),to=F.get(g.m,'P10'),foe=g.m.players.find(p=>p.team===1&&p.role!=='GK');Object.assign(foe,{x:(a.x+to.x)/2,y:(a.y+to.y)/2});assert(Turn.target(g,'P10'));const f=Turn.commit(g,g.serial,'pass','P10');
  if(f?.motion?.contact)found[f.motion.contact.kind]=f;
 }
 for(const kind of ['receive','intercept']){
  const f=found[kind];assert(f,kind);const hit=f.motion.contact;
  const frame=(t,brief=false)=>P.replayFrame({...f,elapsed:f.duration*t*.56},{brief});
  const frozen=frame(.10);assert.deepEqual(frozen.ball,f.before.ball);assert.equal(frozen.poses[f.actor].kind,'pass');
  assert.equal(frame(.48).touch,null);
  const control=frame(.81);assert.deepEqual(control.ball,hit.point);assert.equal(control.owner,hit.id);assert.equal(control.poses[hit.id].kind,kind);assert.equal(control.touch.kind,kind);
  assert.deepEqual(frame(.81,true).poses,{});assert.equal(frame(.81,true).touch,null);
  if(kind==='intercept')assert.notEqual(hit.id,f.to);
 }
});

test('Only the actual scored goal flexes its net after crossing, on either side and without changing the save',()=>{
 const P=require('./dist/pitch');
 const snap=(x,y,score)=>({p:{P09:{x,y}},ball:{x,y},who:'P09',owner:'P09',score});
 const before=snap(82,34,[0,0]);
 const home={before,mid:snap(105,36.7,[1,0]),end:snap(52,34,[1,0]),elapsed:0,duration:1,shotResult:'гол',move:'shot'};
 const away={before,mid:snap(17,33,[0,0]),end:snap(52,34,[0,1]),elapsed:0,duration:1,replyGoal:{x:0,y:33},rival:{label:'Удар соперника'}};
 for(const [f,at,x,y] of [[home,.56,105,36.7],[away,.83,0,33]]){
  assert.equal(P.replayFrame({...f,elapsed:at-.01}).net,null);
  const receipt={...f,elapsed:at+.05},frozen=JSON.stringify(receipt),hit=P.replayFrame(receipt).net;
  assert.equal(hit.x,x);assert.equal(hit.y,y);assert(hit.energy>.2);assert.notEqual(hit.flex,0);
  assert.equal(P.replayFrame(receipt,{brief:true}).net,null);
  assert.equal(JSON.stringify(receipt),frozen);
 }
 assert.equal(P.replayFrame({...home,elapsed:.84}).net,null);
 assert.equal(P.replayFrame({...home,elapsed:.6,end:snap(95,33,[0,0])}).net,null);
 assert.equal(P.replayFrame({...home,elapsed:.6,mid:snap(105,44,[1,0])}).net,null);
});


test('Opening scene gives Alex a visible first touch, with still end pose in short mode',()=>{
 const code=fs.readFileSync(__dirname+'/dist/prologue.js','utf8');
 const css=fs.readFileSync(__dirname+'/dist/identity.css','utf8');
 assert.match(code,/yard-alex[^]*yard-trap-foot[^]*yard-trap-dust/);
 assert.match(code,/Алекс останавливает укатившийся мяч ногой/);
 assert.match(css,/91%\{transform:rotate\(-13deg\)\}/);
 assert.match(css,/91%,100%\{transform:translate\(207px,316px\)\}/);
 assert.match(css,/yard-short \.yard-art \*\{animation:none!important\}/);
});

test('Only a newly saved borrowing choice plays the neighbor handoff; aim remains available',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {drill}=c.window.YardPrologue;
 const make=(arrival,short=false,aim=null)=>drill(0,aim,'left',Story.soloLabels,null,null,short,'',arrival);
 const clip=make('borrow');
 assert.match(clip,/yard-ball-arrived.*yard-ball-handoff.*yard-handoff-orb/);
 assert.match(clip,/data-action="roadAim:left"/);
 assert.match(clip,/data-action="roadKick" class="yard-kick" disabled/);
 for(const scene of [make(),make('buy'),make('repair'),make('borrow',true),make('borrow',false,'left')])assert.doesNotMatch(scene,/yard-ball-handoff/);
});

test('Workshop renders a deflated ball and a single distinct next step after repair',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {workshop}=c.window.YardPrologue, pending=workshop(false,false), done=workshop(true,false);
 assert.match(pending,/yard-pump-handle.*yard-pump-ball.*data-action="pumpFirstBall"/);
 assert.doesNotMatch(pending,/yard-pumped|leaveYardRoute/);
 assert.match(done,/yard-pumped.*data-action="leaveYardRoute"/);
 assert.doesNotMatch(done,/data-action="pumpFirstBall"/);
 assert.match(workshop(true,true),/yard-pumped yard-short/);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'repair'));assert.equal(Story.roadStage(s),'pump-ball');
 assert(Story.pumpFirstBall(s));assert.equal(Story.roadStage(structuredClone(s)),'solo');
 assert.equal(Story.pumpFirstBall(s),false);assert.equal(s.coins,1000);
});

test('Buying a ball shows a different scene and costs exactly 35 coins once',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {market}=c.window.YardPrologue;
 assert.match(market(false,965,35),/yard-market-payment.*yard-market-ball.*Цена: <strong>35 ◈.*Осталось: <strong>965 ◈.*leaveYardRoute/);
 assert.doesNotMatch(market(false),/pumpFirstBall|pickFirstBall/);
 assert.match(market(true),/yard-market yard-short/);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'buy'));assert.equal(s.coins,965);
 const reload=structuredClone(s);assert.equal(Story.roadStage(reload),'solo');
 assert.equal(Story.pickFirstBall(reload,'buy'),false);assert.equal(reload.coins,965);
});

test('First fixture presents real rival and chosen roles without starting a match',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {kickoff}=c.window.YardPrologue,s=Story.beginRoad(setup());
 Story.pickFirstBall(s,'borrow');for(const lane of Story.soloTargets)Story.soloShot(s,lane);Story.inviteRoad(s,'leo');
 for(const action of ['lead','left','shot'])Story.pairChoice(s,action);
 for(const [k,id] of [['recruit','kai'],['captain','kai'],['role','midfield']])assert(Story.pickYard(s,k,id));
 const before=JSON.stringify(s),f=Story.roadFixture(s,'yard'),html=kickoff(f,Story.yardCaptains.kai.name,Story.yardRoles.midfield.name,false);
 assert.match(html,/Северный двор.*roadMatch:yard.*Кай Шторм.*Алекс ведёт розыгрыш/);
 assert.match(html,/yard-enter-team.*yard-enter-rivals.*yard-enter-ball/);
 assert.match(kickoff(f,null,null,true),/yard-kickoff yard-short/);
 assert.equal(JSON.stringify(s),before);
});

test('After the yard match, Sofia responds to the recorded score; either route remains available',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {aftermath}=c.window.YardPrologue;
 for(const [score,tone] of [[[2,0],'win'],[[1,1],'draw'],[[0,1],'loss']]){
  const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
  assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'yard-end',score}));
  const result=s.campaign.results.yard,html=aftermath(result,Story.routes,false);
  assert(html.includes('data-outcome="'+tone+'"')&&html.includes(score.join(':')+'</span>'));
  assert.match(html,/yard-aftermath-sofia.*roadChoice:open.*roadChoice:trial/);
  assert.equal(Story.roadStage(s),'decision');
  for(const id of Object.keys(Story.routes)){const n=structuredClone(s);assert(Story.chooseRoad(n,id));assert.equal(Story.roadStage(n),'street');assert(!Story.chooseRoad(n,id));assert.deepEqual(n.campaign.results.yard,result);}
 }
});

test('Clean tackle replay keeps the ball with the rival until contact; failed and brief views do not invent a spark',()=>{
 const P=require('./dist/pitch');
 const snap=(owner,x)=>({p:{D:{x:39,y:34},R:{x:42,y:34}},ball:{x,y:34},owner,who:'D',score:[0,0]});
 for(const kind of ['tackle','slide']){
  const before=snap('R',42),mid=snap('D',39),fx={before,mid,end:mid,duration:1,move:kind,motion:{kind,actor:'D',toward:before.ball,won:true}};
  const at=(x,brief=false,override={})=>P.replayFrame({...fx,...override,elapsed:x*.56},{brief});
  assert.deepEqual(at(.56).ball,before.ball);
  assert.equal(at(.56).owner,'R');assert.equal(at(.56).touch,null);
  const contact=at(.62);assert.equal(contact.touch.kind,'tackle');assert.equal(contact.touch.x,42);
  assert(contact.poses.D.sweep>.9);assert.deepEqual(contact.p,mid.p);
  assert.deepEqual(at(.88).ball,mid.ball);assert.equal(at(.88).owner,'D');
  assert.equal(at(.62,true).touch,null);
  assert.equal(at(.62,false,{motion:{...fx.motion,won:false},mid:before,end:before}).touch,null);
  assert.equal(at(.62,false,{motion:{...fx.motion},mid:before,end:before}).touch,null);
 }
});

test('The rival pass cannot animate in our half of the turn and will reach only the actual recipient',()=>{
 const P=require('./dist/pitch'),state=(owner,x)=>({owner,ball:{x,y:34},p:{A:{x:52,y:34},B:{x:45,y:34},C:{x:40,y:34}},who:'C',score:[0,0]});
 for(const [r,receiver,x,kind] of [['передача прошла','B',45,'receive'],['наш перехват: Итан','C',40,'intercept']]){
  const before=state('A',52),end=state(receiver,x),f={before,mid:before,end,rival:{label:'Пас соперника',result:r},duration:1};
  const at=(u,brief=false)=>P.replayFrame({...f,elapsed:u},{brief});
  assert.deepEqual(at(.40).poses,{});assert.deepEqual(at(.40).ball,before.ball);
  assert.equal(at(.62).poses.A.kind,'pass');assert.deepEqual(at(.62).ball,before.ball);
  assert.equal(at(.83).poses[receiver].kind,kind);
  assert.deepEqual(at(.91).ball,end.ball);assert.equal(at(.91).owner,receiver);assert.equal(at(.91).touch.kind,kind);
  assert.equal(at(.91,true).touch,null);assert.deepEqual(at(.91,true).ball,end.ball);
  assert.equal(P.replayFrame({...f,elapsed:.91,rival:{label:'Пас соперника',result:'офсайд'}}).touch,null);
 }
});

test('Dribble presentation shows short touches only as the actual owner moves; end snapshots stay fixed',()=>{
 const P=require('./dist/pitch'),snap=(x,y,owner)=>({p:{H:{x,y},R:{x,y}},ball:{x,y},owner,who:'H',score:[0,0]});
 const before=snap(28,66,'H'),mid=snap(35,67,'H'),end=mid,f={before,mid,end,move:'run',duration:1};
 const a=P.replayFrame({...f,elapsed:.25}),b=P.replayFrame({...f,elapsed:.25},{brief:true});
 assert(Math.hypot(a.ball.x-b.ball.x,a.ball.y-b.ball.y)>.25);assert(a.ball.y<=68&&a.ball.x<=105);
 assert.equal(a.owner,'H');assert.deepEqual(P.replayFrame({...f,elapsed:0}).ball,before.ball);
 assert.deepEqual(P.replayFrame({...f,elapsed:1}).ball,end.ball);
 assert.equal(P.replayFrame({...f,move:'close',elapsed:.25}).touch,null);
 const r0=snap(70,32,'R'),r1=snap(64,31,'R'),r={before:r0,mid:r0,end:r1,duration:1,rival:{label:'Продвижение',result:'соперник с мячом'}};
 assert.deepEqual(P.replayFrame({...r,elapsed:.45}).ball,r0.ball);
 const phase=Array.from({length:15},(_,i)=>P.replayFrame({...r,elapsed:.60+i*.02}));
 assert(phase.some(z=>z.touch?.kind==='carry'));assert(phase.every(z=>z.owner==='R'));
 assert.deepEqual(P.replayFrame({...r,elapsed:1}).ball,r1.ball);
});

test('Each district entrance uses its real fixture, current table, and a single start action',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {district}=c.window.YardPrologue,s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'yard-test',score:[1,0]}));assert(Story.chooseRoad(s,'trial'));
 const f1=Story.districtNext(s),b=JSON.stringify(s);
 assert.match(district(f1,0,false),/data-arena="port".*Мостовая.*roadMatch:street.*0 очк/);
 assert.equal(JSON.stringify(s),b);
 assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:f1.districtKey,matchId:'district-one',phase:'FINISHED',score:[2,0]}));
 const f2=Story.districtNext(s),points=Story.districtTable(s).find(q=>q.id==='ray').pts;
 assert.match(district(f2,points,true),/yard-short.*data-arena="garden".*Фонари.*3 очк/);
 assert.match(district({...f2,knockout:true},points,false),/серия пенальти/);
 assert.match(district({...f2,districtKey:'D-TRY'},points,false),/Начать просмотр.*городскому тренеру/);
});

test('The city entrance animates actual supplies, preserves budget and offers the next legal action',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {cityEntry}=c.window.YardPrologue,s=setup();
 L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};s.coins=89;
 const render=(short=false)=>cityEntry(Story.cityRoutes,s.coins,s.campaign.city?.route,L.next(s),!!L.available(s),'trial',short);
 const before=JSON.stringify(s),choice=render();
 assert.match(choice,/data-city-entry="pending".*Городской просмотр пройден.*Бюджет клуба: 89/);
 assert.match(choice,/roadCity:borrow" aria-describedby="city-impact-borrow".*К тренеру · 0/);
 assert.match(choice,/roadCity:repair" aria-describedby="city-impact-repair" disabled.*Купить инвентарь · 90/);
 assert.equal(JSON.stringify(s),before);
 assert(Story.cityDecision(s,'borrow'));assert.equal(s.coins,89);
 const accepted=render(true);
 assert.match(accepted,/yard-short.*data-city-entry="borrow".*yard-city-kit.*Тренер одолжил.*data-action="advance"/);
 assert.doesNotMatch(accepted,/roadCity:/);
 F.advance(s);const fixture=L.available(s);assert(fixture);
 assert(render().includes(fixture.opponent.name));assert.match(render(),/data-action="leagueMatch".*Играть первый тур/);
 assert.equal(L.ensure(s).results.length,0);assert(!s.campaign.results.city);
});

test('The city debut scene reads the settled result once and stays consistent after reload',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [score,outcome,pts,title] of [[[2,0],'win',3,'Победа в дебюте'],[[1,1],'draw',1,'Ничья в первом туре'],[[0,1],'loss',0,'Дебют без очков']]){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
  assert(Story.cityDecision(s,'borrow'));F.advance(s);const f=L.available(s),m={phase:'FINISHED',fixture:f.key,matchId:'city-qa-'+outcome,score,storyCity:true};
  assert.equal(Story.cityDebrief(s),null);
  assert(L.record(s,m));assert.equal(Story.cityDebrief(s),null);
  assert(Story.recordCity(s,m));const snapshot=JSON.stringify(s),r=Story.cityDebrief(s);
  assert.equal(r.outcome,outcome);assert.equal(r.points,pts);
  assert.deepEqual(r.score,score);assert.deepEqual(Story.cityDebrief(JSON.parse(snapshot)),r);
  const html=c.window.YardPrologue.cityResult(r,true,false,true);
  assert.match(html,/yard-short.*data-outcome=/);assert(html.includes(title));assert(html.includes(score.join(':')));
  assert.match(html,/data-action="openLeague".*data-action="advance"/);
  assert.doesNotMatch(html,/openCityReport/);
  const M=require('./dist/matchreport'),archived=JSON.parse(snapshot);
  archived.matchReports=[{id:m.matchId,kind:'league',score:[99,0],weather:'дождь'}];
  assert.equal(M.cityReport(archived,r),null);
  archived.matchReports[0].score=[...score];
  const shown=c.window.YardPrologue.cityResult(r,true,false,true,M.cityReport(archived,r),true);
  assert.match(shown,/дождь/i);assert.match(shown,/data-action="openCityReport"/);

  assert.equal(JSON.stringify(s),snapshot);
  s.campaign.results.city.matchId='unsettled';assert.equal(Story.cityDebrief(s),null);
  const resumed=JSON.parse(snapshot);F.advance(resumed);assert.equal(Story.cityDebrief(resumed),null);
 }
});

test('A completed league animates only its earned season outcome and does not alter rollover',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=setup(),l=L.ensure(s);assert.equal(L.outcome(l),null);
 for(let i=0;i<L.rounds(l).length;i++){
  const f=L.next(s);s.day=f.day;
  assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'close-'+i,score:[3,0]}));
 }
 const verdict=L.outcome(l);assert.equal(verdict.movement,'up');
 const before=JSON.stringify(s),scene=c.window.YardPrologue.seasonClose(l.number,verdict.movement,'Повышение',false);
 assert.match(scene,/data-season-verdict="up".*yard-season-medal.*Итог сезона 1.*Повышение/);
 assert.doesNotMatch(c.window.YardPrologue.seasonClose(1,'down','Вылет',true),/yard-season-medal/);
 assert.match(c.window.YardPrologue.seasonClose(2,'stay','Сохраняем место',true),/yard-short.*data-season-verdict="stay"/);
 assert.equal(JSON.stringify(s),before);const award=l.award,coins=s.coins;
 assert(L.rollSeason(s));assert.equal(s.league.level,1);assert.equal(s.leagueHistory[0].award,award);assert.equal(s.coins,coins);
 assert(!L.rollSeason(s));assert.equal(s.league.number,2);
});

test('The first national kickoff is tied to earned promotion and the real round-one fixture',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=setup(),old=L.ensure(s);s.campaign={version:1,route:'open',results:{city:{season:1,score:[1,1]},yard:{},street:{}},city:{route:'borrow'}};
 for(let i=0;i<L.rounds(old).length;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'nat-old-'+i,score:[3,0]}));}
 assert.equal(Story.nationalEntry(s),null);assert(L.rollSeason(s));const f=L.next(s);
 const before=JSON.stringify(s),r=Story.nationalEntry(s,f);assert.equal(r.fixture.key,f.key);assert.equal(r.season,2);
 assert.equal(Story.nationalEntry(s,{...f,key:'wrong'}),null);
 assert.match(c.window.YardPrologue.nationalKickoff(r,'prepare',true),/yard-short.*data-action="advance"/);
 assert.match(c.window.YardPrologue.nationalKickoff(r,'roster',false),/data-action="goteam"/);
 const play=c.window.YardPrologue.nationalKickoff(r,'play',false);assert(play.includes(f.opponent.name));assert.match(play,/data-action="leagueMatch"/);
 assert.doesNotMatch(play,/data-national-tunnel/);
 c.window.RisingYardArt={'national-tunnel':'/runtime/yard-art-'+ 'a'.repeat(24)+'.webp'};
 const painted=c.window.YardPrologue.nationalKickoff(r,'play',false,'Лев Сталь');
 assert.match(painted,/<header class="national-heading"[^]+data-national-tunnel[^]+data-yard-anime-image="national-tunnel"[^]+Лев Сталь[^]+data-action="leagueMatch"/);
 assert.match(painted,new RegExp('с '+r.promotion.rank+'-го места'));
 assert.equal(JSON.stringify(s),before);
 F.advance(s);assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'nat-first',score:[1,1]}));assert.equal(Story.nationalEntry(s),null);
});

test('The prematch pitch uses the actual replacement, current energy and existing state thresholds',()=>{
 const S=Squad,s=setup();const wanted=S.shape(s),p=wanted[1].p;s.suspensions={[p.id]:1};
 wanted[3].p.energy=22;wanted[4].p.mot=97;wanted[4].p.conf=97;
 const plan=S.matchPlan(s,s.formation,true),before=JSON.stringify(s),view=S.lineupReadiness(plan,wanted,'солнце');
 assert.equal(view.length,11);assert.equal(new Set(view.map(q=>q.id)).size,11);
 assert(!view.some(q=>q.id===p.id));assert.equal(view[1].changed,true);
 assert.equal(view[1].id,plan.slots[1].id);assert.equal(view[1].x,wanted[1].x);assert.equal(view[1].y,wanted[1].y);
 assert.equal(view[3].tone,'risk');assert.equal(view[3].energy,22);assert(view[3].states.some(q=>q.id==='exhausted'));
 assert.equal(view[4].tone,'ready');assert.equal(JSON.stringify(s),before);assert.deepEqual(S.lineupReadiness(null,wanted,'солнце'),[]);
 const m=F.match(s,rows,7);assert(S.dress(s,m,s.formation,true));assert.deepEqual(m.players.filter(q=>q.team===0).map(q=>q.id),view.map(q=>q.id));
});

test('A fatigue suggestion excludes unavailable reserves and needs an explicit saved lineup change',()=>{
 const s=setup();const starters=Squad.shape(s),i=2,out=starters[i].p;
 out.energy=20;s.suspensions={P24:1};const before=JSON.stringify(s);
 const q=Squad.recoveryReplacement(s,i,'солнце');assert.equal(q.out.id,out.id);assert.equal(q.in.id,'P25');
 assert.equal(JSON.stringify(s),before);assert.equal(Squad.recoveryReplacement(s,-1,'солнце'),null);
 const saved=structuredClone(s);assert(Squad.replace(saved,i,q.in.id));
 const reopened=JSON.parse(JSON.stringify(saved));assert.equal(Squad.matchPlan(reopened,reopened.formation,true).slots[i].id,q.in.id);
 assert.equal(Squad.recoveryReplacement(reopened,i,'солнце'),null);
 assert.equal(reopened.day,s.day);assert.equal(reopened.coins,s.coins);assert.equal(Squad.shape(s)[i].id,out.id);
});

test('Halftime priority shows fatigue after recovery without altering energy or spending a turn',()=>{
 const g=Turn.create(F.match(setup(),rows,7));g.phase='half';g.m.half=1;
 const p=Turn.active(g);p.energy=80;p.spent=69;p.entered=0;
 const before=JSON.stringify(g);assert.deepEqual(Turn.halftimeFitness(g,p),{now:11,after:26,priority:1});
 assert.equal(JSON.stringify(g),before);p.strain=true;assert.equal(Turn.halftimeFitness(g,p).priority,0);
 p.strain=false;p.spent=10;assert.deepEqual(Turn.halftimeFitness(g,p),{now:70,after:85,priority:2});
 p.entered=2;assert.equal(Turn.halftimeFitness(g,p).after,70);
});

test('The on-pitch injury cue appears only for an actual recorded strain and in the correct phase',()=>{
 const P=require('./dist/pitch'),snap=(strain=false)=>({p:{Q:{x:32,y:19,...(strain?{strain:true}:{})}},ball:{x:33,y:20},owner:'Q',who:'Q',score:[0,0]});
 const before=snap(),end=snap(true),f={before,mid:before,end,duration:1};
 assert.deepEqual(P.replayFrame({...f,elapsed:.68}).strains,{});
 assert(P.replayFrame({...f,elapsed:.92}).strains.Q>0);
 assert.equal(P.replayFrame({...f,elapsed:.92},{brief:true}).strains.Q,0);
 assert(P.replayFrame({...f,elapsed:1}).strains.Q<1e-10);
 assert.deepEqual(P.replayFrame({...f,end:before,elapsed:1}).strains,{});
 const g=Turn.create(F.match(setup(),rows,5));Turn.active(g).strain=true;
 assert.equal(Turn.snap(g).p[Turn.active(g).id].strain,true);
 assert.deepEqual(P.replayFrame({...f,before:end,mid:end,elapsed:.02}).strains,{Q:0});
});

test('The animated opening keeps the first-ball routes and an independent replay control',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const scene=c.window.YardPrologue.scene(30,Story.firstBalls,false);
 assert.match(scene,/yard-scrimmage-press.*yard-scrimmage-cover.*yard-receive-dust/);
 assert.match(scene,/data-action="replayYardIntro".*data-action="pickFirstBall:borrow".*data-action="pickFirstBall:repair".*data-action="pickFirstBall:buy"[^>]* disabled/);
 assert.match(c.window.YardPrologue.scene(30,Story.firstBalls,true),/yard-prefer-still/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/\.yard-replaying \.yard-actions\{animation:none\}/);
});

test('A borrowed ball visibly settles on the same starting point as the first practice shot',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const v=c.window.YardPrologue.drill(0,null,'left',Story.soloLabels,null,null,false,'Сосед одолжил мяч.','borrow');
 assert.match(v,/--yard-end-x:230px;--yard-end-y:313px/);
 assert.match(v,/yard-handoff-spin.*yard-handoff-contact.*yard-handoff-line.*левый угол/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/@keyframes yard-handoff-ball\{[^\n]*translate\(230px,313px\)/);
 assert.match(css,/yard-ball-arrived \.yard-shooter \.yard-leg-front/);
});

test('On the opening frame compact replay and skip stay together, separate from the ball choices',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const scene=c.window.YardPrologue.scene(100,Story.firstBalls,false);
 assert.match(scene,/yard-scene-tools.*replayYardIntro.*skipYardIntro.*yard-actions.*Где возьмём мяч/);
 assert.doesNotMatch(scene.split('class="yard-actions"')[1],/replayYardIntro|skipYardIntro/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/yard-scene-tools\) \.yard-title\{right:108px/);
});

test('The post-practice invitation shows both partners and previews their real first passing lesson',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));
 for(const x of Story.soloTargets)assert(Story.soloShot(s,x).hit);
 const before=JSON.stringify(s),m=c.window.YardPrologue.drill(3,null,null,Story.soloLabels,{hit:true,lane:'middle'},Story.invites,false,'Мяч.','');
 assert.match(m,/yard-invitation.*yard-invite-ren.*yard-invite-leo.*Позвать: Рен Солнце.*Короткий пас в ноги.*Позвать: Лео Вега.*Пас в свободную зону/);
 assert.equal(JSON.stringify(s),before);
 for(const [name,action] of [['ren','feet'],['leo','lead']]){
  const copy=JSON.parse(before);assert(Story.inviteRoad(copy,name));assert.equal(Story.pairScene(copy).answer,action);
  assert(!Story.inviteRoad(copy,name));
 }
});

test('Helping a friend animates the appropriate prop but leaves the first pass decision intact',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [name,kind,prop] of [['ren','friend','pump'],['leo','friend','cones'],['leo','together','gate']]){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const x of Story.soloTargets)Story.soloShot(s,x);
  assert(Story.inviteRoad(s,name));const q=Story.pairScene(s);assert(Story.helpFriend(s,kind));const saved=JSON.stringify(s),friend=Story.invites[name];
  const html=c.window.YardPrologue.pair(q,0,friend,'',{help:kind},false,false);
  assert(html.includes('data-pair-help="'+prop+'"'));assert.match(html,/yard-help-equipment/);assert(html.includes('roadPair:'+q.answer));
  assert.doesNotMatch(c.window.YardPrologue.pair(q,0,friend,'',null,false,false),/yard-help-equipment/);
  assert.equal(JSON.stringify(s),saved);assert(!Story.helpFriend(s,kind));assert.equal(s.campaign.solo.lesson,0);
 }
});

test('Confirmed Kai and Dan enter distinct positions before choosing a captain and remain after reload',()=>{
 const vm=require('node:vm'), c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {lineup}=c.window.YardPrologue;
 for(const [choice,other,at] of [['kai','dan','325 207'],['dan','kai','235 252']]){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const t of Story.soloTargets)Story.soloShot(s,t);
  assert(Story.inviteRoad(s,'ren'));for(const t of ['feet','right','shot'])assert(Story.pairChoice(s,t).ok);
  assert(Story.pickYard(s,'recruit',choice));
  const copy=JSON.parse(JSON.stringify(s));assert.equal(Story.roadStage(copy),'yard-captain');
  const args=['captain','Кто поведёт команду?','Выбери',Story.yardCaptainChoices(copy),Story.invites.ren,null,'',false,copy.campaign.yardSettings.recruit];
  const fresh=lineup(...args,choice),reload=lineup(...args,null);
  assert(fresh.includes('translate('+at+')" data-yard-recruit="'+choice+'" data-yard-recruit-entry="arrive"'));
  assert(!fresh.includes('data-yard-recruit="'+other+'"'));assert(fresh.includes('data-action="yardSetup:captain:'+choice+'"'));
  assert(reload.includes('data-yard-recruit-entry="still"'));assert(!reload.includes('data-yard-recruit-entry="arrive"'));
  args[7]=true;assert.match(lineup(...args,choice),/yard-lineup yard-short/);
  assert(Story.pickYard(copy,'captain',choice));
 }
});

test('First-match entrance depicts the saved captain, stand-in and tactical swap without mutation',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={title:'Дворовое дерби',place:'Двор',rival:'Соседи'};
 for(const [recruit,captain,role,sub,subRole,alexRole,theoRole] of [
  ['kai','kai','midfield','sasha','defender','midfield','forward'],
  ['dan','ren','forward','nikita','keeper','forward','midfield']
 ]){
  const settings=Object.freeze({recruit,captain,role});
  const html=c.window.YardPrologue.kickoff(f,'Капитан','Роль',false,settings);
  assert.match(html,new RegExp('data-yard-kickoff-player="'+sub+'" data-yard-position="'+subRole+'" data-yard-captain="no"'));
  assert.match(html,new RegExp('data-yard-kickoff-player="'+captain+'" data-yard-position="[^"]+" data-yard-captain="yes"'));
  assert.match(html,new RegExp('data-yard-kickoff-player="alex" data-yard-position="'+alexRole+'"'));
  assert.match(html,new RegExp('data-yard-kickoff-player="theo" data-yard-position="'+theoRole+'"'));
  assert.match(html,/data-action="roadMatch:yard"/);
 }
});

test('The yard result physically reacts to the exact score without consuming a route',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for (const [score,tone,reaction] of [[[2,1],'win','celebrate'],[[1,1],'draw','shake'],[[0,2],'loss','support']]){
  const result=Object.freeze({score:Object.freeze(score)});
  const html=c.window.YardPrologue.aftermath(result,Story.routes,true);
  assert.match(html,new RegExp('data-outcome="'+tone+'"'));
  assert.match(html,new RegExp('data-yard-reaction="'+reaction+'"'));
  assert.match(html,/yard-aftermath yard-short/);
  assert.equal((html.match(/data-action="roadChoice:/g)||[]).length,2);
 }
});

test('Opening return pass has a separate foot, ball and receiver beat without a forced route',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const css=fs.readFileSync('dist/identity.css','utf8'),{scene}=c.window.YardPrologue;
 const normal=scene(1000,Story.firstBalls,false),short=scene(1000,Story.firstBalls,true);
 for(const output of [normal,short]){
  assert.match(output,/yard-first-touch/);assert.match(output,/пасует обратно ребятам/);
  assert.deepEqual([...output.matchAll(/data-action="pickFirstBall:([^"]+)"/g)].map(x=>x[1]),['borrow','repair','buy']);
 }
 assert.match(short,/yard-first-touch yard-short/);
 for(const [name,delay] of [['yard-return-foot','5.83s'],['yard-return-pass','6.12s'],['yard-meet-return','6.24s']]){
  assert.match(css,new RegExp('yard-first-touch:not\\(\\.yard-short\\)[^\\n]+'+name+'[^\\n]+'+delay));
 }
});

test('First touch starts at the doorway in the same frame without obstructing reduced motion or routes',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const html=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 assert.match(html,/<div class="yard-window"><svg[^]+yard-porch[^]+<\/svg>[^]+К соседу/);
 assert.match(html,/С порога дома Алекс видит/);
 assert.match(css,/\.yard-porch\{opacity:0;pointer-events:none\}/);
 assert.match(css,/\.yard-first-touch:not\(\.yard-short\) \.yard-porch\{animation:yard-step-out/);
 assert.match(css,/prefers-reduced-motion:reduce[^\n]*\.yard-intro \.yard-art \*[^\n]*animation:none!important/);
});

test('Yard scenes and the actual game share day and venue weather; effects are optional',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {kickoff,district}=c.window.YardPrologue;
 const f={title:'Дворовое дерби',place:'Двор',rival:'Соседи',arena:'garden'};
 const types={'солнце':'sun','жара':'heat','дождь':'rain','снег':'snow','туман':'fog','ветер':'wind','гроза':'storm'};
 const actual=new Set(Array.from({length:112},(_,i)=>F.forecastWeather(i+1,f.arena)));
 assert(actual.size>4);
 for(const [name,kind] of Object.entries(types)){
  const html=kickoff(f,null,null,false,null,name,true);
  assert(html.includes('data-yard-weather="'+kind+'"'));
  assert(html.includes('> '+name+'</p>'));
  assert.equal(html.includes('class="yard-sky-drops"'),kind==='rain'||kind==='storm');
  assert.equal(html.includes('class="yard-sky-flakes"'),kind==='snow');
  const disabled=district(f,0,true,name,false);
  assert(disabled.includes('> '+name+'</p>'));
  assert(!disabled.includes('data-yard-weather='));
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/weather:road\?roadWeather\(s.day,road\)/);
 assert.match(app,/prewarmDistrictArt\(Presentation.read\(s\),districtKey,waiting\?\.g.m.weather\?\?roadWeather\(s.day,roadPlay\)\)/);
 assert.equal((app.match(/weather=roadWeather\(s.day,roadPlay\)/g)||[]).length,2);
});

test('First-ball choice keeps its visible equipment through shot and pass from a restored save',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {drill,pair}=c.window.YardPrologue;
 for(const id of ['borrow','repair','buy']){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,id));if(id==='repair')assert(Story.pumpFirstBall(s));
  const saved=JSON.parse(JSON.stringify(s)),key=saved.campaign.firstBall.id;
  const hit=Story.soloShot(saved,'left');assert(hit.hit);
  const shot=drill(hit.goals,null,'right',Story.soloLabels,hit,null,false,Story.firstBalls[id].text,null,key);
  assert.match(shot,new RegExp('data-first-ball="'+id+'" data-shot="hit"'));assert.match(shot,/yard-drill-bounce[^]+yard-ball-seam/);
  for(const x of Story.soloTargets.slice(1))Story.soloShot(saved,x);
  assert(Story.inviteRoad(saved,'ren'));const prev=Story.pairScene(saved);assert(Story.pairChoice(saved,'feet').ok);
  const pass=pair(Story.pairScene(saved),1,Story.invites.ren,'',{from:prev.ball,style:'feet'},false,false,key);
  assert.match(pass,new RegExp('data-first-ball="'+id+'" data-pair-action="pass"'));
  assert.equal(saved.coins,1000-Story.firstBalls[id].cost);
 }
});

test('Only a completed borrower can return the ball, with one saved receipt and no extra reward',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const id of ['borrow','repair','buy']){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,id));if(id==='repair')assert(Story.pumpFirstBall(s));
  assert.equal(Story.giveBackBall(s),false);
  for(const zone of Story.soloTargets)assert(Story.soloShot(s,zone).hit);
  assert(Story.inviteRoad(s,'ren'));for(const move of ['feet','right','shot'])assert(Story.pairChoice(s,move).ok);
  assert.equal(Story.roadStage(s),'yard-recruit');
  const args=['recruit','Кого позвать?','Выбери',Story.yardRecruits,Story.invites.ren,null,'',false,null,null];
  const start=Story.borrowedBallReturn(s);
  assert.equal(start,id==='borrow'?'available':null);
  assert.equal(c.window.YardPrologue.lineup(...args,start).includes('data-action="giveBackYardBall"'),id==='borrow');
  const coins=s.coins, links=JSON.stringify(s.links);
  assert.equal(Story.giveBackBall(s),id==='borrow');
  assert(!Story.giveBackBall(s));assert.equal(s.coins,coins);assert.equal(JSON.stringify(s.links),links);
  const copy=JSON.parse(JSON.stringify(s));
  if(id==='borrow'){
   assert.match(c.window.YardPrologue.lineup(...args,'returned',true),/data-lineup-shot="return"/);
   assert.match(c.window.YardPrologue.lineup(...args,Story.borrowedBallReturn(copy),false),/data-lineup-shot="still"[^]+Мяч вернулся соседу/);
  }
  assert(Story.pickYard(copy,'recruit','kai'));
 }
});

test('Yard defeat offers a one-off conversation changing only the actual teammate and selected stat',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 function ready(score){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));for(const k of Story.soloTargets)Story.soloShot(s,k);
  assert(Story.inviteRoad(s,'leo'));for(const k of ['lead','left','shot'])assert(Story.pairChoice(s,k).ok);
  assert(Story.pickYard(s,'recruit','kai'));assert(Story.pickYard(s,'captain','kai'));assert(Story.pickYard(s,'role','midfield'));
  assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'YARD-QA',score}));
  return s;
 }
 assert.equal(Story.yardDebrief(ready([1,0])),null);
 assert.equal(Story.yardDebrief(ready([1,1])),null);
 for(const [id,state,before,after] of [['support','conf',98,100],['reflect','focus',60,65],['rest','stress',2,0]]){
  const s=ready([0,1]),p=s.p.find(p=>p.id==='P06');p[state]=before;
  const roster=structuredClone(s.p),coins=s.coins,link=JSON.stringify(s.links);
  const preview=Story.yardDebrief(s),choice=preview.choices[id];
  assert.deepEqual([choice.before,choice.after,choice.delta],[before,after,after-before]);
  assert.deepEqual(s.p,roster,'preview changes no player');
  const previewHtml=c.window.YardPrologue.aftermath(s.campaign.results.yard,Story.routes,false,preview,false,'leo',null,false,null,'ясно',true,{open:{bond:2}});
  assert.match(previewHtml,new RegExp('yardDebrief:'+id+'[^]+?'+before+' → '+after));
  assert.match(previewHtml,/Связь с командой \+2/);
  assert(Story.pickYardDebrief(s,id));assert(!Story.pickYardDebrief(s,'rest'));
  assert.equal(p[state],after);roster.find(p=>p.id==='P06')[state]=after;assert.deepEqual(roster,s.p);
  assert.equal(s.coins,coins);assert.equal(JSON.stringify(s.links),link);
  const copy=JSON.parse(JSON.stringify(s));
  const html=c.window.YardPrologue.aftermath(copy.campaign.results.yard,Story.routes,false,Story.yardDebrief(copy));
  assert.match(html,/role="status"/);assert.doesNotMatch(html,/yardDebrief:/);
  assert.equal(copy.campaign.yardDebrief.delta,after-before);
  assert(Story.chooseRoad(copy,'open'));
  assert.deepEqual(copy.campaign.results.yard.score,[0,1]);
 }
});

test('Derby routes explain who comes to the district match before the first decision',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const draw={score:[0,0]};
 for(const [friend,helper] of [['ren','Рен'],['leo','Лео']]){
  const html=c.window.YardPrologue.aftermath(draw,Story.routes,true,null,false,friend);
  assert.match(html,new RegExp('roadChoice:open[^]+?<small class="yard-route-story">'+helper+' позовёт ребят'));
  assert.match(html,/roadChoice:trial[^]+?<small class="yard-route-story">Тренер увидит первый матч Кубка/);
  assert.match(html,/Перед первым матчем Кубка районов/);
 }
});
test('District coach credits Alex only for a real pass in the exact watched first match',()=>{
 const R=require('./dist/matchreport'),row={key:'D-G1',matchId:'M-1',day:2,opponent:'Мостовая',score:[0,0]};
 const report={id:row.matchId,kind:'district',districtKey:row.key,day:2,opponent:row.opponent,score:[0,0],turns:[
  {actor:'Алекс Рэй',actorId:'other',minute:15,completedPass:{to:'P10',move:'pass'}},
  {actorId:'P09',minute:30,our:{result:'передача перехвачена'}},
  {actorId:'P09',event:2,minute:45,completedPass:{to:'P10',move:'pass'}}
 ]};
 const s={campaign:{route:'trial',district:{group:[row]}},matchReports:[report]};
 const f={districtKey:'D-G2',place:'Парк',rival:'Фонари',title:'Тур 2',arena:'garden'};
 assert.deepEqual(R.districtScout(s,f),{minute:45,matchId:'M-1',event:2});
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const shell=c.window.YardPrologue.district(f,1,true,'ясно',false,null,null,false,null,null,R.districtScout(s,f));
 assert.match(shell,/Тренер после первого тура:[^]+Алекс отдал точный пас на 45′/);
 assert.match(shell,/data-action="openDistrictScout">Показать пас · 45′/);
 const render=(q)=>c.window.YardPrologue.district(f,1,true,'ясно',false,null,null,false,null,null,q);
 report.turns[0].event=2;
 assert.equal(R.districtScout(s,f).event,null);
 assert.doesNotMatch(render(R.districtScout(s,f)),/openDistrictScout/);
 delete report.turns[0].event;
 delete report.turns[2].event;
 assert.deepEqual(R.districtScout(s,f),{minute:45,matchId:'M-1',event:null});
 assert.doesNotMatch(render(R.districtScout(s,f)),/openDistrictScout/);
 assert.equal(R.districtScout(s,{districtKey:'D-G3'}),null);
 report.turns.pop();assert.deepEqual(R.districtScout(s,f),{minute:null,matchId:'M-1',event:null});
 assert.doesNotMatch(render(R.districtScout(s,f)),/openDistrictScout/);
 report.score=[1,1];assert.equal(R.districtScout(s,f),null);report.score=[0,0];
 s.campaign.route='open';assert.equal(R.districtScout(s,f),null);
});
test('Only the actual completed yard fixture archives its exact match turns and opens from the story',()=>{
 const R=require('./dist/matchreport'),c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
 const m={storyFixture:'yard',phase:'FINISHED',matchId:'YARD1',score:[0,1],venue:'Двор'};
 const turns=[{serial:1,action:{label:'Пас',result:'Мяч перехвачен'}}];
 const g={phase:'end',m,timeline:turns};
 assert(!R.record(s,g,'short'));
 assert(Story.recordRoad(s,m));
 assert(!R.record(s,{...g,m:{...m,matchId:'other'}},'short'));
 assert(!R.record(s,{...g,m:{...m,storyFixture:null}},'short'));
 const r=R.record(s,g,'short');assert.equal(r.kind,'yard');assert.equal(r.home,'Двор Рэя');
 assert.deepEqual(r.turns,turns);turns[0].action.result='Мимо';assert.equal(r.turns[0].action.result,'Мяч перехвачен');
 assert(!R.record(s,g,'short'));
 const copy=JSON.parse(JSON.stringify(s));
 assert.equal(R.find(copy,'YARD1').score[1],1);assert.equal(Story.roadStage(copy),'decision');
 const args=[copy.campaign.results.yard,Story.routes,false,null];
 assert.doesNotMatch(c.window.YardPrologue.aftermath(...args,false),/openYardReport/);
 assert.match(c.window.YardPrologue.aftermath(...args,true),/data-action="openYardReport"/);
});

test('First yard match analysis leads to an exact useful saved event and makes no guesses',()=>{
 const R=require('./dist/matchreport');
 const turns=[{event:0,minute:5,our:{label:'Пас',result:'перехвачен'}},
 {event:1,minute:10,our:{label:'Удар',result:'мимо ворот'}},
 {event:2,minute:15,goal:'rival',reply:{label:'Удар соперника',result:'гол'}},
 {event:3,minute:20,goal:'our'}];
 const r={kind:'yard',turns};
 const before=JSON.stringify(r);assert.equal(R.yardLearning(r).event,2);
 assert.equal(R.yardLearning({...r,turns:turns.slice(0,2)}).event,0);
 assert.equal(R.yardLearning({...r,turns:[turns[1]]}).event,1);
 assert.equal(R.yardLearning({...r,turns:[turns[3]]}),null);
 assert.equal(R.yardLearning({...r,kind:'league'}),null);
 assert.equal(R.yardLearning({...r,turns:[]}),null);assert.equal(JSON.stringify(r),before);
});

test('Real yard events route to the corresponding free, non-rated practice without modifying the report',()=>{
 const R=require('./dist/matchreport');
 for(const [turn,exercise] of [
  [{goal:'rival'},'keeper'],
  [{our:{label:'Пас',result:'мяч перехвачен'}},'pass'],
  [{our:{label:'Удар',result:'мимо'}},'aim']
 ]){
  const fixture=Object.freeze({kind:'yard',turns:Object.freeze([Object.freeze({event:0,minute:5,...turn})])});
  assert.equal(R.yardLearning(fixture).exercise,exercise);
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/k==='reportPractice'[^]+lesson\?\.exercise===v[^]+legacyScreen\(v,true\)/);
 assert.match(app,/k==='legacyRated'&&tab!=='reports'/);
 assert.match(app,/tab==='reports'\?'К протоколу':'В академию'/);
});

test('Match-review practice is repeatable and compares only equivalent attempts',()=>{
 const R=require('./dist/matchreport');
 const r={id:'yard-01',kind:'yard',turns:[{event:10,minute:25,goal:'rival'}]};
 const key=(p='P09',level='normal',tempo=100)=>R.practiceKey(r,p,level,tempo);
 assert.equal(R.practiceSeed(key()),R.practiceSeed(key()));
 assert.notEqual(key(), key('P01'));assert.notEqual(key(),key('P09','hard'));assert.notEqual(key(),key('P09','normal',80));
 assert.deepEqual(R.practiceSample(null,.3),{last:30,before:null,difference:null});
 assert.deepEqual(R.practiceSample(R.practiceSample(null,.3),.7),{last:70,before:30,difference:40});
 assert.deepEqual(R.practiceSample({last:70},.6),{last:60,before:70,difference:-10});
 assert.equal(R.practiceSample(null,NaN),null);
 assert.equal(R.practiceKey({...r,turns:[]},'P09','normal',100),null);
});

test('First district entrance shows actual clamped route changes without replaying them',()=>{
 const vm=require('node:vm'), c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const route of ['open','trial']){
  const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
  assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'firstYard',score:[1,0]}));
  const alex=s.p.find(p=>p.id==='P09');alex.bond=100;alex.conf=99;alex.focus=100;alex.energy=3;
  assert(Story.chooseRoad(s,route));assert(!Story.chooseRoad(s,route));
  const n=JSON.parse(JSON.stringify(s)),f=Story.districtNext(n),info=Story.districtArrival(n,f);
  const frozen=JSON.stringify(n),html=c.window.YardPrologue.district(f,0,false,'солнце',true,info);
  assert.match(html,new RegExp('data-yard-route="'+route+'"'));
  assert.match(html,/data-action="roadMatch:street"/);assert.equal(JSON.stringify(n),frozen);
  if(route==='open')assert(!info.changes.some(([name])=>name.includes('поддержка')));
  else assert.deepEqual(info.changes,[['уверенность',1],['силы',-3]]);
  assert.equal(Story.districtArrival(n,{districtKey:'D-G2'}),null);
  delete n.campaign.routeReceipt;assert.deepEqual(Story.districtArrival(n,f).changes,[]);
 }
});

test('District reports require both the recorded fixture and match identity and do not alter standings',()=>{
 const R=require('./dist/matchreport'),s=Story.beginRoad(setup());
 delete s.campaign.solo;delete s.campaign.yardSettings;
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'old-yard',score:[2,0]}));assert(Story.chooseRoad(s,'open'));
 const f=Story.districtNext(s),match={storyFixture:'street',storyDistrictKey:f.districtKey,matchId:'M-cup',phase:'FINISHED',score:[1,0],opponentName:f.rival};
 const g={phase:'end',m:match,timeline:[{event:0,minute:5,score:[1,0],goal:'our'}]};
 assert(!R.record(s,g,'short'));assert(Story.recordRoad(s,match));
 const table=Story.districtTable(s),next=Story.districtNext(s);
 assert(!R.record(s,{...g,m:{...match,storyDistrictKey:'D-G2'}},'short'));
 assert(!R.record(s,{...g,m:{...match,matchId:'other'}},'short'));
 const r=R.record(s,g,'short');assert.equal(r.kind,'district');assert.equal(r.home,'Двор Рэя');assert.equal(r.districtKey,f.districtKey);
 assert(!R.record(s,g,'short'));assert.deepEqual(Story.districtTable(s),table);assert.deepEqual(Story.districtNext(s),next);
 assert.equal(R.find(JSON.parse(JSON.stringify(s)),'M-cup').turns[0].goal,'our');
});

test('District transition ties the previous score, report and qualification statement to actual fixtures',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'yd',score:[1,0]}));assert(Story.chooseRoad(s,'open'));
 assert.equal(Story.districtPrevious(s,Story.districtNext(s)),null);
 for(let i=0;i<4;i++){
  const f=Story.districtNext(s);assert(f);
  assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:f.districtKey,phase:'FINISHED',matchId:'M-'+i,score:i===3?[1,1]:[2,0],...(i===3?{penalties:[4,3]}:{})}));
 }
 const f=Story.districtNext(s),p=Story.districtPrevious(s,f);assert.equal(f.districtKey,'D-F');assert.deepEqual(p.penalties,[4,3]);assert.equal(p.outcome,'win');assert.match(p.next,/выиграл полуфинал/);
 const html=c.window.YardPrologue.district(f,9,false,'солнце',true,null,p,true);
 assert.match(html,/roadMatch:street[^]+1:1[^]+4:3[^]+openDistrictReport:M-3/);
 assert.equal(Story.districtPrevious(s,{districtKey:'D-G2'}),null);
});

test('District opponents carry their actual distinct tactical plans into the match preview and AI',()=>{
 const T=require('./dist/tactics'), c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'Y',score:[2,0]}));assert(Story.chooseRoad(s,'open'));
 for(const [i,want] of ['high','possession','wide','block','counter'].entries()){
  const f=Story.districtNext(s);assert.equal(f.tactics,want);
  const plan=T.rival({rivalPlan:f.tactics});
  assert.equal(plan,T.rivals[want]);
  const html=c.window.YardPrologue.district(f,0,false,'солнце',false,null,null,false,plan);
  assert(html.includes(plan.name));assert(html.includes(plan.tip));
  const p={team:1,role:'DF',hx:90,hy:18};
  if(want==='wide')assert(T.shape({rivalPlan:f.tactics,score:[0,0]},p,{x:52,y:34,team:1},1).y<18);
  assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:f.districtKey,phase:'FINISHED',matchId:'R-'+i,score:[1,0]}));
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/m\.rivalPlan=roadRivalPlan\(road\)/);assert.match(app,/Tactics\.rivals\[roadRivalPlan\(roadPlay\)\]/);
});

test('District warm-up draws actual distinct opponent plans on the field without a second ball',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const T=require('./dist/tactics'), seen=new Set();
 for(const tactic of ['high','possession','wide','block','counter','center']){
  const f={tactics:tactic,arena:'port',districtKey:'D-G1',place:'Двор',title:'Тур',rival:'Гости'};
  const html=c.window.YardPrologue.district(f,0,true,'солнце',false,null,null,false,T.rivals[tactic]);
  assert.match(html,/yard-short/);assert(html.includes('data-district-demo="'+tactic+'"'));
  assert.equal((html.match(/class="district-demo-ball"/g)||[]).length,1);assert(!html.includes('yard-enter-ball'));
  seen.add(html.match(/class="district-demo-run" style="([^"]+)"/)[1]);
  assert.match(html,/data-action="roadMatch:street"/);
 }
 assert.equal(seen.size,6);
 const css=fs.readFileSync('dist/identity.css','utf8');assert.match(css,/prefers-reduced-motion:reduce[^]+district-demo-run[^]+animation:none/);
});

test('City entry celebrates only the saved District finale and shows its exact score',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const result of ['champion','runner-up','trial']){
  const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
  assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'yard-city',score:[1,0]}));assert(Story.chooseRoad(s,'open'));
  assert.equal(Story.districtFinish(s),null);
  let fixture,uid;
  for(let i=0;(fixture=Story.districtNext(s));i++){
   uid='city-finale-'+i;
   const trial=result==='trial',final=fixture.districtKey==='D-F';
   assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:fixture.districtKey,phase:'FINISHED',matchId:uid,score:trial?[0,2]:final?[1,1]:[2,0],...(final?{penalties:result==='champion'?[5,4]:[4,5]}:{})}));
  }
  const d=Story.districtFinish(JSON.parse(JSON.stringify(s)));
  assert.equal(d.kind,result);assert.equal(d.matchId,uid);
  const html=c.window.YardPrologue.cityEntry(Story.cityRoutes,s.coins,null,null,false,result,true,d,true);
  assert(html.includes('data-city-finale="'+result+'"'));assert(html.includes(d.score.join(':')));assert(html.includes('openDistrictReport:'+uid));
  if(d.penalties)assert(html.includes('пен. '+d.penalties.join(':')));
  assert(html.indexOf('roadCity:borrow')<html.indexOf('openDistrictReport:'));
  s.campaign.district.knockout.at(-1).matchId='different';assert.equal(Story.districtFinish(s),null);
 }
});

test('A played away league round links the exact report, not the home-first scoreboard or a stale season',()=>{
 const M=require('./dist/matchreport'),s=setup(),l=L.ensure(s);
 while(L.next(s).home==='ray'){F.advance(s);const f=L.available(s);assert(L.record(s,{matchId:'skip-'+f.key,fixture:f.key,phase:'FINISHED',score:[1,0]}));}
 while(!L.available(s))F.advance(s);
 const f=L.available(s),m={matchId:'away-report',fixture:f.key,phase:'FINISHED',score:[1,3]};
 assert(L.record(s,m));const row=l.results.at(-1);
 assert.equal(M.leagueReport(s,l,row),null);
 assert(M.record(s,{phase:'end',m},'league'));assert.equal(M.leagueReport(s,l,row).id,'away-report');
 const q=JSON.parse(JSON.stringify(s));
 assert.equal(M.leagueReport(q,q.league,q.league.results.at(-1)).id,'away-report');
 q.matchReports[0].season++;assert.equal(M.leagueReport(q,q.league,q.league.results.at(-1)),null);
});

test('The second club introduction walks out the real lineup and disappears after its first round',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const n=require('./dist/network');
 for(const id of ['harbor','cedar']){
  const s=setup();s.coins=6000;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
  assert(n.acquire(s,id));const club=n.state(s),before=JSON.stringify(s);
  const scene=c.window.YardPrologue.secondClubArrival(n.offers[id],club,true);
  assert(scene.includes('data-network-arrival="'+id+'"'));assert(scene.includes(n.offers[id].coach));assert.match(scene,/yard-short/);
  for(const p of club.players.slice(0,3))assert(scene.includes(p.name.split(' ')[0]));
  const vb=scene.match(/viewBox="(0 102 640 244)"/)?.[1].split(' ').map(Number);
  assert(vb,'arrival uses field-centered framing');
  for(const [w,h] of [[320,158],[390,158],[740,192],[960,232]]){
   const k=Math.max(w/vb[2],h/vb[3]),cx=vb[0]+vb[2]/2,cy=vb[1]+vb[3]/2;
   for(const [x,y] of [[188,213],[337,270],[460,264]])assert(Math.abs(x-cx)*k<w/2&&Math.abs(y-cy)*k<h/2,'keep player and label visible at '+w);
  }
  assert.equal(JSON.stringify(s),before);
  F.advance(s);assert(n.play(s,n.next(s).key));assert.equal(c.window.YardPrologue.secondClubArrival(n.offers[id],club,false),'');
 }
});

test('Online field resumes via a read and never replays an ambiguous move after reconnect',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),section=src.slice(src.indexOf(' function schedule()'),src.indexOf(' async function accountRooms()'));
 const result=new Function('req','navigator','clearTimeout','setTimeout','render','notice','status','$',`
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let v={joined:true,turn:2,half:1,score:[0,0],side:0,sideToAct:0,revision:2,players:[]},seat={joined:true},timer=0,busy=false,committed=false,terminal=false,syncing=false,playerMotion=null;
  ${section}
  return {move,refresh,resumeSync,sync:()=>syncing,turn:()=>v.turn};`);
 const calls=[],net={onLine:true};let nextTurn=2;
 const game=result(async(t,m)=>{calls.push([t,m]);if(m==='POST')throw Error('lost ack');return [{ok:true},{joined:true,turn:nextTurn,half:1,score:[0,0],side:0,sideToAct:0,revision:nextTurn,players:[]}];},net,()=>{},()=>{},()=>{},()=>{},()=>{},(id)=>id==='ball-flight'?null:{value:'3'});
 await game.move('hold');assert(game.sync());await game.move('hold');assert.deepEqual(calls,[['/move','POST']]);
 net.onLine=false;game.resumeSync();await game.refresh();assert.equal(calls.length,1);
 net.onLine=true;game.resumeSync();await new Promise(r=>setImmediate(r));assert(!game.sync());assert.equal(game.turn(),2);
 nextTurn=3;await game.refresh();assert.equal(game.turn(),3);assert.deepEqual(calls,[['/move','POST'],['','GET'],['','GET']]);
 assert.match(src,/addEventListener\('online',resumeSync\)/);assert.match(src,/document\.addEventListener\('visibilitychange'/);
});

test('The online ball animates only an adjacent confirmed position change, never a guessed kickoff or replay',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const code=src.slice(src.indexOf(' function adjacentViews'),src.indexOf(' function flyBall'));
 const f=new Function('gap',code+';return ballTransition')((a,b)=>Math.hypot(a.x-b.x,a.y-b.y));
 const a={turn:4,half:1,score:[0,0],joined:true,owner:1,players:[{id:1,x:5,y:3},{id:2,x:6,y:4}]}, b={...a,turn:5,owner:2};
 assert.deepEqual(f(a,b),{start:a.players[0],end:a.players[1]});assert.equal(f(a,a),null);
 for(const x of [{...b,half:2},{...b,score:[1,0]},{...b,turn:7},{...b,owner:1}])assert.equal(f(a,x),null);
 assert.match(src,/prefers-reduced-motion: reduce/);
});

test('Only changed online player coordinates animate after a confirmed adjacent turn',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const code=src.slice(src.indexOf(' function adjacentViews'),src.indexOf(' function animatePlayers'));
 const f=new Function('gap',code+';return playerTransitions')((a,b)=>Math.hypot(a.x-b.x,a.y-b.y));
 const a={turn:4,half:1,score:[0,0],joined:true,players:[{id:1,x:4,y:3},{id:2,x:7,y:5}]},b={...a,turn:5,players:[{id:1,x:6,y:3},a.players[1]]};
 assert.deepEqual(f(a,b),[[1,a.players[0],b.players[0]]]);
 for(const x of [a,{...b,half:2},{...b,score:[0,1]},{...b,turn:7}])assert.deepEqual(f(a,x),[]);
 assert.deepEqual(f({...a,coop:true},{...b,turn:6}),[[1,a.players[0],b.players[0]]]);
 assert.match(src,/if\(elapsed>=280\|\|matchMedia\('\(prefers-reduced-motion: reduce\)'\).matches\)return/);
});

test('Confirmed online goals animate the net attacked before halftime, never an unchanged score',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const code=src.slice(src.indexOf(' function goalSides'),src.indexOf(' function showGoals'));
 const goal=new Function(code+';return goalSides')();
 const a={turn:13,half:1,score:[0,0],joined:true},b={...a,turn:14,half:2,score:[1,0]};
 assert.deepEqual(goal(a,b),['right']);assert.deepEqual(goal({...a,half:2},b),['left']);
 assert.deepEqual(goal(a,{...b,score:[0,1]}),['left']);
 assert.deepEqual(goal({...a,coop:true},{...b,turn:15,score:[1,1]}),['right','left']);
 for(const q of [a,{...b,score:[0,0]},{...b,turn:18},{...b,score:[2,0]},{...b,joined:false}])assert.deepEqual(goal(a,q),[]);
 const html=fs.readFileSync('worker/field.html','utf8');assert.match(html,/id="goal-left"[^]+id="goal-right"/);
});

test('The opening scene answers Alex’s return pass with a visible invitation and no route lock',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 assert.match(html,/yard-welcome-arm/);assert.match(html,/Ребята машут Алексу/);
 for(const id of ['borrow','repair','buy'])assert.match(html,new RegExp('data-action="pickFirstBall:'+id+'"'));
 const s=fs.readFileSync('dist/identity.css','utf8');assert.match(s,/yard-welcome-wave \.88s 6\.9s/);assert.match(s,/yard-welcome-arm\{animation:none!important\}/);
});

test('The yard drill draws a local aim guide and highlights only the net lane actually hit',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const view=(aim,last)=>c.window.YardPrologue.drill(1,aim,'middle',Story.soloLabels,last,null,true,'',null,'borrow');
 assert.match(view('right',null),/yard-aim-guide[^]+424 210/);
 for(const lane of ['left','middle','right']){
  const hit=view(null,{lane,hit:true}),miss=view(null,{lane,hit:false});
  assert(hit.includes('data-yard-hit="'+lane+'"'));assert.doesNotMatch(hit,/class="yard-aim-guide"/);assert.doesNotMatch(miss,/data-yard-hit=/);
 }
 assert.doesNotMatch(view(null,null),/class="yard-aim-guide"/);
});

test('Yard training shows checked corners from saved goals, not recent attempts or current aim',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));
 assert(!Story.soloShot(s,'right').hit);assert(Story.soloShot(s,'left').hit);
 const saved=JSON.parse(JSON.stringify(s)),goals=saved.campaign.solo.goals;
 const html=c.window.YardPrologue.drill(goals,null,Story.soloTargets[goals],Story.soloLabels,null,null,false,'',null,'borrow',Story.soloTargets);
 assert.match(html,/data-action="roadAim:left"[^>]+yard-zone-done[^>]+цель пройдена/);
 assert.match(html,/data-action="roadAim:right"[^>]+road-target[^>]+текущая цель/);
 assert.equal((html.match(/yard-zone-done/g)||[]).length,1);
});

test('The yard lesson marks both spatial choices without selecting or spending a move',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));
 for(const lane of Story.soloTargets)assert(Story.soloShot(s,lane).hit);
 assert(Story.inviteRoad(s,'leo'));
 const before=JSON.stringify(s),q=Story.pairScene(s);
 const html=c.window.YardPrologue.pair(q,0,Story.invites.leo,'',null,false,false,'borrow');
 assert.match(html,/data-pair-guide="1"[^]+data-pair-guide="2"/);
 assert.match(html,/data-action="roadPair:feet" data-pair-cue="1"[^]+data-action="roadPair:lead" data-pair-cue="2"/);
 assert.equal(JSON.stringify(s),before);
});

test('Second club coaching grows one young starter per upcoming round with wage reserve',()=>{
 const N=require('./dist/network'),s=setup();s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s),f=N.next(s),p=N.clinicOptions(s)[0],before=p.rating,own=s.coins,budget=c.budget;
 assert(!N.trainYoung(s,p.id,'stale'));assert(!N.trainYoung(s,c.players[0].id,f.key));
 assert(N.trainYoung(s,p.id,f.key));assert.equal(p.rating,before+1);assert.equal(s.coins,own);assert.equal(c.budget,budget-N.clinicPrice);
 assert(!N.trainYoung(s,p.id,f.key));
 const restored=JSON.parse(JSON.stringify(s));assert.equal(N.clinicOptions(restored).length,0);assert.equal(N.state(restored).training.rating,p.rating);
 const low=JSON.parse(JSON.stringify(s));delete low.clubNetwork.training;low.clubNetwork.budget=N.wages(low.clubNetwork)+N.clinicPrice-1;assert.deepEqual(N.clinicOptions(low),[]);
 F.advance(restored);assert.deepEqual(N.clinicOptions(restored),[]);assert(N.createMatch(restored,f.key,41));
});

test('Second club round budget preserves a real clinic debit and settles the round exactly once',()=>{
 const N=require('./dist/network'),s=setup();s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'cedar'));const c=N.state(s),f=N.next(s),p=N.clinicOptions(s)[0],start=c.budget;
 assert(N.trainYoung(s,p.id,f.key));F.advance(s);const row=N.play(s,f.key);
 const expected={before:start,training:N.clinicPrice,income:row.income,wage:row.wage,after:c.budget,net:c.budget-start};
 assert.deepEqual(N.roundBudget(row),expected);assert.equal(row.clinic.player,p.id);
 assert.deepEqual(N.roundBudget(JSON.parse(JSON.stringify(row))),expected);
 assert.equal(N.roundBudget({...row,after:row.after+1}),null);assert.equal(N.play(s,f.key),null);
 const old={...row};delete old.clinic;assert.equal(N.roundBudget(old).training,0);
});

test('Second club archives a reconciled season budget without touching the first club',()=>{
 const N=require('./dist/network'),s=setup();s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s),start=c.budget,main=s.coins;
 while(N.next(s)){const x=N.next(s),p=N.clinicOptions(s)[0];if(p)assert(N.trainYoung(s,p.id,x.key));while(s.day<x.day)F.advance(s);assert(N.play(s,x.key));}
 const b=N.seasonBudget(c);
 assert.equal(b.before,start);assert.equal(b.after,c.budget);assert.equal(b.training,N.clinicPrice*6);
 assert.equal(b.after,b.before+b.income-b.wage-b.training);assert.equal(s.coins,main);
 const wrong=structuredClone(c);wrong.results[1].before++;assert.equal(N.seasonBudget(wrong),null);
 assert(N.roll(s,1));assert.deepEqual(c.financeArchive[0],{season:1,...b});
 assert.equal(N.seasonBudget(c),null);assert(!N.roll(s,1));assert.deepEqual(JSON.parse(JSON.stringify(s)).clubNetwork.financeArchive,c.financeArchive);
});

test('A second club previews exact generational changes before rollover without mutating the save',()=>{
 const N=require('./dist/network'),s=setup();s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s);assert.deepEqual(N.growthPreview(s),[]);
 c.mentor={name:'Coach',role:'НП',since:1};
 while(N.next(s)){const f=N.next(s);while(s.day<f.day)F.advance(s);assert(N.play(s,f.key));}
 const photo=JSON.stringify(s),preview=N.growthPreview(s);
 assert.equal(JSON.stringify(s),photo);assert(preview.some(x=>x.retire));assert(preview.some(x=>x.coached&&x.delta===2));
 assert(N.roll(s,1));
 for(const x of preview){const player=c.players.find(y=>y.id===x.id);if(x.retire)assert(!player);else assert.equal(player.rating,x.nextRating);}
});

test('Second club lineup board uses the actual starting coordinates and updated starting roster',()=>{
 const N=require('./dist/network'),s=setup();s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s),f=N.next(s),p=N.clinicOptions(s)[0];
 assert(N.trainYoung(s,p.id,f.key));
 const alternate=c.players[11],a=c.players.find(x=>x.role===alternate.role&&x.id!==p.id);
 assert(N.swap(s,a.id,alternate.id));
 const before=JSON.stringify(s),shown=N.lineupPreview(s);
 assert.equal(JSON.stringify(s),before);assert.equal(shown.length,11);assert(!shown.some(x=>x.id===a.id));assert(shown.some(x=>x.id===alternate.id));
 assert(shown.find(x=>x.id===p.id).trained);while(s.day<f.day)F.advance(s);
 const m=N.createMatch(s,f.key,72);assert(m);
 assert.deepEqual(shown.map(x=>[x.id,x.number,x.x,x.y]),m.players.filter(x=>x.team===0).map(x=>[x.id,x.number,x.hx,x.hy]));
});

test('Second club forecast gives the exact weather and venue before home and away rounds',()=>{
 const N=require('./dist/network');
 for(const [id,homeArena] of [['harbor','garden'],['cedar','port']]){
  const s=setup();s.coins=8500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
  assert(N.acquire(s,id));assert.equal(N.fixtureConditions(s).arena,homeArena);
  const homes=new Set();
  while(N.next(s)){
   const f=N.next(s),before=JSON.stringify(s),p=N.fixtureConditions(s);
   assert.equal(JSON.stringify(s),before);homes.add(f.home);
   assert.equal(p.arena,f.home?homeArena:'aurora');
   assert.equal(p.tip,F.weather[p.weather].tip);
   while(s.day<f.day)F.advance(s);
   assert.deepEqual(N.fixtureConditions(s),p);
   const m=N.createMatch(s,f.key,72);assert(m);
   for(const k of ['arena','venue','weather'])assert.equal(m[k],p[k]);
   assert(N.play(s,f.key));
  }
  assert.equal(homes.size,2);assert.equal(N.fixtureConditions(s),null);
 }
});

test('Alex visibly answers the invitation in the opening without moving the planted feet',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const p=c.window.YardPrologue;
 const html=p.scene(1000,Story.firstBalls,false);
 assert.match(html,/yard-trap-foot[^]+yard-alex-rise[^]+yard-alex-answer[^]+yard-look/);
 assert.match(html,/Алекс машет в ответ и выпрямляется/);
 assert.match(p.scene(1000,Story.firstBalls,true),/yard-short yard-prefer-still/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const delay=name=>Number(css.match(new RegExp(name+' [0-9.]+s ([0-9.]+)s'))?.[1]);
 assert(delay('yard-welcome-wave')<delay('yard-answer-wave'));
 assert(delay('yard-return-pass')+.86<delay('yard-rise-to-play'));
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-intro \.yard-art \*[^}]+animation:none!important/);
});

test('Intro dialogue follows actual movement and route buttons do not wait for the cinema',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 assert.match(html,/yard-caption-play[^]+yard-caption-welcome[^]+yard-caption-choice[^]+yard-actions/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const windowFor=name=>{const m=css.match(new RegExp('(?:animation:|,)'+name+' ([0-9.]+)s ([0-9.]+)s'));return [Number(m?.[2]),Number(m?.[1])];};
 assert(windowFor('yard-return-pass')[0]<windowFor('yard-caption-welcome')[0]);
 assert(windowFor('yard-answer-wave')[0]+windowFor('yard-answer-wave')[1]<windowFor('yard-caption-alex')[0]);
 assert.doesNotMatch(css.match(/^\.yard-actions\{[^}]+\}/m)[0],/(animation|visibility|opacity)/);
 assert.match(css,/\.yard-short \.yard-story-caption span:last-child\{opacity:1\}/);
});

test('Intro camera keeps the ball and both sides of the action inside common frame shapes',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8'),rule=css.match(/\.yard-first-touch:not\(\.yard-short\) \.yard-art\{transform-origin:(\d+)% (\d+)%;animation:yard-opening-camera [^}]+\}/);
 assert(rule);
 const zooms=[...css.match(/@keyframes yard-opening-camera\{[^]+?\n\}/)[0].matchAll(/scale\(([^)]+)\)/g)].map(x=>Number(x[1]));
 assert(Math.max(...zooms)>1.08);
 for(const [w,h] of [[308,308/1.48],[378,378/1.48],[442,442*352/640],[960,528]]){
  const fit=Math.max(w/640,h/352),ox=(w-640*fit)/2,oy=(h-352*fit)/2;
  for(const z of zooms)for(const [x,y] of [[112,320],[154,248],[204,289],[352,229],[481,186],[510,207]]){
   const px=w*rule[1]/100,py=h*rule[2]/100;
   const u=px+(ox+x*fit-px)*z,v=py+(oy+y*fit-py)*z;
   assert(u>=6&&u<=w-6&&v>=6&&v<=h-6);
  }
 }
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-first-touch:not\(\.yard-short\) \.yard-art\{animation:none!important/);
});

test('Opening off-ball movement uses articulated legs and arms only on background footballers',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-first-touch:not\(\.yard-short\) :is\(\.yard-scrimmage-press,\.yard-scrimmage-cover\) \.yard-leg-back\{[^}]+yard-offball-step/);
 assert.match(css,/\.yard-first-touch:not\(\.yard-short\) :is\(\.yard-scrimmage-press,\.yard-scrimmage-cover\) \.yard-arm\{[^}]+yard-offball-arms/);
 assert.match(css,/\.yard-keeper \.yard-arm\{[^}]+yard-keeper-ready/);
 assert.match(css,/@keyframes yard-offball-step\{[^]+?rotate\(-23deg\)[^]+?rotate\(20deg\)/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-intro \.yard-art \*[^}]+animation:none!important/);
});

test('The opening highlights the loose ball after the receiver touches it, not before the first pass',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 assert.match(c.window.YardPrologue.scene(1000,Story.firstBalls,false),/yard-receiver[^]+yard-lost-ball[^]+yard-flight/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const delay=Number(css.match(/yard-loose-ball \.78s ([\d.]+)s/)[1]);
 assert(delay>5.85*.55&&delay<5.85*.79);
 assert.match(css,/\.yard-receiver \.yard-arm\{[^}]+yard-reach-late/);
 assert.match(css,/\.yard-lost-ball\{opacity:0\}/);
});

test('Workshop shows Alex gripping the handle and moving with it only after pumping',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 assert.match(c.window.YardPrologue.workshop(false,false),/yard-pump-handle[^]+yard-pump-grip[^]+pumpFirstBall/);
 assert.match(c.window.YardPrologue.workshop(true,false),/yard-pumped[^]+yard-pump-grip[^]+leaveYardRoute/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-pumped :is\(\.yard-pump-handle,\.yard-pump-grip\)\{animation:yard-pump-stroke \.30s ease-in-out 3\}/);
});

test('In the yard training the foot hits before the ball flies and the net reacts only on arrival',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 const kick=Number(css.match(/animation:yard-training-kick ([\d.]+)s/)[1]);
 const fly=Number(css.match(/animation:yard-training-ball ([\d.]+)s/)[1]);
 const wait=Number(css.match(/@keyframes yard-training-ball\{0%,([\d]+)%/)[1])/100;
 const contact=Number(css.match(/@keyframes yard-training-kick[^\n]+?(\d+)%\{transform:rotate\(-22deg\)/)[1])/100;
 const net=Number(css.match(/yard-local-net \.42s ([\d.]+)s/)[1]);
 assert(fly*wait>=kick*contact);
 assert(fly*wait-(kick*contact)<.015);
 assert.equal(net,fly);
 assert.match(css,/\[data-yard-hit\] \.yard-net-fabric\{[^}]*transform-origin:var\(--yard-end-x\) 205px/);
 const view={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),view);
 const pick=(hit)=>view.window.YardPrologue.drill(Number(hit),null,'middle',Story.soloLabels,{hit,lane:'left'},null,false,'');
 assert.match(pick(true),/data-yard-hit="left"[^]*yard-net-fabric[^]*yard-goal-net/);
 assert.doesNotMatch(pick(true),/class="yard-net-hit"|#fff2ba/);
 assert.doesNotMatch(pick(false),/data-yard-hit=/);
});

test('Practice Alex has distinct sleeves and hands, with brief counterbalance at the actual kick',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.drill(1,null,'middle',Story.soloLabels,{hit:true,lane:'left'},null,false,'');
 assert.match(html,/yard-shooter-arm-left" data-yard-joint="shoulder"[^]+fill="#527d8e"[^]+fill="#b78060"/);
 assert.match(html,/yard-shooter-arm-right" data-yard-joint="shoulder"[^]+fill="#79abb4"[^]+fill="#d29a75"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-drill:not\(\.yard-short\) \[data-shot\]:not\(\[data-shot="ready"\]\) \.yard-shooter-arm-right[^}]+yard-practice-arm-front \.68s/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-shooter-arm-left,\.yard-shooter-arm-right\{animation:none!important/);
});

test('Yard shot shadow follows both real shot outcomes while its height stays on the ground',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const hit of [true,false]){
  const s=c.window.YardPrologue.drill(+hit,null,'middle',Story.soloLabels,{hit,lane:'right'},null,false,'',null,'borrow',[]);
  assert.match(s,/yard-shot-shadow[^]+yard-drill-ball/);
  assert(s.includes('--yard-end-x:'+(hit?424:486)+'px;--yard-end-y:'+(hit?207:246)+'px'));
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-shadow-follows \.76s cubic-bezier\(\.42,\.05,\.3,1\)/);
 assert.match(css,/@keyframes yard-shadow-follows\{[^]+0%,27%[^]+100%\{transform:translate\(var\(--yard-end-x\),calc\(var\(--yard-end-y\) \+ 7px\)\)/);
});

test('Borrowing shows Alex approach the neighbour before the handoff, but not on normal drill entry',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const draw=(short,arrival)=>c.window.YardPrologue.drill(0,null,'left',Story.soloLabels,null,null,short,'',arrival,'borrow',[]);
 assert.match(draw(false,'borrow'),/yard-ball-arrived[^]+Алекс подбегает, сосед подкатывает ему мяч/);
 assert.doesNotMatch(draw(true,'borrow'),/yard-ball-arrived/);
 assert.doesNotMatch(draw(false,null),/yard-ball-arrived/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const walk=Number(css.match(/yard-neighbor-approach ([\d.]+)s/)[1]);
 const pass=Number(css.match(/yard-handoff-ball ([\d.]+)s/)[1]);
 assert(walk<pass*.39);
 assert.match(css,/\.yard-ball-arrived:not\(\.yard-short\) \.yard-shooter/);
});

test('The borrowed ball waits beside the neighbour’s planted boots and rolls on the ground',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const h=c.window.YardPrologue.drill(0,null,'left',Story.soloLabels,null,null,false,'','borrow','borrow',[]);
 assert.match(h,/yard-neighbor" transform="translate\(301 284\) scale\(-1.54 1.54\)"[^]+yard-shooter-arm-left/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/@keyframes yard-handoff-ball[^\n]*20%,40%[^}]+266px,315px/);
 assert.match(css,/@keyframes yard-lend-kick[^\n]*40%\{transform:rotate\(-21deg\)/);
 const footTop=284+1.54*21,footBottom=284+1.54*26;
 assert(315>=footTop-2&&315<footBottom&&301-266>3*7.6);
 assert(313>footTop-4);
});

test('Market catch is visible when the purchased ball reaches Alex, and still mode shows the received ball',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const p=c.window.YardPrologue;
 assert.match(p.market(false,965,35),/yard-market-catch[^]+yard-market-payment[^]+yard-market-ball[^]+965 ◈/);
 assert.match(p.market(true,965,35),/yard-market yard-short/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-receive-market \.52s 1\.18s/);
 assert.match(css,/\.yard-market\.yard-short \.yard-market-catch\{transform:rotate\(-72deg\)\}/);
 assert(1.18+0.52*0.64>1.7*.88&&1.18+0.52*0.64<1.7);
 const html=p.market(false,965,35);
 assert.match(html,/class="yard-market-alex"[^]+class="yard-market-catch" data-yard-joint="shoulder"/);
 assert.doesNotMatch(html,/#ffe0af/);
 const angle=-72*Math.PI/180, handX=231+2.6*(8+5*Math.cos(angle)-6*Math.sin(angle)),
       handY=266+2.6*(-5+5*Math.sin(angle)+6*Math.cos(angle));
 assert(Math.hypot(handX-270,handY-246)<4);
});

test('Pair-player names are attached to moving player sprites instead of jumping to the destination',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const q={our:[20,40],friend:[35,55],open:[65,30],ball:[35,55],title:'Пас',text:'Пас',choices:[['feet','В ноги'],['lead','На ход']],answer:'lead'};
 const out=c.window.YardPrologue.pair(q,1,{name:'Рен Танака',player:'P10'},'',{style:'lead',from:[20,40],friendFrom:[22,51]},false,false,'borrow');
 const alexAt=out.indexOf('class="yard-partner-alex"'), friendAt=out.indexOf('class="yard-partner-friend"'), ballAt=out.indexOf('class="yard-pair-ball"');
 assert(alexAt>=0&&alexAt<friendAt&&friendAt<ballAt);
 assert.match(out.slice(alexAt,friendAt),/class="yard-pair-name"[^>]+>Алекс<\/text><\/g>/);
 assert.match(out.slice(friendAt,ballAt),/class="yard-pair-name"[^>]+>Рен<\/text><\/g>/);
 assert.equal([...out.matchAll(/class="yard-pair-name"/g)].length,2);
});

test('Each paired pass begins at foot contact and the short pass stops at the receiver trap',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 const kick=css.match(/@keyframes yard-pair-kick\{[^\n]+?(\d+)%\{transform:rotate\(-27deg\)/)[1];
 const trap=css.match(/@keyframes yard-pair-trap\{[^\n]+?(\d+)%\{transform:rotate\(-20deg\)/)[1];
 for(const style of ['ground','lane'])assert.equal(css.match(new RegExp('@keyframes yard-pair-'+style+'\\{0%,(\\d+)%'))[1],kick);
 assert.equal(css.match(/@keyframes yard-pair-ground\{[^\n]+?(\d+)%,100%\{transform:none/)[1],trap);
});

test('Optional opening audio schedules only four field contacts and stops after a skip or route change',()=>{
 const P=require('./dist/presentation');
 const queued=[],played=[],cancelled=[];
 let visible=true,unlocks=0;
 const opts=[()=>visible,(fn,time)=>{queued.push({fn,time});return queued.length-1;},i=>cancelled.push(i),(...args)=>played.push(args),()=>{unlocks++;return true;}];
 P.yardReplaySound(0,...opts)();assert.equal(unlocks,0);
 const stop=P.yardReplaySound(25,...opts);assert.equal(unlocks,1);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const percent=(name,deg)=>+css.match(new RegExp('@keyframes '+name+'[^\\n]+?(\\d+)%\\{transform:rotate\\('+deg+'deg\\)'))[1]/100;
 const first=+css.match(/animation:yard-kick ([\d.]+)s/)[1]*1000;
 const release=+css.match(/yard-return-pass [.\d]+s ([\d.]+)s/)[1]*1000;
 assert.deepEqual(queued.map(x=>x.time),[Math.round(first*percent('yard-kick',-30)),Math.round(first*percent('yard-kick-back',20)),Math.round(first*percent('yard-trap-step',-13)),Math.round(release)]);
 queued[0].fn();visible=false;queued[1].fn();stop();visible=true;queued[3].fn();
 assert.deepEqual(played,[['touch',25]]);assert.deepEqual(cancelled,[0,1,2,3]);
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.doesNotMatch(app,/Presentation\.yardReplaySound\(/);
});

test('Intro ground light belongs behind the footballers and never tints the training targets',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const p=c.window.YardPrologue;
 assert.match(p.scene(1000,Story.firstBalls,false),/yard-evening-ground[^]+yard-evening-light[^]+yard-runner[^]+yard-flight/);
 assert.doesNotMatch(p.drill(0,'left','left',Story.soloLabels,null,null,false,'',null,'borrow',[]),/yard-evening-light/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-first-touch:not\(\.yard-short\) \.yard-evening-light\{animation:yard-evening-glow 8\.2s/);
});

test('The opening prioritizes the scene while the existing menu stays available and Escape closes it',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/body:has\(#root>:is\(\.yard-first-touch,\.yard-workshop,\.yard-market,\.yard-drill,\.yard-pair\)\)>header #yard-mobile-nav\{\s*display:grid/);
 assert.match(css,/body:has\(#root>:is\(\.yard-first-touch,\.yard-workshop,\.yard-market,\.yard-drill,\.yard-pair\)\):not\(:has\(#yard-mobile-nav\[aria-expanded=true\]\)\)>#tabs\{display:none\}/);
 const js=fs.readFileSync('dist/app.js','utf8');
 const f=js.slice(js.indexOf('function closeYardNavOnEscape'),js.indexOf('tabs.addEventListener(\'keydown\',closeYardNavOnEscape)'));
 assert.match(f,/e.key!==\'Escape\'[^]+\'aria-expanded\',\'false\'[^]+yardNav\.focus/);
});

test('The final goal brings both friends into the yard after net contact without replaying after reload',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const build=(hit,short=false)=>c.window.YardPrologue.drill(3,null,null,Story.soloLabels,hit,Story.invites,short,'Мяч.');
 const active=build({hit:true,lane:'middle'}),back=build(null);
 assert.match(active,/yard-invitation-arrival/);
 assert.match(active,/yard-invite-ren[^]*?>Рен<[^]*?yard-invite-leo[^]*?>Лео</);
 for(const m of [active,back])assert.match(m,/data-action="roadInvite:ren"[^>]*>[^]*data-action="roadInvite:leo"/);
 assert.doesNotMatch(back,/yard-invitation-arrival/);
 assert.doesNotMatch(build({hit:false,lane:'middle'}),/yard-invitation-arrival/);
 assert.match(build({hit:true,lane:'middle'},true),/yard-invitation-arrival yard-short/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 for(const mark of css.matchAll(/--yard-join-delay:([\d.]+)s/g))assert(Number(mark[1])>0.76);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.yard-invitation-arrival/);
});

test('Invitation controls highlight only their corresponding on-field friend',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.drill(3,null,null,Story.soloLabels,null,Story.invites,false,'Мяч.');
 const css=fs.readFileSync('dist/identity.css','utf8');
 for(const id of ['ren','leo']){
  assert(html.includes('class="yard-invite-'+id+'"'));assert(html.includes('data-action="roadInvite:'+id+'"'));
  assert(css.includes('[data-action="roadInvite:'+id+'"]:is(:hover,:focus-visible)) .yard-invite-'+id+' .yard-invite-halo'));
 }
 assert.equal((html.match(/class="yard-invite-halo"/g)||[]).length,2);
});

test('A friend can be invited directly from their on-field figure or the accessible button',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.drill(3,null,null,Story.soloLabels,null,Story.invites,false,'Мяч.');
 const field=html.match(/<svg class="yard-art"[^]*?<\/svg>/)[0];
 assert.match(field,/aria-hidden="true"/);
 for(const id of ['ren','leo']){
  assert(field.includes('class="yard-invite-pick" data-action="roadInvite:'+id+'"'));
  assert(html.includes('<button type="button" data-action="roadInvite:'+id+'" aria-label='));
 }
 assert.equal((field.match(/class="yard-invite-hit"/g)||[]).length,2);
 assert.match(fs.readFileSync('dist/app.js','utf8'),/road-target:not\(:disabled\), button\[data-action\^="roadInvite:"\]/);
});

test('In both training routes Alex visibly opens before the friend returns the ball',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 const settled=Number(css.match(/@keyframes yard-return-open\{[^\n]*?(\d+)%,100%\{transform:none/)[1]);
 const contact=Number(css.match(/@keyframes yard-return-feed\{[^\n]+?(\d+)%\{transform:rotate\(-27deg\)/)[1]);
 const departure=Number(css.match(/@keyframes yard-return-ball\{0%,(\d+)%/)[1]);
 const caught=Number(css.match(/@keyframes yard-return-receive\{[^\n]+?(\d+)%\{transform:rotate\(-30deg\)/)[1]);
 const landed=Number(css.match(/@keyframes yard-return-ball\{[^\n]+?(\d+)%,100%\{transform:none/)[1]);
 assert(settled<contact);assert.equal(contact,departure);assert.equal(landed,caught);
 for(const [id,pass,run] of [['ren','feet','right'],['leo','lead','left']]){
  const s=Story.beginRoad(setup());assert(Story.pickFirstBall(s,'borrow'));
  for(const x of Story.soloTargets)Story.soloShot(s,x);
  assert(Story.inviteRoad(s,id));assert(Story.pairChoice(s,pass).ok);
  const prior=Story.pairScene(s);
  assert(Story.pairChoice(s,run).ok);const next=Story.pairScene(s);
  assert.deepEqual(next.ball,prior.open);assert.notDeepEqual(next.ball,prior.ball);assert.equal(next.answer,'shot');
 }
});

test('Finishing both yard drills records the exact capped match-pair benefit only once',()=>{
 for(const [id,pass,run,initial] of [['ren','feet','right',2],['leo','lead','left',6]]){
  const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');
  for(const aim of Story.soloTargets)Story.soloShot(s,aim);
  assert(Story.inviteRoad(s,id));
  const key=F.pairKey('P09',Story.invites[id].player);s.links[key]=initial;
  assert.equal(Story.pairReceipt(s),null);
  for(const move of [pass,run,'shot'])assert(Story.pairChoice(s,move).ok);
  const after=Math.min(6,initial+1),p=Story.pairReceipt(JSON.parse(JSON.stringify(s)));
  assert.equal(s.links[key],after);assert.deepEqual(p,{friend:Story.invites[id].name,before:initial,after,delta:after-initial});
  assert.equal(Story.pairChoice(s,'shot'),null);assert.equal(s.links[key],after);
  const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
  const html=c.window.YardPrologue.lineup('recruit','Команда','Выбери',Story.yardRecruits,Story.invites[id],null,'',true,null,null,null,false,null,null,p);
  assert.match(html,id==='ren'?/Связка с Реном: сыгранность 2 → 3 из 6/:/Связка с Лео: сыгранность уже 6 из 6/);
  const legacy=structuredClone(s);delete legacy.campaign.solo.pairReceipt;assert.equal(Story.pairReceipt(legacy),null);
  s.campaign.solo.pairReceipt.friend=id==='ren'?'leo':'ren';assert.equal(Story.pairReceipt(s),null);
 }
});

test('The final yard shot flies after contact and hits only the actual corner before the goal caption',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const yard=c.window.YardPrologue;
 for(const [id,pass,run,corner] of [['ren','feet','right','right'],['leo','lead','left','left']]){
  const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const x of Story.soloTargets)Story.soloShot(s,x);
  Story.inviteRoad(s,id);Story.pairChoice(s,pass);Story.pairChoice(s,run);const q=Story.pairScene(s);
  const args=['recruit','Команда','Выбери',Story.yardRecruits,Story.invites[id]];
  const snapshot={from:q.ball,goal:q.open,friend:q.friend};
  const finished=yard.lineup(...args,snapshot,'',false);
  assert(finished.includes('data-yard-finish-net="'+corner+'"'));
  assert.match(finished,/class="yard-lineup-ground"[^>]*--yard-from-ground-y:/);
  assert.doesNotMatch(yard.lineup(...args,null,'',false),/data-yard-finish-net|yard-lineup-ground/);
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/@keyframes yard-final-flight\{0%,33%/);
 assert.match(css,/yard-final-impact \.37s var\(--yard-final-duration\) both/);
 assert.match(css,/yard-finish-caption \.25s var\(--yard-final-duration\) both/);
 assert.match(css,/\.yard-short \.yard-art \*\{animation:none!important\}/);
});

test('Recruitment shows both yard candidates with the exact goalkeeper and defender outcomes before choosing',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const x of Story.soloTargets)Story.soloShot(s,x);
 Story.inviteRoad(s,'ren');for(const x of ['feet','right','shot'])assert(Story.pairChoice(s,x).ok);
 const args=['recruit','Команда','Выбери',Story.yardRecruits,Story.invites.ren];
 const html=c.window.YardPrologue.lineup(...args,null,'',false);
 assert.match(html,/data-recruit-preview="dan"[^]*data-recruit-preview="kai"/);
 assert.match(html,/yardSetup:recruit:dan[^]*?Защита: Дан · Ворота: Никита/);
 assert.match(html,/yardSetup:recruit:kai[^]*?Ворота: Кай · Защита: Саша/);
 assert.equal(Story.yardRecruits.dan.local[1],'Никита Белов');assert.equal(Story.yardRecruits.kai.local[1],'Саша Волин');
 assert.equal(Story.roadStage(s),'yard-recruit');Story.pickYard(s,'recruit','kai');
 const next=c.window.YardPrologue.lineup('captain','Команда','Выбери',Story.yardCaptainChoices(s),Story.invites.ren,null,'',false,'kai','kai');
 assert.match(next,/В команде: Кай/);
 assert.match(next,/Кай Шторм<\/b><small>Вратарь<\/small>/);
 assert.match(next,/Рен Солнце<\/b><small>Нападающий<\/small>/);
 assert.doesNotMatch(next,/data-action="yardSetup:captain:dan"/);

 assert.doesNotMatch(next,/data-recruit-preview/);assert.match(next,/data-yard-recruit="kai"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/data-lineup-shot="goal"\] \.yard-recruit-scout/);
});

test('The actual saved captain wears a band and only the confirmation plays a salute',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [inv,recruit,cap,name] of [['ren','kai','kai','Кай Шторм'],['leo','dan','dan','Дан Рок'],['leo','kai','ren','Рен Солнце'],['ren','kai','ren','Рен Солнце']]){
  const a=['role','Роль','Выбери',Story.yardRoles,Story.invites[inv],null,'',false,recruit,null,null,false,cap];
  const first=c.window.YardPrologue.lineup(...a,cap), reload=c.window.YardPrologue.lineup(...a,null);
  assert.match(first,/data-captain-moment="confirmed"/);
  for(const html of [first,reload]){assert.equal(html.match(/data-yard-captain=/g)?.length,1);assert(html.includes('data-yard-captain="'+cap+'"'));assert(html.includes('Капитан: '+name));}
  assert.doesNotMatch(reload,/data-captain-moment/);
  if(cap==='ren'&&inv==='leo')assert.match(first,/yard-ren-captain/);
  a[7]=true;assert.doesNotMatch(c.window.YardPrologue.lineup(...a,cap),/data-captain-moment/);
 }
});

test('Role preview marks the same attack and midfield spots that Alex and Theo swap on kickoff',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const Y=c.window.YardPrologue;
 const stage=Y.lineup('role','Роль','Выбери',Story.yardRoles,Story.invites.leo,null,'',false,'kai',null,null,false,'kai');
 const points=Object.fromEntries([...stage.matchAll(/data-yard-role-target="(forward|midfield)" data-action="yardSetup:role:[a-z]*" transform="translate\((\d+ \d+)\)"/g)].map(m=>[m[1],m[2]]));
 assert.deepEqual(Object.keys(points).sort(),['forward','midfield']);
 assert.match(stage,/Алекс впереди · Тео в центре[^]*Алекс в центре · Тео впереди/);
 const fixture={title:'Дворовое дерби',place:'Двор',rival:'Соседи'};
 for(const role of Object.keys(points)){
  const scene=Y.kickoff(fixture,'Кай','Роль',false,{recruit:'kai',captain:'kai',role});
  const check=(who,pos)=>scene.includes('data-yard-kickoff-player="'+who+'" data-yard-position="'+pos+'" data-yard-captain="no"><g transform="translate('+points[pos]+')"');
  assert(check('alex',role));assert(check('theo',role==='forward'?'midfield':'forward'));
  const [x,y]=points[role].split(' ').map(Number);
  assert(scene.includes('<g transform="translate('+(x+13)+' '+(y+15)+')"><g class="yard-enter-ball"'));
  assert.match(scene,/Алекс начнёт с мячом/);

 }
});

test('A preview of Alex taking kickoff matches both actual yard roles even if another forward was previously selected',()=>{
 assert.doesNotMatch(Story.invites.ren.line,/Дан встанет|Ты бьёшь/);
 assert.match(Story.invites.ren.line,/решим, кто где сыграет/);
 for(const role of ['forward','midfield']){
  const s=Story.beginRoad(setup());
  assert(Story.pickFirstBall(s,'borrow'));
  for(const x of Story.soloTargets)assert(Story.soloShot(s,x).hit);
  assert(Story.inviteRoad(s,'leo'));
  for(const x of ['lead','left','shot'])assert(Story.pairChoice(s,x).ok);
  assert(Story.pickYard(s,'recruit','dan'));assert(Story.pickYard(s,'captain','dan'));assert(Story.pickYard(s,'role',role));
  const m=F.match(s,rows,82),other=F.get(m,'P10'),alex=F.get(m,'P09');
  m.storyFixture='yard';m.owner=m.control=m.starter=other.id;other.x=51.9;other.y=34;
  m.ball={x:other.x,y:other.y,vx:0,vy:0};const point={...m.ball};
  assert(Story.applyYardSetup(s,m));
  assert.equal(m.owner,alex.id);assert.equal(m.control,alex.id);assert.equal(m.starter,alex.id);
  assert.deepEqual(m.ball,point);assert.equal(alex.x,point.x);assert.equal(alex.y,point.y);
  assert.equal(other.x,other.hx);assert.equal(other.y,other.hy);assert.equal(m.time,0);
 }
});

test('The first derby lineup walks in without using match ticks or delaying kickoff',()=>{
 const layoutCSS=fs.readFileSync('dist/identity.css','utf8');
 assert.match(layoutCSS,/@media\(max-height:520px\) and \(orientation:landscape\)\{\s*\[data-opening-frame\]\.yard-kickoff \.yard-window\{width:min\(100%,calc\(\(100svh - 88px\) \* 1\.81818\)\);justify-self:center/);
 assert.match(layoutCSS,/\.yard-kickoff \.yard-derby-actions button\{min-height:44px/);

 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());const snapshot=JSON.stringify(s);
 const y=Object.freeze({recruit:'kai',captain:'kai',role:'midfield'});
 const html=c.window.YardPrologue.kickoff({title:'Дворовое дерби',place:'Двор',rival:'Соседи'},'Кай','Центр',false,y);
 assert.match(html,/yard-enter-team[^]*data-yard-kickoff-player="alex"[^]*yard-enter-rivals/);
 assert.match(html,/data-action="roadMatch:yard">/);
 assert.equal(JSON.stringify(s),snapshot);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-kickoff:not\(\.yard-short\)[^\n]*yard-leg-front[^\n]*yard-entrance-stride/);
 assert.match(css,/\.yard-kickoff:not\(\.yard-short\)[^\n]*yard-leg-back[^\n]*reverse/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-intro \.yard-art \*/);
});


test('A stuck game exposes the standalone retry before the browser load event finishes',()=>{
 const vm=require('node:vm'), html=fs.readFileSync('dist/index.html','utf8');
 const begin=html.indexOf('<section class="game-boot"'), handler=html.indexOf('(()=>{',begin);
 assert(begin>=0&&handler>begin&&handler<html.indexOf('<dialog id="stale-career"'));
 const script=html.slice(handler,html.indexOf('</script>',handler));
 let mount,late,watchdog,cleared;
 const fields={'.game-boot-status':{textContent:'Подготавливаем поле…'},'.game-boot-retry':{hidden:true}};
 mount={querySelector:s=>fields[s]};
 vm.runInNewContext(script,{window:{
  setTimeout(f,d){assert.equal(d,7000);watchdog=f;return 99;},
  clearTimeout(v){cleared=v;},
  addEventListener(n,f,opts){if(n==='error'){assert.equal(opts,true);return;}assert.equal(n,'load');late=f;}
 },document:{querySelector:()=>mount}});
 assert.equal(fields['.game-boot-retry'].hidden,true);
 watchdog();assert.equal(fields['.game-boot-retry'].hidden,false);
 assert.equal(fields['.game-boot-status'].textContent,'Поле загружается дольше обычного.');
 late();assert.equal(cleared,99);
 assert.equal(fields['.game-boot-status'].textContent,'Поле не успело загрузиться.');
 mount=null;fields['.game-boot-retry'].hidden=true;watchdog();late();assert.equal(fields['.game-boot-retry'].hidden,true);
 assert.match(html,/body:has\(#root>\.game-boot\)>#tabs\{display:none\}/);
});

test('Online app is preloaded as an immutable hash while the offline copy remains self-contained',async()=>{
 const {createHash}=require('node:crypto');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const get=path=>worker.fetch(new Request('https://game.example'+path),{});
 const online=await (await get('/?intro=1')).text(),off=await (await get('/index.html')).text();
 const manifest=await get('/game-release.txt'),releaseText=await manifest.text();
 assert.equal(manifest.status,200);assert.match(manifest.headers.get('Content-Type'),/^text\/plain/);
 assert.equal(manifest.headers.get('Cache-Control'),'no-store');
 assert.equal(releaseText,/<small id="game-release" data-release="([0-9]{4,6})">/.exec(online)[1]+'\n');
 assert(releaseText.length<=7);
 const runtime=Buffer.concat(['prologue','turnview','app'].map(name=>Buffer.concat([fs.readFileSync('dist/'+name+'.js'),Buffer.from('\n;\n')])));
 const expected='/runtime/game-'+createHash('sha256').update(runtime).digest('hex').slice(0,24)+'.js';
 assert(online.includes('<link rel="preload" as="script" href="'+expected+'">'));
 assert(online.includes('<script defer data-rising-online-runtime src="'+expected+'"></script>'));
 assert(online.includes("link.href='/play-current'+location.search"));
 assert.match(online,/<a href="\/play-current" data-standalone-retry/);
 const vm=require('node:vm'), start=online.indexOf('(()=>{',online.indexOf('<section class="game-boot"'));
 let watch,stop=0;const handlersBoot={},link={href:''},retry={hidden:true,querySelector:()=>link},state={textContent:''};
 vm.runInNewContext(online.slice(start,online.indexOf('</script>',start)),{
  document:{querySelector:()=>({querySelector:key=>key==='.game-boot-retry'?retry:state})},
  window:{setTimeout(fn){watch=fn;return 1;},clearTimeout(){stop++},addEventListener(k,f){handlersBoot[k]=f}},location:{search:'?intro=1&scene=opening'}
 });
 handlersBoot.error({target:{hasAttribute:()=>false}});assert.equal(retry.hidden,true);
 watch();assert.equal(link.href,'/play-current?intro=1&scene=opening');assert.equal(retry.hidden,false);
 assert.match(state.textContent,/дольше обычного/);
 handlersBoot.error({target:{hasAttribute:key=>key==='data-rising-online-runtime'}});
 assert.equal(stop,1);assert.match(state.textContent,/файлы игры/);
 handlersBoot.load();assert.match(state.textContent,/файлы игры/);
 assert.match(online,/>Открыть резервную версию<\/a>/);
 assert.doesNotMatch(off,/>Открыть резервную версию<\/a>/);
 assert(off.includes('requestAnimationFrame(frame);'));assert(!off.includes('<script defer data-rising-online-runtime'));
 assert(Buffer.byteLength(off)-Buffer.byteLength(online)>280000);
 const asset=await get(expected);assert.equal(asset.status,200);assert.match(asset.headers.get('Cache-Control'),/immutable/);
 assert.deepEqual(Buffer.from(await asset.arrayBuffer()),runtime);
 assert.equal((await get('/runtime/missing.js')).status,404);
 const handlers={}, stored=[];
 let fetched=online,asked;const origin='https://game.example';
 vm.runInNewContext(fs.readFileSync('dist/offline-worker.js','utf8'),{URL,self:{location:{origin},addEventListener:(k,f)=>{handlers[k]=f}},
  fetch:async url=>{asked=url;return new Response(fetched,{headers:{'content-type':'text/html'}})},
  caches:{open:async()=>({put:async(url)=>stored.push(url)})}});
 const install=()=>{let work;handlers.install({waitUntil:x=>{work=x}});return work;};
 await assert.rejects(install(),/release mismatch/);assert.equal(asked,origin+'/index.html');assert.deepEqual(stored,[]);
 fetched=off;await install();assert.deepEqual(stored,[origin+'/']);
});

test('Online invites use native sharing only on explicit click and keep a private clipboard fallback',async()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync('worker/field-client.js','utf8');
 const functions=source.slice(source.indexOf(' function shareable('),source.indexOf(" $('leave').onclick"));
 const link='https://game.example/field#match=fixture&invite=fixture&account=1',called=[],notes=[],fields={link:{value:link,select(){called.push(['select']);},focus(){called.push(['focus']);}},share:{},copy:{}};
 let throwShare=null,failCopy=false;
 const ctx={seat:{guestToken:'fixture',accounts:true},v:{joined:false},terminal:false,$:id=>fields[id],notice:s=>notes.push(s),navigator:{
  canShare:(({url})=>url===link),share:async data=>{called.push(['share',data.url]);if(throwShare)throw {name:throwShare};},
  clipboard:{writeText:async url=>{called.push(['copy',url]);if(failCopy)throw Error('unavailable');}}}};
 vm.runInNewContext(functions,ctx);
 assert.deepEqual(called,[]);await fields.share.onclick();assert.deepEqual(called,[['share',link]]);assert.deepEqual(notes,[]);
 throwShare='AbortError';await fields.share.onclick();assert.deepEqual(notes,[]);
 throwShare='NotAllowedError';await fields.share.onclick();assert.match(notes.at(-1),/скопировать/);assert.equal(called.filter(x=>x[0]==='copy').length,0);
 failCopy=true;await fields.copy.onclick();assert.deepEqual(called.slice(-3),[['copy',link],['focus'],['select']]);
 ctx.v.joined=true;const count=called.length;await fields.copy.onclick();await fields.share.onclick();assert.equal(called.length,count);
 const html=fs.readFileSync('worker/field.html','utf8');assert.match(html,/id="share" type="button" hidden/);
});

test('An expired account session offers sign-in without clearing the online room or mistaking an invalid guest link',async()=>{
 const vm=require('node:vm'),src=fs.readFileSync('worker/field-client.js','utf8');
 const section=src.slice(src.indexOf(' async function missingAccountSession('),src.indexOf(' async function move('));
 let session=false,ok=true,switchSeat=false;const actor={accounts:true,joined:true}, calls=[], messages=[],signIn={hidden:true};
 const ctx={seat:actor,busy:false,terminal:false,syncing:false,navigator:{onLine:true},$:(id)=>{assert.equal(id,'guest-signin');return signIn;},
  req:async()=>[{ok:false,status:404},{}],fetch:async(path,init)=>{calls.push([path,init.cache]);return {ok,json:async()=>{if(switchSeat)ctx.seat={accounts:true};return {signedIn:session};}};},
  render(){},schedule(){},notice:t=>messages.push(t),lost:t=>messages.push(t)};
 const refresh=vm.runInNewContext(section+'\nrefresh',ctx);
 await refresh();assert.deepEqual(calls,[['/api/field/account','no-store']]);assert.equal(ctx.seat,actor);
 assert.equal(signIn.hidden,false);assert.match(messages.pop(),/Вход истёк/);
 for(const [seat,loggedIn,available,probed] of [[actor,true,true,true],[actor,false,false,true],[{accounts:true,token:'synthetic'},false,true,false],[{token:'synthetic'},false,true,false]]){
  ctx.seat=seat;ctx.terminal=false;signIn.hidden=true;session=loggedIn;ok=available;calls.length=0;
  await refresh();assert.equal(signIn.hidden,true);assert.match(messages.pop(),/Приглашение недействительно/);assert.equal(calls.length,Number(probed));
 }
 ctx.seat=actor;ctx.terminal=false;ok=true;session=false;switchSeat=true;
 await refresh();assert.notEqual(ctx.seat,actor);assert.equal(ctx.terminal,false);assert.equal(signIn.hidden,true);assert.deepEqual(messages,[]);
});

test('Compact online pitch keeps the passer, recipient and pass action together without duplicate controls',()=>{
 const html=fs.readFileSync('worker/field.html','utf8');
 const row=html.match(/<div class="field-pass-row">([\s\S]*?)<div class="row coords">/)[1];
 assert.match(row,/<label for="actor">Игрок<\/label><select id="actor"><\/select>/);
 assert.match(row,/<label for="target">Кому пас<\/label><select id="target"><\/select>/);
 assert.match(row,/<button id="pass" class="action">Пас<\/button>/);
 for(const id of ['actor','target','pass'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
 assert.match(html,/\.field-pass-row\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1\.16fr\) auto/);
 const js=fs.readFileSync('worker/field-client.js','utf8');
 assert.match(js,/\$\('pass'\)\.onclick=\(\)=>move\('pass',\{target:Number\(\$\('target'\)\.value\)\}\)/);
});

test('Online hint and sync renders preserve native select options on the same roster',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('worker/field-client.js','utf8');
 const Option=class {constructor(text,value){Object.assign(this,{text,value});}};
 const write=vm.runInNewContext(src.slice(src.indexOf(' function options('),src.indexOf(' function draw('))+'\noptions',{Option});
 const noTarget={id:0,label:'Выбрать'},ren={id:6,label:'№8 CM'},theo={id:9,label:'№9 ST'};
 const el={options:[],value:'',replacements:0,replaceChildren(...o){this.options=o;this.value=o[0]?.value??'';this.replacements++;}};
 write(el,[noTarget,ren,theo],6);assert.equal(el.value,'6');
 const original=el.options[1];
 for(let i=0;i<10;i++)write(el,[noTarget,{...ren},theo],Number(el.value));
 assert.equal(el.replacements,1);assert.equal(el.options[1],original);assert.equal(el.value,'6');
 write(el,[noTarget,ren,theo],0);assert.equal(el.replacements,1);assert.equal(el.value,'0');
 write(el,[noTarget,theo],6);assert.equal(el.replacements,2);assert.equal(el.value,'0');
 write(el,[],0);assert.equal(el.replacements,3);assert.equal(el.value,'');
});

test('The first derby outcome shows a distinct on-field gesture from the recruited friend',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const css=fs.readFileSync('dist/identity.css','utf8'), app=fs.readFileSync('dist/app.js','utf8');
 for(const [score,friend,action,label] of [
  [[3,1],'leo','high-five','Лео даёт Алексу пять.'],
  [[1,1],'ren','handshake','Рен пожимает Алексу руку.'],
  [[0,3],'leo','shoulder','Лео кладёт руку Алексу на плечо.']
 ]){
  const html=c.window.YardPrologue.aftermath({score},Story.routes,false,null,false,friend);
  assert(html.includes('data-contact="'+action+'"'));assert(html.includes(label));
  assert(html.indexOf('data-contact=')<html.indexOf('class="yard-actions"'));
  assert.match(html,/roadChoice:open[^]*roadChoice:trial/);
  if(score[0]<score[1])assert.match(html,/Разберите пропущенные мячи/);
 }
 assert.match(css,/\.yard-result-gesture\{animation:yard-reaction-contact .33s .85s/);
 assert.match(app,/YardPrologue\.aftermath\(yardResult,[^\n]+s\.campaign\.solo\?\.invite,Story\.yardNet\(s\)/);
});

test('On reload, the campaign route offers no rival start button beside the saved derby',()=>{
 const app=fs.readFileSync('dist/app.js','utf8'),vm=require('node:vm');
 const body=app.slice(app.indexOf('function campaignPage('),app.indexOf('function roadWeather('));
 const s={campaign:{results:{},solo:{invite:'leo'},city:{}}};
 const ctx={s,Story:{...Story,roadStage:()=> 'yard'},League:{nationalPromotion:()=>null},
  btn:(key,label)=>'<button data-action="'+key+'">'+label+'</button>'};
 const page=vm.runInNewContext(body+'\ncampaignPage',ctx);
 assert.match(page(false),/data-action="roadMatch:yard"/);
 assert.doesNotMatch(page(true),/data-action="roadMatch:/);
 assert.match(page(true),/Путь команды/);
 assert.match(app,/\+campaignPage\(!!waiting\)/);
 assert.match(app,/btn\('resumeMatch',g\.phase==='end'[\s\S]{0,130}Продолжить матч/);
});

test('The first district training arrival shows the saved companion carrying the cones, not a fixed Ren',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const base=Story.beginRoad(setup());delete base.campaign.solo;delete base.campaign.yardSettings;
 assert(Story.recordRoad(base,{storyFixture:'yard',phase:'FINISHED',matchId:'district-fixture',score:[0,0]}));
 assert(Story.chooseRoad(base,'open'));const f=Story.districtNext(base);
 for(const [saved,helper,line] of [['leo','leo','Лео принёс'],['ren','ren','Рен принёс'],['stale','team','Команда принесла']]){
  const s=JSON.parse(JSON.stringify(base));s.campaign.solo={invite:saved};
  const before=JSON.stringify(s);const a=Story.districtArrival(s,f);
  const html=c.window.YardPrologue.district(f,0,false,'солнце',true,a);
  assert.match(html,new RegExp('data-district-helper="'+helper+'"'));
  assert.match(html,new RegExp(line+' конусы'));
  assert.match(html,/yard-cone-carried[^]*yard-cones-set[^]*data-action="roadMatch:street"/);
  assert.equal(JSON.stringify(s),before);
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-cone-carried\{animation:yard-cone-before .88s/);
 assert.match(css,/\.yard-cones-set\{animation:yard-cone-after .33s .88s/);
});

test('District replay restarts only the opponent warm-up without advancing or saving a match',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const args=[{tactics:'high',arena:'port',districtKey:'D-G1',place:'Двор',title:'Тур',rival:'Гости'},0,false,'солнце',true,null,null,false,require('./dist/tactics').rivals.high];
 assert.match(c.window.YardPrologue.district(...args),/data-district-demo="high"[^]*replayDistrictWarmup[^]*roadMatch:street/);
 args[2]=true;assert.doesNotMatch(c.window.YardPrologue.district(...args),/replayDistrictWarmup/);
 const app=fs.readFileSync('dist/app.js','utf8'),handler=app.slice(app.indexOf("if(k==='replayDistrictWarmup'"),app.indexOf("if(['replayYardIntro','stopOpeningAudio'"));
 let motion=[],paused=false,reduced=false,prefers=false;
 const original={cloneNode:deep=>({deep}),replaceWith:x=>motion.push(x.deep)};
 const ctx={k:'replayDistrictWarmup',tab:'career',Story:{roadStage:()=> 'street'},s:{},
  MatchSave:{read:()=>paused},root:{querySelector:()=>original},Presentation:{read:()=>({reduce:reduced})},
  matchMedia:()=>({matches:prefers})};
 const step=()=>vm.runInNewContext('(function(){'+handler+'})()',ctx);
 step();assert.deepEqual(motion,[true]);
 paused=true;step();paused=false;reduced=true;step();reduced=false;prefers=true;step();assert.deepEqual(motion,[true]);
});

test('The selected friend is the first suggested derby recipient when a legal pass exists',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const friend of ['leo','ren']){
  const s=Story.beginRoad(setup());s.campaign.solo={goals:3,lesson:3,invite:friend};
  s.campaign.yardSettings={role:'midfield',captain:'kai',recruitRules:1,recruit:'kai'};
  const m=F.match(s,rows,55);m.storyFixture='yard';assert(Story.applyYardSetup(s,m));
  const g=Turn.create(m,{short:true}), id=Story.invites[friend].player;
  const snapshot=JSON.stringify(g.m);
  assert(Turn.suggestYardPartner(g,id));assert.equal(g.target,id);
  assert.equal(g.round,0);assert.equal(g.serial,1);assert.equal(JSON.stringify(g.m),snapshot);
  assert(!Turn.suggestYardPartner(g,friend==='leo'?'P10':'P06'));
  assert(Turn.clearTarget(g));g.round=1;assert(!Turn.suggestYardPartner(g,id));g.round=0;
  g.m.storyFixture='street';assert(!Turn.suggestYardPartner(g,id));g.m.storyFixture='yard';
  F.get(m,id).sentOff=true;assert(!Turn.suggestYardPartner(g,id));assert.equal(g.target,null);
  const html=c.window.YardPrologue.kickoff({place:'Двор',title:'Дерби',rival:'Соседи'},'Кай','Центр',true,s.campaign.yardSettings,'солнце',false,friend);
  assert.match(html,new RegExp('data-yard-kickoff-player="'+friend+'"'));
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/Tactical\.suggestYardPartner\(kickoff,partner\);\s*}\s*const p=MatchSave\.begin\(s,kickoff/);
});

test('The district weather and replay control no longer occupy the same corner',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={tactics:'high',arena:'garden',districtKey:'D-G1',place:'Двор',title:'Тур 1',rival:'Гости'};
 const html=c.window.YardPrologue.district(f,0,false,'дождь',true,null,null,false,require('./dist/tactics').rivals.high);
 assert.match(html,/yard-weather-pin[^]*yard-district-rail[^]*yard-kickoff-sign[^]*replayDistrictWarmup/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-weather-pin\{position:absolute;top:5%/);
 assert.match(css,/\.yard-district-rail\{position:absolute;inset:auto 4% 5% 5%;display:grid;grid-template-columns:minmax\(0,1fr\) auto/);
 assert.match(css,/\.yard-district-rail \.district-replay\{pointer-events:auto\}/);
});

test('The opening choice lights the neighbour, workshop, and ball stall in the same scene',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.scene(0,Story.firstBalls,false), css=fs.readFileSync('dist/identity.css','utf8');
 const svg=html.slice(0,html.indexOf('class="yard-actions"'));
 assert.match(svg,/class="yard-route-destinations" aria-hidden="true"/);
 for(const id of ['borrow','repair','buy']){
  assert(svg.includes('data-yard-destination="'+id+'"'));
  assert(css.includes('[data-action="pickFirstBall:'+id+'"]:is(:hover,:focus-visible):not(:disabled)) [data-yard-destination="'+id+'"]'));
  assert.equal([...html.matchAll(new RegExp('data-action="pickFirstBall:'+id+'"','g'))].length,1);
 }
 assert.match(html,/data-action="pickFirstBall:buy"[^>]+ disabled/);
 assert.match(css,/yard-route-arrives .55s 7.6s both/);
});

test('A tap on a lit destination invokes the same available first-ball button',()=>{
 const vm=require('node:vm'),c={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [balance,count] of [[0,2],[35,3]]){
  const markup=c.window.YardPrologue.scene(balance,Story.firstBalls,false);
  assert.equal((markup.match(/class="yard-destination-hit"/g)||[]).length,count);
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 const fn=vm.runInNewContext(app.slice(app.indexOf('function forwardYardDestination('),app.indexOf("root.addEventListener('click',e=>{\n if(e.target.matches?"))+'\nforwardYardDestination');
 let id='repair', played=[],disabled=false,present=true,inside=true;
 const marker={dataset:{},closest:s=>s==='.yard-first-touch'&&inside};const hit={closest:()=>marker};
 const dom={querySelector:selector=>present?{disabled,click:()=>played.push(selector)}:null};
 marker.dataset.yardDestination=id;assert(fn(hit,dom));
 assert.deepEqual(played,['.yard-first-touch button[data-action="pickFirstBall:repair"]']);
 marker.dataset.yardDestination='buy';disabled=true;assert(!fn(hit,dom));
 marker.dataset.yardDestination='bad';disabled=false;assert(!fn(hit,dom));
 marker.dataset.yardDestination=id;inside=false;assert(!fn(hit,dom));
 inside=true;present=false;assert(!fn(hit,dom));assert.equal(played.length,1);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/yard-destination-ready 1ms 8.2s step-end both/);
});

test('Only the new workshop visit shows Alex carrying the ball before the pump action',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const fresh=c.window.YardPrologue.workshop(false,false,true);
 assert.match(fresh,/yard-repair-arrival[^]*yard-repair-carry[^]*yard-repair-ball-roll[^]*pumpFirstBall/);
 assert.match(fresh,/Алекс входит со сдутым мячом/);
 for(const args of [[false,false,false],[false,true,true],[true,false,true]]){
  assert.doesNotMatch(c.window.YardPrologue.workshop(...args),/yard-repair-arrival|yard-repair-carry/);
 }
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/const entry=yardBallArrival==='repair';yardBallArrival=null;\s+return YardPrologue.workshop\(false,Presentation.read\(s\).reduce,entry,Story.heroAlias\(s\)\);/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-repair-carry .74s step-end both/);
 assert.match(css,/yard-repair-roll .45s .74s ease-out both/);
});

test('After repair or purchase, Alex sets his own ball down before the first shot',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=(arrival,ball,short=false,aim=null)=>c.window.YardPrologue.drill(0,aim,'left',Story.soloLabels,null,null,short,'Во дворе.',arrival,ball,[]);
 for(const id of ['repair','buy']){
  const html=render(id,id);
  assert.match(html,/yard-own-ball-arrived[^]*yard-owned-carry-beat[^]*roadAim:left/);
  assert.match(html,/Алекс ставит свой мяч/);
  assert(!html.includes('yard-ball-handoff'));
  for(const plain of [render(null,id),render(id,id,true),render(id,id,false,'left')])assert.doesNotMatch(plain,/yard-owned-carry/);
 }
 assert.doesNotMatch(render('buy','repair'),/yard-owned-carry/);
 assert.match(render('borrow','borrow'),/yard-ball-handoff/);
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/if\(save\(next\)\)\{s=next;yardBallArrival=route==='borrow'\?null:route;render\(\)/);
});

test('Published prologue, match renderer and app load in order in one immutable request',async()=>{
 const {createHash}=require('node:crypto');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const get=x=>worker.fetch(new Request('https://game.example'+x),{});
 const online=await (await get('/')).text(),offline=await (await get('/index.html')).text(),names=['prologue','turnview','app'];
 assert(Buffer.byteLength(offline)-Buffer.byteLength(online)>440000);
 const seen=[...online.matchAll(/<script defer data-rising-online-runtime src="([^"]+)"><\/script>/g)].map(x=>x[1]);
 const body=Buffer.concat(names.map(name=>Buffer.concat([fs.readFileSync('dist/'+name+'.js'),Buffer.from('\n;\n')])));
 const hash=createHash('sha256').update(body).digest('hex').slice(0,24);
 assert.deepEqual(seen,['/runtime/game-'+hash+'.js']);
 assert(online.includes('<link rel="preload" as="script" href="'+seen[0]+'">'));
 const res=await get(seen[0]);assert.match(res.headers.get('cache-control'),/immutable/);assert.deepEqual(Buffer.from(await res.arrayBuffer()),body);
 require('node:vm').compileFunction(body.toString('utf8'));
 assert.match(offline,/window.YardPrologue=\(\(\)=>/);assert.match(offline,/window.TurnView=\(\(\)=>/);
});

test('Painted training background and cels have offline and immutable online copies and preserve target rules',async()=>{
 const vm=require('node:vm'),{createHash}=require('node:crypto');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const get=x=>worker.fetch(new Request('https://game.example'+x),{});
 const direct=await (await get('/play-current')).text(),offline=fs.readFileSync('dist/index.html','utf8');
 const manifest=h=>JSON.parse(h.match(/window.RisingYardArt=(\{[^\n]+\});/)[1]);
 const media=manifest(direct),local=manifest(offline);
 assert.deepEqual(Object.keys(media),['court','derby-stance-atlas','ready','hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-shot-atlas','ren-derby-atlas','leo-derby-atlas','theo-derby-atlas','dan-derby-atlas','north-derby-atlas','kai-keeper-atlas','north-keeper-atlas','nikita-keeper-atlas','hero-receive-atlas','windup','contact','follow','neighbour','offer','ren','leo','dan','kai','theo','sofia','sasha','nikita','rival-a','rival-b','surround','yard-turf','keeper-home','keeper-away','dive-home','dive-away','district-port','district-coach','district-port-overhead','max-flint','district-home-ren','district-garden-overhead','district-garden-snow','district-garden','lantern-a','lantern-b','lantern-a-ready','lantern-b-ready','district-tram-overhead','district-tram','tram-a','tram-b','tram-a-ready','tram-b-ready','academy-touchline','academy-overhead','academy-a','academy-b','academy-a-ready','academy-b-ready','academy-handoff','city-gear-owned','city-gear-loan','city-aurora-overhead','north-port-overhead','metro-a','metro-b','metro-a-ready','metro-b-ready','city-rio','city-debrief','national-tunnel','chapter-locker','chapter-photo','chapter-rain','chapter-station','city-passing-ground','pass-run-blue-a','pass-run-blue-b','pass-run-amber-a','pass-run-amber-b','south-park-a','south-park-b','south-park-a-ready','south-park-b-ready','harbor-final-overhead','harbor-final-touchline','harbor-a','harbor-b','harbor-a-ready','harbor-b-ready','harbor-cup-result','harbor-penalty-end','harbor-keeper-ray-ready','harbor-keeper-ray-dive','harbor-keeper-nord-ready','harbor-keeper-nord-dive','first-ball-workshop','first-ball-market','first-ball-borrow','yard-interview-ren','yard-interview-leo','opening-pass-plate','opening-pass-cels','bridge-a','bridge-b','bridge-a-ready','bridge-b-ready','bridge-keeper-atlas','district-yard-support','district-ren-run','district-ren-step','sora-league-atlas','sora-keeper-atlas','sora-match-briefing','sora-league-step','lisbon-harbor-overhead','lisbon-outfield-atlas','lisbon-keeper-atlas','yard-return-ball']);
 for(const [name,url] of Object.entries(media)){
  const source=fs.readFileSync('art/yard-anime/'+name+'.webp');
  assert.equal(local[name],'data:image/webp;base64,'+source.toString('base64'));
  assert.equal(url,'/runtime/yard-art-'+createHash('sha256').update(source).digest('hex').slice(0,24)+'.webp');
  const res=await get(url);assert.equal(res.headers.get('content-type'),'image/webp');assert.match(res.headers.get('cache-control'),/immutable/);
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),source);
 }
 const c={window:{RisingYardArt:media}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const getDrill=(last,invite,borrow)=>c.window.YardPrologue.drill(last?1:0,null,'left',Story.soloLabels,last,invite,false,'',borrow,'borrow',[]);
 const ready=getDrill(null,null,'borrow');
 assert.match(ready,/data-yard-anime-image="court"[^]+data-yard-anime-image="contact"[^]+data-yard-anime-image="offer"/);
 assert.equal([...ready.matchAll(/data-action="roadAim:/g)].length,3);
 assert.match(getDrill({hit:true,lane:'left'},Story.invites,null),/data-yard-anime-image="ren"[^]+data-yard-anime-image="leo"[^]+data-action="roadInvite:ren"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/cel-contact\{0%,54%,100%\{opacity:0}37%\{opacity:1}}/);
});

test('Painted paired practice keeps a pass and its controls on the boot plane',()=>{
 const c={window:{}};
 const keys=['court','ready','windup','contact','follow','ren','leo'];
 c.window.RisingYardArt=Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']));
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const q={title:'Пас',text:'Рен ждёт',our:[55,56],friend:[25,66],open:[25,66],ball:[55,56],choices:[['feet','Пас в ноги'],['lead','На ход']],answer:'feet'};
 const html=c.window.YardPrologue.pair(q,0,Story.invites.ren,'',null,null,false,'borrow');
 assert.match(html,/data-yard-anime-image="court"[^]+data-pair-face="left"[^]+data-yard-anime-image="contact"[^]+data-yard-anime-image="ren"/);
 assert.match(html,/translate\(350 269\)"><g class="yard-pair-ball"/);
 assert.match(html,/d="M350 269L232 284"/);
 assert.match(html,/<button type="button" data-action="roadPair:feet"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 const foot=Number(css.match(/\.yard-partner-alex \.yard-anime-contact\{animation:cel-contact ([\d.]+)s/)[1])*.37;
 assert(foot<=.78*.33&&.78*.33-foot<.012);
});

test('The recruitment scene uses painted candidates without changing their click targets or captain marks',()=>{
 const k=['court','ready','windup','contact','follow','dan','kai','ren','leo','theo','sofia'];
 const c={window:{RisingYardArt:Object.fromEntries(k.map((key,i)=>[key,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const draw=(step,list,chosen=null,captain=null)=>c.window.YardPrologue.lineup(step,'Состав','Выбери',list,Story.invites.ren,null,'',false,chosen,null,null,false,captain,null);
 const recruits=draw('recruit',Story.yardRecruits);
 assert.match(recruits,/data-yard-anime-image="court"[^]+data-recruit-preview="dan" data-action="yardSetup:recruit:dan"[^]+data-yard-anime-image="dan"[^]+data-recruit-preview="kai"[^]+data-yard-anime-image="kai"/);
 const role=draw('role',Story.yardRoles,'dan','dan');
 assert.match(role,/data-yard-anime-image="dan"[^]+data-yard-captain="dan"/);
 assert.match(role,/data-action="yardSetup:role:midfield"/);
 assert.equal((role.match(/data-yard-captain=/g)||[]).length,1);
});

test('The first District Cup match paints Max distinctly and honors custom kits and keeps rival clubs distinct',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'street',storyDistrictKey:'D-G1',clubKit:'classic'},opts:{presentation:{}}};
 const seen=[],draw=[],c={R,window:{RisingYardArt:{'max-flint':'flint','bridge-a-ready':'bridge-ready','lantern-a':'lantern','lantern-a-ready':'lantern-ready','tram-a':'tram','tram-a-ready':'tram-ready','academy-a':'academy','academy-a-ready':'academy-ready','south-park-a':'south-park','south-park-a-ready':'south-park-ready','harbor-a':'harbor-run','harbor-a-ready':'harbor-ready','district-home-ren':'club-ren',ren:'yard-ren'}},Image:class {
  constructor(){this.complete=true;this.naturalWidth=150;this.naturalHeight=260;}
  set src(v){this.url=v;seen.push(v);}
 }};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},scale(){},drawImage(img){draw.push(img.url)},fillRect(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const max={id:'P11',role:'FW',team:0,slot:10},opponent={id:'X1',role:'DF',team:1,slot:1};
 const paint=q=>c.drawDerbyCel(canvas,q,34,80,8,20,false,1,false,null);
 assert(paint(max));assert(paint(opponent));assert.deepEqual(draw,['flint','bridge-ready']);
 R.m.clubKit='custom';assert(!paint(max));assert(paint(opponent));
 R.m.clubKit='classic';R.m.storyDistrictKey='D-G2';assert(paint(max));assert(paint(opponent));assert.equal(draw.at(-1),'lantern-ready');
 const facing=[];canvas.scale=x=>facing.push(x);
 assert(c.drawDerbyCel(canvas,opponent,34,80,8,20,false,-1,false,null,{facing:1}));
 assert.equal(draw.at(-1),'lantern');assert.deepEqual(facing,[-1]);
 assert(paint(opponent));assert.equal(draw.at(-1),'lantern-ready');assert.deepEqual(facing,[-1,-1]);
 R.m.storyDistrictKey='D-G3';assert(paint(max));assert(paint(opponent));assert.equal(draw.at(-1),'tram-ready');
 assert(c.drawDerbyCel(canvas,opponent,34,80,8,20,false,-1,false,null,{facing:-1}));assert.equal(draw.at(-1),'tram');
 R.m.storyDistrictKey='D-TRY';assert(paint(max));assert(paint(opponent));assert.equal(draw.at(-1),'academy-ready');
 assert(c.drawDerbyCel(canvas,opponent,34,80,8,20,false,-1,false,null,{facing:-1}));assert.equal(draw.at(-1),'academy');
 R.m.storyDistrictKey='D-SF';assert(paint(max));assert(paint(opponent));assert.equal(draw.at(-1),'south-park-ready');
 assert(c.drawDerbyCel(canvas,opponent,34,80,8,20,false,-1,false,null,{facing:-1}));assert.equal(draw.at(-1),'south-park');
 R.m.storyDistrictKey='D-F';assert(!paint(max));assert(!paint(opponent));
 R.m.arena='port';assert(paint(max));assert(paint(opponent));assert.equal(draw.at(-1),'harbor-ready');
 assert(c.drawDerbyCel(canvas,opponent,34,80,8,20,false,-1,false,null,{facing:-1}));assert.equal(draw.at(-1),'harbor-run');
 R.m.storyDistrictKey='D-G1';R.opts.presentation={lite:true};assert(!paint(max));assert(!paint(opponent));
 R.opts.presentation={};const ren={...max,id:'P10'};
 assert(paint(ren));assert.equal(draw.at(-1),'club-ren');
 R.m.storyFixture='yard';assert(paint(ren));assert.equal(draw.at(-1),'yard-ren');
 assert.deepEqual(seen,['flint','bridge-ready','lantern-ready','lantern','tram-ready','tram','academy-ready','academy','south-park-ready','south-park','harbor-ready','harbor-run','club-ren','yard-ren']);
});

test('At Aurora only the exact city debut paints Rio and Metro while retaining the user kit choice',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),seen=[];
 const R={m:{storyCity:true,arena:'aurora',venue:'Аврора',opponentName:'Метро Старз'},opts:{presentation:{}}};
 const ctx={R,window:{RisingYardArt:{'city-rio':'Rio','metro-a-ready':'Metro standing','metro-a':'Metro moving'}},Image:class{
  constructor(){this.complete=true;this.naturalWidth=150;this.naturalHeight=260}
  set src(v){this.url=v}
 }};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),ctx);
 const canvas={save(){},restore(){},translate(){},scale(){},drawImage(i){seen.push(i.url)},fillRect(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const rio={id:'P07',role:'MF',team:0,slot:6},metro={id:'M03',role:'DF',team:1,slot:3};
 const draw=(q,gait)=>ctx.drawDerbyCel(canvas,q,0,0,8,20,false,1,false,null,gait);
 assert(draw(rio));assert(draw(metro));assert(draw(metro,{facing:-1}));
 assert.deepEqual(seen,['Rio','Metro standing','Metro moving']);
 R.m.clubKit='custom';assert(!draw(rio));assert(draw(metro));R.m.clubKit='classic';
 R.m.opponentName='Городская академия';assert(!draw(rio));assert(!draw(metro));
 R.m.opponentName='Метро Старз';R.m.cupKey='other';assert(!draw(rio));assert(!draw(metro));
});

test('District Cup fixtures use their own overhead texture and retain accessible modes',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const paintedDistrictFields='),source.indexOf('function districtLandmark(')),ctx);
 const fixture={storyFixture:'street',storyDistrictKey:'D-G1',arena:'port'};
 assert.equal(ctx.paintedFieldKey(fixture,{}),'district-port-overhead');
 const park={...fixture,storyDistrictKey:'D-G2',arena:'garden'};
 assert.equal(ctx.paintedFieldKey(park,{}),'district-garden-overhead');
 assert.equal(ctx.paintedFieldKey({...park,storyDistrictKey:'D-SF'},{}),'district-garden-overhead');
 assert.equal(ctx.paintedFieldKey(park,{lite:true}),null);
 assert.equal(ctx.paintedFieldKey(park,{contrast:true}),null);
 assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:'D-G3',arena:'aurora'},{}),'district-tram-overhead');
 assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:'D-TRY',arena:'aurora'},{}),'academy-overhead');
 assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:'D-TRY'},{lite:true}),null);
 assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:'D-F'},{}),'harbor-final-overhead');
 assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:'D-F',arena:'garden'},{}),null);
 for(const key of [null,'constructor'])assert.equal(ctx.paintedFieldKey({...fixture,storyDistrictKey:key},{}),null);
 assert.equal(ctx.paintedFieldKey({...park,storyFixture:null},{}),null);
 for(const mode of ['contrast','lite'])assert.equal(ctx.paintedFieldKey(fixture,{[mode]:true}),null);
 assert.equal(ctx.paintedFieldKey({storyFixture:'yard'},{}),'surround');
 assert.equal(ctx.paintedFieldKey({storyFixture:'street',storyDistrictKey:'D-G1'},{}),'district-port-overhead');
});

test('Legacy city debut renders the correct Aurora and keeps the accessible field modes',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const paintedDistrictFields='),source.indexOf('function districtLandmark(')),ctx);
 const city={storyCity:true,arena:'aurora',venue:'Аврора'};
 assert.equal(ctx.paintedFieldKey(city,{}),'city-aurora-overhead');
 for(const patch of [{storyCity:false},{arena:'garden'},{venue:'Северный порт'},{communityKey:'trial'},{cupKey:'round'},{worldKey:'round'}])assert.equal(ctx.paintedFieldKey({...city,...patch},{}),null);
 for(const mode of ['lite','contrast'])assert.equal(ctx.paintedFieldKey(city,{[mode]:true}),null);
 assert.equal(ctx.paintedFieldKey({storyFixture:'street',storyDistrictKey:'D-TRY',arena:'aurora',venue:'Площадка академии'},{}),'academy-overhead');
});

test('The park preloads its own rivals and never the previous venue',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),requested=[],ctx={Image:function(){},derbyCel:key=>requested.push(key),yardMatchCels:['surround','ready','rival-a','rival-b']};
 const between=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last));
 require('node:vm').runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const districtBodies=','function drawDerbyCel('),ctx);
 ctx.prewarmDistrictArt({},'D-G2');
 assert.deepEqual(requested,['district-garden-overhead','ready','max-flint','district-home-ren','lantern-a','lantern-b','lantern-a-ready','lantern-b-ready','district-ren-run','district-ren-step']);
 ctx.prewarmDistrictArt({lite:true},'D-G2');
 ctx.prewarmDistrictArt({},'D-G3');
 assert.deepEqual(requested,['district-garden-overhead','ready','max-flint','district-home-ren','lantern-a','lantern-b','lantern-a-ready','lantern-b-ready','district-ren-run','district-ren-step','district-tram-overhead','ready','max-flint','district-home-ren','tram-a','tram-b','tram-a-ready','tram-b-ready','district-ren-run','district-ren-step']);
 const beforeFinal=requested.length;ctx.prewarmDistrictArt({},'D-F');
 assert.deepEqual(requested.splice(beforeFinal),['harbor-final-overhead','ready','max-flint','district-home-ren','harbor-a','harbor-b','harbor-a-ready','harbor-b-ready','district-ren-run','district-ren-step']);
 ctx.prewarmDistrictArt({},'D-G1');
 assert.deepEqual(requested,['district-garden-overhead','ready','max-flint','district-home-ren','lantern-a','lantern-b','lantern-a-ready','lantern-b-ready','district-ren-run','district-ren-step','district-tram-overhead','ready','max-flint','district-home-ren','tram-a','tram-b','tram-a-ready','tram-b-ready','district-ren-run','district-ren-step','district-port-overhead','ready','max-flint','district-home-ren','bridge-a','bridge-b','bridge-a-ready','bridge-b-ready','district-ren-run','district-ren-step','bridge-keeper-atlas']);
});

test('Painted yard perimeter leaves the projected playing surface untouched on landscape and portrait',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function paintYardPlate('),source.indexOf('function stadium(R,p)')),ctx);
 const Pitch=require('./dist/pitch.js');
 for(const p of [Pitch.camera(920,550,false),Pitch.camera(340,470,true),Pitch.camera(340,470,true,{x:80,y:24},1.43)]){
  const points=[],clipped=[],draw=[],rotation=[],img={};
  const c={save(){},restore(){},beginPath(){},rect(){},moveTo(...q){points.push(q)},lineTo(...q){points.push(q)},closePath(){},clip(x){clipped.push(x)},translate(){},rotate(a){rotation.push(a)},drawImage(...v){draw.push(v)}};
  ctx.yardScenery(c,p,img);
  assert.deepEqual(points,[[0,0],[105,0],[105,68],[0,68]].map(q=>p.v(...q)));
  assert.deepEqual(clipped,['evenodd']);assert.equal(draw[0][0],img);assert(draw[0][3]>0&&draw[0][4]>0);
  assert.deepEqual(rotation,p.portrait?[-Math.PI/2]:[]);
 }
});

test('Yard grass is cropped from artwork and clipped to the same world bounds as play',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),Pitch=require('./dist/pitch.js'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function path('),source.indexOf('function arcWorld('))+source.slice(source.indexOf('function yardTurf('),source.indexOf('function stadium(R,p)')),ctx);
 for(const p of [Pitch.camera(920,550,false),Pitch.camera(360,570,true),Pitch.camera(360,570,true,{x:80,y:24},1.43)]){
  const points=[],draws=[],clips=[],img={naturalWidth:1000,naturalHeight:800};
  const c={save(){},restore(){},beginPath(){},moveTo(...q){points.push(q)},lineTo(...q){points.push(q)},clip(...q){clips.push(q)},fillRect(){},translate(){},rotate(){},drawImage(...v){draws.push(v)}};
  ctx.yardTurf(c,p,img);
  assert.deepEqual(points,[[0,0],[105,0],[105,68],[0,68],[0,0]].map(q=>p.v(...q)));
  assert.equal(clips.length,1);assert.equal(draws.length,1);assert.equal(draws[0][0],img);
  assert.deepEqual(draws[0].slice(1,5),[230,200,550,424]);
  assert(draws[0][7]>0&&draws[0][8]>0);assert.equal(c.globalAlpha,1);
 }
});

test('Yard player labels at the screen edge do not cover the ball or each other',()=>{
 const Pitch=require('./dist/pitch.js'),bounds=(b)=>[b.left,b.top,b.left+b.width,b.top+b.height];
 const overlap=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
 for(const [w,h] of [[320,430],[390,320],[920,550]]){
  const input=[{x:w-17,y:19,width:88,below:false,title:'№9 Рэй'},{x:w-23,y:23,width:90,below:true,title:'№10 Солнце'},
   {x:w+3,y:29,width:50,below:false,title:'не виден'}];
  const ball={left:w-34,top:12,width:24,height:24};
  const [a,b,off]=Pitch.yardLabels(w,h,input,[ball]);assert(a&&b&&!off);
  for(const rect of [a,b]){assert(rect.left>=4&&rect.top>=4);assert(rect.left+rect.width<=w-4&&rect.top+rect.height<=h-4);assert(!overlap(bounds(rect),bounds(ball)));}
  assert(!overlap(bounds(a),bounds(b)));assert.equal(a.title,input[0].title);assert.equal(b.title,input[1].title);
 }
});

test('Yard match warm-up shares the real cache and keeps light and contrast modes free of art requests',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8'),images=[];
 const keys=['surround','yard-turf','keeper-home','keeper-away','dive-home','dive-away','ready','windup','contact','follow','ren','leo','dan','kai','theo','nikita','sasha','rival-a','rival-b'];
 const R={m:{storyFixture:'street'},opts:{presentation:{}}};
 const c={R,Image:class {set src(url){images.push(url)}},window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))}};
 vm.runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function drawDerbyCel(')),c);
 c.prewarmYardArt({lite:true});c.prewarmYardArt({contrast:true});assert.deepEqual(images,[]);
 c.prewarmYardArt({},true);c.prewarmYardArt({},true);assert.deepEqual(images,['surround','yard-turf']);
 c.prewarmYardArt({});c.prewarmYardArt({});assert.deepEqual(images,keys);
 c.derbyCel('surround');c.derbyCel('keeper-away');assert.deepEqual(images,keys);
 assert.equal(R.m.storyFixture,'street');
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/waiting\?\.g\.m\.storyFixture==='yard'[^\n]+TurnView\.prewarmYardArt\(Presentation\.read\(s\)\)/);
 assert.match(app,/roadState==='pair'\)TurnView\.prewarmYardArt\(Presentation\.read\(s\),true\)/);
});

test('Live yard cels are boot-anchored, load once, and leave other render paths intact',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draws=[],markers=[],images=[];
 const R={m:{storyFixture:'yard'},opts:{presentation:{}}};
 const window={RisingYardArt:Object.fromEntries(['ready','windup','contact','follow','ren','rival-a','keeper-home','keeper-away','dive-home','dive-away'].map(k=>[k,'/runtime/'+k+'.webp']))};
 const ctx={R,window,Image:class {constructor(){images.push(this);this.complete=false;this.naturalHeight=260;this.naturalWidth=200;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),ctx);
 const rotations=[],orientations=[],kitMarkers=[],squash=[];
 const canvas={save(){},restore(){},translate(...p){markers.push(p);},rotate(a){rotations.push(a);},scale(a,b){orientations.push(a);squash.push(b);},drawImage(...a){draws.push(a);},fillRect(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){kitMarkers.push([this.strokeStyle,this.lineWidth]);}};
 const hero={id:'P09',role:'CM',team:0},rival={id:'X',role:'CB',team:1,slot:1};
 const draw=(q=hero,t=null)=>ctx.drawDerbyCel(canvas,q,34,80,8,20,false,1,t!==null,t===null?null:{kind:'pass',t});
 const frozen=JSON.stringify(R);
 assert.equal(draw(),false);assert.equal(draw(),false);assert.equal(images.length,1);
 images[0].complete=true;assert(draw());assert.deepEqual(markers[0],[34,80]);
 assert.equal(draws[0][1],-draws[0][3]/2);assert.equal(draws[0][2]+draws[0][4],0);
 const body=draws[0][4];assert(body>20*1.13);
 assert.deepEqual(kitMarkers.map(x=>x[0]),['#12282c','#bdeaff']);assert(kitMarkers[0][1]>kitMarkers[1][1]);
 const activeCanvas={...canvas,closePath(){},fill(){}};
 assert(ctx.drawDerbyCel(activeCanvas,hero,34,80,8,20,true,1,false,null));
 assert(draws.at(-1)[4]>body);assert(Math.abs(draws.at(-1)[2]+draws.at(-1)[4])<1e-9);
 const run=()=>ctx.drawDerbyCel(canvas,hero,34,80,8,20,false,1,false,null,{facing:-1,stride:.6,bob:.8});
 assert(run());assert.equal(orientations.at(-1),-1);assert(rotations[0]<0);
 assert.equal(markers.at(-1)[0],34);assert(markers.at(-1)[1]<80);
 R.opts.presentation.reduce=true;assert(run());assert.equal(rotations.length,1);
 assert.deepEqual(markers.at(-1),[34,80]);delete R.opts.presentation.reduce;
 const receive=(kind,facing)=>ctx.drawDerbyCel(canvas,hero,34,80,8,20,false,facing,false,{kind,amount:.95,t:.5});
 assert(receive('receive',-1));const touch=rotations.at(-1);assert(touch<0);assert(squash.at(-1)<1);
 assert.deepEqual(markers.at(-1),[34,80]);assert.equal(draws.at(-1)[0],images[0]);
 assert(receive('intercept',1));assert(rotations.at(-1)>-touch);
 R.opts.presentation.reduce=true;const poses=rotations.length;
 assert(receive('receive',-1));assert.equal(rotations.length,poses);assert.equal(squash.at(-1),1);
 delete R.opts.presentation.reduce;
 const defend=(kind)=>ctx.drawDerbyCel(canvas,hero,34,80,8,20,false,1,false,{kind,amount:.9,t:.5});
 assert(defend('block'));assert(squash.at(-1)<.9);assert.deepEqual(markers.at(-1),[34,80]);
 assert(defend('header'));assert(markers.at(-1)[1]<77);assert.equal(draws.at(-1)[0],images[0]);
 R.opts.presentation.reduce=true;assert(defend('header'));assert.deepEqual(markers.at(-1),[34,80]);delete R.opts.presentation.reduce;
 assert(!defend('slide'));
 assert(draw(hero,.28));assert.equal(images[1].src,'/runtime/contact.webp');
 images[1].complete=true;assert(draw(hero,.28));assert.equal(draws.at(-1)[0],images[1]);
 assert(!draw(rival));assert.equal(images.at(-1).src,'/runtime/rival-a.webp');
 const keepers=[{...hero,role:'GK'},{...rival,role:'GK'}];
 for(const [i,gk] of keepers.entries()){
  assert(!draw(gk));const asset=images.at(-1);assert.equal(asset.src,i?'/runtime/keeper-away.webp':'/runtime/keeper-home.webp');
  asset.complete=true;assert(draw(gk));assert.equal(draws.at(-1)[0],asset);
  const save=d=>ctx.drawDerbyCel(canvas,gk,34,80,8,20,false,i?1:-1,false,{kind:'save',dive:d});
  assert(save(.2));assert.equal(draws.at(-1)[0],asset);
  assert(!save(.9));const flight=images.at(-1);assert.equal(flight.src,i?'/runtime/dive-away.webp':'/runtime/dive-home.webp');
  flight.complete=true;assert(save(.9));assert.equal(draws.at(-1)[0],flight);
  assert(markers.at(-1)[1]<80);assert(i?markers.at(-1)[0]>34:markers.at(-1)[0]<34);
  assert(save(.1));assert.equal(draws.at(-1)[0],asset);
 }
 assert.equal(JSON.stringify(R),frozen);
 for(const pref of ['contrast','lite']){R.opts.presentation[pref]=true;assert(!draw());delete R.opts.presentation[pref];}
 R.m.storyFixture='street';assert(!draw());
});

test('Painted derby introduction preserves the closure notice, local opponent, and fixture weather',()=>{
 const c={window:{}};
 const keys=['court','ready','windup','contact','follow','ren','leo','theo','sasha','dan','kai','nikita','sofia','rival-a','rival-b'];
 c.window.RisingYardArt=Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']));
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const args=[{place:'Двор',title:'Дерби',rival:'Соседи'},'Дан','Атака',false,{role:'forward',recruit:'dan',captain:'dan'}];
 const render=(condition,fx)=>c.window.YardPrologue.kickoff(...args,condition,fx,'ren','borrow');
 const wet=render('дождь',true);
 assert.match(wet,/data-yard-painted-weather="rain"[^]+data-yard-anime-image="court"[^]+data-yard-anime-image="theo"[^]+data-yard-anime-image="rival-a"/);
 assert.match(wet,/data-yard-story-prop="closure-notice"[^]+data-yard-anime-image="sofia"[^]+data-yard-weather="rain"[^]+Дождь/iu);
 assert.match(wet,/data-action="roadMatch:yard"/);
 assert.doesNotMatch(render('дождь',false),/data-yard-weather="rain"/);
 assert.doesNotMatch(render('солнце',true),/yard-sky-drops|yard-sky-flakes/);
 assert.match(render('снег',true),/data-yard-painted-weather="snow"[^]+yard-sky-flakes/);
});

test('Leo starts the first derby in a playable short lane, without moving the ball or formation anchor',()=>{
 for(const role of ['forward','midfield']){
  const s=Story.beginRoad(setup());s.campaign.solo={goals:3,invite:'leo',lesson:3};s.campaign.yardSettings={recruitRules:1,recruit:'kai',captain:'kai',role};
  const f=Story.roadFixture(s,'yard'), opp=L.club(f.club), m=F.match(s,L.opponentRows(rows,opp),42);
  m.storyFixture='yard';assert(Story.applyYardSetup(s,m));const g=Turn.create(m,{short:true});
  const leo=F.get(m,'P06'),anchor=[leo.hx,leo.hy],before=Turn.receiverChoices(g,['P06'])[0].best;
  assert.equal(before.id,'loft');const ball={...m.ball},owner=m.owner,seed=m.seed;
  assert(Turn.stageYardPartner(g,'P06'));assert(Turn.suggestYardPartner(g,'P06'));
  const after=Turn.receiverChoices(g,['P06'])[0].best;assert.equal(after.id,'pass');assert(after.p>=before.p);
  assert.equal(g.round,0);assert.deepEqual(m.ball,ball);assert.equal(m.seed,seed);assert.equal(m.owner,owner);assert.deepEqual([leo.hx,leo.hy],anchor);
  const frozen=JSON.stringify(g);assert(!Turn.stageYardPartner(g,'P06'));assert.equal(JSON.stringify(g),frozen);
  g.target=null;g.round=1;assert(!Turn.stageYardPartner(g,'P06'));g.round=0;
  m.storyFixture='street';assert(!Turn.stageYardPartner(g,'P06'));
 }
});

test('Helping repair the home net is optional, tied to the recorded derby, and gives capped trust once',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());delete s.campaign.solo;delete s.campaign.yardSettings;
 assert(!Story.tieYardNet(s));
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'net-derby',score:[1,1]}));
 const h=s.p.find(p=>p.id==='P09');h.bond=99;
 const open=state=>c.window.YardPrologue.aftermath(state.campaign.results.yard,Story.routes,false,null,false,'ren',Story.yardNet(state),true);
 assert.match(open(s),/roadChoice:open[^]*roadChoice:trial[^]*tieYardNet/);
 const alternate=structuredClone(s);assert(Story.chooseRoad(alternate,'trial'));assert(!Story.tieYardNet(alternate));
 const [cash,day]=[s.coins,s.day];assert(Story.tieYardNet(s));assert.equal(h.bond,100);assert.equal(s.coins,cash);assert.equal(s.day,day);
 const saved=JSON.parse(JSON.stringify(s)),html=open(saved);assert.match(html,/yard-net-repair-knot[^]*Сетка на месте\. Поддержка команды \+1/);
 assert.doesNotMatch(html,/data-action="tieYardNet"/);assert(!Story.tieYardNet(saved));
 assert(Story.chooseRoad(saved,'open'));
});

test('Fixing the yard net brings neighbours and a banner to the next round, without awarding twice',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const base=Story.beginRoad(setup());delete base.campaign.solo;delete base.campaign.yardSettings;
 assert(Story.recordRoad(base,{storyFixture:'yard',phase:'FINISHED',matchId:'banner-derby',score:[0,0]}));
 for(const [fixed,route,wanted] of [[true,'open',true],[false,'open',false],[true,'trial',false]]){
  const s=structuredClone(base);if(fixed)assert(Story.tieYardNet(s));
  assert(Story.chooseRoad(s,route));const f=Story.districtNext(s),before=JSON.stringify(s);
  const a=Story.districtArrival(s,f);
  assert.equal(a.supporters,wanted);
  const scene=c.window.YardPrologue.district(f,0,false,'дождь',true,a);
  assert.equal(scene.includes('data-yard-supporters="yes"'),wanted);
  assert.equal(scene.includes('пришли с флагом двора'),wanted);
  assert.match(scene,/data-action="roadMatch:street"/);
  assert.equal(JSON.stringify(s),before);
  if(wanted){s.campaign.yardNet.matchId='old-round';assert(!Story.districtArrival(s,f).supporters);}
 }
});

test('The coach hands Alex the entry card only for a recorded trial, not a cup or guessed result',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const args=[Story.cityRoutes,120,null,null,false,'trial',false,{kind:'trial',score:[0,1],opponent:'Городская академия',matchId:'trial-demo'},true];
 let html=c.window.YardPrologue.cityEntry(...args);
 assert.match(html,/data-city-handoff="trial"[^]*city-trial-card[^]*Тренер передал Алексу заявку/);
 assert.match(html,/0:1[^]*Городская академия[^]*openDistrictReport:trial-demo/);
 assert.match(html,/roadCity:borrow[^]*roadCity:repair/);
 for(const replace of [[7,null],[5,'champion'],[2,'borrow']]){
  const copy=[...args];copy[replace[0]]=replace[1];
  html=c.window.YardPrologue.cityEntry(...copy);assert.doesNotMatch(html,/data-city-handoff/);
 }
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/\.city-trial-card\{animation:yard-trial-handoff .45s .69s/);
});

test('The painted coach-to-city handoff requires the exact trial receipt and leaves gear choices intact',()=>{
 const c={window:{RisingYardArt:{'academy-handoff':'/runtime/yard-art-1234567890abcdef12345678.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const result={kind:'trial',score:[0,0],opponent:'Городская академия',matchId:'trial-1'};
 const render=(finish,rec,choice=null)=>c.window.YardPrologue.cityEntry(Story.cityRoutes,120,choice,null,false,finish,false,rec,true);
 const ui=render('trial',result);
 assert.match(ui,/data-city-illustration="trial-handoff"[^]+academy-handoff-legacy[^]+data-yard-anime-image="academy-handoff"/);
 assert.match(ui,/roadCity:borrow[^]+roadCity:repair[^]+openDistrictReport:trial-1/);
 assert.doesNotMatch(render('trial',null),/data-city-illustration/);
 assert.doesNotMatch(render('champion',result),/data-city-illustration/);
 assert.doesNotMatch(render('trial',result,'borrow'),/data-city-illustration/);
 delete c.window.RisingYardArt['academy-handoff'];
 assert.match(render('trial',result),/data-city-handoff="trial"/);
 assert.doesNotMatch(render('trial',result),/data-city-illustration/);
});

test('Purchased and borrowed city gear show different illustrations only with their matching receipt',()=>{
 const keys=['academy-handoff','city-gear-owned','city-gear-loan'];
 const c={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=(route,receipt)=>c.window.YardPrologue.cityEntry(Story.cityRoutes,route==='repair'?910:1000,route,null,false,'trial',false,null,false,false,receipt);
 for(const [route,mode,cost] of [['repair','owned',90],['borrow','loan',0]]){
  const html=render(route,{route,cost});
  assert.match(html,new RegExp('data-city-illustration="gear-'+mode+'"[^]+data-yard-anime-image="city-gear-'+mode+'"'));
  assert.doesNotMatch(html,/data-yard-anime-image="academy-handoff"/);
  assert.match(html,/city-gear-receipt/);
  assert.doesNotMatch(render(route,null),/data-city-illustration/);
  assert.doesNotMatch(render(route,{route,cost:12}),/data-city-illustration/);
  assert.doesNotMatch(render(route,{route:route==='repair'?'borrow':'repair',cost}),/data-city-illustration/);
 }
});

test('City equipment choice survives reload and has different field props and exact wallet receipt',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [route,illustration,spent] of [['borrow','loan',0],['repair','owned',90]]){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};s.coins=120;
  assert(Story.cityDecision(s,route));const t=JSON.parse(JSON.stringify(s)),before=JSON.stringify(t);
  const args=[Story.cityRoutes,t.coins,t.campaign.city.route,L.next(t),!!L.available(t),'trial',true,null,false,true,t.campaign.city];
  const html=c.window.YardPrologue.cityEntry(...args);
  assert.match(html,new RegExp('yard-short[^]*data-city-gear="'+illustration+'"[^]*city-gear-receipt'));
  assert(html.includes(spent?'Потрачено: 90 ◈ · В кассе: 30 ◈':'Без расходов · В кассе: 120 ◈'));
  assert.doesNotMatch(html,/roadCity:/);
  assert.equal(JSON.stringify(t),before);
  assert(!Story.cityDecision(t,route));assert.equal(t.coins,120-spent);
  args[10]={route:'invalid',cost:0};assert.doesNotMatch(c.window.YardPrologue.cityEntry(...args),/city-gear-receipt/);
 }
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/prefers-reduced-motion:reduce\)\{\.yard-city \.yard-city-helper,\.yard-city \.yard-city-kit\{animation:none!important/);
});

test('City equipment choices reveal the tradeoffs and an unavailable debut advances on the field',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};s.coins=120;
 const render=()=>c.window.YardPrologue.cityEntry(Story.cityRoutes,s.coins,s.campaign.city?.route,L.next(s),!!L.available(s),'trial',true);
 assert.match(render(),/city-impact-borrow"[^]*Концентрация \+5 · силы −5[^]*city-impact-repair"[^]*Мотивация \+5 · сыгранность \+5/);
 assert(Story.cityDecision(s,'repair'));assert.match(render(),new RegExp('Первый тур в игровой день '+L.next(s).day+'[^]*data-action="advance"'));
 assert.doesNotMatch(render(),/data-action="leagueMatch"/);
 while(!L.available(s))F.advance(s);
 assert.match(render(),/data-action="leagueMatch"[^]*Играть первый тур/);
 assert.doesNotMatch(render(),/data-action="advance"/);
});

test('The first city match records observed Alex contributions and never credits another player',()=>{
 const view={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),view);
 for(const played of [true,false]){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
  assert(Story.cityDecision(s,'borrow'));F.advance(s);
  const fixture=L.available(s),m={phase:'FINISHED',fixture:fixture.key,matchId:'city-contribution',score:[0,2],storyCity:true,players:[{id:'P01',team:0}],exited:played?[{id:'P09',team:0}]:[{id:'P09',team:1}],playerStats:{P09:{completed:2,tackles:1,passes:5,saves:-1},P01:{saves:9}}};
  assert(L.record(s,m));assert(Story.recordCity(s,m));assert(!Story.recordCity(s,m));
  const saved=JSON.parse(JSON.stringify(s)),r=Story.cityDebrief(saved);
  assert.deepEqual(r.contributions,played?[{label:'Точные передачи',count:2},{label:'Отборы',count:1}]:[]);
  const html=view.window.YardPrologue.cityResult(r,true,false,true);
  assert.match(html,/Дебют без очков[^]*0:2/);
  assert.equal(html.includes('Вклад Алекса:</b> Точные передачи 2 · Отборы 1'),played);
  assert.doesNotMatch(html,/Сейвы 9|Постоянное место/);
 }
});

test('City coach recommends the role Alex played, not the current roster, bench or the result',()=>{
 const v={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),v);
 for(const [role,stat,exercise] of [['FW','goals','aim'],['MF','completed','pass'],['DF','tackles','tackle'],['GK','saves','keeper'],['unknown','completed',null]]){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
  assert(Story.cityDecision(s,'borrow'));F.advance(s);
  const m={phase:'FINISHED',fixture:L.available(s).key,matchId:'coach-rules',score:[1,2],storyCity:true,players:[{team:0,id:'P09',role}],playerStats:{P09:{[stat]:1}}};
  assert(L.record(s,m));assert(Story.recordCity(s,m));
  const t=JSON.parse(JSON.stringify(s)),d=Story.cityDebrief(t);
  assert.equal(d.coachPlan?.exercise??null,exercise);
  assert.equal(Boolean(d.coachPlan?.praise),Boolean(exercise));assert(Object.hasOwn(F.drills,exercise)||!exercise);
  const html=v.window.YardPrologue.cityResult(d,true,false,false);
  assert.equal(html.includes('data-action="cityDebutTrain"'),Boolean(exercise));
  if(exercise)assert(html.includes(d.coachPlan.name));
  delete t.campaign.results.city.contribution;
  assert.equal(Story.cityDebrief(t).coachPlan?.praise??null,null);
 }
});

test('Starting-lineup path preserves the manual role drill without awarding a lineup place',()=>{
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));assert(!Story.recordCityTraining(s,'P09','pass',.9));F.advance(s);
 const m={phase:'FINISHED',fixture:L.available(s).key,matchId:'role-checklist',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}],playerStats:{P09:{completed:1}}};
 assert(L.record(s,m));assert(Story.recordCity(s,m));
 assert.deepEqual(Story.cityTrialProgress(s),{role:'MF',exercise:'pass',name:'Точная передача',played:true,useful:true,trained:false,ready:false});
 const roster=JSON.stringify(s.p);
 for(const a of [['P08','pass',.95],['P09','aim',.90],['P09','pass',.799],['P09','pass',1.01]])assert(!Story.recordCityTraining(s,...a));
 assert(Story.recordCityTraining(s,'P09','pass',.8));assert(!Story.recordCityTraining(s,'P09','pass',1));
 const saved=JSON.parse(JSON.stringify(s));F.advance(saved);
 assert(Story.cityTrialProgress(saved).ready);assert.equal(JSON.stringify(s.p),roster);
 saved.campaign.results.city.contribution={};assert(!Story.cityTrialProgress(saved).ready);
 saved.league.results=[];assert.equal(Story.cityTrialProgress(saved),null);
});

test('A later official city match can recover a missed role milestone once',()=>{
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 const debut={phase:'FINISHED',fixture:L.available(s).key,matchId:'quiet-debut',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}]};
 assert(L.record(s,debut));assert(Story.recordCity(s,debut));assert(!Story.cityTrialProgress(s).useful);
 assert(Story.recordCityTraining(s,'P09','pass',.9));
 while(!L.available(s))F.advance(s);
 const follow={phase:'FINISHED',official:true,fixture:L.available(s).key,matchId:'useful-next',score:[0,0],players:debut.players,playerStats:{P09:{completed:1}}};
 assert(!Story.recordCityFollowup(s,follow));assert(L.record(s,follow));
 assert(!Story.recordCityFollowup(s,{...follow,official:false}));assert(!Story.recordCityFollowup(s,{...follow,players:[{team:0,id:'P09',role:'FW'}]}));
 assert(Story.recordCityFollowup(s,follow));assert(!Story.recordCityFollowup(s,follow));
 const loaded=JSON.parse(JSON.stringify(s));assert(Story.cityTrialProgress(loaded).ready);
 assert.deepEqual(Story.cityRoleMilestones(loaded),{match:{round:2,index:1,label:'Точные передачи',count:1},drill:{day:s.campaign.results.city.roleTraining.day,score:90}});
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/btn\('openCityRoleReport','Протокол зачётного тура'/);
 assert.match(app,/if\(k==='openCityRoleReport'&&tab==='career'[^]*s\.league\.results\[match\.index\]/);
 loaded.campaign.results.city.roleContribution.matchId='different';
 assert.equal(Story.cityRoleMilestones(loaded).match,null);
});

test('The coach recommendation points to a compatible starter and never changes the XI before confirmation',()=>{
 const s=setup(),alex=Squad.known(s,'P09'),role=alex.role;
 const same=Squad.shape(s).findIndex(x=>x.id===alex.id);
 assert.deepEqual(Squad.approvedLineupTrial(s,alex.id,role),{kind:'starting',index:same});
 assert.equal(Squad.approvedLineupTrial(s,alex.id,'GK'),null);
 const reserve=Squad.pool(s).find(p=>p.role===role&&!Squad.shape(s).some(slot=>slot.id===p.id));assert(reserve);
 assert(Squad.replace(s,same,reserve.id));const before=JSON.stringify(Squad.shape(s));
 const suggestion=Squad.approvedLineupTrial(s,alex.id,role);
 assert.equal(suggestion.kind,'compare');assert.equal(Squad.shape(s)[suggestion.index].role,role);
 assert.equal(JSON.stringify(Squad.shape(s)),before);
 assert(Squad.replace(s,suggestion.index,alex.id));
 assert.equal(Squad.approvedLineupTrial(s,alex.id,role).kind,'starting');
 alex.injuryUntil=s.day+3;
 assert.deepEqual(Squad.approvedLineupTrial(s,alex.id,role),{kind:'unavailable'});
});

test('Yard kick contact and Alex reaction follow the actual shot result',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const view=c.window.YardPrologue;
 const d=(last,short=false,invite=null)=>view.drill(1,null,'left',Story.soloLabels,last,invite,short,'',null,'repair',[]);
 assert.match(d({hit:true,lane:'left'}),/data-yard-shot-reaction="nod"[^]*yard-shooter-head[^]*yard-kick-contact/);
 assert.match(d({hit:false,lane:'left'}),/data-yard-shot-reaction="reset"[^]*yard-shooter-head[^]*yard-kick-contact/);
 assert.doesNotMatch(d({hit:false,lane:'left'}),/data-yard-hit=/);
 for(const x of [d(null),d({hit:true,lane:'invalid'}),d({hit:true,lane:'left'},true)])assert.doesNotMatch(x,/yard-kick-contact|data-yard-shot-reaction/);
 assert.doesNotMatch(d({hit:true,lane:'right'},false,Story.invites),/data-yard-shot-reaction/);
 assert.doesNotMatch(d({hit:true,lane:'left'}),/yard-shooter-reaction/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-shooter-head\{transform-origin:0px -8px\}/);
 assert.match(css,/yard-shot-nod \.56s \.79s/);
 assert.doesNotMatch(css,/yard-shot-fist|yard-shot-reaction[^\n]+yard-shooter-arm/);
 assert.match(css,/yard-shooter-head\{animation:none!important\}/);
});

test('After the third goal Ren traps the same ball and Leo opens a lane, without delaying either choice',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const d=(last,short)=>c.window.YardPrologue.drill(3,null,null,Story.soloLabels,last,Story.invites,short,'Мяч.');
 const h=d({hit:true,lane:'right'},false);
 assert.match(h,/data-yard-invite-beat="collect-and-run"[^]*Рен подбирает откатившийся мяч[^]*Теперь выбери товарища/);
 assert.equal((h.match(/class="yard-drill-ball"/g)||[]).length,1);
 for(const id of ['ren','leo'])assert.match(h,new RegExp('<button type="button" data-action="roadInvite:'+id+'" aria-label="Позвать:[^>]+"\>'));
 for(const x of [d(null,false),d({hit:false,lane:'right'},false),d({hit:true,lane:'right'},true)])assert.doesNotMatch(x,/data-yard-invite-beat/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/yard-goal-to-ren .9s 1.08s[^]*yard-ren-trap .38s 1.87s/);
});

test('Paired lessons let field markers choose the same actions without adding keyboard focus stops',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {pair}=c.window.YardPrologue;
 const q={our:[45,71],friend:[73,51],open:[82,32],ball:[45,71],choices:[['feet','Пас в ноги'],['lead','Пас на ход']],answer:'lead',title:'Пас на ход',text:'Выбери коридор.'};
 const h=pair(q,0,Story.invites.leo,'',null,false,false,'borrow');
 for(const [i,id] of ['feet','lead'].entries()){
  assert.match(h,new RegExp('data-pair-guide="'+(i+1)+'" data-action="roadPair:'+id+'"[^]*class="yard-pair-hit"'));
  assert.match(h,new RegExp('<button type="button" data-action="roadPair:'+id+'"'));
 }
 assert.match(h,/id="yard-title" tabindex="-1"/);
 const missed=pair(q,0,Story.invites.leo,'',null,'feet',false,'borrow');
 assert.match(missed,/data-pair-action="ready"[^>]+data-pair-miss-motion="1"/);
 assert.match(missed,/data-pair-guide="1" data-pair-missed="true"/);
 assert.doesNotMatch(missed,/data-pair-guide="2" data-pair-missed/);
 assert.match(missed,/yard-pair-error-ball/);
 assert.match(missed,/пас в ноги отстаёт/);
 const hold=pair({...q,choices:[['hold','Удержать мяч'],['shot','Пробить в угол']],answer:'shot'},2,Story.invites.leo,'',null,'hold',false,'borrow');
 assert.match(hold,/Удержание не завершает связку/);
 assert.doesNotMatch(hold,/yard-pair-error-ball|data-pair-miss-motion/);
 const move=pair({...q,choices:[['centre','Остаться'],['left','Открыться слева']],answer:'left'},1,Story.invites.leo,'',null,'centre',false,'borrow');
 assert.match(move,/Конус закрывает путь/);
 assert.doesNotMatch(move,/yard-pair-error-ball|data-pair-miss-motion/);

 const reduced=pair(q,0,Story.invites.leo,'',null,'feet',true,'borrow');
 assert.match(reduced,/data-pair-missed/);assert.doesNotMatch(reduced,/yard-pair-error-ball|data-pair-miss-motion/);
 const tightlyPacked=pair({...q,open:[73,52]},0,Story.invites.leo,'',null,false,false,'borrow');
 assert.doesNotMatch(tightlyPacked,/yard-pair-hit/);
 assert.equal((tightlyPacked.match(/<button type="button" data-action="roadPair:/g)||[]).length,2);
 assert.match(fs.readFileSync('dist/app.js','utf8'),/render\(\);\$\('\.yard-pair #yard-title, \.home-hero-action button/);
});

test('After the first city match the three shortlist routes compare the same role without spending or signing',()=>{
 const s=setup(),M=require('./dist/market'),A=require('./dist/academy');
 assert.equal(M.cityShortlist(s,A,'P10'),null);
 L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 const g={phase:'FINISHED',fixture:L.available(s).key,matchId:'scouts-after-debut',score:[0,1],storyCity:true};
 assert(L.record(s,g));assert(Story.recordCity(s,g));s.coins=1;
 const before=JSON.stringify(s),q=M.cityShortlist(s,A,'P10');
 assert(q.friend&&q.academy&&q.market);assert.equal(q.friend.p.id,'P10');
 assert([q.friend,q.academy,q.market].every(x=>x.p.role===q.role));
 assert(q.academy.potential>=90);assert.equal(q.academy.status,'open');
 assert.equal(q.market.quote.ok,false);assert.match(q.market.quote.reason,/Не хватает/);
 assert.equal(JSON.stringify(s),before);
 const x=JSON.parse(JSON.stringify(s));x.coins=10000;
 assert(M.cityShortlist(x,A,'P10').market.quote.ok);
 const keeper=M.cityShortlist(x,A,'P10','GK');
 assert.equal(keeper.role,'GK');assert.equal(keeper.friend,null);
 assert.equal(keeper.academy.p.role,'GK');assert.equal(keeper.market.p.role,'GK');
 assert.equal(keeper.market.walletAfter,10000-keeper.market.quote.fee);
 assert.equal(M.cityShortlist(x,A,'P10','invalid').role,q.role);
 assert.equal(x.coins,10000);
});

test('Yard kickoff has a distinct visible gesture for the actual captain',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={place:'Двор',title:'Дерби',rival:'Соседи'};
 for(const [captain,recruit] of [['ren','kai'],['kai','kai'],['dan','dan']]){
  const h=c.window.YardPrologue.kickoff(f,captain,'Алекс впереди',false,{recruit,captain,role:'forward'},'солнце',true,'leo');
  assert(h.includes('data-yard-captain-signal="'+captain+'"'));
  assert.equal((h.match(/data-yard-captain-signal=/g)||[]).length,1);
  assert(h.includes('data-yard-captain-signal="'+captain+'" data-yard-joint="shoulder"'));
  assert.equal((h.match(/data-yard-captain-band=/g)||[]).length,1);
  assert.doesNotMatch(h,/stroke="#fff3bc"/);
  assert.match(h,/data-action="roadMatch:yard"/);
 }
 const h=c.window.YardPrologue.kickoff(f,'Кай','',true,{recruit:'dan',captain:'kai'},'снег',true,'ren');
 assert.doesNotMatch(h,/data-yard-captain-signal|Кай поднимает руку/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/yard-kickoff:not\(\.yard-short\) \.yard-captain-gesture/);
});

test('The first derby shows the saved ball source and never reuses a returned loan',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={place:'Двор',title:'Дерби',rival:'Соседи'};
 const s=setup();
 for(const [id,ready,returned,want] of [['borrow',true,true,'team'],['borrow',true,false,'borrow'],['repair',true,false,'repair'],['buy',true,false,'buy'],['repair',false,false,null],['other',true,false,null]]){
  s.campaign={firstBall:{version:1,id,ready,returned}};const before=JSON.stringify(s);
  assert.equal(Story.yardMatchBall(s),want);
  const h=c.window.YardPrologue.kickoff(f,null,null,true,null,'солнце',true,null,want);
  if(want)assert(h.includes('data-yard-match-ball="'+want+'"'));else assert.doesNotMatch(h,/data-yard-match-ball/);
  if(want==='team')assert.match(h,/Соседу вернули мяч[^]*команда принесла свой/);
  assert.equal((h.match(/class="yard-enter-ball"/g)||[]).length,1);
  assert.match(h,/data-action="roadMatch:yard"/);assert.equal(JSON.stringify(s),before);
 }
});

test('Opponent shots replay our actual keeper catch or parry, not a fabricated save on a miss',()=>{
 const P=require('./dist/pitch'),seen={};
 for(let seed=1;seed<220&&!(seen.catch&&seen.parry&&seen.miss);seed++){
  const m=F.match({...setup(),weather:'солнце'},rows,(seed*2654435761)>>>0),g=Turn.create(m);
  const r=m.players.find(p=>p.team===1&&p.role==='FW');
  Object.assign(r,{x:14,y:30});m.owner=r.id;m.ball={...m.ball,x:r.x,y:r.y};
  const opt=Turn.opts(g).find(x=>x.id==='hold'||x.id==='keeperdome')??Turn.opts(g).find(x=>x.id==='cover');
  if(!opt)continue;
  const f=Turn.commit(g,g.serial,opt.id);
  if(f?.rival?.label!=='Удар соперника')continue;
  if(f.replyMotion)seen[f.replyMotion.contact.saveKind]=f;
  else if(f.rival.result.startsWith('мимо'))seen.miss=f;
 }
 assert(seen.catch&&seen.parry&&seen.miss);
 for(const kind of ['catch','parry']){
  const f=seen[kind],id=f.replyMotion.contact.id,before=JSON.stringify(f);
  const sample=Array.from({length:400},(_,i)=>P.replayFrame({...f,elapsed:i/400*f.duration})).find(x=>x.touch?.saveKind===kind);
  assert(sample?.poses[id]?.dive>.9);assert.deepEqual(sample.score,f.before.score);assert.equal(sample.net,null);
  if(kind==='catch')assert.equal(f.end.owner,id);else assert.notEqual(f.end.owner,id);
  const brief=P.replayFrame({...f,elapsed:.87*f.duration},{brief:true});assert.equal(brief.touch,null);
  assert.equal(JSON.stringify(f),before);
 }
 assert(!seen.miss.replyMotion);
});

test('On-field recruit and role choices share the verified actions with accessible buttons',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const view=c.window.YardPrologue,friend=Story.invites.leo;
 const recruit=view.lineup('recruit','Состав','Кого позвать?',Story.yardRecruits,friend,null,'',false);
 for(const id of ['dan','kai']){
  assert.match(recruit,new RegExp('data-recruit-preview="'+id+'" data-action="yardSetup:recruit:'+id+'"'));
  assert.match(recruit,new RegExp('<button type="button" data-action="yardSetup:recruit:'+id+'"'));
 }
 const role=view.lineup('role','Роль','Где играть?',Story.yardRoles,friend,null,'',true);
 assert.match(role,/data-yard-role-target="forward" data-action="yardSetup:role:forward"/);
 assert.match(role,/data-yard-role-target="midfield" data-action="yardSetup:role:midfield"/);
 const one=view.lineup('role','Роль','Где играть?',{forward:Story.yardRoles.forward},friend,null,'',false);
 assert.doesNotMatch(one,/yardSetup:role:midfield/);
 assert.match(one,/id="yard-title" tabindex="-1"/);
});

test('Yard aftermath opens a coaching episode only from the exact finished derby report',()=>{
 const M=require('./dist/matchreport'),c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const result={matchId:'yard-test-a',score:[0,1]},r={kind:'yard',id:result.matchId,score:[0,1],turns:[{event:4,minute:20,goal:'rival'}]};
 const read=(s,res=result)=>M.yardReport(s,res);
 assert.equal(read({matchReports:[r]}),r);
 for(const bad of [{...r,id:'stale'},{...r,score:[1,0]},{...r,kind:'league'}])assert.equal(read({matchReports:[bad]}),null);
 const build=r=>c.window.YardPrologue.aftermath(result,Story.routes,true,null,!!r,'ren',null,false,M.yardLearning(r));
 assert.match(build(r),/openYardReview[^]*20′ · Первый пропущенный мяч/);
 assert.doesNotMatch(build({...r,turns:[]}),/openYardReview/);
 assert.doesNotMatch(build(null),/openYardReview/);
 assert.match(build(r),/roadChoice:open[^]*roadChoice:trial/);
});

test('Free derby practice saves comparable results to the same career without credit or energy gain',()=>{
 const M=require('./dist/matchreport'),s=setup(),r={id:'yard-exact',kind:'yard',turns:[{event:4,minute:20,goal:'rival'}]};
 s.matchReports=[r];
 const a=M.practiceKey(r,'P09','normal',100),b=M.practiceKey(r,'P09','normal',80),before=JSON.stringify(s);
 assert.equal(M.savePractice(s,M.practiceKey({...r,id:'not-this-report'},'P09','normal',100),.9),null);
 assert.equal(M.savePractice(s,M.practiceKey(r,'P99','normal',100),.9),null);
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(M.savePractice(s,a,.6),{last:60,before:null,difference:null});
 const copy=JSON.parse(JSON.stringify(s));
 assert.deepEqual(M.savePractice(copy,a,.8),{last:80,before:60,difference:20});
 assert.deepEqual(M.savePractice(copy,b,.9),{last:90,before:null,difference:null});
 assert.deepEqual(M.practiceReceipt(copy,a),{last:80,before:60,difference:20});
 for(let i=0;i<40;i++)copy.reportPractice.push({key:'legacy-'+i,last:20,before:null});
 M.savePractice(copy,a,.7);assert.equal(copy.reportPractice.length,32);
 delete copy.reportPractice;assert.equal(JSON.stringify(copy),before);
});

test('A confirmed city recruit records the real fee or academy award once',()=>{
 const M=require('./dist/market'),A=require('./dist/academy');
 for(const source of ['market','academy']){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
  assert(Story.cityDecision(s,'borrow'));F.advance(s);
  const g={phase:'FINISHED',fixture:L.available(s).key,matchId:'city-recruit-result',score:[0,1],storyCity:true};
  assert(L.record(s,g));assert(Story.recordCity(s,g));s.coins=10000;
  assert.equal(M.cityRecruit(s),null);assert(!M.recordCityRecruit(s,Squad.known(s,'P09'),source));
  let p;
  if(source==='market')p=M.sign(s,'P29');
  else{assert(A.start(s,'P35'));for(const [i,x] of A.find('P35').rounds.entries())assert(A.choose(s,'P35',i,x[5]));p=A.enroll(s,'P35');}
  assert(p);const spent=10000-s.coins;
  assert(M.recordCityRecruit(s,p,source));assert(!M.recordCityRecruit(s,p,source));
  const t=JSON.parse(JSON.stringify(s));const r=M.cityRecruit(t);
  assert(r.available);assert.equal(r.fee,spent);assert.equal(r.name,p.name);
  assert.equal(t.coins,s.coins);
  t.reserve=t.reserve.filter(x=>x.id!==p.id);assert.equal(M.cityRecruit(t).available,false);
 }
});

test('The real city signing opens a same-position comparison, not an automatic first-team selection',()=>{
 const M=require('./dist/market'),vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const state=setup();L.ensure(state);state.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(state,'borrow'));F.advance(state);
 const g={phase:'FINISHED',fixture:L.available(state).key,matchId:'city-selection',score:[0,1],storyCity:true};
 assert(L.record(state,g));assert(Story.recordCity(state,g));state.coins=10000;
 const p=M.sign(state,'P29');assert(p);assert(M.recordCityRecruit(state,p,'market'));
 const before=Squad.shape(state)[0].id;
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{value:null,getItem(){return this.value},setItem(k,v){this.value=v}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 ctx.fixture=structuredClone(state);
 const load=()=>run("s=structuredClone(fixture);save();nav('career')");
 load();assert.match(run("cityRecruitCard()"),/cityRecruitLineup/);
 run("act('cityRecruitLineup')");
 assert.equal(run('tab'),'team');assert.equal(run('lineSlot'),0);assert.equal(run('comparisonId'),'P29');
 assert.match(get('#root').innerHTML,/startswap:0:P29/);
 assert.equal(run("Squad.shape(s)[0].id"),before);
 run("act('startswap:0:P29')");assert.equal(run("Squad.shape(s)[0].id"),'P29');
 run("s=JSON.parse(localStorage.getItem(key));nav('career')");assert.doesNotMatch(run("cityRecruitCard()"),/cityRecruitLineup/);
 load();run("s.suspensions={P29:1};act('cityRecruitLineup')");
 assert.equal(run('tab'),'career');assert.doesNotMatch(run("cityRecruitCard()"),/cityRecruitLineup/);
});

test('The city signing records his actual first official league appearance, not a bench prediction',()=>{
 const M=require('./dist/market'),s=setup();L.ensure(s);
 s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 function result(id,extra={}){while(!L.available(s))F.advance(s);return {phase:'FINISHED',official:true,fixture:L.available(s).key,matchId:id,score:[1,0],...extra};}
 const city=result('city-only',{storyCity:true});assert(L.record(s,city));assert(Story.recordCity(s,city));
 s.coins=10000;const player=M.sign(s,'P29');assert(M.recordCityRecruit(s,player,'market'));
 assert(!M.recordCityRecruitDebut(s,{...city,players:[{id:player.id,team:0}]}));
 const unused=result('unused',{bench:[{id:player.id,team:0}]});assert(L.record(s,unused));assert(!M.recordCityRecruitDebut(s,unused));
 const on=result('actually-played',{exited:[{id:player.id,team:0}],playerStats:{P29:{saves:3,completed:2,tackles:-5},P01:{saves:9}}});
 assert(!M.recordCityRecruitDebut(s,on));assert(L.record(s,on));assert(!M.recordCityRecruitDebut(s,{...on,official:false}));
 assert(M.recordCityRecruitDebut(s,on));assert(!M.recordCityRecruitDebut(s,on));
 const t=JSON.parse(JSON.stringify(s));t.reserve=t.reserve.filter(p=>p.id!=='P29');
 const r=M.cityRecruitDebut(t);assert.equal(r.matchId,'actually-played');assert.equal(r.round,3);
 assert.deepEqual(r.score,[1,0]);assert.deepEqual(r.contributions,[{label:'Точные передачи',count:2},{label:'Сейвы',count:3}]);
 assert.equal(t.coins,s.coins);
});

test('Recruit debut links to the exact official report and identifies the first action by footballer ID',()=>{
 const M=require('./dist/matchreport'),s=setup();
 const deb={matchId:'newcomer',id:'P29',day:s.day,season:1,score:[2,1]};
 const acts=[{event:0,minute:5,actor:'Same name',actorId:'P01'},{event:1,minute:10,actor:'Same name'},{event:2,minute:15,actor:'Same name',actorId:'P29'},{event:3,minute:20,actorId:'P29'}];
 const receipt=M.record(s,{phase:'end',m:{phase:'FINISHED',matchId:deb.matchId,score:[2,1]},timeline:acts},'league');
 assert(receipt);const saved=JSON.parse(JSON.stringify(s));
 assert.equal(M.recruitReport(saved,deb).event,2);assert.equal(M.recruitReport(saved,deb).minute,15);
 for(const bad of [{season:2},{day:deb.day+1},{score:[1,2]},{matchId:'nonexistent'}])assert.equal(M.recruitReport(saved,{...deb,...bad}),null);
 saved.matchReports[0].turns=acts.slice(0,2);
 assert.equal(M.recruitReport(saved,deb).event,null);
 saved.matchReports[0].kind='friendly';assert.equal(M.recruitReport(saved,deb),null);
});

test('Club tactics offer distinct playable drills to actual starters, and only a successful claim gives pair chemistry',()=>{
 const P=require('./dist/pairdrill'),s=setup();
 const pick=()=>P.tacticalPair(s,Squad.matchPlan(s,s.formation,true).slots);
 assert.equal(pick(),null);
 s.playStyle='possession';const short=pick();assert(short);
 assert.equal(Squad.known(s,short.id).role,'MF');assert.equal(Squad.known(s,short.other).role,'MF');
 s.playStyle='counter';const fast=pick();assert(fast);
 assert.equal(Squad.known(s,fast.other).role,'FW');
 const before=JSON.stringify(s);
 const normal=P.create(0,false,'normal',short.style),rush=P.create(0,false,'normal',fast.style);
 assert.notEqual(P.current(normal).name,P.current(rush).name);
 assert.equal(JSON.stringify(s),before);
 assert.equal(P.settle(s,rush,fast.id,fast.other),null);
 for(let i=0;i<5;i++){while(!P.current(rush).open)assert(P.choose(rush,'wait'));assert(P.choose(rush,'pass'));assert(P.next(rush));}
 const result=P.settle(s,rush,fast.id,fast.other);
 assert.equal(result.hit,5);assert.equal(result.now-result.old,1);
 assert.equal(P.settle(s,rush,fast.id,fast.other),null);
 const after=JSON.parse(JSON.stringify(s));
 assert.equal(after.links[F.pairKey(fast.id,fast.other)],1);
 assert.equal(after.links[F.pairKey(short.id,short.other)],undefined);
 assert.equal(after.pairRecords[P.recordKey(fast.id,fast.other,rush)],5);
 assert.equal(after.pairRecords[P.recordKey(fast.id,fast.other,P.create(0))],undefined);
});

test('The paired drill field follows the real cue, mirrors sides, and sends the ball to the actual result',()=>{
 const P=require('./dist/pairdrill'),g=P.create(0,false,'normal','counter'),closed=P.fieldFrame(g);
 assert(!closed.open);assert.deepEqual(closed.ball,closed.start);
 assert(P.choose(g,'wait'));const open=P.fieldFrame(g);assert(open.open);
 assert(open.target.x>closed.target.x);
 assert(P.choose(g,'pass'));assert.deepEqual(P.fieldFrame(g).ball,open.target);
 assert(P.next(g));const mirrored=P.fieldFrame(g);assert(mirrored.start.x>160);
 assert(P.choose(g,'pass'));assert.deepEqual(P.fieldFrame(g).ball,mirrored.defender);
 const h=P.create(0,false,'normal','possession');
 assert(P.choose(h,'wait'));assert(P.choose(h,'wide'));const wide=P.fieldFrame(h);
 assert.notDeepEqual(wide.ball,wide.target);assert.notDeepEqual(wide.ball,wide.defender);
});

test('Wide attack spreads supporting players and improves the eligible actual cross without changing other plans',()=>{
 const T=require('./dist/tactics'),P=require('./dist/pairdrill'),s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,23))),a=Turn.active(g),m=g.m;
 const winger=m.players.find(x=>x.team===0&&x.id!==a.id&&x.role==='FW');
 const d=m.half===1?1:-1;
 Object.assign(a,{x:d===1?81:24,y:10});Object.assign(winger,{x:d===1?99:6,y:33});g.target=winger.id;g.restart=null;
 for(const [i,x] of m.players.filter(x=>x.team===1).entries())Object.assign(x,{x:d===1?104:1,y:i<2?40:61});
 const cross=()=>Turn.opts(g).find(x=>x.id==='cross');
 const baseline=cross();assert(baseline);
 const support={team:0,role:'MF',hx:48,hy:12},y=T.shape(m,support,a,d).y;
 assert(T.set(s,'wide'));m.playStyle=s.playStyle;
 assert(T.shape(m,support,a,d).y<y);
 assert(cross().p>baseline.p);
 assert.equal(P.tacticalPair(s,Squad.matchPlan(s,s.formation,true).slots).style,'wide');
 const workout=P.create(0,false,'normal','wide');
 assert.equal(P.current(workout).name,'Разгон у бровки');assert.equal(P.fieldFrame(workout).start.y,143);
});

test('A field tap passes to the open partner exactly once and keeps the accessible next button',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{value:null,getItem(){return this.value},setItem(k,v){this.value=v}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("tab='academy';startDuo('P02',true,'easy',0,'wide','P09')");
 assert.doesNotMatch(get('#root').innerHTML,/data-action="duoFieldPass"/);
 run("act('duoFieldPass')");assert.equal(run('d.game.score.length'),0);
 run("act('duoPick:wait')");
 assert.match(get('#root').innerHTML,/data-action="duoFieldPass"/);assert.match(get('#root').innerHTML,/data-action="duoPick:pass"/);
 run("act('duoFieldPass');act('duoFieldPass')");
 assert.equal(run('d.game.score.length'),1);assert.equal(run('d.game.score[0]'),1);
 assert.doesNotMatch(get('#root').innerHTML,/data-action="duoFieldPass"/);assert.match(get('#root').innerHTML,/data-action="duoNext"/);
});

test('Tactics training is credited in the league only when the exact pair actually completes its trained pass',()=>{
 const P=require('./dist/pairdrill'),s=setup();s.playStyle='wide';L.ensure(s);
 const pair=P.tacticalPair(s,Squad.matchPlan(s,s.formation,true).slots),g=P.create(0,false,'normal','wide');
 for(let i=0;i<5;i++){while(!P.current(g).open)P.choose(g,'wait');P.choose(g,'pass');P.next(g);}
 assert(P.settle(s,g,pair.id,pair.other));
 assert.equal(P.latestTraining(s,'wide').hit,5);assert.equal(P.latestTraining(s,'counter'),null);
 const x={kind:'league',id:'game-2',day:s.day,turns:[{actorId:pair.other,minute:15,completedPass:{to:pair.id,move:'cross',style:'wide'}}]};
 assert.equal(P.followup(s,{...x,kind:'friendly'}),0);
 assert.equal(P.followup(s,{...x,turns:[{actorId:pair.other,minute:15,completedPass:{to:'P01',move:'cross',style:'wide'}}]}),0);
 assert.equal(P.followup(s,{...x,turns:[{actorId:pair.other,minute:15,completedPass:{to:pair.id,move:'pass',style:'wide'}}]}),0);
 assert.equal(P.followup(s,x),1);assert.equal(P.followup(s,{...x,id:'other'}),0);
 assert.deepEqual(P.latestTraining(JSON.parse(JSON.stringify(s)),'wide').match,{id:'game-2',minute:15,day:s.day});
});

test('Academy improvement is atomic with career save and records the actual first new base',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null},insertAdjacentHTML(_,value){this.innerHTML=value+this.innerHTML}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{value:null,fail:false,getItem(){return this.value},setItem(k,v){if(this.fail)throw Error('no write');this.value=v}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const run=code=>vm.runInContext(code,ctx);
 run("tab='academy';s.coins=2000;baseQuote=0;localStorage.fail=true;act('confirmBase:0')");
 assert.equal(run('s.coins'),2000);assert.equal(run('F.baseLevel(s)'),0);assert.equal(run('s.baseReceipt'),undefined);
 run("localStorage.fail=false;act('confirmBase:0');act('confirmBase:0')");
 assert.equal(run('s.coins'),1000);assert.equal(run('F.baseLevel(s)'),1);
 assert.match(get('#root').innerHTML,/base-opening/);
 run("s=JSON.parse(localStorage.getItem(key))");
 assert.match(run('facilitiesPanel()'),/оплачено 1000 ◈ · остаток после покупки 1000 ◈/);
 assert.doesNotMatch(run('facilitiesPanel()'),/base-opening/);
});

test('The derby opening cue reads actual possession and targeted player without spending a turn',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,23)));
 g.m.storyFixture='yard';ctx.g=structuredClone(g);
 const run=code=>vm.runInContext(code,ctx);
 assert.match(run('TurnView.yardMatchCue(g)'),/партнёра/);
 const p=g.m.players.find(x=>x.id!==g.m.owner&&x.team===0);
 ctx.g.target=p.id;
 assert.match(run("TurnView.yardMatchCue(g,[{id:'pass',to:g.target}])"),/Нажми «Пас»/);
 assert.match(run("TurnView.yardMatchCue(g,[{id:'pass',to:g.target,offside:true}])"),/Выбери другого адресата/);
 assert.match(run("TurnView.yardMatchCue(g,[{id:'pass',to:g.target,tired:true}])"),/Выбери другого адресата/);
 assert.match(run("TurnView.yardMatchCue(g,[{id:'through',to:g.target}])"),/Нажми «На ход»/);
 assert.match(run("TurnView.yardMatchCue(g,[],[{id:'through',to:g.target}])"),/в других действиях/);
 const previous=ctx.g.restart;ctx.g.restart={kind:'pen'};assert.equal(run('TurnView.yardMatchCue(g)'),'');ctx.g.restart=previous;
 assert.equal(ctx.g.round,0);
 ctx.g.phase='show';assert.equal(run('TurnView.yardMatchCue(g)'),'');
 ctx.g.phase='choose';ctx.g.m.storyFixture='street';assert.equal(run('TurnView.yardMatchCue(g)'),'');
});

test('The continuous opening frame survives every career stage and the same playable derby resumes after reload',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 function get(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);}
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const state=Story.beginRoad(setup()),run=code=>vm.runInContext(code,ctx),view=(pattern)=>{
  ctx.fixture=JSON.parse(JSON.stringify(state));run("s=fixture;career()");
  assert.match(get('#root').innerHTML,/data-opening-frame/);assert.match(get('#root').innerHTML,pattern);
 };
 view(/Вечер во дворе/);
 run("act('nextOpening');act('nextOpening')");assert.match(get('#root').innerHTML,/pickFirstBall:borrow/);
 assert(Story.pickFirstBall(state,'borrow'));view(/roadAim:left/);
 for(const t of Story.soloTargets)assert(Story.soloShot(state,t).hit);
 view(/roadInvite:ren/);assert(Story.inviteRoad(state,'ren'));view(/roadPair:feet/);
 for(const t of ['feet','right','shot'])assert(Story.pairChoice(state,t).ok);
 view(/yardSetup:recruit:kai/);assert(Story.pickYard(state,'recruit','kai'));
 view(/yardSetup:captain:kai/);assert(Story.pickYard(state,'captain','kai'));
 view(/yardSetup:role:forward/);assert(Story.pickYard(state,'role','forward'));
 view(/roadMatch:yard/);
 const f=Story.roadFixture(state,'yard'),opp=L.club(f.club),m=F.match(state,L.opponentRows(rows,opp),42);
 m.storyFixture='yard';m.matchId='opening-continuity';assert(Story.applyYardSetup(state,m));
 let game=Turn.create(m,{short:true});const MS=require('./dist/matchsave');assert(MS.begin(state,game,'short'));
 const choose=()=>{
  const opt=Turn.opts(game).find(o=>!o.tired);assert(opt);assert(Turn.commit(game,game.serial,opt.id));assert(Turn.complete(game));
 };
 choose(); const copy=JSON.parse(JSON.stringify(state));game=MS.read(copy).g;assert.equal(game.round,1);assert.deepEqual(game.m.ball,state.pendingMatch.g.m.ball);
 for(let safety=0;game.phase!=='end'&&safety<25;safety++){
  if(game.phase==='choose')choose();
  else if(game.phase==='half')assert(Turn.half(game));
  else throw Error('Unexpected bridge phase '+game.phase);
 }
 assert.equal(game.phase,'end');let settlements=0;
 const settle=m=>{settlements++;assert(Story.recordRoad(state,m));return 0};
 MS.settle(state,game,settle);MS.settle(state,game,settle);assert.equal(settlements,1);
 assert(MS.clear(state,m.matchId));view(/roadChoice:open/);
 assert(Story.chooseRoad(state,'open'));view(/roadMatch:street/);assert.match(get('#root').innerHTML,/Таблица и результаты/);
});

test('Opening derby recognises the same Alex, Ren and Leo while preserving non-home and unmatched kits',()=>{
 const c={window:{},Football:F,Tactical:Turn,document:{addEventListener(){}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/turnview.js','utf8'),c);
 const kit=c.window.TurnView.derbyWardrobe;
 for(const [id,color] of [['P09','#679fae'],['P10','#db765d'],['P06','#b9a0dc']]){
  assert.equal(kit({team:0,id}).kit,color);assert.equal(kit({team:1,id}),null);
 }
 assert.equal(kit({team:0,id:'P03'}),null);
 const scene={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),scene);
 const opening=recruit=>scene.window.YardPrologue.kickoff({place:'Двор',title:'Дерби',rival:'Соседи'},'Рен','Защита',true,{recruit},'ясно',true,'ren');
 for(const [recruit,ids] of [['kai',[['kai','P01'],['sasha','Y102']]],['dan',[['nikita','Y101'],['dan','P02']]]]){
  const ui=opening(recruit);
  for(const [actor,id] of [...ids,['theo','P08']]){
   const color=kit({team:0,id}).kit;
   assert.ok(ui.split('data-yard-kickoff-player="'+actor+'"')[1].split('data-yard-kickoff-player')[0].includes('--yard-kit:'+color));
   assert.equal(kit({team:1,id}),null);
  }
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/body:has\(#root>\[data-opening-frame\]\):not\(:has\(#yard-mobile-nav\[aria-expanded=true\]\)\)>#tabs\{display:none\}/);
});

test('Yard shooting cue distinguishes the assigned target, actual aim, miss and invitation',()=>{
 const ctx={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const drill=(aim,last,invite=null)=>ctx.window.YardPrologue.drill(invite?3:0,aim,'left',Story.soloLabels,last,invite,true,'','',null,Story.soloTargets);
 assert.match(drill(null,null),/Нажми на отмеченную зону ворот.*Цель: левый угол/);
 assert.match(drill(null,null),/data-action="roadKick" class="yard-kick" disabled/);
 assert.match(drill('left',null),/Теперь нажми «Удар».*Прицел: левый угол/);
 assert.match(drill('right',null),/Это не отмеченная зона.*Прицел: правый угол · Цель: левый угол/);
 assert.match(drill('right',null),/data-action="roadKick" class="yard-kick">/);
 assert.match(drill('right',null),/data-action="roadAim:right"[^>]+aria-pressed="true"/);
 assert.match(drill(null,{lane:'right',hit:false}),/Мимо\. Попробуй ещё раз.*Удар: правый угол · Цель: левый угол/);
 assert.match(drill(null,{lane:'middle',hit:true},Story.invites),/Тренировка завершена.*Три попадания/);
 assert.doesNotMatch(drill(null,{lane:'middle',hit:true},Story.invites),/data-action="roadKick"/);
});

test('Paired training button makes only the corresponding field line visible on keyboard focus or pointer hover',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 for(const n of ['1','2'])for(const state of ['focus-visible','hover'])
  assert(css.includes('.yard-pair:has(button[data-pair-cue="'+n+'"]:'+state+') .yard-pair-guide[data-pair-guide="'+n+'"] :is(path,circle,text)'));
 assert(css.includes('@media(hover:hover) and (pointer:fine)'));
});
test('Paired pass replay repeats only the last displayed passage, never the lesson',()=>{
 const c={window:{}};const vm=require('node:vm');vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const q={our:[45,71],friend:[73,51],open:[82,32],ball:[45,71],choices:[['feet','Пас в ноги'],['lead','Пас на ход']],answer:'lead',title:'Пас на ход',text:'Выбери коридор.'};
 const render=(motion,reduce)=>c.window.YardPrologue.pair(q,1,Story.invites.leo,'',motion,false,reduce,'borrow');
 assert.doesNotMatch(render(null,false),/replayYardPair/);
 const motion={from:[45,71],style:'lead'};
 assert.match(render(motion,false),/data-pair-action="pass"[^]+replayYardPair/);
 assert.doesNotMatch(render(motion,true),/replayYardPair/);
 const code=fs.readFileSync('dist/app.js','utf8');
 const command=code.slice(code.indexOf("if(k==='replayYardPair'"),code.indexOf("if(k==='roadPair'"));
 let replays=0,s={lesson:1},reduce=false;const art={cloneNode:()=>art,replaceWith(x){assert.equal(x,art);replays++}};
 const act=vm.runInNewContext('(function(k){'+command+'})',{tab:'career',Story:{roadStage:()=> 'pair'},MatchSave:{read:()=>null},Presentation:{read:()=>({reduce})},s,root:{querySelector:()=>art}});
 act('replayYardPair');act('replayYardPair');reduce=true;act('replayYardPair');
 assert.equal(replays,2);assert.deepEqual(s,{lesson:1});
});

test('First derby preview shows current training link carried into the match, without granting it',()=>{
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');
 for(const aim of Story.soloTargets)Story.soloShot(s,aim);
 assert.equal(Story.yardTrainingLink(s),null);Story.inviteRoad(s,'ren');
 for(const act of ['feet','right','shot'])Story.pairChoice(s,act);
 const k=F.pairKey('P09',Story.invites.ren.player),now=s.links[k],view=Story.yardTrainingLink(s);
 assert.equal(view.level,now);
 assert.equal(F.match(s,rows,23).links[k],view.level);assert.equal(s.links[k],now);
 // Older graduates may have valid chemistry without the optional new training receipt.
 delete s.campaign.solo.pairReceipt;assert.deepEqual(Story.yardTrainingLink(s),view);
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const args=[{place:'Двор',rival:'Соседи',title:'Дерби'},'Кай','Нападающий',true,{},'ясно',true,'ren','borrow',true];
 const html=c.window.YardPrologue.kickoff(...args,view);
 assert(html.includes('Алекс и Рен: '+now+'/6'));
 assert.doesNotMatch(c.window.YardPrologue.kickoff(...args,{id:'leo',level:6}),/сыгранность после/);
});
test('In-match pair UI uses the same six-point scale as training and keeps readiness separate',()=>{
 const c={window:{},Football:F,Tactical:Turn,document:{addEventListener(){}}};require('node:vm').runInNewContext(fs.readFileSync('dist/turnview.js','utf8'),c);
 const text=c.window.TurnView.pairStatusText;
 assert.equal(text({reliability:6,ready:true}).label,'Сыгранность пары 6/6');
 assert.equal(text({reliability:2,ready:false,reason:'Только в открытой игре'}).detail,'Только в открытой игре');
 assert.equal(text({reliability:7}),null);
 assert.match(fs.readFileSync('dist/turn.js','utf8'),/reliability<2[^\n]+сыгранность не ниже 2 из 6/);
});
test('The first derby field strip tracks actual control, possession and target without playing a turn',()=>{
 const c={window:{},Football:F,Tactical:Turn,document:{addEventListener(){}}};require('node:vm').runInNewContext(fs.readFileSync('dist/turnview.js','utf8'),c);
 const status=c.window.TurnView.yardFieldStatus,s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,23)));
 assert.equal(status(g),null);
 g.m.storyFixture='yard';const a=Turn.active(g),r=g.m.players.find(p=>p.team===0&&p.id!==a.id);
 assert.equal(status(g).active,a.name);assert.equal(status(g).ball,'Мяч у тебя');assert.equal(status(g).target,null);
 g.target=r.id;assert.equal(status(g).target,r.name);
 g.m.owner=g.m.players.find(p=>p.team===1).id;assert.equal(status(g).ball,'Мяч у соперника');assert.equal(status(g).target,null);
 assert.equal(g.round,0);g.phase='show';assert.equal(status(g),null);g.phase='choose';g.round=4;assert.equal(status(g),null);
});

test('First ball scene labels illustrated destinations without enabling an unaffordable market',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const ui=c.window.YardPrologue.scene(0,Story.firstBalls,false);
 for(const [id,label] of [['borrow','Сосед'],['repair','Мастерская'],['buy','Рынок']]){
  const sign=ui.split('data-route-sign="'+id+'"')[1];assert.ok(sign);assert.ok(sign.split('</text>')[0].endsWith('>'+label));
 }
 assert.match(ui,/data-action="pickFirstBall:buy"[^>]* disabled/);
 assert.equal((ui.match(/class="yard-destination-hit"/g)||[]).length,2);
});

test('The first derby closes at dusk in the same courtyard for every outcome',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const y=c.window.YardPrologue, scene=y.scene(1000,Story.firstBalls,false);
 assert.doesNotMatch(scene,/yard-final-night|yard-final-lamps/);
 for(const [score,tone] of [[[2,1],'win'],[[1,1],'draw'],[[0,1],'loss']]){
  const end=y.aftermath({score},Story.routes,false,null,true,'ren');
  assert.match(end,new RegExp('data-outcome="'+tone+'"'));assert.match(end,/yard-final-night/);assert.match(end,/yard-final-lamps/);
  assert.match(end,/yard-goal-net/);assert.doesNotMatch(end,/r="34" fill="#ffeac0"/);
  assert.match(end,/openYardReport/);
 }
});

test('The derby introduction shows the threatened yard and introduces Sofia before the result',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const y=c.window.YardPrologue, fixture={place:'Двор',title:'Дерби',rival:'Соседи'};
 for(const short of [false,true]){
  const ui=y.kickoff(fixture,'Рен','Нападающий',short,{},'ясно',true,'ren');
  assert.match(ui,/data-yard-story-prop="closure-notice"/);
  assert.match(ui,/data-yard-kickoff-player="sofia"/);
  assert.match(ui,/София пришла узнать/);
  assert.equal((ui.match(/data-action="roadMatch:yard"/g)||[]).length,1);
  assert.doesNotMatch(ui,/data-outcome=/);
 }
});

test('First derby keeps the match action adjacent to the field, before optional context',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const ui=c.window.YardPrologue.kickoff({place:'Двор',title:'Дерби',rival:'Соседи'},'Рен','Защита',false,{},'ясно',true,'ren','borrow');
 assert.match(ui,/class="yard-actions yard-derby-actions"><div class="yard-places"><button type="button" data-action="roadMatch:yard".*class="yard-derby-context"/);
 assert.match(ui,/translate\(520 275\)" data-yard-kickoff-player="sofia"/);
 assert.match(ui,/тот самый мяч, который одолжил сосед/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/100svh - 230px/);
});

test('The painted overpass uses the chosen helper or a dedicated district coach, never a substituted friend',()=>{
 const keys=['district-port','ready','theo','rival-a','rival-b','leo','ren','district-coach'];
 const c={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const make=(id,friend)=>c.window.YardPrologue.district({arena:'port',districtKey:'D-G1'},0,false,'дождь',true,{id,friend,changes:[]});
 for(const name of ['ren','leo']){
  const open=make('open',name);assert(open.includes('data-district-helper-cel="'+name+'"'));
  assert.match(open,/yard-district-cone-run yard-practice-vector[^]+yard-cones-set/);
  assert.doesNotMatch(open,/data-district-coach=/);
 }
 assert.doesNotMatch(make('open','unknown'),/data-district-helper-cel=/);
 assert.match(make('trial','ren'),/data-district-coach="painted"[^]+data-yard-anime-image="district-coach"/);
});

test('The first district preview paints the real overpass without changing the warm-up, mentor or fixture action',()=>{
 const keys=['district-port','ready','theo','rival-a','rival-b'],c={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const scene=(key,arena)=>c.window.YardPrologue.district({districtKey:key,arena,tactics:'high',place:'Под эстакадой',rival:'Мостовая',title:'Тур 1'},0,false,'дождь',true,{id:'trial',changes:[]},null,false,{name:'Прессинг'});
 const port=scene('D-G1','port');assert.match(port,/data-yard-painted-weather="rain"[^]+yard-anime-district-port[^]+data-district-landmark="overpass"[^]+data-yard-anime-image="ready"[^]+data-district-demo="high"[^]+data-yard-anime-image="rival-a"/);
 assert.match(port,/replayDistrictWarmup[^]+roadMatch:street[^]+Тренер смотрит/);
 assert.doesNotMatch(scene('D-G2','garden'),/yard-anime-district-port/);
});

test('The second district preview paints the lantern park with the same protagonist and a distinct possession warm-up',()=>{
 const keys=['district-garden','ready','theo','rival-a','rival-b','lantern-a','lantern-b'];
 const env={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const scene=(key)=>env.window.YardPrologue.district({arena:'garden',districtKey:key,tactics:'possession',place:'Сад фонарей',title:'Тур 2',rival:'Сад'},3,false,'туман',true,null,null,false,{name:'Владение'});
 const park=scene('D-G2');
 assert.match(park,/data-yard-painted-weather="fog"[^]+yard-anime-district-garden[^]+data-district-landmark="park"[^]+data-yard-anime-image="ready"[^]+data-district-demo="possession"/);
 assert.match(park,/replayDistrictWarmup[^]+roadMatch:street/);
 assert.doesNotMatch(park,/data-yard-anime-image="rival-[ab]"/);
 assert.match(park,/data-yard-anime-image="lantern-a"[^]+data-yard-anime-image="lantern-b"/);
 delete env.window.RisingYardArt['lantern-a'];
 assert.doesNotMatch(scene('D-G2'),/data-yard-anime-image="lantern-[ab]"/);
 assert.doesNotMatch(scene('D-G3'),/yard-anime-district-garden/);
 delete env.window.RisingYardArt.ready;
 assert.doesNotMatch(scene('D-G2'),/yard-anime-district-garden/);
});

test('The tram depot scene and drawn rivals only accompany the third fixture and its wide tactical demo',()=>{
 const keys=['district-tram','ready','theo','tram-a','tram-b','lantern-a','lantern-b'];
 const env={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const scene=(key,arena='aurora')=>env.window.YardPrologue.district({arena,districtKey:key,tactics:'wide',place:'Трамвайный двор',title:'Тур 3',rival:'Трамвайщики'},3,false,'снег',true,null,null,false,{name:'Ширина'});
 const html=scene('D-G3');
 assert.match(html,/data-yard-painted-weather="snow"[^]+yard-anime-district-tram[^]+data-yard-anime-image="ready"[^]+data-district-demo="wide"[^]+data-yard-anime-image="tram-a"[^]+data-yard-anime-image="tram-b"/);
 assert.match(html,/replayDistrictWarmup[^]+roadMatch:street/);
 assert.doesNotMatch(html,/data-yard-anime-image="lantern-[ab]"/);
 assert.doesNotMatch(scene('D-TRY'),/yard-anime-district-tram/);
 assert.doesNotMatch(scene('D-G3','garden'),/yard-anime-district-tram/);
 delete env.window.RisingYardArt['tram-a'];
 assert.doesNotMatch(scene('D-G3'),/yard-anime-district-tram/);
});

test('The academy tryout has its own touchline, preserves the central drill, and never becomes a Cup fixture',()=>{
 const keys=['academy-touchline','ready','theo','district-tram','tram-a','tram-b','academy-a','academy-b'];
 const env={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const scene=(key)=>env.window.YardPrologue.district({arena:'aurora',districtKey:key,tactics:'center',place:'Площадка академии',title:'Просмотр',rival:'Академия'},1,false,'дождь',true,null,null,false,{name:'Центр'});
 const html=scene('D-TRY');
 assert.match(html,/data-yard-painted-weather="rain"[^]+yard-anime-academy-touchline[^]+data-district-demo="center"[^]+data-yard-anime-image="academy-a"[^]+data-yard-anime-image="academy-b"[^]+Начать просмотр[^]+Покажи свою игру/);
 assert.doesNotMatch(html,/data-yard-anime-image="tram-[ab]"|Две команды/);
 assert.doesNotMatch(scene('D-G3'),/yard-anime-academy-touchline/);
});

test('The career view mounts the stadium debrief art after inserting its DOM',()=>{
 const s=fs.readFileSync('dist/app.js','utf8'),start=s.indexOf(' const debut=Story.cityDebrief(s);'),end=s.indexOf(' const national=',start);
 assert.match(s.slice(start,end),/root\.innerHTML=YardPrologue\.cityResult[^]+mountPracticeArt\(\);return;/);
});

test('City debrief illustration matches the exact archived match, preserving all coaching and protocol actions',()=>{
 const env={window:{RisingYardArt:{'city-debrief':'/runtime/yard-art-1234567890abcdef12345678.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 for(const [outcome,score] of [['win',[1,0]],['draw',[0,0]],['loss',[0,1]]]){
  const r={matchId:'city-debut-1',outcome,score,round:1,points:1,rank:4,coachPlan:{name:'Точный пас'},contributions:[{label:'Пасы',count:3}]};
  const row={kind:'league',score,id:r.matchId};
  const view=(report)=>env.window.YardPrologue.cityResult(r,true,false,false,report,false,'Лев <Сталь>');
  const html=view(row);
  assert.match(html,/data-city-debrief-painted[^]+city-debrief-legacy[^]+data-yard-anime-image="city-debrief"/);
  assert.match(html,/Лев &lt;Сталь&gt; · вклад:.*Пасы 3.*openCityReport.*cityDebutTrain/);
  for(const wrong of [null,{...row,id:'wrong'},{...row,kind:'district'},{...row,score:[9,9]}])assert.doesNotMatch(view(wrong),/data-city-debrief-painted/);
 }
});

test('Qualification leads to the drawn semifinal at the park, with South Park and not the group opponent',()=>{
 const s=setup();s.campaign={version:1,route:'open',results:{yard:{matchId:'yard',score:[0,0]}},district:{version:1,group:[],knockout:[],state:'group'}};
 for(let i=1;i<=3;i++)assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-G'+i,phase:'FINISHED',matchId:'test-group-'+i,score:[2,0]}));
 const f=Story.roadFixture(s,'street');assert.equal(f.districtKey,'D-SF');assert.equal(f.rival,'Южный парк');assert.equal(f.knockout,true);
 const keys=['district-garden','ready','theo','lantern-a','lantern-b','south-park-a','south-park-b'];
 const env={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const render=()=>env.window.YardPrologue.district(f,9,false,'туман',true,null,null,false,{name:'Блок'});
 const html=render();
 assert.match(html,/yard-anime-district-garden[^]+data-district-demo="block"[^]+data-yard-anime-image="south-park-a"[^]+data-yard-anime-image="south-park-b"[^]+Полуфинал[^]+Южный парк/);
 assert.match(html,/При ничьей решит серия пенальти/);
 assert.doesNotMatch(html,/data-yard-anime-image="lantern-[ab]"/);
 delete env.window.RisingYardArt['south-park-b'];assert.doesNotMatch(render(),/data-yard-anime-image="lantern-[ab]"/);
});

test('Painted derby recap uses the exact friend, dusk and weather without changing its routes',()=>{
 const vm=require('node:vm'),keys=['court','ready','ren','leo','sofia'];
 const c={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [f,score] of [['leo',[1,1]],['ren',[0,2]]]){
  const html=c.window.YardPrologue.aftermath({score},Story.routes,true,null,true,f,null,false,null,'дождь',true);
  assert.match(html,/data-yard-painted-weather="rain"[^]+yard-anime-court[^]+yard-after-twilight/);
  assert(html.includes('data-yard-after-friend="'+f+'"'));
  assert.match(html,/yard-after-illustration[^]+data-yard-anime-image="ready"[^]+data-yard-anime-image="sofia"/);
  assert.match(html,/остаётся рядом[^]+roadChoice:open[^]+roadChoice:trial[^]+openYardReport/);
 }
 const app=fs.readFileSync('dist/app.js','utf8');assert.match(app,/yardNetMotion=null;mountPracticeArt\(\);return;/);
});

test('Sofia keeps the same visible notebook across her writing and listening scene poses',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const y=c.window.YardPrologue;
 const start=y.kickoff({place:'Двор',title:'Дерби',rival:'Соседи'},'Рен','Защита',false,{},'ясно',true,'ren','borrow');
 const end=y.aftermath({score:[1,1]},Story.routes,true,null,true,'ren');
 assert.match(start,/data-sofia-pose="notes".*yard-sofia-notebook.*yard-sofia-hand/);
 assert.match(end,/data-sofia-pose="listen".*yard-sofia-notebook.*yard-sofia-hand/);
 assert.equal((start.match(/yard-sofia-notebook/g)||[]).length,1);
 assert.equal((end.match(/yard-sofia-notebook/g)||[]).length,1);
});

test('First derby dusk uses saved weather and keeps the figures above the weather tint',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const tail=(weather,effects)=>c.window.YardPrologue.aftermath({score:[1,0]},Story.routes,true,null,true,'ren',null,false,null,weather,effects);
 const wet=tail('дождь',true);
 assert.match(wet,/yard-final-night.*yard-weather-backdrop.*data-yard-reaction.*data-yard-weather="rain".*yard-weather-pin/);
 assert.doesNotMatch(tail('дождь',false),/yard-weather-backdrop|data-yard-weather=/);
 assert.match(tail('дождь',false),/yard-weather-pin/);
 assert.doesNotMatch(tail(undefined,true),/yard-weather-pin/);
 assert.match(fs.readFileSync('dist/app.js','utf8'),/yardLearning\(report\),report\?\.weather,Presentation.read\(s\).weatherFX,/);
});

test('The first derby route preview shows actual capped changes before choosing and persists the same receipt',()=>{
 const s=Story.beginRoad(setup());
 assert(Story.pickFirstBall(s,'borrow'));for(const lane of Story.soloTargets)assert(Story.soloShot(s,lane).hit);
 assert(Story.inviteRoad(s,'ren'));for(const act of ['feet','right','shot'])assert(Story.pairChoice(s,act).ok);
 assert(Story.pickYard(s,'recruit','kai'));assert(Story.pickYard(s,'captain','kai'));assert(Story.pickYard(s,'role','forward'));
 assert(Story.recordRoad(s,{storyFixture:'yard',phase:'FINISHED',matchId:'choose-capped',score:[0,1]}));
 const p=Story.hero(s);p.bond=98;p.mot=100;p.energy=42;p.conf=96;p.focus=99;
 const memo=JSON.stringify(s);
 const open=Story.roadRoutePreview(s,'open'),trial=Story.roadRoutePreview(s,'trial');
 assert.deepEqual(open,{bond:2,mot:0});assert.deepEqual(trial,{conf:4,focus:1,energy:-5});
 assert.equal(JSON.stringify(s),memo);
 const ctx={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const ui=ctx.window.YardPrologue.aftermath({score:[0,1]},Story.routes,false,null,true,'ren',null,false,null,'солнце',true,{open,trial});
 assert.match(ui,/Связь с командой \+2.*Уверенность \+4.*Концентрация \+1.*Силы −5/);
 assert.doesNotMatch(ui,/Мотивация \+0/);
 assert(Story.chooseRoad(s,'trial'));
 assert.deepEqual(JSON.parse(JSON.stringify(s)).campaign.routeReceipt,{id:'trial',delta:trial});
 assert.equal(Story.roadRoutePreview(s,'trial'),null);assert(!Story.chooseRoad(s,'open'));
});

test('District match has one primary action before the story receipt, and only actual supporters are mentioned',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const d=c.window.YardPrologue.district;const f={districtKey:'D-G1',title:'Кубок',place:'Парк',rival:'Соперники',arena:'garden'};
 const plain=d(f,0,false,'солнце',true,{id:'open',supporters:false,changes:[['Сыгранность',2]]});
 assert.match(plain,/district-match-core.*roadMatch:street.*Играть матч.*road-choice-receipt.*конусы для открытой тренировки/);
 assert.doesNotMatch(plain,/пришли поддержать|пришли с флагом|data-yard-supporters=/);
 const supported=d(f,0,false,'солнце',true,{id:'open',supporters:true,changes:[]});
 assert.match(supported,/data-yard-supporters="yes"/);assert.match(supported,/пришли с флагом/);
 const trial=d({...f,districtKey:'D-TRY'},0,false,'солнце',true,{id:'trial',changes:[]});
 assert.match(trial,/roadMatch:street.*Начать просмотр/);
 assert.equal((trial.match(/data-action="roadMatch:street"/g)||[]).length,1);
});

test('Each district fixture renders one distinct landmark behind its players',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const d=c.window.YardPrologue.district;
 for(const [arena,landmark] of [['port','overpass'],['garden','park'],['aurora','terrace']]){
  const ui=d({arena,place:'Двор',title:'Кубок',rival:'Соперники'},0,false,'снег',true);
  assert.match(ui,new RegExp('data-arena="'+arena+'".*data-district-landmark="'+landmark+'".*yard-district-lead'));
  assert.equal((ui.match(/data-district-landmark=/g)||[]).length,1);
  assert.match(ui,/data-yard-weather="snow"/);
  assert.equal((ui.match(/data-action="roadMatch:street"/g)||[]).length,1);
 }
});

test('Playable district ground follows the actual arena and leaves other matches and high contrast unchanged',()=>{
 const c={window:{},Football:F,Tactical:Turn,document:{addEventListener(){}}};
 const code=fs.readFileSync('dist/turnview.js','utf8');require('node:vm').runInNewContext(code,c);
 const landmark=c.window.TurnView.districtLandmark;
 for(const [arena,name] of [['port','overpass'],['garden','park'],['aurora','terrace']]){
  const match={arena,storyFixture:'street',storyDistrictKey:'D-G1'};
  assert.equal(landmark(match,false),name);
  assert.equal(landmark(match,true),null);
  assert.equal(landmark({...match,storyFixture:'yard'},false),null);
  assert.equal(landmark({...match,storyDistrictKey:null},false),null);
 }
 assert.equal(landmark({arena:'unknown',storyFixture:'street',storyDistrictKey:'D-G1'},false),null);
 assert.equal(landmark({arena:'toString',storyFixture:'street',storyDistrictKey:'D-G1'},false),null);
 assert.match(code,/if\(landmark&&!yardPlate\)districtSideline\(c,p,landmark,q\)/);
});

test('Choosing a post-derby route focuses the next real match only after a successful durable save',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),events=[];
 const button={focus(){events.push('focused-match')}};
 function get(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null},insertAdjacentHTML(_,value){this.innerHTML=value+this.innerHTML}});
  return nodes.get(k);
 }
 const district=get('.yard-district');district.querySelector=k=>k==='button[data-action="roadMatch:street"]'?button:null;
 district.scrollIntoView=()=>events.push('scene-visible');
 const storage={fail:false,values:new Map(),getItem(k){return this.values.get(k)??null},setItem(k,v){if(this.fail)throw new Error('test unavailable');this.values.set(k,v)}};
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:storage});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const state=Story.beginRoad(setup());delete state.campaign.solo;delete state.campaign.yardSettings;
 assert(Story.recordRoad(state,{storyFixture:'yard',phase:'FINISHED',matchId:'keyboard-handoff',score:[0,1]}));
 ctx.fixture=structuredClone(state);
 const run=code=>vm.runInContext(code,ctx);
 run("s=fixture;tab='career';career();localStorage.fail=true;act('roadChoice:open')");
 assert.equal(run('Story.roadStage(s)'),'decision');assert.deepEqual(events,[]);
 run("localStorage.fail=false;act('roadChoice:open')");
 assert.equal(run('Story.roadStage(s)'),'street');assert.deepEqual(events,['scene-visible','focused-match']);
 assert.match(get('#root').innerHTML,/roadMatch:street/);
});

test('Only a real non-final shot returns the ball for the next yard attempt',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const drill=(n,last,invites,short=false)=>c.window.YardPrologue.drill(n,null,'right',Story.soloLabels,last,invites,short,'Мяч.');
 for(const hit of [true,false])assert.match(drill(1,{lane:'left',hit},null),/yard-reset-ball/);
 assert.doesNotMatch(drill(1,null,null),/yard-reset-ball/);
 assert.doesNotMatch(drill(3,{lane:'middle',hit:true},Story.invites),/yard-reset-ball/);
 assert.doesNotMatch(drill(1,{lane:'left',hit:true},null,true),/yard-reset-ball/);
 const css=fs.readFileSync('dist/identity.css','utf8');assert.match(css,/yard-ball-back .48s 1.01s ease-out forwards/);
 assert.match(css,/yard-reset-ball[^\n]+yard-shot-shadow\{animation:[^}]+yard-shadow-back \.48s 1\.01s/);
 assert.match(css,/yard-training-kick \.55s both,yard-foot-stop \.23s 1\.38s/);
 assert.match(css,/@keyframes yard-shadow-back[^\n]+100%\{transform:translate\(230px,319px\)/);

});

test('The first drill keeps the actual acquired ball visible on arrival and reload until aiming',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const drill=(id,aim,n=0)=>c.window.YardPrologue.drill(n,aim,'left',Story.soloLabels,null,null,true,'Мяч.',null,id,Story.soloTargets);
 for(const [id,label] of [['borrow','Одолженный мяч'],['repair','Починенный мяч'],['buy','Купленный мяч']]){
  const ui=drill(id,null);assert.match(ui,new RegExp('data-first-ball="'+id+'".*yard-first-ball-tag.*'+label));
  assert.doesNotMatch(drill(id,'left'),/yard-first-ball-tag/);
  assert.doesNotMatch(drill(id,null,1),/yard-first-ball-tag/);
 }
 assert.doesNotMatch(drill('gift',null),/yard-first-ball-tag/);
});

test('The solo practice boot makes contact with the ball before release without lifting to waist height',()=>{
 const p=fs.readFileSync('dist/prologue.js','utf8'),css=fs.readFileSync('dist/identity.css','utf8');
 const [,x,y,scale]=p.match(/translate\((\d+) (\d+)\) scale\(([\d.]+)\)">.\+?player\(0,0,'#679fae','yard-shooter'/);
 const [,angle]=css.match(/@keyframes yard-training-kick[^\n]+37%\{transform:rotate\((-?\d+)deg\)\}/);
 const t=Number(angle)*Math.PI/180, c=Math.cos(t),sn=Math.sin(t);
 const dx=15.6-2,dy=25.5-9;
 const contact=[+x+scale*(2+c*dx-sn*dy),+y+scale*(9+sn*dx+c*dy)];
 assert(Math.hypot(contact[0]-230,contact[1]-313)<7.6);
 assert(Math.abs(+angle)<=35);
});

test('Opening football contact uses two separate boots, and ball height follows the feet',()=>{
 const c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const scene=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 assert.match(scene,/yard-runner[^]*yard-leg-back[^]*yard-leg-front" data-yard-joint="hip"/);
 assert.match(scene,/yard-alex-plant[^]*yard-trap-foot[^]*yard-alex-rise/);
 assert.match(scene,/class="yard-alex"><ellipse[^]*?class="yard-alex-plant"/);
 assert.doesNotMatch(scene,/stroke="#dce8e0"/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/20%\{transform:translate\(276px,236px\)\}/);
 assert.match(css,/91%,100%\{transform:translate\(207px,316px\)\}/);
 assert.match(css,/yard-return-pass \.86s 6\.12s/);
 assert.match(css,/@keyframes yard-alex-plant-step\{0%,70%,88%,100%\{transform:none\}/);
});

test('The compact match receipt names the recipient of a successful pass, but does not hide an interception',()=>{
 const c={window:{},document:{addEventListener(){}},Tactical:{},Football:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/turnview.js','utf8'),c);
 const R=c.window.TurnView.receiptLabel;
 const view=fs.readFileSync('dist/turnview.js','utf8');
 assert.match(view,/aria-labelledby="turn-receipt-title turn-receipt-result" aria-describedby="turn-receipt-reply"/);
 assert.match(view,/if\(resultNode.textContent!==headline\)resultNode.textContent=headline/);
 assert.doesNotMatch(view,/if\(receipt.innerHTML!==summary\)/);

 const base={phase:'choose',last:{user:{label:'Пас в ноги → Лео Вега',result:'успех'},rival:{result:'мяч остался у нас · фланг'}}};
 assert.deepEqual([...R(base)],['Пас дошёл → Лео Вега','мяч остался у нас']);
 assert.deepEqual([...R({...base,phase:'show'})],['Розыгрыш…','']);
 assert.deepEqual([...R({phase:'choose',last:{user:{label:'Пас в ноги → Лео Вега',result:'перехват'}}})],['перехват','']);
 assert.deepEqual([...R({phase:'choose',last:{user:{label:'Обводка',result:'успех'}}})],['Обводка · успех','']);
});

test('The open-training story names the selected friend and does not invent a friend in old saves',()=>{
 assert.match(Story.roadRouteText({campaign:{solo:{invite:'leo'}}},'open'),/^Лео/);
 assert.match(Story.roadRouteText({campaign:{solo:{invite:'ren'}}},'open'),/^Рен/);
 assert.doesNotMatch(Story.roadRouteText({campaign:{}},'open'),/Рен|Лео/);
 assert.equal(Story.roadRouteText({campaign:{solo:{invite:'leo'}}},'trial'),Story.routes.trial.result);
 assert.equal(Story.roadRouteText({},'prototype'),'');
});

test('District match preview shows group progress and grounded standing without showing a premature rank',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const V=c.window.YardPrologue;
 const f={districtKey:'D-G2',arena:'garden',rival:'Фонари',title:'Группа · тур 2',place:'Сад'};
 const card=(p,points,f1=f)=>V.district(f1,points,true,'солнце',false,null,null,false,null,p);
 assert.match(card({played:1,rank:2},3),/1\/3 сыграно · 3 очк. в группе · 2-е место/);
 assert.match(card({played:0,rank:4},0),/0\/3 сыграно · 0 очк. в группе/);
 assert.doesNotMatch(card({played:0,rank:4},0),/4-е место/);
 assert.doesNotMatch(card({played:2,rank:2},6,{...f,knockout:true}),/сыграно|место/);
});

test('District standings explain the rankings with real goals, not points alone',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const V=c.window.YardPrologue;
 const before=V.districtStandings(Story.districtTable(setup()));
 assert.match(before,/class="ours"><td>—<\/td>/);
 const s=Story.beginRoad(setup());s.campaign.district={version:1,group:[{key:'D-G1',score:[3,1]}],knockout:[]};
 const after=V.districtStandings(Story.districtTable(s));
 assert.match(after,/class="ours"><td>1<\/td><th scope="row">Двор Рэя<\/th><td>1<\/td><td>3:1<\/td><td>\+2<\/td><td>3<\/td>/);
 assert.match(after,/При равных очках[^<]+разницей голов[^<]+забитых голов/);
});

test('District calendar distinguishes a played result, the next fixture and future pitch',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());s.campaign.results.yard={score:[1,0],matchId:'fixture'};
 assert(Story.chooseRoad(s,'open'));s.campaign.district={version:1,state:'group',group:[{key:'D-G1',score:[2,0]}],knockout:[]};
 const rows=Story.districtCalendar(s);assert.equal(rows.length,3);
 assert.deepEqual(rows.map(x=>[x.score,x.next]),[[[2,0],false],[null,true],[null,false]]);
 const view=c.window.YardPrologue.districtCalendar(rows);
 assert.deepEqual(rows.map(x=>x.parallel??null),[{home:'Фонари',away:'Трамвайщики',score:[1,1]},null,null]);
 assert.match(view,/Другой матч: Фонари 1:1 Трамвайщики/);
 assert.equal((view.match(/Другой матч:/g)||[]).length,1);
 assert.match(view,/2:0[^]*aria-current="step"[^]*Фонари[^]*Следующий матч[^]*Трамвайщики[^]*Предстоит/);
 s.campaign.district.group.push({key:'D-G2',score:[0,0]},{key:'D-G3',score:[1,3]});
 for(const state of ['semi','final','trial','done']){
  s.campaign.district.state=state;
  const before=JSON.stringify(s),history=Story.districtCalendar(s);
  assert.deepEqual(history.map(x=>[x.score,x.next]),[[[2,0],false],[[0,0],false],[[1,3],false]]);
  const groupHistory=c.window.YardPrologue.districtCalendar(history);
  assert.doesNotMatch(groupHistory,/Следующий матч|Предстоит/);
  assert.equal((groupHistory.match(/Другой матч:/g)||[]).length,3);
  assert.equal(JSON.stringify(s),before);
 }
});

test('District does not launch a match or overwrite an unreadable checkpoint',()=>{
 const s=Story.beginRoad(setup());s.campaign.results.yard={score:[1,0],matchId:'fixture'};
 assert(Story.chooseRoad(s,'open'));
 for(const group of [null,[null],[{key:'D-G2',score:[1,0]}],[{key:'D-G1',score:[1,-1]}],new Array(1)]){
  s.campaign.district.group=group;
  const before=JSON.stringify(s);
  assert.equal(Story.districtSaveValid(s),false);
  assert.equal(Story.roadFixture(s,'street'),null);
  assert.deepEqual(Story.districtCalendar(s),[]);
  assert.equal(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-G2',matchId:'unexpected',phase:'FINISHED',score:[2,0]}),false);
  assert.equal(JSON.stringify(s),before);
 }
});

test('District final whistle links to the real destination instead of describing a tutorial',()=>{
 const c={window:{},Football:F,Tactical:Turn,document:{addEventListener(){}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/turnview.js','utf8'),c);
 const label=c.window.TurnView.districtFinishLabel;
 assert.match(label({storyDistrictKey:'D-G1'}).note,/таблицу группы/);
 assert.equal(label({storyDistrictKey:'D-G3'}).leave,'К Кубку районов');
 for(const key of ['D-SF','D-F'])assert.equal(label({storyDistrictKey:key}).leave,'К итогам матча');
 assert.equal(label({storyDistrictKey:'D-TRY'}).leave,'К городскому клубу');
 assert.equal(label({storyFixture:'yard'}),null);
});

test('Online match list distinguishes a network failure from an empty account and can retry',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const start=src.indexOf(' async function accountRooms()'),end=src.indexOf(" $('rooms-refresh').onclick",start);
 const nodes=Object.fromEntries(['rooms-refresh','rooms-status','signin','account-rooms','account-list'].map(k=>[k,{replaceChildren(){}}]));
 let fail=true;
 const ctx={seat:null,roomsRequest:0,signedIn:false,$:key=>nodes[key],fetch:async()=>fail?{ok:false}:{ok:true,json:async()=>({signedIn:true,rooms:[]})}};
 require('node:vm').runInNewContext(src.slice(start,end)+';this.refreshList=accountRooms;',ctx);
 await ctx.refreshList();
 assert.match(nodes['rooms-status'].textContent,/Не удалось загрузить/);
 assert.equal(nodes['account-rooms'].hidden,true);assert.equal(nodes['rooms-refresh'].disabled,false);
 fail=false;await ctx.refreshList();
 assert.equal(nodes['rooms-status'].textContent,'Сохранённых матчей пока нет.');
 assert.equal(nodes.signin.hidden,true);assert.equal(nodes['rooms-refresh'].disabled,false);
 assert.match(fs.readFileSync('worker/field.html','utf8'),/id="rooms-panel"><summary>Мои матчи/);
});

test('Online invitation stays recoverable on reload when session storage is disabled',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const section=src.slice(src.indexOf(' const roomOk='),src.indexOf(' const gap='));
 for(const block of [true,false]){
  const id='a'.repeat(24),code='b'.repeat(48),hash='#match='+id+'&invite='+code+'&account=1';
  const location={hash,pathname:'/field',search:'?lang=ru'},seen=[],writes=[];
  const ctx={seat:null,k:'fixture-seat',URLSearchParams,location,history:{replaceState:(...args)=>seen.push(args[2])},sessionStorage:{
   getItem:()=>null,setItem:(_,value)=>{if(block)throw Error('disabled');writes.push(JSON.parse(value));}}};
  const out=require('node:vm').runInNewContext(section+';({inviteOnlyInUrl,clearInvite});',ctx);
  assert.equal(out.inviteOnlyInUrl,block);
  assert.equal(ctx.seat.id,id);
  assert.deepEqual(seen,block?[]:['/field?lang=ru']);
  assert.equal(writes.length,block?0:1);
  if(block){out.clearInvite();assert.deepEqual(seen,['/field?lang=ru']);}
 }
});

test('Online replay animates only the last received turn without resubmitting or changing its field',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),start=src.indexOf(' function canReplay()'),end=src.indexOf(' async function missingAccountSession',start);
 const frame=Object.freeze({joined:true,turn:2,revision:2,score:Object.freeze([1,0])});
 const motion={start:{x:2,y:3},end:{x:5,y:4}},steps=[[1,motion.start,motion.end]],goals=['right'];
 let reduced=false;const actions=[];
 const ctx={lastMotion:null,seat:{},v:{joined:true,turn:1,revision:1},committed:false,syncing:false,terminal:false,
  performance:{now:()=>42},matchMedia:()=>({matches:reduced}),ballTransition:()=>motion,playerTransitions:()=>steps,goalSides:()=>goals,
  status(){},render:x=>actions.push(['render',x]),flyBall:x=>actions.push(['ball',x]),showGoals:x=>actions.push(['nets',x])};
 const f=require('node:vm').runInNewContext(src.slice(start,end)+';({apply,canReplay,replayMotion});',ctx);
 assert.equal(f.canReplay(),false);f.apply(frame);assert.equal(f.canReplay(),true);
 actions.length=0;f.replayMotion();
 assert.deepEqual(actions,[['render',undefined],['ball',motion],['nets',goals]]);
 assert.equal(ctx.v,frame);assert.equal(ctx.v.turn,2);assert.equal(ctx.playerMotion.time,42);
 actions.length=0;reduced=true;f.replayMotion();assert.deepEqual(actions,[]);
 reduced=false;ctx.seat={};assert.equal(f.canReplay(),false);
});

test('Online co-op clock counts decisions, not the AI response, without changing duel turns',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const methods=src.slice(src.indexOf(' function displayedTurn('),src.indexOf(' function describeMode('));
 const f=require('node:vm').runInNewContext(methods+';({displayedTurn,fieldClock});');
 const label=(turn,coop,half=turn<14?1:2)=>f.fieldClock({turn,coop,half,limit:28});
 assert.equal(label(0,true),'Тайм 1 · Раунд 1/14');
 assert.equal(label(2,true),'Тайм 1 · Раунд 2/14');
 assert.equal(label(14,true),'Тайм 2 · Раунд 8/14');
 assert.equal(label(26,true),'Тайм 2 · Раунд 14/14');
 assert.equal(label(14,false),'Тайм 2 · Ход 15/28');
 assert.equal(f.displayedTurn(2,true),2);
});

test('Online pitch layers do not intercept 11-on-11 controls or replace the animated nets',()=>{
 const html=fs.readFileSync('worker/field.html','utf8');
 const pitch=html.match(/<svg id="pitch"[\s\S]*?<\/svg>/)[0];
 assert.match(pitch,/viewBox="0 0 20 12"/);
 assert.match(pitch,/id="net-field-mow"/);
 assert.match(pitch,/<g aria-hidden="true" pointer-events="none"><rect width="20" height="12"/);
 for(const id of ['goal-left','goal-right','players','ball-flight'])assert.equal((pitch.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert(pitch.indexOf('id="net-field-mow"')<pitch.indexOf('id="players"'));
});

test('Online move previews use exact server coordinates and skip invalid or old shapes',()=>{
 const source=fs.readFileSync('worker/field-client.js','utf8');
 const fn=source.slice(source.indexOf(' function movementMarkers('),source.indexOf(' function draw('));
 const preview=require('node:vm').runInNewContext(fn+';movementMarkers;');
 const map={west:{x:2,y:2},east:{x:6,y:2},up:{x:4,y:0},down:{x:NaN,y:4},stray:{x:3,y:7}};
 assert.deepEqual([...preview(map,(direction,at)=>[direction,at.x,at.y])],[['west',2,2],['east',6,2]]);
 assert.equal(preview(['west'],()=>{throw Error('old response');}).length,0);
 const html=fs.readFileSync('worker/field.html','utf8');
 assert.match(html,/id="field-step-options" aria-hidden="true" pointer-events="none"/);
 assert(html.indexOf('id="field-step-options"')<html.indexOf('id="players"'));
});

test('City equipment choice previews actual capped stats and keeps the same receipt after reload',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=Story.beginRoad(setup());s.campaign.results.yard={score:[0,0]};s.campaign.results.street={score:[0,0]};s.campaign.route='open';
 const a=Story.hero(s);a.focus=99;a.energy=2;a.mot=100;a.bond=98;
 const previews=()=>({borrow:Story.cityGearPreview(s,'borrow'),repair:Story.cityGearPreview(s,'repair')});
 const before=JSON.stringify(s);
 const pending=c.window.YardPrologue.cityEntry(Story.cityRoutes,s.coins,null,null,false,'trial',true,null,false,false,null,previews());
 assert.match(pending,/Концентрация \+1 · Силы −2/);assert.match(pending,/Сыгранность \+2/);assert.doesNotMatch(pending,/Мотивация \+5/);
 assert.equal(JSON.stringify(s),before);
 assert(Story.cityDecision(s,'borrow'));assert.deepEqual([a.focus,a.energy],[100,0]);assert(!Story.cityDecision(s,'borrow'));
 const loaded=JSON.parse(JSON.stringify(s)),receipt=loaded.campaign.city;
 const chosen=c.window.YardPrologue.cityEntry(Story.cityRoutes,loaded.coins,receipt.route,null,false,'trial',true,null,false,false,receipt);
 assert.match(chosen,/city-gear-effects">Концентрация \+1 · Силы −2/);
});

test('City debut exposes a roster recovery action instead of a start button that cannot work',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const s=setup();s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));L.ensure(s);while(!L.available(s))F.advance(s);
 const f=L.available(s),render=(blocked)=>c.window.YardPrologue.cityEntry(Story.cityRoutes,s.coins,'borrow',f,true,'trial',true,null,false,false,s.campaign.city,null,blocked);
 const squad=require('./dist/squad');squad.ensure(s);const availablePlayers=squad.pool(s);assert(squad.matchPlan(s,s.formation,true));
 availablePlayers.slice(10).forEach(p=>p.injuryUntil=s.day+2);
 assert.equal(squad.matchPlan(s,s.formation,true),null);
 const t=render({recovery:s.day+2});
 assert.match(t,/Нет 11 доступных игроков.*Тур останется в календаре/);
 assert.match(t,/data-action="goteam".*Проверить состав/);assert.match(t,/data-action="advance"/);assert.doesNotMatch(t,/data-action="leagueMatch"/);
 assert.doesNotMatch(render({recovery:null}),/data-action="advance"|data-action="leagueMatch"/);
 availablePlayers.slice(10).forEach(p=>p.injuryUntil=s.day);
 assert(squad.matchPlan(s,s.formation,true));
 assert.match(render(null),/data-action="leagueMatch"/);
 assert.equal(L.ensure(s).results.length,0);
});

test('Same-day match duty does not imply someone can return to the city lineup today',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),f=src.slice(src.indexOf('function leagueRecoveryDay()'),src.indexOf('function lineupWeather('));
 const players=Array.from({length:11},()=>({}));players[10].networkPlayedDay=5;
 const when=require('node:vm').runInNewContext(f+';leagueRecoveryDay;',{
  s:{day:5},F:{inRehab:(p,d)=>p.injuryUntil>d},Squad:{matchPlan:()=>null,pool:()=>players,suspension:()=>false},
  League:{available:()=>({})},WorldFinal:{available:()=>null},
 });
 assert.equal(when(),6);players[10].injuryUntil=8;assert.equal(when(),8);
});

test('First city kickoff states the real official starting role, even if the yard role was different',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const fixture={round:1,day:3,opponent:{name:'Маяк'},place:'Стадион'};
 const render=(ready,block,roles)=>c.window.YardPrologue.cityEntry(Story.cityRoutes,1000,'borrow',fixture,ready,'trial',true,null,false,false,null,null,block,roles);
 const arts=render(true,null,{yard:'Полузащита',city:'Нападение'});
 assert.match(arts,/Роль Алекса по текущему составу: <b>Нападение<\/b>\. Во дворе: Полузащита/);
 assert.match(render(true,null,{yard:'Полузащита',city:null}),/не в стартовом составе/);
 assert.doesNotMatch(render(false,null,{yard:'Полузащита',city:'Нападение'}),/city-debut-role/);
 assert.doesNotMatch(render(true,{recovery:5},{yard:'Полузащита',city:'Нападение'}),/city-debut-role/);
});

test('Keep the chosen yard midfield role in the official club without moving other starters or rewriting profiles',()=>{
 const s=setup();Squad.ensure(s);s.campaign={yardSettings:{role:'midfield'},city:{route:'borrow'}};
 const original=Squad.matchPlan(s,s.formation,true),find=(p,id)=>p.slots.find(q=>q.id===id);
 assert.equal(find(original,'P09').role,'FW');assert.deepEqual(Squad.cityLineupOption(s),{want:false,available:true});
 s.campaign.city.lineupRole='midfield';
 const saved=JSON.parse(JSON.stringify(s)),plan=Squad.matchPlan(saved,saved.formation,true);
 assert.equal(find(plan,'P09').role,'MF');assert.equal(find(plan,'P08').role,'FW');
 assert.equal(find(Squad.matchPlan(saved,saved.formation,false),'P09').role,'FW');
 assert.equal(Squad.known(saved,'P09').role,'FW');assert.equal(Squad.approvedLineupTrial(saved,'P09','MF').kind,'starting');
 for(const q of original.slots.filter(q=>!['P08','P09'].includes(q.id)))assert.deepEqual(find(plan,q.id),q);
 const m=F.match(saved,rows,11);assert(Squad.dress(saved,m,saved.formation,true));
 assert.equal(F.get(m,'P09').role,'MF');assert.equal(F.get(m,'P08').role,'FW');
 Squad.known(saved,'P08').injuryUntil=saved.day+2;
 const changed=Squad.matchPlan(saved,saved.formation,true);
 assert.equal(find(changed,'P09').role,'FW');assert.equal(Squad.cityLineupOption(saved).available,false);
 delete saved.campaign.city.lineupRole;
 assert.equal(find(Squad.matchPlan(saved,saved.formation,true),'P09').role,'FW');
});

test('City coach opens the exact exercise pre-start screen and offers practice if a scored slot is unavailable',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),start=src.indexOf("if(k==='cityDebutTrain'"),end=src.indexOf("if(k==='openCityRoleReport'",start);
 for(const blocked of [null,'Нет свободного часа.']){
  const seen=[],state={selected:'P01'};
  const c={k:'cityDebutTrain',tab:'career',s:state,selectedExercise:null,MatchSave:{read:()=>null},
   Story:{cityTrialProgress:()=>({exercise:'pass'})},Squad:{known:()=>({id:'P09'})},
   trainingBlock:(...x)=>{assert.deepEqual(x,['P09','pass']);return blocked;},nav:x=>seen.push(x),
   legacyScreen:(...x)=>seen.push(x),toast:t=>seen.push(t)};
  require('node:vm').runInNewContext('(()=>{'+src.slice(start,end)+'})()',c);
  assert.equal(state.selected,'P09');assert.equal(c.selectedExercise,'pass');
  assert.deepEqual(seen.slice(0,2),['academy',['pass',!!blocked,'normal',true]]);
  assert.equal(seen.length,blocked?3:2);
 }
});

test('The city coach briefing separates match evidence from the qualifying drill and practice',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=c.window.YardPrologue.cityCoachBrief,plan={role:'MF',exercise:'pass',useful:true},goal={role:'MF',label:'Сделать точную передачу'};
 assert.match(render(plan,goal,{round:1,label:'Точные передачи',count:2},false),/Сделать точную передачу[^]+Зачтено в туре 1 · Точные передачи: 2[^]+80 из 100[^]+Подтверди результат/);
 assert.match(render({...plan,useful:false},goal,{round:1,label:'Точные передачи',count:2},true),/Ещё предстоит выполнить[^]+80 из 100[^]+Бесплатная проба не идёт в зачёт/);
 assert.doesNotMatch(render({...plan,useful:false},goal,{round:1,label:'Точные передачи',count:2},false),/Зачтено/);
 assert.equal(render(plan,{...goal,role:'FW'},null,true),'');
 assert.equal(render({...plan,exercise:'dribble'},goal,null,true),'');
 const a=fs.readFileSync('dist/app.js','utf8');assert.match(a,/plan\?\.exercise===k&&p\.id==='P09'\?YardPrologue\.cityCoachBrief/);
});

test('The painted passing drill surface never changes the sampling coordinates and only serves the city coach exercise',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),window={RisingYardArt:{'city-passing-ground':'art.webp'}},images=[];
 window.Image=class{constructor(){this.complete=false;this.naturalWidth=1200;this.naturalHeight=510;images.push(this)}};
 const ctx={window};
 require('node:vm').runInNewContext(src.slice(src.indexOf('const cachedCityTrainingArt='),src.indexOf('function drawDrill(now)')),ctx);
 const el={dataset:{}},events=[],canvas={drawImage:(...a)=>events.push(a),fillRect:(...a)=>events.push(a)};
 const coach={cityCoach:true,k:'pass'};
 ctx.passDrillBackground(el,canvas,coach,{});assert.equal(el.dataset.trainingArtwork,undefined);assert.equal(images.length,1);
 images[0].complete=true;events.length=0;
 ctx.passDrillBackground(el,canvas,coach,{});
 assert.deepEqual(events,[[images[0],0,0,600,255],[0,0,600,255]]);assert.equal(el.dataset.trainingArtwork,'city-passing-ground');
 for(const [drill,settings] of [[{k:'pass'},{}],[{cityCoach:true,k:'aim'},{}],[coach,{lite:true}],[coach,{contrast:true}]]){
  events.length=0;ctx.passDrillBackground(el,canvas,drill,settings);assert.equal(el.dataset.trainingArtwork,undefined);assert.equal(events[0].length,4);
 }
 assert.equal(images.length,1);
});

test('The city passing drill changes individual drawn steps, preserves the physical anchor, and honors reduced motion',()=>{
 const source=fs.readFileSync('dist/app.js','utf8'),marks=[],events=[];
 const keys=['pass-run-blue-a','pass-run-blue-b','pass-run-amber-a','pass-run-amber-b'];
 const window={RisingYardArt:Object.fromEntries(keys.map(k=>[k,k])),Image:class{
  constructor(){this.complete=true;this.naturalWidth=160;this.naturalHeight=260}
  set src(v){this.url=v}
 }};
 const ctx={window,drillEllipse:(...a)=>marks.push(a.slice(1))};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const cachedCityTrainingArt='),source.indexOf('function passDrillBackground(')),ctx);
 const canvas={save(){},restore(){},translate:(...a)=>events.push(a),scale:(...a)=>events.push(a),drawImage:(i,...a)=>events.push([i.url,...a])};
 assert(ctx.cityPassingActor(canvas,300.25,61,-1,0,false,'receiver',{}));
 assert(ctx.cityPassingActor(canvas,300.25,61,-1,145,false,'receiver',{}));
 assert(ctx.cityPassingActor(canvas,300.25,61,-1,145,true,'receiver',{}));
 assert(ctx.cityPassingActor(canvas,290,137,1,145,false,'blocker',{}));
 assert.deepEqual(events.filter(a=>typeof a[0]==='string').map(a=>a[0]),['pass-run-blue-a','pass-run-blue-b','pass-run-blue-a','pass-run-amber-b']);
 assert.deepEqual(events[0],[300,70]);assert.deepEqual(events[1],[-1,1]);assert.deepEqual(marks[0].slice(0,2),[300.25,71]);
 assert(!ctx.cityPassingActor(canvas,290,137,1,145,false,'blocker',{lite:true}));
});

test('Passing cue and actual score agree for wind, arrival and interception',()=>{
 const P=require('./dist/passingdrill'),seen=new Set();
 for(const level of Object.keys(P.levels))for(let i=0;i<10;i++){
  const q=P.drill(423,i,level);
  for(let t=-10;t<=q.limit+20;t+=10){
   const cue=P.cue(q,t),sample=P.sample(q,t),gap=Math.abs(sample.goal-sample.arrival);
   const expected=t<0||t>q.limit?'expired':q.intercept&&Math.abs(sample.cross-sample.blocker)<q.reach?'blocked':gap<=q.exact?'exact':gap<=q.late?'reach':'wait';
   seen.add(cue);assert.equal(cue,expected);assert.equal(P.cue(q,t,sample),expected);
   assert.equal(P.pass(q,t).points,expected==='exact'?100:expected==='reach'?50:0);
  }
 }
 assert.equal(seen.size,5);
});

test('Scored pass receipt lists real contribution points and remaining attempts without counting a rehearsal',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function coachPassMarks('),b=src.indexOf('function updateCoachPassMarks(',a);
 const view=require('node:vm').runInNewContext(src.slice(a,b)+';coachPassMarks');
 const d={cityCoach:true,practice:false,k:'pass',total:10,results:[1,.5,0]};
 const html=view(d);
 assert.equal((html.match(/<li /g)||[]).length,10);
 assert.match(html,/hit" aria-label="Попытка 1: 100 из 100">100[^]+partial" aria-label="Попытка 2: 50 из 100">50[^]+miss" aria-label="Попытка 3: 0 из 100">0[^]+waiting" aria-label="Попытка 4: предстоит"/);
 for(const options of [{practice:true},{cityCoach:false},{k:'aim'},{total:99}])assert.equal(view({...d,...options}),'');
 assert.match(src,/function renderDrillControls\(\)\{updateCoachPassMarks\(\);/);
 assert.match(src,/d\.round\+\+;updateCoachPassMarks\(\);/);
});

test('A free coached pass waits for the next button and never spends or auto-advances',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),vm=require('node:vm');
 const part=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
 for(const practice of [true,false]){
  const calls=[],d={k:'pass',practice,cityCoach:true,started:1,done:false,round:0,total:3,results:[]};
  const ctx={d,F:{clamp:v=>v},k:'coachPassNext',tab:'academy',fmt:String,updateCoachPassMarks(){},renderDrillControls(){calls.push('render')},
   root:{querySelector:()=>null},setTimeout:fn=>calls.push(fn),nextDrill:()=>calls.push('next')};
  vm.runInNewContext(part('function addDrill(','function drillEllipse(')+';addDrill(.5,"Точный пас")',ctx);
  assert.equal(d.round,1);assert.equal(d.lock,true);
  if(practice){
   assert.equal(d.waitCoachPass,true);assert.deepEqual(calls,['render']);
   const script='(()=>{'+part("if(k==='coachPassNext'","if(k==='coachMode'")+'})()';
   vm.runInNewContext(script,ctx);vm.runInNewContext(script,ctx);
   assert.deepEqual(calls,['render','next','render']);assert.equal(d.waitCoachPass,false);assert.equal(d.lock,false);
   assert.equal(d.pendingScore,undefined);
  }else{
   assert.equal(d.waitCoachPass,undefined);assert.equal(calls.length,1);calls[0]();
   assert.equal(calls.at(-1),'next');assert.equal(d.lock,false);
  }
 }
});

test('Coach exercise switches between rehearsal and scored before start without circumventing availability',()=>{
 const src=fs.readFileSync('dist/app.js','utf8');
 const a=src.indexOf("if(k==='coachMode'"),b=src.indexOf("if(k==='legacyRated'",a);
 const vm=require('node:vm');
 const run=(v,practice,extra={})=>{
  const seen=[];
  const c={v,k:'coachMode',s:{},tab:'academy',d:{cityCoach:true,started:null,done:false,practice,k:'pass',id:'P09',level:'hard',...extra.drill},
   Story:{cityTrialProgress:()=>extra.plan??{exercise:'pass',trained:false}},psel:()=>({id:extra.selected??'P09'}),
   MatchSave:{read:()=>extra.waiting},trainingBlock:()=>extra.blocked,toast:msg=>seen.push(msg),
   legacyScreen:(...args)=>seen.push(args),root:{querySelector:s=>({focus:()=>seen.push(s)})}};
  vm.runInNewContext('(()=>{'+src.slice(a,b)+'})()',c);return seen;
 };
 assert.deepEqual(run('practice',false),[['pass',true,'hard',true],'[data-action="coachMode:practice"]']);
 assert.deepEqual(run('rated',true),[['pass',false,'hard',true],'[data-action="coachMode:rated"]']);
 assert.match(run('rated',true,{blocked:'Нет свободного часа.'})[0],/Проба остаётся бесплатной/);
 assert.match(run('rated',true,{waiting:{}})[0],/сохранённый матч/);
 for(const conditions of [{drill:{started:5}},{selected:'P01'},{plan:{exercise:'aim'}},{plan:{exercise:'pass',trained:true}}])assert.deepEqual(run('practice',false,conditions),[]);
});

test('City-coach exit returns to the checklist without claiming, including after interruption',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),start=src.indexOf("if(k==='closeDrill'&&d?.cityCoach"),end=src.indexOf("if(tab==='league'",start);
 for(const drill of [{practice:true},{pendingScore:1},{interrupted:true},{claimed:true}]){
  const actions=[],c={k:'closeDrill',tab:'academy',d:{...drill,cityCoach:true},
   nav:x=>actions.push(x),$:selector=>({focus:()=>actions.push(selector)})};
  require('node:vm').runInNewContext('(()=>{'+src.slice(start,end)+'})()',c);
  assert.equal(c.d,null);
  assert.deepEqual(actions,['career','#city-trial-heading']);
 }
});

test('City-debut summary replaces the training shortcut only for a saved qualifying score',()=>{
 const v={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),v);
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 const m={phase:'FINISHED',fixture:L.available(s).key,matchId:'coach-done',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}],playerStats:{P09:{completed:1}}};
 assert(L.record(s,m));assert(Story.recordCity(s,m));
 const view=x=>v.window.YardPrologue.cityResult(Story.cityDebrief(x),true,false,true);
 assert(!Story.recordCityTraining(s,'P09','pass',.79));assert.match(view(s),/data-action="cityDebutTrain"/);
 assert(Story.recordCityTraining(s,'P09','pass',.8));
 const restored=JSON.parse(JSON.stringify(s));
 assert.match(view(restored),/data-action="showCityTrialProgress"[^]*Зачтено · 80 из 100/);
 assert.doesNotMatch(view(restored),/data-action="cityDebutTrain"/);
});

test('City midfield training spends once, confirms the milestone, and restores it on reload',()=>{
 const seed=setup();L.ensure(seed);seed.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(seed,'borrow'));F.advance(seed);
 const m={phase:'FINISHED',fixture:L.available(seed).key,matchId:'coach-ui-fixture',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}],playerStats:{P09:{completed:2}}};
 assert(L.record(seed,m));assert(Story.recordCity(seed,m));
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 const storage=new Map([['rising-stars-v1',JSON.stringify(seed)]]),tasks=[];let now=1000;
 function open(){
  const nodes=new Map(),canvas=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  const get=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],getContext:()=>canvas,querySelector:()=>null,insertAdjacentHTML(){},focus(){},addEventListener(){}});return nodes.get(id)};
  const c=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>now},setTimeout:f=>tasks.push(f),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return {get,run:code=>vm.runInContext(code,c),act:key=>vm.runInContext('act('+JSON.stringify(key)+')',c)};
 }
 const ui=open();
 ui.run("for(let i=0;i<7&&trainingBlock('P09','pass');i++)F.advance(s);save();render()");
 const saved=()=>JSON.parse(storage.get('rising-stars-v1')),energy=saved().p[8].energy;
 const play=hits=>{ui.act('legacyStart');for(let i=0;i<10;i++){
  if(i<hits){now+=ui.run('Array.from({length:420},(_,i)=>i*10).find(t=>PassingDrill.cue(d.pass,t)==="exact")');ui.act('strike');}
  else{now+=4300;ui.run('drawDrill(performance.now())');}
  tasks.splice(0).forEach(fn=>fn());
 }};
 ui.act('cityDebutTrain');assert.match(ui.get('#root').innerHTML,/city-coach-brief[^]+Цель тренера<\/span><b>80 из 100/);
 ui.act('legacyStart');
 for(let i=0;i<2;i++){now+=4300;ui.run('drawDrill(performance.now())');tasks.splice(0).forEach(fn=>fn());}
 assert(!ui.run('coachCanRestart(d)'));ui.act('restartCoachDrill');assert(ui.run('d.started!==null'));
 now+=4300;ui.run('drawDrill(performance.now())');tasks.splice(0).forEach(fn=>fn());
 assert(ui.run('coachCanRestart(d)'));ui.act('restartCoachDrill');assert(ui.run('d.started===null&&d.cityCoach'));
 assert.equal(saved().p[8].energy,energy);assert.equal(Story.cityTrialProgress(saved()).trained,false);
 play(8);
 assert.equal(saved().p[8].energy,energy);assert.equal(Story.cityTrialProgress(saved()).trained,false);
 ui.act('claimDrill');ui.act('claimDrill');
 assert.match(ui.get('#drill-buttons').innerHTML,/Тренер принял зачёт: 80 из 100/);
 assert.equal(saved().p[8].energy,energy-12);assert.equal(saved().trained['P09:pass'],1);
 ui.act('closeDrill');assert.match(ui.get('#root').innerHTML,/Путь в стартовый состав[^]*80 из 100/);
 assert.match(open().get('#root').innerHTML,/Путь в стартовый состав[^]*80 из 100/);
});

test('Second-club quote reports separate cash and whole rounds at current wages without mutation',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=2849;s.worldFinals=[{key:'W4-final',season:4,id:'final-one',score:[2,1],won:true}];
 const before=JSON.stringify(s);
 const harbor=N.quote(s,'harbor'),cedar=N.quote(s,'cedar');
 assert.deepEqual([harbor.after,harbor.shortfall,harbor.openingRounds,harbor.available],[449,1,5,false]);
 assert.deepEqual([cedar.after,cedar.shortfall,cedar.openingRounds,cedar.available],[null,801,6,false]);
 assert.equal(JSON.stringify(s),before);
 s.coins++;const q=N.quote(s,'harbor');assert(q.available);assert(N.acquire(s,'harbor'));
 assert.equal(s.coins,q.after);assert.equal(N.state(s).budget,q.budget);
});

test('Second-club round rejects duplicate starters and distinguishes a waiting loan from an invalid formation',()=>{
 const N=require('./dist/network'),s=setup();s.coins=5000;
 s.worldFinals=[{key:'W4-final',season:4,id:'final-one',score:[2,1],won:true}];assert(N.acquire(s,'harbor'));
 const c=N.state(s),f=N.next(s),lineup=c.lineup.slice();s.day=f.day;
 assert.equal(N.lineupStatus(s,c),'ready');assert(N.createMatch(s,f.key,9));
 c.lineup[1]=c.lineup[0];assert.equal(N.lineupStatus(s,c),'invalid');
 assert.equal(N.createMatch(s,f.key,9),null);assert.equal(N.play(s,f.key),null);assert.equal(c.budget,460);
 c.lineup=lineup;c.loan={profile:{id:lineup[1]},availableFrom:s.day+1};
 assert.equal(N.lineupStatus(s,c),'loan');assert.equal(N.play(s,f.key),null);
 s.day++;assert.equal(N.lineupStatus(s,c),'ready');
});

test('Club portfolio displays each separate budget and its actual next fixture',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function clubPortfolio('),b=src.indexOf('function networkPage()',a);
 const render=require('node:vm').runInNewContext(src.slice(a,b)+';clubPortfolio',{reportEscape:String,btn:(id,label)=>'<button data-action="'+id+'">'+label+'</button>'});
 const shown=render({day:74,opponent:{name:'Метро Старз'}},{day:76,op:'Монтедор'},1276,460,'Луз Норте');
 assert.match(shown,/Атлетик Рэй[^]*1276 ◈[^]*День 74 · Метро Старз[^]*openLeague[^]*Луз Норте[^]*460 ◈[^]*День 76 · Монтедор/);
 assert.match(render(null,{day:76,op:'Монтедор'},1276,460,'Луз Норте'),/Атлетик Рэй[^]*Все туры сыграны[^]*Луз Норте[^]*День 76/);
});

test('Club loan requires previewing that exact player and can be cancelled without committing',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf("if(tab==='club-network'&&k==='networkLoanPreview'"),b=src.indexOf("if(k==='openCalendarReport'",a);
 const calls=[],c={tab:'club-network',networkOffer:null,networkLoanSelection:null,s:{},
  MatchSave:{read:()=>null},ClubNetwork:{loanPreview:(s,id)=>id==='P24',loanPlayer:(s,id)=>{calls.push(id);return true;}},
  structuredClone,render(){},$:()=>null,save:()=>true};
 const run=(k,v)=>require('node:vm').runInNewContext('(()=>{'+src.slice(a,b)+'})()',Object.assign(c,{k,v}));
 run('networkLoan','P24');assert.deepEqual(calls,[]);
 run('networkLoanPreview','P24');run('networkLoan','P25');assert.deepEqual(calls,[]);
 run('networkLoanCancel');run('networkLoan','P24');assert.deepEqual(calls,[]);
 run('networkLoanPreview','P24');run('networkLoan','P24');run('networkLoan','P24');assert.deepEqual(calls,['P24']);
});

test('Pass animation moves the scored ball and stops at the real interception point',()=>{
 const P=require('./dist/passingdrill'),q=P.drill(423,7,'normal');
 const time=k=>Array.from({length:420},(_,i)=>i*10).find(t=>P.cue(q,t)===k);
 const exact=time('exact'),blocked=time('blocked');assert(Number.isFinite(exact)&&Number.isFinite(blocked));
 assert.deepEqual(P.travel(q,exact,0),{x:300,y:207,time:exact,result:'exact',moving:true});
 assert.deepEqual(P.travel(q,exact,500),{x:300+q.wind,y:61,time:exact+400,result:'exact',moving:false});
 assert.deepEqual(P.travel(q,blocked,500),{x:300+q.wind/2,y:134,time:blocked+200,result:'blocked',moving:false});
 assert.deepEqual(P.travel(q,blocked,0,true),P.travel(q,blocked,500));
 assert.equal(P.travel(q,q.limit+1,30),null);
});

test('Passing drill players have distinct planted feet, with no stride in reduced-motion mode',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function drawPassRunner('),b=src.indexOf('function drawDrill(',a);
 const strokes=[],ctx={save(){},restore(){},translate(x,y){strokes.push(['pos',x,y])},scale(x,y){strokes.push(['flip',x,y])},fillRect(){}};
 const draw=require('node:vm').runInNewContext(src.slice(a,b)+';drawPassRunner',{drillEllipse:(c,x,y,rx,ry,color)=>{if(color==='#253043')strokes.push(['boot',x,y]);}});
 draw(ctx,334.2,137,'#df8558',-1,71,true);
 assert.deepEqual(strokes,[['pos',334,137],['flip',-1,1],['boot',-6,8],['boot',6,8]]);
 strokes.length=0;draw(ctx,300,61,'#83bee7',1,71,false);
 assert.deepEqual(strokes[0],['pos',300,61]);assert.equal(strokes[1][1],-6);assert.equal(strokes[2][1],6);
 assert(strokes[1][2]>8&&strokes[2][2]<8);
});

test('Coach drill running score shows attainable 80 and never counts free practice',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function coachRunProgress('),b=src.indexOf('function drawDrill(',a);
 const show=require('node:vm').runInNewContext(src.slice(a,b)+';coachRunProgress');
 const rated={cityCoach:true,practice:false,total:10};
 assert.equal(show({...rated,results:[]}),'Зачёт: 0 / 100 · цель 80');
 assert.equal(show({...rated,results:[1,0,0]}),'Зачёт: 10 / 100 · цель 80');
 assert.match(show({...rated,results:[0,0,0]}),/цель уже недостижима/);
 assert.match(show({...rated,results:Array(8).fill(1)}),/80 \/ 100.*цель достигнута/);
 assert.equal(show({...rated,practice:true,results:[1]}),'');
});

test('Role checklist names the exact on-field task from the debut, not the current lineup',()=>{
 const expected={FW:'Забить гол',MF:'Сделать точную передачу',DF:'Выполнить отбор',GK:'Сделать сейв'};
 for(const [role,label] of Object.entries(expected)){
  const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
  assert(Story.cityDecision(s,'borrow'));F.advance(s);
  const m={phase:'FINISHED',fixture:L.available(s).key,matchId:'city-target-'+role,score:[0,1],storyCity:true,players:[{team:0,id:'P09',role}]};
  assert(L.record(s,m));assert(Story.recordCity(s,m));
  assert.deepEqual(Story.cityRoleObjective(s),{role,label});assert(!Story.cityTrialProgress(s).useful);
  assert.deepEqual(Story.cityRoleObjective(JSON.parse(JSON.stringify(s))),{role,label});
 }
});

test('The live city objective observes the exact pending official fixture and only Alex in his debut role',()=>{
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 const debut={phase:'FINISHED',fixture:L.available(s).key,matchId:'objective-debut',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}]};
 assert(L.record(s,debut));assert(Story.recordCity(s,debut));
 const m={official:true,fixture:L.next(s).key,players:[{team:0,id:'P09',role:'MF'}],playerStats:{P01:{completed:5},P09:{tackles:1}}};
 const before=JSON.stringify(s);
 assert.deepEqual(Story.cityMatchObjective(s,m),{label:'Сделать точную передачу',done:false});
 assert.deepEqual(Story.cityMatchObjective(s,{...m,playerStats:{P09:{completed:1}}}),{label:'Сделать точную передачу',done:true});
 assert.equal(Story.cityMatchObjective(s,{...m,fixture:debut.fixture}),null);
 assert.equal(Story.cityMatchObjective(s,{...m,official:false}),null);
 assert.equal(Story.cityMatchObjective(s,{...m,players:[{team:0,id:'P09',role:'FW'}]}),null);
 assert.equal(JSON.stringify(s),before);assert(!Story.cityTrialProgress(s).useful);
});

test('City match credit is shown only on the settled report that counted, also after reload',()=>{
 const s=setup();L.ensure(s);s.campaign={version:1,route:'open',results:{yard:{score:[0,0]},street:{score:[0,1]}}};
 assert(Story.cityDecision(s,'borrow'));F.advance(s);
 const m={phase:'FINISHED',fixture:L.available(s).key,matchId:'saved-contribution',score:[0,1],storyCity:true,players:[{team:0,id:'P09',role:'MF'}],playerStats:{P09:{completed:2}}};
 assert.equal(Story.cityMatchCredit(s,m.matchId),null);
 assert(L.record(s,m));assert(Story.recordCity(s,m));
 assert.deepEqual(Story.cityMatchCredit(JSON.parse(JSON.stringify(s)),m.matchId),{label:'Точные передачи',count:2});
 assert.equal(Story.cityMatchCredit(s,'another-finished-game'),null);
});

test('Opening Alex’s lineup recommendation selects his exact comparison or profile and returns without swapping',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf("if(k==='cityTrialLineup'"),b=src.indexOf("if(k==='showCityTrialProgress'",a),vm=require('node:vm');
 for(const offer of [{kind:'compare',index:3},{kind:'starting',index:3},{kind:'unavailable'}]){
  const events=[],c={k:'cityTrialLineup',tab:'career',s:{selected:'P01'},lineSlot:null,comparisonId:null,teamCityTrial:false,d:null,
   MatchSave:{read:()=>null},TurnView:{active:()=>false},Story:{cityTrialProgress:()=>({ready:true,role:'MF'})},
   Squad:{approvedLineupTrial:()=>offer,known:()=>({id:'P09'}),shape:()=>[null,null,null,{id:offer.kind==='compare'?'P10':'P09'}]},
   root:{querySelector:sel=>({focus:()=>events.push(sel),scrollIntoView(){}})},$:sel=>({focus:()=>events.push(sel)})};
  c.nav=tab=>{c.tab=tab;events.push(tab);};const run=()=>vm.runInNewContext('(()=>{'+src.slice(a,b)+'})()',c);
  run();assert(c.teamCityTrial);
  assert.equal(c.s.selected,offer.kind==='compare'?'P10':'P09');
  assert.equal(c.comparisonId,offer.kind==='compare'?'P09':null);
  c.k='backFromCityLineup';run();assert(!c.teamCityTrial);assert.deepEqual(events.slice(-2),['career','#city-trial-heading']);
 }
});

test('Switching screens clears completed trials but preserves an unaccepted rated result',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function drillLeaveBlock('),b=src.indexOf('function render()',a);
 for(const data of [{done:false},{done:true,pendingScore:0},{done:true,pendingScore:.8,saveFailed:true},{done:true,practice:true},{done:true,pendingScore:.8,claimed:true}]){
  const entered=[],c={tab:'academy',d:{...data},TurnView:{active:()=>false},yardNav:null,stopOpening(){},stopYardShot(){},toast:t=>entered.push(t),render:()=>entered.push('render')};
  require('node:vm').runInNewContext(src.slice(a,b)+";nav('career')",c);
  const allowed=data.done&&(!Number.isFinite(data.pendingScore)||data.claimed===true);
  assert.equal(c.tab,allowed?'career':'academy');
  assert.equal(c.d===null,allowed);
  assert.equal(entered.includes('render'),allowed);
 }
});

test('Second-club archive finds an exact season beyond the twelve recent rows',()=>{
 const N=require('./dist/network'),s=setup();s.coins=5000;s.worldFinals=[{key:'W4-final',season:4,id:'trophy',score:[2,1],won:true}];assert(N.acquire(s,'harbor'));
 const c=N.state(s);
 for(let year=1;year<=16;year++){
  for(let i=0;i<6;i++){const f=N.next(s);s.day=f.day;assert(N.play(s,f.key));}
  assert(N.roll(s,year));
 }
 const saved=JSON.parse(JSON.stringify(s)).clubNetwork;
 assert.equal(saved.archive.slice(0,12).some(x=>x.season===1),false);
 assert.equal(N.archiveLookup(saved,1).season,1);
 assert.equal(N.archiveLookup(saved,16).season,16);
 for(const invalid of [0,17,1.5,'1',Infinity])assert.equal(N.archiveLookup(saved,invalid),null);
 assert.equal(saved.financeArchive.some(x=>x.season===1),false);
 const old=N.archiveLookup(saved,1),budget=N.archiveBudget(saved,old);
 assert(budget&&budget.after===old.budget);
 assert.equal(budget.before+budget.income-budget.wage-budget.training,budget.after);
 assert.equal(N.archiveBudget(saved,{...old,cash:undefined}),null);
 assert.equal(N.archiveBudget(saved,{...old,budget:old.budget+1}),null);
 const recent=N.archiveLookup(saved,16);
 assert.deepEqual(N.archiveBudget(saved,{...recent,cash:undefined}),N.archiveBudget(saved,recent));
});

test('Second club round recap reads the exact saved match with its own tactic and simulation odds',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function clubRoundSummary('),b=src.indexOf('function networkPage()',a),N=require('./dist/network');
 const show=require('node:vm').runInNewContext(src.slice(a,b)+';clubRoundSummary',{reportEscape:String,ClubNetwork:N});
 const f={key:'harbor-2-1',op:'Садо'},row={round:1,key:f.key,score:[2,1],mode:'simulated',plan:'attack',attackChance:.35,defenceChance:.72};
 assert.match(show(row,f),/Садо · 2 : 1[^]*Симуляция тренера · Играть на атаку[^]*35% у нас · 28% у соперника/);
 assert.doesNotMatch(show({...row,mode:'interactive'},f),/Шансы за одну атаку/);
 assert.equal(show(row,{...f,key:'other'}),'');
});

test('The path to a second club separates the world trophy from funding and current ownership',()=>{
 const N=require('./dist/network'),s=setup();
 s.coins=2849;s.leagueHistory=[{movement:'champion'}];
 assert.deepEqual(N.purchasePath(s),{owned:false,qualified:false,minimum:2850,reserve:450,shortfall:1});
 s.worldFinals=[{season:4,key:'W4-final',id:'final',won:true,score:[1,2]}];
 assert(!N.purchasePath(s).qualified);
 s.worldFinals[0].score=[2,1];assert(N.purchasePath(s).qualified);
 assert(!N.acquire(s,'harbor'));s.coins++;
 assert.equal(N.purchasePath(s).shortfall,0);assert(N.acquire(s,'harbor'));assert(N.purchasePath(s).owned);
});

test('Only the exact saved world victory opens the second-club comparison from the match',()=>{
 const N=require('./dist/network'),s=setup();s.coins=2800;
 s.worldFinals=[{season:4,key:'W4-final',id:'lost',won:false,score:[0,1]},
                {season:5,key:'W5-final',id:'won',won:true,score:[1,1],penalties:[4,2]}];
 const before=JSON.stringify(s);
 for(const id of [undefined,'','lost','another'])assert.equal(N.worldClubOpportunity(s,id),null);
 assert.equal(N.worldClubOpportunity(s,'won').shortfall,50);
 assert.equal(JSON.stringify(s),before);
 s.coins+=50;assert(N.acquire(s,'harbor'));assert.equal(N.worldClubOpportunity(s,'won'),null);
});

test('The compared foreign club ratings match the exact roster obtained at purchase',()=>{
 const N=require('./dist/network');
 for(const id of ['harbor','cedar']){
  const s=setup();s.coins=5000;s.worldFinals=[{season:4,key:'W4-final',id:'win',won:true,score:[2,1]}];
  const before=JSON.stringify(s),q=N.quote(s,id);
  assert.equal(JSON.stringify(s),before);
  assert.equal(q.roster.reduce((n,x)=>n+x.count,0),13);
  assert.equal(q.first.day,s.day+1);
  assert(N.acquire(s,id));assert.deepEqual(N.next(s),q.first);const squad=N.state(s).players;
  for(const slot of q.roster){
   const group=squad.filter(p=>p.role===slot.role);
   assert.equal(group.length,slot.count);
   assert.equal(slot.rating,Math.round(group.reduce((sum,p)=>sum+p.rating,0)/group.length));
  }
  assert.equal(q.rosterRating,Math.round(squad.reduce((sum,p)=>sum+p.rating,0)/squad.length));
 }
});

test('Second-club purchase receipt survives migration and expiry of the ordinary wallet history',()=>{
 const N=require('./dist/network'),s=setup();s.coins=5000;s.worldFinals=[{season:4,key:'W4-final',id:'win',won:true,score:[2,1]}];
 assert(N.acquire(s,'harbor'));const expected={day:s.day,before:5000,after:2600,price:2400,openingBudget:460};
 assert.deepEqual(N.purchaseReceipt(s),expected);assert(!N.acquire(s,'cedar'));
 const old=structuredClone(s);delete old.clubNetwork.purchase;assert.deepEqual(N.purchaseReceipt(old),expected);
 for(let i=0;i<85;i++)F.postCoins(s,1,'Обычный доход','career');
 const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(N.purchaseReceipt(restored),expected);
 delete restored.clubNetwork.purchase;assert.equal(N.purchaseReceipt(restored),null);
 old.clubNetwork.purchase={...expected,price:2401};assert.equal(N.purchaseReceipt(old),null);
});

test('Independent second-club season stakes are shown without inventing rank before the first tour',()=>{
 const N=require('./dist/network'),s=setup();s.coins=5000;s.worldFinals=[{season:4,key:'W4-final',id:'win',won:true,score:[2,1]}];
 assert(N.acquire(s,'harbor'));const before=JSON.stringify(s),club=N.state(s);
 assert.deepEqual(N.seasonObjective(s),{played:0,rank:null,points:0,remaining:6,top:N.levels[1],bottom:null});
 assert.equal(JSON.stringify(s),before);
 const first=N.next(s);club.results.push({key:first.key,score:[2,1]});
 const q=N.seasonObjective(JSON.parse(JSON.stringify(s)));assert.equal(q.played,1);assert.equal(q.points,3);assert.ok(q.rank>=1&&q.rank<=4);assert.equal(q.remaining,5);
 assert.equal(JSON.stringify(s).includes('seasonObjective'),false);
});

test('Second club preseason offer predicts the first real fixture and wages without moving funds',()=>{
 const N=require('./dist/network');
 for(const id of ['harbor','cedar']){
  const s=setup();s.coins=8000;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
  assert(N.acquire(s,id));assert.equal(N.rollPreview(s),null);
  const own=s.coins,club=N.state(s);
  while(N.next(s)){const f=N.next(s);while(s.day<f.day)F.advance(s);assert(N.play(s,f.key));}
  const before=JSON.stringify(s),preview=N.rollPreview(s);
  assert.equal(JSON.stringify(s),before);assert.equal(preview.budget,club.budget);
  assert.equal(preview.first.day,s.day+2);assert.equal(preview.league,N.levels[N.verdict(s).to]);
  assert(!N.roll(s,2));assert(N.roll(s,1));assert.deepEqual(N.next(s),preview.first);
  assert.equal(N.wages(club),preview.wage);assert.equal(club.budget,preview.budget);assert.equal(s.coins,own);
  assert.equal(N.rollPreview(s),null);assert(!N.roll(s,1));
 }
});

test('Second-club standings render tie-break goal difference and no rank before play',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),vm=require('node:vm');
 const render=vm.runInNewContext(src.slice(src.indexOf('function clubStandingsTable('),src.indexOf('function networkPage()'))+';clubStandingsTable',{reportEscape:x=>x.replaceAll('<','&lt;')});
 const N=require('./dist/network'),s=setup();s.coins=8000;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s);
 assert.match(render(N.standings(s)),/<td>—<\/td><th scope="row">/);
 c.results.push({key:c.schedule[0].key,score:[3,1]},{key:c.schedule[1].key,score:[0,1]});
 const rows=N.standings(s),own=rows.findIndex(r=>r.own),table=render(rows);
 assert.equal(rows[own].pts,3);assert.equal(rows[own].gf-rows[own].ga,1);
 assert.match(table,new RegExp('<tr class="us"><td>'+(own+1)+'</td>[^]*?<td>2</td><td>3:2</td><td>\\+1</td><td>3</td>'));
 assert.match(table,/очки, разница голов, забитые, затем название клуба/);
});

test('Second-club honours count promotions and national titles once before and after rollover',()=>{
 const N=require('./dist/network'),s=setup();s.coins=8000;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'harbor'));const c=N.state(s);
 assert.deepEqual(N.honours(s),{seasons:0,titles:0,promotions:0,lastTitle:null,lastPromotion:null,partial:false});
 while(c.season<=3){
  const n=c.season;
  c.results=c.schedule.map((f,i)=>({key:f.key,day:f.day,score:[8,0]}));s.day=c.results.at(-1).day;
  const prior=JSON.stringify(s),h=N.honours(s);
  assert.equal(JSON.stringify(s),prior);assert.equal(h.seasons,n);
  assert.equal(h.promotions,Math.min(2,n));assert.equal(h.titles,n===3?1:0);
  assert.equal(h.lastPromotion,Math.min(2,n));assert.equal(h.lastTitle,n===3?3:null);
  assert(N.roll(s,n));assert.deepEqual(N.honours(JSON.parse(JSON.stringify(s))),h);
 }
 const old=structuredClone(s);old.clubNetwork.archive=[c.archive[0],c.archive[0],{season:2,rank:1,from:2,to:1,pts:18}];
 assert.deepEqual(N.honours(old),{seasons:1,titles:1,promotions:0,lastTitle:3,lastPromotion:null,partial:true});
});

test('Second-club archive retains exact played rounds for the most recent eight seasons',()=>{
 const N=require('./dist/network'),s=setup();s.coins=8000;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'cedar'));const c=N.state(s);let firstRounds;
 for(let n=1;n<=9;n++){
  const evidence=[];
  while(N.next(s)){const f=N.next(s);while(s.day<f.day)F.advance(s);assert(N.selectPlan(s,f.round%2?'attack':'caution'));const r=N.play(s,f.key);assert(r);
   evidence.push({day:r.day,round:f.round,op:f.op,home:f.home,score:r.score,mode:r.mode,plan:r.plan});}
  assert(N.roll(s,n));const copy=JSON.parse(JSON.stringify(c));
  assert.deepEqual(N.archivedRounds(copy,N.archiveLookup(copy,n)),evidence);
  if(n===1)firstRounds=evidence;
  if(n===8)assert.deepEqual(N.archivedRounds(copy,N.archiveLookup(copy,1)),firstRounds);
 }
 assert(N.archiveLookup(c,1));assert.equal(N.archivedRounds(c,N.archiveLookup(c,1)),null);
 const corrupt=structuredClone(N.archiveLookup(c,9));corrupt.rounds[1][0]=corrupt.rounds[0][0];
 assert.equal(N.archivedRounds(c,corrupt),null);
});

test('Finished network pitch gives the same final after reload and scores in the player perspective',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),html=fs.readFileSync('worker/field.html','utf8'),vm=require('node:vm');
 const render=vm.runInNewContext(src.slice(src.indexOf('function fieldFinal('),src.indexOf('function describeMode('))+';fieldFinal');
 const a={done:true,joined:true,score:[3,1],side:1,coop:false};
 const snapshot=JSON.stringify(a),got=render(JSON.parse(snapshot));assert.equal(got.title,'Друг выиграл');assert.equal(got.score,'1 : 3');
 assert.equal(render({...a,side:0}).title,'Ты выиграл');assert.equal(render({...a,coop:true}).score,'3 : 1');
 assert.equal(render({...a,score:[1,1]}).title,'Ничья');assert.equal(render({...a,done:false}),null);assert.equal(render({...a,score:[0,-1]}),null);
 assert.match(src,/record\.hidden=!final;controls\.hidden=!!final/);
 assert.match(html,/id="field-final"[^]*id="field-controls"[^]*id="field-replay"/);
});

test('Network attack direction agrees with the engine for both sides before and after halftime',async()=>{
 const source=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const f=vm.runInNewContext(source.slice(source.indexOf(' const fieldTeam='),source.indexOf(' function displayedTurn('))+';fieldAttack');
 const engine=fs.readFileSync('worker/field.mjs','utf8');
 const dir=vm.runInNewContext(engine.split('function fieldReset')[0]+';fDir');
 for(const coop of [true,false])for(const side of [0,1])for(const turn of [0,13,14,27]){
  const state={side,coop,half:turn<14?1:2,joined:true};
  assert.equal(f(state),dir({turn},coop?0:side)===1?'right':'left');
  assert.equal(f({...state,done:true}),null);assert.equal(f({...state,joined:false}),null);
 }
 const html=fs.readFileSync('worker/field.html','utf8');
 assert.match(html,/id="field-direction"[^>]*hidden/);
 assert.match(html,/data-attack-goal=left\] #goal-left/);
 assert.match(html,/value="left">Верх/);
 assert.match(html,/value="right">Низ/);
});

test('Online field reports a newer turn separately from a rejected action on the same turn',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8');
 const move=src.slice(src.indexOf(' async function move('),src.indexOf(' async function accountRooms('));
 for(const advanced of [false,true]){
  const events=[],details={players:[],turn:advanced?5:4};
  const run=new Function('req','notice','render','schedule','$','navigator',`
    let v={joined:true,turn:4,side:0,sideToAct:0},seat={},committed=false,syncing=false,terminal=false;
    function apply(d){v={...v,...d}}
    ${move}
    return action=>move(action,{direction:'west'});`)
    (async(path,verb,payload)=>{events.push({path,verb,payload});return [{ok:false,status:409},details];},
     x=>events.push(x),()=>{},()=>{},()=>({value:9}),{onLine:true});
  await run('move');
  assert.deepEqual(events[0],{path:'/move',verb:'POST',payload:{turn:4,actor:9,action:'move',direction:'west'}});
  assert.equal(events.length,2);
  assert.match(events[1],advanced?/Ход уже сделан/:/Попробуй другое действие/);
 }
});

test('Network guest can return to the same match and never saves an account seat or unclaimed invite as a guest',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const at=src.slice(src.indexOf(' const roomOk='),src.indexOf(' try{seat=JSON'));
 const fn=src.slice(src.indexOf(' function recentGuest('),src.indexOf(' function clearInvite('));
 const storage=new Map(),context={recentKey:'recent',sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 const load=()=>vm.runInNewContext(at+fn+';({readRecentGuest,storeRecentGuest});',{...context});
 const g={id:'1'.repeat(24),token:'2'.repeat(48),guest:true,joined:true};
 assert(load().storeRecentGuest(g));
 assert.equal(JSON.stringify(load().readRecentGuest()),JSON.stringify(g));
 assert(!load().storeRecentGuest({...g,joined:false}));
 assert(!load().storeRecentGuest({...g,accounts:true}));
 assert.equal(JSON.stringify(load().readRecentGuest()),JSON.stringify(g));
 assert.match(src,/if\(!terminal\)storeRecentGuest\(seat\);seat=null/);
 assert.match(src,/seat=recent;v=null;terminal=false;keep\(\);render\(\);void refresh\(\)/);
 const h=fs.readFileSync('worker/field.html','utf8');assert.match(h,/id="guest-recent"[^]*Вернуться в гостевой матч[^]*Убрать из этой вкладки/);
});

test('Network play again preserves co-op and returns to correct account choice without sending any request',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const f=src.slice(src.indexOf(" $('field-again').onclick"),src.indexOf(" $('guest-resume').onclick"));
 for(const accounts of [true,false]){
  let lobby=0,described=0,focused='';
  const nodes={mode:{value:'versus'},create:{focus:()=>{focused='guest'}},'create-account':{focus:()=>{focused='account'}},'field-again':{}};
  const ctx={seat:{accounts},v:{done:true,coop:true},terminal:false,committed:false,busy:false,
   $:id=>nodes[id],fieldFinal:v=>v.done,returnToLobby:()=>{lobby++;ctx.seat=null;ctx.v=null;},
   describeMode:()=>{described++;},notice:msg=>assert.match(msg,/Создай новую комнату/)};
  vm.runInNewContext(f,ctx);nodes['field-again'].onclick();
  assert.equal(lobby,1);assert.equal(described,1);assert.equal(nodes.mode.value,'coop');
  assert.equal(focused,accounts?'account':'guest');nodes['field-again'].onclick();assert.equal(lobby,1);
 }
});

test('Online shot guide maps the selected lane to the actual goal and does not spend a turn',()=>{
 const source=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const f=vm.runInNewContext(source.slice(source.indexOf(' function shotPoint('),source.indexOf(' function draw('))+';shotPoint');
 const actor={x:16,y:3};
 const point=(d,l,on=true)=>JSON.stringify(f(d,l,actor,on));
 assert.equal(point('right','left'),'{"x":20,"y":4.7}');
 assert.equal(point('left','right'),'{"x":0,"y":7.3}');
 assert.equal(point('left','center'),'{"x":0,"y":6}');
 assert.equal(point('left','other'),'null');
 assert.equal(point('right','right',false),'null');
 assert.match(source,/\$\('lane'\)\.onchange=\(\)=>render\(\)/);
 assert.match(source,/actor,!\$\('shot'\)\.disabled&&!target/);
 const html=fs.readFileSync('worker/field.html','utf8');
 assert.match(html,/id="field-shot-guide" aria-hidden="true" pointer-events="none"/);
});

test('Tapping a zone on the online goal picks a lane without making a shot or overriding a pass',()=>{
 const source=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const at=source.indexOf(' function selectShotLane('),until=source.indexOf(' for(const b of document.querySelectorAll',at);
 let renders=0;const ui={pitch:{},lane:{value:'center'},shot:{disabled:false},target:{value:'0'},actor:{disabled:false}};
 const ctx={$:id=>ui[id],render:()=>renders++,move:()=>{throw Error('lane selection must not submit a move');}};
 vm.runInNewContext(source.slice(at,until),ctx);
 const tap=id=>ui.pitch.onclick({target:{closest:selector=>selector==='[data-shot-lane]'?{dataset:{shotLane:id}}:null}});
 tap('left');assert.equal(ui.lane.value,'left');assert.equal(renders,1);
 ui.target.value='5';tap('right');assert.equal(ui.lane.value,'left');assert.equal(renders,1);
 ui.target.value='0';ui.shot.disabled=true;tap('right');assert.equal(ui.lane.value,'left');assert.equal(renders,1);
 ui.shot.disabled=false;tap('invalid');assert.equal(renders,1);
 const html=fs.readFileSync('worker/field.html','utf8');assert.match(html,/circle\[data-shot-lane\]\{pointer-events:all/);
});

test('Network decision cue explains actual possession, shooting range and legal tackle',()=>{
 const source=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const f=vm.runInNewContext(source.slice(source.indexOf(' function fieldDecision('),source.indexOf(' function fieldFinal('))+';fieldDecision');
 const own={allowed:true,ours:true,withRivals:false,fieldLength:6,pass:true,actor:{number:9},owner:{number:9}};
 assert.match(f(own),/№9 с мячом. Можно пробить/);
 assert.match(f({...own,fieldLength:6.01}),/подойди ближе/);
 assert.match(f({...own,pass:false}),/адресата паса рядом нет/);
 assert.match(f({...own,ours:false,owner:{number:10}}),/Мяч у своего №10/);
 assert.match(f({...own,ours:false,withRivals:true,take:true,owner:{number:8}}),/№8. Отбор доступен/);
 assert.match(f({...own,ours:false,withRivals:true,take:false,owner:{number:8}}),/Подведи защитника/);
 assert.equal(f({...own,allowed:false}),'');
});

test('Online quick choice selects the actual teammate with the ball without submitting a move',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const f=vm.runInNewContext(src.slice(src.indexOf(' function selectBallOwner('),src.indexOf(" $('field-select-owner').onclick"))+';selectBallOwner',{fieldTeam:v=>v.coop?0:v.side});
 let focused=0,rendered=0;
 const actor={disabled:false,value:'8',options:[{value:'8'},{value:'9'}],focus:()=>focused++},target={value:'7'};
 const state={joined:true,done:false,side:1,sideToAct:1,coop:true,owner:9,players:[{id:9,side:0}]};
 assert.equal(f({...state,sideToAct:0},actor,target,()=>rendered++),false);
 assert.equal(f({...state,coop:false},actor,target,()=>rendered++),false);
 assert.equal(f(state,actor,target,()=>rendered++),true);
 assert.equal(actor.value,'9');assert.equal(target.value,'0');assert.equal(focused,1);assert.equal(rendered,1);
 assert.equal(f(state,actor,target,()=>rendered++),false);assert.equal(rendered,1);
});

test('Online pass warning matches the real interception rules without disabling the pass',()=>{
 const vm=require('node:vm'),client=fs.readFileSync('worker/field-client.js','utf8'),server=fs.readFileSync('worker/field.mjs','utf8');
 const f=vm.runInNewContext(client.slice(client.indexOf(' function passInterception('),client.indexOf(' function draw('))+';passInterception');
 const kernel=vm.runInNewContext(server.slice(server.indexOf('function laneGap('),server.indexOf('const fieldTeamName'))+';laneGap');
 const a={x:3,y:5,side:0},b={x:11,y:5,side:0};
 for(const x of [3,4,7,10.5,11])for(const y of [4.24,4.25,5,5.75,5.76]) {
  const p={x,y,side:1,id:40};
  assert.equal(f([p],a,b)?.id??null,kernel(p,a,b)<=.75?40:null);
 }
 const rivals=[{x:7,y:5.2,side:1,id:17},{x:7,y:5.2,side:1,id:16},{x:7,y:5,side:0,id:3}];
 assert.equal(f(rivals,a,b).id,16);assert.equal(f(rivals,a,a),null);
 assert.match(client,/\$\('pass'\)\.disabled=\$\('target'\)\.disabled\|\|\$\('target'\)\.value==='0'/);
});

test('Network report counts genuine actions once and does not invent details for old rooms',()=>{
 const vm=require('node:vm'),server=fs.readFileSync('worker/field.mjs','utf8'),client=fs.readFileSync('worker/field-client.js','utf8');
 const {fieldInitial,submitField,fieldView}=vm.runInNewContext(server+';({fieldInitial,submitField,fieldView});',{random:()=> '0031',lanes:['left','center','right']});
 const final=vm.runInNewContext(client.slice(client.indexOf(' function fieldFinal('),client.indexOf(' function describeMode('))+';finalFieldStats');
 const z=fieldInitial(false);z.join=true;
 assert.equal(submitField(z,0,{turn:0,actor:9,action:'shot',lane:'left'}),false);
 assert.equal(z.stats[0].shots,0);
 assert.equal(submitField(z,0,{turn:0,actor:9,action:'pass',target:7}),true);
 assert.equal(z.stats[0].passes,1);assert.equal(z.stats[0].completedPasses,1);
 assert.equal(submitField(z,0,{turn:0,actor:9,action:'pass',target:7}),false);assert.equal(z.stats[0].passes,1);
 z.owner=20;z.players.find(x=>x.id===20).x=4;
 assert.equal(submitField(z,1,{turn:1,actor:20,action:'shot',lane:'center'}),true);
 assert.equal(z.stats[1].shots,1);
 z.done=true;const view={...fieldView(JSON.parse(JSON.stringify(z))),joined:true,done:true,score:z.score,side:1};
 assert.deepEqual([...final(view)],['Удары: 1 : 0','Точные пасы: 0/0 : 1/1','Отборы: 0 : 0']);
 assert.equal(final({...view,stats:undefined}),null);
 assert.equal(final({...view,done:false}),null);
});

test('Online turn journal survives reload, treats AI as part of the same round and never adds rejected moves',()=>{
 const vm=require('node:vm'),server=fs.readFileSync('worker/field.mjs','utf8'),client=fs.readFileSync('worker/field-client.js','utf8');
 const {fieldInitial,submitOnlineField,fieldView}=vm.runInNewContext(server+';({fieldInitial,submitOnlineField,fieldView});',{random:()=> '0031',lanes:['left','center','right'],structuredClone});
 const methods=client.slice(client.indexOf(' function displayedTurn('),client.indexOf(' function describeMode('));
 const journal=vm.runInNewContext(methods+';fieldJournal');
 for(const coop of [false,true]){
  const z=fieldInitial(coop);z.join=true;
  assert(submitOnlineField(z,0,{turn:0,actor:9,action:'hold'}));
  assert(!submitOnlineField(z,0,{turn:0,actor:9,action:'hold'}));
  const live={...fieldView(JSON.parse(JSON.stringify(z))),joined:true,turn:z.turn};
  const rows=journal(live);assert.equal(rows.length,coop?2:1);
  assert.match(rows[0].line,/сохранил мяч/);
  if(coop){assert.match(rows[0].label,/Раунд 1 · Вы/);assert.match(rows[1].label,/Раунд 1 · ИИ/);}
  else assert.match(rows[0].label,/Ход 1/);
  assert.equal(journal({...live,events:undefined}).length,0);
  assert.equal(journal({...live,turn:live.turn+1}).length,0);
 }
});

test('First yard practice uses textured oblique turf behind the same unobstructed shot silhouettes',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const p=c.window.YardPrologue;
 const first=p.drill(0,'left','left',Story.soloLabels,null,null,false,'',null,'borrow',[]);
 assert.match(first,/yard-practice-pixels[^]+id="practice-turf"[^]+shape-rendering="crispEdges"[^]+yard-net-fabric[^]+yard-shooter[^]+yard-drill-ball/);
 assert.match(first,/Целиться: левый угол/);assert.match(first,/data-action="roadKick"/);
 assert.match(first,/data-yard-grass="practice" d="M170 193h331l128 147H35Z"[^]+data-yard-practice-markings="goal-and-start"[^]+cx="230" cy="319"/);
 assert(first.indexOf('data-yard-grass="practice"')<first.indexOf('class="yard-shooter"'));
 assert.equal([...first.matchAll(/data-action="roadAim:/g)].length,3);
 assert.doesNotMatch(p.scene(1000,Story.firstBalls,false),/yard-practice-pixels/);
 const still=p.drill(0,'left','left',Story.soloLabels,null,null,true,'',null,'borrow',[]);
 assert.match(still,/yard-short[^]+--yard-end-x:230px[^]+yard-practice-pixels/);
});

test('Alex’s practice silhouette shows separate dark boots, knee breaks and socks',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.drill(0,'left','left',Story.soloLabels,{lane:'left',hit:true},null,false,'');
 const group=html.match(/class="yard-shooter">([\s\S]*?)<g class="yard-shooter-arms"/)[1];
 const parts=group.match(/yard-leg-back">([\s\S]*?)<\/g><g class="yard-leg-front" data-yard-joint="hip">([\s\S]*?)<\/g>/);
 assert.match(parts[1],/fill="#39565b"[^]*fill="#202e3b"/);
 assert.match(parts[2],/fill="#96a5a0"[^]*fill="#3e5861"[^]*fill="#273847"/);
 assert.doesNotMatch(parts[1]+parts[2],/#(?:fff|fff[0-9a-f]{3})["']/i);
});

test('Yard goal uses small readable reticles on unchanged full-size accessible targets',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\.yard-drill \.yard-goal-hotspots \.yard-zone\{[^}]+min-width:44px;min-height:44px;[^}]+background:transparent/);
 assert.match(css,/\.yard-drill \.yard-zone>span\{[^}]+width:clamp\(20px,6vw,32px\)/);
 assert.match(css,/\.yard-drill \.yard-zone:focus-visible\{outline:2px/);
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.drill(1,'middle','middle',Story.soloLabels,null,null,false,'',null,'borrow',['left']);
 assert.match(html,/data-action="roadAim:left"[^>]+цель пройдена[^>]+aria-pressed="false"/);
 assert.match(html,/data-action="roadAim:middle"[^>]+текущая цель[^>]+aria-pressed="true"/);
});

test('The first scene wave stays attached to the running player after the returned pass',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 const runner=html.split('class="yard-runner"')[1].split('class="yard-receiver"')[0];
 assert.match(runner,/yard-welcome-arm" data-yard-joint="shoulder">[^]*M8-5 12-11 13-17/);
 assert.equal((html.match(/class="yard-welcome-arm"/g)||[]).length,1);
 assert.doesNotMatch(runner,/#ffe1a1/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-welcome-arm\{transform-origin:8px -5px;transform:rotate\(131deg\)/);
});

test('The opening pass holds the ball until the foot reaches it',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/@keyframes yard-pass-flight\{0%,19%\{transform:translate\(269px,239px\)\}20%\{transform:translate\(276px,236px\)/);
 assert.match(css,/@keyframes yard-kick[^\n]+20%\{transform:rotate\(-30deg\)/);
 assert.match(css,/@keyframes yard-ball-jump[^\n]+33%\{transform:translateY\(-4px\)/);
 // The shoe toe at full swing is within a ball radius of the launch frame.
 const rad=-Math.PI/6, dx=15.6-2, dy=25.5-9;
 const toeX=249+2+Math.cos(rad)*dx-Math.sin(rad)*dy;
 const toeY=215+9+Math.sin(rad)*dx+Math.cos(rad)*dy;
 assert(Math.hypot(toeX-276,toeY-(236-2))<7.6);
});

test('The runner receives the returning pass with a grounded boot before waving',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-runner \.yard-leg-front\{\s*animation:yard-kick 5\.85s both,yard-return-receive \.62s 6\.48s/);
 assert.match(css,/80%\{transform:rotate\(-11deg\)\}/);
 assert.match(css,/\.yard-first-touch \.yard-runner \.yard-leg-front\{animation:none!important\}/);
 const angle=-11*Math.PI/180, dx=15.6-2, dy=25.5-9;
 const toe=[249+22+2+Math.cos(angle)*dx-Math.sin(angle)*dy,215+4+9+Math.sin(angle)*dx+Math.cos(angle)*dy];
 assert(Math.hypot(toe[0]-286,toe[1]-(239-2))<7.6);
});

test('Opening dialogue has its own strip rather than hiding boots or the ball',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.scene(1000,Story.firstBalls,false);
 assert.match(html,/data-action="skipYardIntro"[^]*?<\/button><\/div><\/div><p class="yard-story-caption"/);
 assert.match(html,/yard-caption-play[^]+yard-caption-welcome[^]+yard-caption-choice[^]+yard-actions/);
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/yard-first-touch\[data-opening-frame\]>\.yard-story-caption\{\s*position:relative;inset:auto/);
 assert.match(css,/yard-first-touch\[data-opening-frame\]>\.yard-story-caption\{grid-column:2;grid-row:1\}/);
 assert.match(css,/yard-first-touch\[data-opening-frame\]>\.yard-actions\{grid-column:2;grid-row:2\}/);
});

test('Player card reports exact kickoff weather changes on the same skill and through match resume',()=>{
 const s=setup();s.weather='дождь';
 const seed=31, g=Turn.create(F.match(s,rows,seed),{weatherRules:1});
 const original=F.get(g.m,'P09'),sample=structuredClone(g);
 const neutral=F.get(sample.m,original.id);
 for(const [key,delta] of Object.entries(original.weatherMind.applied))neutral[key]-=delta;
 neutral.like=''; neutral.dislike='';
 assert.equal(g.m.weather,sample.m.weather);assert.deepEqual(g.plan,sample.plan);
 assert(F.skill(original,'shot',g.m.weather,original.spent)<F.skill(neutral,'shot',sample.m.weather,neutral.spent));
 assert(MatchSave.begin(s,g,'league'));
 const restored=F.get(MatchSave.read(JSON.parse(JSON.stringify(s))).g.m,original.id);
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const note=require('node:vm').runInNewContext(source.slice(source.indexOf('function kickoffWeatherNote('),source.indexOf('const weatherTip='))+';kickoffWeatherNote');
 assert.match(note(restored,'дождь'),/Нелюбимая погода при старте[^]+настроение −8 · концентрация −8 · стресс \+10/);
 assert.equal(note(restored,'солнце'),'');
 assert.doesNotMatch(note({...restored,weatherMind:{type:'disliked',weather:'дождь'}},'дождь'),/−8|\+10/);
 assert.match(source,/kickoffWeatherNote\(a,m.weather\)/);
});

test('Halftime lets the manager compare the applied weather effect of starter and reserve',()=>{
 const s=setup();s.weather='дождь';
 const match=F.match(s,rows,31);
 match.bench=[{...structuredClone(s.p[9]),name:'Стоянов',like:'дождь',dislike:'жара',team:0,spent:0}];
 match.subs=[];
 const g=Turn.create(match,{weatherRules:1}),benched=g.m.bench[0];
 assert.equal(benched.weatherMind.type,'preferred');
 const source=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const note=vm.runInNewContext(source.slice(source.indexOf('function kickoffWeatherNote('),source.indexOf('const weatherTip='))+';kickoffWeatherNote');
 const htmlFor=vm.runInNewContext('(p,out,m)=>{'+source.slice(source.indexOf('  const energyLine=(now,after)'),source.indexOf('  const cur=Tactics.read(m.playStyle);'))+'; return options;}',{
  choices:[benched],
  candidates:[],show:true,g,T:Turn,kickoffWeatherNote:note,buttonText:x=>x,button:(id,html)=>'<button data-act="'+id+'">'+html+'</button>'
 });
 const before=JSON.stringify(g),html=htmlFor(benched,F.get(g.m,'P09'),g.m);
 assert.match(html,/Если оставить на поле:[^]+Нелюбимая погода[^]+концентрация −8/);
 assert.match(html,/data-act="subin:[^]+Стоянов[^]+Любимая погода[^]+концентрация \+4/);
 assert.equal(JSON.stringify(g),before);
});

test('Shot estimate separates muddy ground and the active player’s weather response on the same frozen turn',()=>{
 const s=setup();s.weather='дождь';
 const original=F.match(s,rows,31), id='P09', player=F.get(original,id);
 original.owner=original.control=id;player.x=81;player.y=33;
 const control=structuredClone(original), neutral=F.get(control,id);neutral.like='';neutral.dislike='';
 const wet=Turn.create(original,{weatherRules:1}), baseline=Turn.create(control,{weatherRules:1});
 const a=Turn.opts(wet).find(o=>o.id==='shot'),b=Turn.opts(baseline).find(o=>o.id==='shot');
 assert(a.p<b.p);assert.equal(a.p,Turn.explainOption(wet,a).outcomes[0][1]);
 const raw=fs.readFileSync('dist/turnview.js','utf8'), vm=require('node:vm');
 const odds=vm.runInNewContext(raw.slice(raw.indexOf('const titleWeather='),raw.indexOf('const resultLine='))+
  raw.slice(raw.indexOf('function oddsPanel('),raw.indexOf('\nfunction ',raw.indexOf('function oddsPanel(')+1))+';oddsPanel',{T:Turn,F,buttonText:x=>x});
 const before=JSON.stringify(wet);const html=odds(wet,[a]);
 assert.match(html,/Мокрое поле[^]+Нелюбимая погода[^]+концентрация −8/);assert.match(html,new RegExp('Гол '+Math.round(a.p*100)+'%'));
 assert.doesNotMatch(odds(baseline,[b]),/Нелюбимая погода/);assert.equal(JSON.stringify(wet),before);
});

test('Small fields batch the real precipitation once and never draw fallback rain',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),code=src.slice(src.indexOf('function weather(c,p)'),src.indexOf('function tag('));
 const vm=require('node:vm');
 const frame=(kind,w,h,reduce=false,ambience=0)=>{
  const draw=[], R={m:{weather:kind},g:{},opts:{presentation:{reduce}},ambience};
  const c=Object.fromEntries(['beginPath','moveTo','lineTo','stroke','fillRect'].map(op=>[op,(...args)=>draw.push([op,...args])]));
  vm.runInNewContext(code+';weather(c,p)',{R,c,p:{w,h}});return draw;
 };
 for(const kind of ['солнце',undefined,'invalid-old-value'])assert.deepEqual(frame(kind,320,180),[]);
 const phone=frame('дождь',320,180),desk=frame('дождь',1000,450),storm=frame('гроза',320,180),snow=frame('снег',320,180);
 const count=(log,op)=>log.filter(x=>x[0]===op).length;
 assert.equal(count(phone,'stroke'),1);assert.equal(count(desk,'stroke'),1);
 assert(count(phone,'lineTo')<count(desk,'lineTo'));assert(count(storm,'lineTo')>count(phone,'lineTo'));
 assert.equal(count(snow,'lineTo'),0);assert(count(snow,'fillRect')>0);
 assert.deepEqual(frame('дождь',320,180,true,5),phone);
});

test('Wet-pitch contact markings are quiet and only appear at committed ground touches',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const draw=vm.runInNewContext(src.slice(src.indexOf('function drawWetTouch('),src.indexOf('function drawGoalPulse('))+';drawWetTouch');
 const ops=[],ctx=Object.fromEntries(['save','beginPath','ellipse','moveTo','lineTo','stroke','restore'].map(k=>[k,(...x)=>ops.push([k,...x])]));
 const touch={kind:'carry',amount:.6,x:30,y:22},p={v:(x,y)=>[x*2,y*2]};
 assert(!draw(ctx,p,null,'дождь',false,true));assert(!draw(ctx,p,touch,'солнце',false,true));
 assert(!draw(ctx,p,touch,'дождь',false,false));assert(!draw(ctx,p,touch,'дождь',true,true));
 assert(!draw(ctx,p,{...touch,kind:'save'},'дождь',false,true));assert.deepEqual(ops,[]);
 assert(draw(ctx,p,touch,'дождь',false,true));
 assert.deepEqual(ops.find(x=>x[0]==='ellipse').slice(0,3),['ellipse',62,46]);assert.equal(ctx.strokeStyle,'#8eb4af');
 assert(!ops.some(x=>x[0]==='lineTo'));ops.length=0;
 assert(draw(ctx,p,{...touch,kind:'tackle'},'гроза',false,true));
 assert.equal(ops.filter(x=>x[0]==='lineTo').length,2);
 assert.match(src,/drawWetTouch\(c,p,s\.touch,R\.m\.weather/);
});

test('Pre-match HUD and scene share the field forecast while the city keeps its own weather',()=>{
 const src=fs.readFileSync('dist/app.js','utf8'),vm=require('node:vm'),s=setup(),element={};
 const read=vm.runInNewContext(src.slice(src.indexOf('function hud('),src.indexOf('\nconst music=',src.indexOf('function hud(')+1))+';hud',{F,s,$:()=>element,cap:x=>x[0].toUpperCase()+x.slice(1)});
 const city=F.forecastWeather(s.day), other=Object.keys(F.weather).find(w=>w!==city);
 read(other);assert.match(element.innerHTML,/data-weather-context="fixture" aria-label="Погода на поле:/);assert(element.innerHTML.includes(F.weather[other].icon));
 assert.equal(s.weather,city);
 read();assert.match(element.innerHTML,/data-weather-context="city" aria-label="Погода в городе:/);assert.equal(s.weather,city);
 assert.match(src,/hud\(weather\);\s*root.innerHTML=openingFrame\(YardPrologue.kickoff\([^\n]+,y,weather,/);
 assert.match(src,/hud\(weather\);\s*const districtScene=YardPrologue.district\([^\n]+,weather,/);
});

test('Checking a release only links to a confirmed newer shell and never mutates career storage',async()=>{
 const root=fs.readFileSync('dist/app.js','utf8'),start=root.indexOf('function releaseFromManifest(');
 const source=root.slice(start,root.indexOf('let installOffer=',start));
 const nodes=Object.fromEntries(['game-update-status','game-update-check','game-update-link','game-release'].map(id=>['#'+id,{isConnected:true,dataset:{release:'0760'}}]));
 let release='0836',fail=false;
 const ctx={AbortController,setTimeout,clearTimeout,URL,window:{location:{href:'https://game.example/?intro=1'}},$:key=>nodes[key],
  fetch:async (url,options)=>{assert.equal(url,'/game-release.txt');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');if(fail)throw Error();return new Response(release+'\n',{headers:{'content-type':'text/plain'}});}};
 const run=require('node:vm').runInNewContext(source+';checkGameRelease',ctx);
 await run();assert.equal(nodes['#game-update-link'].href,'/play-current?intro=1');assert.equal(nodes['#game-update-link'].hidden,false);
 ctx.window.location.href='https://game.example/play-current?intro=1&scene=opening';await run();assert.equal(nodes['#game-update-link'].href,'/play-current?intro=1&scene=opening');
 release='0760';await run();assert.equal(nodes['#game-update-link'].hidden,true);assert.match(nodes['#game-update-status'].textContent,/последняя/);
 for(const invalid of ['0759','<small id="game-release" data-release="9999">','10000000','0836 extra']){
  release=invalid;await run();assert.equal(nodes['#game-update-link'].hidden,true);assert.match(nodes['#game-update-status'].textContent,/не изменились/);
 }
 fail=true;await run();assert.equal(nodes['#game-update-link'].hidden,true);assert.match(nodes['#game-update-status'].textContent,/не изменились/);
 const sw=fs.readFileSync('dist/offline-worker.js','utf8');assert.match(sw,/explicitUpdate \? 9000 : maxOnlineWait/);assert.match(sw,/url.searchParams.get\('update'\)==='1'/);
});

test('Loading the latest game keeps logic inline and fetches art separately, while offline still embeds all three pictures',async()=>{
 const origin='https://game.example',source=fs.readFileSync('dist/offline-worker.js','utf8'),vm=require('node:vm');
 let onFetch,requests=0;
 vm.runInNewContext(source,{URL,self:{location:{origin},addEventListener:(k,f)=>{if(k==='fetch')onFetch=f;}}});
 onFetch({request:{method:'GET',mode:'navigate',url:origin+'/play-current?intro=1'},respondWith:()=>requests++});
 assert.equal(requests,0);
 const worker=await import(new URL('file://'+require('node:path').resolve('dist/server/index.js')));
 const get=path=>worker.default.fetch(new Request(origin+path),{});
 const [direct,canonical]=await Promise.all([get('/play-current?intro=1'),get('/index.html')]);
 assert.equal(direct.status,200);assert.equal(direct.headers.get('cache-control'),'no-store');
 const on=await direct.text(),off=await canonical.text();
 const withoutSmallPortraits=h=>h.replace(/window\.RisingRosterPortraits=\{[^\n]+\};/,'').replace(/window\.RisingDerbyOpeningArt=\{[^\n]+\};\n/,'');
 assert.doesNotMatch(withoutSmallPortraits(on),/data:image\/webp;base64,Ukl/);assert.match(on,/data-release="0836"/);
 assert(Buffer.byteLength(off)-Buffer.byteLength(on)>240000);
 const firstMatch=JSON.parse(on.match(/window\.RisingDerbyOpeningArt=(\{[^\n]+\});/)[1]);
 assert.deepEqual(Object.keys(firstMatch),['surround','yard-turf-compact']);
 assert.deepEqual(Buffer.from(firstMatch['yard-turf-compact'].split(',')[1],'base64'),fs.readFileSync('art/yard-anime/yard-turf-compact.webp'));
 assert.deepEqual(Buffer.from(firstMatch.surround.split(',')[1],'base64'),fs.readFileSync('art/yard-anime/surround-compact.webp'));
 assert(Buffer.byteLength(JSON.stringify(firstMatch))<=59000);
 const artSource=/<script>\s*'use strict';\s*window\.RisingOpeningArt[\s\S]*?<\/script>/;
 const stripArt=h=>withoutSmallPortraits(h).replace(artSource,'').replace(/<script>\s*window\.RisingYardArt=\{[^\n]+\};\s*<\/script>/,'');
 assert.equal(stripArt(on),stripArt(off));
 const urls=[...on.matchAll(/"(\/runtime\/intro-shot-[a-f0-9]{24}\.webp)"/g)].map(m=>m[1]);
 const embedded=[...off.matchAll(/'data:image\/webp;base64,([A-Za-z0-9+/=]+)'/g)].map(m=>m[1]);
 assert.equal(new Set(urls).size,3);assert.equal(embedded.length,3);
 for(let i=0;i<urls.length;i++){
  const r=await get(urls[i]);assert.equal(r.headers.get('content-type'),'image/webp');assert.match(r.headers.get('cache-control'),/immutable/);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),Buffer.from(embedded[i],'base64'));
 }
 const context={window:{RisingOpeningArt:urls[0],RisingOpeningSideline:urls[1],RisingOpeningChoice:urls[2]}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),context);
 assert(context.window.YardPrologue.opening(1000,Story.firstBalls,1,false,'').includes('src="'+urls[1]+'"'));
 const choice=context.window.YardPrologue.opening(1000,Story.firstBalls,2,false,'');
 assert(choice.includes('src="'+urls[2]+'"'));assert.match(choice,/data-story-shot="decision"[^]+Выбери, как достать мяч для тренировки[^]+pickFirstBall:borrow/);
 assert(choice.includes('src="'+urls[1]+'"'));
 assert.equal((await get('/play-current-other')).status,404);
});

test('First launch tells the story before showing ball choices or playing music; skip cancels the cue',async()=>{
 const vm=require('node:vm'),html=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),timers=new Map(),audio=[];
 function node(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],isConnected:true,addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(k)}
 let seq=0, persisted=null, focused=[], release, reject, audioContext, removedMute=0;
 const pause={closest:()=>true,getAttribute:()=> 'pauseOpening',focus:()=>focused.push('pauseOpening')};
 const mute={remove:()=>removedMute++};
 node('#root').querySelector=selector=>selector==='[data-action="pauseOpening"]'?pause:selector==='[data-action="stopOpeningAudio"]'?mute:null;
 const c=vm.createContext({document:{querySelector:node,addEventListener(){},hidden:false,activeElement:pause},structuredClone,addEventListener(){},requestAnimationFrame(){},
  setTimeout(fn,delay){timers.set(++seq,{fn,delay});return seq},clearTimeout(id){timers.delete(id)},localStorage:{getItem(){return persisted},setItem(k,v){persisted=v}},
  AudioContext:class{
   constructor(){this.state='suspended';this.destination={};audioContext=this}
   resume(){return new Promise((ok,no)=>{release=()=>{this.state='running';ok()};reject=no})}
   createBuffer(){return {copyToChannel(){}}}
   createBufferSource(){return {connect(){},disconnect(){},start(...args){audio.push(['start',this.loop,...args])},stop(){audio.push(['stop'])}}}
   createGain(){return {gain:{},connect(){},disconnect(){}}}
  }});
 c.window=c;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const read=()=>node('#root').innerHTML,act=a=>vm.runInContext('act('+JSON.stringify(a)+')',c);
 assert.match(read(),/data-opening-step="0"[^]+Вечер во дворе/);
 assert.match(read(),/data-story-shot="doorway"/);const picture=()=>/src="(data:image\/webp;base64,[^"]+)"/.exec(read())?.[1];const firstPicture=picture();assert(firstPicture);
 assert.doesNotMatch(read(),/yard-welcome-arm|yard-alex-answer|yard-flight|pickFirstBall:/);assert.deepEqual(audio,[]);
 act('replayYardIntro');assert.deepEqual(audio,[]);assert(![...timers.values()].some(t=>t.delay===4600||t.delay===10800));
 assert.match(read(),/Вечер во дворе[^]+Запускаем музыку/);release();await new Promise(setImmediate);
 assert.deepEqual(audio,[['start',false]]);assert.equal(node('#story-audio-status').textContent,'Музыка включена');assert.match(read(),/id="story-audio-status" role="status"/);
 const first=[...timers.values()].find(t=>t.delay===4600);
 assert(first);
 assert.match(read(),/Выключить музыку/);const sameFrame=read();act('stopOpeningAudio');
 assert.deepEqual(audio,[['start',false],['stop']]);
 assert.equal(removedMute,1);assert.equal(read(),sameFrame);
 assert.equal(node('#story-audio-status').textContent,'Музыка выключена');
 focused.length=0;first.fn();assert.deepEqual(focused,['pauseOpening']);assert.match(read(),/data-opening-step="1"[^]+Чужая игра/);assert.match(read(),/id="story-audio-status" role="status">Музыка выключена/);
 assert.match(read(),/data-story-shot="sideline" width="960" height="540"[^]+гасит пас[^]+достань мяч, попробуй три удара и позови друга/);assert.match(read(),/story-opening-dialogue[^]+Игрок у линии[^]+Откройся справа/);assert.notEqual(picture(),firstPicture);assert(Buffer.from(picture().split(',')[1],'base64').length<103000);
 act('pauseOpening');assert.match(read(),/data-opening-step="1"[^]+Чужая игра/);
 assert.doesNotMatch(read(),/Читать самому/);assert.match(read(),/Продолжить со звуком/);
 act('replayYardIntro');assert.match(read(),/data-opening-step="1"[^]+Чужая игра/);
 assert.equal([...timers.values()].some(t=>t.delay===4600),false);assert([...timers.values()].some(t=>t.delay===6200));
 act('skipYardIntro');assert.deepEqual(audio,[['start',false],['stop'],['start',false,0,4.6],['stop']]);assert.equal([...timers.values()].some(t=>t.delay===10800||t.delay===6200),false);
 assert.match(read(),/data-opening-step="2"[^]+Где взять мяч[^]+pickFirstBall:borrow/);
 act('restartOpening');assert.match(read(),/Вечер во дворе/);assert.equal(audio.length,4);
 act('nextOpening');assert.match(read(),/Чужая игра/);assert.equal(audio.length,4);
 act('nextOpening');act('restartOpening');audio.length=0;
 act('replayYardIntro');act('nextOpening');
 assert.match(read(),/data-opening-step="1"[^]+Чужая игра/);
 assert.deepEqual(audio,[['start',false],['stop'],['start',false,0,4.6]]);
 assert.equal([...timers.values()].some(t=>t.delay===4600),false);
 act('nextOpening');assert.deepEqual(audio.at(-1),['stop']);
 act('restartOpening');audio.length=0;
 act('replayYardIntro');act('stopOpeningAudio');act('nextOpening');
 assert.match(read(),/data-opening-step="1"[^]+Музыка выключена/);
 assert.deepEqual(audio,[['start',false],['stop']]);
 act('nextOpening');assert.match(read(),/previousOpening[^]+Назад/);
 act('previousOpening');assert.match(read(),/data-opening-step="1"[^]+Чужая игра/);
 act('previousOpening');assert.match(read(),/data-opening-step="0"[^]+Вечер во дворе/);
 assert.doesNotMatch(read(),/previousOpening/);assert.equal(audio.length,2);
 audioContext.state='suspended';act('replayYardIntro');reject(new Error('sound blocked'));await new Promise(setImmediate);
 assert.match(read(),/Вечер во дворе[^]+Можно продолжить без звука/);assert(![...timers.values()].some(t=>t.delay===4600||t.delay===10800));
 act('yardEffects');assert.doesNotMatch(read(),/data-action="yardEffects"/);assert.equal(vm.runInContext('Presentation.read(s).volume',c),0);
 act('nextOpening');act('nextOpening');
 const scene=/data-action="yardEffects" aria-pressed="false">Звуки тренировки/;
 assert.match(read(),scene);
 act('yardEffects');assert.match(read(),/data-action="yardEffects" aria-pressed="true">Звуки тренировки/);
 assert.equal(vm.runInContext('Story.roadStage(s)',c),'first-ball');assert.equal(audio.length,2);
 act('yardEffects');assert.match(read(),scene);
 act('yardEffects');act('pickFirstBall:borrow');assert.match(read(),/Мяч на один вечер/);act('leaveYardRoute');assert.match(read(),/Три удара до темноты/);
 assert.match(read(),/aria-label="Звуки игры" aria-pressed="true"/);
 assert.equal(vm.runInContext('Presentation.read(s).volume',c),50);assert.equal(audio.length,2);
 const note=require('./dist/music').samples('intro');assert(note.length>22050*10&&note.some(x=>Math.abs(x)>.1));
});

test('Fresh prologue replay ignores earlier preview and career storage, including after reload',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 let storageAccess=0;
 const noStorage={getItem(){storageAccess++;throw Error('not available')},setItem(){storageAccess++;throw Error('not writable')}};
 function launch(){
  const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
  const c=vm.createContext({document:{querySelector:node,addEventListener(){}},location:{search:'?intro=1&scene=opening',pathname:'/play-current'},sessionStorage:noStorage,localStorage:noStorage,structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return {read:()=>node('#root').innerHTML,run:code=>vm.runInContext(code,c)};
 }
 const first=launch();assert.match(first.read(),/Вечер во дворе/);
 first.run("act('skipYardIntro');act('pickFirstBall:buy')");
 assert.match(first.read(),/Теперь мяч свой/);assert.equal(first.run('s.coins'),965);
 const reopened=launch();assert.match(reopened.read(),/Вечер во дворе/);assert.equal(reopened.run('s.coins'),1000);
 assert.equal(storageAccess,0);
});

test('Opening sound status follows the playback engine and ignores stale resume',async()=>{
 const {makeController}=require('./dist/music'),reports=[];
 const opts={gesture:true,onPlayback:x=>reports.push(x)};
 makeController(null).sync('intro',25,opts);assert.deepEqual(reports,['unavailable']);
 class BlockedAudio {constructor(){this.state='suspended'} resume(){return Promise.reject(Error('not allowed'))}}
 makeController(BlockedAudio).sync('intro',25,opts);await Promise.resolve();
 assert.deepEqual(reports,['unavailable','unavailable']);
 let release;
 class SlowAudio {constructor(){this.state='suspended'} resume(){return new Promise(resolve=>{release=()=>{this.state='running';resolve()}})}}
 const slow=makeController(SlowAudio);slow.sync('intro',25,opts);slow.sync(null,0);release();await Promise.resolve();
 assert.deepEqual(reports,['unavailable','unavailable']);
});


test('A hero name can be chosen before the ball, keeps the same player ID, and is safe in story markup',()=>{
 const s=Story.beginRoad(setup()),known=Story.hero(s);
 assert.equal(Story.heroAlias(s),null);
 assert.equal(Story.normalizeHeroName('  Лев  Сталь '),'Лев Сталь');
 for(const bad of ['','-x','<img>','x&y','x"y','x\nq','a'.repeat(25),'abc\u202ex'])assert.equal(Story.normalizeHeroName(bad),null);
 assert(Story.nameHero(s,'Лев Сталь'));
 assert.equal(Story.hero(s),known);assert.equal(known.id,'P09');
 assert.equal(Story.hero(s).name,'Лев Сталь');
 assert.equal(Story.heroCopy(s,'Алекс выбрал. Первый мяч Алекса. Александр остаётся.'),'Лев Сталь выбрал. Первый мяч игрока «Лев Сталь». Александр остаётся.');
 const restored=JSON.parse(JSON.stringify(s));
 assert.equal(Story.heroAlias(restored),'Лев Сталь');assert(Story.pickFirstBall(restored,'borrow'));assert.match(restored.logs[0],/Лев Сталь обещает/);
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 assert.match(c.window.YardPrologue.opening(1000,Story.firstBalls,2,false,'',0,'Лев Сталь'),/Как тебя зовут[^]+value="Лев Сталь"[^]+pickFirstBall:borrow/);
 assert.doesNotMatch(c.window.YardPrologue.opening(1000,Story.firstBalls,0,false,''),/hero-name-form|Алекс/);
 restored.pendingMatch={};assert.equal(Story.nameHero(restored,'Рэй'),false);
});

test('The prologue renders audio failure visibly while the manual controls remain',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.opening(1000,Story.firstBalls,0,true,'unavailable');
 assert.match(html,/id="story-audio-status" role="status">Браузер не запустил музыку/);
 assert.match(html,/data-action="nextOpening"/);assert.match(html,/data-action="skipYardIntro"/);
 assert.doesNotMatch(html,/data-action="stopOpeningAudio"/);
});

test('Solo replay restarts animation and its sound without repeating, saving or charging a shot',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),clones=[],cues=[];
 const svg={cloneNode(deep){assert.equal(deep,true);return {sameShot:true}},replaceWith(node){clones.push(node)}};
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},
   querySelector(sel){return sel.includes('.yard-art')?svg:null},focus(){}});return nodes.get(k)};
 let writes=0,raw=null,reduce=false;
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},
  setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:reduce}),localStorage:{getItem:()=>raw,setItem(k,v){raw=v;writes++}}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const read=()=>node('#root').innerHTML;const run=code=>vm.runInContext(code,c);
 c.Presentation.yardShotSound=(volume,result,valid,short)=>{
  cues.push(['start',volume,result.hit,short]);
  const id=cues.length;
  return ()=>cues.push(['cancel',id]);
 };
 run("act('skipYardIntro');act('yardEffects');act('pickFirstBall:borrow');act('leaveYardRoute')");assert.doesNotMatch(read(),/data-action="replayYardShot"/);
 run("act('roadAim:'+Story.soloTargets[0]);act('roadKick')");assert.match(read(),/data-action="replayYardShot"/);
 const prior={raw,writes,progress:run('s.campaign.solo.goals')};assert.equal(prior.progress,1);
 run("act('replayYardShot');act('replayYardShot')");assert.equal(clones.length,2);
 assert.deepEqual(cues,[['start',50,true,false],['cancel',1],['start',50,true,false],['cancel',3],['start',50,true,false]]);
 assert.deepEqual({raw,writes,progress:run('s.campaign.solo.goals')},prior);
 reduce=true;run("act('replayYardShot')");assert.equal(clones.length,2);assert.equal(cues.length,5);
 reduce=false;run("act('roadAim:'+Story.soloTargets[1]);act('replayYardShot')");
 assert.equal(clones.length,2);assert.doesNotMatch(read(),/data-action="replayYardShot"/);
});

test('Practice sound follows the kick and net and stays silent on mute, misses and abandoned beats',()=>{
 const P=require('./dist/presentation'),played=[],queued=[],cleared=[];
 let visible=true,unlocks=0;
 const deps=[(fn,ms)=>{queued.push({fn,ms});return queued.length-1},id=>cleared.push(id),(...x)=>played.push(x),()=>{unlocks++;return true}];
 P.yardShotSound(0,{hit:true},()=>visible,false,...deps);assert.equal(unlocks,0);
 const stop=P.yardShotSound(50,{hit:true},()=>visible,false,...deps);
 assert.deepEqual(queued.map(q=>q.ms),[205,760]);queued[0].fn();
 visible=false;queued[1].fn();stop();visible=true;queued[1].fn();
 assert.deepEqual(played,[['shot',50]]);assert.deepEqual(cleared,[0,1]);
 P.yardShotSound(50,{hit:false},()=>visible,false,...deps);
 assert.deepEqual(queued.map(q=>q.ms),[205,760,205]);queued[2].fn();
 P.yardShotSound(25,{hit:true},()=>visible,true,...deps);
 assert.deepEqual(played,[['shot',50],['shot',50],['net',25]]);
});

test('The second opening image waits for the first, honors Data Saver and retains a fallback frame',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/app.js','utf8');
 const fn=src.slice(src.indexOf('const warmedOpeningArt='),src.indexOf('function showOpening('));
 const sideline='/runtime/intro-shot-0123456789abcdef01234567.webp',doorway='/runtime/intro-shot-0123456789abcdef01234568.webp';
 let listener,saveData=false;const loads=[];
 const first={complete:false,isConnected:true,addEventListener(type,fn){assert.equal(type,'load');listener=fn}};
 class Image {set src(url){loads.push({url,priority:this.fetchPriority})}addEventListener(){}}
 const decision='/runtime/intro-shot-0123456789abcdef01234569.webp';
 const c={window:{Image,RisingOpeningSideline:sideline,RisingOpeningArt:doorway,RisingOpeningChoice:decision},root:{querySelector:()=>first},navigator:{connection:{get saveData(){return saveData}}}};
 const warm=vm.runInNewContext(fn+';warmOpeningArt',c);
 warm();assert.equal(loads.length,0);saveData=true;listener();assert.equal(loads.length,0);saveData=false;
 first.isConnected=false;listener();assert.equal(loads.length,0);
 first.isConnected=true;first.complete=true;first.naturalWidth=960;warm();warm();
 assert.deepEqual(loads,[{url:sideline,priority:'low'}]);
 first.dataset={storyShot:'sideline'};warm();warm();
 assert.deepEqual(loads,[{url:sideline,priority:'low'},{url:decision,priority:'low'}]);
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.opening(1000,Story.firstBalls,1,false,'');
 assert.match(html,/story-opening-backfill[^]+data-story-shot="sideline"/);
 assert(html.includes('src="'+doorway+'"')&&html.includes('src="'+sideline+'"'));
});

test('The first friend card predicts the actual capped change before committing the story choice',()=>{
 const vm=require('node:vm'),c={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [id,stat,label] of [['ren','bond','Связь с командой'],['leo','conf','Уверенность']]){
  const s=Story.beginRoad(setup()),p=s.p.find(p=>p.id==='P09');
  Story.pickFirstBall(s,'borrow');for(const aim of Story.soloTargets)Story.soloShot(s,aim);
  p[stat]=98;const before=JSON.stringify(s),plan=Story.invitePreview(s,id);
  assert.equal(JSON.stringify(s),before);
  assert.deepEqual(plan.changes,[{key:stat,label,before:98,after:100,delta:2}]);
  const html=c.window.YardPrologue.drill(3,null,null,Story.soloLabels,null,Story.invites,true,'',null,'borrow',Story.soloTargets,0,{[id]:plan});
  assert.match(html,new RegExp('id="yard-friend-'+id+'">'+label+' \\+2'));
  assert(Story.inviteRoad(s,id));assert.equal(p[stat],100);assert.equal(Story.pairScene(s).title,plan.training);
  assert.equal(Story.invitePreview(s,id),null);assert.equal(Story.inviteRoad(s,id),false);
 }
 const s=Story.beginRoad(setup());assert.equal(Story.invitePreview(s,'ren'),null);
});

test('Helping before the first pass shows clamped real effects and saves the exact receipt',()=>{
 const s=Story.beginRoad(setup()),p=s.p.find(q=>q.id==='P09');
 Story.pickFirstBall(s,'borrow');for(const aim of Story.soloTargets)Story.soloShot(s,aim);
 assert(Story.inviteRoad(s,'ren'));
 p.social={P10:{...F.bond(p,'P10'),trust:98}};
 s.links[F.pairKey('P09','P10')]=6;
 const before=JSON.stringify(s),q=Story.friendPrep(s);
 assert.deepEqual(q.delta,{friend:{trust:2,link:0},together:{trust:2,link:0}});assert.equal(JSON.stringify(s),before);
 assert(Story.helpFriend(s,'friend'));
 const restored=JSON.parse(JSON.stringify(s));
 assert.deepEqual(Story.friendPrep(restored).applied,{trust:2,link:0});
 assert.equal(F.bond(p,'P10').trust,100);assert.equal(s.links[F.pairKey('P09','P10')],6);
 assert(!Story.helpFriend(restored,'together'));
 delete restored.campaign.solo.help.delta;
 assert.match(Story.friendPrep(restored).receipt,/Спасибо/);assert.equal(Story.friendPrep(restored).applied,null);
});

test('Before the yard kickoff Alex can change his role without changing captain, guest or coins',()=>{
 const s=Story.beginRoad(setup());
 Story.pickFirstBall(s,'borrow');for(const aim of Story.soloTargets)Story.soloShot(s,aim);
 assert(Story.inviteRoad(s,'ren'));
 for(const aim of ['feet','right','shot'])assert(Story.pairChoice(s,aim).ok);
 assert(Story.pickYard(s,'recruit','dan'));assert(Story.pickYard(s,'captain','dan'));
 assert(Story.pickYard(s,'role','forward'));assert(Story.canReviseYardRole(s));
 const take=()=>({friend:s.campaign.solo.invite,coins:s.coins,c:s.campaign.yardSettings.captain,r:s.campaign.yardSettings.recruit});
 const stable=take();assert(Story.reviseYardRole(s));assert.deepEqual(take(),stable);assert.equal(Story.roadStage(s),'yard-role');
 assert(!Story.reviseYardRole(s));assert(Story.pickYard(s,'role','midfield'));
 const m=F.match(s,rows,22);assert(Story.applyYardSetup(s,m));
 assert.equal(F.get(m,'P09').role,'MF');assert.equal(F.get(m,'P08').role,'FW');assert.equal(m.captain,'P02');
 s.pendingMatch={fixture:'yard'};assert(!Story.reviseYardRole(s));assert.equal(s.campaign.yardSettings.role,'midfield');
});

test('A won semifinal opens the Harbor final, not the group overpass, and does not start a turn',()=>{
 const s=setup();s.campaign={version:1,route:'open',results:{yard:{matchId:'yard',score:[0,0]}},district:{version:1,group:[],knockout:[],state:'group'}};
 for(let i=1;i<=3;i++)assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-G'+i,phase:'FINISHED',matchId:'final-group-'+i,score:[2,0]}));
 assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-SF',phase:'FINISHED',matchId:'final-semi',score:[1,0]}));
 const f=Story.roadFixture(s,'street');assert.equal(f.districtKey,'D-F');assert.equal(f.rival,'Северная гавань');assert.equal(f.knockout,true);
 const keys=['harbor-final-touchline','harbor-a','harbor-b','district-port','ready','theo','rival-a','rival-b'];
 const env={window:{RisingYardArt:Object.fromEntries(keys.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const before=JSON.stringify(s);
 const render=()=>env.window.YardPrologue.district(f,9,false,'дождь',true,null,null,false,{name:'Контратака'});
 const html=render();
 assert.match(html,/data-yard-painted-weather="rain"[^]+yard-anime-harbor-final-touchline[^]+data-district-landmark="harbor"[^]+data-district-demo="counter"[^]+Северный порт[^]+Северная гавань/);
 assert.match(html,/data-yard-anime-image="harbor-a"[^]+data-yard-anime-image="harbor-b"/);
 assert.doesNotMatch(html,/yard-anime-district-port|data-yard-anime-image="rival-[ab]"/);
 assert.match(html,/При ничьей решит серия пенальти/);assert.equal(JSON.stringify(s),before);
 delete env.window.RisingYardArt['harbor-final-touchline'];
 assert.match(render(),/data-district-landmark="harbor"/);assert.doesNotMatch(render(),/yard-anime-district-port/);
});

test('District shot-distance hint follows the exact live shooting threshold before and after switching ends',()=>{
 const s=setup(),g=Turn.create(Squad.dress(s,F.match(s,rows,23)));g.m.storyFixture='street';g.phase='choose';g.restart=null;
 const p=g.m.players.find(o=>o.team===0&&o.role==='MF');g.m.owner=p.id;g.m.control=p.id;p.y=34;
 const nominal=[{x:0,needed:63},{x:62,needed:1},{x:63,needed:null}];
 const read=()=>Turn.attackDistance(g);
 for(const [half,cases] of [[1,nominal],[2,nominal.map(({x,needed})=>({x:105-x,needed}))]]){
  g.m.half=half;
  for(const {x,needed} of cases){p.x=x;g.m.ball.x=x;g.m.ball.y=34;
   const before=JSON.stringify(g);
   assert.equal(read()?.needed??null,needed);
   assert.equal(Turn.opts(g).some(o=>o.id==='shot'),needed===null);
   assert.equal(JSON.stringify(g),before);
  }
 }
 g.restart={kind:'free'};assert.equal(read(),null);g.restart=null;g.phase='show';assert.equal(read(),null);
 assert.match(fs.readFileSync('dist/turnview.js','utf8'),/m.storyFixture==='street'\?T.attackDistance\(g\):null/);
});

test('District goal order puts legal reachable receiving spots forward without choosing a pass',()=>{
 const g=Turn.create(F.match(setup(),rows,192));g.m.storyFixture='street';g.restart=null;
 const active=Turn.active(g);Object.assign(active,{x:54,y:34});
 const normal=Turn.receiverChoices(g);
 for(const [half,goal] of [[1,105],[2,0]]){
  g.m.half=half;if(half===2){for(const p of g.m.players)p.x=105-p.x;g.m.ball.x=105-g.m.ball.x;}
  const state=JSON.stringify(g),ranked=Turn.receiverChoices(g,null,false,'goal');
  const score=x=>x.goalMetres??Infinity;
  assert(ranked.filter(x=>Number.isFinite(score(x))).length>=2);
  assert.deepEqual(normal.map(x=>x.id).sort(),ranked.map(x=>x.id).sort());
  assert(ranked.every((x,i)=>i===0||score(ranked[i-1])<=score(x)));
  for(const r of ranked){
   const b=F.get(g.m,r.id),pos=r.best?.landing??b;
   if(!r.best||r.best.offside||r.best.returnFlag)assert.equal(r.goalMetres,null);
   else{assert(Turn.canAffordAction(g,r.best));assert.equal(r.goalMetres,Math.hypot(pos.x-goal,pos.y-34));}
  }
  for(const r of Turn.receiverChoices(g,null,true,'goal'))assert(r.open&&Number.isFinite(r.goalMetres));
  assert.equal(JSON.stringify(g),state);
 }
});

test('Harbor post-match art follows the verified Cup receipt on both scorelines and does not show after choosing equipment',()=>{
 const c={window:{RisingYardArt:{'harbor-cup-result':'/runtime/yard-art-1234567890abcdef12345678.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [result,score,penalties,words] of [['champion',[2,1],null,/Двор взял Кубок/],['runner-up',[1,1],[3,4],/Кубок ушёл сопернику/]]){
  const s=setup();s.campaign={version:1,route:'open',results:{yard:{matchId:'yard',score:[0,0]}},district:{version:1,group:[],knockout:[],state:'group'}};
  for(let i=1;i<=3;i++)assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-G'+i,phase:'FINISHED',matchId:'debrief-group-'+i,score:[2,0]}));
  assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-SF',phase:'FINISHED',matchId:'debrief-semi',score:[1,0]}));
  assert(Story.recordRoad(s,{storyFixture:'street',storyDistrictKey:'D-F',phase:'FINISHED',matchId:'debrief-final',score,penalties}));
  const q=Story.districtFinish(s);assert.equal(q.kind,result);
  const render=(choice,receipt=q)=>c.window.YardPrologue.cityEntry(Story.cityRoutes,1000,choice,null,false,result,false,receipt,true);
  const html=render(null);assert(html.includes('data-city-illustration="harbor-'+result+'"'));
  assert.match(html,/data-yard-anime-image="harbor-cup-result"[^]+openDistrictReport:debrief-final/);
  assert.match(html,words);assert(html.includes(score.join(':')));
  if(penalties){assert(html.includes('пен. '+penalties.join(':')));assert.doesNotMatch(html,/Двор взял Кубок/);}
  assert.doesNotMatch(render('borrow'),/data-yard-anime-image="harbor-cup-result"/);
  assert.doesNotMatch(render(null,null),/data-yard-anime-image="harbor-cup-result"/);
 }
});

test('Northern Harbor shootout paints only behind the real shot and keeps visual access modes',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function seriesStage('),source.indexOf('function seriesPanel('))+source.slice(source.indexOf('function buttonText('),source.indexOf('function button(')),ctx);
 const match={storyFixture:'street',storyDistrictKey:'D-F',arena:'port'};
 const g={m:match,phase:'shoot',shoot:{entries:[]}},assets={'harbor-penalty-end':'/runtime/yard-art-1234567890abcdef12345678.webp'};
 const before=JSON.stringify(g);
 const render=(p={},a=assets)=>ctx.seriesStage(g,p,a);
 assert.match(render(),/series-harbor-backdrop[^]+Ворота · вид со стороны бьющего/);
 assert.doesNotMatch(render(),/series-flight|◇ Вратарь/);assert.equal(JSON.stringify(g),before);
 g.shoot.entries.push({lane:2,keeperLane:1,goal:false,name:'Тео'});
 assert.match(render(),/Тео · Без гола[^]+series-flight[^]+147 51/);
 for(const p of [{contrast:true},{lite:true}])assert.doesNotMatch(render(p),/series-harbor-backdrop/);
 assert.doesNotMatch(render({}, {'harbor-penalty-end':'https://elsewhere.invalid/pixel.webp'}),/series-harbor-backdrop/);
 g.phase='end';assert.match(render(),/series-harbor-backdrop/);
 g.m={...match,storyDistrictKey:'D-SF'};assert.doesNotMatch(render(),/series-harbor-backdrop/);
});


test('The full Cup can be played with legal commands and resume the final on penalties without duplicate settlement',()=>{
 const T=Turn,S=Story,Sq=Squad;
const opt={short:true,groundRoll:1,weatherFair:1,windFlight:1,experienceCurve:1,experienceTwoRules:1,experienceThreeRules:1,focusCurve:1,willCurve:1,controlCurve:1,rhythmTwoRules:1,rhythmThreeRules:1,balanceTwoRules:1,afterPassRules:1,willThreeRules:1,defensiveHandoffRules:2,retreatRules:1,shadowRules:1,laneReadRules:1};
function boot(s,f,seed){
 const m=F.match({...s,weather:F.forecastWeather(s.day,f.arena) },L.opponentRows(rows,L.club(f.club)),seed); m.arena=f.arena;Sq.dress(s,m,s.formation,false);m.starter=m.control;
 Object.assign(m,{storyFixture:f.id,storyDistrictKey:f.districtKey,storyDistrictKnockout:!!f.knockout,homeName:'Двор Рэя',opponentName:f.rival,venue:f.place,surface:f.arena,rivalPlan:f.tactics});
 S.applyYardSetup(s,m);return T.create(m,opt);
}
function choose(g){
 let opts=T.opts(g),pick;
 const a=T.active(g),o=T.own(g),goal={x:g.m.half===1?105:0,y:34},d=(p)=>F.dist(p,goal);
 if(o.team!==0){const n=g.m.players.filter(x=>x.team===0&&!x.sentOff).sort((a,b)=>F.dist(a,o)-F.dist(b,o))[0];if(n)T.target(g,n.id);opts=T.opts(g);return opts.filter(x=>!x.tired).sort((a,b)=>rank(b)-rank(a))[0];}
 function rank(x){return (['tackle','save'].includes(x.id)?5:['close','read-short','cover','shadow','resumeAway'].includes(x.id)?3:1)+x.p}
 if(!g.restart){pick=opts.filter(x=>['shot','dragon','header','phoenix'].includes(x.id)&&!x.tired).sort((a,b)=>b.p-a.p)[0];if(pick&&pick.p>=.24)return pick;}
 const bids=[];const w=goal.x===105?1:-1;
 const eligible=x=>!x.tired&&!x.offside&&!x.returnFlag;
 for(const r of T.receiverChoices(g,null,false,'goal'))for(const p of r.options){
  if(!eligible(p)||!T.canAffordAction(g,p)||p.combo)continue;
  const dest=p.landing??F.get(g.m,p.to),after=d(dest);
  bids.push({id:p.id,to:r.id,score:(d(a)-after)*p.p+(after<=42?12*p.p:0)-12*(1-p.p)});
 }
 if(!g.restart)for(const y of [-12,-6,0,6,12]){
  if(!T.plan(g,a.x+13*w,a.y+y))continue;
  const run=T.opts(g).find(q=>q.id==='run'&&eligible(q));if(!run)continue;
  const after=d(run.dst);bids.push({id:'run',point:[a.x+13*w,a.y+y],score:(d(a)-after)*run.p+(after<=42?12*run.p:0)-12*(1-run.p)});
 }
 T.clearPlan(g);
 for(const q of bids.sort((a,b)=>b.score-a.score)){
  if(q.to){if(!T.target(g,q.to))continue;}else if(!T.plan(g,...q.point))continue;
  const x=T.opts(g).find(p=>p.id===q.id&&eligible(p));if(x)return x;
 }
 return opts.find(eligible);
}
function play(g,reopen=null){
 for(let i=0;i<60&&g.phase!=='end';i++){
  if(g.phase==='half'){if(!T.half(g))throw Error('half');continue;}
  if(g.phase==='shoot'&&reopen){g=reopen(g);reopen=null;}
  if(g.phase==='shoot'){let r=T.kickout(g,g.serial,(g.shoot.entries.length*7+2)%3);if(!r)throw Error('kick');continue;}
  const op=choose(g);if(!op)throw Error('no op '+g.phase);
  const f=T.commit(g,g.serial,op.id,op.to??'');if(!f)throw Error('bad '+op.id);
 if(!T.complete(g))throw Error('complete');
 }
 if(g.phase!=='end')throw Error('not finished');
 return g;
}
function startCareer(){const s=S.beginRoad(F.newCareer(rows));S.pickFirstBall(s,'borrow');for(const a of S.soloTargets)S.soloShot(s,a);S.inviteRoad(s,'ren');for(const a of ['feet','right','shot'])S.pairChoice(s,a);
 for(const [k,a] of [['recruit','dan'],['captain','ren'],['role','forward']])S.pickYard(s,k,a);
 const g=boot(s,S.roadFixture(s,'yard'),6284);play(g);S.recordRoad(s,g.m);if(!S.chooseRoad(s,'open'))throw Error('open');return s}

 let career=startCareer(),checks=0;
 for(const [key,seed] of [['D-G1',16],['D-G2',2],['D-G3',3],['D-SF',1],['D-F',4]]){
  const fixture=S.roadFixture(career,'street');assert.equal(fixture.districtKey,key);
  let game=boot(career,fixture,seed);assert(MatchSave.begin(career,game,'short'));
  game=play(game,key==='D-F'?g=>{
   assert.deepEqual(g.m.score,[0,0]);assert.equal(g.shoot.entries.length,0);
   assert(T.kickout(g,g.serial,2));assert(MatchSave.update(career,g));
   const expected=structuredClone(g);
   career=JSON.parse(JSON.stringify(career));
   const current=MatchSave.read(career).g;
   assert.deepEqual(current,expected);assert.equal(current.shoot.entries.length,1);
   assert(!T.kickout(current,current.serial-1,2));checks++;return current;
  }:null);
  assert.equal(game.round,6);assert.equal(game.m.phase,'FINISHED');
  assert.equal(MatchSave.settle(career,game,m=>S.recordRoad(career,m)?1:0),1);
  assert.equal(MatchSave.settle(career,game,()=>assert.fail('duplicate settlement')),1);
  assert(MatchSave.clear(career,game.m.matchId));
 }
 assert.equal(checks,1);const finish=S.districtFinish(career);assert.equal(finish.opponent,'Северная гавань');
 assert.deepEqual(finish.score,[0,0]);assert.equal(finish.kind,finish.penalties[0]>finish.penalties[1]?'champion':'runner-up');
 assert.equal(career.campaign.district.group.length,3);assert.equal(career.campaign.district.knockout.length,2);
 const vm=require('node:vm'),ctx={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const render=role=>ctx.window.YardPrologue.district({districtKey:'D-G1',arena:'port',title:'Тур',place:'Поле',rival:'Мостовая'},0,false,'солнце',false,null,null,false,null,null,null,role);
 assert.match(render('forward'),/district-first-tip[^]+Дракон/);
 assert.match(render('midfield'),/district-first-tip[^]+К воротам/);
 assert.doesNotMatch(render(null),/district-first-tip/);
});

test('A ready Dragon Shot stays beside the standard shot in the compact Cup dock only',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const split=vm.runInNewContext(source.slice(source.indexOf('function splitQuickActions('),source.indexOf('function pageOptions('))+';splitQuickActions;');
 const ids=items=>Array.from(items,x=>x.id);
 const list=['run','pass','loft','shot','dragon','hold','cross'].map(id=>({id,super:id==='dragon'}));
 const before=JSON.stringify(list),[quick,more]=split(list,list[1],true);
 assert.deepEqual(ids(quick),['run','pass','shot','dragon']);assert.deepEqual(ids(more),['loft','hold','cross']);
 assert.equal(JSON.stringify(list),before);assert.equal(new Set([...quick,...more]).size,list.length);
 assert.deepEqual(ids(split(list,list[1],false)[0]),['run','pass','shot','hold']);
 for(const id of ['shot','dragon'])assert(!ids(split(list.map(x=>x.id===id?{...x,tired:true}:x),null,true)[0]).includes('dragon'));
 const noShot=list.filter(x=>x.id!=='shot');
 assert(!ids(split(noShot,null,true)[0]).includes('dragon'));
});

test('Shootout lists only a mathematically decisive next kick, including sudden death, without rolling',()=>{
 const m=F.match(setup(),rows,235);m.storyDistrictKnockout=true;
 const g=Turn.create(m,{short:true});g.phase='show';g.round=6;assert(Turn.complete(g));
 const set=(team,counts,goals)=>Object.assign(g.shoot,{team,counts,goals});
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8'),ctx={T:Turn,matchIcon:()=>''};
 vm.runInNewContext(source.slice(source.indexOf('function seriesPanel('),source.indexOf('function possessionLabel(')),ctx);
 const testStake=(team,counts,goals,stake)=>{
  set(team,counts,goals);const before=JSON.stringify(g);
  assert.equal(Turn.seriesStake(g),stake);
  const html=ctx.seriesPanel(g,false,false);
  if(stake)assert(html.includes('data-stake="'+stake+'"'));else assert.doesNotMatch(html,/data-stake=/);
  assert.equal([...html.matchAll(/data-turn="series:\d+:[012]"/g)].length,3);
  assert.equal(JSON.stringify(g),before);
 };
 testStake(0,[0,0],[0,0],null);
 testStake(0,[4,4],[3,2],'our-goal-wins');
 testStake(0,[4,4],[2,3],'our-miss-loses');
 testStake(1,[5,4],[4,3],'our-save-wins');
 testStake(1,[5,4],[3,3],'their-goal-wins');
 testStake(0,[5,5],[4,4],null);
 testStake(1,[6,5],[5,4],'our-save-wins');
 testStake(1,[6,5],[4,4],'their-goal-wins');
 g.phase='end';assert.equal(Turn.seriesStake(g),null);
});

test('Harbor keeper art animates the recorded direction and keeps old penalty saves honest',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function seriesStage('),source.indexOf('function seriesPanel('))+source.slice(source.indexOf('function buttonText('),source.indexOf('function button(')),ctx);
 const pairs=['harbor-penalty-end','harbor-keeper-ray-ready','harbor-keeper-ray-dive','harbor-keeper-nord-ready','harbor-keeper-nord-dive'];
 const art=Object.fromEntries(pairs.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']));
 const g={m:{storyFixture:'street',storyDistrictKey:'D-F',arena:'port'},phase:'shoot',shoot:{team:0,entries:[]}};
 const render=(p={})=>ctx.seriesStage(g,p,art);
 assert.match(render(),/data-series-keeper="nord"/);assert.doesNotMatch(render(),/series-keeper-dive/);
 g.shoot.entries.push({team:1,keeperLane:2,lane:1,goal:false,name:'Макс'});g.shoot.team=0;
 assert.match(render(),/data-series-keeper="ray" class="series-keeper-dive series-keeper-right"[^]+translate\(200 0\) scale\(-1 1\)/);
 const state=JSON.stringify(g);assert.doesNotMatch(render({lite:true}),/data-series-keeper=/);
 const stage={hidden:true,dataset:{},writes:0,set innerHTML(_){this.writes++}};ctx.window={RisingYardArt:art};
 const host={querySelector:()=>stage};ctx.syncSeriesStage(host,g,false,false,{});ctx.syncSeriesStage(host,g,false,true,{});
 assert.equal(stage.writes,1);assert.equal(stage.dataset.reduced,'true');assert.equal(JSON.stringify(g),state);
 delete g.shoot.entries[0].keeperLane;
 assert.doesNotMatch(render(),/data-series-keeper=|series-keeper-dive/);
});

test('The chosen hero name follows the scout receipt, academy handoff and first city lineup',()=>{
 const vm=require('node:vm'),ctx={window:{}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const u=ctx.window.YardPrologue,name='Лев <Сталь>';
 const district={districtKey:'D-G2',arena:'garden',place:'Сад',title:'Тур 2',rival:'Фонари'};
 const next=u.district(district,1,false,'солнце',false,null,null,false,null,null,{minute:45,event:0},'forward',name);
 assert.match(next,/Лев &lt;Сталь&gt;: точный пас на 45′/);assert.match(next,/Показать пас · 45′/);
 const entry=(route,f,ready,role,hero=name)=>u.cityEntry(Story.cityRoutes,1000,route,f,ready,'trial',false,
  {kind:'trial',score:[0,0],penalties:null,opponent:'Городская академия',matchId:'name-tryout'},false,false,null,null,null,role,'',hero);
 assert.match(entry(null,null,false,null),/Лев &lt;Сталь&gt;, тренер передал тебе заявку/);
 const fixture={round:1,opponent:{name:'Метро Старз'},venue:'Аврора'};
 assert.match(entry('borrow',fixture,true,{city:'Нападение'}),/Лев &lt;Сталь&gt; · текущая позиция: <b>Нападение<\/b>/);
 assert.match(entry('borrow',fixture,true,{city:null}),/Лев &lt;Сталь&gt; не в стартовом составе/);
 assert.doesNotMatch(next,/Лев <Сталь>/);
});

test('City coach assignment and position control both keep the written hero name and stable player IDs',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/app.js','utf8');
 const s=setup();assert(Story.nameHero(s,'Лев Сталь'));let ask={want:false,available:true},grade={played:true,useful:false,trained:false,role:'MF',name:'Передачи'},slot={kind:'starting'};
 const reportStart=src.indexOf('const reportEscape='),reportCode=src.slice(reportStart,src.indexOf('\n',reportStart));
 const controls=src.slice(src.indexOf('function cityRoleControls('),src.indexOf('function career('));
 const c={s,Story:{heroAlias:Story.heroAlias,cityTrialProgress:()=>grade,cityRoleMilestones:()=>null,cityRoleObjective:()=>({label:'Точный пас',role:'MF'})},
  Squad:{cityLineupOption:()=>ask,matchPlan:()=>({slots:[{id:'P09',role:'FW'}]}),approvedLineupTrial:(_,id)=>{assert.equal(id,'P09');return slot}},
  MatchSave,positionNames:{FW:'Нападение',MF:'Полузащита'},btn:(a,t)=>'<button data-action="'+a+'">'+t+'</button>'};
 vm.runInNewContext(reportCode+'\n'+controls,c);
 assert.match(c.cityRoleControls(),/cityLineupRole:midfield[^]+Лев Сталь в центр · Тео вперёд/);
 ask={want:true,available:true};assert.match(c.cityRoleControls(),/Лев Сталь в центре, Тео впереди[^]+Вернуть обычные позиции/);
 assert.match(c.cityTrialCard(),/Лев Сталь сейчас на другой позиции: Нападение/);
 grade={...grade,ready:true,useful:true,trained:true};
 assert.match(c.cityTrialCard(),/Лев Сталь в стартовом составе/);
 slot={kind:'compare'};assert.match(c.cityTrialCard(),/Рекомендация тренера: Лев Сталь[^]+Сравнить с игроком основы/);
 c.Story.heroAlias=()=>'<тест>';assert.match(c.cityRoleControls(),/&lt;тест&gt;/);assert.doesNotMatch(c.cityTrialCard(),/<тест>/);
 s.pendingMatch={version:1,kind:'short',g:{m:{matchId:'name',players:[]},phase:'choose',serial:1,round:0}};
 assert.equal(c.cityRoleControls(),'');
});

test('Online lobby offers direct resume only for one actionable match in the current account',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),part=src.slice(src.indexOf(' async function accountRooms()'),src.indexOf(" $('rooms-refresh').onclick"));
 const make=()=>({hidden:false,disabled:false,textContent:'',onclick:null,classList:{toggle(){}},append(){},replaceChildren(){}});
 const nodes=Object.fromEntries(['rooms-refresh','rooms-status','rooms-direct','signin','account-rooms','account-list'].map(k=>[k,make()]));
 const one={id:'1'.repeat(24),score:[0,0],turn:0,joined:true,done:false,yourTurn:true},two={...one,id:'2'.repeat(24)};
 let payload={signedIn:true,rooms:[{...two,done:true},one]},fail=false,calls=0;
 const ctx={seat:null,roomsRequest:0,signedIn:false,$:k=>nodes[k],terminal:false,v:null,keep(){},render(){},refresh(){calls++},displayedTurn:x=>x+1,document:{createElement:make},fetch:async()=>({ok:!fail,json:async()=>payload})};
 require('node:vm').runInNewContext(part+';this.refreshList=accountRooms;',ctx);
 await ctx.refreshList();assert.equal(nodes['rooms-direct'].hidden,false);assert.equal(calls,0);
 const old=nodes['rooms-direct'].onclick;
 payload={signedIn:true,rooms:[one,two]};await ctx.refreshList();assert.equal(nodes['rooms-direct'].hidden,true);assert.match(nodes['rooms-status'].textContent,/нескольких/);
 old();assert.equal(calls,0);assert.equal(ctx.seat,null);
 payload={signedIn:false,rooms:[one]};await ctx.refreshList();assert(nodes['rooms-direct'].hidden);assert(nodes['account-rooms'].hidden);assert.match(nodes['rooms-status'].textContent,/тот же аккаунт/);
 payload={signedIn:true,rooms:[one]};await ctx.refreshList();let prior=nodes['rooms-direct'].onclick;
 fail=true;await ctx.refreshList();assert(nodes['rooms-direct'].hidden);prior();assert.equal(calls,0);
 fail=false;await ctx.refreshList();nodes['rooms-direct'].onclick();
 assert.equal(ctx.seat.id,one.id);assert.equal(ctx.seat.accounts,true);assert.equal(calls,1);
 assert.match(fs.readFileSync('worker/field.html','utf8'),/id="rooms-direct"[^]+Продолжить: твой ход/);
});

test('Private online invitation pasting accepts only its own full room link and keeps the token in a fragment',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),a=src.indexOf(' function pastedInvite('),b=src.indexOf(' const fragment=',a);
 const ctx={URL,URLSearchParams};
 require('node:vm').runInNewContext(src.slice(a,b),ctx);
 const host='https://anime-football-rising-stars.spikeal8.chatgpt.site',id='1'.repeat(24),token='2'.repeat(48),route='/field#match='+id+'&invite='+token;
 assert.equal(ctx.pastedInvite(' '+host+route+' \n',host),route);
 assert.equal(ctx.pastedInvite(host+route+'&account=1',host),route+'&account=1');
 for(const value of [route,host+'/duel'+route.slice(6),'https://elsewhere.example'+route,host+'/field?hint=1'+route.slice(6),
  host+route+'&account=2',host+route+'&match='+id,host+route+'&extra=1',host+route.slice(0,-1),host+route+'&account=1&account=1',
  host.replace('https://','https://person@')+route])assert.equal(ctx.pastedInvite(value,host),null);
 assert.match(src,/history\.replaceState\(null,'',target\);location\.reload\(\)/);
 assert.match(fs.readFileSync('worker/field.html','utf8'),/Есть ссылка от друга\?[^]+Открыть матч/);
});

test('Online create has a visible pending state and does not treat an incomplete receipt as a room',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),part=src.slice(src.indexOf(' async function create('),src.indexOf(" $('create').onclick"));
 const pending=[],calls=[];
 const el=(textContent='')=>({textContent,disabled:false,armed:false,setAttribute(k,v){if(k==='aria-busy'&&v==='true')this.armed=true},removeAttribute(){this.armed=false}});
 const nodes={create:el('Создать гостевую комнату'),'create-account':el('Играть с аккаунтами'),mode:{value:'coop'},signin:{hidden:true}};
 let msg='',renders=0,polls=0;
 const ctx={busy:false,seat:null,$:k=>nodes[k],notice:x=>{msg=x},render:()=>{renders++},keep(){},refresh(){polls++},
  roomOk:x=>/^[a-f0-9]{24}$/.test(x.id??'')&&(x.accounts===true||/^[a-f0-9]{48}$/.test(x.token??'')),
  req:(...args)=>{calls.push(args);return new Promise(accept=>pending.push(accept))}};
 require('node:vm').runInNewContext(part+';this.start=create;',ctx);
 let flight=ctx.start(false);
 assert.equal(nodes.create.textContent,'Создаём комнату…');assert(nodes.create.armed);assert(nodes['create-account'].disabled);
 await ctx.start(true);assert.equal(calls.length,1);assert.match(msg,/Ссылка появится/);
 pending.shift()([{ok:true},{id:'malformed'}]);await flight;
 assert.equal(ctx.seat,null);assert.equal(polls,0);assert.match(msg,/не подтвердил/);assert.equal(nodes.create.textContent,'Создать гостевую комнату');
 flight=ctx.start(true);pending.shift()([{ok:false,status:401},{}]);await flight;assert(!nodes.signin.hidden);assert.match(msg,/сначала войди/);
 flight=ctx.start(false);pending.shift()([{ok:true},{id:'1'.repeat(24),host:'2'.repeat(48),guest:'3'.repeat(48)}]);await flight;
 assert.equal(ctx.seat.id,'1'.repeat(24));assert.equal(renders,1);assert.equal(polls,1);assert.equal(nodes.create.armed,false);assert.match(msg,/Комната создана/);
});

test('Online pitch shows immutable painted park below markings and untouched interactive players',async()=>{
 const source=fs.readFileSync('dist/server/index.js');
 const {default:worker}=await import('data:text/javascript;base64,'+source.toString('base64'));
 const get=(path,method='GET')=>worker.fetch(new Request('https://game.example'+path,{method}),{});
 const html=await (await get('/field')).text();
 assert.match(html,/id="pitch"[^>]+viewBox="0 0 20 12"/);
 const art=html.match(/<image class="network-pitch-art" href="(\/runtime\/network-park-[a-f0-9]{24}\.webp)" width="20" height="12"[^>]+aria-hidden="true" pointer-events="none"\/>/);
 assert.ok(art);
 assert.ok(html.indexOf('url(#net-field-mow)')<art.index);
 assert.ok(art.index<html.indexOf('stroke="#b8d8b7"'));
 assert.ok(art.index<html.indexOf('id="players"'));
 assert.match(html,/forced-colors:active\)\{\.network-pitch-art\{display:none\}\.network-player-cel\{display:none\}\}/);
 assert.doesNotMatch(html,/__NETWORK_PITCH_ART__/);
 const image=await get(art[1]);
 assert.equal(image.status,200);assert.equal(image.headers.get('Content-Type'),'image/webp');
 assert.match(image.headers.get('Cache-Control'),/immutable/);
 assert.deepEqual(Buffer.from(await image.arrayBuffer()),fs.readFileSync('art/yard-anime/network-park-overhead.webp'));
 assert.doesNotMatch(fs.readFileSync('dist/index.html','utf8'),/network-pitch-art/);
});

test('Online selection adds a non-interactive team cel without replacing the piece or executing a move',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),begin=src.indexOf(' function selectedPlayerCel('),end=src.indexOf('  const receiver=hint',begin);
 const layers=[];
 function element(tag){return {tag,attributes:{},dataset:{},classList:{add(x){layers.push(x)}},children:[],setAttribute(k,v){this.attributes[k]=v;},append(v){this.children.push(v)}};}
 const assets=['a','b','c','d'].map(c=>'/runtime/yard-art-'+c.repeat(24)+'.webp');
 const players=[{id:'home',side:0,number:7,x:4,y:7},{id:'away',side:1,number:6,x:8,y:7}];
 const ctx={fullTeamArt:false,document:{createElementNS:(_,tag)=>element(tag)},NS:'svg',$:()=>({dataset:{playerArt:assets.join(',')}})};
 require('node:vm').runInNewContext(src.slice(begin,end)+'return elements; }',ctx);
 for(const [i,expected] of [assets[1],assets[2]].entries()){
  const result=ctx.draw(players[i].id,'home',players);
  const selected=result[i],other=result[1-i];
  assert.equal(selected.dataset.player,players[i].id);
  assert.equal(selected.attributes.transform,'translate('+players[i].x+' '+players[i].y+')');
  assert.equal(selected.children[0].attributes.r,'.59');
  assert.equal(selected.children.find(e=>e.tag==='text').textContent,players[i].number);
  const cel=selected.children.find(e=>e.tag==='image');
  assert.equal(cel.attributes.href,expected);
  assert.equal(cel.attributes['pointer-events'],'none');
  assert.equal(cel.attributes['aria-hidden'],'true');
  assert.ok(!other.children.some(e=>e.tag==='image'));
 }
 ctx.fullTeamArt=true;
 const complete=ctx.draw('home','home',players);
 assert.equal(complete.flatMap(g=>g.children).filter(e=>e.tag==='image').length,2);
 assert.match(complete[1].children.find(e=>e.tag==='image').attributes.class,/network-team-cel/);
 assert.equal(ctx.selectedPlayerCel(players[0],'x,https://outside.invalid/x.webp'),null);

});

test('Confirmed network movement swaps to an oriented running cel and returns to the idle drawing',()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const assets='abcdefgh'.split('').map(c=>'/runtime/yard-art-'+c.repeat(24)+'.webp');
 const attrs={},classes=new Set(),staged=[],timers=[];
 const element=()=>({setAttribute(k,v){attrs[k]=v;},beginElement(){this.begun=true},remove(){this.removed=true}});
 const actor={dataset:{player:'7'},querySelector:()=>({classList:{contains:()=>false}}),classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},append:x=>staged.push(x)};
 let reduced=false;
 const ctx={document:{createElementNS:element},NS:'svg',$:()=>({dataset:{playerArt:assets.join(',')}}),matchMedia:()=>({matches:reduced}),performance:{now:()=>100},setTimeout:(fn,delay)=>timers.push({fn,delay})};
 require('node:vm').runInNewContext(part(' function selectedPlayerCel(',' function draw(')+part(' function animatePlayers(',' function ballTransition('),ctx);
 const prev={id:7,side:0,number:7,x:7,y:2},next={...prev,x:8};
 ctx.animatePlayers([actor],{time:0,steps:[[7,prev,next]]});
 assert.equal(attrs.href,assets[5]);assert.equal(attrs.transform,'scale(-1 1)');assert.equal(attrs.from,'7.357142857142857 2');
 assert.ok(classes.has('field-cel-moving'));assert.equal(timers[0].delay,180);assert.ok(staged[1].begun);
 timers[0].fn();assert.ok(staged[0].removed);assert.ok(!classes.has('field-cel-moving'));
 reduced=true;ctx.animatePlayers([actor],{time:0,steps:[[7,prev,next]]});assert.equal(staged.length,2);
});

test('Unsaved hero name survives a sound toggle and returning through the prologue without touching the save',()=>{
 const vm=require('node:vm'),html=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),events={};
 const input={id:'hero-name-opening',value:'Лев <Тест>',removeAttribute(){}};
 function node(k){if(k==='#hero-name-opening')return input;if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],querySelector(){return null},addEventListener(t,h){if(k==='#root')events[t]=h},focus(){}});return nodes.get(k);}
 let persisted=null;
 const c=vm.createContext({document:{querySelector:node,addEventListener(){},hidden:false},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout,clearTimeout,localStorage:{getItem:()=>persisted,setItem:(k,v)=>{persisted=v;}}});
 c.window=c;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const act=a=>vm.runInContext('act('+JSON.stringify(a)+')',c),view=()=>node('#root').innerHTML;
 const identity=()=>vm.runInContext('Story.heroAlias(s)',c);
 act('skipYardIntro');events.input({target:input});
 assert.equal(node('#hero-name-opening-note').textContent,'Черновик. Сохрани имя или выбери мяч.');
 act('yardEffects');assert.match(view(),/value="Лев &lt;Тест&gt;"/);assert.doesNotMatch(view(),/value="Лев <Тест>"/);
 act('previousOpening');act('nextOpening');assert.match(view(),/value="Лев &lt;Тест&gt;"/);assert.equal(identity(),null);
 input.value='Лев Сталь';events.input({target:input});
 act('restartOpening');act('skipYardIntro');assert.match(view(),/value="Лев Сталь"/);assert.match(view(),/Черновик/);
 act('pickFirstBall:borrow');assert.equal(identity(),'Лев Сталь');assert.equal(vm.runInContext('openingNameDraft',c),null);
});

test('First ball workshop uses painted anime art before and after pumping, with the same actions and short mode',()=>{
 const vm=require('node:vm'),key='first-ball-workshop',ref='/runtime/yard-art-'+'d'.repeat(24)+'.webp';
 const c={window:{RisingYardArt:{[key]:ref}}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const {workshop}=c.window.YardPrologue;
 const before=workshop(false,false,true),after=workshop(true,true),picture=new RegExp('href="'+ref+'"[^>]+preserveAspectRatio="none" data-yard-anime-image="'+key+'"');
 assert.match(before,picture);assert.match(after,picture);
 assert.doesNotMatch(before,/yard-repair-arrival/);
 assert.match(before,/role="status">Мастер одолжил насос[^]+data-action="pumpFirstBall"/);
 assert.match(after,/yard-pumped yard-short[^]+Мяч держит воздух[^]+data-action="leaveYardRoute"/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/prefers-reduced-motion:reduce\)\{\.yard-pumped \.yard-anime-first-ball-workshop\{animation:none\}\}/);
});

test('First ball market shows the painted handoff without overprinting the art or changing the purchase receipt',()=>{
 const c={window:{RisingYardArt:{'first-ball-market':'/runtime/yard-art-'+'6'.repeat(24)+'.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const market=c.window.YardPrologue.market;
 const art=market(true,965,35);
 assert.match(art,/yard-market yard-short yard-painted-market[^]+Теперь мяч свой[^]+yard-window[^]+data-yard-anime-image="first-ball-market"/);
 assert.equal((art.match(/id="yard-title"/g)||[]).length,1);
 assert.match(art,/Цена: <strong>35 ◈<\/strong>[^]+Осталось: <strong>965 ◈<\/strong>[^]+leaveYardRoute/);
 assert.doesNotMatch(art,/class="yard-scrim"/);
 delete c.window.RisingYardArt;
 assert.doesNotMatch(market(false),/yard-painted-market/);
});

test('Loan scene is a painted free handoff with an explicit promise and a single training continuation',()=>{
 const c={window:{RisingYardArt:{'first-ball-borrow':'/runtime/yard-art-'+'4'.repeat(24)+'.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.borrowedBall(true);
 assert.match(html,/yard-borrow-scene yard-short[^]+Мяч на один вечер[^]+data-yard-anime-image="first-ball-borrow"[^]+верни после игры[^]+К воротам/);
 assert.equal((html.match(/data-action="leaveYardRoute"/g)||[]).length,1);
 assert.doesNotMatch(html,/Цена:|◈|pumpFirstBall/);
 delete c.window.RisingYardArt;
 assert.match(c.window.YardPrologue.borrowedBall(false),/верни после игры[^]+К воротам/);
});

test('Painted first ball scenes keep captions outside the image and compact controls beside it in short landscape',()=>{
 const c={window:{RisingYardArt:Object.fromEntries(['first-ball-workshop','first-ball-borrow','first-ball-market'].map(k=>[k,'/runtime/yard-art-'+'e'.repeat(24)+'.webp']))}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const P=c.window.YardPrologue;
 for(const html of [P.workshop(false,false,true),P.workshop(true,false),P.borrowedBall(false),P.market(false,965,35)]){
  assert.match(html,/yard-painted-first-ball[^]+<div class="yard-title">[^]+<div class="yard-window">[^]+data-yard-anime-image="first-ball-[a-z]+"[^]+<div class="yard-actions">/);
  assert.doesNotMatch(html,/yard-window[^]+class="yard-title"/);
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/orientation:landscape\) and \(max-height:560px\)[^]+grid-template:"art title" auto "art actions"/);
 assert.match(css,/yard-painted-first-ball>\.yard-actions button\{min-height:44px\}/);
});

test('Visually distinct avatars identify the exact Ren and Leo invitation targets after three goals',()=>{
 const S=require('./dist/story'),c={window:{RisingYardArt:{ren:'/runtime/yard-art-'+'1'.repeat(24)+'.webp',leo:'/runtime/yard-art-'+'2'.repeat(24)+'.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const draw=invite=>c.window.YardPrologue.drill(invite?3:2,null,'middle',S.soloLabels,null,invite,false,'',null,'borrow',S.soloTargets);
 assert.doesNotMatch(draw(null),/data-friend-portrait/);
 const html=draw(S.invites);
 for(const [id,digit,style] of [['ren','1','Короткий пас в ноги'],['leo','2','Пас в свободную зону']]){
  assert.match(html,new RegExp('data-action="roadInvite:'+id+'" aria-label="Позвать:[^]+?class="yard-friend-portrait yard-friend-portrait-'+id+'" aria-hidden="true"[^]+?src="/runtime/yard-art-'+digit.repeat(24)+'\\.webp" alt="" decoding="async" data-friend-portrait="'+id+'"[^]+?'+style));
 }
 delete c.window.RisingYardArt;assert.doesNotMatch(draw(S.invites),/data-friend-portrait/);
 assert.match(draw(S.invites),/Позвать: Рен[^]+Позвать: Лео/);
});

test('Pair training shows one confirmed outcome or correction before the next instruction and buttons',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const q={our:[25,70],friend:[50,55],open:[60,44],ball:[25,70],title:'Выход на ход',text:'Смотри, куда бежит Лео.',choices:[['feet','Пас в ноги'],['lead','Пас на ход']],answer:'lead'};
 const draw=(motion,feedback)=>c.window.YardPrologue.pair(q,0,{name:'Лео Вега',player:'P11'},'',motion,feedback,true,'borrow');
 const wrong=draw(null,'feet'),ok=draw({from:[25,70],style:'lead'},false);
 assert.match(wrong,/role="status" class="yard-pair-result" data-pair-result="retry">Не вышло[^]+yard-pair-next[^]+data-action="roadPair:feet"/);
 assert.match(ok,/role="status" class="yard-pair-result" data-pair-result="success">Лео встретил мяч[^]+yard-pair-next[^]+data-action="roadPair:feet"/);
 assert.equal((ok.match(/role="status"/g)||[]).length,1);
 assert.doesNotMatch(draw(null,false),/data-pair-result=/);
});

test('Reloading the pair lesson can reconstruct a saved pass receipt without new animation or reward',()=>{
 const S=require('./dist/story'),F=require('./dist/core'),s=S.beginRoad(F.newCareer(rows));
 assert(S.pickFirstBall(s,'borrow'));for(const a of S.soloTargets)assert(S.soloShot(s,a).hit);
 assert(S.inviteRoad(s,'leo'));assert.equal(S.savedPairPass(s),null);
 assert(!S.pairChoice(s,'feet').ok);assert.equal(S.savedPairPass(s),null);
 assert(S.pairChoice(s,'lead').ok);
 const restored=JSON.parse(JSON.stringify(s)),before=JSON.stringify(restored);
 assert.equal(S.savedPairPass(restored),'lead');
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.pair(S.pairScene(restored),1,S.invites.leo,'',null,false,false,'borrow',S.savedPairPass(restored));
 assert.match(html,/data-pair-action="ready"[^]+data-pair-result="success">Лео встретил мяч/);
 assert.doesNotMatch(html,/data-action="replayYardPair"/);assert.equal(JSON.stringify(restored),before);
 assert(S.pairChoice(restored,'left').ok);assert.equal(S.savedPairPass(restored),'return');
 assert(S.pairChoice(restored,'shot').done);assert.equal(S.savedPairPass(restored),null);
});

test('Recruitment rating comparison uses actual active goalkeeper and defender without changing career',()=>{
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const x of Story.soloTargets)Story.soloShot(s,x);
 Story.inviteRoad(s,'ren');for(const x of ['feet','right','shot'])Story.pairChoice(s,x);
 const snapshot=JSON.stringify(s);
 const kai=Story.yardRecruitPreview(s,'kai'),dan=Story.yardRecruitPreview(s,'dan');
 assert.equal(kai.keeper,s.p.find(p=>p.id==='P01').ovr);assert.equal(kai.defender,67);
 assert.equal(dan.keeper,65);assert.equal(dan.defender,s.p.find(p=>p.id==='P02').ovr);
 assert.equal(JSON.stringify(s),snapshot);
 const c={window:{RisingYardArt:{kai:'/runtime/yard-art-'+'1'.repeat(24)+'.webp',dan:'/runtime/yard-art-'+'2'.repeat(24)+'.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const html=c.window.YardPrologue.lineup('recruit','Команда','Кого позвать?',Story.yardRecruits,Story.invites.ren,null,'',false,null,null,null,false,null,null,null,{kai,dan});
 assert.match(html,/data-recruit-portrait="dan"[^]+Рейтинг: вратарь 65 · защитник \d+/);
 assert.match(html,/data-recruit-portrait="kai"[^]+Рейтинг: вратарь \d+ · защитник 67/);
 delete s.campaign.yardSettings.recruitRules;assert.equal(Story.yardRecruitPreview(s,'kai'),null);
});

test('Both recruit cards share small valid embedded portraits in hosted and standalone builds',async()=>{
 const src=fs.readFileSync('dist/server/index.js');
 const {default:worker}=await import('data:text/javascript;base64,'+src.toString('base64'));
 const vm=require('node:vm'),prologue=fs.readFileSync('dist/prologue.js','utf8');
 for(const html of [fs.readFileSync('dist/index.html','utf8'),await(await worker.fetch(new Request('https://game.example/play-current'),{})).text()]){
  const match=html.match(/window\.RisingRosterPortraits=(\{[^}]+\});/);assert(match);
  const portraits=JSON.parse(match[1]);
  assert.deepEqual(Object.keys(portraits),['dan','kai']);
  for(const id of ['dan','kai']){
   const data=Buffer.from(portraits[id].split(',')[1],'base64');
   assert.deepEqual(data,fs.readFileSync('art/yard-anime/portraits/'+id+'.webp'));
   assert.ok(data.length<4000);
  }
  const c={window:{RisingRosterPortraits:portraits,RisingYardArt:{dan:'/runtime/yard-art-'+'1'.repeat(24)+'.webp'}}};vm.runInNewContext(prologue,c);
  const rendered=c.window.YardPrologue.lineup('recruit','Команда','Позвать?',Story.yardRecruits,Story.invites.ren);
  assert.ok(rendered.includes('src="'+portraits.dan+'" alt="" width="80" height="84" data-recruit-portrait="dan"'));
  assert.ok(rendered.includes('src="'+portraits.kai+'" alt="" width="80" height="84" data-recruit-portrait="kai"'));
 }
});

test('Before the first kickoff the alternate captain can be chosen without changing hero role or match time',()=>{
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const x of Story.soloTargets)Story.soloShot(s,x);
 Story.inviteRoad(s,'ren');for(const x of ['feet','right','shot'])Story.pairChoice(s,x);
 assert(Story.pickYard(s,'recruit','kai'));assert(Story.pickYard(s,'captain','kai'));assert(Story.pickYard(s,'role','midfield'));
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const z=s.campaign.yardSettings,scene=()=>c.window.YardPrologue.kickoff(Story.roadFixture(s,'yard'),'Кай','Центр',false,z,'солнце',true,'ren','borrow',!s.pendingMatch,null,Story.yardCaptainChoices(s));
 assert.match(scene(),/Сменить капитана[^]+reviseYardCaptain:ren[^]+Рен Солнце/);
 assert.doesNotMatch(scene(),/reviseYardCaptain:dan|reviseYardCaptain:kai/);
 const expected=structuredClone(s);expected.campaign.yardSettings.captain='ren';
 assert(!Story.reviseYardCaptain(s,'dan'));assert(Story.reviseYardCaptain(s,'ren'));assert.deepEqual(s,expected);
 assert.match(scene(),/reviseYardCaptain:kai/);
 s.pendingMatch={fixture:'yard'};assert(!Story.reviseYardCaptain(s,'kai'));assert.doesNotMatch(scene(),/reviseYardCaptain:/);
});

test('The yard captain marker follows the rendered player and respects captain changes and contrast',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8'),a=code.indexOf('function yardCaptainBadge('),b=code.indexOf('function sprite(',a);
 const calls=[],c={save(){},restore(){},beginPath(){},fill(){},stroke(){},arc(x,y){calls.push([x,y,this.fillStyle])},fillText(t){calls.push(t)}};
 const ctx={Squad:{matchCaptain:m=>({id:m.captain})}};require('node:vm').runInNewContext(code.slice(a,b),ctx);
 const field={scale:6,v:(x,y)=>[x*2,y*2]},players=[{id:'P10',team:0,x:8,y:6},{id:'P01',team:0,x:2,y:9}];
 const match={storyFixture:'yard',yardRole:'MF',captain:'P10'};
 assert(ctx.yardCaptainBadge(c,field,players,match,false));assert.equal(calls[1],'К');
 assert.deepEqual(calls[0],[24.37,8.652,'#f8d37a']);
 match.captain='P01';assert(ctx.yardCaptainBadge(c,field,players,match,true));assert.ok(calls[2][0]<calls[0][0]);assert.equal(calls[2][2],'#fffbec');
 match.captain='missing';assert(!ctx.yardCaptainBadge(c,field,players,match,false));assert.equal(calls.length,4);
 match.storyFixture='city';assert(!ctx.yardCaptainBadge(c,field,players,match,false));
 assert.match(code,/yardCaptainBadge\(c,p,q,R.m,R.opts.presentation\?\.contrast\)/);
});

test('Painted yard fence casts consistent sunlight onto grass, not on dark weather',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),seen=[],stops=[];
 const path=(c,p,points,fill)=>seen.push({points,fill});
 const a={path,polyRect:(...rect)=>rect};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function yardGroundLight('),source.indexOf('function stadium(R,p)')),a);
 const c={save(){seen.push('save')},clip(){seen.push('clip')},restore(){seen.push('restore')},createLinearGradient(){return {addColorStop:(...stop)=>stops.push(stop)}}};
 const p={v:(...xy)=>xy};
 for(const weather of ['дождь','гроза','снег','туман','пасмурно'])assert.equal(a.yardGroundLight(c,p,weather),false);
 assert.deepEqual(seen,[]);assert.equal(a.yardGroundLight(c,p,'солнце'),true);
 assert.equal(seen[2],'clip');assert.equal(seen.at(-1),'restore');
 assert.equal(stops.at(-1)[0],1);
 assert(seen.slice(3,-3).every(({points})=>points[2][0]>points[1][0]&&points[2][1]===15));
 assert.match(source,/if\(yard&&yardPlate&&setting\?\.weatherFX!==false\)yardGroundLight/);
});

test('Painted match keeps the chosen hero name on the field at narrow and wide sizes',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8');
 const fieldTagTitle=require('node:vm').runInNewContext(source.slice(source.indexOf('function fieldTagTitle('),source.indexOf('function yardFieldTags('))+';fieldTagTitle');
 const c={measureText:s=>({width:[...s].length*7})};
 const hero={id:'P09',number:9,name:'Лев Сталь'};
 assert.equal(fieldTagTitle(c,hero,132),'№9 Лев Сталь');
 const narrow=fieldTagTitle(c,{...hero,name:'Александр-Лев Сталь'},90);
 assert.match(narrow,/^№9 Александ/);assert(narrow.endsWith('…'));assert(c.measureText(narrow).width<=90);
 assert.equal(fieldTagTitle(c,{id:'P10',number:10,name:'Рен Солнце'},90),'№10 Солнце');
 assert.match(source,/title=fieldTagTitle\(c,q,thin\?90:132\)/);
});

test('Movement preview uses a diamond for a feint and a circle for an open run, at the same endpoint',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ends=[],calls=[],styles=[];
 const context={path:(c,p,pts,fill,stroke)=>styles.push(stroke),ell:(c,x,y)=>ends.push([x,y])};
 const draw=require('node:vm').runInNewContext(source.slice(source.indexOf('function drawMoveGuide('),source.indexOf('function paint('))+';drawMoveGuide',context);
 const c={save(){},restore(){},beginPath(){},setLineDash(a){calls.push([...a])},moveTo(...a){ends.push(a)},lineTo(){},closePath(){},fill(){},stroke(){}};
 const p={v:(x,y)=>[x,y]};
 draw(c,p,{x:10,y:20},{x:15,y:20},false); assert.deepEqual(ends[0],[15,20]);
 draw(c,p,{x:10,y:20},{x:15,y:20},true); assert.deepEqual(ends.at(-1),[15,14]);
 assert.deepEqual(calls,[[3,5],[6,3,1,3]]);assert.deepEqual(styles,['#253033','#ffe294','#253033','#ffad74']);
 assert.match(source,/feint:move\?\.id==='run'&&move\.label==='Обводка'/);
});

test('Painted yard leaves stay outside play and respect match weather and motion preferences',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),coords=[];
 const fn=require('node:vm').runInNewContext(source.slice(source.indexOf('function drawYardLeaves('),source.indexOf('function stadiumLife('))+';drawYardLeaves');
 const c={save(){},restore(){},beginPath(){},fill(){},ellipse(x,y){coords.push([x,y])}};
 const p={scale:4,v:(...xy)=>xy};
 for(const weather of ['дождь','гроза','снег','туман'])assert.equal(fn(c,p,weather,2),false);
 assert.deepEqual(coords,[]);assert(fn(c,p,'солнце',2));assert.equal(coords.length,5);
 const still=coords.splice(0);assert(fn(c,p,'ветер',2,-1));assert.equal(coords.length,11);
 assert.notEqual(still[0][0],coords[0][0]);assert(coords.every(([x,y])=>x>=0&&x<105&&(y<0||y>68)));
 assert.match(source,/fieldKey==='surround'&&!steady&&pref\?\.weatherFX!==false\)drawYardLeaves/);
});

test('Sofia uses the chosen name after the actual first derby outcome',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=(score,name)=>c.window.YardPrologue.aftermath({score},Story.routes,false,null,true,'ren',null,false,null,'солнце',true,{},name);
 for(const [score,phrase] of [[[1,0],'помог собрать'],[[1,1],'не бросили'],[[0,1],'первый матч']]){
  const ui=render(score,'Лев Сталь');assert.match(ui,new RegExp('«Лев Сталь,[^<]*'+phrase));
  assert.doesNotMatch(ui,/Алекс/);assert.match(ui,/roadChoice:open[^]*roadChoice:trial/);
 }
 assert.match(render([1,1],'<чужое>'),/&lt;чужое&gt;/);
 assert.doesNotMatch(render([1,1],'<чужое>'),/<чужое>/);
});

test('The derby aftermath previews the exact first district opponent on either route',()=>{
 const s=Story.beginRoad(setup());s.campaign.results.yard={matchId:'test-derby',score:[0,0]};
 const next=Story.districtOpeningPreview(s);assert(next);assert.equal(next.rival,'Мостовая');
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=next=>c.window.YardPrologue.aftermath({score:[0,0]},Story.routes,false,null,true,'ren',null,false,null,'солнце',true,{},'Лев Сталь',next);
 assert.match(render(next),/Кубок районов · тур 1[^]*Против «Мостовая» · Коробка под эстакадой/);
 for(const id of ['open','trial']){
  const copy=structuredClone(s);assert(Story.chooseRoad(copy,id));
  const q=Story.roadFixture(copy,'street');assert.deepEqual(next,{key:q.districtKey,rival:q.rival,place:q.place});
  assert.equal(Story.districtOpeningPreview(copy),null);
 }
 assert.equal(Story.districtOpeningPreview({...s,pendingMatch:{}}),null);
 delete s.campaign.district;assert.equal(Story.districtOpeningPreview(s),null);
});

test('The first Cup tour tells only the coach route the actual pass objective',()=>{
 const s=Story.beginRoad(setup());s.campaign.results.yard={matchId:'coach-derby',score:[0,0]};
 const preview=structuredClone(s);assert(Story.chooseRoad(preview,'trial'));
 const first=Story.roadFixture(preview,'street'),c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const make=(fixture,route)=>c.window.YardPrologue.district(fixture,0,false,'солнце',true,{id:route,changes:[]});
 assert.match(make(first,'trial'),/district-scout-goal[^]+один точный пас партнёру[^]+Итоговый счёт не важен/);
 assert.doesNotMatch(make(first,'open'),/district-scout-goal/);
 assert.doesNotMatch(make({...first,districtKey:'D-G2'},'trial'),/district-scout-goal/);
});

test('Coach pass objective appears in the first trial match and restores from the hero’s committed pass',()=>{
 const Report=require('./dist/matchreport');
 const s={campaign:{route:'trial'}},g={m:{storyFixture:'street',storyDistrictKey:'D-G1'},timeline:[]};
 const todo='Задача тренера: точный пас героем';
 assert.equal(Report.districtScoutObjective(s,g),todo);
 g.timeline.push({actorId:'P10',minute:12,completedPass:{to:'P09',move:'pass'}},{actorId:'P09',minute:13,our:{kind:'pass'}},{actorId:'P09',minute:14,completedPass:{to:'P09',move:'pass'}});
 assert.equal(Report.districtScoutObjective(s,g),todo);
 g.timeline.push({actorId:'P09',minute:15,completedPass:{to:'P10',move:'pass'}});
 assert.equal(Report.districtScoutObjective(s,JSON.parse(JSON.stringify(g))),"Пас для тренера засчитан · 15′");
 assert.equal(Report.districtScoutObjective({campaign:{route:'open'}},g),null);
 assert.equal(Report.districtScoutObjective(s,{...g,m:{...g.m,storyDistrictKey:'D-G2'}}),null);
});

test('After the derby, the dry-weather Ren interview has one authored frame, truthful scores and a fallback',()=>{
 const key='yard-interview-ren',file='art/yard-anime/'+key+'.webp',data=fs.readFileSync(file),url='/runtime/yard-art-'+require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,24)+'.webp';
 const c={window:{RisingYardArt:{[key]:url}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=(friend,w,score)=>c.window.YardPrologue.aftermath({score},Story.routes,false,null,true,friend,null,false,null,w,true,null,'Лев Сталь');
 for(const score of [[1,0],[0,0],[0,1]]) {
  const html=render('ren','солнце',score);
  assert.match(html,/class="yard-art"[^]+class="yard-interview-art"[^]+data-yard-interview/);
  assert.match(html,/data-interview-layout[^]+yard-interview-result[^]+id="yard-title"[^]+class="yard-window"[^]+yard-interview-art[^]+class="yard-actions"[^]+yard-aftermath-voice/);
  assert.equal([...html.matchAll(/id="yard-title"/g)].length,1);
  assert(html.includes('src="'+url+'"'));assert(html.includes('>'+score.join(':')+'<'));
  assert.match(html,/Лев Сталь[^]+roadChoice:open[^]+roadChoice:trial/);
 }
 assert.doesNotMatch(render('leo','солнце',[1,0]),/data-yard-interview/);
 assert.doesNotMatch(render('ren','дождь',[1,0]),/data-yard-interview/);
 assert(data.length<180000);
 assert.match(fs.readFileSync('dist/app.js','utf8'),/interview.naturalWidth>0[^]+data-yard-interview-ready/);
 assert(fs.readFileSync('dist/index.html','utf8').includes('"'+key+'":"data:image/webp;base64,'));
 assert(fs.readFileSync('dist/server/index.js','utf8').includes(JSON.stringify(url)));
});


test('Leo has a separate interview frame and never uses the Ren frame as fallback',()=>{
 const leo='/runtime/yard-art-'+'1'.repeat(24)+'.webp',ren='/runtime/yard-art-'+'2'.repeat(24)+'.webp';
 const c={window:{RisingYardArt:{'yard-interview-leo':leo,'yard-interview-ren':ren}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=(friend,w)=>c.window.YardPrologue.aftermath({score:[1,2]},Story.routes,true,null,true,friend,null,false,null,w,true,null,'Лев Сталь');
 const html=render('leo','ветер');
 assert(html.includes(leo));assert(!html.includes(ren));
 assert.match(html,/Двор уступил[^]+1:2[^]+Лео остаётся рядом[^]+София[^]+Лев Сталь[^]+Лео позовёт ребят/);
 assert.doesNotMatch(render('leo','снег'),/data-interview-layout/);
 delete c.window.RisingYardArt['yard-interview-leo'];
 assert(!render('leo','солнце').includes(ren));
 assert.doesNotMatch(render('leo','солнце'),/data-interview-layout/);
});


test('The hero alternates full-body running cels only during visible movement and preserves the feet anchor',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8'),keys=['ready','hero-yard-ready','hero-run-a','hero-run-b','windup','contact','follow'];
 const R={m:{storyFixture:'yard'},opts:{presentation:{}}},load=[],draw=[];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{constructor(){this.complete=true;this.naturalWidth=206;this.naturalHeight=260;}set src(v){this.key=v;load.push(v);}}};
 require('node:vm').runInNewContext(code.slice(code.indexOf('const derbyCels='),code.indexOf('function sprite(')),c);
 const calls=[];const canvas={save(){},restore(){},translate(x,y){calls.push([x,y]);},rotate(){},scale(){},drawImage(i,x,y,w,h){draw.push(i.key);assert(Math.abs(y+h)<1e-7);},fillRect(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const hero={team:0,id:'P09',role:'CM'};
 const paint=(gait=null,pose=null)=>c.drawDerbyCel(canvas,hero,34,80,8,20,false,1,!!pose,pose,gait);
 const move={facing:1,stride:.4,bob:.6};
 assert(paint());assert(paint(move));assert(paint({...move,stride:-.4}));assert(paint());
 assert.deepEqual(draw,['hero-yard-ready','hero-run-a','hero-run-b','hero-yard-ready']);
 assert(calls.every(([x,y])=>x===34&&y>79&&y<=80));
 assert.equal(load.filter(k=>k==='hero-yard-ready').length,1);
 R.opts.presentation.reduce=true;assert(paint(move));assert.equal(draw.at(-1),'hero-yard-ready');assert.deepEqual(calls.at(-1),[34,80]);delete R.opts.presentation.reduce;
 assert(paint(move,{kind:'pass',t:.27}));assert.equal(draw.at(-1),'contact');
 delete c.window.RisingYardArt['hero-yard-ready'];assert(paint());assert.equal(draw.at(-1),'ready');
 R.m.storyFixture='friendly';assert.equal(paint(move),false);
});


test('Compact derby atlas covers the entire first-match roster without blocking on separate poses',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}};
 const requested=[],draws=[],yard={'derby-stance-atlas':'atlas','hero-yard-ready':'hero','rival-a':'rival','keeper-away':'keeper'};
 const c={R,window:{RisingYardArt:yard},Image:class{set src(v){this.key=v;this.complete=v==='atlas';this.naturalWidth=v==='atlas'?240:206;this.naturalHeight=v==='atlas'?168:260;requested.push(this);}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 c.prewarmYardStances({});c.prewarmYardStances({});assert.equal(requested.filter(x=>x.key==='atlas').length,1);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(...v){draws.push(v);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const paint=q=>c.drawDerbyCel(canvas,q,40,80,8,18,false,1,false,null);
 for(const q of [{id:'P09',team:0,role:'CM'},{team:1,role:'CM',slot:1},{team:1,role:'GK',slot:0}])assert(paint(q));
 assert.deepEqual(draws.map(v=>[v[0].key,...v.slice(1,5)]),[['atlas',0,0,48,56],['atlas',192,56,48,56],['atlas',96,112,48,56]]);
 requested.find(x=>x.key==='hero').complete=true;
 assert(paint({id:'P09',team:0,role:'CM'}));assert.equal(draws.at(-1).length,5);
 assert.equal(draws.at(-1)[0].key,'hero');
 R.opts.presentation.contrast=true;assert.equal(paint({id:'P09',team:0,role:'CM'}),false);
});


test('Painted hero uses the ground-contact sprite when the pass releases in the yard and the Cup',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[];
 const keys=['hero-pass-atlas','hero-shot-atlas','hero-yard-ready','ready','windup','contact','follow'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k==='hero-pass-atlas'?412:k==='hero-shot-atlas'?864:206;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const flips=[];
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(f){flips.push(f);},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P09',team:0,role:'CM'},show=(t,kind='pass',direction=1)=>c.drawDerbyCel(canvas,q,50,80,8,20,false,direction,true,{kind,t,amount:.7});
 assert.match(fs.readFileSync('dist/pitch.js','utf8'),/firstBeat=\.56,passRelease=\.22,passArrive=\.77/);
 assert(show(.219));assert(show(.22,'pass',-1));assert(show(.61));assert(show(.22,'kick'));
 assert.deepEqual(draw.map(d=>d[0]),['hero-pass-atlas','hero-pass-atlas','hero-yard-ready','hero-pass-atlas']);
 assert.deepEqual(draw.slice(0,2).map(d=>d.slice(1,5)),[[0,0,206,260],[206,0,206,260]]);
 assert.equal(flips[1],-1);
 assert.match(fs.readFileSync('dist/pitch.js','utf8'),/strike\?unit\(\(step-strikeRelease\)/);
 for(const [t,key,x] of [[.189,'hero-shot-atlas',0],[.19,'hero-pass-atlas',206],[.32,'hero-shot-atlas',288],[.57,'hero-shot-atlas',576],[.71,'hero-yard-ready',null]]){
  assert(show(t,'kick'));assert.equal(draw.at(-1)[0],key);
  if(x!==null)assert.equal(draw.at(-1)[1],x);
 }
 R.opts.presentation.reduce=true;assert(show(.22));assert.equal(draw.at(-1)[0],'hero-yard-ready');
 R.opts.presentation.reduce=false;R.m.storyFixture='street';R.m.storyDistrictKey='D-G1';
 assert(show(.22));assert.deepEqual(draw.at(-1).slice(0,5),['hero-pass-atlas',206,0,206,260]);
 R.m.clubKit='custom';assert(!show(.22));
});


test('Leo, Ren and Theo keep individual grounded stance and run tiles in the yard only',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[];
 const keys=['ren-derby-atlas','leo-derby-atlas','theo-derby-atlas','ren','leo','theo','rival-a','district-home-ren'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k.endsWith('-derby-atlas')?768:206;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 let q={id:'P10',team:0,slot:9,role:'ST'},show=(gait=null)=>c.drawDerbyCel(canvas,q,50,80,8,20,false,1,false,null,gait);
 const move={facing:1,stride:.5,bob:.6};
 for(const [gait,x] of [[null,0],[move,256],[{...move,stride:-.4},512],[null,0]]){
  assert(show(gait));assert.deepEqual(draw.at(-1).slice(0,5),['ren-derby-atlas',x,0,256,260]);
 }
 q={id:'P06',team:0,slot:5,role:'MF'};
 for(const [gait,x] of [[null,0],[move,256],[{...move,stride:-.4},512]]) {
  assert(show(gait));assert.deepEqual(draw.at(-1).slice(0,5),['leo-derby-atlas',x,0,256,260]);
 }
 q={id:'P08',team:0,slot:7,role:'MF'};
 for(const [gait,x] of [[null,0],[move,256],[{...move,stride:-.4},512],[null,0]]){
  assert(show(gait));assert.deepEqual(draw.at(-1).slice(0,5),['theo-derby-atlas',x,0,256,260]);
 }
 R.opts.presentation.reduce=true;assert(show(move));assert.equal(draw.at(-1)[0],'theo-derby-atlas');assert.equal(draw.at(-1)[1],0);
 q.team=1;assert(show(move));assert.equal(draw.at(-1)[0],'rival-a');q.team=0;
 R.m.storyFixture='street';R.m.storyDistrictKey='D-G1';
 assert(show(move));assert.equal(draw.at(-1)[0],'theo');q={id:'P06',team:0,slot:5,role:'MF'};
 assert(show(move));assert.equal(draw.at(-1)[0],'leo');q={id:'P10',team:0,slot:9,role:'ST'};
 assert(show(move));assert.equal(draw.at(-1)[0],'district-home-ren');
});


test('Frame-by-frame review starts paused, can step to the end or restart and never spends a tactical turn',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8');
 const g=Turn.create(F.match(setup(),rows,131)),old=Turn.commit(g,g.serial,'run');
 assert(old);assert(Turn.complete(g));
 const view={g,m:g.m,opts:{},previousReplay:old,panel:{querySelector:()=>null}},before=JSON.stringify({g,old});
 let n=0,paint=0;const frames=new Map();
 const c=vm.createContext({R:view,Pitch:require('./dist/pitch'),structuredClone,document:{hidden:false},ui(){},paint(){paint++},stopAmbient(){},syncAmbient(){},byId:()=>null,requestAnimationFrame:f=>{frames.set(++n,f);return n;},cancelAnimationFrame:x=>frames.delete(x)});
 vm.runInContext('let frameId=0;'+source.slice(source.indexOf('function startReview('),source.indexOf('function syncCameraControls()')),c);
 const action=value=>vm.runInContext('action('+JSON.stringify(value)+')',c);
 action('reviewSlow');if(view.review.fx.motion?.actor){action('reviewClose');assert.equal(view.review.close,true);action('reviewClose');assert.equal(view.review.close,false);}assert(view.review.paused);assert.equal(view.review.fx.elapsed,0);assert.equal(frames.size,0);
 for(let i=0;i<24;i++)action('reviewStep');assert.equal(view.review.fx.elapsed,view.review.fx.duration);assert.equal(frames.size,0);
 action('reviewStep');assert.equal(view.review.fx.elapsed,view.review.fx.duration);
 action('reviewRestart');assert.equal(view.review.fx.elapsed,0);assert(view.review.paused);
 action('reviewToggle');assert.equal(view.review.paused,false);assert.equal(frames.size,1);
 action('reviewToggle');assert(view.review.paused);assert.equal(frames.size,0);
 action('play:2:pass:P10');assert.equal(JSON.stringify({g,old}),before);
 action('reviewStop');assert.equal(view.review,null);assert.equal(JSON.stringify({g,old}),before);assert(paint>20);
 assert.match(source,/reviewSlow','Повтор по кадрам'/);
});


test('Replay close-up frames the actual actor and ball near the point of contact in both orientations',()=>{
 const P=require('./dist/pitch'),f={motion:{actor:'P09'}},frame={p:{P09:{x:24,y:14},P10:{x:44,y:30}},ball:{x:25.8,y:14}};
 const before=JSON.stringify({f,frame});
 for(const [w,h,portrait] of [[960,510,false],[360,260,true]]){
  const close=P.reviewCloseCamera(f,frame,portrait);
  assert(close.zoom>2);const p=P.camera(w,h,portrait,close.center,close.zoom);
  const p1=p.v(24,14),b=p.v(25.8,14);for(const [x,y] of [p1,b])assert(x>0&&x<w&&y>0&&y<h);
  assert(p.scale>P.camera(w,h,portrait).scale*2);
 }
 const far=P.reviewCloseCamera(f,{...frame,ball:{x:71,y:44}},false);
 assert.equal(far.zoom,1.8);assert.deepEqual(far.center,{x:71,y:44});
 assert.equal(P.reviewCloseCamera({motion:{actor:'missing'}},frame,false),null);
 assert.equal(JSON.stringify({f,frame}),before);
});


test('Close replay draws a boot-sized ball at its simulated position while the tactical marker stays in play',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm'),calls=[];
 const c=vm.createContext({ell:(...args)=>calls.push(args.slice(1))});
 vm.runInContext(source.slice(source.indexOf('function drawReplayBall('),source.indexOf('function drawWetTouch(')),c);
 const canvas={};const r=c.drawReplayBall(canvas,42,38,40,0);
 assert.equal(r,4.1);assert.equal(calls[2][0],42);assert.equal(calls[2][1]+r,38);
 calls.length=0;assert.equal(c.drawReplayBall(canvas,42,38,2,8),2.5);assert.equal(calls[2][1]+2.5,30);
 assert.match(source,/if\(close\)drawReplayBall\(c,x,y,p.scale,rise\);[^]+else\{[^]+ballMarker\(c,x\+3/);
});


test('Hero has different read-only poses for a reception and an interception',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[],rotations=[];
 const keys=['hero-receive-atlas','hero-yard-ready','ready'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k==='hero-receive-atlas'?576:206;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(a){rotations.push(a);},scale(){},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P09',team:0,role:'CM'},show=(kind,amount=.9)=>c.drawDerbyCel(canvas,q,50,80,8,20,false,-1,false,{kind,amount,t:.5});
 const original=JSON.stringify({q,R});
 assert(show('receive'));assert(show('intercept'));assert.equal(rotations.length,0);
 assert.deepEqual(draw.map(d=>d.slice(0,5)),[['hero-receive-atlas',0,0,288,260],['hero-receive-atlas',288,0,288,260]]);
 assert(show('receive',.3));assert.equal(draw.at(-1)[0],'hero-yard-ready');assert.equal(JSON.stringify({q,R}),original);
 R.opts.presentation.reduce=true;assert(show('intercept'));assert.equal(draw.at(-1)[0],'hero-yard-ready');
});

test('Kai keeps his ochre kit through readiness, brace and actual yard dive without borrowing it for another keeper',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[];
 const keys=['kai-keeper-atlas','north-keeper-atlas','nikita-keeper-atlas','keeper-home','keeper-away','dive-home','dive-away'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k.endsWith('-atlas')?768:206;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 let q={id:'P01',team:0,slot:0,role:'GK'};
 const show=pose=>c.drawDerbyCel(canvas,q,50,80,8,20,false,1,false,pose);
 for(const [pose,x,y,h] of [[null,0,0,260],[{kind:'save',dive:.25},256,0,260],[{kind:'save',dive:.75},512,80,180],[null,0,0,260]]){
  assert(show(pose));assert.deepEqual(draw.at(-1).slice(0,5),['kai-keeper-atlas',x,y,256,h]);
 }
 R.opts.presentation.reduce=true;
 assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation.reduce=false;q={...q,team:1};
 for(const [pose,x,y,h] of [[null,0,0,260],[{kind:'save',dive:.2},256,0,260],[{kind:'save',dive:.75},512,80,180]]){
  assert(show(pose));assert.deepEqual(draw.at(-1).slice(0,5),['north-keeper-atlas',x,y,256,h]);
 }
 R.opts.presentation.reduce=true;assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation.reduce=false;R.m={storyFixture:'street',storyDistrictKey:'D-G1'};
 assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[0],'dive-away');
 R.m={storyFixture:'yard'};q={...q,team:0,id:'Y101'};
 for(const [pose,x,y,h] of [[null,0,0,260],[{kind:'save',dive:.2},256,0,260],[{kind:'save',dive:.75},512,80,180]]){
  assert(show(pose));assert.deepEqual(draw.at(-1).slice(0,5),['nikita-keeper-atlas',x,y,256,h]);
 }
 R.opts.presentation.reduce=true;assert(show({kind:'save',dive:.75}));assert.deepEqual(draw.at(-1).slice(0,5),['nikita-keeper-atlas',0,0,256,260]);
 R.opts.presentation.reduce=false;q={...q,team:0};R.m={storyFixture:'street',storyDistrictKey:'D-G1'};
 assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[0],'dive-home');
});

test('Dedicated green yard paint fills only the projected field and rotates with the portrait camera',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ops=[];
 const box=[[0,0],[105,0],[105,68],[0,68]],vm=require('node:vm');
 const scope={polyRect:()=>box,path:(_c,_p,route)=>ops.push(['projected',route])};
 vm.runInNewContext(source.slice(source.indexOf('function yardTurf('),source.indexOf('function yardGroundLight(')),scope);
 const ctx={save(){},restore(){},clip(){ops.push(['clip']);},fillRect(){},translate(...t){ops.push(['translate',...t]);},rotate(...t){ops.push(['rotate',...t]);},drawImage(_img,...args){ops.push(['draw',...args]);}};
 const p={v:(x,y)=>[x*4+22,y*3+7],portrait:false},img={naturalWidth:1000,naturalHeight:600};
 scope.yardTurf(ctx,p,img,true);
 assert.deepEqual(ops,[['projected',box],['clip'],['draw',0,0,1000,600,22,7,420,204]]);
 ops.length=0;scope.yardTurf(ctx,{...p,portrait:true},img,true);
 assert.deepEqual(ops,[['projected',box],['clip'],['translate',22,211],['rotate',-Math.PI/2],['draw',0,0,1000,600,0,0,204,420]]);
 ops.length=0;scope.yardTurf(ctx,p,img,false);
 assert.deepEqual(ops.at(-1),['draw',230,150,550,318,22,7,420,204]);
 assert.match(source,/yardPlate&&fieldKey==='surround'\?\(derbyCel\('yard-turf'\)\?\?derbyCel\('yard-turf-compact'\)/);
 assert.match(source,/if\(field===key\|\|gardenFallback\|\|turf\)R.bg=null/);
});

test('Worn ground belongs to the two goalmouths and practice spots, rotates, darkens in rain and vanishes under snow',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm'),points=[],scale=[],ink=[];
 const scope={path(){},polyRect:()=>[]};vm.runInNewContext(src.slice(src.indexOf('function yardGrassWear('),src.indexOf('function yardGroundLight(')),scope);
 const c={save(){},restore(){},clip(){},translate(...v){points.push(v);},scale(...v){scale.push(v);},createRadialGradient(){return {addColorStop(n,h){if(n===0)ink.push(h)}}},fillRect(){}};
 assert(scope.yardGrassWear(c,{v:(x,y)=>[2*x,3*y],portrait:false},'солнце'));
 assert.deepEqual(points,[[0,102],[210,102],[22,102],[188,102],[105,102]]);assert.match(ink[0],/166,129,70/);assert(Math.abs(scale[0][0]-9.2)<.001&&Math.abs(scale[0][1]-15.3)<.001);
 assert(scope.yardGrassWear(c,{v:(x,y)=>[3*y,2*x],portrait:true},'дождь'));
 assert.deepEqual(points[5],[102,0]);assert(Math.abs(scale[5][0]-15.3)<.001&&Math.abs(scale[5][1]-9.2)<.001);assert.match(ink[5],/62,52,39/);
 assert.equal(scope.yardGrassWear(c,{v:()=>[0,0]},'снег'),false);assert.equal(points.length,10);
 assert.match(src,/if\(grass\)yardGrassWear/);
});

test('Dan draws a real planted block pose only within the yard episode and never compresses the painted posture',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[],scale=[],rot=[];
 const keys=['dan-derby-atlas','dan','rival-a'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k==='dan-derby-atlas'?1024:206;}}};
 require('node:vm').runInNewContext(src.slice(src.indexOf('const derbyCels='),src.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(n){rot.push(n);},scale(...args){scale.push(args);},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P02',team:0,slot:1,role:'DF'},show=(pose,gait=null)=>c.drawDerbyCel(canvas,q,50,80,8,20,false,1,false,pose,gait);
 for(const [pose,gait,offset] of [[null,null,0],[null,{stride:.7,facing:1},256],[null,{stride:-.7,facing:1},512],[{kind:'block',brace:.35},null,0],[{kind:'block',brace:.36},null,768],[null,null,0]]){
  assert(show(pose,gait));assert.deepEqual(draw.at(-1).slice(0,5),['dan-derby-atlas',offset,0,256,260]);
  if(offset===768){assert.deepEqual(scale.at(-1),[1,1]);assert.equal(rot.length,1);}
 }
 R.opts.presentation.reduce=true;assert(show({kind:'block',brace:1}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation={};q.team=1;assert(show(null));assert.equal(draw.at(-1)[0],'rival-a');
 q.team=0;R.m={storyFixture:'street',storyDistrictKey:'D-G1'};assert(show(null));assert.equal(draw.at(-1)[0],'dan');
});

test('North Yard pairs keep a ground stance and a direction-correct stride without taking over other clubs or keepers',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard'},opts:{presentation:{}}},draw=[],scale=[],turn=[];
 const keys=['north-derby-atlas','rival-a','rival-b','keeper-away','lantern-b-ready'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k==='north-derby-atlas'?1024:206;}}};
 require('node:vm').runInNewContext(src.slice(src.indexOf('const derbyCels='),src.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(n){turn.push(n);},scale(...args){scale.push(args);},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'A04',team:1,slot:1,role:'DF'},show=gait=>c.drawDerbyCel(canvas,q,50,80,8,20,false,-1,false,null,gait);
 for(const [slot,gait,offset,flip] of [[1,null,0,1],[1,{facing:-1,stride:.7},256,1],[2,null,512,1],[2,{facing:1,stride:-.7},768,-1],[2,null,512,1]]){
  q.slot=slot;assert(show(gait));assert.deepEqual(draw.at(-1).slice(0,5),['north-derby-atlas',offset,0,256,260]);assert.equal(scale.at(-1)[0],flip);
 }
 assert.equal(turn.length,0);
 R.opts.presentation.reduce=true;assert(show({facing:-1,stride:1}));assert.equal(draw.at(-1)[1],512);
 R.opts.presentation={};q.role='GK';assert(show(null));assert.equal(draw.at(-1)[0],'keeper-away');
 q.role='DF';R.m={storyFixture:'street',storyDistrictKey:'D-G2'};assert(show(null));assert.equal(draw.at(-1)[0],'lantern-b-ready');
});

test('Painted yard goals rise above the pitch, anchor both posts to the real goal line and keep impact on the same coordinates',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm'),scope={};vm.runInNewContext(src.slice(src.indexOf('function yardGoalRoof('),src.indexOf('function stadium('))+src.slice(src.indexOf('function drawGoalPulse('),src.indexOf('function drawMoveGuide(')),scope);
 let path=[],strokes=[],circles=[];
 const c={save(){},restore(){},beginPath(){path=[]},moveTo(...p){path.push(p)},lineTo(...p){path.push(p)},closePath(){},fill(){},stroke(){strokes.push(path)},ellipse(...p){circles.push(p)}};
 const camera={scale:7,v:(x,y)=>[30+x*7,12+y*7]};
 for(const side of [0,105]){
  strokes=[];scope.drawYardGoal(c,camera,side);
  const [a,b,d,e]=strokes.at(-1);
  assert.deepEqual(a,camera.v(side,30.34));assert.deepEqual(e,camera.v(side,37.66));assert.equal(a[0],b[0]);assert.equal(e[0],d[0]);assert(b[1]<a[1]&&d[1]<e[1]);
  assert(strokes.some(s=>s.some(x=>side===0?x[0]<a[0]:x[0]>a[0])));
 }
 strokes=[];scope.drawGoalPulse(c,camera,{x:105,y:34,energy:.7,flex:.48},true);
 assert.deepEqual(circles[0].slice(0,2),camera.v(105,34));
 assert(strokes[0][0][1]<camera.v(105,30.34)[1]);
 circles=[];scope.drawGoalPulse(c,camera,{x:105,y:34,energy:.001,flex:0},true);assert.equal(circles.length,0);
 assert.match(src,/if\(yard&&yardPlate\)\{drawYardGoal/);
});

test('Close replay keeps both posts at a recorded goal and then releases framing before the restart',()=>{
 const P=require('./dist/pitch'),f={motion:{actor:'P09'}};
 for(const [w,h,portrait] of [[960,510,false],[360,260,true],[320,210,true]]){
  for(const x of [0,105]){
   const d=x===0?-1:1,frame={p:{P09:{x:52,y:30}},ball:{x:x+d*1.4,y:35},net:{x,y:35,energy:.7}};
   const before=JSON.stringify(frame),close=P.reviewCloseCamera(f,frame,portrait),p=P.camera(w,h,portrait,close.center,close.zoom);
   assert(close.zoom>2);
   for(const [sx,sy] of [p.v(x,30.34),p.v(x,37.66),p.v(x+d*2.7,38.2),p.v(frame.ball.x,frame.ball.y)])assert(sx>0&&sx<w&&sy>0&&sy<h);
   const restart=P.reviewCloseCamera(f,{...frame,ball:{x:52.5,y:34}},portrait);assert(restart.center.x>35&&restart.center.x<70);
   const saved=P.reviewCloseCamera(f,{...frame,net:null,touch:{...frame.ball,kind:'save'}},portrait);assert(saved.zoom>2);
   assert.equal(JSON.stringify(frame),before);
  }
 }
});

test('Replay shortcut goes to a recorded scoring frame, skips motion without a recorded event and never spends a turn',()=>{
 const P=require('./dist/pitch'),src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const p={P09:{x:63,y:34}},state={p,ball:{x:63,y:34},score:[0,0],owner:'P09'};
 const goal={before:state,mid:{...state,ball:{x:105,y:35},score:[1,0]},end:{...state,score:[1,0]},motion:{actor:'P09',kind:'kick'},shotResult:'goal',duration:3,elapsed:0};
 const before=JSON.stringify(goal),highlight=P.reviewHighlight(goal);
 assert.equal(highlight.key,'goal');assert.equal(highlight.label,'К голу');assert(P.replayFrame({...goal,elapsed:highlight.elapsed}).net.energy>0);
 assert.equal(P.reviewHighlight({before:state,mid:state,end:state,motion:{actor:'P09',kind:'kick'},duration:3}),null);
 const v={slow:true,fx:{...goal},highlight},scope={R:{review:v,panel:{querySelector:()=>null}},ui(){},paint(){},cancelAnimationFrame(){}};vm.runInNewContext('let frameId=1;'+src.slice(src.indexOf('function reviewControl('),src.indexOf('function reviewFrame(')),scope);
 assert(scope.reviewControl('reviewHighlight'));assert.equal(v.fx.elapsed,highlight.elapsed);assert(v.paused&&v.close);assert.equal(JSON.stringify(goal),before);
});

test('Replay range scrubs backward without rebuilding while dragging; commit restores focus and never changes the match',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm');
 const heading={},v={slow:true,paused:false,stamp:1,fx:{elapsed:3,duration:3}},g={serial:7,score:[1,0]};
 let rebuild=0,redrawn=0,cancelled=0,focused=0;
 const el={id:'turn-review-frame',value:'5',setAttribute(k,v){this[k]=v},focus(){focused++}};
 const scope={R:{g,review:v,panel:{querySelector:s=>s==='#turn-review-frame'?el:s==='#turn-review-heading'?heading:null}},ui(){rebuild++},paint(){redrawn++},cancelAnimationFrame(){cancelled++}};
 vm.runInNewContext('let frameId=2;'+src.slice(src.indexOf('function reviewCaption('),src.indexOf('function reviewFrame(')),scope);
 assert(scope.reviewRange({type:'input',target:el}));assert(v.paused);assert.equal(v.fx.elapsed,.625);assert.equal(v.stamp,null);assert.equal(rebuild,0);assert.match(heading.textContent,/кадр 5\/24/);assert.equal(el['aria-valuetext'],'Кадр 5 из 24');
 el.value='2';assert(scope.reviewRange({type:'change',target:el}));assert.equal(v.fx.elapsed,.25);assert.equal(focused,1);assert.equal(rebuild,1);assert.equal(cancelled,2);assert.equal(redrawn,2);assert.deepEqual(g,{serial:7,score:[1,0]});
 el.value='25';assert.equal(scope.reviewRange({type:'change',target:el}),false);assert.equal(v.fx.elapsed,.25);
 assert.match(src,/type="range" id="turn-review-frame" min="0" max="24"/);
});

test('Last replay belongs to a completed turn of the same saved match and is optional on corrupt imports',()=>{
 const MS=require('./dist/matchsave'),g=Turn.create(F.match(setup(),rows,131)),state={};
 const fx=Turn.commit(g,g.serial,'run');assert(fx);assert(Turn.complete(g));
 g.lastReplay=MS.replayRecord(g,fx);assert(g.lastReplay);assert(MS.begin(state,g,'league'));
 const saved=JSON.parse(JSON.stringify(state));
 assert.deepEqual(MS.previousReplay(MS.read(saved).g),fx);
 const bad=structuredClone(saved);bad.pendingMatch.g.lastReplay.fx.mid.p={P09:{y:14}};
 assert(MS.read(bad));assert.equal(MS.previousReplay(MS.read(bad).g),null);
 const stale=structuredClone(saved);stale.pendingMatch.g.lastReplay.event--;
 assert.equal(MS.previousReplay(MS.read(stale).g),null);
 const cross=structuredClone(saved);cross.pendingMatch.g.lastReplay.matchId='other';
 assert.equal(MS.previousReplay(MS.read(cross).g),null);
 delete saved.pendingMatch.g.lastReplay;assert(MS.read(saved));assert.equal(MS.previousReplay(saved.pendingMatch.g),null);
 const src=fs.readFileSync('dist/turnview.js','utf8');
 assert.match(src,/previousReplay:MatchSave.previousReplay\(g\)/);
 assert.match(src,/g.lastReplay=MatchSave.replayRecord\(g,last\)/);
});

test('Shot block is the key frame even when the opposing side completes a pass in the same turn',()=>{
 const P=require('./dist/pitch'),p={P09:{x:67,y:34},A02:{x:76,y:35},A06:{x:61,y:39}},g={score:[0,0],p};
 const blocked={duration:3,elapsed:0,move:'shoot',shotResult:'блок',before:{...g,ball:{x:67,y:34},owner:'P09'},mid:{...g,ball:{x:76,y:35},owner:'A02'},end:{...g,ball:{x:61,y:39},owner:'A06'},
  motion:{actor:'P09',kind:'kick',toward:{x:105,y:34},contact:{id:'A02',kind:'block',point:{x:76,y:35}}},rival:{label:'Пас соперника',result:'передача прошла'}};
 const frames=Array.from({length:23},(_,i)=>P.replayFrame({...blocked,elapsed:blocked.duration*(i+1)/24}));
 assert(frames.some(f=>f.touch?.kind==='block'));assert(frames.some(f=>f.touch?.kind==='receive'));
 const jump=P.reviewHighlight(blocked);assert.equal(jump.key,'block');assert.equal(jump.label,'К блоку');
 const frame=P.replayFrame({...blocked,elapsed:jump.elapsed}),close=P.reviewCloseCamera(blocked,frame,false);
 assert.equal(frame.touch.kind,'block');assert(close.center.x>=74&&close.center.x<=78);
});

test('Yard close-ups extend the illustrated edges without moving the original plate, the field clip or weather',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),scope={};require('node:vm').runInNewContext(src.slice(src.indexOf('function paintYardPlate('),src.indexOf('function yardTurf(')),scope);
 const img={};
 function record(p,extend){
  const calls=[];
  const c=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args])});
  scope.yardScenery(c,p,img,'дождь',extend);
  return calls;
 }
 for(const portrait of [false,true]){
  const p={w:440,h:300,portrait,v:(x,y)=>portrait?[y+44,-x+168]:[x+88,y+46]};
  const old=record(p,false),now=record(p,true);
  const start=old.findIndex(q=>q[0]==='drawImage');
  assert.deepEqual(now.slice(0,start),old.slice(0,start));
  const draws=now.filter(q=>q[0]==='drawImage');
  assert(draws.length>1);assert(draws.every(q=>q.length===6&&q[1]===img));
  assert(now.some(q=>q[0]==='scale'&&(q[1]===-1||q[2]===-1)));
  assert(now.some((q,i)=>q[0]==='translate'&&q[1]===0&&q[2]===0&&now[i+1][1]===1&&now[i+1][2]===1));
  assert.deepEqual(now.find(q=>q[0]==='fillRect'),['fillRect',0,0,440,300]);
  assert.deepEqual(now.find(q=>q[0]==='clip'),['clip','evenodd']);
 }
 assert.match(src,/yardScenery\(c,p,yardPlate,setting\?\.weatherFX===false\?null:R\.m\.weather,fieldKey==='surround'\)/);
});

test('Paused review names only the player who made that actual contact, not the active player or a nearby shirt',()=>{
 const src=fs.readFileSync('dist/turnview.js','utf8'),vm=require('node:vm'),scope={};
 vm.runInNewContext(src.slice(src.indexOf('function replayContact('),src.indexOf('function tag(')),scope);
 const roster=[{id:'P09',name:'Лев Сталь'},{id:'Y101',name:'Никита Белов'},{id:'P10',name:'Рен Солнце'}];
 const p={P09:{x:60,y:32},Y101:{x:4,y:35},P10:{x:60,y:32}},f={p,who:'P09'};
 for(const [id,kind,saveKind,text] of [
  ['Y101','save','catch','Поймал мяч · Никита Белов'],
  ['Y101','save','parry','Сейв · Никита Белов'],
  ['P10','receive',null,'Приём · Рен Солнце'],
  ['P10','block',null,'Блок · Рен Солнце'],
  ['P09','tackle',null,'Отбор · Лев Сталь']
 ])assert.equal(scope.replayContact({...f,touch:{playerId:id,kind,saveKind}},roster)?.text,text);
 for(const touch of [null,{kind:'carry',playerId:'P09'},{kind:'block'},{kind:'save',playerId:'unknown'}])assert.equal(scope.replayContact({...f,touch},roster),null);
 assert.equal(scope.replayContact({...f,p:{P09:p.P09},touch:{playerId:'P10',kind:'receive'}},roster),null);
 assert.match(src,/buttonText\(reviewCaption\(v,m.players\)\)/);
});

test('Opening voice uses an on-device Russian voice only, stops on navigation, and ignores old audio completion',()=>{
 const {makeNarrator}=require('./dist/music.js'),calls=[],states=[];
 let voices=[{lang:'ru-RU',localService:false},{lang:'en-GB',localService:true}];
 const engine={getVoices:()=>voices,addEventListener(e,fn){calls.push(e);fn();},speak:u=>calls.push(u),cancel:()=>calls.push('cancel')};
 const narrator=makeNarrator(engine,class {constructor(text){this.text=text;}});
 assert.equal(narrator.ready(),false);assert.equal(narrator.speak('Пролог'),false);
 assert.deepEqual(calls,[]);
 const local={lang:'ru-RU',localService:true};voices=[...voices,local];
 assert(narrator.ready());narrator.watch(()=>states.push('voices'));
 assert(narrator.speak('Первый пас',v=>states.push(v)));
 const first=calls.at(-1);assert.equal(first.voice,local);assert.equal(first.lang,'ru-RU');assert.equal(first.text,'Первый пас');
 assert(narrator.speak('У поля',v=>states.push(v)));const current=calls.at(-1);assert(narrator.reading());
 first.onend();assert(narrator.reading());current.onerror();assert.equal(narrator.reading(),false);
 narrator.stop();assert.deepEqual(states,['voices',true,false,true,false]);
 assert.equal(calls.filter(x=>x==='cancel').length,1);
 const prologue={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),prologue);
 const O=prologue.window.YardPrologue;
 assert.match(O.openingNarration(1),/гасит пас.*Откройся справа/);
 assert.match(O.opening(1000,Story.firstBalls,1,false,''),/hidden[^>]+data-action="readOpening"/);
 assert.doesNotMatch(O.opening(1000,Story.firstBalls,1,true,'playing'),/data-action="readOpening"/);
 const app=fs.readFileSync('dist/app.js','utf8');
 assert.match(app,/if\(roadState==='first-ball'\)\{warmOpeningArt\(\);updateOpeningVoice\(\);playOpeningPass\(\);\}/);
 assert.match(app,/function stopOpening\(\)\{[^]*?openingNarrator\?\.stop\(\);/);
});

test('Second opening beat has a single short ground pass with distinct contact poses and settles without replaying',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const O=c.window.YardPrologue,at=O.openingPassFrame,start=at(0),release=at(.66),rolling=at(1.07),end=at(2.2);
 assert.equal(start.red,0);assert.equal(start.teal,2);assert.equal(release.red,1);
 assert.equal(release.ball.x,start.ball.x);assert(rolling.ball.x>start.ball.x&&rolling.ball.x<end.ball.x);
 assert.equal(rolling.teal,2);assert.equal(end.teal,5);assert.equal(end.red,4);assert.equal(end.done,true);
 assert.equal(at(1.15).red,4);assert.equal(at(1.57).teal,3);
 assert(end.ball.x-at(1.57).ball.x<5);assert.equal(at(2).ball.y,end.ball.y);
 assert.equal(at(7).ball.x,end.ball.x);assert(Math.abs(end.ball.y-start.ball.y)<23);assert(end.ball.angle>Math.PI);
 assert.doesNotMatch(O.opening(1000,Story.firstBalls,1,false,''),/data-opening-pass/);
 c.window.RisingYardArt={'opening-pass-plate':'/runtime/yard-art-aabbccddeeff001122334455.webp','opening-pass-cels':'/runtime/yard-art-aabbccddeeff001122334466.webp'};
 assert.match(O.opening(1000,Story.firstBalls,1,false,''),/width="960" height="540" data-opening-pass/);
 assert.doesNotMatch(O.opening(1000,Story.firstBalls,0,false,''),/data-opening-pass/);
 assert.doesNotMatch(O.opening(1000,Story.firstBalls,2,false,''),/data-opening-pass/);
});

test('Second-scene foley fires once at the painted foot contacts, never with the music muted or after scene exit',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const cue=c.window.YardPrologue.openingPassCue;
 assert.equal(cue(.65,.66),'pass');assert.equal(cue(.66,.70),null);
 assert.equal(cue(1.56,1.57),'trap');assert.equal(cue(1.58,1.64),null);
 assert.equal(cue(0,2.2),null);
 const Music=require('./dist/music.js'),fx=[];
 class Audio{
  constructor(){this.state='running';this.destination={};}
  createBuffer(){return {copyToChannel(){}};}
  createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
  createBufferSource(){const x={stopped:false,disconnected:false,connect(){},disconnect(){this.disconnected=true;},start(){},stop(){this.stopped=true;}};fx.push(x);return x;}
 }
 const M=Music.makeController(Audio);
 assert.equal(M.openingContact('pass'),false);
 M.sync('intro',25,{gesture:true});assert(M.openingContact('pass'));assert(M.openingContact('trap'));
 assert(Music.contactSamples('pass').length>Music.contactSamples('trap').length);
 assert(Music.contactSamples('pass').some(x=>Math.abs(x)>.15));
 M.sync(null,0);assert(fx.every(x=>x.stopped&&x.disconnected));assert.equal(M.openingContact('trap'),false);
 M.sync('city',25,{gesture:true});assert.equal(M.openingContact('pass'),false);
});

test('Replay the opening pass in place using the decoded art, without overlapping copies or revisiting a chapter',async()=>{
 const src=fs.readFileSync('dist/prologue.js','utf8'),pending=[],newImages=[],contacts=[],blank=()=>{};
 const art={URL:null,RisingYardArt:{'opening-pass-plate':'/runtime/yard-art-aabbccddeeff001122334455.webp','opening-pass-cels':'/runtime/yard-art-aabbccddeeff001122334466.webp'}};
 art.Image=class{set src(url){newImages.push(url);this.naturalWidth=url.includes('4455')?960:1536;this.naturalHeight=url.includes('4455')?540:256;this.onload();}};
 const ctx={window:art,document:{hidden:false},requestAnimationFrame:fn=>pending.push(fn)};
 require('node:vm').runInNewContext(src,ctx);
 const O=art.YardPrologue,button={hidden:true,setAttribute(key,value){this[key]=value;}},canvas={isConnected:true,dataset:{},
  parentElement:{querySelector:()=>button},getContext:()=>new Proxy({}, {get:()=>blank})};
 const tick=t=>{assert.equal(pending.length,1);pending.shift()(t);};
 O.mountOpeningPass(canvas,true);assert.equal(newImages.length,0);assert.equal(O.replayOpeningPass(canvas),false);
 O.mountOpeningPass(canvas,false,k=>contacts.push(k));await new Promise(resolve=>setImmediate(resolve));assert.equal(newImages.length,2);
 tick(1000);tick(1660);tick(2570);tick(3310);assert.equal(canvas.dataset.mounted,'complete');assert.equal(button.hidden,false);
 assert(O.replayOpeningPass(canvas));assert.equal(O.replayOpeningPass(canvas),false);assert.equal(button['aria-disabled'],'true');
 tick(4000);tick(4660);tick(5570);tick(6310);assert.equal(button['aria-disabled'],'false');assert.equal(newImages.length,2);
 assert.deepEqual(contacts,['pass','trap','pass','trap']);
 assert.match(O.opening(800,Story.firstBalls,1,false,''),/aria-label="Повторить передачу"/);
 assert.doesNotMatch(O.opening(800,Story.firstBalls,1,true,'playing'),/aria-label="Повторить передачу"/);
});

test('Opening compares actual first-ball commitments and post-purchase coins before the single choice',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const O=c.window.YardPrologue;
 const h=O.opening(1000,Story.firstBalls,2,false,'');
 assert.match(h,/aria-describedby="first-ball-note-borrow"[^]*На один вечер[^]*можно вернуть/);
 assert.match(h,/aria-describedby="first-ball-note-repair"[^]*Сначала подкачать/);
 assert.match(h,/aria-describedby="first-ball-note-buy"[^]*После покупки останется 965 ◈/);
 assert.match(h,/Любой мяч открывает одну и ту же тренировку/);
 const low=O.opening(34,Story.firstBalls,2,false,'');
 assert.match(low,/data-action="pickFirstBall:buy"[^>]+disabled[^]*Не хватает 1 ◈/);
 assert.doesNotMatch(low,/data-action="pickFirstBall:repair"[^>]+disabled/);
 assert.match(O.opening(35,Story.firstBalls,2,false,''),/После покупки останется 0 ◈/);
 assert.doesNotMatch(O.opening(1000,Story.firstBalls,1,false,''),/first-ball-note-buy/);
});

test('First-ball handoff survives reload after purchase, loan or repair without a second payment or forced replay',()=>{
 for(const route of ['buy','borrow','repair']){
  let s=Story.beginRoad(setup());
  assert(Story.pickFirstBall(s,route));
  if(route==='repair'){assert.equal(Story.deferYardBallReceipt(s),false);assert(Story.pumpFirstBall(s));}
  assert(Story.deferYardBallReceipt(s));
  s=JSON.parse(JSON.stringify(s));
  const coins=s.coins;
  assert.equal(Story.yardBallReceipt(s),route);
  assert.equal(Story.soloShot(s,'left'),null);
  assert.equal(Story.pickFirstBall(s,route),false);
  assert(Story.dismissYardBallReceipt(s));
  s=JSON.parse(JSON.stringify(s));
  assert.equal(Story.yardBallReceipt(s),null);
  assert.equal(Story.dismissYardBallReceipt(s),false);
  assert(Story.soloShot(s,'left').hit);
  assert.equal(Story.deferYardBallReceipt(s),false);
  assert.equal(s.coins,coins);
  assert.equal(coins,route==='buy'?965:1000);
 }
 const old=Story.beginRoad(setup());
 assert(Story.pickFirstBall(old,'borrow'));assert.equal(Story.yardBallReceipt(old),null);assert(Story.soloShot(old,'left').hit);
});

test('Restored solo training explains the last shot, presents the next aim and never replays the previous attempt',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const show=(s,aim=null)=>c.window.YardPrologue.drill(s.campaign.solo.goals,aim,Story.soloTargets[s.campaign.solo.goals],Story.soloLabels,null,null,false,'',null,'borrow',Story.soloTargets,0,null,false,Story.savedSoloShot(s));
 let s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');
 assert.equal(Story.savedSoloShot(s),null);
 Story.soloShot(s,'right');s=JSON.parse(JSON.stringify(s));
 assert.match(show(s),/Цель: левый угол · Последний удар: правый угол · мимо/);
 assert.match(show(s),/data-shot="ready"/);assert.doesNotMatch(show(s),/replayYardShot|data-yard-shot-reaction/);
 assert.doesNotMatch(show(s,'left'),/Последний удар/);
 Story.soloShot(s,'left');s=JSON.parse(JSON.stringify(s));
 assert.match(show(s),/Цель: правый угол · Последний удар: левый угол · попадание/);
 assert.equal(s.campaign.solo.attempts,2);assert.equal(s.campaign.solo.goals,1);
 s.campaign.solo.lastShot.lane='never';assert.equal(Story.savedSoloShot(s),null);
});

test('Both introductory training fields show their day’s weather without hiding goals, pass choices or controls',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);const O=c.window.YardPrologue;
 const solo=(w,on)=>O.drill(0,'left','left',Story.soloLabels,null,null,false,'',null,'borrow',Story.soloTargets,0,null,false,null,w,on);
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const aim of Story.soloTargets)Story.soloShot(s,aim);
 Story.inviteRoad(s,'ren');
 const team=(w,on)=>O.pair(Story.pairScene(s),0,Story.invites.ren,'',null,false,false,'borrow',null,w,on);
 for(const html of [solo('дождь',true),team('дождь',true)])assert.match(html,/data-yard-weather="rain" pointer-events="none"[^]+yard-sky-drops/);
 assert.match(solo('снег',true),/data-yard-weather="snow"[^]+yard-sky-flakes/);
 assert.match(team('туман',true),/data-yard-weather="fog"/);
 for(const html of [solo(undefined,true),team('неизвестно',true),solo('солнце',true),team('гроза',false)])assert.doesNotMatch(html,/yard-sky-(drops|flakes)/);
 assert.match(solo('ветер',true),/data-action="roadKick"[^]+Теперь нажми/);
 assert.match(team('гроза',true),/data-action="roadPair:feet"/);
 assert.doesNotMatch(team('гроза',false),/data-yard-weather=/);
 const app=fs.readFileSync('dist/app.js','utf8');assert.equal((app.match(/F\.forecastWeather\(s.day\),Presentation.read\(s\).weatherFX,Story.heroAlias\(s\)(?=[),])/g)||[]).length,2);
});

test('A borrowed ball can return after the first derby without rewriting what ball was used or rewarding again',()=>{
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);const O=c.window.YardPrologue;
 const s=Story.beginRoad(setup());Story.pickFirstBall(s,'borrow');for(const lane of Story.soloTargets)Story.soloShot(s,lane);
 Story.inviteRoad(s,'ren');for(const a of ['feet','right','shot'])Story.pairChoice(s,a);
 s.campaign.results.yard={score:[0,0],matchId:'yard-story-local'};
 const view=(loan)=>O.aftermath(s.campaign.results.yard,Story.routes,false,null,false,'ren',null,false,null,'солнце',true,null,null,null,loan);
 assert.equal(Story.roadStage(s),'decision');assert.equal(Story.borrowedBallReturn(s),'available');
 assert.match(view('available'),/data-action="giveBackYardBall"/);
 const before=JSON.stringify(s.campaign.results.yard),coins=s.coins,links=JSON.stringify(s.links);
 assert(Story.giveBackBall(s));assert(!Story.giveBackBall(s));
 const reloaded=JSON.parse(JSON.stringify(s));assert(reloaded.campaign.firstBall.returnedAfterMatch);
 assert.equal(Story.borrowedBallReturn(reloaded),'returned');assert.equal(Story.yardMatchBall(reloaded),'borrow');
 assert.equal(JSON.stringify(reloaded.campaign.results.yard),before);assert.equal(reloaded.coins,coins);assert.equal(JSON.stringify(reloaded.links),links);
 assert.doesNotMatch(view('returned-after'),/data-action="giveBackYardBall"/);
 assert.match(view('returned-after'),/Мяч возвращён соседу после дерби/);
 assert.doesNotMatch(view(null),/Вернуть мяч соседу/);
});

test('Bridge rival club has distinct warm-up and real-match poses without borrowing the yard shirts',()=>{
 const roster=['district-port','ready','theo','bridge-a','bridge-b','bridge-a-ready','bridge-b-ready','rival-a','rival-b','lantern-a-ready'];
 const env={window:{RisingYardArt:Object.fromEntries(roster.map((k,i)=>[k,'/runtime/yard-art-'+String(i).padStart(24,'0')+'.webp']))}};
 const P=require('node:vm');P.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),env);
 const f={districtKey:'D-G1',arena:'port',tactics:'high',title:'Тур 1',place:'Под эстакадой',rival:'Мостовая'};
 const h=env.window.YardPrologue.district(f,0,false,'солнце',true,null,null,false,{name:'Прессинг'});
 assert.match(h,/data-district-demo="high"[^]+data-yard-anime-image="bridge-a"[^]+data-yard-anime-image="bridge-b"/);
 assert.doesNotMatch(h,/data-yard-anime-image="rival-[ab]"/);
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'street',storyDistrictKey:'D-G1'},opts:{presentation:{}}},draw=[],scales=[];
 const view={R,window:{RisingYardArt:Object.fromEntries(roster.map(k=>[k,k]))},Image:class{set src(k){this.k=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=206;}}};
 P.runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),view);
 const c={save(){},restore(){},translate(){},rotate(){},scale(...a){scales.push(a);},drawImage(i){draw.push(i.k);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'A02',team:1,slot:1,role:'DF'},show=gait=>view.drawDerbyCel(c,q,45,80,8,20,false,-1,false,null,gait);
 assert(show(null));assert.equal(draw.at(-1),'bridge-a-ready');
 assert(show({facing:1}));assert.equal(draw.at(-1),'bridge-a');assert.equal(scales.at(-1)[0],-1);
 q.slot=2;assert(show(null));assert.equal(draw.at(-1),'bridge-b-ready');
 assert(show({facing:-1}));assert.equal(draw.at(-1),'bridge-b');assert.equal(scales.at(-1)[0],1);
 R.m.storyFixture='yard';assert(show(null));assert.equal(draw.at(-1),'rival-b');
 R.m={storyFixture:'street',storyDistrictKey:'D-G2'};assert(!show(null));
});

test('Bridge goalkeeper uses its own stance, setup and actual dive only under the overpass',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'street',storyDistrictKey:'D-G1',arena:'port'},opts:{presentation:{}}},draw=[];
 const keys=['bridge-keeper-atlas','keeper-away','dive-away','north-keeper-atlas','keeper-home','dive-home'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{
  set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k.endsWith('-atlas')?768:206;}
 }};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(i,...rest){draw.push([i.key,...rest]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'A01',team:1,slot:0,role:'GK'},show=pose=>c.drawDerbyCel(ctx,q,44,75,7,17,false,1,false,pose);
 for(const [pose,x,y,h] of [[null,0,0,260],[{kind:'save',dive:.25},256,0,260],[{kind:'save',dive:.75},512,80,180],[null,0,0,260]]){
  assert(show(pose));assert.deepEqual(draw.at(-1).slice(0,5),['bridge-keeper-atlas',x,y,256,h]);
 }
 R.opts.presentation.reduce=true;assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation.reduce=false;q.team=0;assert(show(null));assert.equal(draw.at(-1)[0],'keeper-home');
 q.team=1;R.m.storyDistrictKey='D-G2';assert(show({kind:'save',dive:.75}));assert.equal(draw.at(-1)[0],'dive-away');
 R.m={storyFixture:'yard'};assert(show(null));assert.equal(draw.at(-1)[0],'north-keeper-atlas');
});

test('Named career from first ball to the first Cup pass preserves the bought ball, derby and scouting result after reload',()=>{
 const Report=require('./dist/matchreport'),reload=o=>JSON.parse(JSON.stringify(o));
 let s=Story.beginRoad(setup());
 assert(Story.nameHero(s,'Лев Сталь'));assert(Story.pickFirstBall(s,'buy'));assert(Story.deferYardBallReceipt(s));
 s=reload(s);assert.equal(Story.yardBallReceipt(s),'buy');assert.equal(s.coins,965);assert(Story.dismissYardBallReceipt(s));
 assert.equal(Story.soloShot(s,'right').hit,false);s=reload(s);
 assert.equal(Story.savedSoloShot(s).hit,false);assert.equal(s.campaign.solo.goals,0);
 for(const a of Story.soloTargets)assert(Story.soloShot(s,a).hit);
 assert(Story.inviteRoad(s,'ren'));for(const a of ['feet','right','shot'])assert(Story.pairChoice(s,a).ok);
 for(const [key,value] of [['recruit','dan'],['captain','ren'],['role','midfield']])assert(Story.pickYard(s,key,value));
 function start(f,seed){
  const m=F.match({...s,weather:F.forecastWeather(s.day,f.arena)},L.opponentRows(rows,L.club(f.club)),seed);
  Object.assign(m,{storyFixture:f.id,storyDistrictKey:f.districtKey,arena:f.arena,opponentName:f.rival,venue:f.place,rivalPlan:f.tactics});
  assert(Squad.dress(s,m,s.formation,false));m.starter=m.control;assert(Story.applyYardSetup(s,m));
  assert.equal(F.get(m,'P09').name,'Лев Сталь');
  const g=Turn.create(m,{short:true});assert(MatchSave.begin(s,g,'short'));return g;
 }
 const oneTurn=g=>{
  const op=Turn.opts(g).find(o=>!o.tired&&!o.offside);
  assert(op,g.phase);assert(Turn.commit(g,g.serial,op.id,op.to??''));assert(Turn.complete(g));assert(MatchSave.update(s,g));
 };
 let g=start(Story.roadFixture(s,'yard'),6284);
 oneTurn(g);const derbyId=g.m.matchId,clock=g.m.time;s=reload(s);g=MatchSave.read(s).g;
 assert.equal(g.m.matchId,derbyId);assert.equal(g.m.time,clock);assert.equal(g.round,1);
 for(let i=0;i<12&&g.phase!=='end';i++){if(g.phase==='half')assert(Turn.half(g));else oneTurn(g);}
 assert.equal(g.phase,'end');assert.equal(MatchSave.settle(s,g,m=>Story.recordRoad(s,m)?1:0),1);
 assert.equal(MatchSave.settle(s,g,()=>assert.fail('derby settled twice')),1);assert(MatchSave.clear(s,derbyId));s=reload(s);
 assert.deepEqual(s.campaign.results.yard.score,g.m.score);assert.equal(s.coins,965);
 assert.equal(Story.districtOpeningPreview(s).rival,'Мостовая');assert(Story.chooseRoad(s,'trial'));
 const f=Story.roadFixture(s,'street');assert.equal(f.districtKey,'D-G1');assert.equal(f.place,'Коробка под эстакадой');
 g=start(f,16);assert.equal(Report.districtScoutObjective(s,g),'Задача тренера: точный пас героем');
 const hero=Turn.active(g);assert.equal(hero.id,'P09');const before=JSON.stringify(g.m);
 const pass=Turn.receiverChoices(g).flatMap(r=>r.options).filter(o=>o.id==='pass'&&o.to!==hero.id&&!o.tired&&!o.offside).sort((a,b)=>b.p-a.p)[0];
 assert(pass);assert(Turn.target(g,pass.to));assert.equal(JSON.stringify(g.m),before);
 assert(Turn.commit(g,g.serial,pass.id,pass.to));assert(Turn.complete(g));assert(MatchSave.update(s,g));s=reload(s);
 g=MatchSave.read(s).g;
 assert.equal(g.timeline.at(-1).completedPass?.to,pass.to);
 const receiver=F.get(g.m,pass.to).name;
 assert.equal(g.timeline.at(-1).completedPass?.name,receiver);
 assert.match(Report.districtScoutObjective(s,g),/^Пас для тренера засчитан · \d+′ · Адресат: /);
 assert(Report.districtScoutObjective(s,g).endsWith(receiver));
 const marked=g.timeline.at(-1);assert.deepEqual(Report.districtPassMap(marked),marked.passMap);
 assert.deepEqual(marked.passMap.from,{x:hero.x,y:hero.y});
 for(let i=0;i<12&&g.phase!=='end';i++){if(g.phase==='half')assert(Turn.half(g));else oneTurn(g);}
 assert.equal(g.phase,'end');const cupId=g.m.matchId;
 assert.equal(MatchSave.settle(s,g,m=>{assert(Story.recordRoad(s,m));assert(Report.record(s,g,'short'));return 1;}),1);
 assert(MatchSave.clear(s,cupId));s=reload(s);
 const next=Story.roadFixture(s,'street');assert.equal(next.districtKey,'D-G2');
 assert.deepEqual(Report.districtScout(s,next),{minute:marked.minute,matchId:cupId,event:marked.event,receiver});
 const row=Report.find(s,cupId).turns.find(r=>r.event===marked.event);assert.deepEqual(Report.districtPassMap(row),marked.passMap);
});

test('First Cup trial guides the next pass only until the named hero meets the coach objective',()=>{
 const r=require('./dist/matchreport');
 const s={campaign:{route:'trial'}},g={m:{storyFixture:'street',storyDistrictKey:'D-G1'},timeline:[]};
 assert(r.districtPassPending(s,g));assert(!r.districtPassPending({campaign:{route:'open'}},g));
 assert(!r.districtPassPending(s,{...g,m:{...g.m,storyDistrictKey:'D-G2'}}));
 g.timeline.push({actorId:'P08',minute:15,completedPass:{to:'P09',move:'pass'}});
 assert(r.districtPassPending(s,g));
 g.timeline.push({actorId:'P09',minute:30,completedPass:{to:'P10',move:'pass'}});
 assert(!r.districtPassPending(s,structuredClone(g)));
 const c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={districtKey:'D-G1',arena:'port',title:'Тур',place:'Поле',rival:'Мостовая'};
 const render=id=>c.window.YardPrologue.district(f,0,false,'солнце',true,{id,changes:[]},null,false,null,null,null,'midfield','Лев Сталь');
 assert.match(render('trial'),/№9, выбери «Кому пасовать», затем «Пас»/);
 assert.doesNotMatch(render('trial'),/Как полузащитник/);
 assert.match(render('open'),/Как полузащитник/);
});

test('Bridge warm-up switches from drawn stance through footwork and back without motion streaks',()=>{
 const vm=require('node:vm'),url='/runtime/yard-art-1234567890abcdef12345678.webp';
 const keys=['district-port','ready','theo','rival-a','rival-b','bridge-a','bridge-b','bridge-a-ready','bridge-b-ready'];
 const c={window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,url]))}};
 vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={districtKey:'D-G1',arena:'port',tactics:'high',title:'Тур 1',place:'Под эстакадой',rival:'Мостовая'};
 const render=(short=false)=>c.window.YardPrologue.district(f,0,short,'солнце',true,null,null,false,{name:'Прессинг'});
 const painted=render(), css=fs.readFileSync('dist/identity.css','utf8');
 for(const actor of ['bridge-a','bridge-b'])assert.match(painted,new RegExp('class="district-stance"[^]*data-yard-anime-image="'+actor+'-ready"[^]*class="district-stride"[^]*data-yard-anime-image="'+actor+'"'));
 assert.equal((painted.match(/data-district-footwork="painted"/g)||[]).length,2);
 assert.doesNotMatch(painted,/district-demo-trace/);assert.match(render(true),/yard-short/);
 assert.match(css,/@keyframes district-plant\{0%,36%,86%,100%\{opacity:1\}10%,50%\{opacity:0\}\}/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.yard-district:not\(\.yard-short\) \[data-district-footwork\].+\{animation:none\}/);
 delete c.window.RisingYardArt['bridge-a-ready'];
 assert.equal((render().match(/data-district-footwork="painted"/g)||[]).length,1);assert.match(render(),/district-demo-trace/);
});

test('Painted Cup warm-up waits for loaded art but releases the fallback on a broken or slow image',async()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync('dist/app.js','utf8');
 const start=source.indexOf('const decodedPracticeArt=new Map();'),end=source.indexOf('function soloScene()',start);
 for(const mode of ['ready','error','timeout','removed']){
  const attrs={'data-district-warmup-art':'waiting'},images=[],callbacks=new Map();
  const frame={getAttribute:k=>attrs[k],setAttribute:(k,v)=>{attrs[k]=v},isConnected:true,
   querySelector:()=>null,querySelectorAll:()=>[1,2].map(x=>({getAttribute:()=>'/art-'+x+'.webp'}))};
  const c={root:{querySelector:()=>frame},window:{Image:class{constructor(){images.push(this)}},
   setTimeout(fn,n){assert.equal(n,2400);callbacks.set(1,fn);return 1},clearTimeout(i){callbacks.delete(i)}}};
  vm.runInNewContext(source.slice(start,end)+';mountPracticeArt();',c);
  assert.equal(attrs['data-district-warmup-art'],'waiting');assert.equal(images.length,2);
  images[0].onload();await Promise.resolve();assert.equal(attrs['data-yard-anime-ready'],undefined);
  if(mode==='removed')frame.isConnected=false;
  if(mode==='timeout'){callbacks.get(1)();assert.equal(attrs['data-district-warmup-art'],'fallback')}
  if(mode==='error')images[1].onerror();else images[1].onload();
  await new Promise(setImmediate);
  assert.equal(attrs['data-district-warmup-art'],mode==='removed'?'waiting':mode==='error'?'fallback':'ready');
  assert.equal(attrs['data-yard-anime-ready'],['ready','timeout'].includes(mode)?'yes':undefined);
  assert.equal(callbacks.size,0);
 }
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/\[data-district-warmup-art=waiting\] \[data-district-demo\] \*\{animation-play-state:paused!important\}/);
});

test('Bridge and Harbor warm-up images override the generic hidden sprite rule, without bypassing the decode gate',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8'),rule=css.match(/\.yard-district \.yard-anime-sprite :is\(([^)]+)\)\{opacity:1\}/);
 assert(rule);
 for(const k of ['bridge-a','bridge-b','bridge-a-ready','bridge-b-ready','harbor-a','harbor-b'])assert(rule[1].split(',').includes('.yard-anime-'+k));
 assert.match(css,/\.yard-anime-court,\.yard-anime-sprite\{visibility:hidden/);
 assert.match(css,/\[data-yard-anime-ready\] :is\(\.yard-anime-court,\.yard-anime-sprite\)\{visibility:visible\}/);
});

test('Cup pre-match keeps the art and launch beside each other only on short landscape viewports',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 const start=css.indexOf('/* A short landscape screen');
 const block=css.slice(start);
 assert(start>0);
 assert.match(block,/@media \(orientation:landscape\) and \(min-width:560px\) and \(max-height:520px\)/);
 assert.match(block,/\.yard-district\.yard-kickoff\{\s*display:grid;grid-template-columns:minmax\(0,1\.3fr\) minmax\(210px,1fr\)/);
 assert.match(block,/\.district-match-actions\{[^}]+overflow:auto/);
 assert.match(block,/\.yard-places button\{min-height:44px/);
 const c={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={districtKey:'D-G1',arena:'port',tactics:'high',title:'Тур 1',place:'Под эстакадой',rival:'Мостовая'};
 const ui=c.window.YardPrologue.district(f,0,false,'солнце',true,{id:'trial',changes:[]},null,false,{name:'Прессинг'});
 assert.match(ui,/yard-district[^]*yard-window[^]*district-match-actions[^]*district-match-core[^]*data-action="roadMatch:street"[^]*district-scout-goal[^]*Тактика: Прессинг/);
});

test('Isolated prologue never downloads the offline game; a normal visit defers registration but still starts it',()=>{
 const vm=require('node:vm'),shell=fs.readFileSync('shell.html','utf8');
 const end=shell.lastIndexOf('</script>'),start=shell.lastIndexOf('<script>',end);
 const script=shell.slice(start+8,end);
 for(const [search,hasIdle,preview] of [['?intro=1&scene=opening',true,true],['?intro=1',false,true],['',true,false],['?update=1',false,false],['?intro=10',true,false]]){
  let load=null,idle=null,requests=[];
  const window={location:{search},addEventListener:(type,cb,opt)=>{assert.equal(type,'load');assert(opt.once);load=cb;},
   setTimeout:(cb,n)=>{assert.equal(n,0);idle=cb}};
  if(hasIdle)window.requestIdleCallback=(cb,opts)=>{assert.equal(opts.timeout,2500);idle=cb};
  vm.runInNewContext(script,{window,navigator:{serviceWorker:{register:(...args)=>{requests.push(args);return Promise.resolve();}}}});
  assert.equal(!!load,!preview);assert.deepEqual(requests,[]);
  if(preview)continue;
  load();assert.deepEqual(requests,[]);assert(idle);idle();
  assert.equal(requests.length,1);assert.equal(requests[0][0],'/offline-worker.js');assert.equal(requests[0][1].scope,'/');
 }
});

test('All six Cup opponents use planted and running artwork, facing their warm-up direction',()=>{
 const c={window:{RisingYardArt:{}}};
 const url='/runtime/yard-art-1234567890abcdef12345678.webp';
 for(const name of ['district-port','district-garden','district-tram','harbor-final-touchline','academy-touchline','ready','theo','rival-a','rival-b'])c.window.RisingYardArt[name]=url;
 const fixtures=[
  ['D-G1','port','high','bridge',['left','left']],['D-G2','garden','possession','lantern',['left','left']],
  ['D-G3','aurora','wide','tram',['left','right']],['D-SF','garden','block','south-park',['right','right']],
  ['D-F','port','counter','harbor',['left','left']],['D-TRY','aurora','center','academy',['left','left']]
 ];
 for(const [,,,club] of fixtures)for(const slot of ['a','b'])for(const suffix of ['','-ready'])c.window.RisingYardArt[club+'-'+slot+suffix]=url;
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 for(const [districtKey,arena,tactics,club,directions] of fixtures){
  const f={districtKey,arena,tactics,title:'Тур',place:'Поле',rival:'Соперник'};
  const ui=c.window.YardPrologue.district(f,0,false,'солнце',true,null,null,false,{name:'Тактика'});
  assert.deepEqual([...ui.matchAll(/data-district-facing="(left|right)"( transform="scale\(-1 1\)")?/g)].map(([,dir,mirror])=>[dir,!!mirror]),directions.map(d=>[d,d==='right']),districtKey);
  for(const slot of ['a','b'])assert.match(ui,new RegExp('data-yard-anime-image="'+club+'-'+slot+'-ready"[^]+data-yard-anime-image="'+club+'-'+slot+'"'),districtKey);
  assert.doesNotMatch(ui,/district-demo-trace/,districtKey);
 }
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/\.yard-anime-sprite :is\(\.district-stance,\.district-stride\) image\{opacity:1\}/);
});

test('The friends who helped with the net appear as painted supporters on the overpass sideline only',()=>{
 const c={window:{RisingYardArt:{}}},url='/runtime/yard-art-1234567890abcdef12345678.webp';
 for(const name of ['district-port','ready','theo','rival-a','rival-b','district-yard-support'])c.window.RisingYardArt[name]=url;
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const f={districtKey:'D-G1',arena:'port',tactics:'high',title:'Тур 1',place:'Под эстакадой',rival:'Мостовая'};
 const show=(id='open',supporters=true,fixture=f)=>c.window.YardPrologue.district(fixture,0,false,'солнце',true,{id,changes:[],supporters},null,false,{name:'Тактика'});
 assert.match(show(),/data-yard-supporters="yes"[^]+yard-practice-vector[^]+data-district-support-art="sideline"[^]+data-yard-anime-image="district-yard-support"/);
 assert.match(show(),/пришли поддержать команду/);
 for(const ui of [show('trial'),show('open',false),show('open',true,{...f,districtKey:'D-G2',arena:'garden'})])assert.doesNotMatch(ui,/data-district-support-art/);
 delete c.window.RisingYardArt['district-yard-support'];assert.match(show(),/пришли с флагом двора/);
 assert.match(fs.readFileSync('dist/identity.css','utf8'),/\.yard-anime-district-yard-support\{opacity:1\}/);
});

test('One failed rival sprite keeps its own fallback without hiding the painted park and the other player',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/app.js','utf8');
 const start=source.indexOf('const decodedPracticeArt=new Map();'),end=source.indexOf('function soloScene()',start);
 const attributes=(attrs={})=>({attrs,isConnected:true,getAttribute:k=>attrs[k],setAttribute:(k,v)=>{attrs[k]=v}});
 const good=attributes(),bad=attributes(),images=[];
 const files=[['district-garden',null],['lantern-a-ready',good],['lantern-a',good],['lantern-b-ready',bad],['lantern-b',bad]];
 const frame=attributes({'data-district-painted':'yes','data-district-warmup-art':'waiting'});
 frame.querySelector=()=>null;
 frame.querySelectorAll=()=>files.map(([key,owner])=>({getAttribute:attr=>attr==='href'?'/'+key+'.webp':key,closest:()=>owner?{parentElement:owner}:null}));
 const c={root:{querySelector:()=>frame},window:{Image:class{constructor(){images.push(this)}},setTimeout:()=>1,clearTimeout(){}}};
 vm.runInNewContext(source.slice(start,end)+';mountPracticeArt();',c);
 images[0].onload();images[1].onload();await new Promise(setImmediate);
 assert.equal(frame.attrs['data-district-backdrop-ready'],'yes');
 assert.equal(good.attrs['data-district-sprite-ready'],undefined);
 images[2].onload();images[3].onload();images[4].onerror();await new Promise(setImmediate);
 assert.equal(good.attrs['data-district-sprite-ready'],'yes');assert.equal(bad.attrs['data-district-sprite-ready'],undefined);
 assert.equal(frame.attrs['data-yard-anime-ready'],undefined);assert.equal(frame.attrs['data-district-warmup-art'],'fallback');
});

test('Hosted package stores art once but delivers the exact self-contained offline file',async()=>{
 const packageBytes=fs.readFileSync('dist/server/index.js'),offline=fs.readFileSync('dist/index.html');
 assert(packageBytes.length<15_000_000,'worker budget: '+packageBytes.length);
 const worker=(await import('data:text/javascript;base64,'+packageBytes.toString('base64'))).default;
 const get=(path,method='GET')=>worker.fetch(new Request('https://game.example'+path,{method}),{});
 const copy=await get('/index.html');
 assert.match(copy.headers.get('content-type'),/^text\/html/);
 assert.deepEqual(Buffer.from(await copy.arrayBuffer()),offline);
 assert.equal(await(await get('/index.html','HEAD')).text(),'');
 const online=await(await get('/')).text(),direct=await(await get('/play-current')).text();
 for(const markup of [online,direct])assert.doesNotMatch(markup,/__RISING_OFFLINE_WEBP_/);
 assert.match(direct,/\/runtime\/yard-art-[a-f0-9]{24}\.webp/);
});

test('A close pass target cannot cover the ball or the active player label on standard and light pitches',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'), paint=source.slice(source.indexOf('function paint(ambient'),source.indexOf('if(R.review?.slow&&R.review.paused)'));
 assert.match(paint,/const picked=q.find[^]+yardFieldTags\(c,p,picked,active,q,s.ball,hints\?\.guide\?\.offside\);/);
 assert.doesNotMatch(paint,/if\(paintedFieldKey[^\n]+yardFieldTags/);
 const from=source.indexOf('function fieldTagTitle('),to=source.indexOf('function ',source.indexOf('function yardFieldTags(')+10);
 const labels=[],ctx={Pitch:require('./dist/pitch')};
 require('node:vm').runInNewContext(source.slice(from,to),ctx);
 for(const width of [225,360,720]){
  labels.length=0;
  const c={save(){},restore(){},beginPath(){},stroke(){},moveTo(){},lineTo(){},fillText(){},fillRect:(left,top,w,h)=>labels.push({left,top,w,h}),measureText:text=>({width:text.length*6})};
  const p={w:width,h:190,scale:4,v:(x,y)=>[x,y]};
  const a={id:'P09',number:9,name:'Лев Сталь',x:100,y:98},b={id:'P10',number:10,name:'Рен Солнце',x:114,y:100};
  ctx.yardFieldTags(c,p,b,a,[a,b],{x:105,y:108},false);
  assert.equal(labels.length,2);
  const touches=(q,r)=>q.left<r.left+r.w&&q.left+q.w>r.left&&q.top<r.top+r.h&&q.top+q.h>r.top;
  for(const r of labels)assert(!touches(r,{left:93,top:96,w:24,h:24}));
  assert(!touches(...labels));
 }
});

test('Cup hero keeps drawn running, planted standing and true ball receive in classic colours',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'street',storyDistrictKey:'D-G2',arena:'garden',clubKit:'classic'},opts:{presentation:{}}},draw=[],flips=[];
 const keys=['hero-run-a','hero-run-b','hero-yard-ready','hero-receive-atlas','ready'];
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{set src(k){this.key=k;this.complete=true;this.naturalHeight=260;this.naturalWidth=k==='hero-receive-atlas'?576:196;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const ctx={save(){},restore(){},translate(){},rotate(){},scale(x){flips.push(x);},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P09',team:0,role:'MF'},show=(pose=null,gait=null)=>c.drawDerbyCel(ctx,q,40,50,8,20,false,1,false,pose,gait);
 assert(show());assert.equal(draw.at(-1)[0],'hero-yard-ready');
 assert(show(null,{stride:-.3,bob:.2,facing:-1}));assert.equal(draw.at(-1)[0],'hero-run-b');assert.equal(flips.at(-1),-1);
 assert(show({kind:'receive',amount:.5,t:.23}));assert.deepEqual(draw.at(-1).slice(0,5),['hero-receive-atlas',0,0,288,260]);
 assert(show({kind:'intercept',amount:.6,t:.32}));assert.deepEqual(draw.at(-1).slice(0,5),['hero-receive-atlas',288,0,288,260]);
 R.opts.presentation.reduce=true;assert(show({kind:'receive',amount:.5,t:.23}));assert.equal(draw.at(-1)[0],'hero-yard-ready');
 R.opts.presentation.contrast=true;assert(!show());R.opts.presentation.contrast=false;
 R.m.clubKit='custom';assert(!show());
});

test('Ren runs in his own blue Cup kit, mirrors direction and plants the boot at the match position',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draw=[],scales=[];
 const R={m:{storyFixture:'street',storyDistrictKey:'D-G1',arena:'port'},opts:{presentation:{}}};
 const assets={'district-ren-run':'run','district-ren-step':'stride','district-home-ren':'stand'};
 const c={R,window:{RisingYardArt:assets},Image:class{set src(k){this.key=k;this.complete=true;this.naturalWidth=174;this.naturalHeight=280;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(x){scales.push(x)},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const ren={id:'P10',team:0,role:'MF'},gait={facing:-1,bob:0,stride:.5};
 const show=g=>c.drawDerbyCel(canvas,ren,30,40,9,20,false,1,false,null,g);
 assert(show(null));assert.equal(draw.at(-1)[0],'stand');
 assert(show(gait));const [key,x,y,w,h]=draw.at(-1);assert.equal(key,'run');assert.equal(scales.at(-1),-1);
 assert(Math.abs(x+w*.86)<1e-8);assert.equal(y+h,0);
 assert(show({...gait,stride:-.5,facing:1}));const [step,sx,sy,sw,sh]=draw.at(-1);
 assert.equal(step,'stride');assert.equal(scales.at(-1),1);
 assert(Math.abs(sx+sw*.36)<1e-8);assert.equal(sy+sh,0);
 delete assets['district-ren-step'];assert(show({...gait,stride:-.5}));assert.equal(draw.at(-1)[0],'run');
 R.opts.presentation.reduce=true;assert(show(gait));assert.equal(draw.at(-1)[0],'stand');
 R.opts.presentation.reduce=false;R.m.clubKit='different';assert(!show(gait));
});

test('The Cup coach names the historical receiver and old anonymous pass receipts still render',()=>{
 const Report=require('./dist/matchreport'),f={districtKey:'D-G2',arena:'garden',title:'Тур 2',place:'Сад',rival:'Фонари'};
 const pass={actorId:'P09',event:4,minute:30,completedPass:{name:'Рен Солнце',to:'P10',move:'pass'}};
 const home={campaign:{route:'trial',district:{group:[{key:'D-G1',day:1,matchId:'saved',opponent:'Мостовая',score:[0,0]}]}},matchReports:[{id:'saved',kind:'district',districtKey:'D-G1',day:1,opponent:'Мостовая',score:[0,0],turns:[pass]}]};
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const render=()=>c.window.YardPrologue.district(f,1,true,'солнце',false,null,null,false,null,null,Report.districtScout(home,f));
 assert.match(render(),/30′\. Адресат: Рен Солнце\.[^]*Показать пас · 30′/);
 pass.completedPass.name='<старое имя>';
 assert.match(render(),/Адресат: &lt;старое имя&gt;/);assert.doesNotMatch(render(),/<старое имя>/);
 delete pass.completedPass.name;assert.doesNotMatch(render(),/Адресат:/);assert.match(render(),/Показать пас · 30′/);
});

test('Coach pass diagram shows actual data and never invents receive points in old protocols',()=>{
 const Report=require('./dist/matchreport'),pass={actorId:'P09',minute:15,completedPass:{to:'P10',move:'pass'},passMap:{from:{x:11,y:22},to:{x:36,y:43}}};
 assert.deepEqual(Report.districtPassMap(pass),pass.passMap);
 const s=fs.readFileSync('dist/app.js','utf8'),vm=require('node:vm'),c={MatchReport:Report};
 vm.runInNewContext(s.slice(s.indexOf('function districtPassDiagram('),s.indexOf("let reportFilter='all'")),c);
 const diagram=c.districtPassDiagram(pass);
 assert.match(diagram,/M11 22L36 43/);assert.match(diagram,/круг отмечает начало, квадрат место приёма/);
 for(const bad of [{...pass,actorId:'P10'},{...pass,passMap:null},{...pass,passMap:{from:{x:-2,y:4},to:{x:3,y:5}}}]){
  assert.equal(Report.districtPassMap(bad),null);assert.equal(c.districtPassDiagram(bad),'');
 }
});

test('Live ordinary pass sounds fire once at release and at actual reception, not on match restore',()=>{
 const Pitch=require('./dist/pitch'),fx={move:'pass',motion:{kind:'pass',contact:{kind:'receive'}},duration:1,elapsed:0};
 assert.deepEqual(Pitch.passAudio(fx).map(q=>q.key),['touch','net']);
 assert.equal(Pitch.passAudio({...fx,motion:{kind:'pass',contact:{kind:'intercept'}}}).length,1);
 assert.deepEqual(Pitch.passAudio({...fx,move:'dragon'}),[]);
 const source=fs.readFileSync('dist/turnview.js','utf8'),played=[],c={
  R:{g:{fx,phase:'show'},opts:{presentation:{volume:75}},fxStamp:0},
  Presentation:{play:(x,v,allowed)=>{if(allowed())played.push([x,v]);}},document:{hidden:false},
  requestAnimationFrame:()=>1,paint(){},finishReplay(){}
 };
 require('node:vm').runInNewContext(source.slice(source.indexOf('function replay(ts)'),source.indexOf('function startReview')),c);
 c.replay(10);c.replay(100);c.replay(180);c.replay(260);assert.deepEqual(played,[]);
 fx.elapsed=0;c.R.contactAudio={fx,rest:Pitch.passAudio(fx)};
 c.replay(320);c.replay(380);assert.deepEqual(played,[]);
 c.replay(440);assert.deepEqual(played,[['touch',75]]);
 for(let t=500;t<800;t+=60)c.replay(t);assert.deepEqual(played,[['touch',75],['net',75]]);
 c.R.g.fx={...fx,elapsed:0};for(let t=820;t<1200;t+=60)c.replay(t);
 assert.equal(played.length,2);
});

test('A shot sounds at the boot frame, a save at keeper contact, and a goal only at the net',()=>{
 const Pitch=require('./dist/pitch'),base={shotResult:'сейв',duration:1,motion:{kind:'kick',contact:{kind:'save'}},before:{score:[0,0]},end:{score:[0,0]}};
 const beats=Pitch.shotAudio(base);assert.deepEqual(beats.map(x=>x.key),['shot','glove']);
 assert(Math.abs(beats[0].at-.56*.19)<1e-8);
 const normalized=(beats[1].at/.56-.19)/.81;
 assert(Math.abs(1-(1-normalized)**1.48-.77)<1e-8);
 assert.deepEqual(Pitch.shotAudio({...base,motion:{kind:'kick',contact:{kind:'block'}}}).map(x=>x.key),['shot','touch']);
 const goal=Pitch.shotAudio({...base,shotResult:'гол',motion:{kind:'kick'},end:{score:[1,0]}});
 assert.deepEqual(goal.map(x=>[x.key,x.at]),[['shot',.56*.19],['goal',.56]]);
 assert.equal(Pitch.shotAudio({...base,special:true}).length,0);
 assert.equal(Pitch.shotAudio({...base,motion:null}).length,0);
});

test('The first Cup coach-marked pass stays in its exact report after later rounds without reappearing before every match',()=>{
 const R=require('./dist/matchreport'),event={event:2,actorId:'P09',minute:15,completedPass:{to:'P10',name:'Рен Солнце',move:'pass'},passMap:{from:{x:10,y:30},to:{x:20,y:40}}};
 const first={key:'D-G1',day:1,matchId:'first',opponent:'Мостовая',score:[0,0]};
 const later={key:'D-G2',day:1,matchId:'later',opponent:'Фонари',score:[1,0]};
 const report={id:'first',kind:'district',districtKey:'D-G1',day:1,opponent:'Мостовая',score:[0,0],turns:[event]};
 const s={campaign:{route:'trial',district:{group:[first,later]}},matchReports:[report]};
 const reopened=JSON.parse(JSON.stringify(s));
 assert.equal(R.districtScout(reopened,{districtKey:'D-G3'}),null);
 assert.equal(R.districtScout(reopened,null),null);
 assert.deepEqual(R.districtScoutArchive(reopened),{minute:15,matchId:'first',event:2,receiver:'Рен Солнце'});
 assert.deepEqual(R.districtPassMap(reopened.matchReports[0].turns[0]),event.passMap);
 assert.match(fs.readFileSync('dist/app.js','utf8'),/districtProof=r.kind==='district'&&r.districtKey==='D-G1'\?MatchReport.districtScoutArchive\(s\):null/);
 reopened.matchReports[0].day=2;assert.equal(R.districtScoutArchive(reopened),null);
 reopened.matchReports[0].day=1;reopened.campaign.route='open';assert.equal(R.districtScoutArchive(reopened),null);
});

test('The painted Aurora stays home across later seasons and does not hide stadium upgrades',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),ctx={};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const paintedDistrictFields='),source.indexOf('function districtLandmark(')),ctx);
 const Stadium=require('./dist/stadium'),s=setup();
 for(const level of [0,1,2,3]){
  const season={version:1,number:27,startDay:121,level};
  const home=L.rounds(season).map((_,i)=>L.fixture(season,i)).find(x=>x.home==='ray');
  const away=L.rounds(season).map((_,i)=>L.fixture(season,i)).find(x=>x.away==='ray');
  const field=f=>({fixture:f.key,arena:f.arena,venue:f.venue,stadium:Stadium.snapshot(s,f)});
  const match=field(home),paint=p=>ctx.paintedFieldKey(p,{});
  assert.equal(paint(match),'city-aurora-overhead');
  assert.equal(paint(field(away)),null);
  assert.equal(paint({...match,stadium:{...match.stadium,level:1}}),null);
  assert.equal(paint({...match,cupKey:'cup-other'}),null);
  assert.equal(paint({...match,fixture:undefined}),null);
  assert.equal(ctx.paintedFieldKey(match,{contrast:true}),null);
 }
});

test('Named home players keep their illustrated animation without repainting visiting teams',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draw=[];
 const m={fixture:'l:27:1',stadium:{fixture:'l:27:1',level:0},arena:'aurora',venue:'Аврора',clubKit:'classic'};
 const R={m,opts:{presentation:{}}};
 const assets=Object.fromEntries(['hero-yard-ready','hero-run-b','district-home-ren','district-ren-step'].map(key=>[key,key]));
 const c={R,window:{RisingYardArt:assets},Image:class{set src(k){this.key=k;this.complete=true;this.naturalWidth=174;this.naturalHeight=280;}}};
 const between=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last));
 require('node:vm').runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const derbyCels=','function sprite('),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(i){draw.push(i.key)},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const show=(id,team,gait,role='MF')=>c.drawDerbyCel(canvas,{id,team,role,slot:2},40,60,8,21,false,1,false,null,gait);
 const step={facing:-1,stride:-.5,bob:0};
 for(const id of ['P09','P10']){assert(show(id,0,null));assert(show(id,0,step));}
 assert.deepEqual(draw,['hero-yard-ready','hero-run-b','district-home-ren','district-ren-step']);
 assert(!show('P09',1,step));assert(!show('P10',0,step,'GK'));assert(!show('P08',0,step));
 R.opts.presentation.reduce=true;assert(show('P09',0,step));assert.equal(draw.at(-1),'hero-yard-ready');
 R.opts.presentation.contrast=true;assert(!show('P09',0,step));R.opts.presentation={};
 m.clubKit='custom';assert(!show('P09',0,step));m.clubKit='classic';
 m.venue='Городские огни';assert(!show('P09',0,step));
});

test('Only the official away visit to Nord loads the painted North Port',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),requested=[],ctx={Image:function(){},derbyCel:key=>requested.push(key)};
 const between=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last));
 require('node:vm').runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const nordLeagueArt=','const derbyCels=')+between('const metroBody=','const districtBodies='),ctx);
 const season={version:1,number:2,startDay:17,level:0},away=L.rounds(season).map((_,i)=>L.fixture(season,i)).find(x=>x.home==='nord');
 const m={fixture:away.key,arena:away.arena,venue:away.venue,opponentName:away.opponent.name};
 assert.equal(ctx.paintedFieldKey(m,{}),'north-port-overhead');
 ctx.prewarmCityDebutArt({},m);
 for(const mode of ['lite','contrast']){
  assert.equal(ctx.paintedFieldKey(m,{[mode]:true}),null);ctx.prewarmCityDebutArt({[mode]:true},m);
 }
 for(const patch of [{fixture:undefined},{arena:'garden'},{venue:'Речная арена'},{opponentName:'Другая команда'},
  {storyFixture:'street'},{storyCity:true},{communityKey:'custom'},{cupKey:'final'},{worldKey:'final'},
  {stadium:{fixture:away.key,level:1}}]){
  assert.equal(ctx.paintedFieldKey({...m,...patch},{}),null);ctx.prewarmCityDebutArt({},{...m,...patch});
 }
 assert.deepEqual(requested,['north-derby-atlas','north-keeper-atlas','rival-a','rival-b','keeper-away','dive-away','north-port-overhead']);
 const art=fs.readFileSync('art/yard-anime/north-port-overhead.webp');assert.equal(art.toString('ascii',8,12),'WEBP');
});

test('Nord league opponents use their real club poses in official home and away games',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draw=[],mirror=[];
 const away={fixture:'L2-R8',arena:'port',venue:'Северный порт',opponentName:'Норд Юнайтед'};
 const R={m:away,opts:{presentation:{}}};
 const assets={'north-derby-atlas':'nord','north-keeper-atlas':'oskar'};
 const c={R,window:{RisingYardArt:assets},Image:class{set src(k){this.key=k;this.complete=true;this.naturalWidth=k==='nord'?1024:768;this.naturalHeight=260;}}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(v){mirror.push(v)},drawImage(i,...args){draw.push([i.key,...args])},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const show=(q,pose,gait)=>c.drawDerbyCel(canvas,q,40,60,8,21,false,1,false,pose,gait);
 const runner={id:'P20',team:1,role:'FW',slot:8},keeper={id:'P12',team:1,role:'GK',slot:0};
 assert(show(runner));assert.deepEqual(draw.at(-1).slice(0,5),['nord',512,0,256,260]);
 assert(show(runner,null,{facing:-1,stride:1,bob:0}));assert.deepEqual(draw.at(-1).slice(0,5),['nord',768,0,256,260]);assert.equal(mirror.at(-1),1);
 assert(show(keeper,{kind:'save',dive:.8}));assert.deepEqual(draw.at(-1).slice(0,5),['oskar',512,80,256,180]);
 R.m={...away,arena:'aurora',venue:'Аврора',stadium:{fixture:away.fixture,level:3}};
 assert(show(keeper));assert.deepEqual(draw.at(-1).slice(0,5),['oskar',0,0,256,260]);
 R.opts.presentation={reduce:true};
 assert(show(runner,null,{facing:-1,stride:1,bob:0}));assert.equal(draw.at(-1)[1],512);
 R.opts.presentation={lite:true};assert(!show(runner));R.opts.presentation={};
 assert(!show({...runner,id:'P201'}));
 for(const patch of [{fixture:undefined},{cupKey:'final'},{communityKey:'test'},{opponentName:'Ривер Клаб'},{venue:'Речная арена'}]){
  R.m={...away,...patch};assert(!show(runner));
 }
});

test('Data saver skips first automatic offline download, but the player can request it from settings',async()=>{
 const vm=require('node:vm'),shell=fs.readFileSync('shell.html','utf8'),app=fs.readFileSync('dist/app.js','utf8');
 const registerCalls=[],sw={register:async(path,options)=>{registerCalls.push([path,options.scope]);return {};},controller:null};
 let launch,idle,saveData=false;
 const nav={serviceWorker:sw,connection:{get saveData(){return saveData}}};
 const boot={navigator:nav,window:{location:{search:''},addEventListener:(name,f)=>{assert.equal(name,'load');launch=f},requestIdleCallback:f=>{idle=f}}};
 vm.runInNewContext(shell.slice(shell.indexOf("if (typeof navigator !== 'undefined'"),shell.lastIndexOf('</script>')),boot);
 launch();saveData=true;idle();assert.deepEqual(registerCalls,[]);
 const elements={'#offline-status':{isConnected:true},'#offline-install':{hidden:true}};
 const c=vm.createContext({navigator:nav,$:key=>elements[key],MessageChannel:class{},caches:{},yardPreview:false});
 vm.runInContext(app.slice(app.indexOf('async function refreshOfflineStatus'),app.indexOf('function releaseFromManifest')),c);
 await c.refreshOfflineStatus();assert.match(elements['#offline-status'].textContent,/Экономия трафика/);
 assert.equal(elements['#offline-install'].hidden,false);
 await c.installOfflineCopy();assert.deepEqual(registerCalls,[['/offline-worker.js','/']]);
 assert.match(elements['#offline-status'].textContent,/Копия загружается/);
 assert.equal(elements['#offline-install'].disabled,false);
 sw.register=async()=>{throw new Error('offline');};
 await c.installOfflineCopy();assert.match(elements['#offline-status'].textContent,/Не удалось/);
 c.yardPreview=true;await c.refreshOfflineStatus();assert.equal(elements['#offline-install'].hidden,true);
 boot.window.location.search='?intro=1';launch=null;vm.runInNewContext(shell.slice(shell.indexOf("if (typeof navigator !== 'undefined'"),shell.lastIndexOf('</script>')),boot);
 assert.equal(launch,null);
});

test('Explicit offline repair rebuilds only the exact active release for a non-preview tab',async()=>{
 const vm=require('node:vm'),handlers={},origin='https://game.example',html='<small id="game-release" data-release="0836">';
 let downloaded=0,cache=null;
 vm.runInNewContext(fs.readFileSync('dist/offline-worker.js','utf8'),{URL,self:{location:{origin},addEventListener:(k,f)=>{handlers[k]=f}},
  fetch:async url=>{assert.equal(url,origin+'/index.html');downloaded++;return new Response(html,{headers:{'content-type':'text/html'}})},
  caches:{match:async()=>cache?.clone(),open:async()=>({put:async(url,r)=>{assert.equal(url,origin+'/');cache=r.clone();}})}});
 const repair=(url,release='0836')=>{let work;const replies=[];
  handlers.message({data:{kind:'offline-copy-install',release},source:{url},ports:[{postMessage:r=>replies.push(r.cached)}],waitUntil:p=>{work=p}});
  return Promise.resolve(work).then(()=>replies);
 };
 assert.deepEqual(await repair(origin+'/?intro=1'),[]);assert.deepEqual(await repair(origin+'/','0787'),[]);
 assert.deepEqual(await repair('https://not-the-game.example/'),[]);assert.equal(downloaded,0);
 assert.deepEqual(await Promise.all([repair(origin+'/'),repair(origin+'/')]),[[true],[true]]);
 assert.equal(downloaded,1);assert.deepEqual(await repair(origin+'/'),[true]);assert.equal(downloaded,1);
});

test('The first national match becomes a permanent story chapter from the settled calendar score',()=>{
 const s=setup(),old=L.ensure(s);s.campaign={version:1,results:{city:{season:1,score:[1,1]}}};
 for(let i=0;i<L.rounds(old).length;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'promotion-'+i,score:[3,0]}));}
 assert(L.rollSeason(s));const f=L.next(s);s.day=f.day;
 assert.equal(L.nationalDebut(s),null);
 assert(!L.record(s,{phase:'PAUSED',fixture:f.key,matchId:'r1',score:[4,0]}));assert(!s.campaign.nationalDebut);
 assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'r1',score:[1,2]}));
 const receipt=L.nationalDebut(s);assert.deepEqual(receipt.score,[1,2]);assert.equal(receipt.name,f.opponent.name);assert.equal(receipt.matchId,'r1');
 assert.equal(receipt.venue,f.venue);assert.equal(receipt.rank,1);
 const oldSave=JSON.parse(JSON.stringify(s));delete oldSave.campaign.nationalDebut;assert.deepEqual(L.nationalDebut(oldSave),receipt);
 const future=JSON.parse(JSON.stringify(s));future.league={number:51,level:3,results:[]};future.leagueHistory=[];future.leagueChronicle=[];
 assert.deepEqual(L.nationalDebut(future),receipt);assert.deepEqual(s.campaign.nationalDebut.score,[1,2]);
 const app=fs.readFileSync('dist/app.js','utf8'),ctx={League:L,MatchReport:require('./dist/matchreport'),s:future,window:{RisingYardArt:{'national-tunnel':'/tunnel.webp'}},reportEscape:v=>v,btn:(k,t)=>'<button data-action="'+k+'">'+t+'</button>'};
 const chapter=require('node:vm').runInNewContext(app.slice(app.indexOf('function nationalDebutChapter'),app.indexOf('function storyPage'))+';nationalDebutChapter()',ctx);
 assert.match(chapter,/сезон 2[^]+Атлетик Рэй 1 : 2[^]+\/tunnel.webp/);assert.doesNotMatch(chapter,/data-action/);
 const play={id:'r1',kind:'league',season:2,day:receipt.day,venue:receipt.venue,opponent:receipt.name,score:[1,2]};
 const source=app.slice(app.indexOf('function nationalDebutChapter'),app.indexOf('function storyPage'))+';nationalDebutChapter()';
 future.matchReports=[{...play,season:3}];assert.doesNotMatch(require('node:vm').runInNewContext(source,ctx),/openNationalDebutReport/);
 future.matchReports=[play];assert.match(require('node:vm').runInNewContext(source,ctx),/data-action="openNationalDebutReport"/);
 for(const patch of [{score:[2,1]},{venue:'другое поле'},{opponent:'другой соперник'},{id:'not-debut'},{day:receipt.day+1},{kind:'cup'}]){
  future.matchReports=[{...play,...patch}];assert.equal(ctx.MatchReport.nationalDebutReport(future,receipt),null);
 }
 future.campaign.nationalDebut.fixture='other';assert.equal(L.nationalDebut(future),null);
});

test('Sora league visit reuses the exact Garden ground and does not preload Cup opponents',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),loaded=[],c={Image:class{},derbyCel:key=>loaded.push(key)};
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 require('node:vm').runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const nordLeagueArt=','const derbyCels=')+between('const metroBody=','const districtBodies='),c);
 const l={number:1,level:0,startDay:1},f=L.rounds(l).map((_,i)=>L.fixture(l,i)).find(x=>x.home==='sora');
 const m={fixture:f.key,arena:f.arena,venue:f.venue,opponentName:f.opponent.name};
 assert.equal(c.paintedFieldKey(m,{}),'district-garden-overhead');c.prewarmCityDebutArt({},m);
 assert.deepEqual(loaded,['sora-league-atlas','sora-keeper-atlas','sora-league-step','district-garden-overhead']);
 for(const patch of [{opponentName:'Тайд Кобальт'},{venue:'Кобальтовый берег'},{fixture:'L2-D1-R1'},{communityKey:'garden'},{worldKey:'garden'}]){
  assert.equal(c.paintedFieldKey({...m,...patch},{}),null);
 }
 assert.equal(c.paintedFieldKey(m,{lite:true}),null);assert.equal(c.paintedFieldKey(m,{contrast:true}),null);
 assert.equal(c.paintedFieldKey({storyFixture:'street',storyDistrictKey:'D-G2',arena:'garden'},{}),'district-garden-overhead');
});

test('The Garden artwork follows match snow, not the city weather or another stadium',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),requests=[],c={Image:class{},derbyCel:key=>requests.push(key),yardMatchCels:['surround','rival-a','rival-b']};
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 require('node:vm').runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const nordLeagueArt=','const derbyCels=')+between('const metroBody=','function drawDerbyCel('),c);
 const g={fixture:'L1-R7',arena:'garden',venue:'Сад фонарей',opponentName:'Сора Сити'},d={storyFixture:'street',storyDistrictKey:'D-G2',arena:'garden'};
 for(const m of [g,d,{...d,storyDistrictKey:'D-SF'}]){
  assert.equal(c.paintedFieldKey({...m,weather:'снег'},{}),'district-garden-snow');
  assert.equal(c.paintedFieldKey({...m,weather:'снег'},{weatherFX:false}),'district-garden-overhead');
  assert.equal(c.paintedFieldKey({...m,weather:'дождь'},{}),'district-garden-overhead');
  assert.equal(c.paintedFieldKey({...m,weather:'снег'},{contrast:true}),null);
 }
 assert.equal(c.paintedFieldKey({...d,storyDistrictKey:'D-G1',weather:'снег'},{}),'district-port-overhead');
 c.prewarmCityDebutArt({},{...g,weather:'снег'});c.prewarmDistrictArt({},'D-G2','снег');
 assert.deepEqual(requests.slice(0,5),['sora-league-atlas','sora-keeper-atlas','sora-league-step','district-garden-snow','district-garden-snow']);
 assert(!requests.includes('district-garden-overhead'));
});

test('Garden lantern light hugs the painted lamps and stays out of play in both orientations',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),c={};
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 require('node:vm').runInNewContext(between('function paintedPlateBounds(','function yardScenery(')+between('function gardenLanterns(','function stadiumLife('),c);
 const P=require('./dist/pitch');
 const draw=(p,snow,t,steady)=>{
  const gradients=[],clips=[];
  c.gardenLanterns({save(){},restore(){},beginPath(){},rect(){},moveTo(){},lineTo(){},closePath(){},
   clip:k=>clips.push(k),fillRect(){},createRadialGradient:(x,y,_z,_x,_y,r)=>{const a=[x,y,r];gradients.push(a);return {addColorStop:(n,v)=>a.push(v)}}},p,snow,t,steady);
  assert.deepEqual(clips,['evenodd']);assert(gradients.length>=3);return gradients;
 };
 for(const p of [P.camera(820,480,false),P.camera(340,470,true)]){
  const art=draw(p,true,0,true),u=.135,v=.118,b=c.paintedPlateBounds(p);
  assert(Math.abs(art[0][0]-(b.left+b.w*(p.portrait?v:u)))<1e-8);
  assert(Math.abs(art[0][1]-(b.top+b.h*(p.portrait?1-u:v)))<1e-8);
  assert.deepEqual(draw(p,true,12,true),art);
  assert.notDeepEqual(draw(p,true,12,false).map(a=>a[3]),art.map(a=>a[3]));
 }
 assert.match(source,/contrast\|\|yard\|\|yardPlate\|\|landmark\?0:7/);
});

test('The compact conditions badge and rain effect agree once the referee resumes a storm-delayed match',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),c={F};
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 require('node:vm').runInNewContext(between('const titleWeather=','const resultLine=')+between('function syncMatchWeather(','function ui(')+between('function weather(c,p)','function replayContact('),c);
 const els=new Map(),find=id=>{if(!els.has(id))els.set(id,{attributes:{},setAttribute(k,v){this.attributes[k]=v}});return els.get(id)};
 const g={m:{weather:'гроза',stormDelay:{resumed:false}},groundRoll:1};
 c.syncMatchWeather(g,find);assert.equal(find('turn-weather-mark').textContent,F.weather['гроза'].icon);
 const before=find('turn-weather-label').textContent;
 c.R={m:g.m,opts:{presentation:{}},g:{windSide:1,fx:null},ambience:0};
 function draw(){const lengths=[],ctx={beginPath(){},stroke(){},moveTo(x,y){this.y=y},lineTo(_x,y){lengths.push(y-this.y)}};c.weather(ctx,{w:420,h:380});return lengths;}
 assert(draw().every(v=>v===11));assert(draw().length>0);
 g.m.stormDelay.resumed=true;c.syncMatchWeather(g,find);
 assert.match(find('turn-weather-label').textContent,/матч возобновлён/);
 assert.match(find('turn-context-summary').attributes['aria-label'],/Условия: .*Гроза.*матч возобновлён/);
 assert.match(find('turn-weather-tip').textContent,/расчёта хода не изменились/);
 assert(draw().every(v=>v===6));assert(draw().length>0);assert.equal(g.m.weather,'гроза');
 g.m.weather=undefined;c.syncMatchWeather(g,find);assert.equal(find('turn-weather-mark').hidden,true);assert.notEqual(find('turn-weather-label').textContent,before);
});

test('Reading match conditions or the last move never triggers hidden gameplay shortcuts',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),actions=[],focused=[],camera=[];
 const detail=id=>({open:false,querySelector:()=>({focus:options=>focused.push([id,options.preventScroll])})});
 const a=detail('conditions'),b=detail('receipt'),host={querySelectorAll:()=>[a,b],querySelector:()=>[a,b].find(x=>x.open)};
 const g=Turn.create(F.match(setup(),rows,36)),before=JSON.stringify(g);
 const c={R:{g,host,visibleMoves:[{id:'pass',to:'P10'}]},action:v=>actions.push(v),T:Turn,syncCameraControls:()=>camera.push('close')};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function activeMatchDetails('),source.indexOf("document.addEventListener('keydown',key)")),c);
 function press(key){let cancelled=false;c.key({key,target:{matches:()=>false,closest:()=>null},preventDefault:()=>{cancelled=true}});return cancelled;}
 a.open=true;assert(!press('1'));assert(!press('q'));assert.deepEqual(actions,[]);
 assert(press('Escape'));assert.equal(a.open,false);assert.deepEqual(focused,[['conditions',true]]);
 assert(press('1'));assert.deepEqual(actions,['play:'+g.serial+':pass:P10']);
 a.open=true;
 const click=(queries)=>c.click({target:{closest:s=>queries[s]??null}});
 click({'button[data-turn]':{dataset:{turn:'camera'}}});assert.equal(a.open,false);assert.equal(actions.at(-1),'camera');
 c.R.cameraOpen=true;a.open=true;
 click({'.turn-context>summary,.turn-receipt>summary':{parentElement:b},'details.turn-context,details.turn-receipt':b});
 assert.equal(a.open,false);assert.equal(c.R.cameraOpen,false);assert.deepEqual(camera,['close']);
 b.open=true;click({'details.turn-context,details.turn-receipt':b,'button[data-turn]':{dataset:{turn:'reviewSlow'}}});
 assert.equal(b.open,true);assert.equal(actions.at(-1),'reviewSlow');
 assert.equal(JSON.stringify(g),before);
});

test('The first locker chapter reveals its own full illustration only when loaded',()=>{
 const source=fs.readFileSync('dist/app.js','utf8'),c={window:{RisingYardArt:{'chapter-locker':'/runtime/chapter.webp'}},Manga:{face:p=>'<svg data-player="'+p.id+'"></svg>'},reportEscape:x=>x};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function storyStageMarkup'),source.indexOf('function storyPage()')),c);
 const render=id=>c.storyStageMarkup({id:'P09'},Story.find(id));
 assert.match(render('locker'),/data-story-illustration="locker"[^]+data-player="P09"[^]+data-player="P10"[^]+class="story-chapter-art"[^]+hidden[^]+Раздевалка/);
 assert.doesNotMatch(render('photos'),/chapter.webp/);
 let load;const marked=[],frame={setAttribute:(...a)=>marked.push(a)};
 const art={naturalWidth:0,isConnected:true,hidden:true,addEventListener:(k,f)=>{assert.equal(k,'load');load=f},closest:()=>frame};
 c.revealStoryStage({querySelector:()=>art});assert.equal(art.hidden,true);load();assert.equal(art.hidden,true);
 art.naturalWidth=1240;art.isConnected=false;load();assert.equal(art.hidden,true);
 art.isConnected=true;load();assert.equal(art.hidden,false);assert.deepEqual(marked,[['data-story-art-ready','yes']]);
});

test('Rens locker choices preview passing, shot and tackle from the exact next-match weather',()=>{
 const chapter=Story.find('locker'),options=chapter.options,s=setup();
 s.day=13;const weather=L.next(s).weather,p=Story.hero(s);p.energy=97;p.stress=42;p.conf=96;
 const before=JSON.stringify(s),drafts=options.map(x=>Story.choicePreview(p,x,weather));
 assert.equal(JSON.stringify(s),before);
 assert(drafts[0].delta.some(x=>x.k==='stress'&&x.to===30));
 assert(drafts[1].delta.some(x=>x.k==='conf'&&x.to===100));
 for(const [i,option] of options.entries()){
  const played=JSON.parse(before),record=Story.choose(played,chapter.id,option.id);
  assert.deepEqual(record.delta,drafts[i].delta);
  assert.deepEqual(drafts[i].skills.map(x=>x.id),['pass','shot','tackle']);
  assert.deepEqual(drafts[i].skills.map(x=>x.after),drafts[i].skills.map(x=>F.skill(Story.hero(played),x.id,weather)));
  assert.equal(played.day,s.day);assert.equal(Story.choose(played,chapter.id,option.id),null);
 }
});

test('The stadium photograph scene shows Emilia, not Lunas portrait, only in its own chapter',()=>{
 const source=fs.readFileSync('dist/app.js','utf8'),c={window:{RisingYardArt:{'chapter-photo':'/runtime/emilia.webp'}},Manga:{face:p=>'<svg data-player="'+p.id+'"></svg>'},reportEscape:x=>x};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function storyStageMarkup'),source.indexOf('function storyPage()')),c);
 const render=id=>c.storyStageMarkup({id:'P09'},Story.find(id));
 const photo=render('photos');
 assert.equal(Story.find('photos').guest.id,F.social.emilia.art);
 assert.match(photo,/data-story-illustration="photos"[^]+data-player="N02"[^]+src="\/runtime\/emilia.webp"[^]+Эмилия показывает снимок/);
 assert.doesNotMatch(photo,/N01/);
 for(const id of ['locker','station','rain'])assert.doesNotMatch(render(id),/emilia.webp/);
 const s=setup();assert.equal(Story.status(s,'photos'),'locked');assert(Story.choose(s,'locker','breathe'));
 assert.equal(Story.status(s,'photos'),'locked');
 const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'photo-fixture',score:[0,0]}));
 assert.equal(Story.status(s,'photos'),'ready');assert(Story.choose(s,'photos','honest'));assert.equal(Story.status(s,'photos'),'seen');
});

test('The rainy training chapter is distinct from the actual match forecast and keeps both choices',()=>{
 const source=fs.readFileSync('dist/app.js','utf8'),c={window:{RisingYardArt:{'chapter-rain':'/runtime/shelter.webp'}},Manga:{face:p=>'<svg data-player="'+p.id+'"></svg>'},reportEscape:x=>x};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function storyStageMarkup'),source.indexOf('function storyPage()')),c);
 const s=setup(),chapter=Story.find('rain'),render=x=>c.storyStageMarkup(Story.hero(s),Story.find(x));
 assert.match(render('rain'),/data-story-illustration="rain"[^]+data-player="P20"[^]+src="\/runtime\/shelter.webp"/);
 assert.doesNotMatch(render('station'),/shelter.webp/);
 s.weather='солнце';const before=JSON.stringify(s);
 Story.choicePreview(Story.hero(s),chapter.options[0],'снег');assert.equal(JSON.stringify(s),before);
 assert.equal(Story.status(s,'rain'),'locked');assert.deepEqual(chapter.options.map(x=>x.id),['drill','recover']);
});

test('Station story reads the actual first national away fixture without advancing the calendar',()=>{
 const s=setup(),old=L.ensure(s);s.campaign={version:1,results:{city:{season:1,score:[1,1]}}};
 for(let i=0;i<L.rounds(old).length;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'rail-old-'+i,score:[3,0]}));}
 assert(Story.choose(s,'locker','play'));assert(Story.choose(s,'photos','listen'));assert(Story.choose(s,'rain','recover'));
 assert.equal(Story.stationFixture(s),null);assert(L.rollSeason(s));
 const before=JSON.stringify(s),away=Story.stationFixture(s);
 assert(away);assert.equal(away.away,'ray');assert.equal(away.key,L.fixture(s.league,away.index).key);
 assert.equal(JSON.stringify(s),before);
 const read=structuredClone(s);assert(Story.choose(read,'station','huddle'));assert.deepEqual(Story.stationFixture(read),away);
 for(let i=0;i<=away.index;i++){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'rail-new-'+i,score:[1,0]}));}
 assert.equal(Story.stationFixture(s),null);
 const src=fs.readFileSync('dist/app.js','utf8');
 const c={window:{RisingYardArt:{'chapter-station':'/runtime/platform.webp'}},Manga:{face:()=>'<svg></svg>'},reportEscape:x=>x};
 require('node:vm').runInNewContext(src.slice(src.indexOf('function storyStageMarkup'),src.indexOf('function storyPage()')),c);
 assert.match(c.storyStageMarkup(Story.hero(s),Story.find('station')),/data-story-illustration="station"[^]+platform.webp[^]+Рен протягивает/);
});

test('A failed story save leaves both answers available; retry commits and the next chapter needs an explicit click',()=>{
 const vm=require('node:vm'),html=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),focus=[];
 let saved=null,fail=false;
 function node(k){
  if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',children:[],classList:{add(){},remove(){}},querySelector(){return null},addEventListener(){},focus(){focus.push(k)}});
  return nodes.get(k);
 }
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},structuredClone,addEventListener(){},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},
  localStorage:{getItem:()=>saved,setItem:(k,v)=>{if(fail)throw Error('quota');saved=v;}}});
 c.window=c;for(const x of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(x[1],c);
 const run=s=>vm.runInContext(s,c),act=k=>run('act('+JSON.stringify(k)+')'),view=()=>node('#root').innerHTML;
 run("League.ensure(s);s.day=League.next(s).day;const firstQA=League.next(s);League.record(s,{phase:'FINISHED',fixture:firstQA.key,matchId:'saved-chapter-fixture',score:[1,0]});save();");
 act('openStory');act('chapter:locker');
 assert.equal(focus.at(-1),'#story-chapter-title');assert.match(view(),/data-action="storyChoose:locker:breathe"/);
 const before=run('JSON.stringify(s)'),disk=saved;fail=true;act('storyChoose:locker:breathe');
 assert.equal(run('JSON.stringify(s)'),before);assert.equal(saved,disk);assert.match(view(),/data-action="storyChoose:locker:play"/);
 fail=false;act('storyChoose:locker:breathe');assert.equal(focus.at(-1),'#story-receipt-title');
 assert.match(view(),/data-action="chapter:photos"[^>]*>Следующая глава/);assert.equal(run('chapterId'),'locker');
 const after=saved;act('storyChoose:locker:breathe');assert.equal(saved,after);
 act('chapter:photos');assert.equal(run('chapterId'),'photos');assert.equal(saved,after);
 act('storyList');assert.equal(focus.at(-1),'[data-action="chapter:photos"]');assert.equal(saved,after);
});

test('Locked chapter cards report only the real remaining prerequisites',()=>{
 const s=setup();L.ensure(s);
 const steps=id=>Story.chapterProgress(s,id).map(x=>x.label);
 const before=JSON.stringify(s);
 assert.deepEqual(steps('photos'),['Пройди главу «Тишина перед свистком».','Матчи чемпионата: 0 из 1.']);
 assert.equal(JSON.stringify(s),before);
 assert(Story.choose(s,'locker','breathe'));
 assert.deepEqual(steps('photos'),['Матчи чемпионата: 0 из 1.']);
 const play=i=>{const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'story-gate-'+i,score:[1,0]}));};
 play(1);
 assert.equal(Story.status(s,'photos'),'ready');assert.deepEqual(steps('photos'),[]);
 assert.deepEqual(steps('rain'),['Пройди главу «Кадр после матча».','Матчи чемпионата: 1 из 3.']);
 assert(Story.choose(s,'photos','honest'));
 play(2);assert.deepEqual(steps('rain'),['Матчи чемпионата: 2 из 3.']);
 play(3);assert.equal(Story.status(s,'rain'),'ready');assert.deepEqual(steps('rain'),[]);
 assert.deepEqual(steps('station'),['Пройди главу «Дождь не выбирает».','Нужно выйти в чемпионат страны.']);
 assert.deepEqual(steps('unlisted'),[]);
});

test('The online 11 by 11 lobby explains the two-account invitation without showing unjoined match controls',()=>{
 const s=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm'),html=fs.readFileSync('worker/field.html','utf8');
 const ctx={};
 vm.runInNewContext(s.slice(s.indexOf(' function fieldLobbyState('),s.indexOf(' function render(fresh=false)')),ctx);
 const account={id:'room',accounts:true},guest={id:'room',guest:true};
 assert.equal(ctx.fieldLobbyState(null,null,false),null);
 assert.match(ctx.fieldLobbyState(account,{joined:false},false).steps,/другим аккаунтом ChatGPT/);
 assert.match(ctx.fieldLobbyState({id:'room'},null,false).steps,/без входа/);
 assert.match(ctx.fieldLobbyState(guest,null,false).heading,/Подключаем/);
 assert.equal(ctx.fieldLobbyState(account,{joined:true},false),null);
 assert.equal(ctx.fieldLobbyState(guest,null,true),null);
 assert.match(s,/\$\('match'\)\.hidden=!v\?\.joined\|\|terminal/);
 assert.match(html,/id="field-wait"[^]+id="invite"[^]+id="match"/);
});

test('Retry after a lost online turn reads the same room once and never sends another move',async()=>{
 const src=fs.readFileSync('worker/field-client.js','utf8'),vm=require('node:vm');
 const select=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const seat={id:'original-room',accounts:true},controls={hidden:true},requests=[],notes=[];
 let complete;
 const reply=new Promise(r=>{complete=r;});
 const statusNode={focus(){notes.push('focus');}};
 const ctx={seat,v:{joined:true,turn:5},navigator:{onLine:true},syncing:false,terminal:false,busy:false,committed:false,timer:0,
  $:id=>id==='status'?statusNode:controls,document:{activeElement:controls},
  req:async(path,method)=>{requests.push([path,method]);return requests.length===1?reply:[{ok:true},{players:[],turn:8}];},apply(d){ctx.v=d;},
  status(){},schedule(){},clearTimeout(){},render(){ctx.paintRetry();},notice:t=>notes.push(t)};
 vm.runInNewContext(select(' function paintRetry(', ' function adjacentViews(')+select(' async function refresh()', ' async function move('),ctx);
 ctx.lost('Ход пока не подтверждён.');assert.equal(controls.hidden,false);
 ctx.navigator.onLine=false;ctx.paintRetry();assert.equal(controls.disabled,true);ctx.retryMatch();assert.equal(requests.length,0);
 ctx.navigator.onLine=true;
 const run=ctx.retryMatch();assert.equal(controls.disabled,true);ctx.retryMatch();assert.equal(requests.length,1);
 complete([{ok:true},{players:[],turn:6}]);await run;
 assert.equal(ctx.seat,seat);assert.equal(ctx.v.turn,6);assert.equal(ctx.syncing,false);assert.equal(controls.hidden,true);
 assert.deepEqual(requests,[['','GET']]);assert(notes.includes('focus'));
 ctx.lost('Нет связи');ctx.committed=true;ctx.retryMatch();assert.equal(requests.length,1);
 ctx.committed=false;ctx.terminal=true;ctx.retryMatch();assert.equal(requests.length,1);
 assert.match(fs.readFileSync('worker/field.html','utf8'),/id="field-retry" type="button" hidden>Сверить матч/);
});

test('Snow falls in two depths while reduced motion also holds wind and rain still',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),c={path(_c,_p,pts){c.wind.push(pts);}};
 require('node:vm').runInNewContext(source.slice(source.indexOf('function weather(c,p)'),source.indexOf('function replayContact(')),c);
 const draw=(kind,t,presentation,fxElapsed=0)=>{
  const out=[];c.wind=[];
  const canvas={fillRect(x,y,w,h){out.push([x,y,w,h,this.fillStyle]);},beginPath(){},stroke(){},
   moveTo(x,y){out.push([x,y]);},lineTo(x,y){out.push([x,y]);}};
  c.R={m:{weather:kind},g:{windSide:1,fx:{elapsed:fxElapsed}},opts:{presentation},ambience:t};
  c.weather(canvas,{w:360,h:480});return JSON.parse(JSON.stringify([...out,...c.wind]));
 };
 assert.deepEqual(new Set(draw('снег',0,{}).map(x=>x[2])),new Set([2.35,1.25]));
 for(const k of ['снег','ветер','дождь']){
  assert.notDeepEqual(draw(k,0,{}),draw(k,1,{}));
  for(const pref of [{reduce:true},{lite:true},{contrast:true}])assert.deepEqual(draw(k,0,pref),draw(k,1,pref,7));
  assert.deepEqual(draw(k,1,{}),draw(k,1,{},7));
 }
 assert.deepEqual(draw('ясно',2,{}),[]);
});

test('Sora City keeps its own animated anime silhouettes in exact fixtures, home and away',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draw=[];
 const season={version:1,number:2,startDay:17,level:0},away=L.rounds(season).map((_,i)=>L.fixture(season,i)).find(x=>x.home==='sora');
 const m={fixture:away.key,arena:away.arena,venue:away.venue,opponentName:away.opponent.name},R={m,opts:{presentation:{}}};
 let ready=true,stepReady=true;
 const c={R,window:{RisingYardArt:{'sora-league-atlas':'sora','sora-league-step':'step'}},Image:class{
  set src(k){this.key=k;this.naturalWidth=k==='step'?512:1024;this.naturalHeight=260;}
  get complete(){return ready&&(this.key!=='step'||stepReady);}
 }};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(i,...args){draw.push([i.key,...args])},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P20',team:1,role:'FW',slot:7},gait={facing:-1,stride:1,bob:0};
 const show=(p=q,g=null)=>c.drawDerbyCel(canvas,p,40,60,8,21,false,1,false,null,g);
 ready=false;assert(!show());assert.deepEqual(draw,[]);ready=true;
 assert(show());assert.deepEqual(draw.at(-1).slice(0,5),['sora',0,0,256,260]);
 assert(show(q,gait));assert.equal(draw.at(-1)[1],256);
 assert(show({...q,slot:8}));assert.equal(draw.at(-1)[1],512);
 assert(show({...q,slot:8},gait));assert.equal(draw.at(-1)[1],768);
 const alternate={...gait,stride:-1};assert(show(q,alternate));assert.deepEqual(draw.at(-1).slice(0,3),['step',0,0]);
 assert(show({...q,slot:8},alternate));assert.deepEqual(draw.at(-1).slice(0,3),['step',256,0]);
 stepReady=false;assert(show(q,alternate));assert.deepEqual(draw.at(-1).slice(0,3),['sora',256,0]);
 R.m={...m,venue:'Аврора',arena:'aurora',stadium:{fixture:m.fixture,level:2}};assert(show(q));assert.equal(draw.at(-1)[0],'sora');
 R.m.stadium.fixture='wrong';assert(!show());R.m=m;
 R.opts.presentation={reduce:true};assert(show(q,gait));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation={lite:true};assert(!show());R.opts.presentation={};
 assert(!show({...q,role:'GK'}));assert(!show({...q,team:0}));assert(!show({...q,id:'Y102'}));
 for(const patch of [{fixture:undefined},{opponentName:'Фонари'},{storyFixture:'street'},{venue:'Аврора'},{cupKey:'final'},{worldKey:'semi'}]){
  R.m={...m,...patch};assert(!show());
 }
 assert.equal(fs.readFileSync('art/yard-anime/sora-league-atlas.webp').toString('ascii',8,12),'WEBP');
});

test('Sora keeper shows the authored crouch and dive toward a real save without replacing other keepers',()=>{
 const source=fs.readFileSync('dist/turnview.js','utf8'),draw=[],direction=[];
 const R={m:{fixture:'L2-R7',arena:'garden',venue:'Сад фонарей',opponentName:'Сора Сити'},opts:{presentation:{}}};
 let ready=false;
 const c={R,window:{RisingYardArt:{'sora-keeper-atlas':'keeper'}},Image:class{
  set src(k){this.key=k;this.naturalWidth=768;this.naturalHeight=260;}
  get complete(){return ready;}
 }};
 require('node:vm').runInNewContext(source.slice(source.indexOf('const derbyCels='),source.indexOf('function sprite(')),c);
 const canvas={save(){},restore(){},translate(){},rotate(){},scale(x){direction.push(x)},drawImage(i,...args){draw.push([i.key,...args])},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P12',team:1,role:'GK',slot:0},show=(pose,facing=-1,p=q)=>c.drawDerbyCel(canvas,p,40,60,8,21,false,facing,false,pose);
 assert(!show());ready=true;
 assert(show());assert.deepEqual(draw.at(-1).slice(0,5),['keeper',0,0,256,260]);assert.equal(direction.at(-1),1);
 assert(show({kind:'save',dive:.2},1));assert.deepEqual(draw.at(-1).slice(0,5),['keeper',256,0,256,260]);assert.equal(direction.at(-1),-1);
 assert(show({kind:'save',dive:.8}));assert.deepEqual(draw.at(-1).slice(0,5),['keeper',512,80,256,180]);
 R.opts.presentation={reduce:true};assert(show({kind:'save',dive:.8}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation={lite:true};assert(!show());R.opts.presentation={};
 assert(!show(null,-1,{...q,id:'P20'}));assert(!show(null,-1,{...q,team:0}));
 R.m.opponentName='Фонари';assert(!show());
 assert.equal(fs.readFileSync('art/yard-anime/sora-keeper-atlas.webp').toString('ascii',8,12),'WEBP');
});

test('The Sora pregame illustration identifies the exact club without substituting for weather or tactics',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/app.js','utf8');
 const l={number:1,level:0,startDay:1},f=L.rounds(l).map((_,i)=>L.fixture(l,i)).find(x=>x.home==='sora');
 const window={RisingYardArt:{'sora-match-briefing':'/runtime/sora.webp'}},ctx={window,s:{day:42},Presentation:{read:()=>({})},reportEscape:String};
 vm.runInNewContext(src.slice(src.indexOf('function leagueRivalPreview('),src.indexOf('function leaguePage(')),ctx);
 const first=ctx.leagueRivalPreview(f);assert.match(first,/data-league-rival="sora".*src="\/runtime\/sora.webp"/);
 assert.match(first,/loading="lazy"/);assert.equal(ctx.leagueRivalPreview({...f,weather:'снег'}),first);
 assert.deepEqual(ctx.s,{day:42});
 for(const bad of [{away:'north'},{home:'ray'},{venue:'Аврора'},{opponent:{name:'Фонари'}},{key:'D-G2'}])assert.equal(ctx.leagueRivalPreview({...f,...bad}),'');
 ctx.Presentation.read=()=>({lite:true});assert.equal(ctx.leagueRivalPreview(f),'');
 ctx.Presentation.read=()=>({contrast:true});assert.equal(ctx.leagueRivalPreview(f),'');
 ctx.Presentation.read=()=>({});delete window.RisingYardArt['sora-match-briefing'];assert.equal(ctx.leagueRivalPreview(f),'');
});

test('Listening to the initial scene reads the whole prologue only after each real local voice completion',()=>{
 const vm=require('node:vm'),html=fs.readFileSync('dist/index.html','utf8'),nodes=new Map(),audio=[];
 let saved=null,localVoice={lang:'ru-RU',localService:true};
 const voiceButton={textContent:'',setAttribute(){},focus(){}};
 function node(k){if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],isConnected:true,addEventListener(){},querySelector(s){return s==='[data-action="readOpening"]'?voiceButton:null;},focus(){}});return nodes.get(k)}
 const c=vm.createContext({document:{querySelector:node,addEventListener(){},hidden:false},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},
  localStorage:{getItem(){return saved;},setItem(k,v){saved=v;}},
  speechSynthesis:{getVoices:()=>[localVoice],speak:u=>audio.push(u),cancel(){},addEventListener(){}},
  SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}});
 c.window=c;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const read=()=>node('#root').innerHTML,act=a=>vm.runInContext('act('+JSON.stringify(a)+')',c);
 const baseline=saved;assert.equal(voiceButton.textContent,'Слушать вступление');assert.equal(audio.length,0);
 act('readOpening');assert.match(read(),/data-opening-step="0"/);assert.equal(audio.length,1);
 audio[0].onend();assert.match(read(),/data-opening-step="1"/);assert.equal(audio.length,2);assert.match(audio[1].text,/гасит пас/);
 audio[0].onend();assert.equal(audio.length,2);
 audio[1].onend();assert.match(read(),/data-opening-step="2"/);assert.equal(audio.length,3);
 audio[2].onend();assert.match(read(),/pickFirstBall:borrow/);assert.equal(audio.length,3);
 assert.equal(saved,baseline);
 act('restartOpening');act('readOpening');audio.at(-1).onerror();assert.match(read(),/data-opening-step="0"/);assert.equal(audio.length,4);
 act('readOpening');const stopped=audio.at(-1);act('readOpening');stopped.onend();assert.match(read(),/data-opening-step="0"/);assert.equal(audio.length,5);
 act('nextOpening');act('readOpening');audio.at(-1).onend();assert.match(read(),/data-opening-step="1"/);
});

test('Snow kicks up only at the real planted touch and remains legible in both pitch orientations',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8');
 const fn=vm.runInNewContext(src.slice(src.indexOf('function drawSnowTouch('),src.indexOf('function drawGoalPulse('))+';drawSnowTouch');
 const P=require('./dist/pitch'),ops=[];
 const canvas={save(){},restore(){},fillRect(...a){ops.push(a);}},touch={kind:'tackle',amount:.6,x:29,y:34};
 for(const p of [P.camera(740,480,false),P.camera(340,470,true)]){
  const [x,y]=p.v(touch.x,touch.y);
  ops.length=0;
  for(const pref of [{weatherFX:false},{contrast:true},{lite:true},{reduce:true}])assert(!fn(canvas,p,touch,'снег',pref));
  assert(!fn(canvas,p,touch,'дождь',{}));assert(!fn(canvas,p,null,'снег',{}));
  for(const kind of ['save','block','header'])assert(!fn(canvas,p,{...touch,kind},'снег',{}));
  assert(!fn(canvas,p,{...touch,amount:0},'снег',{}));assert.equal(ops.length,0);
  assert(fn(canvas,p,touch,'снег',{}));assert.equal(ops.length,6);
  assert(ops.every(([u,v])=>Math.abs(u-x)<8&&Math.abs(v-y)<6));
  ops.length=0;assert(fn(canvas,p,{...touch,kind:'carry'},'снег',{}));assert.equal(ops.length,3);
 }
 assert.match(src,/drawSnowTouch\(c,p,s\.touch,R\.m\.weather,R\.opts\.presentation\)/);
});

test('The chosen name is used from the first ball through the paired drill, team choices and derby briefing',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const get=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null}});return nodes.get(k);};
 const ctx=vm.createContext({document:{querySelector:get,addEventListener(){}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
 ctx.window=ctx;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
 const s=Story.beginRoad(setup()),view=(pattern,storyOverride='')=>{
  ctx.fixture=JSON.parse(JSON.stringify(s));vm.runInContext("s=fixture;"+storyOverride+"career()",ctx);
  const html=get('#root').innerHTML;assert.match(html,pattern);assert.doesNotMatch(html,/>Алекс(?:<| |,)|позицию Алекса/);return html;
 };
 assert(Story.nameHero(s,'Лев Сталь'));assert(Story.pickFirstBall(s,'borrow'));
 view(/Лев Сталь, вот мяч/,"yardBallArrival='borrow';");
 for(const t of Story.soloTargets)assert(Story.soloShot(s,t).hit);
 assert(Story.inviteRoad(s,'ren'));view(/yard-pair-name[^>]*>Лев Сталь<[^]+roadPair:feet/);
 for(const t of ['feet','right','shot'])assert(Story.pairChoice(s,t).ok);
 view(/Кого позвать в команду/);assert(Story.pickYard(s,'recruit','kai'));
 view(/Кто поведёт команду/);assert(Story.pickYard(s,'captain','kai'));
 view(/Где ты сыграешь[^]+Лев Сталь впереди/);assert(Story.pickYard(s,'role','forward'));
 view(/data-yard-kickoff-player="alex"[^]+>Лев Сталь<[^]+Ты начнёшь с мячом[^]+Изменить свою позицию/);
 assert.equal(Story.hero(s).id,'P09');
});

test('The attack direction next to the clock follows the actual projected goal before and after halftime',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8'),c={F};
 vm.runInNewContext(src.slice(src.indexOf('function attackDirection('),src.indexOf('function shell(')),c);
 const p=require('./dist/pitch'),m=F.match(setup(),rows,813),g=Turn.create(m),before=JSON.stringify(g);
 const spell={};const badge={hidden:true,getAttribute:k=>spell[k],setAttribute(k,v){spell[k]=v;}};
 const R={g,host:{querySelector:id=>id==='#turn-attack-direction'?badge:null},size:{portrait:false}};
 for(const isPortrait of [false,true])for(const half of [1,2]){
  R.size.portrait=isPortrait;m.half=half;c.syncAttackDirection(R);assert.equal(badge.hidden,false);
  const screen=p.camera(420,480,isPortrait),target=screen.v(F.dir(m,{team:0})>0?105:0,34),center=screen.v(52.5,34);
  assert.equal(badge.textContent,isPortrait?(target[1]<center[1]?'↑':'↓'):(target[0]<center[0]?'←':'→'));
  assert.match(spell['aria-label'],/Атакуем ворота/);
 }
 for(const phase of ['half','storm','show','end','shoot']){
  g.phase=phase;c.syncAttackDirection(R);assert.equal(badge.hidden,true);
 }
 g.phase='choose';m.half=1;
 for(const key of ['manual','review']){R[key]=true;c.syncAttackDirection(R);assert.equal(badge.hidden,true);R[key]=false;}
 g.restart={kind:'pen'};c.syncAttackDirection(R);assert.equal(badge.hidden,true);
 g.restart=JSON.parse(before).restart;assert.equal(JSON.stringify(g),before);
 assert.match(src,/id="turn-clock">00′<\/small><span id="turn-attack-direction"/);
});

test('The painted Lisbon arena follows the real international away fixture, not every club with a lighthouse',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8'),loaded=[],c={Image:class{},derbyCel:key=>loaded.push(key)};
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 vm.runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const nordLeagueArt=','const derbyCels=')+between('const metroBody=','const districtBodies='),c);
 const season={version:1,number:3,startDay:17,level:2},games=L.rounds(season).map((_,i)=>L.fixture(season,i)),away=games.find(f=>f.home==='division-2-1');
 const match=f=>({fixture:f.key,arena:f.arena,venue:f.venue,surface:f.surface??f.arena,fixturePlace:f.place,opponentName:f.opponent.name});
 const m=match(away),before=JSON.stringify(m);
 assert.equal(c.paintedFieldKey(m,{}),'lisbon-harbor-overhead');c.prewarmCityDebutArt({},m);assert.deepEqual(loaded,['lisbon-outfield-atlas','lisbon-keeper-atlas','lisbon-harbor-overhead']);
 for(const f of games.filter(f=>f!==away))assert.notEqual(c.paintedFieldKey(match(f),{}),'lisbon-harbor-overhead');
 for(const patch of [{fixture:'L1-D1-R3'},{fixturePlace:'Италия · Милан'},{surface:'ember'},{opponentName:'Метро Старз'},{venue:'Северный порт'},{storyFixture:'street'},{worldKey:'final'},{stadium:{fixture:m.fixture}}]){
  assert.notEqual(c.paintedFieldKey({...m,...patch},{}),'lisbon-harbor-overhead');
 }
 assert.equal(c.paintedFieldKey(m,{contrast:true}),null);assert.equal(c.paintedFieldKey(m,{lite:true}),null);assert.equal(JSON.stringify(m),before);
 const app=fs.readFileSync('dist/app.js','utf8'),ctx={s:{},Stadium:{snapshot:()=>null},Story:{roadStage:()=>null},TurnView:c,Presentation:{read:()=>({})},reportEscape:String,window:{RisingYardArt:{'lisbon-harbor-overhead':'/art.webp'}}};
 vm.runInNewContext(app.slice(app.indexOf('function leagueVenueContext('),app.indexOf('function leagueRivalPreview(')),ctx);
 assert.match(ctx.leagueVenuePreview(away),/data-venue-preview="lisbon-harbor-overhead"[^]+Красный мост[^]+Маяк/);
});

test('Port Lisbon has ground-aligned independent poses in both fixtures and preserves others’ shirts',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8'),draw=[],mirror=[];
 const between=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const m={fixture:'L3-D2-R6',arena:'ember',venue:'Маяк',surface:'coastal',fixturePlace:'Португалия · Лиссабон',opponentName:'Порт Лиссабон'};
 const R={m,opts:{presentation:{}}};let ready=false;
 const c={R,window:{RisingYardArt:{'lisbon-outfield-atlas':'lisbon'}},Image:class{
  set src(k){this.key=k;this.naturalWidth=1024;this.naturalHeight=260;}
  get complete(){return ready;}
 }};
 vm.runInNewContext(between('const paintedDistrictFields=','function districtLandmark(')+between('const derbyCels=','function sprite('),c);
 const can={save(){},restore(){},translate(){},rotate(){},scale(x){mirror.push(x)},drawImage(i,...args){draw.push([i.key,...args]);},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P20',team:1,slot:7,role:'FW'},g={facing:1,bob:0,stride:1};
 const show=(player=q,gait=null)=>c.drawDerbyCel(can,player,28,51,8,20,false,-1,false,null,gait);
 assert(!show());ready=true;assert(show());assert.equal(draw.at(-1)[1],0);
 assert(show(q,g));assert.equal(draw.at(-1)[1],256);assert.equal(mirror.at(-1),-1);
 assert(show({...q,slot:8},g));assert.equal(draw.at(-1)[1],768);
 R.opts.presentation={reduce:true};assert(show(q,g));assert.equal(draw.at(-1)[1],0);R.opts.presentation={};
 assert(!show({...q,role:'GK'}));assert(!show({...q,team:0}));assert(!show({...q,id:'Y102'}));
 R.m={...m,venue:'Аврора',arena:'aurora',stadium:{fixture:m.fixture,level:2}};assert(show());
 R.m={...R.m,opponentName:'Метро Старз'};assert(!show());
});

test('The Lisbon keeper stays in his yellow kit across actual save poses and orientation changes',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8'),draw=[],facing=[];
 const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const m={fixture:'L3-D2-R6',arena:'ember',venue:'Маяк',surface:'coastal',fixturePlace:'Португалия · Лиссабон',opponentName:'Порт Лиссабон'};
 const R={m,opts:{presentation:{}}};
 const c={R,window:{RisingYardArt:{'lisbon-keeper-atlas':'lisbon'}},Image:class{set src(k){this.key=k;this.complete=true;this.naturalWidth=768;this.naturalHeight=260;}}};
 vm.runInNewContext(part('const paintedDistrictFields=','function districtLandmark(')+part('const derbyCels=','function sprite('),c);
 const ctx={save(){},restore(){},translate(){},scale(x){facing.push(x)},drawImage(img,...a){draw.push([img.key,...a])},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 const q={id:'P12',team:1,role:'GK'},show=(p=null,dir=1,who=q)=>c.drawDerbyCel(ctx,who,24,37,6,21,false,dir,false,p);
 assert(show(null,-1));assert.deepEqual(draw.at(-1).slice(0,5),['lisbon',0,0,256,260]);assert.equal(facing.at(-1),1);
 assert(show({kind:'save',dive:.14}));assert.equal(draw.at(-1)[1],256);assert.equal(facing.at(-1),-1);
 assert(show({kind:'save',dive:.53},-1));assert.deepEqual(draw.at(-1).slice(0,5),['lisbon',512,80,256,180]);
 R.opts.presentation={reduce:true};assert(show({kind:'save',dive:.8}));assert.equal(draw.at(-1)[1],0);
 R.opts.presentation={contrast:true};assert(!show());R.opts.presentation={};
 assert(!show(null,1,{...q,team:0}));assert(!show(null,1,{...q,id:'P17'}));
 R.m={...m,arena:'aurora',venue:'Аврора',stadium:{fixture:m.fixture,level:2}};assert(show());
 R.m={...m,fixture:'L4-D3-R6'};assert(!show());
});

test('The pre-match footing and in-match conditions use the exact movement multiplier without altering saves',()=>{
 const vm=require('node:vm'),app=fs.readFileSync('dist/app.js','utf8'),view=fs.readFileSync('dist/turnview.js','utf8');
 const c={T:Turn,Tactical:Turn};
 vm.runInNewContext(app.slice(app.indexOf('function fixtureFooting('),app.indexOf('function weatherBriefing(')),c);
 vm.runInNewContext(view.slice(view.indexOf('function syncFieldStep('),view.indexOf('function ui(')),c);
 const l={version:1,number:3,level:2,startDay:18},games=L.rounds(l).map((_,i)=>L.fixture(l,i)),f=games.find(x=>x.home==='division-2-1');
 const m=F.match(setup(),rows,818);const g=Turn.create(m);g.m.surface=f.surface;const p=Turn.active(g);
 const condition={};const find=()=>condition;const get=(weather,surface)=>{g.m.weather=weather;g.m.surface=surface;return Turn.speed(g,p);};
 for(const [weather,surface] of [['солнце','coastal'],['дождь','coastal'],['снег','garden'],['солнце','aurora']]){
  // Keep the same player's weather when comparing raw surface+weather effect.
  const value=get(weather,surface),baseline=get(weather,'aurora')/(F.weather[weather].speed??1);
  const percent=Math.round(100*(value/baseline-1));
  get(weather,surface);const snap=JSON.stringify(g);
  c.syncFieldStep(g,find);const expected=percent===0?'Обычная длина шага':'Длина шага '+(percent>0?'+':'−')+Math.abs(percent)+'%';
  assert.equal(condition.textContent,expected);assert.equal(condition.hidden,false);
  const html=c.fixtureFooting({...f,weather,surface});assert(html.includes(expected));
  assert.equal(JSON.stringify(g),snap);
 }
 g.m.weather='custom';c.syncFieldStep(g,find);assert.equal(condition.hidden,true);assert.equal(c.fixtureFooting({...f,weather:'custom'}),'');
});

test('Very narrow landscape keeps the field alongside the tray without shrinking touch targets',()=>{
 const css=fs.readFileSync('dist/identity.css','utf8');
 const narrow=css.slice(css.indexOf('/* A 420–489 px wide landscape viewport')).split('\n}')[0];
 assert.match(narrow,/\(orientation:landscape\) and \(min-width:420px\) and \(max-width:489px\) and \(min-height:300px\)/);
 assert.match(narrow,/\.turn-layout\{grid-template-columns:minmax\(0,1fr\) minmax\(180px,43%\)/);
 assert.match(narrow,/\.turn-context summary\{flex-shrink:0;min-width:44px;min-height:44px/);
 assert.match(css,/\(orientation:landscape\) and \(min-width:420px\) and \(max-width:1000px\) and \(min-height:300px\)[^]+\.turn-layout\{grid-area:2\/1\/3\/3/);
 assert.doesNotMatch(narrow,/overflow:hidden|pointer-events:none/);
 const P=require('./dist/pitch');
 for(const viewport of [420,440,480,489]){
  // Minimum width after shell gutters/gap and the flexible columns.
  const free=viewport-18,panel=Math.max(180,free*.43),playable=free-panel;
  const cam=P.camera(playable,210,false),left=cam.v(0,34),right=cam.v(105,34);
  assert(playable>=220);assert(left[0]>0&&right[0]<playable);
 }
});

test('Restarts name the actual set play and the side with the ball without consuming a turn',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8'),r=vm.runInNewContext(src.slice(src.indexOf('function restartDisplay('),src.indexOf('function yardMatchCue('))+';restartDisplay',{T:Turn});
 for(const [kind,title] of Object.entries({kickoff:'Розыгрыш с центра',offside:'Свободный удар',free:'Штрафной',pen:'Пенальти',throwin:'Вбрасывание',corner:'Угловой',goalkick:'Удар от ворот'})){
  for(const [team,owner] of [[0,'Наш мяч'],[1,'Мяч соперника']]){
   const state={kind,team,point:{x:5,y:6}},before=JSON.stringify(state),html=r(state);
   assert.match(html,new RegExp('role="status"><strong>'+title+'</strong>.*data-side="'+team+'">'+owner));
   assert.equal(JSON.stringify(state),before);
  }
 }
 for(const x of [null,{}, {kind:'bad'},{kind:'__proto__'}])assert.equal(r(x),'');
 assert.match(src,/\+restartDisplay\(g\.restart\)\+toolbar/);
});

test('Tapping an unavailable teammate never redirects a pass to a nearby shirt',()=>{
 const P=require('./dist/pitch'),off={id:'P10',x:100,y:100,eligible:false},free={id:'P09',x:119,y:100,eligible:true};
 const entries=[off,free],before=JSON.stringify(entries);
 assert.deepEqual(P.passHit(entries,100,100,{touch:true}),{kind:'blocked',ids:['P10']});
 assert.deepEqual(P.passHit(entries,119,100,{touch:true}),{kind:'direct',ids:['P09']});
 assert.deepEqual(P.passHit(entries,110,100,{touch:true}),{kind:'choice',ids:['P09','P10']});
 assert.deepEqual(P.passHit([...entries].reverse(),110,100,{touch:true}),{kind:'choice',ids:['P09','P10']});
 assert.deepEqual(P.passHit(entries,100,100,{touch:false,scale:3}),{kind:'blocked',ids:['P10']});
 assert.deepEqual(P.passHit(entries,180,100,{touch:true}),{kind:'empty',ids:[]});
 assert.equal(JSON.stringify(entries),before);
 const src=fs.readFileSync('dist/turnview.js','utf8');
 assert.match(src,/\(at\?Pitch.passHit:Pitch.hit\)\(selectable,x,y,tap\)/);
 const blocked=src.slice(src.indexOf("else if(selection.kind==='blocked')"),src.indexOf(" R.moreActions=false;ui();paint();"));
 assert.match(blocked,/R.nearby=selection.ids/);assert.doesNotMatch(blocked.split('}else')[0],/T\.(?:target|commit|plan)\(/);
});

test('Saved match banner names the restart and side even after reload, without advancing the pending match',()=>{
 const vm=require('node:vm'),a=fs.readFileSync('dist/app.js','utf8'),source=a.slice(a.indexOf('function matchBanner('),a.indexOf('function applyMatchResult('));
 const ctx={Tactical:Turn,F,reportEscape:String,btn:(_a,n)=>n};
 vm.runInNewContext(source,ctx);
 const m=F.match(setup(),rows,822),g=Turn.create(m);
 for(const [kind,team] of [['corner',1],['throwin',0],['pen',1]]){
  g.restart={kind,team,point:{x:0,y:34}};g.m.owner=team?'P12':'P09';
  const pending=JSON.parse(JSON.stringify({g})),before=JSON.stringify(pending),info=Turn.restartInfo(pending.g.restart);
  const out=ctx.matchBanner(pending,true);assert(out.includes(info.title+' · '+info.owner));
  assert.match(out,/Продолжить матч/);assert.equal(JSON.stringify(pending),before);
 }
 g.phase='half';assert.match(ctx.matchBanner({g}),/Перед вторым таймом/);assert.doesNotMatch(ctx.matchBanner({g}),/Пенальти · Мяч соперника/);
});

test('The opening pass freezes in a background tab and can be replayed without a skipped touch',async()=>{
 const src=fs.readFileSync('dist/prologue.js','utf8'),pending=[],images=[],contacts=[],blank=()=>{};
 const win={RisingYardArt:{'opening-pass-plate':'/runtime/yard-art-aabbccddeeff001122334455.webp','opening-pass-cels':'/runtime/yard-art-aabbccddeeff001122334466.webp'}};
 win.Image=class{set src(url){images.push(url);this.naturalWidth=url.includes('4455')?960:1536;this.naturalHeight=url.includes('4455')?540:256;this.onload();}};
 const document={hidden:false};
 require('node:vm').runInNewContext(src,{window:win,document,requestAnimationFrame:cb=>pending.push(cb)});
 const O=win.YardPrologue,button={hidden:true,setAttribute(k,v){this[k]=v;}};
 const canvas={isConnected:true,dataset:{},parentElement:{querySelector:()=>button},getContext:()=>new Proxy({}, {get:()=>blank})};
 const tick=t=>pending.shift()(t);
 O.mountOpeningPass(canvas,false,x=>contacts.push(x));await new Promise(setImmediate);
 tick(10);document.hidden=true;assert(O.pauseOpeningPass(canvas));assert.equal(canvas.dataset.mounted,'paused');
 assert.equal(canvas.dataset.openingDrawn,'yes');assert.equal(button.hidden,false);tick(5000);assert.deepEqual(contacts,[]);
 assert(!O.replayOpeningPass(canvas));document.hidden=false;assert.equal(pending.length,0);
 assert(O.replayOpeningPass(canvas));assert(!O.replayOpeningPass(canvas));
 tick(6000);tick(6660);tick(7570);tick(8310);
 assert.equal(canvas.dataset.mounted,'complete');assert.deepEqual(contacts,['pass','trap']);assert.equal(images.length,2);
 const hiddenCanvas={...canvas,dataset:{}};O.mountOpeningPass(hiddenCanvas);assert.equal(O.pauseOpeningPass(hiddenCanvas),false);
 await new Promise(setImmediate);
 assert.equal(hiddenCanvas.dataset.mounted,'paused');assert.equal(hiddenCanvas.dataset.openingDrawn,undefined);assert.equal(pending.length,0);
});

test('Backgrounding a musical prologue replaces only the controls, preserving its paused field canvas',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/app.js','utf8'),a=src.indexOf('function preserveOpeningFrame('),b=src.indexOf('function showOpening(',a);
 const preserve=vm.runInNewContext(src.slice(a,b)+';preserveOpeningFrame');
 const changes=[],canvas={dataset:{mounted:'paused'},isConnected:true,frames:6};
 const button={hidden:true,setAttribute(k,v){this[k]=v;}},nextCopy={control:'Дальше'};
 const source={content:{querySelector:k=>k==='.story-opening-copy'?nextCopy:button}};
 const doc={createElement:k=>{assert.equal(k,'template');return source;}};
 const frame={querySelector:k=>k==='[data-opening-pass]'?canvas:null,append:n=>changes.push(n)};
 const copy={replaceWith:n=>changes.push(n)},wrap={dataset:{openingStep:'1'},querySelector:k=>k==='.story-opening-frame'?frame:copy};
 const host={querySelector:()=>wrap};
 assert(preserve('manual controls',1,host,doc));assert.deepEqual(changes,[nextCopy,button]);
 assert.equal(button.hidden,false);assert.equal(button['aria-disabled'],'false');assert.deepEqual(canvas,{dataset:{mounted:'paused'},isConnected:true,frames:6});
 assert(!preserve('different scene',2,host,doc));
 assert.match(src,/pauseOpeningPass\?\.\(root\.querySelector\('.*?'\)\);const wasOpening=openingPlaying;stopOpening\(\);if\(wasOpening.*?\)showOpening\(false,true\)/);
});

test('The Lisbon river glints stay outside the playing field in either orientation and respect quieter modes',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/turnview.js','utf8'),p=require('./dist/pitch');
 const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 const c={};vm.runInNewContext(part('function paintedPlateBounds(','function yardScenery(')+part('function lisbonHarborGlints(','function stadiumLife('),c);
 for(const camera of [p.camera(840,480,false),p.camera(340,470,true)]){
  const draw=time=>{
   const paths=[],clips=[];let current;
   const cv={save(){},restore(){},beginPath(){current=[]},moveTo(x,y){current.push([x,y])},lineTo(x,y){current.push([x,y])},closePath(){},
    clip(){clips.push(current)},stroke(){paths.push(current)}};
   c.lisbonHarborGlints(cv,camera,time);assert.equal(clips.length,1);assert.equal(paths.length,10);
   const corners=[camera.v(0,0),camera.v(105,68)];
   assert(paths.flat().every(([x,y])=>camera.portrait?x>Math.max(...corners.map(q=>q[0])):y>Math.max(...corners.map(q=>q[1]))));
   return paths;
  };
  assert.notDeepEqual(draw(0),draw(3.4));
 }
 assert.match(source,/fieldKey==='lisbon-harbor-overhead'&&!steady&&pref\?\.weatherFX!==false/);
});

test('A saved goal animation resumes from its pre-turn score, without revealing the goal or replaying the decision',()=>{
 const vm=require('node:vm'),source=fs.readFileSync('dist/app.js','utf8');
 const c={Tactical:Turn,F,reportEscape:String,btn:(_a,n)=>n};
 vm.runInNewContext(source.slice(source.indexOf('function matchBanner('),source.indexOf('function applyMatchResult(')),c);
 const MS=require('./dist/matchsave');let career,live;
 for(let seed=1;seed<120&&!live;seed++){
  const s=setup(),m=F.match(s,rows,seed),g=Turn.create(m),p=Turn.active(g);
  Object.assign(p,{x:94,y:34});m.ball={...m.ball,x:94,y:34};
  for(const foe of m.players.filter(x=>x.team===1&&x.role!=='GK'))Object.assign(foe,{x:61,y:12});
  assert(MS.begin(s,g,'league'));
  const shot=Turn.opts(g).find(x=>x.id==='shot'&&!x.tired);
  if(!shot)continue;
  assert(Turn.commit(g,g.serial,shot.id));assert(MS.update(s,g));
  if(m.score[0]>0){career=JSON.parse(JSON.stringify(s));live=MS.read(career);}
 }
 assert(live);assert.equal(live.g.phase,'show');
 assert.deepEqual(live.g.m.score,[1,0]);assert.deepEqual(live.g.fx.before.score,[0,0]);const snap=JSON.stringify(career);
 const html=c.matchBanner(live,true);assert.match(html,/0 : 0 · до хода[^]+Досмотреть ход[^]+Сохранённый ход: Удар/);
 assert.doesNotMatch(html,/1 : 0|гол/);assert.equal(JSON.stringify(career),snap);
 const serial=live.g.serial;assert(!Turn.commit(live.g,serial,'shot'));
 assert(Turn.complete(live.g));assert.equal(live.g.serial,serial);
 assert.deepEqual(live.g.m.score,[1,0]);
 assert.match(c.matchBanner(live),/1 : 0[^]+Продолжить матч/);
});

test('The painted ball-return scene follows the actual loan instead of replaying for bought balls or before confirmation',()=>{
 const c={window:{RisingYardArt:{'yard-return-ball':'/runtime/yard-art-'+'5'.repeat(24)+'.webp'}}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),c);
 const O=c.window.YardPrologue,preview=(loan,confirmed)=>O.lineup('role','Где ты сыграешь?','Выбери роль',Story.yardRoles,Story.invites.ren,null,'',false,'kai',null,loan,confirmed,'ren',null,null,null,'Лев Сталь');
 for(const [loan,confirmed] of [['available',true],[null,true],['returned',false]])assert.doesNotMatch(preview(loan,confirmed),/yard-return-painted/);
 const html=preview('returned',true);
 assert.match(html,/yard-return-heading[^]+Где ты сыграешь[^]+yard-return-painted[^]+Герой возвращает[^]+yardSetup:role:forward/);
 assert.match(html,/<figcaption>Лев Сталь сдержал обещание/);
 assert.doesNotMatch(html,/yard-return-neighbor-body/);
 assert.match(preview('returned',false),/Сцена возврата мяча/);
 const after=O.aftermath({score:[1,0]},Story.routes,false,null,false,'ren',null,false,null,'солнце',true,null,'Лев <Сталь>',null,'returned-after');
 assert.match(after,/Мяч возвращён соседу после дерби[^]+Сцена возврата мяча[^]+<figcaption>Лев &lt;Сталь&gt; вернул одолженный мяч после дерби/);
 delete c.window.RisingYardArt['yard-return-ball'];assert.match(preview('returned',true),/yard-return-neighbor-body/);
});

test('The release build rejects mismatched visible and offline versions before packaging anything',()=>{
 const cp=require('node:child_process'),path=require('node:path'),os=require('node:os');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rising-version-guard-')),bundle=path.resolve('bundle.cjs');
 try{
  fs.mkdirSync(path.join(dir,'dist'));
  const write=(marker,label,worker)=>{
   fs.writeFileSync(path.join(dir,'shell.html'),'<small id="game-release" data-release="'+marker+'">ANIME FOOTBALL · '+label+'</small>');
   fs.writeFileSync(path.join(dir,'dist/offline-worker.js'),"const release = '"+worker+"';\n");
  };
  for(const [marker,label,worker,message] of [['1001','0.014','1001','Visible game release differs'],
   ['1001','0.001','0814','Offline worker release differs'],['bad','0.001','1001','Missing game release']]){
   write(marker,label,worker);
   const result=cp.spawnSync(process.execPath,[bundle],{cwd:dir,encoding:'utf8'});
   assert.notEqual(result.status,0);assert.match(result.stderr,new RegExp(message));
   assert(!fs.existsSync(path.join(dir,'dist/server')));
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('The prologue milestone strip reflects the actual career stage and does not follow players into later chapters',()=>{
 const source=fs.readFileSync('dist/app.js','utf8');
 const extract=source.slice(source.indexOf('function openingRoadMarker('),source.indexOf('const openingFrame='));
 const out=require('node:vm').runInNewContext(extract+';openingRoadMarker');
 assert.match(out('first-ball'),/1 из 5 · Первый мяч/);assert.equal(out('first-ball'),out('pump-ball'));
 assert.match(out('pair'),/3 из 5 · Товарищи/);
 for(const k of ['yard-recruit','yard-captain','yard-role'])assert.match(out(k),/4 из 5 · Команда/);
 assert.match(out('yard'),/5 из 5 · Дерби/);assert.match(out('decision'),/Дерби сыграно/);
 assert.equal(out('street'),'');assert.equal(out('city'),'');assert.equal(out('constructor'),'');
 assert.equal((out('pair').match(/data-step="current"/g)||[]).length,1);
 assert.equal((out('pair').match(/data-step="complete"/g)||[]).length,2);
});

test('A new player reads the keeper and the barrier and chooses how to shoot',()=>{
 const vm=require('node:vm'),html=fs.readFileSync('dist/index.html','utf8');
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 const c=vm.createContext({document:{querySelector:node,addEventListener(){}},location:{search:'?intro=1&scene=opening',pathname:'/play-current'},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){}});
 c.window=c;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML,tap=action=>run('act('+JSON.stringify(action)+')');
 assert.match(screen(),/Площадку за домом хотят закрыть[^]+Выйти во двор/);
 tap('nextOpening');assert.match(screen(),/три удара и позови друга[^]+Выбрать мяч/);
 tap('nextOpening');tap('pickFirstBall:borrow');assert.match(screen(),/Мяч на один вечер/);
 tap('roadAim:left');tap('roadKick:ground');assert.equal(run('s.campaign.solo.goals'),0);
 tap('leaveYardRoute');assert.match(screen(),/yard-shot-blockers[^]+Забей трижды[^]+Сосед закрыл центр · барьер: правый угол/);
 assert.doesNotMatch(screen(),/roadGuidedKick| текущая цель/);
 tap('roadAim:right');assert.equal(run('s.campaign.solo.attempts'),0);
 assert.match(screen(),/roadKick:ground[^]+Низом[^]+roadKick:loft[^]+Верхом/);
 tap('roadKick:ground');assert.match(screen(),/Мяч упёрся в барьер/);assert.equal(run('s.campaign.solo.goals'),0);
 tap('roadAim:middle');tap('roadKick:loft');assert.match(screen(),/Сосед поймал мяч/);
 tap('roadAim:right');tap('roadKick:loft');tap('roadKick:loft');assert.equal(run('s.campaign.solo.goals'),1);
 assert.equal(run("Story.savedSoloShot(s).style"),'loft');assert.equal(run('s.campaign.solo.attempts'),3);
 tap('roadAim:right');tap('roadKick:ground');tap('roadAim:middle');tap('roadKick:ground');
 assert.match(screen(),/Кого позвать\?[^]+roadInvite:ren/);
 tap('roadInvite:ren');assert.match(screen(),/Связка для первого дерби · 1 из 3/);
 assert.equal(run('Story.roadStage(s)'),'pair');
});

test('The first derby coaches the actual available pass without submitting it or guessing a receiver',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8');
 const pick=vm.runInNewContext(src.slice(src.indexOf('function yardKickoffGuide('),src.indexOf('function attackDirection('))+';yardKickoffGuide',{T:Turn,F});
 const s=setup(),m=Squad.dress(s,F.match(s,rows,92));m.storyFixture='yard';m.tutorial=true;
 const g=Turn.create(m);assert.equal(g.serial,1);assert.equal(g.round,0);
 const receiver=Turn.receiverChoices(g).find(x=>x.best?.id==='pass'||x.best?.id==='through');assert(receiver);assert(Turn.target(g,receiver.id));
 const opts=Turn.opts(g),before=JSON.stringify(g),tip=pick(g,opts);
 assert(tip);assert.equal(tip.move.to,receiver.id);assert.equal(tip.name,F.get(m,receiver.id).name);assert.equal(JSON.stringify(g),before);
 assert.equal(pick(g,opts.filter(x=>x.to!==receiver.id)),null);
 assert.equal(pick(g,opts.map(x=>({...x,tired:true}))),null);
 assert.equal(pick({...g,round:1},opts),null);assert.equal(pick({...g,phase:'show'},opts),null);
 assert.match(src,/match-first-pass/);assert.match(src,/Соперник ответит только после твоего действия/);
});

test('Normal start reaches a finished derby, keeps selection free, and offers a reason to play the next game',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();let saved=null;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},location:{search:'',pathname:'/'},localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v}},structuredClone,addEventListener(){},requestAnimationFrame(){},clearTimeout(){},setTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 const tap=id=>{assert(screen().includes('data-action="'+id+'"'),id);run('act('+JSON.stringify(id)+')')};
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 assert.match(screen(),/Вечер во дворе/);
 for(const a of ['nextOpening','nextOpening','pickFirstBall:borrow','leaveYardRoute','roadAim:left','roadKick:ground','roadAim:right','roadKick:ground','roadAim:middle','roadKick:ground','roadInvite:ren','roadPair:feet','roadPair:right','roadPair:shot','yardSetup:recruit:kai','yardSetup:captain:kai','yardSetup:role:forward','roadMatch:yard'])tap(a);
 assert.equal(run('matchUI.restore.round'),0);assert.equal(run('matchUI.restore.m.storyFixture'),'yard');
 const before=run('JSON.stringify([matchUI.restore.m.time,matchUI.restore.serial,matchUI.restore.m.events.length])');
 assert(run("Tactical.target(matchUI.restore,matchUI.restore.target)"));
 assert.equal(run('JSON.stringify([matchUI.restore.m.time,matchUI.restore.serial,matchUI.restore.m.events.length])'),before);
 assert(run("(()=>{const g=matchUI.restore,selected=Tactical.opts(g).find(x=>x.to===g.target&&!x.tired&&!x.offside);return !!selected&&Tactical.commit(g,g.serial,selected.id,selected.to)})()"));
 assert.equal(run('matchUI.restore.phase'),'show');assert.equal(run('matchUI.restore.round'),1);
 assert(!run("Tactical.commit(matchUI.restore,matchUI.restore.serial,'hold')"));
 for(let i=0;i<64&&run('matchUI.restore.phase')!=='end';i++){
  const phase=run('matchUI.restore.phase');
  if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
  else if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
  else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
  else if(phase==='choose')assert(run("(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to)})()"));
  else assert.fail('Unexpected '+phase);
  run('matchUI.store(matchUI.restore)');
 }
 assert.equal(run('matchUI.restore.phase'),'end');
 assert.equal(run('matchUI.done(matchUI.restore)'),0);const settled=saved;
 assert.equal(run('matchUI.done(matchUI.restore)'),0);assert.equal(saved,settled);
 run('matchUI.exit();career()');
 assert.match(screen(),/Зачем играть дальше[^]+Дерби показало[^]+roadChoice:open[^]+roadChoice:trial/);
 assert.equal(run('Story.roadStage(s)'),'decision');
});
