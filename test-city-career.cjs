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
