(function(root,factory){const c=factory(typeof module!=='undefined'?require('./core'):root.Football);if(typeof module!=='undefined')module.exports=c;else root.TrainingPlan=c})(globalThis,F=>{
const role={GK:['keeper','pass','rest','keeper','rest','keeper','rest'],DF:['tackle','pass','rest','tackle','rest','dribble','rest'],MF:['pass','dribble','rest','pass','rest','tackle','rest'],FW:['aim','dribble','rest','aim','rest','pass','rest']};
const names={rest:'Восстановление',...Object.fromEntries(Object.entries(F.drills).map(([k,[name]])=>[k,name]))};
const pool=s=>[...s.p,...(s.reserve||[])];
const player=(s,id)=>pool(s).find(p=>p.id===id);
const week=s=>Math.floor((s.day-1)/7), today=s=>(s.day-1)%7;
function template(s,id){const p=player(s,id);return p?(s.trainingPlan?.[id]?.slots??role[p.role]).slice():[]}
function override(s,id,slot){const q=s.trainingPlan?.[id];return q?.week===week(s)?q.overrides?.[slot]:undefined}
function options(s,id){return template(s,id).map((k,i)=>override(s,id,i)??k)}
function receipt(s,id,slot=today(s)){const q=s.trainingPlan?.[id];return q?.week===week(s)?q.days[slot]??null:null}
function record(s,id){s.trainingPlan??={};const q=s.trainingPlan[id]??={slots:template(s,id),week:week(s),days:{},overrides:{}};if(q.week!==week(s)){q.week=week(s);q.days={};q.overrides={}}return q}
function edit(s,id,slot,k){if(!player(s,id)||!Number.isInteger(slot)||slot<today(s)||slot>=7||!Object.hasOwn(names,k)||receipt(s,id,slot))return false;const q=record(s,id);q.slots[slot]=k;if(q.overrides)delete q.overrides[slot];return true}
const practice={GK:'keeper',DF:'tackle',MF:'pass',FW:'aim'};
function teamPlan(s,slot,mode){
 if(!Number.isInteger(slot)||slot<today(s)||slot>=7||!['rest','roles'].includes(mode))return null;
 const roster=pool(s),done=roster.filter(p=>receipt(s,p.id,slot)),changes=[];
 for(const p of roster){
  if(done.includes(p))continue;
  const k=mode==='rest'?'rest':practice[p.role];
  if(k&&options(s,p.id)[slot]!==k)changes.push({id:p.id,k});
 }
 return {changes,done:done.length,same:roster.length-done.length-changes.length};
}
function assign(s,slot,mode){
 const q=teamPlan(s,slot,mode);if(!q)return null;
 for(const {id,k} of q.changes){const t=record(s,id);t.overrides??={};t.overrides[slot]=k;}
 return q;
}
function status(s,id){const p=player(s,id);if(!p)return 'missing';if(receipt(s,id))return 'done';const k=options(s,id)[today(s)];if(k==='rest')return Object.keys(F.drills).some(key=>s.trained[id+':'+key])?'worked':'ready';return F.inRehab(p,s.day)?'injured':p.energy<12?'tired':(s.trained[id+':'+k]||0)>=3?'limit':'ready'}
function finish(s,id,k,change){const p=player(s,id);if(!p||receipt(s,id)||options(s,id)[today(s)]!==k||!Number.isFinite(change)||!Object.hasOwn(F.drills,k)||!(s.trained[id+':'+k]>0))return false;record(s,id).days[today(s)]={k,mode:'manual',gain:change,energy:-12};return true}
function apply(s,id){const p=player(s,id);if(status(s,id)!=='ready')return null;const k=options(s,id)[today(s)],before=p.energy;let gain=0;
if(k==='rest'){
 p.energy=F.clamp(p.energy+16);p.stress=F.clamp(p.stress-12);p.medicalUntil=Math.max(p.medicalUntil??0,s.day+1);F.log(s,p.name+' · восстановление по плану');
}else{gain=F.train(s,id,k,.55,{record:false});if(gain===null)return null}
return record(s,id).days[today(s)]={k,mode:k==='rest'?'rest':'auto',gain,energy:p.energy-before}}
function endDay(s,active,{matchDay=false}={}){
 if(s.teamAutoTraining!==true||s.teamTrainingLast?.day===s.day)return null;
 const recap={day:s.day,active:active??null,matchDay,results:[]};
 if(!matchDay){
  for(const p of pool(s)){
   if(p.id===active)continue;
   const why=status(s,p.id);
   if(why!=='ready'){recap.results.push({id:p.id,name:p.name,skip:why});continue;}
   const r=apply(s,p.id);
   recap.results.push(r?{id:p.id,name:p.name,...r}:{id:p.id,name:p.name,skip:'limit'});
  }
 }
 s.teamTrainingLast=recap;return recap;
}
return {names,week,today,options,override,teamPlan,assign,edit,status,receipt,finish,apply,endDay}
});
