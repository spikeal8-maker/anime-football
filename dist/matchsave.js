(function(root,factory){const v=factory();if(typeof module==='undefined')root.MatchSave=v;else module.exports=v})(globalThis,()=>{
const phases=new Set(['choose','show','half','storm','extraStart','shoot','end']);
const kinds=new Set(['league','cup','world','community','friendly','short','network']);
function read(s){
 const p=s.pendingMatch,g=p?.g;
 if(p?.version!==1||!kinds.has(p.kind)||!g?.m?.matchId||!phases.has(g.phase)||!Number.isInteger(g.serial)||!Number.isInteger(g.round)||!Array.isArray(g.m.players))return null;
 if(g.phase==='show'&&(!g.fx?.before||!g.fx?.mid||!g.fx?.end))return null;
 if(g.phase==='storm'&&(g.m.phase!=='WEATHER_HOLD'||g.m.weather!=='гроза'||g.round!==g.stormRound||![4,5,6].includes(g.stormRound)||g.stormCleared))return null;
 if(g.phase==='shoot'&&!g.shoot?.order?.length)return null;
 return p;
}
function begin(s,g,kind){
 if(read(s)||!kinds.has(kind))return null;
 s.pendingMatch={version:1,kind,g,settled:false,earned:0};
 return s.pendingMatch;
}
function update(s,g){
 const p=read(s);
 if(!p||p.g.m.matchId!==g.m.matchId)return false;
 p.g=g;return true;
}
// Optional visual history: corrupt or legacy data must not block the match.
function replayRecord(g,fx){
 const event=g?.timeline?.at(-1)?.event;
 if(!Number.isSafeInteger(event)||typeof g?.m?.matchId!=='string')return null;
 return {matchId:g.m.matchId,event,fx};
}
function previousReplay(g){
 const record=g?.lastReplay,fx=record?.fx;
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-8&&p.x<=113&&p.y>=-8&&p.y<=76;
 const snap=s=>{
  if(!point(s?.ball)||!Array.isArray(s.score)||s.score.length!==2||!s.score.every(n=>Number.isSafeInteger(n)&&n>=0)||
     !s.p||typeof s.p!=='object'||Array.isArray(s.p))return false;
  const players=Object.values(s.p);
  return players.length>0&&players.length<=24&&players.every(point);
 };
 if(!record||record.matchId!==g?.m?.matchId||!Number.isSafeInteger(record.event)||record.event!==g.timeline?.at(-1)?.event||
    !fx||!(fx.duration>0&&fx.duration<=8)||![fx.before,fx.mid,fx.end].every(snap))return null;
 for(const m of [fx.motion,fx.replyMotion])if(m&&
  (typeof m.actor!=='string'||typeof m.kind!=='string'||m.toward&&!point(m.toward)||m.contact&&(!point(m.contact.point)||typeof m.contact.id!=='string')))return null;
 if(fx.replyGoal&&!point(fx.replyGoal))return null;
 return fx;
}
function settle(s,g,apply){
 const p=read(s);
 if(!p||p.g.m.matchId!==g.m.matchId||g.phase!=='end'||g.m.phase!=='FINISHED')return 0;
 if(p.settled)return p.earned;
 p.earned=apply(g.m,p.kind)||0;p.settled=true;return p.earned;
}
function clear(s,id){
 const p=read(s);if(!p||p.g.m.matchId!==id)return false;
 delete s.pendingMatch;return true;
}
function snapshot(s){
 const {careerBackup,...career}=s;
 return structuredClone(career);
}
const portableMaxBytes=4*1024*1024;
function portableCareer(s,release){
 if(s?.v!==1||!Array.isArray(s.p)||s.p.length!==11||!Number.isSafeInteger(s.day)||s.day<1||
    typeof release!=='string'||!/^0\.\d{1,4}$/.test(release))return null;
 const body=JSON.stringify({format:'rising-stars-career',version:1,release,career:snapshot(s)});
 if(new TextEncoder().encode(body).length>portableMaxBytes)return null;
 const season=Number.isSafeInteger(s.league?.number)&&s.league.number>0?s.league.number:1;
 return {filename:'rising-stars-season-'+season+'-day-'+s.day+'.json',body};
}
const portablePhases=Object.freeze({
 choose:'выбор действия',show:'розыгрыш',half:'перерыв',storm:'пауза из-за грозы',extraStart:'перед дополнительным временем',shoot:'пенальти',end:'завершён'
});
function inspectPortable(body){
 if(typeof body!=='string'||new TextEncoder().encode(body).length>portableMaxBytes)return null;
 try{
  const doc=JSON.parse(body),c=doc?.career;
  if(doc?.format!=='rising-stars-career'||doc.version!==1||typeof doc.release!=='string'||!/^0\.\d{1,4}$/.test(doc.release)||
     c?.v!==1||Object.hasOwn(c,'careerBackup')||!Array.isArray(c.p)||c.p.length!==11||
     !Number.isSafeInteger(c.day)||c.day<1||!Number.isSafeInteger(c.coins)||c.coins<0)return null;
  let visited=0;const stack=[[doc,0]];
  while(stack.length){
   const [node,depth]=stack.pop();
   if(++visited>220000||depth>28)return null;
   if(typeof node==='number'&&!Number.isFinite(node))return null;
   if(node&&typeof node==='object'){
    const pairs=Object.entries(node);if(pairs.length>10000||pairs.length+stack.length>220000)return null;
    for(const [key,value] of pairs){
     if(['__proto__','prototype','constructor'].includes(key))return null;
     stack.push([value,depth+1]);
    }
   }
  }
  const ids=new Set();
  for(const p of c.p){
   if(typeof p?.id!=='string'||!/^[A-Z][A-Z0-9_-]{1,39}$/.test(p.id)||ids.has(p.id)||
      !['GK','DF','MF','FW'].includes(p.role)||typeof p.name!=='string'||!p.name.trim())return null;
   ids.add(p.id);
  }
  const m=read(c);
  if(c.pendingMatch!=null&&!m)return null;
  const score=m?.g.m.score;
  if(m&&(!Array.isArray(score)||score.length!==2||!score.every(x=>Number.isSafeInteger(x)&&x>=0)))return null;
  if(c.league!=null&&(!Number.isSafeInteger(c.league.number)||c.league.number<1))return null;
  return {release:doc.release,day:c.day,season:c.league?.number??1,coins:c.coins,
   match:m?{phase:portablePhases[m.g.phase],score:[...score]}:null};
 }catch(_){return null}
}
const byteSize=x=>new TextEncoder().encode(x).length;
async function checksum(body,engine=globalThis.crypto?.subtle){
 if(!engine)return null;
 const sum=new Uint8Array(await engine.digest('SHA-256',new TextEncoder().encode(body)));
 return [...sum].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function sealPortable(s,release,engine){
 const plain=portableCareer(s,release);
 if(!plain)return null;
 const sha256=await checksum(plain.body,engine);if(!sha256)return null;
 const body=JSON.stringify({format:'rising-stars-checkpoint',version:2,sha256,payload:plain.body});
 return byteSize(body)<=portableMaxBytes?{filename:plain.filename,body}:null;
}
async function checkPortable(body,engine){
 if(typeof body!=='string'||byteSize(body)>portableMaxBytes)return null;
 try{
  const header=JSON.parse(body);
  if(header?.format==='rising-stars-career'){
   const info=inspectPortable(body);
   return info?{...info,integrity:'legacy'}:null;
  }
  if(header?.format!=='rising-stars-checkpoint'||header.version!==2||
     typeof header.payload!=='string'||typeof header.sha256!=='string'||!/^[a-f0-9]{64}$/.test(header.sha256)||
     Object.keys(header).length!==4)return null;
  if(await checksum(header.payload,engine)!==header.sha256)return null;
  const info=inspectPortable(header.payload);
  return info?{...info,integrity:'verified'}:null;
 }catch(_){return null}
}
function backupInfo(s){
 const old=s.careerBackup;
 if(old?.version!==1||old.career?.v!==1||!Array.isArray(old.career.p)||old.career.p.length!==11||old.career.careerBackup)return null;
 return careerInfo(old.career);
}
function careerInfo(s){
 const pending=read(s),g=pending?.g,score=g?.m.score;
 return {day:s.day,season:s.league?.number??1,
  pending:g?.m.opponentName??(g?'Соперник':null),
  phase:g?portablePhases[g.phase]:null,
  score:Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0)?[...score]:null};
}
function createBackup(s){
 const next=snapshot(s);
 next.careerBackup={version:1,career:snapshot(s)};
 return next;
}
function swapBackup(s){
 if(!backupInfo(s))return null;
 const next=snapshot(s.careerBackup.career);
 next.careerBackup={version:1,career:snapshot(s)};
 return next;
}
return {read,begin,update,replayRecord,previousReplay,settle,clear,portableCareer,inspectPortable,sealPortable,checkPortable,portableMaxBytes,careerInfo,backupInfo,createBackup,swapBackup};
});
