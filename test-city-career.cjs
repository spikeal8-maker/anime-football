const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('City attack public rehearsal resets the exact position and never touches career storage',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let storageCalls=0;const blocked=()=>{storageCalls++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=city-attack',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;
 for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g)){
  vm.runInContext(m[1].replace('save();render();\nif(cityAttackPreview)',"save();render();\nTurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;\nif(cityAttackPreview)"),c);
 }
 const run=code=>vm.runInContext(code,c);
 assert.equal(run("matchUI.restore.m.fixture"),'L1-R1');
 assert(run('Tactical.cityAttackApproach(matchUI.restore)?.target'));
 const initial=run('JSON.stringify(matchUI.restore)');
 assert(run("Tactical.commit(matchUI.restore,matchUI.restore.serial,'run')"));
 assert(run('Tactical.complete(matchUI.restore)'));
 assert.equal(run('Tactical.cityApproachReceipt(matchUI.restore.timeline.at(-1)).move'),'run');
 assert(run('matchUI.retryCityAttack(matchUI.restore)'));
 assert.equal(run('JSON.stringify(matchUI.restore)'),initial);
 assert.equal(run('matchUI.cityAttackPrevious.outcomeKnown'),true);
 assert(run("(()=>{const g=matchUI.restore,to=Tactical.cityAttackApproach(g).target.id;return Tactical.target(g,to)&&Tactical.commit(g,g.serial,'pass',to)&&Tactical.complete(g);})()"));
 assert.equal(run('Tactical.cityApproachReceipt(matchUI.restore.timeline.at(-1)).move'),'pass');
 assert.notEqual(run('matchUI.cityAttackPrevious.remaining'),run('Tactical.cityApproachReceipt(matchUI.restore.timeline.at(-1)).afterReply'));
 assert.equal(storageCalls,0);
});

test('National debut plan changes only the exactly promoted first league kickoff, not the club default',()=>{
 const F=require('./dist/core'), L=require('./dist/season'), Story=require('./dist/story'), Squad=require('./dist/squad'), Turn=require('./dist/turn');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const s=Story.beginRoad(F.newCareer(rows),false); s.playStyle='balanced'; L.ensure(s); s.campaign={version:1,route:'open',city:{route:'borrow'},results:{yard:{},street:{},city:{season:1}}};
 assert.equal(Story.nationalEntry(s),null);
 for(const _ of L.rounds(s.league)){const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'promoted-'+f.key,score:[3,0]}));}
 assert.equal(L.outcome(s.league).movement,'up');assert(L.rollSeason(s));
 const f=L.next(s);s.day=f.day;
 const make=q=>{const m=F.match(q,L.opponentRows(rows,f.opponent),172); m.fixture=f.key; assert(Squad.dress(q,m,q.formation,true));return m;};
 const saved=JSON.parse(JSON.stringify(s)), regular=make(s);
 assert.equal(Story.nationalPlan(s,f.key),'regular');assert(!Story.applyNationalPlan(s,regular));
 for(const plan of ['block','wide']){
  const q=structuredClone(saved);assert(Story.pickNationalPlan(q,f.key,plan));
  assert.equal(q.playStyle,'balanced');assert.equal(q.coins,saved.coins);assert.equal(q.day,saved.day);
  const loaded=JSON.parse(JSON.stringify(q)), m=make(loaded);
  assert(Story.applyNationalPlan(loaded,m));assert.equal(m.playStyle,plan);assert(!Story.applyNationalPlan(loaded,m));
  assert.equal(Turn.create(m).m.playStyle,plan);
  const wrong=make(loaded);wrong.fixture=L.fixture(loaded.league,1).key;assert(!Story.applyNationalPlan(loaded,wrong));
  assert(L.record(loaded,{phase:'FINISHED',fixture:f.key,matchId:'national-debut-'+plan,score:[1,1]}));
  assert.equal(Story.nationalPlan(loaded,f.key),null);assert.equal(loaded.playStyle,'balanced');
 }
});

