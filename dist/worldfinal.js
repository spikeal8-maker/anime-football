(function(root,factory){const c=factory(typeof module==='undefined'?root.League:require('./season'),typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.WorldFinal=c})(globalThis,(League,F)=>{
 function next(s){
  const l=League.ensure(s),r=League.outcome(l);
  if(r?.movement!=='champion'||s.worldFinals?.some(x=>x.season===l.number))return null;
  const rival=League.standings(l).find(t=>t.rank===2),played=l.results.at(-1),key='W'+l.number+'-final';
  if(!rival||!played)return null;
  return {key,day:played.day+2,season:l.number,opponent:League.club(rival.id),arena:'aurora',venue:'Стадион «Меридиан»',weather:F.forecastWeather(played.day+2,'aurora'),neutral:true};
 }
 function available(s){const q=next(s);return q&&s.day>=q.day?q:null;}
 const score=x=>Array.isArray(x)&&x.length===2&&x.every(y=>Number.isSafeInteger(y)&&y>=0);
 function record(s,m){
  const q=available(s);if(!q||m.phase!=='FINISHED'||m.worldKey!==q.key||!m.matchId||!score(m.score))return null;
  const tie=m.score[0]===m.score[1];
  if(tie&&(!score(m.penalties)||m.penalties[0]===m.penalties[1]))return null;
  const won=tie?m.penalties[0]>m.penalties[1]:m.score[0]>m.score[1],earned=won?650:150;
  const receipt={key:q.key,season:q.season,day:s.day,id:m.matchId,rival:q.opponent.name,won,score:[...m.score],penalties:tie?[...m.penalties]:null,earned};
  const captain=m.official===true&&[...(m.players??[]),...(m.exited??[])].find(p=>p.team===0&&p.id===m.captain&&p.entered===0);
  if(captain&&validCaptainName(captain))receipt.finalCaptain={id:captain.id,name:captain.name};
  s.worldFinals??=[];s.worldFinals.unshift(receipt);F.postCoins(s,earned,'Мировой финал','match');
  if(won)s.worldFinalTitles=(s.worldFinalTitles??0)+1;
  F.matchCondition(s,m,won?1:-1,{finalVictory:won});F.leagueCityFinish(s,m);F.log(s,'Мировой финал · '+(won?'победа':'поражение')+' · +'+earned+' ◈');
  return receipt;
 }
 function finalForPath(s){
  return s.worldFinals?.find(x=>typeof x?.id==='string'&&x.id&&Number.isSafeInteger(x.season)&&x.season>0&&
   Number.isSafeInteger(x.day)&&x.day>=0&&typeof x.won==='boolean'&&score(x.score))??null;
 }
 function validCaptainName(p){
  return /^P[0-9]+$/.test(p?.id??'')&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=80;
 }
 function captainLegacy(s,squad){
  const final=finalForPath(s),from=final?.finalCaptain;
  if(!validCaptainName(from))return null;
  const chosen=final.armband;
  if(chosen&&chosen.from===from.id&&validCaptainName(chosen.to)&&Number.isSafeInteger(chosen.day)&&chosen.day>=final.day&&chosen.day<=s.day)
   return {from,chosen};
  if(s.pendingMatch)return {from,choices:[]};
  const starters=new Set(squad.sheet(s)),available=squad.matchPlan(s,s.formation,true)?.slots??[];
  const choices=available.filter(x=>starters.has(x.id)&&validCaptainName(x.p)).map(({p,role})=>({
   id:p.id,name:p.name,role,mot:p.trait==='лидер'?7:4,stress:p.trait==='лидер'?5:3
  }));
  return {from,choices};
 }
 function chooseArmband(s,squad,id){
  const q=captainLegacy(s,squad),to=q?.choices?.find(p=>p.id===id);
  if(!to||q.chosen||s.pendingMatch||!Number.isSafeInteger(s.day)||s.day<finalForPath(s).day)return false;
  if(s.captain!==id&&!squad.appoint(s,id))return false;
  finalForPath(s).armband={from:q.from.id,to:{id:to.id,name:to.name},day:s.day};return true;
 }
 const roles=new Set(['player','mentor','coach','manager']);
 function roleStamp(q){
  if(!roles.has(q?.role)||typeof q.done?.matchId!=='string'||!q.done.matchId)return null;
  const done=q.done, stamp={role:q.role,matchId:done.matchId};
  if(q.role==='player'||q.role==='mentor'){
   if(!Number.isSafeInteger(done.minute)||done.minute<0||done.minute>150||
      !Number.isFinite(done.before)||!Number.isFinite(done.after)||done.before<0||done.after<done.before||done.after>100)return null;
   stamp.before=done.before;stamp.after=done.after;stamp.minute=done.minute;
  }else if(q.role==='manager'){
   if(!score(done.score)||!Number.isSafeInteger(done.fee)||done.fee<0)return null;
   stamp.score=[...done.score];stamp.fee=done.fee;
  }else{
   if(!score(done.half)||!score(done.score))return null;
   stamp.half=[...done.half];stamp.score=[...done.score];
  }
  return stamp;
 }
 function freezePath(s,q){
  const result=s.worldFinals?.find(x=>x.id===q?.finalId),stamp=roleStamp(q);
  if(!result||!stamp||result.career)return false;
  result.career=stamp;
  return true;
 }
 function history(s){
  const old=new Map((Array.isArray(s.worldPaths)?s.worldPaths:[]).filter(x=>x?.finalId).map(x=>[x.finalId,x]));
  const rows=[],seen=new Set();
  for(const f of Array.isArray(s.worldFinals)?s.worldFinals:[]){
   if(typeof f?.id!=='string'||seen.has(f.id)||!Number.isSafeInteger(f.season)||f.season<1||!score(f.score))continue;
   const entry=f.career?roleStamp({role:f.career.role,done:f.career}):roleStamp(old.get(f.id));
   if(!entry)continue;
   seen.add(f.id);rows.push({season:f.season,finalId:f.id,...entry});
  }
  return rows.sort((a,b)=>b.season-a.season);
 }
 function path(s){
  const final=finalForPath(s);if(!final||!Array.isArray(s.p))return null;
  const hero=s.p.find(x=>x.id==='P09');if(!hero)return null;
  const youth=s.p.filter(x=>x.id!=='P09'&&/^[A-Za-z0-9_-]{1,36}$/.test(x.id)&&x.role!=='GK'&&Number.isFinite(x.age)&&x.age<=23);
  const raw=(Array.isArray(s.worldPaths)?s.worldPaths:[]).find(x=>x?.finalId===final.id),role=['mentor','player','manager','coach'].includes(raw?.role)?raw.role:null;
  const selected=role?(raw.id==='P09'&&role==='player'||role==='manager'&&raw.id==='club'||role==='coach'&&raw.id==='P09'||role==='mentor'&&/^[A-Za-z0-9_-]{1,36}$/.test(raw.id??'')&&raw.id!=='P09'?raw:null):null;
  const member=selected?s.p.find(x=>x.id===selected.id):null;
  return {final,hero,youth,selected,member};
 }
 function choosePath(s,role,id){
  const p=path(s);
  if(!p||s.pendingMatch||p.selected?.done||!['player','mentor','manager','coach'].includes(role))return false;
  const member=(role==='player'||role==='coach')&&id==='P09'||role==='manager'&&id==='club'?p.hero:role==='mentor'?p.youth.find(x=>x.id===id):null;
  if(!member||p.selected?.id===id&&p.selected?.role===role)return false;
  const updated={finalId:p.final.id,role,id,day:s.day,done:null};
  for(const past of Array.isArray(s.worldPaths)?s.worldPaths:[])freezePath(s,past);
  s.worldPaths=[updated,...(Array.isArray(s.worldPaths)?s.worldPaths:[]).filter(x=>x&&x.finalId!==p.final.id)].slice(0,16);
  return true;
 }
 function settlePath(s,report){
  const p=path(s),q=p?.selected,mate=p?.member;
  if(!q||['manager','coach'].includes(q.role)||q.done||!mate||report?.kind!=='league'||report.partial===true||!Array.isArray(report.turns)||
   typeof report.id!=='string'||!Number.isSafeInteger(report.day)||report.day<=Math.max(q.day-1,p.final.day)||
   !s.league?.results?.some(x=>x.matchId===report.id&&x.day===report.day))return null;
  const event=report.turns.find(x=>x?.actorId==='P09'&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150&&
   Number.isSafeInteger(x.event)&&x.event>0&&(q.role==='player'?x.goal==='our'&&/^гол(?:$|[ !·])/i.test(x.our?.result??''):
    x.completedPass?.to===mate.id&&['pass','through','cross'].includes(x.completedPass.move)));
  const skill=q.role==='player'?'shot':'hold',before=mate.skills?.[skill];
  if(!event||!Number.isFinite(before)||before<0||before>100)return null;
  mate.skills[skill]=Math.min(100,before+1);
  q.done={matchId:report.id,minute:event.minute,event:event.event,skill,before,after:mate.skills[skill]};
  freezePath(s,q);
  return q.done;
 }
 function validRecruit(x){
  return !!x&&typeof x.id==='string'&&/^P[0-9]+$/.test(x.id)&&typeof x.name==='string'&&x.name.length<=80&&
   Number.isSafeInteger(x.day)&&Number.isSafeInteger(x.fee)&&(x.source==='market'&&x.fee>0||x.source==='academy'&&x.fee===0);
 }
 function managerRecruit(s,player,source){
  const q=path(s)?.selected;
  if(q?.role!=='manager'||q.done||!s.reserve?.includes(player)||!Number.isSafeInteger(s.day)||s.day<q.day||
     validRecruit(q.recruit)&&s.reserve.some(p=>p.id===q.recruit.id))return false;
  const deal=s.marketHistory?.[0],trial=player.academyEntry;
  const market=source==='market'&&deal?.type==='in'&&deal.id===player.id&&deal.day===s.day&&Number.isSafeInteger(deal.fee)&&deal.fee>0&&s.coins>=450;
  const academy=source==='academy'&&player.academy===true&&trial?.joinedDay===s.day&&[2,3].includes(trial.score);
  if(!market&&!academy)return false;
  const recruit={id:player.id,name:player.name,source,day:s.day,fee:market?deal.fee:0};
  if(!validRecruit(recruit))return false;
  q.recruit=recruit;
  return true;
 }
 function managerKickoff(s,m){
  const q=path(s)?.selected,r=q?.recruit;
  if(q?.role!=='manager'||q.done||!validRecruit(r)||!m.fixture||m.official!==true||!s.reserve?.some(x=>x.id===r.id)||
     !m.players?.some(x=>x.team===0&&x.id===r.id&&x.entered===0))return null;
  return {finalId:q.finalId,id:r.id};
 }
 function settleManager(s,m,report){
  const q=path(s)?.selected,r=q?.recruit;
  const last=s.league?.results?.at(-1);
  if(q?.role!=='manager'||q.done||!validRecruit(r)||m?.managerDebut?.finalId!==q.finalId||m.managerDebut.id!==r.id||
     m.phase!=='FINISHED'||m.official!==true||report?.kind!=='league'||report.id!==m.matchId||report.id!==last?.matchId||
     last.key!==m.fixture||report.day!==last.day||report.day<r.day||!score(report.score))return null;
  if(![...(m.players??[]),...(m.exited??[])].some(x=>x.team===0&&x.id===r.id&&x.entered===0))return null;
  q.done={matchId:report.id,score:[...report.score],fee:r.fee,source:r.source,player:r.id};
  freezePath(s,q);
  return q.done;
 }
 const mentorMethods={
  receive:{skill:'hold',label:'Приём мяча'},
  build:{skill:'pass',label:'Первый пас'}
 };
 function mentorTrack(s){
  const p=path(s),q=p?.selected,member=p?.member;
  if(q?.role!=='mentor'||q.done?.skill!=='hold'||!member||!member.skills||typeof member.skills!=='object'||
   typeof q.done.matchId!=='string'||!q.done.matchId)return null;
  const raw=q.track,kind=Object.hasOwn(mentorMethods,raw?.kind??'')?raw.kind:null;
  const entries=kind&&Array.isArray(raw.entries)?raw.entries.filter(x=>x&&typeof x.id==='string'&&x.id!==q.done.matchId&&
   Number.isSafeInteger(x.day)&&x.day>=1&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150).slice(0,2):[];
  return {member,kind,entries,complete:entries.length===2,receipt:raw?.receipt??null};
 }
 function chooseMentorTrack(s,kind){
  const q=path(s)?.selected,r=mentorTrack(s);
  if(!r||r.entries.length||s.pendingMatch||!Object.hasOwn(mentorMethods,kind)||r.kind===kind||!Number.isSafeInteger(s.day))return false;
  q.track={kind,day:s.day,entries:[],receipt:null};
  return true;
 }
 function settleMentorTrack(s,report){
  const p=path(s),q=p?.selected,r=mentorTrack(s);
  const row=s.league?.results?.at(-1);
  if(!r?.kind||r.complete||!row||report?.kind!=='league'||report.partial===true||report.id!==row.matchId||report.day!==row.day||
     report.day<q.track.day||report.id===q.done.matchId||r.entries.some(x=>x.id===report.id)||!Array.isArray(report.turns))return null;
  const give=r.kind==='receive'?'P09':r.member.id,take=r.kind==='receive'?r.member.id:'P09';
  const turn=report.turns.find(x=>x?.actorId===give&&x.completedPass?.to===take&&(r.kind==='receive'?x.completedPass.move==='pass':['pass','through'].includes(x.completedPass.move))&&
   Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150);
  if(!turn)return null;
  const skill=mentorMethods[r.kind].skill,before=r.member.skills?.[skill];
  if(!Number.isFinite(before)||before<0||before>100)return null;
  const receipt={id:report.id,day:report.day,minute:turn.minute};
  q.track.entries=[...r.entries,receipt];
  if(q.track.entries.length===2){r.member.skills[skill]=Math.min(100,before+2);q.track.receipt={skill,before,after:r.member.skills[skill]};}
  return receipt;
 }
 const coachPlans=new Set(['balanced','press','counter','possession','wide','block']);
 function coachKickoff(s,m){
  const q=path(s)?.selected;
  if(q?.role!=='coach'||q.done||m?.official!==true||!m.fixture||!coachPlans.has(m.playStyle)||
     !m.players?.some(x=>x.team===0&&x.id==='P09'&&x.entered===0))return null;
  return {finalId:q.finalId,from:m.playStyle};
 }
 function settleCoach(s,m,report){
  const q=path(s)?.selected,last=s.league?.results?.at(-1),plan=m?.worldCoach?.half;
  if(q?.role!=='coach'||q.done||m?.worldCoach?.finalId!==q.finalId||m?.official!==true||m.phase!=='FINISHED'||
   report?.kind!=='league'||report.id!==m.matchId||report.id!==last?.matchId||last.key!==m.fixture||
   report.day!==last.day||report.day<q.day||!score(plan?.score)||!score(report.score)||
   !coachPlans.has(plan.from)||!coachPlans.has(plan.to)||plan.from===plan.to||plan.to!==m.playStyle||
   ![...(m.players??[]),...(m.exited??[])].some(x=>x.team===0&&x.id==='P09'&&x.entered===0))return null;
  const before=plan.score[0]-plan.score[1],after=report.score[0]-report.score[1];
  q.lastPlan={matchId:report.id,from:plan.from,to:plan.to,half:[...plan.score],score:[...report.score]};
  if(!(before>0?after>0:after>before))return null;
  q.done={...q.lastPlan};
  freezePath(s,q);
  return q.done;
 }
 return {next,available,record,path,choosePath,captainLegacy,chooseArmband,history,settlePath,managerRecruit,managerKickoff,settleManager,coachKickoff,settleCoach,mentorTrack,chooseMentorTrack,settleMentorTrack};
});
