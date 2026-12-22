(function(root,factory){const c=factory(()=>typeof module==='undefined'?root.Tactics:require('./tactics'),()=>typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.MatchReport=c})(globalThis,(tactics,football)=>{
function awayPreparation(q){
 const rest=q?.plan==='rest',scout=q?.plan==='scout';
 if(!(rest||scout)||!Number.isFinite(q.energy)||!Number.isFinite(q.focus)||
    (rest?!(q.energy>=0&&q.energy<=8&&q.focus>=-5&&q.focus<=0):!(q.energy>=-7&&q.energy<=0&&q.focus>=0&&q.focus<=10)))return null;
 return {plan:q.plan,energy:q.energy,focus:q.focus};
}
function cityAfterEffect(q){
 const p=q?.pick;
 if(!['partner','rest'].includes(p)||typeof q.friend!=='string'||!/^P[0-9]{2,6}$/.test(q.friend)||
    !Number.isFinite(q.energy)||!Number.isFinite(q.focus)||
    (p==='rest'?q.energy<0||q.energy>6||q.focus!==0:q.energy!==-4||q.focus<0||q.focus>6))return null;
 return {pick:p,friend:q.friend,energy:q.energy,focus:q.focus};
}
function yardLightsReceipt(s,r){
 const q=s.campaign?.cityFestival?.lights;
 if(s.campaign?.cityFestival?.claimed!==true||!q||r?.kind!=='league'||r.partial!==false||q.season!==r.season||q.fixture!==r.fixture||
    !Number.isFinite(r.yardLights?.focus)||r.yardLights.focus<0||r.yardLights.focus>6)return null;
 return {focus:r.yardLights.focus,round:q.round};
}
function footballGear(r){
 const id=r?.boots?.id,F=football();
 if(r?.kind!=='league'||r.partial!==false||!/^L[1-9]\d*(?:-D[1-3])?-R(?:[1-9]|1[0-4])$/.test(r.fixture??'')||
  !F||!Object.hasOwn(F.weather,r.weather)||id==='basic'||!Object.hasOwn(F.careerBoots,id??''))return null;
 return {id,label:F.careerBoots[id].label,step:Math.round((F.careerBootsGrip(id,r.weather)-1)*100)};
}
function intlSponsorDetail(r){
 const a=r?.intlSponsor,score=r?.score;
 if(r?.kind!=='league'||r.partial===true||typeof r.fixture!=='string'||!/^L[1-9][0-9]*-D2-R(?:[1-9]|1[0-4])$/.test(r.fixture)||
  a?.key!==r.fixture||!['high','block'].includes(a.response)||!Array.isArray(score)||score.length!==2||
  !score.every(n=>Number.isSafeInteger(n)&&n>=0)||a.earned!==(score[0]>=score[1]?100:0))return null;
 return {key:a.key,response:a.response,earned:a.earned};
}
function record(s,g,kind){
 const m=g?.m;if(g?.phase!=='end'||m?.phase!=='FINISHED'||!m.matchId)return false;
 if(kind==='short'&&m.storyFixture==='yard'&&s.campaign?.results?.yard?.matchId===m.matchId)kind='yard';
 if(kind==='short'&&m.storyFixture==='street'&&m.storyDistrictKey){
  const cup=s.campaign?.district;
  const games=cup?.version===1?[...(cup.group??[]),...(cup.knockout??[])]:[];
  if(games.some(x=>x.matchId===m.matchId&&x.key===m.storyDistrictKey))kind='district';
 }
 if(!['league','cup','world','community','friendly','yard','district','network'].includes(kind))return false;
 const club=kind==='network'?s.clubNetwork:null;
 if(kind==='network'){
  const row=club?.results?.at(-1),fixture=club?.schedule?.[club.results?.length-1];
  if(club?.version!==1||club.id!==m.networkClub||row?.mode!=='played'||row.matchId!==m.matchId||row.key!==m.networkKey||
     row.day!==m.networkDay||fixture?.op!==m.opponentName||row.score?.length!==2||!row.score.every((v,i)=>v===m.score[i]))return false;
 }
 const book=club?(club.reports??=[]):(s.matchReports??=[]);
 if(book.some(x=>x.id===m.matchId))return false;
 const report={id:m.matchId,day:s.day,season:club?.season??s.league?.number??1,kind,opponent:m.opponentName??'Норд Юнайтед',score:[...m.score],penalties:m.penalties?[...m.penalties]:null,venue:m.venue??'Аврора',weather:m.weather,turns:structuredClone(g.timeline??[]),partial:g.timelinePartial??!g.timeline,series:structuredClone(g.shoot?.entries??[]),substitutions:structuredClone(m.subs??[]),benchMorale:structuredClone(m.benchMorale??[]),titleMorale:m.titleMorale===true,leagueSlump:structuredClone(m.leagueSlump??[])};
 if(kind==='league'&&m.official===true&&m.shapeRules===1&&m.half===2&&m.halfShape?.to===m.formation&&m.halfShape?.proof){
  const row=s.league?.results?.at(-1),one=row?.matches?.find(x=>x.home==='ray'||x.away==='ray'),x=m.halfShape;
  const moved=[...(m.players??[]),...(m.exited??[])].find(p=>p.team===0&&p.id===x.id&&p.name===x.name);
  if(row?.key===m.fixture&&row?.matchId===m.matchId&&row?.day===report.day&&one&&moved&&
     (one.home==='ray'?[one.goalsHome,one.goalsAway]:[one.goalsAway,one.goalsHome]).every((n,i)=>n===m.score[i])){
   const candidate={from:x.from,to:x.to,id:x.id,name:x.name,...x.proof};
   if(formationReview({...report,formationShift:candidate}))report.formationShift=structuredClone(candidate);
  }
 }
 if(kind==='league'&&m.official===true&&typeof m.managerDebut?.finalId==='string'&&m.managerDebut.finalId){
  const p=[...(m.players??[]),...(m.exited??[])].find(x=>x.team===0&&x.id===m.managerDebut.id&&x.entered===0);
  if(p&&typeof p.name==='string'&&p.name.length<=80){
   const raw=m.playerStats?.[p.id];
   const counts=Object.fromEntries(['goals','completed','tackles','saves'].map(k=>[k,Number.isSafeInteger(raw?.[k])&&raw[k]>=0?raw[k]:0]));
   report.managerDebut={id:p.id,name:p.name,finalId:m.managerDebut.finalId,counts};
  }
 }
 if(kind==='league'&&m.official===true&&typeof m.fixture==='string'&&
    [...(m.players??[]),...(m.exited??[])].some(p=>p.team===0&&p.id==='P09'&&p.entered===0)){
  const row=s.league?.results?.at(-1),match=row?.matches?.find(x=>x.away==='ray');
  const prep=awayPreparation(m.awayPrep);
  if(prep&&row?.key===m.fixture&&row?.matchId===m.matchId&&match&&match.goalsAway===m.score[0]&&match.goalsHome===m.score[1])report.awayPreparation=prep;
 }
 if(kind==='league'&&m.official===true&&s.league?.results?.at(-1)?.matchId===m.matchId&&s.league.results.at(-1).key===m.fixture)report.fixture=m.fixture;
 if(report.fixture&&['regular','block','wide'].includes(m.nationalTask)&&nationalDebutReport({matchReports:[report]},(typeof module==='undefined'?globalThis.League:require('./season')).nationalDebut(s)))
  report.nationalTask=m.nationalTask;
  if(report.fixture){
  const row=s.league.results.at(-1),x=row.intlSponsor;
  const result=row.matches?.find(q=>q.home==='ray'||q.away==='ray');
  const after=cityAfterEffect(m.cityAfter),chosen=s.campaign?.cityAfter,starter=[...(m.players??[]),...(m.exited??[])];
  if(after&&report.partial===false&&s.league.level===0&&s.league.results.length===2&&chosen?.fixture===m.fixture&&
    chosen?.source===s.campaign?.results?.city?.matchId&&s.league.results[0]?.matchId===chosen.source&&chosen.friend===after.friend&&chosen.pick===after.pick&&
    starter.some(p=>p.team===0&&p.entered===0&&p.id==='P09')&&
    (after.pick==='rest'||starter.some(p=>p.team===0&&p.entered===0&&p.id===after.friend))&&
    result&&(result.home==='ray'?[result.goalsHome,result.goalsAway]:[result.goalsAway,result.goalsHome]).every((n,i)=>n===m.score[i]))report.cityAfter=after;
  const score=result&&(result.home==='ray'?[result.goalsHome,result.goalsAway]:[result.goalsAway,result.goalsHome]);
  if(score?.every((n,i)=>n===m.score[i])&&m.careerBoots?.player==='P09'&&
    [...(m.players??[]),...(m.exited??[])].some(p=>p.team===0&&p.id==='P09'&&p.entered===0)){
   const boots={id:m.careerBoots.id};
   if(footballGear({...report,boots}))report.boots=boots;
  }
  if(result?.home==='ray'&&score.every((n,i)=>n===m.score[i])&&
    [...(m.players??[]),...(m.exited??[])].some(p=>p.team===0&&p.id==='P09'&&p.entered===0)){
   const yardLights={focus:m.yardLights?.focus};
   if(yardLightsReceipt(s,{...report,yardLights}))report.yardLights=yardLights;
  }
  const match=row.matches?.find(q=>q.away==='ray');
  if(x&&match?.goalsAway===m.score[0]&&match?.goalsHome===m.score[1]&&m.intlSponsor?.key===row.key&&m.intlSponsor.response===x?.response&&
     x.earned===m.intlSponsorPayout){
   const proof=intlSponsorDetail({...report,intlSponsor:x});if(proof)report.intlSponsor=proof;
  }
 }
 if(kind==='yard'||kind==='district')report.home='Двор Рэя';
 if(club){report.home=m.homeName;report.networkKey=m.networkKey;}
 if(kind==='yard'&&m.yardRoleGoalRule===1&&['FW','MF'].includes(m.yardRole)){
  report.yardRole=m.yardRole;if(m.yardRoleReward===1)report.yardRoleReward=1;
 }
 if(kind==='district'){
  report.districtKey=m.storyDistrictKey;
  if(report.districtKey==='D-TRY'&&['link','finish'].includes(m.audition))report.audition=m.audition;
  if(m.half===2&&m.districtHalf?.from===g.districtFirstPlan?.kickoff&&m.districtHalf?.to===m.playStyle){
   const receipt=districtHalfReceipt(s,{...report,districtHalf:m.districtHalf});
   if(receipt)report.districtHalf=receipt;
  }
 }
 const delay=m.stormDelay;
 if(m.weather==='гроза'&&delay?.resumed===true&&[4,5,6].includes(delay.round)&&delay.minute===delay.round*5)
  report.stormDelay={minute:delay.minute,round:delay.round};
 const people=new Map(), misses=new Map();
 for(const p of [...(m.players??[]),...(m.exited??[])]){
  if(p.team===0&&p.goalMind&&!people.has(p.id))people.set(p.id,{name:p.name,change:structuredClone(p.goalMind)});
  if(p.team===0&&p.missMind&&!misses.has(p.id))misses.set(p.id,{name:p.name,lost:Math.max(0,Math.min(5,-p.missMind.conf))});
 }
 report.goalMind=[...people.values()];if(misses.size)report.missMind=[...misses.values()];
 if(['league','cup','world'].includes(kind)&&Array.isArray(m.xpAwards))report.xpAwards=structuredClone(m.xpAwards);
 book.unshift(report);book.length=Math.min(club?8:24,book.length);return report
}
const lanes=['влево','в центр','вправо'];
function seriesRows(entries,penalties=null){
 const score=[0,0],counts=[0,0],rows=[];
 for(const x of (Array.isArray(entries)?entries:[])){
  if((x?.team!==0&&x?.team!==1)||typeof x.name!=='string'||typeof x.goal!=='boolean')continue;
  counts[x.team]++;
  if(x.goal)score[x.team]++;
  const lane=Number.isInteger(x.lane)?lanes[x.lane]??null:null;
  const keeper=Number.isInteger(x.keeperLane)?lanes[x.keeperLane]??null:null;
  rows.push({team:x.team,name:x.name,goal:x.goal,attempt:counts[x.team],score:[...score],lane,keeper,decisive:false});
 }
 if(rows.length===entries?.length&&rows.length&&Array.isArray(penalties)&&penalties.length===2&&
    penalties[0]===score[0]&&penalties[1]===score[1]&&score[0]!==score[1])rows.at(-1).decisive=true;
 return rows;
}
function goalMap(row){
 const g=row?.shotMap;
 const inside=q=>Number.isFinite(q?.x)&&q.x>=0&&q.x<=105&&Number.isFinite(q.y)&&q.y>=0&&q.y<=68;
 if(!['our','rival'].includes(row?.goal)||typeof g?.scorer!=='string'||g.scorer.length>100||g.goalX!==0&&g.goalX!==105||
    !inside(g.ball)||!Array.isArray(g.players)||g.players.length>22||
    !g.players.every(p=>inside(p)&&(p.team===0||p.team===1)&&typeof p.shooter==='boolean')||
    g.players.filter(p=>p.shooter).length!==1||g.players.filter(p=>p.shooter===true&&p.team===(row.goal==='our'?0:1)&&p.x===g.ball.x&&p.y===g.ball.y).length!==1)return null;
 return g;
}
function leagueReport(s,l,row){
 if(!Number.isSafeInteger(l?.number)||!Array.isArray(l.results)||!l.results.includes(row)||typeof row?.matchId!=='string')return null;
 const g=row.matches?.find(q=>q.home==='ray'||q.away==='ray');
 if(!g)return null;
 const score=g.home==='ray'?[g.goalsHome,g.goalsAway]:[g.goalsAway,g.goalsHome],r=find(s,row.matchId);
 return r?.kind==='league'&&r.season===l.number&&r.day===row.day&&Array.isArray(r.score)&&r.score.length===2&&r.score.every((n,i)=>n===score[i])?r:null;
}
function nationalDebutReport(s,chapter){
 if(typeof chapter?.matchId!=='string'||!Array.isArray(chapter.score)||chapter.score.length!==2)return null;
 const r=find(s,chapter.matchId);
 return r?.kind==='league'&&r.season===chapter.season&&r.day===chapter.day&&r.opponent===chapter.name&&
  r.venue===chapter.venue&&Array.isArray(r.score)&&r.score.length===2&&r.score.every((v,i)=>v===chapter.score[i])?r:null;
}
function nationalTaskProgress(turns,key){
 if(!['regular','block','wide'].includes(key)||!Array.isArray(turns))return null;
 const seen=new Set(),events=[],needed=key==='regular'?2:1;
 for(const row of turns){
  const n=row?.nationalEvidence,target=n?.to;
  if(n?.key!==key||!Number.isSafeInteger(row.event)||row.event<0||events.some(x=>x.event===row.event)||
     !Number.isSafeInteger(row.minute)||row.minute<0||row.minute>120)continue;
  if(key!=='block'){
   if(typeof target!=='string'||target!==row.completedPass?.to||seen.has(target))continue;
   seen.add(target);
  }
  events.push({event:row.event,minute:row.minute});
  if(events.length===needed)break;
 }
 return {key,needed,count:events.length,done:events.length===needed,events};
}
function managerReport(s,path){
 const d=path?.done;
 if(path?.role!=='manager'||typeof d?.matchId!=='string'||d.player!==path.recruit?.id||!Array.isArray(d.score)||d.score.length!==2)return null;
 const r=find(s,d.matchId),proof=r?.managerDebut;
 return r?.kind==='league'&&proof?.id===d.player&&proof.finalId===path.finalId&&Array.isArray(r.score)&&r.score.length===2&&r.score.every((v,i)=>v===d.score[i])&&
  typeof proof.name==='string'&&['goals','completed','tackles','saves'].every(k=>Number.isSafeInteger(proof.counts?.[k])&&proof.counts[k]>=0)?r:null;
}
function cityReport(s,debut){
 if(!debut||typeof debut.matchId!=='string'||!Array.isArray(debut.score))return null;
 const r=find(s,debut.matchId);
 return r?.kind==='league'&&Array.isArray(r.score)&&r.score.length===2&&r.score.every((x,i)=>x===debut.score[i])?r:null;
}
function recruitReport(s,debut){
 if(!debut||typeof debut.id!=='string'||!Array.isArray(debut.score)||debut.score.length!==2)return null;
 const r=find(s,debut.matchId);
 if(r?.kind!=='league'||r.season!==debut.season||r.day!==debut.day||!Array.isArray(r.score)||r.score.length!==2||!r.score.every((v,i)=>v===debut.score[i]))return null;
 const action=r.turns?.find(x=>x.actorId===debut.id&&Number.isSafeInteger(x.event)&&x.event>=0&&Number.isSafeInteger(x.minute)&&x.minute>=0);
 return {report:r,event:action?.event??null,minute:action?.minute??null};
}
function turnLinkGain(turn){
 const x=turn?.linkGain;
 if(typeof turn?.actorId!=='string'||typeof x?.to!=='string'||!x.to||x.to===turn.actorId||
    typeof x.name!=='string'||!x.name.trim()||x.name.length>80||
    typeof turn.our?.label!=='string'||!turn.our.label.endsWith(' → '+x.name)||
    typeof turn.our.result!=='string'||!/^(?:успех|навес дошёл до )(?:.*)$/.test(turn.our.result)||
    !Array.isArray(x.levels)||x.levels.length!==2||!x.levels.every(Number.isInteger)||
    x.levels[0]<0||x.levels[1]!==x.levels[0]+1||x.levels[1]>6)return null;
 return {before:x.levels[0],after:x.levels[1],name:x.name};
}
function yardCaptainOdds(report,turn){
 const q=turn?.captainOdds;
 const moves={pass:['pass','loft','through','cross'],tackle:['tackle','slide'],save:['save']};
 if(report?.kind!=='yard'||!q||!Object.hasOwn(moves,q.skill)||!moves[q.skill].includes(q.move)||
    typeof q.captain!=='string'||!q.captain||q.captain.length>80||!Number.isInteger(q.turn)||q.turn<1||q.turn>4||
    !Number.isInteger(q.from)||!Number.isInteger(q.to)||q.from<0||q.to>100||q.to<=q.from)return null;
 return {name:q.captain,from:q.from,to:q.to};
}
function districtCrowdHold(report,turn){
 const q=turn?.crowdHold;
 if(report?.kind!=='district'||report.districtKey!=='D-G1'||report.partial!==false||!q||turn.actorId!=='P09'||
    ![1,2].includes(turn.event)||turn.our?.label!=='Удержать мяч'||!Number.isFinite(turn.our.p)||
    !Number.isInteger(q.without)||!Number.isInteger(q.withSupport)||q.without<0||q.withSupport>100||q.without>=q.withSupport||
    q.withSupport!==Math.round(turn.our.p*100))return null;
 return {without:q.without,withSupport:q.withSupport};
}
function yardReport(s,result){
 if(typeof result?.matchId!=='string'||!Array.isArray(result.score)||result.score.length!==2)return null;
 const r=find(s,result.matchId);
 return r?.kind==='yard'&&Array.isArray(r.score)&&r.score.length===2&&r.score.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n===result.score[i])?r:null;
}
function scoutPass(turns){
 return Array.isArray(turns)?turns.find(x=>x?.actorId==='P09'&&typeof x.completedPass?.to==='string'&&x.completedPass.to!=='P09'&&
  ['pass','cross','through'].includes(x.completedPass.move)&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150)??null:null;
}
function scoutReceiver(pass){
 const name=pass?.completedPass?.name;
 return typeof name==='string'&&name.trim()&&[...name].length<=80?name.trim():null;
}
function districtScoutMatch(s,g){
 return s.campaign?.route==='trial'&&g?.m?.storyFixture==='street'&&g.m.storyDistrictKey==='D-G1';
}
function districtPassPending(s,g){return districtScoutMatch(s,g)&&!scoutPass(g.timeline);}
function districtScoutObjective(s,g){
 if(!districtScoutMatch(s,g))return null;
 const pass=scoutPass(g.timeline);
 const name=scoutReceiver(pass);
 return pass?'Пас для тренера засчитан · '+pass.minute+'′'+(name?' · Адресат: '+name:''):'Задача тренера: точный пас героем';
}
function passCoordinates(row){
 const inside=q=>Number.isFinite(q?.x)&&q.x>=0&&q.x<=105&&Number.isFinite(q?.y)&&q.y>=0&&q.y<=68;
 const {from,to}=row.passMap??{};
 return inside(from)&&inside(to)&&Math.hypot(from.x-to.x,from.y-to.y)>.2?{from,to}:null;
}
function districtPassMap(row){return scoutPass([row])?passCoordinates(row):null;}
function districtResetPassMap(report,row,proof){
 const to=row?.completedPass?.to;
 if(report?.kind!=='district'||report.districtKey!=='D-G1'||report.partial!==false||proof?.source!==report.id||
    !Number.isSafeInteger(proof?.event)||row?.event!==proof.event||!Array.isArray(report.turns)||!report.turns.includes(row)||
    !['pass','through','cross'].includes(row.completedPass?.move)||typeof proof?.friend!=='string'||proof.friend==='P09'||
    !(row.actorId==='P09'&&to===proof.friend||row.actorId===proof.friend&&to==='P09'))return null;
 return passCoordinates(row);
}
function yardBypassMap(report,row){
 if(report?.kind!=='yard'||row?.bypassDecisive!==true||row.our?.result!=='успех'||row.completedPass?.move!=='through'||
  typeof row.actorId!=='string'||typeof row.completedPass.to!=='string'||row.actorId===row.completedPass.to)return null;
 return passCoordinates(row);
}
function yardOpeningMap(report,row){
 const q=row?.yardOpening;
 if(report?.kind!=='yard'||row?.actorId!=='P09'||row.our?.label!=='Удержать мяч'||row.completedPass||row.goal||!q)return null;
 const names={P10:'Рен Солнце',P06:'Лео Вега'};
 if(!Object.hasOwn(names,q.id??'')||typeof row.our.result!=='string')return null;
 const [result,...lines]=row.our.result.split(' · ');
 if(result!=='успех'||!lines.includes(names[q.id]+' приблизился под короткий пас'))return null;
 const spot=passCoordinates({passMap:q});
 return spot?{name:names[q.id],...spot}:null;
}
function yardOpeningMoment(report){
 if(report?.kind!=='yard'||!Array.isArray(report.turns))return null;
 const matches=report.turns.flatMap(x=>{
  if(!Number.isSafeInteger(x?.event)||x.event<0||!Number.isSafeInteger(x.minute)||x.minute<0||x.minute>90)return [];
  const move=yardOpeningMap(report,x);
  return move?[{event:x.event,minute:x.minute,name:move.name}]:[];
 });
 if(matches.length!==1||report.turns.filter(x=>x?.event===matches[0].event).length!==1)return null;
 const opening=matches[0],at=report.turns.findIndex(x=>x?.event===opening.event),next=report.turns[at+1];
 const recipient=report.turns[at].yardOpening.id;
 if(next?.event===opening.event+1&&report.turns.filter(x=>x?.event===next.event).length===1&&next.actorId==='P09'&&
    next.completedPass?.to===recipient&&next.completedPass.move==='pass'&&next.completedPass.name===opening.name&&
    next.our?.label==='Пас в ноги → '+opening.name&&next.our?.result==='успех'&&
    Number.isSafeInteger(next.minute)&&next.minute>=opening.minute&&next.minute<=90){
  opening.passMinute=next.minute;
  const path=passCoordinates(next);
  if(path)opening.passPath=path;
 }
 return opening;
}
function yardReadMap(report,row){
 if(report?.kind!=='yard'||row?.our?.result!=='Перехват: соперник прочитал повторный пас'||
    typeof row.our.label!=='string'||!row.our.label.startsWith('Пас в ноги → '))return null;
 const m=row.readMap;
 const inside=p=>Number.isFinite(p?.x)&&p.x>=0&&p.x<=105&&Number.isFinite(p?.y)&&p.y>=0&&p.y<=68;
 return m&&[m.from,m.target,m.at].every(inside)&&Math.hypot(m.from.x-m.at.x,m.from.y-m.at.y)>.2?m:null;
}
function yardBypassMoment(report){
 if(report?.kind!=='yard'||!Array.isArray(report.turns))return null;
 const rows=report.turns;
 const row=rows.find(x=>Number.isSafeInteger(x?.event)&&x.event>=0&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150&&
  yardBypassMap(report,x)&&rows.filter(y=>y?.event===x.event).length===1);
 return row?{event:row.event,minute:row.minute}:null;
}
function districtScout(s,next){
 return next?.districtKey==='D-G2'?districtScoutArchive(s):null;
}
function districtScoutArchive(s){
 if(s.campaign?.route!=='trial')return null;
 const row=s.campaign.district?.group?.[0];
 if(row?.key!=='D-G1'||typeof row.matchId!=='string'||!Array.isArray(row.score)||row.score.length!==2)return null;
 const r=find(s,row.matchId);
 if(r?.kind!=='district'||r.districtKey!==row.key||r.day!==row.day||r.opponent!==row.opponent||!Array.isArray(r.score)||
  r.score.length!==2||!r.score.every((v,i)=>Number.isSafeInteger(v)&&v>=0&&v===row.score[i]))return null;
 const turns=Array.isArray(r.turns)?r.turns:[];
 const pass=scoutPass(turns);
 const event=pass?.event;
 const anchored=Number.isSafeInteger(event)&&event>=0&&turns.filter(x=>x?.event===event).length===1;
 const receiver=scoutReceiver(pass);
 return {minute:pass?.minute??null,matchId:r.id,event:anchored?event:null,...(receiver?{receiver}:{})};
}
function districtCoachPrep(s,next){
 const proof=districtScout(s,next);
 if(!Number.isSafeInteger(proof?.event))return null;
 const report=find(s,proof.matchId);
 if(report?.partial!==false)return null;
 const q=report.turns.find(x=>x.event===proof.event);
 if(!q||!s.p?.some(x=>x.id===q.completedPass?.to))return null;
 return {matchId:proof.matchId,event:proof.event,focus:6};
}
function applyDistrictCoachPrep(s,next,m){
 const prep=districtCoachPrep(s,next);
 if(!prep||m?.storyFixture!=='street'||m.storyDistrictKey!=='D-G2'||m.districtCoachPrep||m.time!==0)return null;
 const hero=m.players?.find(x=>x.team===0&&x.id==='P09');
 if(!Number.isFinite(hero?.focus)||hero.focus<0||hero.focus>100)return null;
 const focus=Math.min(100,hero.focus+prep.focus);
 m.districtCoachPrep={...prep,focus:focus-hero.focus};
 hero.focus=focus;
 return m.districtCoachPrep;
}
function districtOpenArchive(s){
 const c=s.campaign,seal=c?.openDistrict,row=c?.district?.group?.[0];
 if(c?.route!=='open'||row?.key!=='D-G1'||typeof seal?.matchId!=='string'||seal.matchId!==row.matchId||
    !Array.isArray(seal.targets)||seal.targets.length!==2)return null;
 const r=find(s,seal.matchId);
 if(r?.kind!=='district'||r.districtKey!==row.key||r.day!==row.day||r.opponent!==row.opponent||
  !Array.isArray(r.score)||r.score.length!==2||!r.score.every((v,i)=>Number.isSafeInteger(v)&&v>=0&&v===row.score?.[i]))return null;
 const targets=seal.targets.map(q=>{
  if(typeof q?.id!=='string'||!Number.isSafeInteger(q?.event)||q.event<1||typeof q.name!=='string'||
   !Number.isFinite(q.before)||!Number.isFinite(q.after)||q.before<0||q.after!==Math.min(100,q.before+3))return null;
  const exact=r.turns?.filter(x=>x.event===q.event)??[],a=exact[0];
  if(exact.length!==1||!scoutPass([a])||a.minute!==q.minute||a.completedPass.to!==q.id)return null;
  return {id:q.id,name:q.name,minute:q.minute,event:q.event,before:q.before,after:q.after};
 });
 return targets.every(Boolean)&&targets[0].id!==targets[1].id&&targets[0].event!==targets[1].event?{report:r,targets}:null;
}
function formationReview(r){
 const f=r?.formationShift,points=q=>Array.isArray(q)&&q.length===2&&q.every(n=>Number.isSafeInteger(n)&&n>=0);
 const spot=q=>Number.isFinite(q?.x)&&q.x>=0&&q.x<=105&&Number.isFinite(q.y)&&q.y>=0&&q.y<=68;
 if(r?.kind!=='league'||r.partial!==false||!f||!(f.from==='433'&&f.to==='442'||f.from==='442'&&f.to==='433')||
   !/^P[0-9]+$/.test(f.id??'')||typeof f.name!=='string'||!f.name||f.name.length>80||
   !Number.isSafeInteger(f.event)||f.event<=0||!points(f.score)||!points(r.score)||!f.score.every((n,i)=>n<=r.score[i])||
   !spot(f.start)||!spot(f.end)||f.start.x===f.end.x||!Array.isArray(r.turns))return null;
 const boundary=r.turns.filter(t=>t?.event===f.event),last=boundary[0],at=r.turns.indexOf(last);
 if(boundary.length!==1||last.minute!==45||!points(last.score)||!last.score.every((n,i)=>n===f.score[i])||
    !r.turns.slice(at+1).some(t=>t?.event>f.event&&t.minute>45))return null;
 const pass=t=>t?.actorId===f.id&&['pass','through','cross'].includes(t.completedPass?.move)&&typeof t.completedPass.to==='string';
 return {...f,passes:[r.turns.slice(0,at+1).filter(pass).length,r.turns.slice(at+1).filter(pass).length]};
}
function districtHalfReceipt(s,r){
 const key=r?.districtKey,t=r?.districtHalf,plans=tactics();
 const row=s.campaign?.district?.group?.[key==='D-G2'?1:key==='D-G3'?2:-1];
 const pair=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isSafeInteger(x)&&x>=0);
 if(r?.kind!=='district'||r.partial!==false||!t||!plans?.valid(t.from)||!plans.valid(t.to)||t.from===t.to||
   !row||row.key!==key||row.matchId!==r.id||row.day!==r.day||row.opponent!==r.opponent||
   !pair(t.score)||!pair(row.score)||!pair(r.score)||r.score.some((x,i)=>x!==row.score[i]||x<t.score[i])||
   !Array.isArray(r.turns)||!Number.isSafeInteger(t.event)||t.event<=0)return null;
 const hits=r.turns.filter(x=>x?.event===t.event),last=hits[0];
 if(hits.length!==1||last.minute!==45||!pair(last.score)||last.score.some((x,i)=>x!==t.score[i])||
   !r.turns.slice(r.turns.indexOf(last)+1).some(x=>x?.event>t.event&&x.minute>45))return null;
 return {from:t.from,to:t.to,score:[...t.score],event:t.event};
}
function districtOpponentRead(s,fixture){
 if(fixture?.districtKey!=='D-G2')return null;
 const row=s.campaign?.district?.group?.[0],r=typeof row?.matchId==='string'?find(s,row.matchId):null;
 if(row?.key!=='D-G1'||r?.kind!=='district'||r.districtKey!=='D-G1'||r.partial===true||r.day!==row.day||
    r.opponent!==row.opponent||!Array.isArray(r.score)||r.score.length!==2||r.score.some((n,i)=>n!==row.score?.[i]))return null;
 const passes=Array.isArray(r.turns)?r.turns.filter(t=>typeof t?.actorId==='string'&&t.actorId&&typeof t.completedPass?.to==='string'&&t.completedPass.to&&t.actorId!==t.completedPass.to&&
   ['pass','through','cross'].includes(t.completedPass?.move)&&Number.isSafeInteger(t.event)&&t.event>0):[];
 const unique=new Map(passes.map(t=>[t.event,t.completedPass.move]));
 if(unique.size<3||unique.size!==passes.length)return null;
 const short=[...unique.values()].filter(k=>k==='pass').length,forward=unique.size-short;
 if(short>=3&&short*3>=unique.size*2)return {matchId:r.id,plan:'high',count:short,total:unique.size,kind:'short'};
 if(forward>=3&&forward*3>=unique.size*2)return {matchId:r.id,plan:'block',count:forward,total:unique.size,kind:'forward'};
 return null;
}
function yardRolePass(report){
 if(report?.kind!=='yard'||!Array.isArray(report.turns))return null;
 const row=report.turns.find(r=>districtPassMap(r));
 if(!row||!Number.isSafeInteger(row.event)||row.event<0||report.turns.filter(x=>x?.event===row.event).length!==1)return null;
 const receiver=scoutReceiver(row);
 return receiver?{event:row.event,minute:row.minute,receiver}:null;
}
function yardFirstGoal(report){
 if(report?.kind!=='yard'||report.partial!==false||!Number.isSafeInteger(report.score?.[0])||report.score[0]<1||!Array.isArray(report.turns))return null;
 const r=report.turns.find(x=>x?.goal==='our');
 const map=goalMap(r);
 if(!map||r.score?.[0]!==1||typeof map.scorer!=='string'||!map.scorer||
  !Number.isSafeInteger(r.event)||r.event<0||!Number.isSafeInteger(r.minute)||r.minute<0||r.minute>150||
  report.turns.filter(x=>x.event===r.event).length!==1)return null;
 return {scorer:map.scorer,event:r.event,minute:r.minute};
}
function yardLearning(report){
 if(report?.kind!=='yard'||!Array.isArray(report.turns))return null;
 const rows=report.turns.filter(x=>Number.isSafeInteger(x?.event)&&x.event>=0&&Number.isSafeInteger(x.minute)&&x.minute>=0);
 const concede=rows.find(x=>x.goal==='rival');
 if(concede)return {event:concede.event,minute:concede.minute,title:'Первый пропущенный мяч',exercise:'keeper',exerciseLabel:'Проба: реакция вратаря',tip:'Посмотри на позиции перед ударом. Кто мог закрыть прямую линию к воротам?'};
 const read=rows.find(x=>x.our?.result==='Перехват: соперник прочитал повторный пас'&&
  typeof x.our.label==='string'&&x.our.label.startsWith('Пас в ноги → ')&&rows.filter(y=>y.event===x.event).length===1);
 if(read)return {event:read.event,minute:read.minute,title:'Защитник прочитал повторный пас',exercise:'pass',exerciseLabel:'Проба: точная передача',
  tip:'Пас в ноги стал предсказуемым. В следующем розыгрыше сравни пас на ход и смену адресата. Проба ниже тренирует точность, а не повторяет этот эпизод.'};
 const turnover=rows.find(x=>typeof x.our?.result==='string'&&/перехвачен/i.test(x.our.result));
 if(turnover)return {event:turnover.event,minute:turnover.minute,title:'Перехваченная передача',exercise:'pass',exerciseLabel:'Проба: точная передача',tip:'Подумай, кому можно было отдать короткий пас, чтобы сохранить мяч.'};
 const miss=rows.find(x=>typeof x.our?.result==='string'&&/мимо/i.test(x.our.result)&&typeof x.our?.label==='string'&&/удар|пенальти/i.test(x.our.label));
 return miss?{event:miss.event,minute:miss.minute,title:'Удар мимо',exercise:'aim',exerciseLabel:'Проба: удар по цели',tip:'Сравни положение бьющего и расстояние до ворот. Стоило ли сначала подойти ближе?'}:null;
}
function matchLearning(report){
 if(report?.kind==='yard')return yardLearning(report);
 if(report?.kind!=='league'||report.partial!==false||report.season!==1||!/^L1-R(?:[1-9]|1[0-4])$/.test(report.fixture??'')||
    !Array.isArray(report.turns)||!Array.isArray(report.score)||report.score.length!==2||
    !report.score.every(x=>Number.isSafeInteger(x)&&x>=0)||report.score[0]>=report.score[1])return null;
 const first=report.turns.find(x=>x?.goal==='rival'&&x.score?.[1]===1);
 if(!first||!Number.isSafeInteger(first.event)||first.event<0||!Number.isSafeInteger(first.minute)||first.minute<0||first.minute>150||
    report.turns.filter(x=>x?.event===first.event).length!==1)return null;
 return {event:first.event,minute:first.minute,title:'Первый пропущенный мяч в этом туре',exercise:'keeper',exerciseLabel:'Бесплатная проба вратаря',
  tip:goalMap(first)?'Открой расстановку перед голом. Посмотри, кто мог перекрыть линию удара, а затем попробуй реакцию вратаря. Проба не меняет счёт и не повторяет этот эпизод.':
   'Открой ход, в котором изменился счёт. Расстановка не сохранена. Отдельная проба вратаря не меняет счёт матча.'};
}
function practiceKey(report,player,level,tempo){
 const q=matchLearning(report);
 return q&&typeof report.id==='string'&&typeof player==='string'?JSON.stringify([report.id,q.event,q.exercise,player,level,tempo]):null;
}
function practiceSeed(key){
 let h=2166136261;
 for(const ch of typeof key==='string'?key:'')h=Math.imul(h^ch.charCodeAt(0),16777619);
 return h>>>0;
}
function practiceSample(previous,value){
 if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>1)return null;
 const last=Math.round(value*100),before=Number.isInteger(previous?.last)&&previous.last>=0&&previous.last<=100?previous.last:null;
 return {last,before,difference:before===null?null:last-before};
}
function practiceReceipt(s,key){
 if(typeof key!=='string'||!key)return null;
 const q=Array.isArray(s.reportPractice)?s.reportPractice.slice(0,32).find(x=>x?.key===key):null;
 const score=n=>Number.isInteger(n)&&n>=0&&n<=100;
 return q&&score(q.last)&&(q.before===null||score(q.before))?{last:q.last,before:q.before,difference:q.before===null?null:q.last-q.before}:null;
}
function savePractice(s,key,value){
 if(typeof key!=='string'||key.length>240)return null;
 let parts;try{parts=JSON.parse(key)}catch(_){return null;}
 if(!Array.isArray(parts)||parts.length!==6)return null;
 const [id,,exercise,player,level,tempo]=parts,r=find(s,id),q=yardLearning(r);
 const p=[...s.p??[],...s.reserve??[]].some(x=>x.id===player);
 if(!p||q?.exercise!==exercise||!['easy','normal','hard'].includes(level)||![65,80,100].includes(tempo)||practiceKey(r,player,level,tempo)!==key)return null;
 const result=practiceSample(practiceReceipt(s,key),value);
 if(!result)return null;
 s.reportPractice=[{key,last:result.last,before:result.before},...(Array.isArray(s.reportPractice)?s.reportPractice.filter(x=>x?.key!==key).slice(0,31):[])];
 return result;
}
function all(s){
 const ordinary=s.matchReports??[],club=s.clubNetwork?.reports;
 return Array.isArray(club)&&club.length?[...ordinary,...club].sort((a,b)=>b.day-a.day):ordinary;
}
const find=(s,id)=>all(s).find(x=>x.id===id)??null;
return {record,all,find,intlSponsorDetail,awayPreparation,cityAfterEffect,footballGear,yardLightsReceipt,managerReport,cityReport,leagueReport,nationalDebutReport,nationalTaskProgress,recruitReport,seriesRows,goalMap,turnLinkGain,yardCaptainOdds,districtCrowdHold,yardReport,districtScout,districtScoutArchive,districtCoachPrep,applyDistrictCoachPrep,districtOpenArchive,districtHalfReceipt,formationReview,districtOpponentRead,districtScoutObjective,districtPassPending,districtPassMap,districtResetPassMap,yardBypassMap,yardBypassMoment,yardOpeningMap,yardOpeningMoment,yardReadMap,yardRolePass,yardFirstGoal,yardLearning,matchLearning,practiceKey,practiceSeed,practiceSample,practiceReceipt,savePractice}
});