test('Public national debut rehearsal starts in the tunnel and opens its real result after a full match',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let reads=0;const blocked=()=>{reads++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=national-debut',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 assert.match(screen(),/data-national-trial[^]+Первый матч в чемпионате страны/);
 assert.equal(run('s.league.results.length'),0);
 assert.match(screen(),/data-action="nationalPlan:block"/);
 run("act('nationalPlan:block');act('leagueMatch')");
 assert.equal(run('matchUI.restore.m.playStyle'),'block');
 for(let i=0;i<80&&run('matchUI.restore.phase')!=='end';i++){
  const phase=run('matchUI.restore.phase');
  if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
  else if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
  else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
  else assert(run("(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to)})()"));
  run('matchUI.store(matchUI.restore)');
 }
 assert.equal(run('matchUI.restore.phase'),'end');
 const played=JSON.parse(run("JSON.stringify({id:matchUI.restore.m.matchId,score:matchUI.restore.m.score,turns:matchUI.restore.timeline.length})"));
 assert(played.turns>=12);
 run('matchUI.done(matchUI.restore);matchUI.exit(true)');
 assert.equal(run('s.league.results.length'),1);
 assert.equal(run('League.nationalDebut(s).matchId'),played.id);
 assert.deepEqual(JSON.parse(run('JSON.stringify(League.nationalDebut(s).score)')),played.score);
 assert.match(screen(),/national-debut-chapter[^]+Сыграть с другим планом[^]+Ходы дебютного матча/);
 assert.match(screen(),/data-national-task-result[^]+Чисто отобрать мяч/);
 assert.equal(run("MatchReport.nationalDebutReport(s,League.nationalDebut(s)).nationalTask"),'block');
 run("nav('career')");
 assert.match(screen(),/Когда трибуны стихли[^]+nationalAfter:yard[^]+nationalAfter:team/);
 const day=run('s.day'),coins=run('s.coins'),f=run('League.next(s).key');
 assert.match(f,/^L2(?:-D1)?-R2$/);
 run("act('nationalAfter:yard')");
 assert.equal(run('s.day'),day);assert.equal(run('s.coins'),coins);
 assert.match(screen(),/nationalAfter:yard" aria-pressed="true"/);
 const tested=run(`(()=>{s.day=League.next(s).day;const m=F.match(s,rows,91);
  m.fixture=League.next(s).key;
  if(!Squad.dress(s,m,s.formation,true))return null;
  const p=F.get(m,'P09'),start=p.conf;
  if(!Story.applyNationalAfter(s,m)||Story.applyNationalAfter(s,m))return null;
  return JSON.stringify([m.nationalAfter.pick,p.conf-start,m.nationalAfter.amount]);
 })()`);
 assert.equal(JSON.parse(tested)[0],'yard');
 assert.equal(JSON.parse(tested)[1],JSON.parse(tested)[2]);
 assert(JSON.parse(tested)[2]>=0&&JSON.parse(tested)[2]<=5);
 run("act('nationalAfter:team');act('leagueMatch')");
 assert.equal(run('matchUI.restore.m.fixture'),f);
 assert.equal(run('matchUI.restore.m.nationalAfter.pick'),'team');
 assert(run('matchUI.restore.m.nationalAfter.amount>=0&&matchUI.restore.m.nationalAfter.amount<=6'));
 assert.equal(run('s.league.results.length'),1);


 assert.equal(reads,0);
});

test('National tasks credit only played, completed pass events and distinct receivers',()=>{
 const F=require('./dist/core'),Turn=require('./dist/turn'),M=require('./dist/matchreport');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const career=F.newCareer(rows), m=F.match(career,rows,91);
 Object.assign(m,{official:true,nationalTask:'wide'});
 const hero=F.get(m,'P09'),partner=F.get(m,'P10');
 Object.assign(hero,{x:40,y:20,spent:0,energy:100});Object.assign(partner,{x:54,y:15,spent:0,energy:100});
 for(const p of m.players.filter(x=>x.team===1))Object.assign(p,{x:80,y:p.role==='GK'?34:8+p.number*2});
 m.owner=m.control=hero.id;m.ball={x:hero.x,y:hero.y,vx:0,vy:0};
 const g=Turn.create(m);g.restart=null;
 assert(Turn.target(g,partner.id));assert(Turn.commit(g,g.serial,'pass',partner.id));
 const row=g.timeline.at(-1),q=M.nationalTaskProgress(g.timeline,'wide');
 assert.equal(row.completedPass.to,'P10');assert.equal(q.done,true);
 assert.equal(M.nationalTaskProgress([{...row,completedPass:null}],'wide').count,0);
 const scored={...row,nationalEvidence:{key:'regular',to:'P10'}};
 assert.equal(M.nationalTaskProgress([scored,{...scored,event:2}],'regular').count,1);
 assert.equal(M.nationalTaskProgress([scored,{...scored,event:2,nationalEvidence:{key:'regular',to:'P08'},completedPass:{to:'P08'}}],'regular').done,true);
 const defenders=Array.from({length:24},(_,i)=>{
  const m=F.match(career,rows,Math.imul(i+1,2654435761)>>>0),mine=F.get(m,'P04'),foe=m.players.find(p=>p.team===1&&p.role==='FW');
  Object.assign(m,{official:true,nationalTask:'block'});Object.assign(mine,{x:40,y:34,spent:0,energy:100});Object.assign(foe,{x:41,y:34});
  m.control=mine.id;m.owner=foe.id;m.ball={x:foe.x,y:foe.y,vx:0,vy:0};
  const g=Turn.create(m);g.restart=null;m.control=mine.id;m.owner=foe.id;m.ball={x:foe.x,y:foe.y,vx:0,vy:0};
  if(!Turn.opts(g).some(x=>x.id==='tackle'&&!x.tired)||!Turn.commit(g,g.serial,'tackle'))return null;
  return M.nationalTaskProgress(g.timeline,'block').done;
 }).filter(x=>x!==null);
 assert(defenders.includes(true)&&defenders.includes(false));

});

test('First yard return rolls through the receiving boot and settles without a jump or replaying audio',()=>{
 const ctx={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const P=ctx.window.YardPrologue,caught={x:411,y:377,received:true},miss={x:520,y:469,received:false};
 const frames=[0,.24,.31,.54,.99,1.02,1.077,1.19].map(t=>P.openingReturnFrame(t,caught));
 assert.equal(frames[0].ball.x,604);assert.equal(frames[1].ball.x,604);
 assert(frames[2].ball.lift>0);
 assert(frames.slice(2).every((f,i)=>f.ball.x<frames[i+1].ball.x));
 assert(frames[4].ball.x>frames[5].ball.x);
 const toe=P.openingCelLayout(frames[5].red);
 assert(Math.hypot(toe.x+210*toe.scale-frames[5].ball.x,toe.y+215*toe.scale-frames[5].ball.y)<17);
 assert.equal(frames[5].ball.lift,0);assert(frames[5].receiverDust>0);
 assert.equal(frames[7].ball.x,411);assert.equal(frames[7].ball.y,377);
 assert(frames[7].receiverDust<1e-10);assert(frames[7].done);
 assert.equal(P.openingReturnCue(1.0,1.02,caught),'trap');assert.equal(P.openingReturnCue(1.02,1.10,caught),null);
 assert.equal(P.openingReturnCue(1.0,1.02,miss),null);
 const side=P.openingReturnFrame(1.02,miss);
 assert(side.done&&side.receiverDust===0);assert.equal(side.ball.y,469);
});

test('First-ball workshop accepts an actual pressure test, offers free retries, and resumes saved state',()=>{
 const F=require('./dist/core'),Story=require('./dist/story');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const career=Story.beginRoad(F.newCareer(rows));
 assert(Story.pickFirstBall(career,'repair',true));assert(!Story.pumpFirstBall(career));
 assert(Story.workshopAction(career,'bounce'));assert.equal(Story.workshopState(career).test,'soft');
 assert(Story.workshopAction(career,'pump'));assert(Story.workshopAction(career,'pump'));
 assert(Story.workshopAction(career,'bounce'));assert.equal(Story.workshopState(career).test,'hard');
 const copy=JSON.parse(JSON.stringify(career));
 assert(!Story.workshopAction(copy,'pump'));assert(Story.workshopAction(copy,'vent'));
 assert(Story.workshopAction(copy,'bounce'));assert.equal(Story.roadStage(copy),'solo');
 assert(Story.deferYardBallReceipt(copy));assert.equal(Story.yardBallReceipt(copy),'repair');
 assert.equal(copy.coins,1000);assert.equal(copy.day,career.day);
 assert(!Story.workshopAction(copy,'bounce'));
 const ctx={window:{}};require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const panel=ctx.window.YardPrologue.workshop(false,true,false,null,Story.workshopState(career));
 assert.match(panel,/workshop-test-ball hard[^]+data-workshop-pressure="2"[^]+data-action="workshop:pump" disabled[^]+workshop:vent[^]+workshop:bounce/);
});

test('Borrowed ball can go back after three shots or stay for the match, with a precise first-duo consequence',()=>{
 const F=require('./dist/core'),Story=require('./dist/story');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const career=Story.beginRoad(F.newCareer(rows),true);
 assert(Story.pickFirstBall(career,'borrow',true));
 assert.equal(Story.earlyBallVisit(career),null);
 for(const lane of Story.soloTargets)assert(Story.soloShot(career,lane).hit);
 assert(Story.earlyBallVisit(career));
 const early=structuredClone(career),later=structuredClone(career);
 assert(Story.chooseEarlyBallVisit(early,'return'));assert(!Story.chooseEarlyBallVisit(early,'later'));
 assert(Story.chooseEarlyBallVisit(later,'later'));assert(!Story.chooseEarlyBallVisit(later,'return'));
 const restored=[early,later].map(s=>JSON.parse(JSON.stringify(s)));
 for(const s of restored){
  assert(Story.inviteRoad(s,'ren'));
  for(const a of ['feet','right','shot'])assert(Story.pairChoice(s,a).ok);
  assert.equal(Story.roadStage(s),'yard-duo');
  assert.equal(s.coins,career.coins);assert.equal(s.day,career.day);
 }
 const [a,b]=restored.map(s=>Story.yardDuoMatch(s,rows,91));
 assert.deepEqual(restored.map(Story.yardMatchBall),['team','borrow']);
 assert.equal(a.neighbourPromise.amount,3);assert.equal(b.neighbourPromise,undefined);
 assert.equal(F.get(a,'P09').conf-F.get(b,'P09').conf,3);
});

test('The borrowed-ball visit renders both choices only after the actual solo goal sequence',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=opening',pathname:'/'},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run("act('skipYardIntro');act('pickFirstBall:borrow');act('leaveYardRoute')");
 assert.doesNotMatch(screen(),/earlyBall:return/);
 run("Story.soloTargets.forEach(x=>Story.soloShot(s,x));render()");
 assert.match(screen(),/Три попадания[^]+earlyBall:return[^]+earlyBall:later/);
 run("act('roadInvite:ren')");assert.equal(run('s.campaign.solo.invite'),null);
 run("act('earlyBall:return')");
 assert.match(screen(),/data-action="roadInvite:ren"/);
 assert.equal(run('Story.yardMatchBall(s)'),'team');
});

test('First shop quote pays once for a played pass in the first true 2x2 match, without changing its score',()=>{
 const F=require('./dist/core'),S=require('./dist/story'),T=require('./dist/turn'),MS=require('./dist/matchsave');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const career=S.beginRoad(F.newCareer(rows),true);
 assert(S.playOpeningBallReturn(career,'partner'));assert(S.pickYardIntention(career,'team'));assert(S.pickFirstBall(career,'buy',true));
 assert.equal(career.coins,975);assert(S.deferYardBallReceipt(career));
 assert(S.acceptFirstShopOffer(career));assert(!S.acceptFirstShopOffer(career));assert.equal(career.coins,975);
 assert(S.dismissYardBallReceipt(career));
 for(const lane of S.soloTargets)assert(S.soloShot(career,lane).hit);
 assert(S.inviteRoad(career,'ren'));
 for(const a of ['feet','right','shot'])assert(S.pairChoice(career,a).ok);
 function play(s,seed,wantPass,wantShot=false){
  const m=S.yardDuoMatch(s,rows,seed);
  if(wantShot){
   const h=F.get(m,'P09');Object.assign(h,{x:94,y:34});m.ball={...m.ball,x:94,y:34};m.owner=h.id;
  }
  const g=T.create(m,{short:true});
  assert(MS.begin(s,g,'short'));assert.equal(S.recordYardDuo(s,g),false);
  for(let n=0;n<12&&g.phase!=='end';n++){
   if(g.phase==='half'){assert(T.half(g));continue;}
   if(wantPass&&T.own(g)?.id==='P09'&&T.active(g)?.id==='P09'){
    if(T.target(g,'P10')){
     const o=T.opts(g).find(x=>x.id==='pass'&&!x.tired&&!x.offside&&!x.returnFlag);
     if(o&&T.commit(g,g.serial,o.id,o.to)){assert(T.complete(g));continue;}
    }
   }
   const options=T.opts(g).filter(x=>!x.tired&&!x.offside&&!x.returnFlag&&x.id!=='pass');
   const x=(wantShot?options.find(x=>x.id==='shot'):null)??options[0];
   assert(x&&T.commit(g,g.serial,x.id,x.to));assert(T.complete(g));
  }
  assert.equal(g.phase,'end');const score=[...m.score];assert(S.recordYardDuo(s,g));
  assert.equal(S.recordYardDuo(s,g),false);assert.deepEqual(s.campaign.yardDuo.games[0].score,score);
  return {s,g};
 }
 const nonqualifying=play(structuredClone(career),22,false);
 assert.equal(nonqualifying.s.coins,975);assert.equal(S.firstShopOffer(nonqualifying.s).receipt.earned,0);
 assert.equal(S.yardDuoGoal(nonqualifying.s).done,false);
 let winner;
 for(let seed=2;seed<=28&&!winner;seed+=2){const q=play(structuredClone(career),seed,true);if(q.s.coins===995)winner=q;}
 assert(winner);assert(winner.g.timeline.some(x=>x.firstShopPass===true&&x.completedPass?.to==='P10'));
 assert.equal(S.firstShopOffer(winner.s).receipt.earned,20);
 const done=S.yardDuoGoal(JSON.parse(JSON.stringify(winner.s)));
 assert(done.done);assert.equal(done.minute,winner.g.timeline.find(t=>t.duoIntentionProof==='team').minute);
 const link=F.pairKey('P09','P10'),before=career.links[link];
 assert.deepEqual(done.growth,{kind:'link',delta:1,before,after:before+1});
 assert.equal(winner.s.links[link],before+1);assert.equal(nonqualifying.s.links[link],before);
 const rematch=structuredClone(winner.s);rematch.pendingMatch=null;
 if(S.yardDuoResult(rematch)?.canRematch){
  const next=S.yardDuoMatch(rematch,rows,22,true);
  assert(next);assert.equal(next.links[link],before+1);assert.equal(next.yardDuoIntention,undefined);
 }

 const chance=structuredClone(career);chance.campaign.yardIntention='chance';
 const played=play(structuredClone(chance),22,false);
 assert.equal(S.yardDuoGoal(played.s).done,played.g.timeline.some(t=>t.actorId==='P09'&&t.goal==='our'));
 let scored;
 for(let seed=2;seed<=40&&!scored;seed+=2){const q=play(structuredClone(chance),seed,false,true);if(S.yardDuoGoal(q.s).done)scored=q;}
 assert(scored);
 const proof=S.yardDuoGoal(scored.s),confidence=S.hero(chance).conf;
 assert.equal(proof.growth.kind,'confidence');assert.equal(S.hero(scored.s).conf,Math.min(100,confidence+3));


});

test('First 2x2 uses ball provenance to change only the actual lead-pass landing',()=>{
 const F=require('./dist/core'),S=require('./dist/story'),T=require('./dist/turn');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const runs={};
 for(const ball of ['borrow','repair','buy']){
  const s=S.beginRoad(F.newCareer(rows),true);
  assert(S.pickFirstBall(s,ball,true));
  if(ball==='repair'){assert(S.workshopAction(s,'pump'));assert(S.workshopAction(s,'bounce'));}
  for(const lane of S.soloTargets)assert(S.soloShot(s,lane).hit);
  if(ball==='borrow')assert(S.chooseEarlyBallVisit(s,'later'));
  assert(S.inviteRoad(s,'ren'));
  for(const a of ['feet','right','shot'])assert(S.pairChoice(s,a).ok);
  const m=S.yardDuoMatch(s,rows,22),hero=F.get(m,'P09'),mate=F.get(m,'P10');
  assert.equal(m.yardDuoBall,ball);
  Object.assign(hero,{x:34,y:34});Object.assign(mate,{x:44,y:39});
  for(const p of m.players.filter(p=>p.team===1))Object.assign(p,{x:78,y:p.role==='FW'?28:49});
  m.owner=m.control=hero.id;m.ball={x:hero.x,y:hero.y,vx:0,vy:0};
  const g=T.create(m,{short:true,groundRoll:1});g.restart=null;assert(T.target(g,mate.id));
  const lead=T.opts(g).find(x=>x.id==='through'),short=T.opts(g).find(x=>x.id==='pass'),line=T.directPassLane(g);
  assert(lead?.landing&&!lead.offside&&short&&!short.offside);
  if(ball==='borrow')assert.equal(line.ballRoute,undefined);
  else{assert.equal(line.ballRoute.key,ball);assert.deepEqual(line.ballRoute.landing,lead.landing);}
  runs[ball]={x:lead.landing.x,p:short.p};
 }
 assert(runs.repair.x<runs.borrow.x&&runs.borrow.x<runs.buy.x);
 assert.equal(runs.repair.p,runs.borrow.p);assert.equal(runs.buy.p,runs.borrow.p);
});

test('Painted first 2x2 uses a limited cast, distinct assets and the same foot anchor on wide and compact views',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8'),R={m:{storyFixture:'yard-duo'},opts:{presentation:{}}};
 const keys=['derby-stance-atlas','hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-receive-atlas','ren-derby-atlas','leo-derby-atlas','rival-a','rival-b','north-derby-atlas','keeper-away'];
 const drawn=[],loads=[];
 const sizes={'derby-stance-atlas':[240,168],'hero-pass-atlas':[412,260],'ren-derby-atlas':[768,260],'leo-derby-atlas':[768,260]};
 const c={R,window:{RisingYardArt:Object.fromEntries(keys.map(k=>[k,k]))},Image:class{
  set src(k){this.key=k;this.complete=true;[this.naturalWidth,this.naturalHeight]=sizes[k]??[206,260];loads.push(k);}
 }};
 require('node:vm').runInNewContext(code.slice(code.indexOf('const derbyCels='),code.indexOf('function sprite(')),c);
 const hops=[],canvas={save(){},restore(){},translate(...v){hops.push(v)},rotate(){},scale(){},drawImage(img,...params){drawn.push([img.key,...params]);},beginPath(){},ellipse(){},moveTo(){},lineTo(){},stroke(){}};
 const show=(q,h,pose=null,gait=null)=>c.drawDerbyCel(canvas,q,38,77,h/2.42,h,false,q.team===0?1:-1,!!pose,pose,gait);
 const hero={id:'P09',team:0,role:'FW',slot:8},ren={id:'P10',team:0,role:'MF',slot:6},
  mark={id:'YD01',team:1,role:'FW',slot:7},tim={id:'YD02',team:1,role:'MF',slot:6};
 c.prewarmYardDuoArt({});
 for(const h of [14,26]){
  for(const p of [hero,ren,mark,tim])assert(show(p,h));
  assert(show(hero,h,{kind:'pass',t:.28,amount:1}));
  assert(show(hero,h,null,{facing:1,stride:.6,bob:.4}));
 }
 assert.deepEqual(drawn.slice(0,6).map(x=>x[0]),['hero-yard-ready','ren-derby-atlas','rival-a','rival-b','hero-pass-atlas','hero-run-a']);
 assert(hops.every(([x,y])=>x===38&&y<=77&&y>75));
 assert(!loads.includes('north-derby-atlas'));assert(!loads.includes('keeper-away'));
 R.opts.presentation.lite=true;assert(!show(hero,14));
 R.opts.presentation={contrast:true};assert(!show(hero,14));
});

