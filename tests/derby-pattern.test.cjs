const assert=require('node:assert/strict'), test=require('node:test'), vm=require('node:vm'),fs=require('node:fs');
const F=require('../dist/core'),Turn=require('../dist/turn');
const rows=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/roster.js','utf8')+';window.ROSTER',{window:{}});
const event=(actorId,to,move='pass')=>({actorId,completedPass:{to,move}});
function scene(){
 const m=F.match(F.newCareer(rows),rows,91);m.storyFixture='yard';
 const g=Turn.create(m);g.yardPatternRules=1;
 const a=Turn.own(g);assert.equal(a.id,'P09');const b=F.get(m,'P10');
 a.x=42;a.y=35;b.x=52;b.y=29;assert(Turn.target(g,b.id));
 return g;
}
const get=(g,id='P10')=>Turn.receiverChoices(g,[id])[0]?.options.find(x=>x.id==='pass');
test('A third readable one-two is weaker; changing partner or route clears the effect',()=>{
 const g=scene(),before=get(g),other=get(g,'P08');assert(before&&other);
 g.timeline=[event('P09','P10'),event('P10','P09')];const saved=JSON.stringify(g);
 const predictable=get(g);assert.equal(predictable.p,before.p-.08);assert.equal(predictable.patternPenalty,.08);assert.equal(get(g,'P08').p,other.p);
 assert.equal(JSON.stringify(g),saved);assert.equal(get(JSON.parse(saved)).p,predictable.p);
 const through=clone=>Turn.receiverChoices(clone,['P10'])[0].options.find(x=>x.id==='through')?.p;
 assert(through(g)>0);assert.equal(through(g),through({...g,timeline:[]}));
 g.timeline.push(event('P09','P10','through'));assert.equal(get(g).p,before.p);
});
test('Old saves, other fixtures and non-completed passes retain their previous odds',()=>{
 const g=scene(),before=get(g).p;g.timeline=[event('P09','P10'),event('P10','P09')];
 delete g.yardPatternRules;assert.equal(get(g).p,before);
 g.yardPatternRules=1;g.m.storyFixture='street';assert.equal(get(g).p,before);
 g.m.storyFixture='yard';g.timeline[1]={actorId:'P10'};assert.equal(get(g).p,before);
});
