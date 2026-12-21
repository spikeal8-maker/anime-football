(function(root,factory){const x=factory(typeof module==='undefined'?root.Football:require('./core'));if(typeof module==='undefined')root.Squad=x;else module.exports=x})(globalThis,F=>{
const limit=20;
const form={
 '433':{name:'4–3–3',label:'Широкая атака',groups:[['GK',6,[34]],['DF',22,[8,25,43,60]],['MF',39,[13,34,55]],['FW',51,[34,12,56]]]},
 '442':{name:'4–4–2',label:'Две плотные линии',groups:[['GK',6,[34]],['DF',20,[9,26,42,59]],['MF',37,[7,24,44,61]],['FW',50,[26,42]]]},
 '352':{name:'3–5–2',label:'Перевес в середине',groups:[['GK',6,[34]],['DF',21,[15,34,53]],['MF',38,[5,19,34,49,63]],['FW',50,[24,44]]]},
 '4231':{name:'4–2–3–1',label:'Два опорных и три под нападающим',groups:[['GK',6,[34]],['DF',20,[8,25,43,60]],['MF',30,[24,44]],['MF',42,[10,34,58]],['FW',51,[34]]]}
};
for(const a of Object.values(form))a.slots=a.groups.flatMap(([role,x,ys])=>ys.map(y=>({role,x,y})));
const reserves=[
 ['P23','Сора Хаяси',21,'GK',72,'хладнокровный','дождь','жара'],
 ['P24','Матео Ривас',24,'DF',75,'боец','дождь','снег'],
 ['P25','Натан Брукс',22,'DF',76,'дисциплинированный','солнце','гроза'],
 ['P26','Наоки Сато',23,'MF',78,'трудолюбивый','солнце','снег'],
 ['P27','Элиас Квинн',22,'MF',79,'хладнокровный','дождь','гроза'],
 ['P28','Юто Мори',21,'FW',81,'звезда','снег','дождь']
];
function ensure(s){
 if(!Array.isArray(s.reserve))s.reserve=reserves.map(F.profile);
 s.lineups??={};if(!form[s.formation])s.formation='433';return s
}
const pool=s=>[...s.p,...(s.reserve||[])];
const loaned=(s,id)=>s.clubNetwork?.loan?.profile?.id===id;
const contractCount=s=>pool(s).length+Number(!!s.clubNetwork?.loan?.profile);
function known(s,id){return pool(s).find(p=>p.id===id)}
function sheet(s,key=s.formation){ensure(s);if(!form[key])key=s.formation;const available=pool(s),ids=new Set(),old=s.lineups[key]||[];
 const lineup=form[key].slots.map((slot,i)=>{let p=available.find(p=>p.id===old[i]&&p.role===slot.role&&!ids.has(p.id));p??=available.find(p=>p.role===slot.role&&!ids.has(p.id));if(!p)throw Error('Invalid squad roster: '+slot.role);ids.add(p.id);return p.id});s.lineups[key]=lineup;return lineup
}
function select(s,key){if(!form[key])return false;ensure(s);sheet(s,key);s.formation=key;return true}
function replace(s,slot,inId){
 const ids=sheet(s);if(!Number.isInteger(slot)||slot<0||slot>=11||ids.includes(inId))return false;
 const inPlayer=known(s,inId);if(!inPlayer||inPlayer.role!==form[s.formation].slots[slot].role)return false;
 const out=ids[slot];ids[slot]=inId;return out
}
function shape(s,key=s.formation){const ids=sheet(s,key);return form[key||s.formation].slots.map((slot,i)=>({...slot,p:known(s,ids[i]),id:ids[i]}))}
function shirt(id,elseN){const v=Number(String(id).replace(/\D/g,''));return v>0&&v<=11?v:v>=23&&v<=38?v:elseN}
function pickCaptain(players,preferred){
 return players.find(p=>p.id===preferred)??players.find(p=>p.trait==='лидер')??players.find(p=>p.role==='MF')??players[0]??null
}
function clubCaptain(s){return pickCaptain(sheet(s).map(id=>known(s,id)),s.captain)}
function appoint(s,id){if(!sheet(s).includes(id)||s.captain===id)return false;s.captain=id;return true}
function matchCaptain(m){return pickCaptain(m.players.filter(p=>p.team===0&&!p.sentOff),m.captain)}
function rally(g){
 if(g.phase!=='half'||g.extra||g.short||g.captainTalk||g.m.half!==1)return null;
 const p=matchCaptain(g.m);if(!p)return null;
 const mot=p.trait==='лидер'?7:4,stress=p.trait==='лидер'?5:3;
 let reached=0;
 for(const x of g.m.players)if(x.team===0&&!x.sentOff&&x.id!==p.id){x.mot=F.clamp(x.mot+mot);x.stress=F.clamp(x.stress-stress);reached++}
 return g.captainTalk={id:p.id,name:p.name,mot,stress,reached}
}
const suspension=(s,id)=>s.suspensions?.[id]===1;
const matchBlocked=(s,p,official)=>F.inRehab(p,s.day)||p.networkPlayedDay===s.day||official&&suspension(s,p.id);
function settleInjuries(s,m){
 if(m.phase!=='FINISHED'||!m.official||!m.strains?.length||!m.matchId)return [];
 s.injuryReceipts??=[];if(s.injuryReceipts.includes(m.matchId))return [];s.injuryReceipts.push(m.matchId);if(s.injuryReceipts.length>100)s.injuryReceipts.shift();
 const struck=[];for(const id of m.strains){
  const p=known(s,id);if(!p)continue;
  const until=(m.gameDay??s.day)+3;if((p.injuryUntil??0)>=until)continue;
  p.injuryUntil=until;p.medicalUntil=Math.max(p.medicalUntil??0,until);struck.push({name:p.name,until});
 }
 return struck
}
function benchMoraleStatus(s,p,day=s.day){
 if(!p||!Number.isSafeInteger(day)||day<1||!Number.isFinite(p.mot))return {reason:'unavailable'};
 if(F.inRehab(p,day)||day<=(p.medicalUntil??0))return {reason:'recovery'};
 if(suspension(s,p.id))return {reason:'suspended'};
 const next=Number.isSafeInteger(p.lastBenchMoraleDay)?p.lastBenchMoraleDay+4:day;
 if(day<next)return {reason:'cooldown',day:next};
 return {reason:'eligible',loss:Math.min(15,Math.max(0,p.mot))};
}
function settleBenchMorale(s,m){
 const day=m?.gameDay;
 if(m?.phase!=='FINISHED'||!m.official||typeof m.matchId!=='string'||!Number.isSafeInteger(day)||day<1||!Array.isArray(m.bench))return [];
 const participated=new Set([...(m.players??[]).filter(p=>p.team===0),...(m.exited??[])].map(p=>p.id));
 const effects=[];
 for(const q of m.bench){
  const p=known(s,q.id);
  if(!p||participated.has(p.id)||benchMoraleStatus(s,p,day).reason!=='eligible')continue;
  const previous=p.mot;
  p.mot=F.clamp(previous-15);p.lastBenchMoraleDay=day;
  const loss=previous-p.mot;
  if(loss>0)effects.push({name:p.name,loss});
 }
 return effects;
}
function cityMidfieldPair(slots){
 const a=slots.findIndex(q=>q.id==='P09'&&q.role==='FW'),b=slots.findIndex(q=>q.id==='P08'&&q.role==='MF');
 return a<0||b<0?null:[a,b];
}
function applyCityMidfield(s,slots,official){
 if(!official||s.campaign?.yardSettings?.role!=='midfield'||s.campaign?.city?.lineupRole!=='midfield')return slots;
 const pair=cityMidfieldPair(slots);if(!pair)return slots;
 const [a,b]=pair,result=slots.slice();
 result[a]={...slots[a],p:slots[b].p,id:slots[b].id};
 result[b]={...slots[b],p:slots[a].p,id:slots[a].id};
 return result;
}
function cityLineupOption(s){
 if(s.campaign?.yardSettings?.role!=='midfield'||!['borrow','repair'].includes(s.campaign?.city?.route))return null;
 const want=s.campaign.city.lineupRole==='midfield';
 const plan=matchPlan(s,s.formation,true);
 const available=want?!!plan?.slots.some(q=>q.id==='P09'&&q.role==='MF'):!!(plan&&cityMidfieldPair(plan.slots));
 return {want,available};
}
function matchPlan(s,key=s.formation,official=false){
 const wanted=shape(s,key);if(!pool(s).some(p=>matchBlocked(s,p,official)))return {slots:applyCityMidfield(s,wanted,official),misses:[],unavailable:[]};
 const eligible=pool(s).filter(p=>!matchBlocked(s,p,official)),used=new Set();
 const pick=(slot,p)=>{if(!p)return {...slot,id:null,p:null};used.add(p.id);return {...slot,id:p.id,p}};
 const slots=wanted.map(slot=>pick(slot,matchBlocked(s,slot.p,official)?null:slot.p));
 for(const slot of slots)if(!slot.p){const q=eligible.find(p=>p.role===slot.role&&!used.has(p.id));if(q)Object.assign(slot,pick(slot,q))}
 for(const slot of slots)if(!slot.p){const q=eligible.find(p=>!used.has(p.id));if(!q)return null;Object.assign(slot,pick(slot,q))}
 return {slots:applyCityMidfield(s,slots,official),misses:official?pool(s).filter(p=>suspension(s,p.id)).map(p=>p.id):[],unavailable:pool(s).filter(p=>matchBlocked(s,p,official)).map(p=>p.id)}
}
function approvedLineupTrial(s,id,role){
 const p=known(s,id);
 if(!p)return null;
 const shapeNow=shape(s),plan=matchPlan(s,s.formation,true);
 if(!plan||matchBlocked(s,p,true))return p.role===role||id==='P09'&&role==='MF'&&s.campaign?.city?.lineupRole==='midfield'?{kind:'unavailable'}:null;
 const on=plan.slots.findIndex(x=>x.id===id&&x.role===role);
 if(on>=0)return {kind:'starting',index:on};
 if(p.role!==role)return null;
 if(shapeNow.some(x=>x.id===id))return null;
 const index=shapeNow.findIndex((x,i)=>x.role===role&&x.id===plan.slots[i]?.id);
 return index<0?null:{kind:'compare',index};
}
function lineupReadiness(plan,wanted,w){
 if(!Array.isArray(plan?.slots)||plan.slots.length!==11)return [];
 return plan.slots.map(({p,role,x,y},i)=>{
  const states=F.playingStates(p,w);
  return {id:p.id,name:p.name,role,x,y,number:shirt(p.id,i+1),energy:Math.round(p.energy),
   changed:p.id!==wanted[i]?.id,states,
   tone:states.some(q=>['exhausted','anxious','low-drive'].includes(q.id))?'risk':states.some(q=>q.id==='courage')?'ready':'normal'};
 });
}
// Suggestions only: compare the actual slot and a fresh, eligible same-role reserve.
function recoveryReplacement(s,index,w){
 if(!Number.isInteger(index)||index<0||index>=11)return null;
 const wanted=shape(s),plan=matchPlan(s,s.formation,true);
 const out=plan?.slots[index];
 if(!out||wanted[index].id!==out.id||!F.playingStates(out.p,w).some(x=>x.id==='exhausted'))return null;
 const occupied=new Set([...wanted,...plan.slots].map(p=>p.id));
 const best=pool(s).filter(p=>p.role===out.role&&!occupied.has(p.id)&&!matchBlocked(s,p,true)&&p.energy>=50&&p.energy-out.p.energy>=25)
  .filter(p=>!F.playingStates(p,w).some(x=>['exhausted','anxious','low-drive'].includes(x.id)))
  .map(p=>({p,rating:F.profileRating(p,w)}))
  .sort((a,b)=>b.rating-a.rating||b.p.energy-a.p.energy||a.p.id.localeCompare(b.p.id))[0];
 return best?{out:out.p,in:best.p,index}:null;
}
function discipline(s,m,kind){
 if(!['league','cup','world'].includes(kind)||m.phase!=='FINISHED'||!m.matchId)return false;
 s.disciplineReceipts??=[];if(s.disciplineReceipts.includes(m.matchId))return false;
 s.suspensions??={};const served=[];for(const id of m.serving??[]){if(suspension(s,id)){delete s.suspensions[id];served.push(id)}}
 const issued=m.players.filter(p=>p.team===0&&p.sentOff).map(p=>p.id);
 for(const id of issued)s.suspensions[id]=1;
 s.disciplineReceipts.push(m.matchId);if(s.disciplineReceipts.length>100)s.disciplineReceipts.shift();
 return m.discipline={served,issued}
}
function dress(s,m,key=s.formation,official=false){
 ensure(s);key=form[key]?key:s.formation;
 const omitTrial=s.reserve.some(p=>p.cityTrialLoan&&(!official||p.cityTrialLoan!==m.fixture));
 const setup=omitTrial?{...s,lineups:structuredClone(s.lineups),reserve:s.reserve.filter(p=>!p.cityTrialLoan||official&&p.cityTrialLoan===m.fixture)}:s;
 const plan=matchPlan(setup,key,official);if(!plan)return false;const {slots,misses,unavailable}=plan;m.serving=misses;m.official=official;m.gameDay=s.day;
 const active=slots.map(({p,role,x,y},i)=>({...structuredClone(p),role,originalRole:p.role,spacePass:F.canSpacePass(s,p),orbit:F.canOrbit(s,p),sprintMove:F.canSprintMove(s,p),rocket:F.canRocket(s,p),keeperWings:F.canKeeperWings(s,p),keeperDome:F.canKeeperDome(s,p),keeperGuard:F.canKeeperGuard(s,p),granite:F.canGranite(s,p),shield:F.canShield(s,p),anchor:F.canAnchor(s,p),comet:F.canComet(s,p),thunder:F.canThunder(s,p),phoenix:F.canPhoenix(s,p),vortex:F.canVortex(s,p),focusMove:F.canFocusMove(s,p),focusTwo:F.canFocusTwo(s,p),focusThree:F.canFocusThree(s,p),willMove:F.canWillMove(s,p),willTwo:F.canWillTwo(s,p),willThree:F.canWillThree(s,p),rhythmMove:F.canRhythmMove(s,p),rhythmTwo:F.canRhythmTwo(s,p),rhythmThree:F.canRhythmThree(s,p),experienceMove:F.canExperienceMove(s,p),experienceTwo:F.canExperienceTwo(s,p),experienceThree:F.canExperienceThree(s,p),balanceMove:F.canBalanceMove(s,p),balanceTwo:F.canBalanceTwo(s,p),team:0,slot:i,number:shirt(p.id,i+1),x,y,hx:x,hy:y,spent:0,entered:0}));
 const preferred=active.find(p=>p.id===s.selected&&p.role==='FW')??active.find(p=>p.id==='P09')??active.find(p=>p.role==='FW');
 preferred.x=51.9;preferred.y=34;m.control=preferred.id;m.owner=preferred.id;m.ball={x:preferred.x,y:preferred.y,vx:0,vy:0};
 m.players=[...active,...m.players.filter(p=>p.team===1)];m.formation=key;m.clubKit=F.clubKit(s);m.captain=pickCaptain(active,s.captain)?.id;m.starter=preferred.id;m.bench=pool(setup).filter(p=>!unavailable.includes(p.id)&&!active.some(q=>p.id===q.id)).map(p=>({...structuredClone(p),spacePass:F.canSpacePass(s,p),orbit:F.canOrbit(s,p),sprintMove:F.canSprintMove(s,p),rocket:F.canRocket(s,p),keeperWings:F.canKeeperWings(s,p),keeperDome:F.canKeeperDome(s,p),keeperGuard:F.canKeeperGuard(s,p),granite:F.canGranite(s,p),shield:F.canShield(s,p),anchor:F.canAnchor(s,p),comet:F.canComet(s,p),thunder:F.canThunder(s,p),phoenix:F.canPhoenix(s,p),vortex:F.canVortex(s,p),focusMove:F.canFocusMove(s,p),focusTwo:F.canFocusTwo(s,p),focusThree:F.canFocusThree(s,p),willMove:F.canWillMove(s,p),willTwo:F.canWillTwo(s,p),willThree:F.canWillThree(s,p),rhythmMove:F.canRhythmMove(s,p),rhythmTwo:F.canRhythmTwo(s,p),rhythmThree:F.canRhythmThree(s,p),experienceMove:F.canExperienceMove(s,p),experienceTwo:F.canExperienceTwo(s,p),experienceThree:F.canExperienceThree(s,p),balanceMove:F.canBalanceMove(s,p),balanceTwo:F.canBalanceTwo(s,p)}));m.subs=[];m.exited=[];
 return m
}
function halfShapeOptions(g){
 const m=g?.m;
 if(g?.phase!=='half'||g.extra||g.short||m?.half!==1||m.shapeRules!==1||m.official!==true||!m.fixture||m.storyCity||
    !['433','442'].includes(m.formation)||!Array.isArray(m.players))return null;
 const players=m.players.filter(p=>p.team===0);
 const from=m.formation,to=from==='433'?'442':'433',moving=from==='433'?'FW':'MF',dest=from==='433'?'MF':'FW';
 if(players.length!==11||players.some(p=>p.sentOff||!Number.isFinite(p.hy))||new Set(players.map(p=>p.id)).size!==11||
    ['GK','DF','MF','FW'].some(role=>players.filter(p=>p.role===role).length!==form[from].slots.filter(slot=>slot.role===role).length))return null;
 const candidates=players.filter(p=>p.role===moving&&!p.strain);
 return {from,to,dest,candidates,selected:candidates.find(p=>p.id===g.halfShapePick)??null};
}
function chooseHalfShape(g,id){
 const q=halfShapeOptions(g);
 if(id==='keep'){if(!g.halfShapePick)return false;delete g.halfShapePick;return true;}
 if(!q?.candidates.some(p=>p.id===id)||q.selected?.id===id)return false;
 g.halfShapePick=id;return true;
}
function applyHalfShape(g){
 const q=halfShapeOptions(g);if(!q?.selected)return false;
 const m=g.m,players=m.players.filter(p=>p.team===0),slots=form[q.to].slots;
 const boundary=g.timeline?.at(-1),start={x:q.selected.hx,y:q.selected.hy};
 const role=p=>p===q.selected?q.dest:p.role;
 for(const type of ['GK','DF','MF','FW']){
  const group=players.filter(p=>role(p)===type).sort((a,b)=>a.hy-b.hy||a.slot-b.slot);
  const target=slots.flatMap((slot,i)=>slot.role===type?[{...slot,i}]:[]).sort((a,b)=>a.y-b.y||a.i-b.i);
  for(let j=0;j<group.length;j++){const p=group[j],v=target[j];Object.assign(p,{hx:v.x,hy:v.y,slot:v.i,role:type});}
 }
 m.formation=q.to;m.halfShape={from:q.from,to:q.to,id:q.selected.id,name:q.selected.name};
 if(boundary?.minute===45&&Number.isSafeInteger(boundary.event)&&boundary.event>0)
  m.halfShape.proof={event:boundary.event,score:[...m.score],start,end:{x:q.selected.hx,y:q.selected.hy}};
 delete g.halfShapePick;return true;
}
function changes(g,id){if(g.phase!=='half'||g.extra||!(g.m.subs?.length<3)||g.short)return [];const p=g.m.players.find(p=>p.id===id&&p.team===0);if(!p||p.sentOff||p.entered>0)return [];return (g.m.bench||[]).filter(x=>x.role===p.role&&!g.m.players.some(q=>q.id===x.id)&&!g.m.exited.some(q=>q.id===x.id))}
function substitute(g,outId,inId){
 const m=g.m, i=m.players.findIndex(x=>x.id===outId&&x.team===0),pl=changes(g,outId).find(p=>p.id===inId);
 if(i<0||!pl)return false;
 const out=m.players[i];if(g.halfShapePick===outId)delete g.halfShapePick;m.exited.push({...out,exited:g.round});m.players[i]={...structuredClone(pl),team:0,number:shirt(pl.id,out.number),slot:out.slot,x:out.x,y:out.y,hx:out.hx,hy:out.hy,spent:0,entered:g.round};
 if(m.owner===outId)m.owner=inId;if(m.control===outId)m.control=inId;m.bench=m.bench.filter(p=>p.id!==inId);m.subs.push({out:out.name,in:pl.name,outId,inId});return true
}
return {settleInjuries,settleBenchMorale,benchMoraleStatus,suspension,matchPlan,cityLineupOption,approvedLineupTrial,lineupReadiness,recoveryReplacement,discipline,clubCaptain,appoint,matchCaptain,rally,limit,form,reserves,ensure,pool,loaned,contractCount,known,sheet,shape,select,replace,dress,shirt,halfShapeOptions,chooseHalfShape,applyHalfShape,changes,substitute};
});