test('2x2 labels reserve room for larger player drawings without moving the feet or target points',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8'),P=require('./dist/pitch'),blocks=[];
 const c={Pitch:{yardLabels:(w,h,items,blocked)=>{blocks.push({items,blocked});return P.yardLabels(w,h,items,blocked);}}};
 const vm=require('node:vm');
 const between=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b));
 vm.runInNewContext(between('function duoBodyScale(','function drawDerbyCel(')+between('function fieldTagTitle(','function drawOverview('),c);
 const ink={measureText:x=>({width:x.length*6}),save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},fillText(){}};
 const hero={id:'P09',name:'Алекс Рэй',x:52,y:34,number:9};
 const mate={id:'P10',name:'Рен Солнце',x:56,y:35,number:10};
 for(const [w,h,portrait] of [[340,320,true],[920,600,false]]){
  const pitch=P.camera(w,h,portrait), ball={x:51,y:33};
  c.yardFieldTags(ink,pitch,mate,hero,[hero,mate],ball,false,false);
  c.yardFieldTags(ink,pitch,mate,hero,[hero,mate],ball,false,true);
  const [base,next]=blocks.slice(-2);
  assert.deepEqual(next.items,base.items);
  for(let i=0;i<2;i++){
   assert(next.blocked[i].top<base.blocked[i].top&&next.blocked[i].width>base.blocked[i].width);
   assert(Math.abs(next.blocked[i].top+next.blocked[i].height-base.blocked[i].top-base.blocked[i].height)<.01);
  }
  assert.deepEqual(next.blocked.at(-1),base.blocked.at(-1));
 }
 assert(c.duoBodyScale(14)>c.duoBodyScale(32));
 assert(c.duoBodyScale(14)<=1.48);
});

test('Painted courtyard layers do not change targets or cover field markings in either orientation',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8'),P=require('./dist/pitch'),calls=[];
 const c={Presentation:{contrastColors:{edge:'#000',grass:'#222',line:'#fff'}},seeded:()=>()=>.2,
  polyRect:(...a)=>a,path:(_c,p,pts,fill,line)=>{if(pts.length===4)calls.push({pts,fill,line});},
  yardScenery:(_c,_p,_asset,w)=>calls.push({edge:w}),yardTurf:()=>calls.push({turf:true}),
  arcWorld(){},groundWeather:(_c,_p,w)=>calls.push({weather:w}),drawYardGoal:(_c,p,x)=>calls.push({goal:p.v(x,34)})};
 const source=code.slice(code.indexOf('function drawDuoCourt('),code.indexOf('function stadium(R,p)'));
 const draw=require('node:vm').runInNewContext(source+';drawDuoCourt',c);
 const canvas={fillRect(){},save(){},restore(){},setLineDash(){}};
 for(const portrait of [false,true]){
  const p=P.camera(portrait?390:900,portrait?500:510,portrait);
  calls.length=0;draw(canvas,p,{weatherFX:false},'дождь',{edge:{},turf:{}});
  const edge=calls.findIndex(x=>Object.hasOwn(x,'edge')),turf=calls.findIndex(x=>x.turf),line=calls.findIndex(x=>x.line&&!x.fill);
  assert(edge>=0&&edge<turf&&turf<line);assert.equal(calls[edge].edge,null);
  assert(!calls.some(x=>x.weather));
  assert.deepEqual(calls.filter(x=>x.goal).map(x=>x.goal),[p.v(0,34),p.v(105,34)]);
  for(const pref of [{lite:true},{contrast:true}]){
   calls.length=0;draw(canvas,p,pref,'дождь',{edge:{},turf:{}});
   assert(!calls.some(x=>Object.hasOwn(x,'edge')||x.turf));
   assert.deepEqual(calls.filter(x=>x.goal).map(x=>x.goal),[p.v(0,34),p.v(105,34)]);
  }
 }
});

test('First 2x2 shows complete action labels and a one-line cue for the available phase',()=>{
 const code=fs.readFileSync('dist/turnview.js','utf8');
 const c={};
 require('node:vm').runInNewContext(code.slice(code.indexOf('function duoControlWord('),code.indexOf('function cityAttackCue(')),c);
 assert.equal(c.duoControlWord('close','Закрыть…'),'Закрыть угол');
 assert.equal(c.duoControlWord('loft','Длинны…'),'Длинный пас');
 assert.equal(c.duoControlWord('pass','Пас → №10',{number:10}),'Пас №10');
 const state={m:{storyFixture:'yard-duo'},phase:'choose',round:0};
 assert.match(c.duoMatchNote(state,false,{choices:[{id:'close'}]}),/закрой угол/);
 assert.doesNotMatch(c.duoMatchNote(state,false,{choices:[]}),/закрой угол/);
 assert.match(c.duoMatchNote(state,true,null),/пасуй товарищу/);
 assert.equal(c.duoMatchNote({...state,round:3},true,null),'');
 assert.equal(c.duoMatchNote({...state,phase:'show'},true,null),'');
 const css=fs.readFileSync('dist/identity.css','utf8');
 assert.match(css,/#turn-match\[data-yard-duo-match\][^{]*\.match-command-word\{overflow:visible;text-overflow:clip;white-space:normal/);
});

test('Recovery page serves a smaller exact prebuilt gzip body to clients that accept it',async()=>{
 const {gunzipSync}=require('node:zlib');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const load=(encoding,method='GET',path='/play-current')=>worker.fetch(new Request('https://game.example'+path+'?intro=1&scene=yard-duo',
  {method,headers:encoding?{'Accept-Encoding':encoding}:{}}),{});
 const plain=await load('identity'),gzip=await load('gzip, br');
 assert.equal(plain.status,200);assert.equal(gzip.status,200);
 assert.equal(plain.headers.get('Content-Encoding'),null);
 assert.equal(gzip.headers.get('Content-Encoding'),'gzip');assert.equal(gzip.headers.get('Vary'),'Accept-Encoding');
 const original=Buffer.from(await plain.arrayBuffer()),small=Buffer.from(await gzip.arrayBuffer());
 assert.deepEqual(gunzipSync(small),original);assert(small.length<original.length*.48);
 const build=fs.readFileSync('shell.html','utf8').match(/data-release="(\d+)"/)?.[1];
 assert(build);assert(original.toString().includes('data-release="'+build+'"'));
 for(const enc of ['gzip;q=0,*;q=1','br','gzip;q=not-a-number','identity']){
  const ignored=await load(enc);assert.equal(ignored.headers.get('Content-Encoding'),null);
  if(ignored.body)await ignored.body.cancel();
 }
 const head=await load('gzip','HEAD');assert.equal(head.headers.get('Content-Encoding'),'gzip');assert.equal(head.body,null);
 const main=await load('gzip','HEAD','/');assert.equal(main.headers.get('Content-Encoding'),'gzip');assert.equal(main.body,null);
 console.log('recovery bytes',original.length,small.length);
});

test('Public draw trial can play three distinct derby paths through their engine receipts without touching career saves',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let storageCalls=0;const blocked=()=>{storageCalls++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=yard-draw',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 for(const [kind,recruit,field] of [['shared','kai','Общая школьная коробка'],['late','dan','Запасная площадка у трамвая'],['restore','dan','Общая школьная коробка']]){
  assert.match(screen(),/Одна ничья, три решения[^]+0:0[^]+yardDuoPlan:late/);
  const before=run('Story.hero(s).energy'),coins=run('s.coins');
  run("act('yardDuoPlan"+(kind==='shared'?"":":"+kind)+"')");
  if(kind==='restore'){
   assert.equal(run('Story.hero(s).energy'),before-8);
   assert.equal(run('s.coins'),coins);
   assert.match(screen(),/data-lineup-shot="court-work"[^]+yard-court-chalk[^]+data-court-work-receipt[^]+yardSetup:recruit:kai/);
   assert.equal(run("Story.yardCourtWork(JSON.parse(JSON.stringify(s))).energy"),8);
   assert.equal(run("Story.yardCourtWork({...s,campaign:{...s.campaign,yardDuo:{...s.campaign.yardDuo,choice:{...s.campaign.yardDuo.choice,energySpent:0}}}})"),null);
   run("act('yardDuoPlan:restore')");
   assert.equal(run('Story.hero(s).energy'),before-8);
  }
  if(kind!=='restore')assert.doesNotMatch(screen(),/data-court-work-receipt/);
  if(kind==='late'){assert.match(screen(),/Мяч нужно вернуть/);run("act('yardLoanGear:team')");}
  assert.match(screen(),new RegExp('yardSetup:recruit:'+recruit));
  run("act('yardSetup:recruit:"+recruit+"');act('yardSetup:captain:ren');act('yardSetup:role:forward');act('roadMatch:yard')");
  assert.equal(run('matchUI.restore.m.venue'),field);
  if(kind==='restore')assert.equal(run("F.get(matchUI.restore.m,'P09').energy"),before-8);
  assert.equal(run('matchUI.restore.m.kickoffLight ?? null'),kind==='late'?'night':null);
  for(let n=0;n<40&&run('matchUI.restore.phase')!=='end';n++){
   const phase=run('matchUI.restore.phase');
   if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
   else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
   else if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
   else assert(run(`(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to);})()`));
   run('matchUI.store(matchUI.restore)');
  }
  assert.equal(run('matchUI.restore.phase'),'end');
  run('matchUI.done(matchUI.restore);matchUI.exit(true)');
  assert.equal(run('s.campaign.results.yard.path.venue'),field);
  assert.equal(run('MatchReport.yardReport(s,s.campaign.results.yard).venue'),field);
  const expected={shared:'поделили время с соседями',late:'выбрали позднее время',restore:'вместе с соседями восстановили разметку'}[kind];
  assert(screen().includes('0:0 · '+expected));
  run("s=JSON.parse(JSON.stringify(s));chapterId=null;storyPage()");
  assert(screen().includes('0:0 · '+expected+' · '+field));
  run("career()");
  assert.match(screen(),/Вернуться к ничьей и сравнить/);
  run("act('restartDrawPreview')");
 }
 assert.equal(storageCalls,0);
});

test('World career map distinguishes exact next fixture, previously played leagues and future destinations',()=>{
 const L=require('./dist/season');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const s=require('./dist/core').newCareer(rows),l=L.ensure(s);
 const start=JSON.stringify(s),q=L.worldRoad(l);
 assert.equal(JSON.stringify(s),start);
 assert.equal(q.next.key,L.next(s).key);
 assert.deepEqual(q.stages.map(x=>x.status),['current','locked','locked','locked']);
 assert(q.stages[2].destinations.includes('Португалия · Лиссабон'));
 const returned=L.worldRoad({...l,level:1},[{level:0},{level:2}]);
 assert.deepEqual(returned.stages.map(x=>x.status),['played','current','played','locked']);
 assert.equal(returned.next.key,L.fixture({...l,level:1},0).key);
 assert.equal(L.worldRoad({...l,level:8}),null);
});

test('City map rehearsal compares admission and guest economics and can start the real first city tour without saved-career access',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 for(const guest of [false,true]){
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
  let writes=0;const stopped=()=>{writes++;throw Error('real storage accessed')};
  const c=vm.createContext({Date:class extends Date{static now(){return 1700000000000}},document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},location:{search:'?intro=1&scene=city-world'+(guest?'&entry=guest':''),pathname:'/play-current'},
   sessionStorage:{getItem:stopped,setItem:stopped},localStorage:{getItem:stopped,setItem:stopped},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  const run=x=>vm.runInContext(x,c),screen=()=>node('#root').innerHTML;
  assert.equal(run('Story.careerProgression(s).cityAccess'),guest?'guest':'admitted');
  assert.match(screen(),/Пробный город[^]+Карта футбольной карьеры[^]+тур 1 из 14/);
  assert.equal(run('Stadium.guestSeason(s)'),guest);
  run("act('roadCity:borrow');TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;act('openLeague')");
  assert.equal(run('tab'),'league');
  run("act('leagueMatch')");
  assert.equal(run('matchUI.restore.m.fixture'),'L1-R1');
  assert.equal(run('matchUI.restore.m.storyCity'),true);
  const finish=()=>{
   for(let i=0;i<80&&run('matchUI.restore.phase')!=='end';i++){
    const phase=run('matchUI.restore.phase');
    if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
    else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
    else if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
    else assert(run(`(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to);})()`));
    run('matchUI.store(matchUI.restore)');
   }
   assert.equal(run('matchUI.restore.phase'),'end');
   run('matchUI.done(matchUI.restore);matchUI.exit(true)');
  };
  finish();run("nav('league')");
  assert.match(screen(),/Разговор после первого городского тура[^]+cityAfter:rest/);
  run("act('cityAfter:rest');for(let i=0;i<7&&!League.available(s);i++)act('advance');act('leagueMatch')");
  assert.equal(run('matchUI.restore.m.fixture'),'L1-R2');
  assert.equal(run('matchUI.restore.m.cityAfter.pick'),'rest');
  finish();run("nav('league');act('openCalendarReport:1')");
  assert.match(screen(),/data-city-after-result[^]+Герой отдохнул/);
  assert.equal(run('MatchReport.find(s,s.league.results[1].matchId).cityAfter.pick'),'rest');
  assert.equal(writes,0);
 }
});

test('First city debrief choices change only the starter stats in the actual next tour',()=>{
 const F=require('./dist/core'),L=require('./dist/season'),S=require('./dist/story');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const s=S.beginRoad(F.newCareer(rows));
 L.ensure(s);Object.assign(s.campaign,{route:'open',city:{route:'borrow'},results:{yard:{},street:{}}});
 const f=L.next(s);s.day=f.day;
 const sample={fixture:f.key,matchId:'city-debrief-001',phase:'FINISHED',score:[0,1],storyCity:true};
 assert(L.record(s,sample));assert(S.recordCity(s,sample));
 const next=L.next(s);s.day=next.day;
 const q=S.cityAfterMoment(s,next.key);assert(q);assert(q.line.includes('Счёт уже не изменить'));
 assert(!S.pickCityAfter(s,f.key,'partner'));assert(S.pickCityAfter(s,next.key,'partner'));
 const fixture=()=>{const m=F.match(s,rows,91);assert(require('./dist/squad').dress(s,m,s.formation,true));m.fixture=next.key;F.get(m,'P09').energy=70;F.get(m,q.friend).focus=75;return m;};
 const a=fixture();assert(S.applyCityAfter(s,a));assert(!S.applyCityAfter(s,a));assert.equal(F.get(a,'P09').energy,66);assert.equal(F.get(a,q.friend).focus,81);
 const bad=fixture();F.get(bad,q.friend).entered=1;assert(!S.applyCityAfter(s,bad));assert.equal(F.get(bad,'P09').energy,70);
 assert(S.pickCityAfter(s,next.key,'rest'));const b=fixture();assert(S.applyCityAfter(JSON.parse(JSON.stringify(s)),b));assert.equal(F.get(b,'P09').energy,76);assert.equal(F.get(b,q.friend).focus,75);
 const wrong=fixture();wrong.fixture=f.key;assert(!S.applyCityAfter(s,wrong));
});

test('City seasonal events rotate goals and pay only once from official fixtures after registration',()=>{
 const F=require('./dist/core'),L=require('./dist/season'),S=require('./dist/story');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const career=()=>{
  const s=S.beginRoad(F.newCareer(rows));delete s.campaign.solo;delete s.campaign.yardSettings;
  L.ensure(s);const road=(id,key,score)=>S.recordRoad(s,{storyFixture:id,storyDistrictKey:key,phase:'FINISHED',matchId:'city-event-'+key,score});
  assert(road('yard','yard',[0,0]));assert(S.chooseRoad(s,'open'));
  for(let i=0;i<3;i++){const f=S.roadFixture(s,'street');assert(road('street',f.districtKey,[0,2]));}
  assert(road('street','D-TRY',[1,0]));assert(S.cityDecision(s,'borrow'));return s;
 };
 for(const [number,id,success,fail] of [[2,'points',[[2,1],[0,0]],[[1,1],[0,2],[0,1]]],[3,'defence',[[0,0],[1,0]],[[2,1],[1,1],[2,1]]]]){
  const run=scores=>{
   let s=career();assert.equal(S.citySeasonEvent(s),null);
   s.league.number=number;
   const record=score=>{const f=L.next(s);s.day=f.day;assert(L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'city-event-'+f.key,score}));};
   record([3,0]);const offer=S.citySeasonEvent(s);assert.equal(offer?.id,id);
   assert.deepEqual(offer.fixtures.map(f=>f.key),[1,2,3].map(i=>L.fixture(s.league,i).key));
   assert(S.enterCitySeasonEvent(s));assert(!S.enterCitySeasonEvent(s));
   const wrong=structuredClone(s);wrong.campaign.citySeasonEvent.keys[0]='wrong';assert.equal(S.citySeasonEvent(wrong),null);
   const wrongVenue=structuredClone(s);wrongVenue.campaign.citySeasonEvent.schedule[0]='wrong';assert.equal(S.citySeasonEvent(wrongVenue),null);
   assert.equal(S.citySeasonEvent(s).value,0);assert(!S.claimCitySeasonEvent(s));
   for(const score of scores)record(score);
   s=JSON.parse(JSON.stringify(s));return s;
  };
  const yes=run(success),no=run(fail),coins=yes.coins;
  const progress=S.citySeasonEvent(yes);assert.equal(progress.status,'ready');
  assert.deepEqual(progress.fixtures.map(f=>f.state),['played','played','waiting']);
  assert.deepEqual(progress.fixtures.slice(0,2).map(f=>f.score),success);
  assert.deepEqual(progress.fixtures.slice(0,2).map(f=>f.earned),id==='points'?[3,1]:[1,1]);
  const legacy=structuredClone(yes);delete legacy.campaign.citySeasonEvent.keys;delete legacy.campaign.citySeasonEvent.schedule;assert.equal(S.citySeasonEvent(legacy).value,progress.value);
  assert(S.claimCitySeasonEvent(yes));assert.equal(yes.coins,coins+120);assert(!S.claimCitySeasonEvent(yes));
  assert.equal(S.citySeasonEvent(no).status,'missed');assert(!S.claimCitySeasonEvent(no));
 }
});

test('Season challenge rehearsal plays the decisive third fixture and only pays on an earned result',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 for(const defence of [false,true]){
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
  let calls=0;const stopped=()=>{calls++;throw Error('real storage accessed')};
  const c=vm.createContext({Date:class extends Date{static now(){return 1700000000000}},document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
   location:{search:'?intro=1&scene=city-challenge'+(defence?'&goal=defence':''),pathname:'/play-current'},sessionStorage:{getItem:stopped,setItem:stopped},localStorage:{getItem:stopped,setItem:stopped},
   structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  const run=x=>vm.runInContext(x,c),screen=()=>node('#root').innerHTML;
  assert.match(screen(),/Последний матч вызова[^]+data-season-tie/);
  const expected=defence?'L3-R3':'L2-R3';
  assert.equal(run('Story.citySeasonEvent(s).played'),2);assert.equal(run('Story.citySeasonEvent(s).status'),'active');
  run("TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;act('leagueMatch')");
  assert.equal(run('matchUI.restore.m.fixture'),expected);
  for(let n=0;n<80&&run('matchUI.restore.phase')!=='end';n++){
   const phase=run('matchUI.restore.phase');
   if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
   else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
   else if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
   else assert(run(`(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to);})()`));
   run('matchUI.store(matchUI.restore)');
  }
  assert.equal(run('matchUI.restore.phase'),'end');
  const [ours,theirs]=run('matchUI.restore.m.score'),won=defence?theirs===0:ours>=theirs;
  run("matchUI.done(matchUI.restore);matchUI.exit(true);nav('league')");
  assert.equal(run('Story.citySeasonEvent(s).status'),won?'ready':'missed');
  const coins=run('s.coins');run("act('citySeasonClaim');act('citySeasonClaim')");
  assert.equal(run('s.coins'),coins+(won?120:0));
  assert.equal(calls,0);
 }
});

test('Second-club three-tour planning keeps budgets separate, requires wages up front, and accounts for one clinic',()=>{
 const F=require('./dist/core'),N=require('./dist/network');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const s=F.newCareer(rows);s.coins=6500;s.worldFinals=[{won:true,season:2,key:'W2-final',id:'world',score:[2,1]}];
 assert(N.acquire(s,'cedar'));
 const snap=JSON.stringify(s),q=N.planningRunway(s),now=N.fixtureBudgetPreview(s);
 assert.equal(JSON.stringify(s),snap);assert.equal(q.fixtures.length,3);
 assert.equal(q.base.rows[0].after,now.outcomes.find(x=>x.id==='loss').after);
 assert.equal(q.draw.rows[0].after,now.outcomes.find(x=>x.id==='draw').after);
 assert(q.clinic);assert.equal(q.base.after-q.clinic.after,45);
 assert.equal(q.base.rows[1].before,q.base.rows[0].after);
 const clinic=N.clinicOptions(s)[0];assert(N.trainYoung(s,clinic.id,N.next(s).key));
 assert.equal(N.planningRunway(s).base.after,q.clinic.after);assert.equal(N.planningRunway(s).clinic,null);
 const low=JSON.parse(snap);low.clubNetwork.budget=now.wage-1;
 const tooLow=N.planningRunway(low);
 assert.equal(tooLow.base.rows[0].shortfall,1);assert.equal(tooLow.base.rows[1].after,null);assert.equal(tooLow.draw.after,null);
 assert.equal(tooLow.clinic,null);assert.equal(low.coins,s.coins);
});

test('Second club budget rehearsal buys a club and settles salary with or without an optional clinic, never touching normal saves',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8');
 for(const train of [false,true]){
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
  let calls=0;const stop=()=>{calls++;throw Error('normal save accessed')};
  const c=vm.createContext({Date:class extends Date{static now(){return 1700000000000}},document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
   location:{search:'?intro=1&scene=club-budget',pathname:'/play-current'},sessionStorage:{getItem:stop,setItem:stop},localStorage:{getItem:stop,setItem:stop},
   structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
  c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  const run=x=>vm.runInContext(x,c),screen=()=>node('#root').innerHTML;
  assert.match(screen(),/Пробный бюджет клуба[^]+quoteSecond:cedar/);
  run("act('quoteSecond:cedar');act('buySecond:cedar')");
  assert.equal(run('ClubNetwork.state(s).id'),'cedar');
  const cash=run('s.coins'),budget=run('s.clubNetwork.budget'),f=run('ClubNetwork.next(s).key');
  assert(cash<6500);assert.match(screen(),/Касса на три ближайших тура/);
  if(train)run("act('networkClinic:'+ClubNetwork.clinicOptions(s)[0].id+':'+ClubNetwork.next(s).key)");
  assert.equal(run('s.clubNetwork.budget'),budget-(train?45:0));
  run("act('advance');act('networkPlay:'+ClubNetwork.next(s).key)");
  const r=JSON.parse(run('JSON.stringify(s.clubNetwork.results[0]??null)'));
  assert(r);assert.equal(r.key,f);assert.equal(r.after,budget-(train?45:0)+r.income-r.wage);
  assert.equal(run('s.coins'),cash);assert.match(screen(),/Календарь второго клуба[^]+До тура/);
  assert.equal(calls,0);
 }
});

test('Painted intro body shifts preserve the supporting shoe, with exact contact and no catch reaction on a missed return',()=>{
 const vm=require('node:vm'),ctx={window:{}};vm.runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),ctx);
 const O=ctx.window.YardPrologue, motion=O.openingBodyMotion;
 assert(motion(.53,'red').shear>0);assert(motion(.80,'red').shear<0);
 assert.equal(motion(.66,'red').shear,0);assert.equal(motion(.66,'red').height,1);
 assert(motion(1.7,'teal').height<.98);assert.equal(motion(1.57,'teal').height,1);
 assert(motion(.1,'teal',true).shear<0);assert.equal(motion(.24,'teal',true).height,1);
 assert(motion(1.16,'red',true).height<1);assert.equal(motion(1.16,'red',true,false).height,1);
 const ops=[],c=new Proxy({transform:(...args)=>ops.push(args)},{get:(o,k)=>o[k]??(()=>{})});
 O.drawOpeningCel(c,{},3,0,motion(1.7,'teal'));
 const q=O.openingCelLayout(3),[a,b,d,e,x,y]=ops[0];
 assert(Math.abs(a*q.footX+d*q.footY+x-q.footX)<1e-8);
 assert(Math.abs(b*q.footX+e*q.footY+y-q.footY)<1e-8);
});

test('Recovery HTML embeds exactly the two opening motion frames while the main shell keeps cached asset URLs',async()=>{
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const load=async path=>(await worker.fetch(new Request('https://game.example'+path),{})).text();
 const [online,direct]=await Promise.all([load('/'),load('/play-current?intro=1&scene=opening')]);
 for(const key of ['opening-pass-plate','opening-pass-cels']){
  assert(online.includes('"'+key+'":"/runtime/yard-art-'));
  const b64=direct.match(new RegExp('"'+key+'":"data:image/webp;base64,([A-Za-z0-9+/=]+)"'))?.[1];
  assert(b64);assert.deepEqual(Buffer.from(b64,'base64'),fs.readFileSync('art/yard-anime/'+key+'.webp'));
 }
 assert(direct.includes('"court":"/runtime/yard-art-'));
 assert(!direct.includes('__RISING_OFFLINE_WEBP_'));
});

test('Late opening assets leave controls usable and enable an explicit replay without autoplay',async()=>{
 const images=[],frames=[],window={RisingYardArt:{'opening-pass-plate':'/runtime/yard-art-aabbccddeeff001122334455.webp','opening-pass-cels':'/runtime/yard-art-aabbccddeeff001122334466.webp'}};
 window.Image=class{set src(url){this.naturalWidth=url.endsWith('55.webp')?960:1536;this.naturalHeight=url.endsWith('55.webp')?540:256;images.push(this);}};
 require('node:vm').runInNewContext(fs.readFileSync('dist/prologue.js','utf8'),{window,document:{hidden:false},requestAnimationFrame:cb=>frames.push(cb)});
 const button={hidden:true,setAttribute(){}},canvas={isConnected:true,dataset:{},getContext:()=>new Proxy({},{get:()=>()=>{}}),parentElement:{querySelector:()=>button}};
 const O=window.YardPrologue;assert(O.mountOpeningPass(canvas));
 Object.assign(canvas.dataset,{mounted:'fallback',openingFallback:'timeout',openingHandoff:'ready'});
 for(const img of images)img.onload();await new Promise(setImmediate);
 assert.equal(frames.length,0);assert.equal(button.hidden,false);
 assert(O.replayOpeningPass(canvas));assert.equal(canvas.dataset.openingFallback,undefined);assert.equal(frames.length,1);
});

test('Non-opening direct demos save over 150 KB compressed without changing the opening or fallback variants',async()=>{
 const {gunzipSync}=require('node:zlib');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const load=async(q,enc)=>Buffer.from(await (await worker.fetch(new Request('https://game.example/play-current'+q,{headers:{'Accept-Encoding':enc}}),{})).arrayBuffer());
 const play='?intro=1&scene=club-budget',opening='?intro=1&scene=opening';
 const [little,big,plain,full,ambiguous]=await Promise.all([load(play,'gzip'),load(opening,'gzip'),load(play,'identity'),load('','identity'),load(play+'&scene=opening','identity')]);
 assert(big.length-little.length>150000);assert.deepEqual(gunzipSync(little),plain);
 assert.deepEqual(gunzipSync(big),full);assert.deepEqual(ambiguous,full);
 assert(plain.includes(Buffer.from('"opening-pass-cels":"/runtime/yard-art-')));
 assert(full.includes(Buffer.from('"opening-pass-cels":"data:image/webp;base64,')));
});

test('First 2x2 compact objective changes only once the real action completes',()=>{
 const vm=require('node:vm'),src=fs.readFileSync('dist/turnview.js','utf8');
 const status=vm.runInNewContext(src.slice(src.indexOf('function duoGoalStatus('),src.indexOf('function duoMatchNote('))+';duoGoalStatus');
 const g={m:{storyFixture:'yard-duo',yardDuoAttempt:1,yardDuoIntention:{id:'team'}},timeline:[],phase:'choose'};
 assert.equal(status(g),'Цель: точный пас');
 g.timeline.push({actorId:'P09',duoIntentionProof:'team',minute:12});g.phase='show';
 assert.equal(status(g),'Цель: точный пас');
 g.phase='choose';assert.equal(status(g),'Пас принят · 12′');
 g.m.yardDuoIntention.id='chance';assert.equal(status(g),'Цель: личный гол');
 g.phase='end';assert.equal(status(g),'Цель не выполнена');
 g.timeline.push({actorId:'P09',duoIntentionProof:'chance',minute:13});
 assert.equal(status(g),'Твой гол · 13′');
 g.m.yardDuoAttempt=2;assert.equal(status(g),'');
});

test('A direct boot failure leaves the normal route usable, preserving the exact demo query without looping',()=>{
 const vm=require('node:vm'),shell=fs.readFileSync('shell.html','utf8');
 assert.match(shell,/<a href="\/" data-light-boot>Открыть обычную версию<\/a>/);
 const begin=shell.indexOf('(()=>{',shell.indexOf('class="game-boot"')),end=shell.indexOf('</script>',begin),link={href:'/'};
 let active=true,n=0;
 const retry={hidden:true},status={textContent:''},handlers={};
 const document={querySelector:q=>q==='[data-light-boot]'?link:active?{querySelector:k=>k==='.game-boot-status'?status:retry}:null};
 vm.runInNewContext(shell.slice(begin,end),{location:{pathname:'/play-current',search:'?intro=1&scene=yard-duo&motive=team'},document,window:{addEventListener:(k,fn)=>handlers[k]=fn,setTimeout:()=>5,clearTimeout:()=>n++}});
 assert.equal(link.href,'/?intro=1&scene=yard-duo&motive=team');
 handlers.error({error:new Error('game did not start')});
 assert.equal(n,1);assert.equal(retry.hidden,false);assert.match(status.textContent,/обычную версию/);
 active=false;status.textContent='live';handlers.error({error:new Error('unrelated')});assert.equal(status.textContent,'live');
});

test('International away rehearsal compares two fully played matches with identical kickoff and no career writes',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let reads=0;const blocked=()=>{reads++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=international-away',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 assert.match(screen(),/Первый выезд за границу[^]+Пробные матчи и монеты не меняют твою карьеру/);
 assert.equal(run("League.next(s).away"),'ray');
 const kickoff=[],plans=[];
 for(const format of ['closed','open']){
  assert.match(screen(),/data-action="intlSponsor:open"/);
  run("act('intlSponsor:"+format+"');act('leagueMatch')");
  assert.equal(run('matchUI.restore.m.official'),true);
  assert.equal(run('matchUI.restore.m.score.join(":")'),'0:0');
  kickoff.push(run('JSON.stringify({seed:matchUI.restore.m.seed,weather:matchUI.restore.m.weather,fixture:matchUI.restore.m.fixture,players:matchUI.restore.m.players})'));
  plans.push(run('matchUI.restore.m.rivalPlan'));
  assert.equal(run('!!matchUI.restore.m.intlSponsor'),format==='open');
  for(let i=0;i<80&&run('matchUI.restore.phase')!=='end';i++){
   const phase=run('matchUI.restore.phase');
   if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
   else if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
   else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
   else assert(run("(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(x=>!x.tired&&!x.offside&&!x.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to)})()"));
   run('matchUI.store(matchUI.restore)');
  }
  assert.equal(run('matchUI.restore.phase'),'end');
  assert(run('matchUI.restore.timeline.length>=12'));
  const score=run('matchUI.restore.m.score.join(":")');
  run('matchUI.done(matchUI.restore);matchUI.exit(true)');
  assert.equal(run("intlTrialResults.get('"+format+"').score.join(':')"),score);
  if(format==='closed'){
   assert.match(screen(),/data-intl-trial-results[^]+Закрытая разминка[^]+Без контракта/);
   run("act('restartIntlTrial')");
   assert.equal(run('intlTrialResults.size'),1);
  }else{
   assert.match(screen(),/data-intl-trial-results[^]+Закрытая разминка[^]+Открытая разминка[^]+Спонсор: (100|0) ◈/);
   assert.equal(run("intlTrialResults.get('open').earned"),run('League.intlSponsorReceipt(s.league).earned'));
  }
 }
 assert.equal(kickoff[0],kickoff[1]);assert.notEqual(plans[0],plans[1]);
 run(`(()=>{let f=League.next(s);while(f.away!=='ray'){
  s.day=f.day;
  if(!League.record(s,{phase:'FINISHED',fixture:f.key,matchId:'example-home-'+f.key,score:[1,1]}))throw Error('sample round not recorded');
  f=League.next(s);
 }s.day=f.day;render();})()`);
 assert.match(screen(),/Совет от хозяев[^]+intlCamp:defence[^]+45 ◈[^]+intlCamp:attack/);
 const coins=run('s.coins');
 run("act('intlCamp:defence')");
 assert.equal(run('s.coins'),coins-45);
 assert.match(screen(),/Оплачено: Сбор защитников · 45 ◈/);
 run("act('leagueMatch')");
 assert.equal(run('matchUI.restore.m.intlCamp.plan'),'defence');
 assert.equal(run('matchUI.restore.m.intlCamp.key'),run('League.next(s).key'));
 assert.equal(reads,0);
});

test('First foreign trip opens one paid club camp for the exact following foreign fixture',()=>{
 const F=require('./dist/core'), L=require('./dist/season'), Squad=require('./dist/squad'), T=require('./dist/turn');
 const rows=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 for(const pick of ['defence','attack']){
  let s=F.newCareer(rows);
  const l=L.ensure(s);l.level=2;l.number=3;
  const bundle=()=>{const f=L.next(s);s.day=f.day;return f;};
  let f=bundle();
  const match=(s,f)=>{const m=F.match(s,L.opponentRows(rows,f.opponent),17);m.fixture=f.key;return Squad.dress(s,m,s.formation,true);};
  const record=official=>L.record(s,{phase:'FINISHED',fixture:f.key,matchId:'foreign-'+f.key,score:[1,1],official});
  while(f.away!=='ray'){assert(record(false));f=bundle();}
  assert.equal(L.intlCampOffer(s,f),null);
  const unplayed=structuredClone(s);
  assert(record(true));
  while((f=bundle()).away!=='ray'){
   assert(!L.buyIntlCamp(s,f,pick));
   assert(record(false));
  }
  assert.equal(L.intlCampOffer(s,f).key,f.key);
  assert.equal(L.intlCampOffer(unplayed,f),null);
  const coins=s.coins,prior=structuredClone(s.p);
  assert(!L.buyIntlCamp({...s,coins:44},f,pick));
  assert(!L.buyIntlCamp({...s,pendingMatch:{}},f,pick));
  assert(L.buyIntlCamp(s,f,pick));
  assert(!L.buyIntlCamp(s,f,pick==='attack'?'defence':'attack'));
  assert.equal(s.coins,coins-45);
  assert.deepEqual(F.seasonCashflow(s).categories.travel,{income:0,expense:45});
  s=JSON.parse(JSON.stringify(s));
  assert.deepEqual(s.p,prior);
  const m=match(s,f),regular=structuredClone(m),p=L.intlCampPlans[pick];
  assert(m?.official);
  assert(!L.applyIntlCamp(s,L.fixture(s.league,0),m));
  assert(!L.applyIntlCamp(s,f,{...m,official:false}));
  assert(L.applyIntlCamp(s,f,m));assert(!L.applyIntlCamp(s,f,m));
  assert(m.intlCamp.players.length>0);
  for(const [i,x] of m.players.entries()){
   const eligible=x.team===0&&p.roles.includes(x.role),want=eligible?Math.max(0,Math.min(6,100-regular.players[i][p.stat])):0;
   assert.equal(x[p.stat],regular.players[i][p.stat]+want);
  }
  const g=T.create(m);
  assert.deepEqual(g.m.intlCamp,m.intlCamp);
  for(let i=0;i<80&&g.phase!=='end';i++){
   if(g.phase==='show')assert(T.complete(g));
   else if(g.phase==='half')assert(T.half(g));
   else if(g.phase==='storm')assert(T.resumeStorm(g));
   else{const x=T.opts(g).find(q=>!q.tired&&!q.offside&&!q.returnFlag);assert(x&&T.commit(g,g.serial,x.id,x.to));}
  }
  assert.equal(g.phase,'end');assert(L.record(s,g.m));assert(!L.record(s,g.m));
  const settled=L.intlCampReceipt(s.league);
  assert.equal(settled.plan,pick);assert.equal(settled.cost,45);assert.deepEqual(settled.players,m.intlCamp.players);
  assert.equal(L.intlCampOffer(s,L.next(s)),null);
  assert.equal(F.seasonCashflow(s).categories.travel.expense,45);
 }
});

test('Public World Final starts from 0:0, plays the deciding turns, and awards ownership only on actual victory',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let reads=0;const blocked=()=>{reads++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=world-final',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 assert.match(screen(),/final-trial-title[^]+Мировой финал[^]+Играть мировой финал/);
 assert.equal(run('s.worldFinals?.length??0'),0);
 assert.equal(run('ClubNetwork.gate(s)'),false);
 for(const [strategy,expected] of [[0,false],[158,true]]){
 let decisionSeed=strategy;
 run("act('worldMatch')");
 assert.equal(run('matchUI.restore.m.worldKey'),'W4-final');
 assert.equal(run('matchUI.restore.m.score.join(":")'),'0:0');
 assert.equal(run('matchUI.restore.cup'),true);
 for(let i=0;i<100&&run('matchUI.restore.phase')!=='end';i++){
  const phase=run('matchUI.restore.phase');
  if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
  else if(phase==='half'||phase==='extraStart')assert(run('Tactical.half(matchUI.restore)'));
  else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
  else if(phase==='shoot')assert(run('Tactical.kickout(matchUI.restore,matchUI.restore.serial,'+((i+strategy)%3)+')'));
  else{
   decisionSeed=(Math.imul(decisionSeed,1664525)+1013904223)>>>0;
   assert(run("(()=>{const g=matchUI.restore,o=Tactical.opts(g).filter(x=>!x.tired&&!x.offside&&!x.returnFlag),x=o["+decisionSeed+"%o.length];return !!x&&Tactical.commit(g,g.serial,x.id,x.to)})()"));
  }
  run('matchUI.store(matchUI.restore)');
 }
 assert.equal(run('matchUI.restore.phase'),'end');
 const played=JSON.parse(run("JSON.stringify({id:matchUI.restore.m.matchId,score:matchUI.restore.m.score,pen:matchUI.restore.m.penalties??null,turns:matchUI.restore.timeline.length})"));
 assert(played.turns>=18);
 const won=played.score[0]===played.score[1]?played.pen?.[0]>played.pen?.[1]:played.score[0]>played.score[1];
 assert.equal(won,expected);assert.deepEqual(played.score,[0,0]);
 if(played.score[0]===played.score[1]){assert(played.pen&&played.pen[0]!==played.pen[1]);assert(run('matchUI.restore.m.extraTime'));}
 run('matchUI.done(matchUI.restore);matchUI.exit(true)');
 assert.equal(run('s.worldFinals[0].id'),played.id);
 assert.equal(run('s.worldFinals[0].earned'),won?650:150);
 assert.equal(run('ClubNetwork.gate(s)'),won);
 assert.equal(run('MatchReport.find(s,s.worldFinals[0].id)?.kind'),'world');
 assert.match(screen(),won?/Мировой финал: победа[^]+trialWorldClubs/:/Мировой финал: поражение[^]+Поражение не открывает покупку/);
 assert.equal(run('s.coins'),3000+(won?650:150));
 if(won){
  run("act('trialWorldClubs');act('quoteSecond:harbor')");
  assert.match(screen(),/data-action="buySecond:harbor"/);
  const price=run('ClubNetwork.quote(s,"harbor").price');
  run("act('buySecond:harbor')");
  assert.equal(run('ClubNetwork.state(s).id'),'harbor');
  assert.equal(run('s.coins'),3650-price);
  assert.match(screen(),/club-debut-title[^]+Дебют «Луз Норте»[^]+выплаты за матч: 78 ◈[^]+Следующий день/);
  assert(screen().indexOf('club-debut-title')<screen().indexOf('Старт и запас'));
  run("act('advance')");
  assert.equal((screen().match(/data-action="networkKickoff:/g)??[]).length,1);
  const own=run('s.coins'), opening=run('ClubNetwork.state(s).budget');
  const debut=run('ClubNetwork.next(s).key');
  run("globalThis.clubBeforeDebut=structuredClone(s);act('networkPlay:"+debut+"')");
  assert.equal(run('ClubNetwork.state(s).results[0].mode'),'simulated');
  assert.match(screen(),/Первый результат «Луз Норте»[^]+тренер провёл матч/);
  assert.doesNotMatch(screen(),/Разобрать дебют/);
  run("s=clubBeforeDebut;save();render();act('networkKickoff:"+debut+"')");
  assert.equal(run('matchUI.restore.m.networkKey'),debut);
  for(let i=0;i<80&&run('matchUI.restore.phase')!=='end';i++){
   const phase=run('matchUI.restore.phase');
   if(phase==='show')assert(run('Tactical.complete(matchUI.restore)'));
   else if(phase==='half')assert(run('Tactical.half(matchUI.restore)'));
   else if(phase==='storm')assert(run('Tactical.resumeStorm(matchUI.restore)'));
   else assert(run("(()=>{const g=matchUI.restore,x=Tactical.opts(g).find(q=>!q.tired&&!q.offside&&!q.returnFlag);return !!x&&Tactical.commit(g,g.serial,x.id,x.to)})()"));
   run('matchUI.store(matchUI.restore)');
  }
  assert.equal(run('matchUI.restore.phase'),'end');
  const playedClub=run('matchUI.restore.m.matchId');
  run('matchUI.done(matchUI.restore);matchUI.exit(true)');
  assert.equal(run('s.coins'),own);
  assert.equal(run('ClubNetwork.state(s).results[0].matchId'),playedClub);
  assert.equal(run('ClubNetwork.state(s).results[0].before'),opening);
  assert.equal(run('ClubNetwork.state(s).results[0].after'),run('ClubNetwork.state(s).budget'));
  assert.match(screen(),/Первый результат «Луз Норте»[^]+сыграно вручную[^]+выплаты[^]+Разобрать дебют/);
  run("act('openClubRoundReport')");
  assert.equal(run('reportId'),playedClub);
  run("act('openLeague')");
 }else{
  run("act('trialWorldClubs')");assert.equal(run('tab'),'league');
  assert.equal(run('ClubNetwork.quote(s,"harbor")'),null);
 }
 run("act('restartWorldTrial')");
 assert.equal(run('s.worldFinals?.length??0'),0);
 assert.equal(run('s.coins'),3000);
 assert.equal(run('ClubNetwork.state(s)'),null);
 }
 assert.equal(reads,0);
});

test('Hosted startup sends gzip only to accepting clients and preserves exact boot assets',async()=>{
 const {gunzipSync}=require('node:zlib');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const at=(path,encoding,method='GET')=>worker.fetch(new Request('https://game.example'+path,{method,headers:encoding?{'Accept-Encoding':encoding}:{}}),{});
 const page='/?intro=1&scene=opening&boot=split';
 const shell=await (await at(page)).text();
 const scripts=[...shell.matchAll(/data-rising-online-runtime src="(\/runtime\/[^"]+)"/g)].map(m=>m[1]);
 assert.equal(scripts.length,2);
 for(const path of [page,...scripts]){
  const raw=await at(path,'gzip;q=0, *;q=1'),compressed=await at(path,'br, gzip, deflate');
  assert.equal(raw.status,200);assert.equal(compressed.status,200);
  assert.equal(raw.headers.get('Vary'),'Accept-Encoding');
  assert.equal(compressed.headers.get('Vary'),'Accept-Encoding');
  assert.equal(raw.headers.get('Content-Encoding'),null);
  assert.equal(compressed.headers.get('Content-Encoding'),'gzip');
  assert.equal(raw.headers.get('Content-Type'),compressed.headers.get('Content-Type'));
  assert.equal(raw.headers.get('Cache-Control'),compressed.headers.get('Cache-Control'));
  const r=Buffer.from(await raw.arrayBuffer()),z=Buffer.from(await compressed.arrayBuffer());
  assert(z.length<r.length*.5);
  assert(gunzipSync(z).equals(r));
  const head=await at(path,'gzip','HEAD');
  assert.equal(head.headers.get('Content-Encoding'),'gzip');assert.equal((await head.arrayBuffer()).byteLength,0);
 }
});

test('Stalled boot distinguishes each delivered script without touching the saved scene',()=>{
 const vm=require('node:vm'),shell=fs.readFileSync('shell.html','utf8');
 const start=shell.indexOf('(()=>{',shell.indexOf('class="game-boot"'));
 const script=shell.slice(start,shell.indexOf('</script>',start)),a={},f={};
 let watch,cleared=0,active=true;
 const status={textContent:'Подготавливаем поле…'},retry={hidden:true};
 const field={querySelector(q){return q==='.game-boot-status'?status:retry;}};
 const doc={querySelector(q){return q==='[data-standalone-retry]'?f:active?field:null;}};
 const window={setTimeout(fn){watch=fn;return 7;},clearTimeout(){cleared++;},addEventListener(k,fn){a[k]=fn;}};
 const ctx={document:doc,window,location:{pathname:'/',search:'?intro=1&scene=world-final'}};
 vm.runInNewContext(script,ctx);
 const engine={hasAttribute:()=>true,getAttribute:()=>'/runtime/game-bbbbb.js'};
 const app={hasAttribute:()=>true,getAttribute:()=>'/runtime/game-ui-abcd.js'};
 const image={hasAttribute:()=>false};
 a.load({target:image});assert.equal(cleared,0);
 watch();assert.match(status.textContent,/Ждём движок и интерфейс/);
 a.load({target:engine});watch();assert.match(status.textContent,/Движок получен, ждём интерфейс/);
 a.load({target:app});watch();assert.match(status.textContent,/Файлы получены, ждём запуска/);
 assert.equal(cleared,0);
 a.error({target:app});assert.match(status.textContent,/файлы игры \(интерфейс\)/);
 a.load({target:doc});assert.equal(cleared,2);assert.match(status.textContent,/интерфейс/);
 active=false;status.textContent='Игра началась';watch();assert.equal(status.textContent,'Игра началась');
 assert.equal(ctx.location.search,'?intro=1&scene=world-final');
});

test('Beginning a trial at the opening boots and plays a first ball touch from just the HTML response',async()=>{
 const vm=require('node:vm'),{gunzipSync}=require('node:zlib');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const at=(path,gzip=false)=>worker.fetch(new Request('https://game.example'+path,{headers:gzip?{'Accept-Encoding':'gzip'}:{}}),{});
 const page='/?intro=1&scene=opening';
 const zip=await at(page,true),uncompressed=await at(page);
 assert.equal(zip.headers.get('Content-Encoding'),'gzip');assert.equal(zip.headers.get('Cache-Control'),'no-store');
 const size=Buffer.from(await zip.arrayBuffer()),raw=Buffer.from(await uncompressed.arrayBuffer()),html=raw.toString();
 assert(size.length<620000);
 assert(gunzipSync(size).equals(raw));
 assert.doesNotMatch(html,/<script[^>]+(?:src=|data-rising-online-runtime)/);
 assert.match(html,/function act\(/);
 assert.match(html,/opening-pass-plate":"\/runtime\//);
 assert.match(await(await at(page+'&boot=split')).text(),/<script defer data-rising-online-runtime/);
 assert.match(await(await at(page+'&scene=opening')).text(),/<script defer data-rising-online-runtime/);
 assert.match(await(await at('/?boot=split')).text(),/<script defer data-rising-online-runtime/);
 const nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let reads=0;const blocked=()=>{reads++;throw Error('preview touched real storage')};
 const c=vm.createContext({document:{querySelector:id=>id==='[data-standalone-retry]'?null:node(id),body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=opening',pathname:'/'},URLSearchParams,localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 assert.equal(node('[data-light-boot]').href,page+'&boot=split');
 assert.match(screen(),/data-opening-step="0"[^]+data-action="homeTouch:middle"/);
 run("act('homeTouch:middle')");
 assert.equal(run('Story.homeTouch(s).last.hit'),true);
 run("act('nextOpening')");
 assert.match(screen(),/data-opening-step="1"[^]+data-action="openingBallReturn:partner"/);
 assert.equal(reads,0);
});

test('One-response main career reopens the same real save and negotiates the cached representation',async()=>{
 const vm=require('node:vm'),{gunzipSync}=require('node:zlib');
 const {default:worker}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'));
 const at=(path,headers={})=>worker.fetch(new Request('https://game.example'+path,{headers}),{});
 const raw=await at('/'),compressed=await at('/',{'Accept-Encoding':'gzip'});
 const html=await raw.text(),zip=Buffer.from(await compressed.arrayBuffer()),cache=compressed.headers.get('ETag');
 assert(zip.length<620000);
 assert.equal(gunzipSync(zip).toString(),html);
 assert.doesNotMatch(html,/<script[^>]+(?:src=|data-rising-online-runtime)/);
 assert.equal(raw.headers.get('Cache-Control'),'no-cache');
 assert.equal(compressed.headers.get('Vary'),'Accept-Encoding');
 assert(cache?.includes('gzip'));assert.notEqual(cache,raw.headers.get('ETag'));
 for(const marker of [cache,'W/'+cache]){
  const cached=await at('/',{'Accept-Encoding':'gzip','If-None-Match':marker});
  assert.equal(cached.status,304);assert.equal(cached.body,null);assert.equal(cached.headers.get('ETag'),cache);
 }
 assert.equal((await at('/',{'If-None-Match':cache})).status,200);
 assert.equal((await at('/?boot=split',{'Accept-Encoding':'gzip','If-None-Match':cache})).status,200);
 const saves=new Map();
 const boot=()=>{
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
  const blocked=()=>{throw Error('real career must not use demo storage')};
  const c=vm.createContext({document:{querySelector:id=>id==='[data-standalone-retry]'?null:node(id),body:{classList:{add(){},remove(){}}},addEventListener(){}},
   location:{search:'',pathname:'/'},URLSearchParams,localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)},sessionStorage:{getItem:blocked,setItem:blocked},
   structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
  c.window=c;
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
  return {run:code=>vm.runInContext(code,c),screen:()=>node('#root').innerHTML,node};
 };
 const a=boot();assert.equal(a.node('[data-light-boot]').href,'/?boot=split');
 assert.match(a.screen(),/data-opening-step="0"/);
 a.run("act('homeTouch:middle');act('nextOpening')");
 assert.match(a.screen(),/data-opening-step="1"/);
 assert.equal(saves.size,1);assert(saves.has('rising-stars-v1'));
 const before=saves.get('rising-stars-v1'),b=boot();
 assert.equal(b.run('Story.homeTouch(s).last.hit'),true);
 assert.match(b.screen(),/data-opening-step="1"/);
 assert.equal(saves.get('rising-stars-v1'),before);
});

test('Opening pitch allows direct targets and scoped numeric shortcuts without auto-advancing story',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 const c=vm.createContext({document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=opening',pathname:'/'},structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;
 for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 node('#root').querySelector=q=>{
  const action=/^button\[data-action="([^"]+)"\]$/.exec(q)?.[1];
  if(!action)return null;
  return [...screen().matchAll(/<button[^>]+>/g)].some(x=>x[0].includes('data-action="'+action+'"'))?node(q):null;
 };
 assert.match(screen(),/<rect data-action="homeTouch:middle" class="home-touch-hit"/);
 assert.match(screen(),/<button[^>]+data-action="homeTouch:middle" aria-keyshortcuts="2"/);
 assert.match(screen(),/opening-cinematic-tools"><button[^>]+data-action="nextOpening"/);
 const key=(value,active,repeat=false)=>{
  c.keyData={key:value,repeat,target:{closest:()=>active},preventDefault(){c.blocked=true;}};
  c.blocked=false;run('openingActionKey(keyData)');return c.blocked;
 };
 assert.equal(key('2',false),false);assert.equal(run('Story.homeTouch(s).last'),null);
 assert.equal(key('2',true,true),false);
 assert.equal(key('2',true),true);
 assert.equal(run('Story.homeTouch(s).last.hit'),true);assert.equal(run('openingStep'),0);
 assert.doesNotMatch(screen(),/home-touch-hit/);
 run("act('nextOpening')");
 assert.match(screen(),/openingBallReturn:partner" aria-keyshortcuts="1"/);
 assert.equal(key('3',true),false);assert.equal(run('Story.openingBallReturn(s).selected'),null);
 assert.equal(key('1',true),true);assert.equal(run('Story.openingBallReturn(s).selected'),'partner');
 assert.equal(run('openingStep'),1);
});

test('First yard 2x2 preview quotes the actual first move for the chosen shape without granting a goal',()=>{
 const vm=require('node:vm'),bundle=fs.readFileSync('dist/index.html','utf8'),nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',children:[],addEventListener(){},querySelector(){return null},focus(){}});return nodes.get(id)};
 let outside=0;const blocked=()=>{outside++;throw Error('preview touched real storage')};
 let instant=0;
 const c=vm.createContext({Date:class extends Date{static now(){return instant;}},document:{querySelector:node,body:{classList:{add(){},remove(){}}},addEventListener(){}},
  location:{search:'?intro=1&scene=yard-duo&motive=team',pathname:'/'},localStorage:{getItem:blocked,setItem:blocked},sessionStorage:{getItem:blocked,setItem:blocked},
  structuredClone,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}});
 c.window=c;for(const m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],c);
 const run=code=>vm.runInContext(code,c),screen=()=>node('#root').innerHTML;
 run('TurnView.shell=(_host,_match,controls)=>globalThis.matchUI=controls;');
 assert.match(screen(),/Если начинаешь с мячом[^]+Пас в ноги[^]+Шансы только для начальной позиции/);
 const first=run('JSON.stringify(yardDuoOpeningRead(s))'),coins=run('s.coins');
 run("act('yardDuoShape:wide')");
 const shown=run('JSON.stringify(yardDuoOpeningRead(s))');
 assert.notEqual(first,shown);
 assert.equal(run('s.coins'),coins);assert.equal(run('s.campaign.yardDuo.games.length'),0);
 assert.match(screen(),/yardDuoShape:wide" aria-pressed="true"/);
 assert.notEqual(run("buildYardDuoKickoff(s,3).m.owner"),'P09');
 instant=(Math.imul(run('s.nextMatch')+1,2654435761)^2)>>>0;
 run("act('yardDuoMatch')");
 assert.equal(run('matchUI.restore.m.owner'),'P09');
 assert.equal(run('matchUI.restore.m.score.join(":")'),'0:0');
 const fromMatch=run(`(()=>{const g=matchUI.restore,to=F.get(g.m,'P10');
  if(!Tactical.target(g,to.id))return null;
  const list=Tactical.opts(g),read=id=>{const x=list.find(q=>q.id===id&&q.to===to.id);
   return x&&Number.isFinite(x.p)&&!x.offside&&!x.tired&&!x.returnFlag?Math.round(x.p*100):null;};
  const hero=F.get(g.m,'P09');return JSON.stringify({feet:read('pass'),lead:read('through'),hero:{x:hero.x,y:hero.y}});})()`);
 assert.equal(fromMatch,shown);
 assert(run("Tactical.commit(matchUI.restore,matchUI.restore.serial,'pass','P10')"));
 assert(run('Tactical.complete(matchUI.restore)'));
 assert.equal(run('matchUI.restore.timeline.length'),1);
 assert.equal(outside,0);
});

test('First yard tackle separates winning the ball from conceding it immediately to the counterpress',()=>{
 const vm=require('node:vm'),F=require('./dist/core'),S=require('./dist/story'),T=require('./dist/turn'),M=require('./dist/matchsave');
 const R=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const view=fs.readFileSync('dist/turnview.js','utf8'),label=vm.runInNewContext(view.slice(view.indexOf('function receiptLabel('),view.indexOf('let R=null'))+';receiptLabel');
 const base=S.beginRoad(F.newCareer(R),true);
 assert(S.pickFirstBall(base,'borrow'));
 for(const lane of S.soloTargets)assert(S.soloShot(base,lane).hit);
 assert(S.inviteRoad(base,'ren'));
 for(const action of ['feet','right','shot'])assert(S.pairChoice(base,action)?.ok);
 let regain=null,keep=null;
 for(let seed=1;seed<500&&!(regain&&keep);seed+=2){
  const s=structuredClone(base),m=S.yardDuoMatch(s,R,seed),g=T.create(m,{short:true,windFlight:1,groundRoll:1,defensiveHandoffRules:2});
  const fx=T.commit(g,g.serial,'tackle');
  if(!fx?.motion?.won)continue;
  const row=g.timeline.at(-1),other=F.get(m,fx.end.owner);
  if(other.team===0)keep={s,g,fx,row};
  else if(fx.rival?.result==='перехват')regain={s,g,fx,row};
 }
 assert(regain&&keep);
 const {s,g,fx,row}=regain;
 assert.equal(F.get(g.m,fx.before.owner).team,1);
 assert.equal(F.get(g.m,fx.mid.owner).team,0);
 assert.equal(F.get(g.m,fx.end.owner).team,1);
 assert.deepEqual(row.turnover,{actor:fx.mid.owner,by:fx.end.owner,name:F.get(g.m,fx.end.owner).name});
 assert.equal(label(g)[0],'Розыгрыш…');
 assert(T.complete(g));assert(M.begin(s,g,'short'));
 const loaded=M.read(JSON.parse(JSON.stringify(s))).g;
 assert.match(label(loaded)[0],/Отобрали, но мяч снова у соперника/);
 assert.equal(label(loaded)[1],'Прессинг: '+row.turnover.name+' вернул мяч');
 delete loaded.timeline.at(-1).turnover;
 assert.equal(label(loaded)[0],'Отбор · успех');
 assert.equal(keep.row.turnover,undefined);
 assert(T.complete(keep.g));
 assert.equal(label(keep.g)[0],'Отбор · успех');
});

test('Counterpress replay holds the ball until a second visible and audible contact',()=>{
 const F=require('./dist/core'),S=require('./dist/story'),T=require('./dist/turn'),P=require('./dist/pitch'),M=require('./dist/matchsave');
 const R=JSON.parse(fs.readFileSync('dist/roster.js','utf8').replace('window.ROSTER=','').replace(/;$/,''));
 const s=S.beginRoad(F.newCareer(R),true);
 assert(S.pickFirstBall(s,'borrow'));
 for(const lane of S.soloTargets)assert(S.soloShot(s,lane).hit);
 assert(S.inviteRoad(s,'ren'));
 for(const action of ['feet','right','shot'])assert(S.pairChoice(s,action)?.ok);
 let g,fx;
 for(let seed=1;seed<500;seed+=2){
  g=T.create(S.yardDuoMatch(structuredClone(s),R,seed),{short:true,windFlight:1,groundRoll:1,defensiveHandoffRules:2});
  fx=T.commit(g,g.serial,'tackle');
  if(fx?.turnover)break;
 }
 assert(fx?.turnover&&fx.duration>1);
 const beats=P.reclaimAudio(fx);
 assert.equal(beats.length,2);
 const frame=(u,brief=false)=>P.replayFrame({...fx,elapsed:fx.duration*u},{brief});
 const first=P.replayFrame({...fx,elapsed:beats[0].at+1e-6});
 assert.equal(first.touch?.kind,'tackle');
 assert.equal(first.touch.playerId,fx.mid.owner);
 for(const u of [.56,.67,.79]){
  assert.deepEqual(frame(u).ball,fx.mid.ball);
  assert.equal(frame(u).owner,fx.mid.owner);
  assert.equal(frame(u).touch,null);
 }
 assert.equal(frame(.79).poses[fx.end.owner].kind,'tackle');
 const second=P.replayFrame({...fx,elapsed:beats[1].at+1e-6});
 assert.equal(second.touch?.kind,'intercept');
 assert.equal(second.touch.playerId,fx.end.owner);
 assert.equal(second.owner,fx.mid.owner);
 assert.equal(frame(.95).owner,fx.end.owner);
 assert.deepEqual(frame(1).ball,fx.end.ball);
 assert.equal(frame(.85,true).touch,null);
 assert.deepEqual(P.reclaimAudio({...fx,duration:.18}),[]);
 for(const turnover of [undefined,{...fx.turnover,by:'not-on-the-field'}]){
  const other={...fx,turnover};
  assert.deepEqual(P.reclaimAudio(other),[]);
  assert.equal(P.replayFrame({...other,elapsed:beats[1].at}).touch,null);
 }
 assert(T.complete(g));g.lastReplay=M.replayRecord(g,fx);
 const saved=M.previousReplay(JSON.parse(JSON.stringify(g)));
 assert.deepEqual(P.replayFrame({...saved,elapsed:beats[1].at+1e-6}),second);
});
