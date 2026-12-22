(function(root,factory){const t=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.Ref:require('./ref'),typeof module==='undefined'?root.Tactics:require('./tactics'),typeof module==='undefined'?root.PlayerStats:require('./playerstats'));if(typeof module==='undefined')root.Tactical=t;else module.exports=t})(globalThis,(F,Ref,Plans,Stats)=>{
const {clamp,dist,get,dir}=F;
const near=(p,z)=>z.reduce((a,b)=>a==null||dist(b,p)<dist(a,p)?b:a,null);
const boundary=new Set(['throwin','corner','goalkick']);
const restNames={throwin:'Вбрасывание',corner:'Угловой',goalkick:'Удар от ворот'};
const limits={throwin:24,corner:41,goalkick:65};
function rand(g){const m=g.m;m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296}
const prob=x=>clamp(1/(1+Math.exp(-x/15)),.04,.96);
const side=(m,t)=>m.players.filter(x=>x.team===t&&!x.sentOff);
const own=(g)=>get(g.m,g.m.owner);
const matchYardBall=g=>g.m.storyFixture==='yard'?g.yardBall:g.m.storyFixture==='yard-duo'?g.m.yardDuoBall:null;
const active=(g)=>get(g.m,g.m.control);
function owner(g,p){g.m.owner=p.id;g.m.ball={x:p.x,y:p.y,vx:0,vy:0};if(p.team===0)g.m.control=p.id}
function point(p,x,y,max){const d=Math.hypot(x-p.x,y-p.y)||1;return {x:clamp(p.x+(x-p.x)*Math.min(1,max/d),.8,104.2),y:clamp(p.y+(y-p.y)*Math.min(1,max/d),.8,67.2)}}
function fieldGrip(g){return (F.weather[g.m.weather]?.speed??1)*F.surfaceSpeed(g.m.surface,g.m.weather);}
function restartInfo(restart){
 const types={kickoff:'Розыгрыш с центра',offside:'Свободный удар',free:'Штрафной',pen:'Пенальти',throwin:'Вбрасывание',corner:'Угловой',goalkick:'Удар от ворот'};
 if(!restart||!Object.hasOwn(types,restart.kind))return null;
 return {kind:restart.kind,title:types[restart.kind],team:restart.team===0||restart.team===1?restart.team:null,
  owner:restart.team===0?'Наш мяч':restart.team===1?'Мяч соперника':''};
}
function fieldStepLabel(g){
 if(!g?.m||!Object.hasOwn(F.weather,g.m.weather))return '';
 const n=Math.round((fieldGrip(g)-1)*100);
 return n===0?'Обычная длина шага':'Длина шага '+(n>0?'+':'−')+Math.abs(n)+'%';
}
function strideBase(g,p){return (5+F.skill(p,'pace',g.m.weather,p.spent)*.09)*fieldGrip(g);}
function bootStride(g,p){
 const m=g?.m,id=m?.careerBoots?.id;
 if(m?.official!==true||!m.fixture||p?.team!==0||p.id!=='P09'||m.careerBoots?.player!==p.id||
    !Object.hasOwn(F.careerBoots,id??'')||id==='basic')return null;
 const multiplier=F.careerBootsGrip(id,m.weather),base=strideBase(g,p);
 return {label:F.careerBoots[id].label,multiplier,base,actual:base*multiplier};
}
function speed(g,p){return bootStride(g,p)?.actual??strideBase(g,p);}
const fogPassRange=20,fogShotRange=14;
const fogShot=(g,d)=>g.m.weather==='туман'?Math.max(0,d-fogShotRange)*.45:0;
function fogView(g){
 if(g.phase!=='choose'||g.m.weather!=='туман'||own(g)?.team!==0||g.restart?.kind==='pen')return null;
 const a=active(g),b=g.target&&get(g.m,g.target);
 return {x:a.x,y:a.y,passRange:fogPassRange,shotRange:fogShotRange,
  targetDistance:b?dist(a,b):null,outside:!!(b&&dist(a,b)>fogPassRange)};
}
function passWeather(w,a,b,air){
 const d=dist(a,b);
 if(w==='ветер'&&air)return 5+d*.19+Math.abs(a.y-b.y)*.16;
 if(w==='туман')return Math.max(0,d-fogPassRange)*(air?.69:.52);
 if(w==='гроза'&&air)return 8;
 return 0;
}
function windFlight(g,a,b){
 if(![-1,1].includes(g.windSide))return null;
 const n=clamp(dist(a,b)*.075,.65,3.8);
 const dy=g.windSide*Math.min(n,Math.max(0,g.windSide>0?67.2-b.y:b.y-.8));
 return Math.abs(dy)>.05?{landing:{x:b.x,y:b.y+dy},windDrift:dy}:null;
}
function keeper(m,t){const eligible=side(m,t);return eligible.find(p=>p.role==='GK')??eligible.reduce((best,p)=>!best||p.skills.save>best.skills.save?p:best,null)}
const openPlayShotRange=42;
function attackX(m,p){return dir(m,p)>0?105:0}
function recoveryDefender(m,opponent){
 const eligible=side(m,0);
 const goalSide=p=>(p.x-opponent.x)*dir(m,opponent)>=1;
 const roleBias={DF:0,MF:2,FW:4};
 const score=p=>dist(p,opponent)+roleBias[p.role];
 const cover=eligible.filter(p=>p.role!=='GK'&&Object.hasOwn(roleBias,p.role)&&goalSide(p)&&dist(p,opponent)<=16)
  .sort((a,b)=>score(a)-score(b)||(a.slot??0)-(b.slot??0))[0];
 return cover??null;
}
function decide(g,i){
  const m=g.m,o=own(g);if(!o)return false;
  m.phase='LIVE';m.restarting=false;
  if(o.team===0)m.control=o.id;
  else if(i!=null&&get(m,i)?.team===0&&!get(m,i).sentOff)m.control=i;
  else if((g.defensiveHandoffRules===1||g.defensiveHandoffRules===2)&&!g.restart&&g.pressOnTurn===g.serial){
   const defender=recoveryDefender(m,o);m.control=(defender??near(o,side(m,0))).id;
   g.autoDefender=defender?{id:defender.id,serial:g.serial,...(g.defensiveHandoffRules===2?{afterLoss:true}:{})}:null;
  }else m.control=near(o,side(m,0)).id;
  g.phase='choose';g.plan=null;g.target=null;
  return true
}
function create(m,opt={}){const g={m,round:0,serial:1,phase:'choose',plan:null,fx:null,log:[],maxTurns:opt.short?6:18,regTurns:opt.short?6:18,short:!!opt.short,cup:!!(m.cupKey||m.worldKey||m.communityKey)&&!opt.short};
 if(opt.short&&m.storyFixture==='street'&&Plans.districtOptionsFor(m.storyDistrictKey)&&Plans.valid(m.playStyle)){
  const original=Plans.valid(m.districtTactic?.original)?m.districtTactic.original:m.playStyle;
  g.districtFirstPlan={key:m.storyDistrictKey,original,kickoff:m.playStyle};
 }
  if(opt.windFlight===1&&m.weather==='ветер')g.windSide=(m.seed>>>16)&1?1:-1;
 if(opt.groundRoll===1)g.groundRoll=1;
 if(opt.weatherFair===1)g.weatherFair=1;
 if(opt.experienceCurve===1)g.experienceCurve=1;
 if(opt.experienceThreeRules===1)g.experienceThreeRules=1;
 if(opt.experienceTwoRules===1)g.experienceTwoRules=1;
 if(opt.focusCurve===1)g.focusCurve=1;
 if(opt.afterPassRules===1)g.afterPassRules=1;
 if(opt.defensiveHandoffRules===1||opt.defensiveHandoffRules===2)g.defensiveHandoffRules=opt.defensiveHandoffRules;
 if(opt.retreatRules===1)g.retreatRules=1;
 if(opt.shadowRules===1)g.shadowRules=1;
 if(opt.laneReadRules===1)g.laneReadRules=1;
 if(opt.willCurve===1)g.willCurve=1;
 if(opt.willThreeRules===1)g.willThreeRules=1;
 if(opt.controlCurve===1)g.controlCurve=1;
 if(opt.balanceTwoRules===1)g.balanceTwoRules=1;
 if(opt.rhythmThreeRules===1)g.rhythmThreeRules=1;
 if(opt.rhythmTwoRules===1)g.rhythmTwoRules=1;
 if(opt.energyRules===2&&!opt.short)g.energyRules=2;
 if(opt.weatherRules===1&&!opt.short)F.matchWeatherMind(m);
 if(opt.weatherRules===1&&!opt.short&&m.official&&m.weather==='гроза')g.stormRound=4+(m.seed>>>0)%3;
 if(opt.short&&!['street','yard-duo'].includes(m.storyFixture))F.warmup(m);
  decide(g);return g
}
function plan(g,x,y){
  if(g.phase!=='choose'||g.restart||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const p=active(g);
  g.plan=point(p,x,y,speed(g,p));return true
}
const directions=Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]});
const movePadOpen=g=>g?.movePadOpen===true;
function setMovePad(g,open){
 if(g.phase!=='choose'||g.restart||typeof open!=='boolean'||movePadOpen(g)===open)return false;
 g.movePadOpen=open;return true;
}
function nudgePlan(g,name,portrait=false){
 if(g.phase!=='choose'||g.restart||!Object.hasOwn(directions,name))return false;
 const [x,y]=directions[name],base=g.plan??active(g);
 return plan(g,base.x+(portrait?-y:x)*4,base.y+(portrait?x:y)*4);
}
function clearPlan(g){
 if(g.phase!=='choose'||g.restart||!g.plan)return false;
 g.plan=null;return true;
}
function target(g,id){
  const p=get(g.m,id),a=active(g),o=own(g);
  if(g.phase!=='choose'||!p||p.team!==0||p.sentOff)return false;
  if(o.team===0){if(p.id===a.id||dist(a,p)>(g.restart?.kind==='goalkick'?65:64))return false;g.target=p.id;}
  else {g.m.control=p.id;g.plan=null;}
  return true
}
function clearTarget(g){
 if(g.phase!=='choose'||own(g)?.team!==0||!g.target)return false;
 g.target=null;return true;
}
const trainedRoleSkill=Object.freeze({FW:'shot',MF:'pass',DF:'tackle',GK:'save'});
function yardCaptainSupport(g){
 const m=g?.m,q=m?.yardCaptainCall;
 if(!q||m.storyFixture!=='yard'||m.half!==1||!Number.isSafeInteger(g.round)||g.round<0||g.round>=4||
    q.captain!==m.captain||!['save','pass','tackle'].includes(q.skill)||!Array.isArray(q.roles))return null;
 const captain=get(m,q.captain);
 return captain?.team===0&&!captain.sentOff?{name:captain.name,skill:q.skill,roles:q.roles,bonus:3,remaining:4-g.round}:null;
}
function yardCaptainBonus(g,p,key){
 const q=yardCaptainSupport(g);
 return q&&p.team===0&&!p.sentOff&&q.skill===key&&q.roles.includes(p.role)?q.bonus:0;
}
function districtYardSupport(g){
 const m=g?.m,r=g?.round;
 return m?.storyFixture==='street'&&m.storyDistrictKey==='D-G1'&&m.districtYardBoost===2&&Number.isSafeInteger(r)&&r>=0&&r<2?
  {bonus:2,remaining:2-r}:null;
}
function districtHoldComparison(g,options){
 if(g.phase!=='choose'||g.restart||!districtYardSupport(g)||own(g)?.id!=='P09'||active(g)?.id!=='P09')return null;
 const eligible=o=>o.id==='hold'&&!o.tired&&Number.isFinite(o.p)&&o.p>=0&&o.p<=1;
 const withSupport=options.find(eligible);
 if(!withSupport)return null;
 const without=opts({...g,m:{...g.m,districtYardBoost:0}}).find(eligible);
 if(!without)return null;
 return {without:Math.round(without.p*100),withSupport:Math.round(withSupport.p*100)};
}
function ef(g,p,k){
 const m=g.m,base=F.skill(p,k,m.weather,p.spent),n=m.homeSupport,v=m.cityPractice;
 const home=p.team===0&&m.stadium&&Number.isInteger(n)&&n>=1&&n<=4&&['pass','shot','save'].includes(k)?n:0;
 const trained=v&&p.team===0&&p.id==='P09'&&p.role===v?.role&&v.skill===k&&Object.hasOwn(trainedRoleSkill,p.role)&&trainedRoleSkill[p.role]===k&&
   v.bonus===3&&!g.short&&m.official===true&&!m.storyCity&&typeof m.fixture==='string'&&m.fixture===v.fixture?3:0;
 const captain=yardCaptainBonus(g,p,k);
 const crowd=k==='hold'&&p.id==='P09'&&p.team===0?(districtYardSupport(g)?.bonus??0):0;
 return home||trained||captain||crowd?Math.min(100,base+home+trained+captain+crowd):base;
}
function blockersOn(p,q,enemy){const dx=q.x-p.x,dy=q.y-p.y,z=dx*dx+dy*dy||1;return enemy.filter(e=>{const t=((e.x-p.x)*dx+(e.y-p.y)*dy)/z;return t>.08&&t<.96&&Math.hypot(e.x-p.x-dx*t,e.y-p.y-dy*t)<2.4})}
const blockOn=(p,q,enemy)=>blockersOn(p,q,enemy).length;
function shotAimMode(g){
 const a=active(g),m=g.m;
 const enabled=g.shotAimRules===1&&m.storyFixture==='yard'||g.shotAimRules===2&&m.storyCity===true&&m.official===true;
 return enabled&&g.phase==='choose'&&!g.restart&&a?.team===0&&own(g)?.id===a.id&&
   dist(a,{x:attackX(m,a),y:34})<=openPlayShotRange?{a,m}:null;
}
function shotAimValue(g){
 const state=shotAimMode(g),q=g.shotAimPick;
 if(!state)return null;
 return q?.serial===g.serial&&q.actor===state.a.id&&['near','far'].includes(q.lane)?q.lane:'center';
}
function setShotAim(g,lane){
 const state=shotAimMode(g);
 if(!state||!['near','center','far'].includes(lane)||shotAimValue(g)===lane||!opts(g).some(x=>x.id==='shot'&&!x.tired))return false;
 if(lane==='center')delete g.shotAimPick;
 else g.shotAimPick={serial:g.serial,actor:state.a.id,lane};
 return true;
}
function shotScreen(g,p,q,enemy){
 const line=blockersOn(p,q,enemy.filter(x=>x.role!=='GK'));
 const defender=line.reduce((best,x)=>!best||ef(g,x,'tackle')>ef(g,best,'tackle')?x:best,null);
 return {defender,count:line.length};
}
function pair(g,a,b){
 const reliability=g.m.links?.[F.pairKey(a.id,b.id)]??0;
 if(a.role==='GK'||b.role==='GK')return {reliability,ready:false,reason:'Вратарь не участвует в этой связке'};
 if(g.restart)return {reliability,ready:false,reason:'Только в открытой игре'};
 if(reliability<2)return {reliability,ready:false,reason:'Для «Двойного резонанса» нужна сыгранность не ниже 2 из 6'};
 if(a.bond<57||b.bond<57)return {reliability,ready:false,reason:'Нужна связь с командой 57 у обоих'};
 if(g.m.superUsed[a.id]||g.m.superUsed[b.id])return {reliability,ready:false,reason:'Один из игроков уже использовал приём'};
 if(a.energy-a.spent<24||b.energy-b.spent<24)return {reliability,ready:false,reason:'Нужно 24 энергии у каждого'};
 const metres=dist(a,b);if(metres<4||metres>20)return {reliability,ready:false,reason:'Дистанция для связки: от 4 до 20 м'};
 return {reliability,ready:true,reason:''};
}
function developLink(m,a,b){
 const k=F.pairKey(a.id,b.id);m.links??={};const before=m.links[k]??0,after=m.links[k]=Math.min(6,before+1);
 return after>before?[before,after]:null;
}
const ordinaryPasses=new Set(['pass','loft','through','cross']);
function justReceived(g,a){
 return g.afterPassRules===1&&!g.restart&&g.afterPass?.serial===g.serial&&g.afterPass.receiver===a.id&&own(g)?.id===a.id;
}
function yardFinishReady(g,p){
 const last=g.timeline?.at(-1);
 return g.m.storyFixture==='yard'&&g.phase==='choose'&&!g.yardFinishUsed&&['P10','P06'].includes(g.yardFinish)&&
  p.id==='P09'&&p.team===0&&justReceived(g,p)&&last?.event===g.serial-1&&last.actorId===g.yardFinish&&
  last.completedPass?.to===p.id&&['pass','through'].includes(last.completedPass.move);
}
function yardReadPenalty(g,a,b){
 if(![1,2,3].includes(g.yardPatternRules)||g.m.storyFixture!=='yard'||g.restart||a.team!==0||b.team!==0||a.id===b.id||
    !Array.isArray(g.timeline)||g.timeline.length<2)return 0;
 const matches=turn=>turn?.completedPass?.move==='pass'&&
  (turn.actorId===a.id&&turn.completedPass.to===b.id||turn.actorId===b.id&&turn.completedPass.to===a.id);
 return g.timeline.slice(-2).every(matches)?0.08:0;
}
function passWeatherRoll(g){
 return g.groundRoll===1?Math.sqrt(F.weather['солнце'].roll/(F.weather[g.m.weather]?.roll??F.weather['солнце'].roll)):1;
}
function leadPoint(g,a,b,roll){
 return {x:clamp(b.x+dir(g.m,a)*5.5*roll,1.3,103.7),y:b.y};
}
function passing(g,a,b){
 const m=g.m,style=Plans.read(m.playStyle),enemies=side(m,1),foe=near(a,enemies),metres=dist(a,b),forward=(b.x-a.x)*dir(m,a);
 const crowded=enemies.filter(x=>dist(x,b)<5).length;
 // Rolling ground balls travel farther on wet grass and stop earlier in snow.
 const weatherRoll=passWeatherRoll(g);
 // The match ball changes rolling lead distance, not the player's skills or the ordinary short pass.
 const roll=weatherRoll*F.yardBallRoll(matchYardBall(g));
 const route=blockOn(a,b,enemies),q=leadPoint(g,a,b,roll);const late=blockOn(a,q,enemies);
 const flag=Ref.offside(g.m.ball,b,enemies,dir(m,a),g.restart?.kind||'');
 const command=(id,label,p, extra={})=>({id,label,p,to:b.id,offside:flag,...extra});
 const restart=g.restart?.kind, drift=windFlight(g,a,b),airRoute=drift?blockOn(a,drift.landing,enemies):route;
 if(boundary.has(restart)){
  const score=(risk,bias,blocks=route)=>prob(.65*ef(g,a,'pass')+.35*ef(g,b,'hold')-ef(g,foe,'tackle')+bias-metres*risk-blocks*6-crowded*6);
  const choices=[];
  if(metres<=(restart==='throwin'?24:restart==='corner'?22:30))choices.push(command('restart-short',({throwin:'Вбросить в ноги',corner:'Разыграть коротко',goalkick:'Пас защитнику'})[restart],score(.54,43-(g.weatherFair===1?passWeather(m.weather,a,b,false):0))));
  if(restart!=='throwin'&&metres>=10&&metres<=limits[restart])choices.push(command('restart-long',restart==='corner'?'Навес на игрока':'Длинный удар от ворот',score(.37,29-passWeather(m.weather,a,b,true),airRoute),drift?{...drift,blocks:airRoute}:{}));
  return {id:b.id,metres,forward,crowded,route,offside:false,options:choices};
 }
 const passScore=.62*ef(g,a,'pass')+.21*ef(g,a,'hold')+.17*ef(g,b,'hold')-ef(g,foe,'tackle')+24+style.pass-metres*.56-route*12-crowded*6-passWeather(m.weather,a,b,false);
 const basePass=prob(passScore);
 const pressure=Boolean(foe&&dist(a,foe)<5);
 const focused=!restart&&!flag&&route===0&&crowded===0&&F.condition(a,m.weather).focus>=75;
 const steady=a.focusMove&&focused&&!pressure;
 const focusCurve=g.focusCurve===1,focusShift=focusCurve?3:0,pressureShift=focusCurve?5:0;
 const legacyFirst=steady?clamp(basePass+.03,.04,.96):basePass;
 const firstFocus=steady&&focusCurve?prob(passScore+focusShift):legacyFirst;
 const pressured=a.focusTwo&&focused&&pressure;
 const linked=a.focusThree&&focused&&justReceived(g,a);
 const chance=linked?prob(passScore+7):pressured?(focusCurve?prob(passScore+pressureShift):clamp(basePass+.05,.04,.96)):firstFocus;
 const readSpot={x:a.x+(b.x-a.x)*.53,y:a.y+(b.y-a.y)*.53};
 const reader=g.yardPatternRules>=2?near(readSpot,enemies.filter(e=>e.role!=='GK'&&dist(e,readSpot)<=4)):null;
 const readPenalty=flag||g.yardPatternRules>=2&&!reader?0:Math.min(yardReadPenalty(g,a,b),Math.max(0,chance-.04));
 const pass=metres<=31?command('pass','Пас в ноги',chance-readPenalty,{blocks:route,...(readPenalty>0?{patternPenalty:readPenalty,...(reader?{patternReader:reader.id}:{})}:{}),focusBonus:pressured||linked?0:chance-basePass,
  ...(linked&&chance>basePass?{linkFocusBonus:chance-basePass}:pressured&&chance>basePass?{pressureFocusBonus:chance-basePass}:{}),
  ...((focusCurve||linked)&&chance>basePass?{focusScoreBonus:linked?7:pressured?pressureShift:focusShift}:{})}):null;
 const loft=metres>12&&metres<=64?command('loft','Длинный пас',prob(.70*ef(g,a,'pass')+.17*ef(g,a,'hold')+.13*ef(g,b,'hold')-ef(g,foe,'tackle')+16+style.long-metres*.30-airRoute*4-crowded*9-passWeather(m.weather,a,b,true)),{blocks:airRoute,...drift}):null;
 const throughScore=forward>=3&&metres<46&&Math.abs(q.x-b.x)>2 ? .60*ef(g,a,'pass')+.24*ef(g,b,'pace')+.16*ef(g,b,'hold')-ef(g,foe,'tackle')+17+style.lead-metres*.45-late*10-crowded*4-passWeather(m.weather,a,b,false):null;
 const throughBase=throughScore===null?null:prob(throughScore);
 const freePath=throughBase!==null&&!restart&&!flag&&late===0&&crowded===0&&!enemies.some(e=>dist(e,q)<5);
 const linkedExperience=freePath&&g.experienceThreeRules===1&&a.experienceThree&&justReceived(g,a);
 const experienceK=freePath?(linkedExperience?10:pressure?(g.experienceTwoRules===1&&a.experienceTwo?8:0):(a.experienceMove?6:0)):0;
 const useScore=g.experienceCurve===1||experienceK>=8;
 const improved=experienceK?(useScore?prob(throughScore+experienceK):clamp(throughBase+.06,.04,.96)):throughBase;
 // A defender nearby can hunt the familiar pass, but cannot also occupy a different lane.
 const bypass=reader&&readPenalty>0&&freePath&&!blockersOn(a,q,[readSpot]).length;
 const throughChance=bypass?Math.min(.96,improved+.08):improved;
 const through=improved===null?null:command('through','Пас на ход',throughChance,{landing:q,blocks:late,...(throughChance>improved?{patternBypass:throughChance-improved}:{}),...(improved>throughBase?
   {...(linkedExperience?{linkExperienceBonus:improved-throughBase}:experienceK===8?{pressureExperienceBonus:improved-throughBase}:{experienceBonus:improved-throughBase}),...(useScore?{experienceScoreBonus:experienceK}:{})}:{})});
 const special=!m.superUsed[a.id]&&a.energy-a.spent>=24;
 const split=through&&special&&a.role==='MF'?command('split','Пас вразрез',clamp(throughBase+.16,.04,.96),{landing:q,blocks:late,super:true}):null;
 const open=clamp(b.x+dir(m,a)*8.5*roll,1.3,103.7),ahead=dir(m,a)*(open-b.x),routeDeep={x:open,y:b.y};
 const deepBlocks=blockOn(a,routeDeep,enemies);
 const space=through&&a.role==='MF'&&a.spacePass&&!restart&&!m.superUsed[a.id]&&a.energy-a.spent>=28&&g.target===b.id&&ahead>=4?
   command('spacepass',F.spacePassName,prob(.66*ef(g,a,'pass')+.20*ef(g,b,'pace')+.14*ef(g,b,'hold')-ef(g,foe,'tackle')+37+style.lead-metres*.56-deepBlocks*6-crowded*8-passWeather(m.weather,a,b,false)),{landing:routeDeep,blocks:deepBlocks,super:true,superCost:20}):null;
 const orbit=loft&&special&&a.role==='MF'&&a.orbit&&!restart&&!flag&&g.target===b.id&&metres>=26&&metres<=48&&Math.abs(a.y-b.y)>=24&&airRoute===0&&crowded===0?
  command('orbit',F.orbitName,clamp(loft.p+.04,.04,.96),{blocks:airRoute,...drift,super:true,superCost:9}):null;
 const gx=attackX(m,a), onFlank=Math.min(a.y,68-a.y)<=14&&Math.abs(a.x-gx)<=32;
 const inBox=Math.abs(b.x-gx)<=16.5&&Math.abs(b.y-34)<=18&&b.role!=='GK';
 const cross=onFlank&&inBox&&!restart&&g.target===b.id&&metres>=10&&metres<=48?
   command('cross','Навес с фланга',prob(.62*ef(g,a,'pass')+.26*ef(g,b,'hold')+.12*ef(g,b,'shot')-ef(g,foe,'tackle')+32+(style.cross??0)-metres*.43-airRoute*5-crowded*8-passWeather(m.weather,a,b,true)),{air:true,blocks:airRoute,...drift}):null;
 const chemistry=pair(g,a,b), d=dir(m,a);
 const landing=point(a,a.x+8*d,a.y+(a.y<=b.y?-1:1)*3,8.5);
 const lane2=blockOn(b,landing,enemies), marker=near(landing,enemies);
 const p1=pass?clamp(legacyFirst+.13,.04,.96):0;
 const p2=prob(.68*ef(g,b,'pass')+.32*ef(g,a,'hold')-ef(g,marker,'tackle')+40+chemistry.reliability-metres*.43-lane2*12);
 const returnFlag=Ref.offside(b,landing,enemies,d);
 const resonance=chemistry.ready&&g.target===b.id&&Math.abs(landing.x-a.x)>3?
  command('resonance','Двойной резонанс',p1*p2,{super:true,combo:true,p1,p2,landing,returnFlag}):null;
 if(chemistry.ready&&!resonance){chemistry.ready=false;chemistry.reason=g.target===b.id?'Впереди нет места для забегания':'Сначала явно выбери партнёра';}
 return {id:b.id,metres,forward,crowded,route,offside:flag,chemistry,options:[pass,loft,through,cross,split,space,orbit,resonance].filter(Boolean)}
}
function receivers(g){
 if(g.phase!=='choose'||own(g)?.team!==0)return [];
 const a=active(g);return side(g.m,0).filter(p=>p.id!==a.id).map(b=>passing(g,a,b)).sort((a,b)=>a.metres-b.metres)
}
function receiverChoices(g,nearby=null,openOnly=false,order='distance'){
 const carrier=order==='goal'?active(g):null,goal=carrier?{x:attackX(g.m,carrier),y:34}:null;
 const result=receivers(g).filter(r=>!nearby||nearby.includes(r.id)).map(r=>{
  const choices=r.options.filter(o=>!o.combo&&canAffordAction(g,o));
  const usable=choices.filter(o=>!o.offside&&!o.returnFlag);
  const direct=usable.filter(o=>(o.blocks??r.route)===0),shown=openOnly?direct:usable;
  const preferred=shown.find(o=>o.id==='pass')??shown.find(o=>o.id==='loft')??shown[0]??choices[0];
  const b=goal?get(g.m,r.id):null;
  const gap=op=>dist(op.landing??b,goal);
  const advanced=b?shown.reduce((top,op)=>!top||gap(op)<gap(top)-1e-8||Math.abs(gap(op)-gap(top))<=1e-8&&op.p>top.p?op:top,null):null;
  const best=order==='chance'?shown.reduce((top,op)=>!top||op.p>top.p?op:top,null)??preferred:advanced??preferred;
  const open=direct.length>0;
  return {...r,best,open,reason:best?null:r.options.length?'energy':'range',...(order==='goal'?{goalMetres:advanced?gap(advanced):null}:{})};
 }).filter(r=>!openOnly||r.open);
 if(order==='chance'){
  const odds=r=>r.best&&!r.best.offside&&!r.best.returnFlag?r.best.p:-1;
  result.sort((a,b)=>odds(b)-odds(a)||a.metres-b.metres);
 }
 if(order==='goal'){
  result.sort((a,b)=>(a.goalMetres??Infinity)-(b.goalMetres??Infinity)||a.metres-b.metres);
 }
 return result;
}
function stageYardPartner(g,id){
 // A first-derby starting position only. Do not move the formation anchor,
 // change a move already chosen, or alter an existing saved match.
 if(g?.m?.storyFixture!=='yard'||!g.m.tutorial||g.round!==0||g.serial!==1||g.phase!=='choose'||g.target||!id)return false;
 const a=active(g),b=get(g.m,id);
 if(!a||own(g)?.id!==a.id||a.team!==0||!b||b===a||b.team!==0||b.sentOff||b.role==='GK')return false;
 const original=receiverChoices(g,[id])[0]?.best;
 if(original?.id==='pass'&&!original.offside&&!original.returnFlag)return false;
 const before={x:b.x,y:b.y}, way=dir(g.m,a), sideY=b.y<=a.y?-1:1;
 for(const [back,lane] of [[10,12],[13,8],[9,-12]]){
  const pos={x:a.x-back*way,y:a.y+lane*sideY};
  if(pos.x<2||pos.x>103||pos.y<2||pos.y>66||g.m.players.some(p=>p!==b&&!p.sentOff&&dist(p,pos)<3))continue;
  Object.assign(b,pos);
  const pass=receiverChoices(g,[id])[0]?.best;
  if(pass?.id==='pass'&&!pass.offside&&!pass.returnFlag&&pass.p>=(original?.p??0))return true;
 }
 Object.assign(b,before);return false;
}
function suggestYardPartner(g,id){
 if(g?.m?.storyFixture!=='yard'||g.round!==0||g.serial!==1||g.phase!=='choose'||g.target||!id)return false;
 const pick=receiverChoices(g,[id])[0]?.best;
 return !!pick&&!pick.offside&&!pick.returnFlag&&target(g,id);
}
function passingGuide(g){
 if(g.phase!=='choose'||own(g)?.team!==0||!g.target)return null;
 const m=g.m,a=active(g),b=get(m,g.target);if(!b||b.sentOff||b.team!==0)return null;
 const line=Ref.offsideLine(m.ball,side(m,1),dir(m,a),g.restart?.kind||'');
 return line===null?null:{line,target:b.id,offside:(b.x-line)*dir(m,a)>1e-7};
}
function yardOutletPassChance(g){
 if(g.phase!=='choose'||g.m.storyFixture!=='yard'||own(g)?.id!=='P09'||!['P10','P06'].includes(g.yardOutlet))return null;
 const receiver=receivers(g).find(r=>r.id===g.yardOutlet);
 const pass=receiver?.options.find(x=>x.id==='pass'&&!x.offside&&!x.returnFlag&&canAffordAction(g,x));
 return Number.isFinite(pass?.p)&&pass.p>=0&&pass.p<=1?Math.round(pass.p*100):null;
}
function yardOpenedReceiver(g){
 const row=g.timeline?.at(-1),q=row?.yardOpening,id=q?.id;
 if(!g.yardOutletUsed||g.restart||g.serial!==row?.event+1||row.actorId!=='P09'||row.our?.label!=='Удержать мяч'||
    id!==g.yardOutlet||g.target&&g.target!==id||yardOutletPassChance(g)===null)return null;
 const mate=get(g.m,id);
 if(!mate||Math.hypot(mate.x-q.to?.x,mate.y-q.to?.y)>.001||!Number.isFinite(q.to?.x)||!Number.isFinite(q.to.y))return null;
 return {id,x:mate.x,y:mate.y};
}
function availableReceiver(g){
 const r=receivers(g), explicit=g.target;
 if(explicit)return r.find(t=>t.id===explicit&&t.options.length)??null;
 // Only suggest the trained teammate; targeting someone else always wins.
 if(g.m.storyFixture==='yard'&&g.round<=1&&own(g)?.id==='P09'&&['P10','P06'].includes(g.yardOutlet)){
  const trained=r.find(q=>q.id===g.yardOutlet&&q.options.some(o=>o.id==='pass'&&!o.offside&&!o.returnFlag&&canAffordAction(g,o)));
  if(trained)return trained;
 }
 return r.filter(x=>x.options.length).sort((a,b)=>(a.metres-.64*a.forward)-(b.metres-.64*b.forward))[0]??null
}
function directPassLane(g){
 if(g.phase!=='choose'||own(g)?.team!==0||!g.target)return null;
 const a=active(g),receiver=F.get(g.m,g.target);
 if(!receiver||receiver===a||receiver.team!==0||receiver.sentOff)return null;
 const r=passing(g,a,receiver);
 const low=r.options.find(x=>x.id==='pass'&&!x.offside&&canAffordAction(g,x)),read=low?.patternPenalty;
 const lead=r.options.find(x=>x.id==='through'&&!x.offside&&canAffordAction(g,x));
 const bypass=lead?.patternBypass>0?lead:null;
 const ballRoute=['repair','buy'].includes(matchYardBall(g))&&lead&&!bypass?lead:null;
 return {offside:r.offside,from:{x:a.x,y:a.y},to:{x:receiver.x,y:receiver.y},
  ...(read>0?{read:{penalty:read,spot:{x:a.x+(receiver.x-a.x)*.53,y:a.y+(receiver.y-a.y)*.53}}}:{}),
  ...(bypass?{bypass:{landing:{...bypass.landing},bonus:bypass.patternBypass}}:{}),
  ...(ballRoute?{ballRoute:{landing:{...ballRoute.landing},ordinary:leadPoint(g,a,receiver,passWeatherRoll(g)),covered:ballRoute.blocks>0,...(g.m.storyFixture==='yard-duo'?{key:matchYardBall(g)}:{})}}:{}),
  blockers:blockersOn(a,receiver,side(g.m,1)).map(x=>({id:x.id,name:x.name,x:x.x,y:x.y}))};
}
const openPassFilter=g=>g?.openPassFilter===true;
function setOpenPassFilter(g,open){
 if(g.phase!=='choose'||own(g)?.team!==0||g.restart?.kind==='pen'||typeof open!=='boolean'||openPassFilter(g)===open)return false;
 g.openPassFilter=open;return true;
}
function windPreview(g,options=opts(g)){
 if(!g.target)return null;
 const o=options.find(q=>q.to===g.target&&q.windDrift&&!q.offside&&!q.tired);
 const b=o&&get(g.m,o.to);
 return b?{from:{x:b.x,y:b.y},landing:{...o.landing},metres:Math.abs(o.windDrift)}:null;
}
function receivingPreview(g){
 if(!g.target||g.restart)return null;
 const r=availableReceiver(g);if(!r||r.offside)return null;
 const option=r.options.find(x=>x.id==='through');
 if(!option?.landing||!canAffordAction(g,option))return null;
 const to=get(g.m,r.id);
 return {id:to.id,name:to.name,from:{x:to.x,y:to.y},landing:{...option.landing},metres:dist(to,option.landing)};
}
function opts(g){
 if(g.phase!=='choose')return [];
 const m=g.m,style=Plans.read(m.playStyle),a=active(g),o=own(g),at=o.team===0, x=attackX(m,a),goal={x,y:34};
 const enemies=side(m,1),foe=at?near(a,enemies):o;
 const receiver=at?availableReceiver(g):null;
 const list=[],add=(id,label,p,meta={})=>list.push({id,label,p,...meta});
 const special=!m.superUsed[a.id]&&a.energy-a.spent>=24;
 if(g.restart?.kind==='pen'){
  const shooter=o,goalie=keeper(m,1-o.team);
  const base=prob(.75*ef(g,shooter,'shot')+.17*shooter.conf-.57*ef(g,goalie,'save')+1+(F.composure(shooter)-F.composure(goalie))*.4),p=(clamp(base-.23,.06,.97)+2*clamp(base+.13,.06,.97))/3;
  return ['left','mid','right'].map((lane,i)=>({id:'pen-'+lane,label:o.team===0?['Пробить влево','Пробить по центру','Пробить вправо'][i]:['Прыгнуть влево','Остаться в центре','Прыгнуть вправо'][i],p:o.team===0?p:1-p,pen:true,lane:i,penBase:base}));
 }
 if(g.restart){
  if(!at)return boundary.has(g.restart.kind)?[
   {id:'read-short',label:'Накрыть короткий розыгрыш',p:1},
   {id:'read-long',label:'Прикрыть дальнюю передачу',p:1}
  ]:[{id:'resumeAway',label:'Розыгрыш соперника',p:1}];
  if(g.restart.kind==='free'&&dist(a,goal)<=34){
   const goalie=keeper(m,1),goals=[a.y<34?31.6:36.4,a.y<34?36.4:31.6];
   goals.forEach((y,i)=>{
    const aim={x,y},d=dist(a,aim),wall=shotScreen(g,a,aim,enemies);
    const hit=prob(.79*ef(g,a,'shot')+.16*ef(g,a,'hold')+.05*a.focus-15-d*.82-i*4-(m.weather==='ветер'?4:0)-fogShot(g,d));
    const block=wall.defender?prob(3+wall.count*7-.33*ef(g,a,'shot')-i*3):0;
    const save=prob(.67*ef(g,goalie,'save')-.73*ef(g,a,'shot')+d*.3-Math.abs(goalie.y-y)*1.5-i*3-11);
    add(i?'free-far':'free-near',i?'Пробить в дальний угол':'Пробить в ближний угол',hit*(1-block)*(1-save),{parts:[hit,block,save],goalY:y,blocker:wall.defender?.id,screenCount:wall.count});
   });
  }
  if(receiver)list.push(...receiver.options);
  if(boundary.has(g.restart.kind))return list;
  const nearest=near(o,side(m,0).filter(z=>z.id!==o.id&&dist(z,o)>3));
  if(nearest)add('shortStart','Разыграть с ближайшим',.95,{to:nearest.id,offside:Ref.offside(m.ball,nearest,enemies,dir(m,o),g.restart.kind)});
  return list;
 }
 if(at){
  const dst=g.plan??point(a,a.x+dir(m,a)*10,34+(a.y-34)*.6,speed(g,a));
  const contact=enemies.filter(p=>Math.min(dist(dst,p),dist(a,p))<7);
  const controlCurve=g.controlCurve===1;
  const dribbleScore=contact.length ? .56*ef(g,a,'dribble')+.25*ef(g,a,'pace')+.19*ef(g,a,'hold')-ef(g,foe,'tackle')+13-contact.length*5-(m.weather==='дождь'?4:0):null;
  const pd=dribbleScore===null?1:prob(dribbleScore);
  const clearDribble=contact.length&&dist(a,dst)>=3&&!blockOn(a,dst,enemies)&&!contact.some(e=>dist(e,dst)<5);
  const closeAtStart=contact.some(e=>dist(e,a)<5);
  const balanceK=clearDribble?(closeAtStart?(g.balanceTwoRules===1&&a.balanceTwo?9:0):(a.balanceMove?7:0)):0;
  const balanceCurve=controlCurve||balanceK===9;
  const controlled=balanceK?(balanceCurve?prob(dribbleScore+balanceK):clamp(pd+.07,.04,.96)):pd;
  add('run',contact.length?'Обводка':'Продвинуться',controlled,{dst,d:dist(a,dst),...(controlled>pd?
   {...(balanceK===9?{pressureBalanceBonus:controlled-pd}:{balanceBonus:controlled-pd}),...(balanceCurve?{controlScoreBonus:balanceK}:{})}:{})});
  if(special&&(a.sprintMove||a.rocket)&&['FW','MF'].includes(a.role)&&!contact.length){
   const dx=dst.x-a.x,dy=dst.y-a.y,d=Math.hypot(dx,dy);
   if(d>=3&&dx*dir(m,a)>2){
    const extension=extra=>point(a,dst.x+dx/d*extra,dst.y+dy/d*extra,speed(g,a)+extra);
    const clear=x=>dist(a,x)-d>=2&&!blockOn(a,x,enemies)&&!enemies.some(e=>dist(e,x)<5);
    const sprint=extension(6),rocket=extension(3);
    if(a.sprintMove&&clear(sprint))
     add('sprintburst',F.sprintMoveName,prob(ef(g,a,'pace')*.52+31),{dst:sprint,super:true,superCost:15,d:dist(a,sprint)});
    if(a.rocket&&clear(rocket))
     add('rocket',F.rocketName,prob(ef(g,a,'pace')*.52+28),{dst:rocket,super:true,superCost:8,d:dist(a,rocket)});
   }
  }
  if(special&&a.role==='FW'&&contact.length)add('ghost','Призрачная обводка',prob(ef(g,a,'dribble')-ef(g,foe,'tackle')+24-contact.length*3),{dst,super:true,d:dist(a,dst)});
  if(special&&a.role==='FW'&&a.vortex&&g.plan&&contact.length===1&&contact[0].role!=='GK'){
   const marker=contact[0], dx=(dst.x-a.x)*dir(m,a),dy=dst.y-a.y,mdy=marker.y-a.y;
   if(dx>=2&&Math.abs(dy)>=3.5&&dy*mdy<=0&&dist(a,marker)<=7&&dist(dst,marker)>=4&&!blockOn(a,dst,enemies)){
    const chance=prob(.70*ef(g,a,'dribble')+.30*ef(g,a,'hold')-ef(g,marker,'tackle')+17-(m.weather==='дождь'?4:0));
    add('vortex',F.vortexName,chance,{dst,d:dist(a,dst),super:true,superCost:9});
   }
  }
  if(receiver)list.push(...receiver.options);
  if(shotDistance(m,a,goal)<=openPlayShotRange){
   const wall=shotScreen(g,a,goal,enemies), screen={blocker:wall.defender?.id,screenCount:wall.count};
   const shot=(addK,targetK=0)=>{const d=shotDistance(m,a,goal);const hit=prob(ef(g,a,'shot')*.75+ef(g,a,'hold')*.14+a.focus*.11-34-d*.85-Math.abs(a.y-34)*.25+addK+targetK-fogShot(g,d));
    const block=wall.defender?prob(ef(g,wall.defender,'tackle')-ef(g,a,'shot')-14+Math.min(3,wall.count-1)*7):0;
    const save=prob(ef(g,keeper(m,1),'save')*.74-ef(g,a,'shot')*.8+d*.25-14-addK);
    return [hit*(1-block)*(1-save),[hit,block,save]]};
   const [base,parts]=shot(0),remaining=a.energy-a.spent;
   const pressure=enemies.some(e=>e.role!=='GK'&&dist(e,a)<5);
   const determined=a.mot>=80&&remaining>=20&&remaining<=45;
   const linkedWill=g.willThreeRules===1&&a.willThree&&justReceived(g,a);
   const boost=linkedWill?8:determined?(pressure?(a.willTwo ? 6 : 0):(a.willMove&&parts[1]===0 ? 4 : 0)):0;
   const useScore=g.willCurve===1||linkedWill;
   const bonus=boost?(useScore?shot(0,boost)[1][0]-parts[0]:Math.min(boost/100,.96-parts[0])):0;
   parts[0]+=bonus;
   const finish=yardFinishReady(g,a)?Math.max(0,shot(0,(useScore?boost:0)+6)[1][0]-shot(0,useScore?boost:0)[1][0]):0;
   const yardFinishBonus=Math.max(0,Math.min(finish,.96-parts[0]));
   parts[0]+=yardFinishBonus;
   const will=bonus>0?{...(linkedWill?{linkWillBonus:bonus}:pressure?{pressureWillBonus:bonus}:{willBonus:bonus}),...(useScore?{willScoreBonus:boost}:{})}:{};
   const lane=shotAimValue(g),aimed=lane==='near'||lane==='far',extra=yardFinishBonus>0?{yardFinishBonus}:{};
   if(aimed){
    const nearSide=a.y<34?-1:a.y>34?1:dir(m,a),y=34+2.3*nearSide*(lane==='near'?1:-1);
    const target={x:goal.x,y},wall=shotScreen(g,a,target,enemies),k=keeper(m,1),d=dist(a,target);
    const precision=prob(ef(g,a,'shot')*.75+ef(g,a,'hold')*.14+a.focus*.11-34-d*.85-Math.abs(a.y-y)*.25-4-fogShot(g,d));
    const hit=clamp(precision+bonus+yardFinishBonus,.04,.96);
    const block=wall.defender?prob(ef(g,wall.defender,'tackle')-ef(g,a,'shot')-14+Math.min(3,wall.count-1)*7):0;
    const save=prob(ef(g,k,'save')*.74-ef(g,a,'shot')*.8+d*.25-14+(Math.abs(k.y-34)-Math.abs(k.y-y))*7);
    add('shot',lane==='near'?'Удар в ближний угол':'Удар в дальний угол',hit*(1-block)*(1-save),{parts:[hit,block,save],blocker:wall.defender?.id,screenCount:wall.count,goalY:y,aimLane:lane,...will,...extra});
   }else add('shot','Удар',bonus||yardFinishBonus?parts[0]*(1-parts[1])*(1-parts[2]):base,{parts,...screen,...will,...extra});
   if(special&&a.role==='FW'){const [r,b]=shot(13);add('dragon','Удар дракона',r,{parts:b,...screen,super:true});
    const defenders=enemies.filter(e=>e.role!=='GK');
    if(a.comet&&dist(a,goal)<=24&&!defenders.some(e=>dist(a,e)<4)&&!blockOn(a,goal,defenders)){
     const [q,h]=shot(4);add('comet',F.cometName,q,{parts:h,...screen,super:true,superCost:9});
    }
    if(a.thunder&&dist(a,goal)>24&&dist(a,goal)<=34&&!defenders.some(e=>dist(a,e)<4)&&!blockOn(a,goal,defenders)){
     const [q,h]=shot(5);add('thunder',F.thunderName,q,{parts:h,...screen,super:true,superCost:10});
    }
    const goalie=keeper(m,1);
    if(a.phoenix&&dist(a,goal)>=16&&dist(a,goal)<=29&&Math.abs(goalie.y-34)>=3&&!defenders.some(e=>dist(a,e)<4)){
     const aimed={x:goal.x,y:goalie.y>34?31:37},wall=shotScreen(g,a,aimed,enemies);
     if(!wall.count){
      const [,base]=shot(6),hit=base[0],save=clamp(base[2]-Math.min(.10,Math.abs(goalie.y-34)*.015),.04,.96);
      add('phoenix',F.phoenixName,hit*(1-save),{parts:[hit,0,save],goalY:aimed.y,screenCount:0,super:true,superCost:11});
     }
    }
   }
  }
  if(g.air?.receiver===a.id&&g.air.serial===g.serial&&dist(a,goal)<=24){
   const d=dist(a,goal),hit=prob(.70*ef(g,a,'shot')+.30*ef(g,a,'hold')-12-d*.9-Math.abs(a.y-34)*.38);
   const wall=shotScreen(g,a,goal,enemies);
   const block=wall.defender?prob(ef(g,wall.defender,'tackle')-ef(g,a,'hold')+wall.count*5-17):0;
   const save=prob(.65*ef(g,keeper(m,1),'save')-.70*ef(g,a,'shot')+d*.35-16);
   add('header','Удар головой',hit*(1-block)*(1-save),{parts:[hit,block,save],blocker:wall.defender?.id,screenCount:wall.count});
  }
  const holdScore=ef(g,a,'hold')-ef(g,foe,'tackle')+21+style.hold;
  const hold=prob(holdScore);
  const pressed=enemies.some(e=>dist(e,a)<5);
  const linkedRhythm=g.rhythmThreeRules===1&&a.rhythmThree&&justReceived(g,a);
  const rhythmK=linkedRhythm?9:g.cleanPassRun!==2?0:pressed?(g.rhythmTwoRules===1&&a.rhythmTwo?7:0):(a.rhythmMove?5:0);
  const curved=controlCurve||rhythmK>=7;
  const boosted=rhythmK?(curved?prob(holdScore+rhythmK):clamp(hold+.05,.04,.96)):hold;
  const mate=m.storyFixture==='yard'&&!g.restart&&!g.yardOutletUsed&&a.id==='P09'&&['P10','P06'].includes(g.yardOutlet)?F.get(m,g.yardOutlet):null;
  const lane=mate&&!mate.sentOff&&yardShortOutlet(g,a,mate,Plans.shape(m,mate,a,dir(m,mate),minutes(g)),2.4*(g.weatherFair===1?fieldGrip(g):1),enemies);
  add('hold','Удержать мяч',boosted,{...(boosted>hold?{...(linkedRhythm?{linkRhythmBonus:boosted-hold}:rhythmK===7?{pressureRhythmBonus:boosted-hold}:{rhythmBonus:boosted-hold}),...(curved?{controlScoreBonus:rhythmK}:{})}:{}),...(lane?{yardHoldOutlet:mate.id,yardHoldOutletSpot:{from:{x:mate.x,y:mate.y},to:lane}}:{})});
 }else{
  const dst=g.plan??point(a,o.x,o.y,speed(g,a));
  add('cover','Сместиться',1,{dst,d:dist(a,dst)});
  const read=g.laneReadRules===1?defendLane(g,a,o):null;
  if(read)add('lane-read',read.metroScreen?'Закрыть пас в центре':'Перекрыть пас',1,read);
  if(g.retreatRules===1&&a.role!=='GK'){
   const home=dir(m,a)>0?0:105,dy=clamp(o.y-a.y,-3,3)*.65;
   const safe=point(a,a.x-dir(m,a)*6,a.y+dy,Math.min(6,speed(g,a)));
   const rivals=side(m,1);
   if(Math.abs(safe.x-home)>=2&&Math.abs(a.x-home)-Math.abs(safe.x-home)>=2&&
      !blockOn(a,safe,rivals)&&!rivals.some(p=>dist(p,safe)<2.5))
    add('retreat','Отступить',1,{dst:safe,d:dist(a,safe)});
  }
  const d=dist(a,o);
  if(g.shadowRules===1&&a.role!=='GK'&&d>=4&&d<=14){
   const goal={x:attackX(m,o),y:34},range=dist(o,goal);
   if(range>=6){
    const towardGoal=point(o,goal.x,goal.y,4.5);
    const step=dist(a,towardGoal),crowd=m.players.filter(q=>q.id!==a.id&&!q.sentOff);
    if(step>=1&&step<=speed(g,a)&&!blockOn(a,towardGoal,crowd)&&!crowd.some(q=>dist(q,towardGoal)<2.5))
     add('shadow','Сопровождать соперника',1,{dst:towardGoal,d:step});
   }
  }
  if(d<=8){
   const p=prob(.68*ef(g,a,'tackle')+.32*ef(g,a,'pace')-.58*ef(g,o,'hold')-.42*ef(g,o,'dribble')+14+style.tackle-1.6*d);
   add('tackle','Отбор',p);if(a.role!=='GK'){const t=Ref.tackleContext(a,o,dir(m,o),m.weather);add('slide','Подкат',clamp(p+.13,.04,.96),{foulOnMiss:t.risk,behind:t.behind})}
   if(special&&a.role==='DF'){
    add('wall','Стальной заслон',clamp(p+.18,.04,.96),{super:true});
    const blockers=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
    if(a.granite&&d>=3&&d<=7&&dir(m,a)*(o.x-a.x)>=.8&&!blockOn(a,o,blockers)){
     const landing=point(a,o.x,o.y,d-1);
     add('granite',F.graniteName,clamp(p+.04,.04,.96),{super:true,superCost:9,dst:landing,d});
    }
   }
   if(keeper(m,0)?.id===a.id){const p=prob(ef(g,a,'save')-ef(g,o,'shot')+19-d*1.6);add('save','Поймать мяч',p);if(special&&a.role==='GK')add('hands','Руки титана',clamp(p+.18,.04,.96),{super:true});}
  }
  if(special&&a.role==='GK'&&a.keeperGuard&&keeper(m,0)?.id===a.id&&d>=3&&d<=8){
   const gx=dir(m,a)>0?0:105,inside=q=>Math.abs(q.x-gx)<=16.5&&Math.abs(q.y-34)<=20.16;
   const lane=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
   const outlets=side(m,0).filter(q=>q.role==='DF'&&dist(a,q)>=6&&dist(a,q)<=16&&Math.abs(a.y-q.y)>=5&&
     enemies.every(e=>dist(q,e)>5)&&!blockOn(a,q,[o,...lane.filter(x=>x.id!==q.id)]));
   const outlet=near(a,outlets);
   if(outlet&&inside(a)&&inside(o)&&!blockOn(a,o,lane)){
    const chance=clamp(prob(ef(g,a,'save')-ef(g,o,'shot')+19-d*1.6)+.06,.04,.96);
    add('keeperguard',F.keeperGuardName,chance,{super:true,superCost:11,clearTo:outlet.id});
   }
  }
  if(special&&a.role==='GK'&&a.keeperWings&&keeper(m,0)?.id===a.id&&d>8&&d<=13){
   const gx=dir(m,a)>0?0:105,inside=q=>Math.abs(q.x-gx)<=16.5&&Math.abs(q.y-34)<=20.16;
   const lane=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
   if(inside(a)&&inside(o)&&!blockOn(a,o,lane)){
    add('keeperwings',F.keeperWingsName,prob(ef(g,a,'save')-ef(g,o,'hold')+27-d*1.35),{super:true,superCost:13,dst:{x:o.x,y:o.y},d});
   }
  }
  if(special&&a.role==='DF'&&a.anchor&&d>=5&&d<=12&&Math.abs(o.y-34)<=11&&dir(m,a)*(o.x-a.x)>=.8){
   const lane=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
   const dst={x:clamp(o.x-dir(m,a)*5,.8,104.2),y:o.y};
   const length=dist(a,dst);
   if(length>=.75&&length<=speed(g,a)&&!blockOn(a,dst,lane)&&!lane.some(q=>dist(q,dst)<2.5))
    add('anchor',F.anchorName,1,{super:true,superCost:11,dst,d:length});
  }
  if(special&&a.role==='DF'&&a.shield&&d>=5&&d<=10&&Math.abs(o.x-(dir(m,a)>0?0:105))<=34&&Math.min(o.y,68-o.y)<=10&&dir(m,a)*(o.x-a.x)>=.8){
   const lane=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
   if(!blockOn(a,o,lane)){
    const dst=point(a,o.x,o.y,d-1), chance=prob(.65*ef(g,a,'tackle')+.35*ef(g,a,'hold')-ef(g,o,'dribble')+24-d);
    add('shield',F.shieldName,chance,{super:true,superCost:10,dst});
   }
  }
  if(special&&a.role==='GK'&&a.keeperDome&&keeper(m,0)?.id===a.id){
   const gx=attackX(m,o),post={x:gx,y:34},lane=m.players.filter(q=>q.id!==a.id&&q.id!==o.id&&!q.sentOff);
   if(dist(a,post)<=8&&d>=4&&dist(o,post)<=18&&Math.abs(o.y-34)<=9&&!blockOn(o,post,lane)){
    const dst=point(a,gx+dir(m,a)*4,34+(o.y-34)*.35,3);
    const meta={super:true,superCost:10,dst}, after={...a,...dst,spent:a.spent+actionEnergy(g,meta).actor};
    add('keeperdome',F.keeperDomeName,1,{...meta,against:[replyShotChance(g,o,post,false),replyShotChance(g,o,post,'dome',after)]});
   }
  }
  add('close','Закрыть угол',1,{dst:point(a,o.x+dir(m,o)*4,34+(o.y-34)*.72,speed(g,a)*.75)});
 }
 if(a.energy-a.spent<=12&&a.spent>0)add('recover','Сбавить темп',1,{recover:Math.min(2,a.spent)});
 if(dist(a,o)<=8&&Math.abs(a.x-(dir(m,a)>0?0:105))<=30)
  add('clear-touch','Выбить в аут',at?1:prob(ef(g,a,'tackle')-ef(g,o,'hold')+22-dist(a,o)*2));
 const open=list.map(x=>canAffordAction(g,x)?x:{...x,tired:true});
 if(open.every(x=>x.tired))open.push({id:'cede',label:at?'Отдать инициативу':'Пропустить ход',p:1,free:true});
 return open
}
function movementAlternatives(g,options){
 if(g.phase!=='choose'||g.restart||!g.plan)return [];
 const optsNow=options??opts(g),plain=optsNow.find(o=>o.id==='run');
 if(!plain)return [];
 return optsNow.filter(o=>['rocket','sprintburst'].includes(o.id)&&!o.tired).map(o=>({
  id:o.id,label:o.label,from:{...plain.dst},to:{...o.dst},extra:o.d-plain.d
 }));
}
function anchorPreview(g,options){
 if(g.phase!=='choose'||g.restart||own(g)?.team!==1)return null;
 const op=(options??opts(g)).find(x=>x.id==='anchor'&&!x.tired);
 return op?{from:{x:active(g).x,y:active(g).y},to:{...op.dst},metres:op.d}:null;
}
function attackDistance(g){
 if(g.phase!=='choose'||g.restart)return null;
 const a=active(g),owner=own(g);
 if(!a||owner?.id!==a.id||owner.team!==0)return null;
 const metres=dist(a,{x:attackX(g.m,a),y:34});
 return metres>openPlayShotRange?{metres,needed:metres-openPlayShotRange}:null;
}
function cityAttackApproach(g,choices){
 if(g?.m?.storyCity!==true||g.m?.official!==true||g.round>=5||g.target)return null;
 const reading=attackDistance(g);
 if(!reading)return null;
 const a=active(g),goal={x:attackX(g.m,a),y:34};
 const run=(choices??opts(g)).find(x=>x.id==='run'&&!x.tired&&x.dst);
 const movement=run&&dist(run.dst,goal)+.5<reading.metres?{gain:reading.metres-dist(run.dst,goal),chance:run.p}:null;
 // A ground pass reference must be the same eligible command the recipient gets once selected.
 const links=receivers(g).flatMap(r=>{
  const p=get(g.m,r.id);
  if(!p||g.target===p.id||p.role==='GK')return [];
  const option=r.options.find(x=>x.id==='pass'&&!x.offside&&!x.returnFlag&&(x.blocks??r.route)===0&&canAffordAction(g,x)&&x.p>=.64);
  if(!option)return [];
  const remaining=dist(option.landing??p,goal),gain=reading.metres-remaining;
  return gain>=4?[{id:p.id,name:p.name,number:p.number,gain,chance:option.p,remaining}]:[];
 }).sort((a,b)=>a.remaining-b.remaining||b.chance-a.chance||a.id.localeCompare(b.id));
 return links.length||movement?{distance:reading.metres,needed:reading.needed,movement,target:links[0]??null}:null;
}
function cityApproachReceipt(row){
 const q=row?.approach,range=x=>Number.isFinite(x)&&x>=0&&x<=125;
 if(!q||!['run','pass','through'].includes(q.move)||!range(q.before)||q.before<=openPlayShotRange||
    !(q.afterMove===null||range(q.afterMove))||!(q.afterReply===null||range(q.afterReply)))return null;
 return {...q,withinRange:q.afterReply!==null&&q.afterReply<=openPlayShotRange};
}
function cityApproachMap(row){
 const receipt=cityApproachReceipt(row),map=receipt?.map;
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=105&&p.y>=0&&p.y<=68;
 if(!map||![0,105].includes(map.goalX)||!point(map.start))return null;
 const goal={x:map.goalX,y:34};
 const fits=(p,n)=>n===null?p===null:point(p)&&Math.abs(dist(p,goal)-n)<.001;
 if(!fits(map.start,receipt.before)||!fits(map.move,receipt.afterMove)||!fits(map.reply,receipt.afterReply))return null;
 return {goalX:map.goalX,start:map.start,move:map.move,reply:map.reply};
}
function shotLane(g,id,options=opts(g)){
 if(g.phase!=='choose'||own(g)?.team!==0)return null;
 const o=options.find(q=>q.id===id&&!q.tired&&q.parts);
 if(!o)return null;
 const a=active(g),to={x:attackX(g.m,a),y:o.goalY??34};
 const blockers=blockersOn(a,to,side(g.m,1).filter(x=>x.role!=='GK'));
 const position=q=>({id:q.id,x:q.x,y:q.y});
 return {from:position(a),to,blockers:blockers.map(position),chance:o.p};
}
// Compare the very same shot commands the engine would accept, without changing
// the selected angle, advancing the turn, or rolling the match RNG.
function shotAimChoices(g,options=opts(g)){
 const current=shotAimValue(g),state=shotAimMode(g);
 if(!state||!options.some(x=>x.id==='shot'&&!x.tired))return [];
 return ['near','center','far'].map(id=>{
  const projected=id===current?options:opts({...g,shotAimPick:{serial:g.serial,actor:state.a.id,lane:id}});
  const route=shotLane(g,'shot',projected);
  const published=projected.find(x=>x.id==='shot'&&!x.tired);
  const [,miss,block,save]=explainOption(g,published).outcomes;
  const risks={miss:miss[1],block:block[1],save:save[1]};
  const mainRisk=Object.keys(risks).reduce((a,b)=>risks[b]>risks[a]?b:a);
  return {id,selected:id===current,chance:route.chance,blockers:route.blockers.length,to:route.to,risks,mainRisk};
 });
}
function districtPassComparison(g,o){
 const m=g.m,plan=m.districtTactic;
 if(g.phase!=='choose'||g.restart||m.storyFixture!=='street'||!Plans.districtOptionsFor(m.storyDistrictKey)||!plan||plan.plan!==m.playStyle||
   !Plans.valid(plan.plan)||!Plans.valid(plan.original)||plan.plan===plan.original||!ordinaryPasses.has(o.id)||
   o.offside||o.returnFlag||o.tired||o.to!==g.target)return null;
 const a=active(g),b=get(m,o.to);
 if(!a||!b||a.team!==0||b.team!==0||a.id===b.id||own(g)?.id!==a.id||b.sentOff)return null;
 const quote=passing(g,a,b).options.find(q=>q.id===o.id);
 if(!quote||quote.offside||quote.p!==o.p)return null;
 const baseline=passing({...g,m:{...m,playStyle:plan.original}},a,b).options.find(q=>q.id===o.id);
 if(!baseline||baseline.offside)return null;
 const from=Math.round(baseline.p*100),to=Math.round(quote.p*100);
 return from===to?null:{from,to};
}
function captainPassComparison(g,o){
 const m=g.m,a=active(g),b=o.to?get(m,o.to):null;
 if(g.phase!=='choose'||g.restart||!a||!b||b.team!==0||b.sentOff||a.id===b.id||own(g)?.id!==a.id||
    !yardCaptainBonus(g,a,'pass')||!ordinaryPasses.has(o.id)||o.offside||o.returnFlag||o.tired||g.target!==o.to)return null;
 const compare=state=>passing(state,a,b).options.find(p=>p.id===o.id&&!p.offside&&!p.returnFlag);
 const live=compare(g);
 if(!live||live.p!==o.p)return null;
 const ordinary=compare({...g,m:{...m,yardCaptainCall:null}});
 if(!ordinary)return null;
 const from=Math.round(ordinary.p*100),to=Math.round(live.p*100);
 return to>from?{from,to}:null;
}
function captainDefenceComparison(g,o){
 const skill=o.id==='tackle'||o.id==='slide'?'tackle':o.id==='save'?'save':null;
 const m=g.m,a=active(g);
 if(!skill||g.phase!=='choose'||g.restart||!a||own(g)?.team!==1||o.tired||!yardCaptainBonus(g,a,skill))return null;
 const bare={...g,m:{...m,yardCaptainCall:null}};
 const option=state=>opts(state).find(x=>x.id===o.id&&!x.tired);
 const live=option(g),ordinary=option(bare);
 if(!live||!ordinary||live.p!==o.p)return null;
 const from=Math.round(ordinary.p*100),to=Math.round(live.p*100);
 return to>from?{from,to}:null;
}
function explainOption(g,o){
 const a=active(g),receiver=o.to?get(g.m,o.to):null;
 if(o.id==='lane-read')return {type:'lane-read',to:get(g.m,o.laneTarget).name,metres:o.d,...(o.metroScreen?{metroScreen:true}:{})};
 if(o.id==='retreat'||o.id==='shadow')return {type:o.id,metres:o.d};
 if(o.id==='anchor')return {type:'position',metres:o.d,dribbleBonus:6};
 if(o.id==='keeperguard')return {type:'keeper-outlet',to:get(g.m,o.clearTo).name,chance:o.p};
 if(o.id==='keeperdome')return {type:'guard',normal:o.against[0],dome:o.against[1]};
 if(o.parts){const [hit,block,save]=o.parts;return {type:'shot',screenCount:o.screenCount??0,...(o.yardFinishBonus?{yardFinishBonus:o.yardFinishBonus}:{}),...(o.willBonus?{willBonus:o.willBonus}:{}),...(o.pressureWillBonus?{pressureWillBonus:o.pressureWillBonus}:{}),...(o.linkWillBonus?{linkWillBonus:o.linkWillBonus}:{}),...(o.willScoreBonus?{willScoreBonus:o.willScoreBonus}:{}),outcomes:[
  ['В створ, без блока и сейва',o.p],['Мимо',1-hit],['Блок соперника',hit*block],['Сейв вратаря',hit*(1-block)*save]
 ]};}
 if(o.combo)return {type:'combo',first:o.p1,second:o.p2,offside:o.offside||o.returnFlag,to:receiver?.name??''};
 const planComparison=receiver?districtPassComparison(g,o):null,captainComparison=receiver?captainPassComparison(g,o):null;
 if(receiver)return {type:'pass',...(planComparison?{districtPlan:planComparison}:{}),...(captainComparison?{captainPass:captainComparison}:{}),to:receiver.name,metres:dist(a,receiver),blockers:o.blocks??null,offside:o.offside===true,chance:o.p,focusBonus:o.focusBonus||0, ...(o.focusScoreBonus?{focusScoreBonus:o.focusScoreBonus}:{}), ...(o.pressureFocusBonus?{pressureFocusBonus:o.pressureFocusBonus}:{}), ...(o.linkFocusBonus?{linkFocusBonus:o.linkFocusBonus}:{}), ...(o.experienceBonus?{experienceBonus:o.experienceBonus}:{}), ...(o.linkExperienceBonus?{linkExperienceBonus:o.linkExperienceBonus}:{}),...(o.pressureExperienceBonus?{pressureExperienceBonus:o.pressureExperienceBonus}:{}), ...(o.experienceScoreBonus?{experienceScoreBonus:o.experienceScoreBonus}:{}), ...(o.windDrift?{windDrift:Math.abs(o.windDrift)}:{})};
 const captainDefence=captainDefenceComparison(g,o),captainDetail=captainDefence?{captainDefence}:{};
 if(o.foulOnMiss)return {type:'tackle',chance:o.p,foul:(1-o.p)*o.foulOnMiss,...captainDetail};
 return {type:'plain',chance:o.p,...captainDetail,...(o.rhythmBonus?{rhythmBonus:o.rhythmBonus}:{}),...(o.linkRhythmBonus?{linkRhythmBonus:o.linkRhythmBonus}:{}),...(o.pressureRhythmBonus?{pressureRhythmBonus:o.pressureRhythmBonus}:{}),...(o.balanceBonus?{balanceBonus:o.balanceBonus}:{}),...(o.pressureBalanceBonus?{pressureBalanceBonus:o.pressureBalanceBonus}:{}),...(o.controlScoreBonus?{controlScoreBonus:o.controlScoreBonus}:{})};
}
function learnedAvailability(g,options=opts(g)){
 if(g.phase!=='choose')return [];
 const p=active(g),attack=own(g).team===0;
 const known=[
  {id:'comet',name:F.cometName,known:p.role==='FW'&&p.comet,min:24,when:attack?'Нужны мяч, свободная линия удара и не больше 24 м до ворот.':'Нужен мяч у нашего игрока.'},
  {id:'thunder',name:F.thunderName,known:p.role==='FW'&&p.thunder,min:24,when:attack?'Нужна свободная линия удара, дистанция больше 24 и до 34 м.':'Нужен мяч у нашего игрока.'},
  {id:'phoenix',name:F.phoenixName,known:p.role==='FW'&&p.phoenix,min:24,when:attack?'16–29 м, вратарь смещён, противоположный угол не перекрыт.':'Нужен мяч у нашего игрока.'},
  {id:'vortex',name:F.vortexName,known:p.role==='FW'&&p.vortex,min:24,when:attack?'Выбери диагональ вперёд от одного защитника. Точка выхода должна быть свободна.':'Нужен мяч у нашего игрока.'},
  {id:'granite',name:F.graniteName,known:p.role==='DF'&&p.granite,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная линия 3–7 м и позиция между соперником и своими воротами.'},
  {id:'anchor',name:F.anchorName,known:p.role==='DF'&&p.anchor,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная позиция в центре между соперником и своими воротами, дистанция 5–12 м.'},
  {id:'shield',name:F.shieldName,known:p.role==='DF'&&p.shield,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная линия 5–10 м у боковой в своей трети, защитник со стороны своих ворот.'},
  {id:'keeperwings',name:F.keeperWingsName,known:p.role==='GK'&&p.keeperWings,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная линия 8–13 м внутри своей штрафной.'},
  {id:'keeperdome',name:F.keeperDomeName,known:p.role==='GK'&&p.keeperDome,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная линия прямого удара до 18 м; вратарь не дальше 8 м от центра ворот.'},
  {id:'keeperguard',name:F.keeperGuardName,known:p.role==='GK'&&p.keeperGuard,min:24,when:attack?'Нужен мяч у соперника.':'Нужна свободная линия в штрафной и свободный защитник сбоку.'},
  {id:'rocket',name:F.rocketName,known:['FW','MF'].includes(p.role)&&p.rocket,min:24,when:attack?'Выбери свободную дорожку вперёд, оставив место для ускорения.':'Нужен мяч у нашего игрока.'},
  {id:'sprintburst',name:F.sprintMoveName,known:['FW','MF'].includes(p.role)&&p.sprintMove,min:24,when:attack?'Выбери свободную дорожку вперёд.':'Нужен мяч у нашего игрока.'},
  {id:'orbit',name:F.orbitName,known:p.role==='MF'&&p.orbit,min:24,when:attack?'Выбери свободного игрока поперёк поля на 26–48 м. Передачу не должны перекрывать.':'Нужен мяч у нашего игрока.'},
  {id:'spacepass',name:F.spacePassName,known:p.role==='MF'&&p.spacePass,min:28,when:attack?'Выбери партнёра впереди со свободным местом для забегания.':'Нужен мяч у нашего игрока.'}
 ];
 return known.filter(x=>x.known).map(x=>{
  const option=options.find(o=>o.id===x.id);
  if(option&&!option.tired)return {name:x.name,ready:true,need:null,cost:actionEnergy(g,option).actor};
  const need=g.m.superUsed[p.id]?'Лимит приёмов этого игрока уже использован.':g.restart?'Доступен только в открытой игре.':p.energy-p.spent<x.min?'Нужно не меньше '+x.min+' энергии.':x.when;
  return {name:x.name,ready:false,need,cost:null};
 });
}
function snap(g){const m=g.m,o=own(g);return {p:Object.fromEntries(m.players.filter(p=>!p.sentOff).map(p=>[p.id,{x:p.x,y:p.y,...(p.strain?{strain:true}:{})}])),ball:{x:o.x,y:o.y},owner:o.id,who:m.control,score:[...m.score]}}
function position(p,q){p.x=q.x;p.y=q.y}
function note(g,team,label,result,p=null){const n={team,label,result,p};g.log.unshift(n);if(g.log.length>12)g.log.pop();return n}
function kick(g,team){g.cleanPassRun=0;const m=g.m;for(const p of m.players){p.x=p.hx;p.y=p.hy}const squad=side(m,team).filter(p=>p.role==='FW');const p=squad.find(q=>q.id===m.starter)||squad.find(q=>q.id==='P09')||squad.find(q=>q.slot===8)||squad[0]||side(m,team)[0];p.x=52.5-dir(m,p)*.6;p.y=34;owner(g,p)}
function goal(g,t,scorer){
 g.m.score[t]++;Stats.mark(g.m,scorer,'goals');
 if(t!==0||scorer?.team!==0||scorer.goalMind)return null;
 const effect={};
 for(const [key,increment] of [['happy',5],['mot',4],['conf',6],['focus',2],['stress',-2]]){
  const before=scorer[key];if(!Number.isFinite(before))continue;
  scorer[key]=clamp(before+increment,0,100);effect[key]=scorer[key]-before;
 }
 return scorer.goalMind=effect;
}
function judge(g,kind,team,point,message){
 const m=g.m,candidates=side(m,team),so=boundary.has(kind);
 const k=kind==='goalkick'?keeper(m,team):kind==='pen'?candidates.filter(p=>p.role==='FW').sort((a,b)=>ef(g,b,'shot')-ef(g,a,'shot'))[0]||candidates[0]:
  near(point,candidates.filter(p=>p.role!=='GK'))||candidates[0];
 const spot=so?{...point}:kind==='pen'?{x:dir(m,k)>0?94:11,y:34}:{x:clamp(point.x,.7,104.3),y:clamp(point.y,.7,67.3)};
 position(k,spot);owner(g,k);g.restart={kind,team,point:spot,message};
 if(so){
  const mates=candidates.filter(p=>p.id!==k.id&&p.role!=='GK');
  const sx=dir(m,k),sy=k.y<34?1:-1;
  const short=near(k,mates);
  if(short&&dist(k,short)>(kind==='throwin'?13:20))
   position(short,{x:clamp(k.x+sx*(kind==='corner'?-10:6),2,103),y:clamp(k.y+sy*9,2,66)});
  const settings={corner:{x:k.x-sx*9,y:34},throwin:{x:clamp(k.x+sx*17,2,103),y:clamp(k.y+sy*10,2,66)}};
  const dst=settings[kind];
  if(dst){
   const other=near(dst,mates.filter(x=>x.id!==short?.id));
   if(other&&!mates.some(x=>x.id!==short?.id&&dist(x,dst)<6))position(other,dst);
  }
 }
 return g.restart
}
function ballOut(g,from,to,last){
 const r=Ref.exit(from,to,last,g.m.half===1?0:1);
 if(!r)return null;
 const title=restNames[r.kind],message=title+' · '+(r.team===0?'наш мяч':'мяч соперника');
 judge(g,r.kind,r.team,r.point,message);return message;
}
function awayRestart(g,o,kind,longRead,defender){
 const mates=side(g.m,1).filter(p=>p.id!==o.id&&p.role!=='GK').map(p=>({p,d:dist(o,p)})).filter(z=>z.d<=limits[kind]).sort((a,b)=>a.d-b.d);
 const threshold=kind==='throwin'?13:19;
 const far=mates.filter(x=>x.d>threshold),goLong=mates.length>1&&far.length>0&&rand(g)<.56;
 const t=(goLong?far.at(-1):mates[0])?.p;
 if(!t)return note(g,1,restNames[kind],'мяч не разыгран');
 if(!awaySpend(g,o,2)){owner(g,defender);return note(g,1,restNames[kind],'усталый игрок потерял мяч');}
 const read=longRead===goLong, blocker=dist(defender,t)<dist(defender,o)?t:o;
 position(defender,point(defender,blocker.x,blocker.y,speed(g,defender)*.7));
 const marker=near(t,side(g.m,0)),steal=prob(ef(g,marker,'tackle')-ef(g,t,'hold')-dist(t,marker)*1.7+(read?4:-23)+(g.weatherFair===1?passWeather(g.m.weather,o,t,goLong&&kind!=='throwin'):0));
 const took=rand(g)<steal,landing=goLong&&kind!=='throwin'?windFlight(g,o,t):null;
 if(!took&&landing)position(t,landing.landing);
 owner(g,took?marker:t);
 return note(g,1,restNames[kind],(goLong?'длинная передача':'короткий розыгрыш')+(took?' · наш перехват':' · '+t.name));
}
function foul(g,offender,carrier,reckless){
 const m=g.m,card=m.storyFixture==='yard-duo'?null:Ref.sanction(offender,reckless),pk=Ref.penalty(carrier,dir(m,offender));
 let desc=(pk?'пенальти':'штрафной')+(card?' · '+offender.name+': '+card:'');
 if(m.official&&reckless&&carrier.team===0&&!m.strains?.length){const risk=F.injuryRisk(carrier,m.weather);if(risk&&rand(g)<risk){m.strains=[carrier.id];carrier.strain=true;desc+=' · '+carrier.name+': повреждение';}}
 judge(g,pk?'pen':'free',carrier.team,carrier,desc);
 return desc
}
const shotDistance=(m,a,b)=>dist(a,b)*(m.storyFixture==='yard-duo'?.67:1);
function replyShotChance(g,o,dst,guard,goalie=keeper(g.m,0)){
 const m=g.m, defenders=side(m,0).filter(p=>p.role!=='GK');
 return prob(ef(g,o,'shot')-.72*ef(g,goalie,'save')-shotDistance(m,o,dst)*1.08-Plans.read(m.playStyle).defence-(guard==='dome'?26:guard?21:8)-blockOn(o,dst,defenders)*7-(g.weatherFair===1?fogShot(g,dist(o,dst)):0));
}
function defendingShotChoices(g,options=opts(g)){
 if(g.phase!=='choose'||g.restart)return null;
 const a=active(g),o=own(g),m=g.m;
 if(a?.team!==0||o?.team!==1||!awayCanSpend(g,o,7))return null;
 const goal={x:attackX(m,o),y:34};
 if(shotDistance(m,o,goal)>=24+Plans.response(m,minutes(g)).shoot)return null;
 const choices=options.filter(x=>['cover','close','shadow','retreat'].includes(x.id)&&!x.tired&&x.dst).map(x=>{
  const changed={...a,...x.dst,spent:a.spent+actionEnergy(g,x).actor};
  const view={...g,m:{...m,players:m.players.map(p=>p.id===a.id?changed:p)}};
  return {id:x.id,chance:replyShotChance(view,o,goal,x.id==='close'),to:x.dst};
 });
 return choices.length?{rival:o.name,shooter:{x:o.x,y:o.y},goal,choices}:null;
}
function awayRunTarget(g,o,play){
 return point(o,o.x+dir(g.m,o)*(12+play.burst),clamp(35+(o.y-35)*(.54+(play.width-1)*1.5),4,64),speed(g,o));
}
function awayPassTarget(m,o,others,dst){
 return others.filter(z=>z.id!==o.id&&z.role!=='GK'&&dist(z,o)<30&&dir(m,o)*(z.x-o.x)>4).sort((a,b)=>dist(a,dst)-dist(b,dst))[0];
}
function metroCenterScreen(g,actor,receiver){
 const m=g.m;
 return m.storyCity===true&&m.official===true&&m.cityOpeningPlan==='block'&&m.playStyle==='block'&&m.rivalPlan==='center'&&
  !g.metroScreenUsed&&actor?.team===0&&['DF','MF'].includes(actor.role)&&receiver?.team===1&&Math.abs(receiver.y-34)<=10;
}
function defendLane(g,a,o){
 const m=g.m,play=Plans.response(m,minutes(g)),goal={x:attackX(m,o),y:34};
 if(a.role==='GK'||(shotDistance(m,o,goal)<24+play.shoot&&awayCanSpend(g,o,7))||!awayCanSpend(g,o,2))return null;
 const receiver=awayPassTarget(m,o,side(m,1),awayRunTarget(g,o,play));
 if(!receiver)return null;
 const dx=receiver.x-o.x,dy=receiver.y-o.y,ls=dx*dx+dy*dy;
 const t=clamp(((a.x-o.x)*dx+(a.y-o.y)*dy)/ls,.24,.66);
 const dst={x:o.x+dx*t,y:o.y+dy*t},d=dist(a,dst);
 if(d<1||d>Math.min(7,speed(g,a))||!side(m,0).some(p=>p.role!=='GK'&&dist(p.id===a.id?dst:p,o)<9+play.passRange))return null;
 const crowd=m.players.filter(q=>q.id!==a.id&&!q.sentOff);
 if(blockOn(a,dst,crowd)||crowd.some(q=>dist(q,dst)<2.5))return null;
 return {dst,d,laneTarget:receiver.id,...(metroCenterScreen(g,a,receiver)?{metroScreen:true}:{})};
}
function coverYardReturn(g,actor,completed){
 const previous=g.timeline?.at(-1);
 if(g.yardPatternRules!==3||g.m.storyFixture!=='yard'||completed?.move!=='pass'||
    previous?.actorId!==completed.to||previous.completedPass?.to!==actor.id||previous.completedPass.move!=='pass')return null;
 const receiver=own(g);if(receiver?.id!==completed.to||receiver.team!==0)return null;
 // Reach the return lane instead of closing the receiver. The opponent uses its ordinary movement budget.
 const spot={x:receiver.x+(actor.x-receiver.x)*.53,y:receiver.y+(actor.y-receiver.y)*.53};
 const opponents=side(g.m,1).filter(e=>e.role!=='GK'&&awayCanSpend(g,e,4)&&dist(e,spot)<=speed(g,e)*.72+3);
 const defender=near(spot,opponents);
 if(!defender||!awaySpend(g,defender,4))return null;
 position(defender,point(defender,spot.x,spot.y,speed(g,defender)*.72));
 return {...note(g,1,'Чтение передачи',defender.name+' перекрыл обратный пас вместо прессинга'),covering:defender.id};
}
function reply(g,guard,anchorId=null,laneRead=null){
 const m=g.m,o=own(g),others=side(m,1),home=side(m,0),play=Plans.response(m,minutes(g));
 if(o.team===0){
   const p=near(o,others.filter(x=>x.role!=='GK')),d=dist(o,p);
   if(!awaySpend(g,p,d<9+play.press*.38?4:2))return note(g,1,'Прессинг','защитник сбавил темп');
   position(p,point(p,o.x,o.y,speed(g,p)*(.72+play.press*.018)));
   if(d<9+play.press*.38){
    const k=prob(ef(g,p,'tackle')-ef(g,o,'hold')-6+play.press-d*(guard?2.8:1.75));if(rand(g)<k){owner(g,p);return note(g,1,'Прессинг','перехват',k)}
    if(d<5&&rand(g)<.115)return note(g,1,'Фол соперника',foul(g,p,o,rand(g)<.44),k);
    return note(g,1,'Прессинг','мяч остался у нас',k)
   }return note(g,1,'Прессинг','защитник приблизился')
 }
 const defenders=home.filter(p=>p.role!=='GK'),p=near(o,defenders),dst={x:attackX(m,o),y:34},d=shotDistance(m,o,dst);
 if(d<24+play.shoot&&awayCanSpend(g,o,7)){
   const si=replyShotChance(g,o,dst,guard);awaySpend(g,o,7);
   if(rand(g)<si){goal(g,1);return note(g,1,'Удар соперника','гол',si)}
   const roll=rand(g),goalie=keeper(m,0),edge={x:dst.x===105?106:-1,y:o.y<34?26:42};
   const footBlock=m.storyFixture==='yard-duo'&&goalie.role!=='GK';
   const stopMotion=kind=>({kind:'kick',actor:o.id,contact:{id:goalie.id,point:{x:goalie.x,y:goalie.y},...(footBlock?{kind:'block'}:{kind:'save',saveKind:kind})}});
   if(roll<.52){
    if(roll>=.32&&!footBlock)Stats.mark(m,goalie,'saves');
    const replay=roll>=.32?stopMotion('parry'):null;
    const cause=roll<.32?'мимо':footBlock?goalie.name+' заблокировал удар за лицевую':'отражён за лицевую';
    const to=ballOut(g,o,edge,roll<.32?1:goalie.team),n=note(g,1,'Удар соперника',cause+' · '+to,si);
    return replay&&to?{...n,replay}:n;
   }
   if(!footBlock)Stats.mark(m,goalie,'saves');
   owner(g,goalie);
   return {...note(g,1,'Удар соперника',footBlock?'мяч после блока у игрока: '+goalie.name:'мяч у нашего вратаря',si),replay:stopMotion('catch')};
 }
 if(Math.abs(o.x-(dir(m,o)>0?0:105))<29&&Math.min(o.y,68-o.y)<12&&dist(p,o)<8&&awayCanSpend(g,o,2)&&rand(g)<.55){
   awaySpend(g,o,2);return note(g,1,'Вынос соперника',ballOut(g,o,{x:o.x,y:o.y<34?-1:69},o.team));
 }
 const dst2=awayRunTarget(g,o,play),receiver=awayPassTarget(m,o,others,dst2);
 if(receiver&&dist(p,o)<9+play.passRange&&awayCanSpend(g,o,2)){
  const prepared=laneRead?.target===receiver.id?home.find(f=>f.id===laneRead.id&&blockOn(o,receiver,[f])):null;
  const screen=laneRead?.metroScreen===true&&metroCenterScreen(g,prepared,receiver);
  const pp=prob(ef(g,o,'pass')-ef(g,p,'tackle')+12+play.pass-dist(o,receiver)*.3-blockOn(o,receiver,home)*6-(screen?7:0)-(g.weatherFair===1?passWeather(m.weather,o,receiver,false):0));
  awaySpend(g,o,2);if(screen)g.metroScreenUsed=true;
  if(rand(g)<pp){if(Ref.offside(m.ball,receiver,home,dir(m,o))){judge(g,'offside',0,receiver,'Офсайд соперника · свободный удар');return note(g,1,'Пас соперника','офсайд',pp)}owner(g,receiver);return note(g,1,'Пас соперника',screen?'передача прошла под перекрытием':'передача прошла',pp)}
  if(prepared)Stats.mark(m,prepared,'tackles');
  owner(g,prepared??p);return note(g,1,'Пас соперника',prepared?'наш перехват: '+prepared.name:'наш перехват',pp)}
 const d2=dist(p,dst2),cost=d2<6?5:Math.max(1.5,dist(o,dst2)*.15);
 if(!awayCanSpend(g,o,cost))return note(g,1,'Продвижение','соперник сбавил темп');
 const pp=prob(ef(g,o,'dribble')-ef(g,p,'tackle')+12+d2*1.5-(guard?10:0)-(g.weatherFair===1&&m.weather==='дождь'&&d2<6?4:0));
 awaySpend(g,o,cost);
 const anchored=d2<6&&p.id===anchorId,dribbleChance=anchored?clamp(pp-.06,.04,.96):pp;
 if(d2>=6||rand(g)<dribbleChance){position(o,dst2);owner(g,o);return note(g,1,'Продвижение',anchored?'соперник прошёл финтом':'соперник с мячом',d2>=6?1:dribbleChance)}
 if(anchored)Stats.mark(m,p,'tackles');
 owner(g,p);return note(g,1,'Продвижение',anchored?'Якорь I: остановили обводку':'наш отбор',dribbleChance)
}
function yardShortOutlet(g,o,p,normal,limit,enemy){
 if(g.m.storyFixture!=='yard'||g.yardOutletUsed||!['P10','P06'].includes(g.yardOutlet)||!p||p.sentOff||
    p.id!==g.yardOutlet||p.team!==0||o?.id!=='P09'||o.team!==0||dist(o,p)<=5)return null;
 const old=point(p,normal.x,normal.y,limit),x=o.x-7*dir(g.m,o);
 const candidates=[-8,8].map(d=>point(p,x,o.y+d,limit)).filter(q=>dist(o,q)<dist(o,old)-.3&&blockOn(o,q,enemy)<=blockOn(o,old,enemy));
 return candidates.sort((a,b)=>blockOn(o,a,enemy)-blockOn(o,b,enemy)||dist(o,a)-dist(o,b))[0]??null;
}
function support(g,o,skip,covering=null,askOutlet=false){
 const grip=g.weatherFair===1?fieldGrip(g):1,limit=2.4*grip,enemy=askOutlet?side(g.m,1):[];
 const m=g.m,tryMetro=askOutlet&&!g.metroOutletUsed&&m.storyCity===true&&m.official===true&&m.rivalPlan==='center'&&
  m.cityOpeningPlan==='wide'&&m.playStyle==='wide'&&o.id==='P09'&&o.team===0;
 const widening=[];
 let response=null;
 for(const p of g.m.players){
  if(p.sentOff||p.id===o.id||p.id===skip||p.id===covering)continue;
  const gx=dir(g.m,p)>0?4.8:100.2;
  if(keeper(g.m,p.team)?.id===p.id){position(p,point(p,gx,clamp(o.y,28.5,39.5),2.3*grip));continue;}
  const normal=Plans.shape(g.m,p,o,dir(g.m,p),minutes(g));
  const best=askOutlet?yardShortOutlet(g,o,p,normal,limit,enemy):null;
  if(best){position(p,best);g.yardOutletUsed=true;response={id:p.id,name:p.name};continue;}
  const baseline=point(p,normal.x,normal.y,limit);
  if(tryMetro&&p.team===0&&['MF','FW'].includes(p.role)&&Math.abs(p.y-34)>=10&&dist(p,o)>=7){
   const direction=p.y<34?-1:1,extra=point(p,baseline.x,p.y+direction*7,limit);
   if(Math.abs(extra.y-34)>Math.abs(baseline.y-34)+.6&&dist(o,extra)<=31)widening.push({p,baseline,extra});
  }
  position(p,baseline);
 }
 if(tryMetro){
  const open=widening.filter(({p,baseline,extra})=>blockOn(o,baseline,enemy)>0&&!blockOn(o,extra,enemy)&&
   enemy.every(e=>dist(e,extra)>=3)&&!Ref.offside(m.ball,extra,enemy,dir(m,o))&&
   side(m,0).every(q=>q===p||dist(q,extra)>2))
   .sort((a,b)=>dist(o,a.extra)-dist(o,b.extra)||a.p.id.localeCompare(b.p.id))[0];
  if(open){position(open.p,open.extra);g.metroOutletUsed=true;return {id:open.p.id,name:open.p.name,metro:true};}
 }
 return response;
}
function adjustedEnergy(g,p,base){return base*F.effortFactor(p)*(g.m.weather==='жара'?F.weather['жара'].drain:1);}
function energyDebit(g,p,base){return Math.max(0,Math.min(p.energy-p.spent,adjustedEnergy(g,p,base)));}
const awayCanSpend=(g,p,base)=>g.weatherFair!==1||p.energy-p.spent+1e-8>=adjustedEnergy(g,p,base);
function awaySpend(g,p,base){
 if(!awayCanSpend(g,p,base))return false;
 if(g.weatherFair===1)p.spent+=energyDebit(g,p,base);
 return true;
}
const openPlayCosts=Object.freeze({
 pass:2,loft:2,through:2,cross:2,shot:7,header:7,slide:6,tackle:4,save:5,hold:1,'clear-touch':2
});
function baseActionEnergy(g,option){
 const press=own(g).team!==0&&!g.restart?Plans.read(g.m.playStyle).drain:0;
 if(option.free||option.recover)return 0;
 let cost=option.super?(option.superCost??16):option.dst?2:1;
 if(g.energyRules===2&&!g.restart&&!option.super){
  if(option.id==='run')cost=option.label==='Обводка'?5:Math.max(1.5,(option.d??0)*.15);
  else if(Object.hasOwn(openPlayCosts,option.id))cost=openPlayCosts[option.id];
 }
 return cost+press;
}
function canAffordAction(g,option){
 const a=active(g),b=option.combo?get(g.m,option.to):null;
 return a.energy-a.spent+1e-8>=adjustedEnergy(g,a,baseActionEnergy(g,option))&&(!b||b.energy-b.spent+1e-8>=adjustedEnergy(g,b,16));
}
function actionEnergy(g,option){
 if(option.recover)return {actor:0,partner:null,recovery:option.recover};
 const actor=active(g),partner=option.combo?get(g.m,option.to):null;
 return {actor:energyDebit(g,actor,baseActionEnergy(g,option)),partner:partner?energyDebit(g,partner,16):null};
}
function missedClearChance(g,p,option,result){
 if(!g.m.official||g.short||p.missMind||option.id!=='shot'||option.p<.60||!result.startsWith('мимо'))return null;
 const delta={happy:-3,mot:-2,conf:-5,focus:-3,stress:5},effect={};
 for(const [k,v] of Object.entries(delta)){const before=p[k];p[k]=clamp(before+v);effect[k]=p[k]-before;}
 return p.missMind=effect;
}
function missedPenalty(p){
 if(Number.isFinite(p.penaltyConfidenceLoss))return 0;
 const loss=Math.min(12,clamp(p.conf));p.conf-=loss;p.penaltyConfidenceLoss=loss;return loss;
}
const confidenceNote=n=>n?' · уверенность −'+Number(n.toFixed(1)):'';
function auditionWindow(g){
 const m=g?.m;
 if(g?.phase!=='choose'||m?.storyFixture!=='street'||m.storyDistrictKey!=='D-TRY'||m.audition!=='link')return null;
 if(Array.isArray(g.timeline)&&g.timeline.some(x=>x?.actorId==='P09'&&x.audition==='link'))return {state:'done'};
 if(g.restart)return {state:'restart'};
 const a=active(g),ball=own(g);
 if(ball?.team!==0)return {state:'recover'};
 if(ball.id!=='P09'||a?.id!==ball.id)return {state:'teammate'};
 const close=near(a,side(m,1)),metres=close?dist(a,close):Infinity;
 return metres<5?{state:'press',id:close.id,x:close.x,y:close.y}:{state:'open'};
}
function commit(g,version,id,expectedTo){
 if(g.phase!=='choose'||g.serial!==version)return false;const option=opts(g).find(o=>o.id===id);if(!option||option.tired||(expectedTo!==undefined&&(option.to??'')!==expectedTo))return false;
 const m=g.m,p=active(g),o=own(g),foe=near(p,side(m,1));
 const call=yardCaptainSupport(g),comparison=call?(captainPassComparison(g,option)??captainDefenceComparison(g,option)):null;
 const captainOdds=comparison?{...comparison,captain:call.name,skill:call.skill,move:id,turn:g.round+1}:null;
 const crowdHold=id==='hold'?districtHoldComparison(g,[option]):null;
 m.playerStats??={};
 const cost=actionEnergy(g,option),auditionPress=auditionWindow(g)?.state==='press';
 const approach=m.storyCity===true&&m.official===true&&g.round<5&&['run','pass','through'].includes(id)?attackDistance(g):null;
 const approachGoal=approach?{x:attackX(m,p),y:34}:null;
 const before=snap(g);let comboMid=null;let yes=true,res='успех',struck=false,shotResult=null,shotBlocker=null,goalMind=null,oldScore=m.score.join(), attack=o.team===0, interrupted=false;
 const extension=!!g.extension, restart=g.restart;g.air=null;let sentCross=null,completedPass=null,linkGain=null,exitPoint=null,forcedReply=null,patternRead=false,bypassDecisive=false;g.extension=false;g.restart=null;
 if(option.combo){
   const b=get(m,option.to);Stats.mark(m,p,'passes');
   if(rand(g)>=option.p1){owner(g,foe);res='перехвачен первый пас';}
   else if(option.offside){judge(g,'offside',1,b,'Наш офсайд · свободный удар соперника');res='офсайд на первом пасе';interrupted=true;}
   else {
    Stats.mark(m,p,'completed');Stats.mark(m,b,'passes');owner(g,b);comboMid=snap(g);
    if(rand(g)>=option.p2){position(p,option.landing);owner(g,near(option.landing,side(m,1)));res='перехвачен обратный пас';}
    else if(option.returnFlag){judge(g,'offside',1,option.landing,'Наш офсайд · свободный удар соперника');res='офсайд на обратном пасе';interrupted=true;}
    else {Stats.mark(m,b,'completed');position(p,option.landing);owner(g,p);res='стенка удалась · снова с мячом: '+p.name;}
   }
   b.spent+=cost.partner;m.superUsed[b.id]=true;
 }else if(option.pen){
   const picked=option.lane,other=Math.min(2,Math.floor(rand(g)*3)),onTarget=option.penBase;
   const pk=clamp(onTarget+(picked===other?-.23:.13),.06,.97), scored=rand(g)<pk;shotResult=scored?'гол':'сейв';
   Stats.mark(m,o,'shots');if(scored){goalMind=goal(g,o.team,o);struck=true}else{const k=keeper(m,1-o.team);Stats.mark(m,k,'saves');owner(g,k);}
   res=(attack?(scored?'гол':'вратарь отбил'):(scored?'соперник забил':'наш вратарь отбил'))+confidenceNote(scored?0:missedPenalty(o));
   interrupted=true;
 }else if(option.parts){if(option.yardFinishBonus)g.yardFinishUsed=true;Stats.mark(m,p,'shots');const [hit,block,save]=option.parts;yes=rand(g)<hit;res=yes?'в створ':'мимо';if(yes&&block&&rand(g)<block){yes=false;res='блок';shotBlocker=get(m,option.blocker)}if(yes&&rand(g)<save){yes=false;res='сейв'}if(yes){res='гол';goalMind=goal(g,0,p);struck=true}else {
   const gx=attackX(m,p),goalie=keeper(m,1);
   if(res==='мимо'||(res==='сейв'&&rand(g)<.43)||(res==='блок'&&dist(shotBlocker,{x:gx,y:34})<=18&&rand(g)<.36)){
    exitPoint={x:gx===105?106:-1,y:option.aimLane?(option.goalY<34?25:43):p.y<34?24:44};
    res+=' · '+ballOut(g,p,exitPoint,res==='мимо'?p.team:goalie.team);interrupted=true;
   }else owner(g,res==='блок'?shotBlocker:goalie);
 }shotResult=res;}
 else if(option.p<1){
  const roll=rand(g);yes=roll<option.p;
  if(!yes)res=attack?'потеря мяча':'неудачный отбор';
  patternRead=!yes&&id==='pass'&&option.patternPenalty>0&&roll<option.p+option.patternPenalty;
  bypassDecisive=yes&&id==='through'&&m.storyFixture==='yard'&&!restart&&!option.offside&&option.patternBypass>0&&roll>=option.p-option.patternBypass;
 }
 if(id==='run'||id==='ghost'||id==='vortex'||id==='sprintburst'||id==='rocket'){if(yes){position(p,option.dst);owner(g,p)}else owner(g,foe)}
 if(option.to&&!option.combo){
   const receiver=get(m,option.to);Stats.mark(m,p,'passes');
   if(yes&&option.offside){judge(g,'offside',1,receiver,'Наш офсайд · свободный удар соперника');res='офсайд при приёме';interrupted=true}
   else if(yes){Stats.mark(m,p,'completed');if(option.landing)position(receiver,option.landing);owner(g,receiver);const gain=developLink(m,p,receiver);if(!restart&&p.role!=='GK'&&receiver.role!=='GK')linkGain=gain;if(!restart&&['pass','cross','through'].includes(id))completedPass={to:receiver.id,move:id,style:m.playStyle,name:receiver.name};if(option.air){sentCross=receiver.id;res='навес дошёл до '+receiver.name}}
   else if(patternRead){
    const defenders=side(m,1).filter(x=>x.role!=='GK');
    const mid={x:p.x+(receiver.x-p.x)*.53,y:p.y+(receiver.y-p.y)*.53};
    const interceptor=(option.patternReader?get(m,option.patternReader):null)??blockersOn(p,receiver,defenders).sort((x,y)=>dist(x,mid)-dist(y,mid))[0]??near(mid,defenders)??foe;
    if(dist(interceptor,mid)<=4)position(interceptor,mid);
    owner(g,interceptor);res='Перехват: соперник прочитал повторный пас';
   }else if(!restart&&Math.min(receiver.y,68-receiver.y)<6&&rand(g)<.44){
    exitPoint={x:receiver.x,y:receiver.y<34?-1:69};
    const touch=option.blocks>0?foe.team:p.team;
    res=(touch===foe.team?'рикошет':'неточный пас')+' · '+ballOut(g,p,exitPoint,touch);interrupted=true;
   }else owner(g,foe);
 }
 if(id==='clear-touch'&&yes){
   exitPoint={x:p.x,y:p.y<34?-1:69};
   res=ballOut(g,p,exitPoint,p.team);interrupted=true;
 }
 if(id==='read-short'||id==='read-long'){
   res=id==='read-short'?'прикрыли ближнего':'защитили дальнюю зону';
   forcedReply=awayRestart(g,o,restart.kind,id==='read-long',p);interrupted=true;
 }
 if(id==='hold'&&!yes)owner(g,foe);
 if(id==='cede'){if(attack)owner(g,foe);res=attack?'мяч отдан сопернику':'ход пропущен';}
 if(['tackle','slide','wall','save','hands'].includes(id)&&yes){Stats.mark(m,p,id==='save'||id==='hands'?'saves':'tackles');owner(g,p);}
 if(id==='slide'&&!yes&&rand(g)<option.foulOnMiss){res=foul(g,p,o,option.behind||rand(g)<.23);interrupted=true}
 if(id==='granite'){
  if(yes){position(p,option.dst);Stats.mark(m,p,'tackles');owner(g,p);res='встал на линию и чисто забрал мяч';}
  else res='соперник ушёл финтом';
 }
 if(id==='shield'){
  if(yes){
   position(p,option.dst);Stats.mark(m,p,'tackles');
   exitPoint={x:o.x,y:o.y<34?-1:69};res='мяч ушёл от соперника · '+ballOut(g,o,exitPoint,o.team);interrupted=true;
  }else res='соперник ушёл от щита финтом';
 }
 if(id==='keeperguard'){
  if(yes){const outlet=get(m,option.clearTo);Stats.mark(m,p,'saves');owner(g,outlet);res='вратарь отбил к '+outlet.name;}
  else res='вратарь не успел отбить мяч';
 }
 if(id==='keeperwings'&&yes){position(p,option.dst);Stats.mark(m,p,'saves');owner(g,p);res='вратарь вышел и забрал мяч';}
 if(id==='cover'||id==='retreat'||id==='shadow'||id==='lane-read'||id==='close'||id==='keeperdome')position(p,option.dst);
 if(id==='retreat')res='отошёл к своим воротам';
 if(id==='lane-read')res='перекрыл линию передачи';
 if(id==='shadow')res='встал между соперником и воротами';
 if(id==='anchor'){position(p,option.dst);res='занял центральную позицию · мяч у соперника';}
 if(id==='keeperdome')res='занял позицию и перекрыл прямой удар';
 if(cost.recovery){p.spent-=cost.recovery;res='восстановлено '+Number(cost.recovery.toFixed(2))+' энергии';}
 else p.spent+=cost.actor;
 if(option.super)m.superUsed[p.id]=true;
 const miss=shotResult?missedClearChance(g,p,option,shotResult):null;
 if(miss)res+=' · упущенный момент'+confidenceNote(-miss.conf);
 if(goalMind?.conf>0)res+=' · уверенность +'+Number(goalMind.conf.toFixed(1));
 const user=note(g,0,option.label+(option.to?' → '+get(m,option.to).name:''),res,(option.offside||option.returnFlag)?null:option.p);
 if(linkGain)user.linkGain=linkGain;
 if(bypassDecisive&&completedPass?.move==='through')user.bypassDecisive=true;
 const mid=comboMid??snap(g); if(option.to)mid.intended=option.to;
 const shooting=option.pen?o:p, stopper=shotResult?.startsWith('блок')?shotBlocker:shotResult?.startsWith('сейв')?keeper(m,1-shooting.team):null;
 const contact=stopper&&before.p[stopper.id]?{id:stopper.id,point:{...before.p[stopper.id]},kind:shotBlocker?'block':'save'}:null;
 const outlet=!option.combo&&option.to&&before.owner===p.id&&(mid.owner!==p.id||exitPoint)&&!option.offside?get(m,mid.owner):null;
 const outletPoint=outlet&&!interrupted&&mid.p[outlet.id]?{id:outlet.id,point:{...mid.p[outlet.id]},kind:outlet.id===option.to?'receive':'intercept'}:null;
 const motion=shotResult?{kind:id==='header'?'header':'kick',actor:shooting.id,...(contact?{contact}:{})}:
  outlet?{kind:'pass',actor:p.id,toward:{...mid.ball},...(outletPoint?{contact:outletPoint}:{})}:
  ['tackle','slide','wall','granite','shield'].includes(id)?{kind:id==='slide'?'slide':'tackle',actor:p.id,toward:{...before.ball},won:!interrupted&&before.owner!==p.id&&mid.owner===p.id}:
  ['save','hands','keeperwings','keeperguard'].includes(id)?{kind:'save',actor:p.id,toward:{...before.ball}}:null;
 const rivalRaw=forcedReply??(struck||interrupted?null:coverYardReturn(g,p,completedPass)??reply(g,id==='keeperdome'?'dome':id==='hold'||id==='close',id==='anchor'?p.id:null,id==='lane-read'?{id:p.id,target:option.laneTarget,metroScreen:option.metroScreen}:null));
 const {replay:replyMotion,covering,...replyNote}=rivalRaw??{},rival=rivalRaw?replyNote:null;g.last={user,rival};
 if(g.afterPassRules===1)g.afterPass=!restart&&!g.restart&&!interrupted&&!option.offside&&yes&&ordinaryPasses.has(id)&&option.to&&m.owner===option.to?
   {receiver:option.to,serial:g.serial+1}:null;
 if((g.defensiveHandoffRules===1||g.defensiveHandoffRules===2)){
  g.autoDefender=null;
  g.pressOnTurn=!restart&&!g.restart&&!interrupted&&attack&&(g.defensiveHandoffRules===2||option.to&&!option.combo&&!yes)&&own(g)?.team===1&&m.score.join()===oldScore?g.serial+1:null;
 }
 g.cleanPassRun=id==='pass'&&!restart&&!option.offside&&yes&&own(g)?.team===0&&!g.restart?Math.min(2,(g.cleanPassRun===1||g.cleanPassRun===2?g.cleanPassRun:0)+1):0;
 if(sentCross&&m.owner===sentCross&&!g.restart)g.air={receiver:sentCross,serial:g.serial+1};
 let yardOutletMove=null,metroOutletMove=null;
 if(m.score.join()!==oldScore)kick(g,m.score[0]>before.score[0]?1:0);
 else if(!g.restart){
  const outlet=support(g,own(g),p.id,covering,id==='hold'&&yes&&!restart);
  if(outlet?.metro){metroOutletMove=outlet.id;user.result+=' · '+outlet.name+' открылся на фланге';}
  else if(outlet){yardOutletMove=outlet.id;user.result+=' · '+outlet.name+' приблизился под короткий пас';}
 }
 const end=snap(g),previous=g.round;if(!extension)g.round++;m.time=m.duration*(minutes(g)/90);
 if(!g.timeline){g.timeline=[];g.timelinePartial=previous>0;}
 const compact=q=>q?{label:q.label,result:q.result,p:q.p??null}:null;
 const goalSide=m.score[0]>before.score[0]?'our':m.score[1]>before.score[1]?'rival':null;
 const shotMap=goalSide&&goalPositions(m,goalSide==='our'?before:mid);
 const audition=m.storyFixture==='street'&&m.storyDistrictKey==='D-TRY'&&p.id==='P09'&&p.team===0&&attack&&!restart?
   m.audition==='finish'&&goalSide==='our'&&shotResult==='гол'?'finish':
   m.audition==='link'&&completedPass&&auditionPress?'link':null:null;
 const measuredPass=(m.storyFixture==='street'&&(m.storyDistrictKey==='D-G1'||audition==='link')||m.storyFixture==='yard'&&m.yardRoleGoalRule===1&&m.yardRole==='MF')&&p.id==='P09'&&completedPass&&
   outletPoint?.kind==='receive'&&outletPoint.id===completedPass.to;
 const openingRow=g.timeline.at(-1),pairedPass=m.storyFixture==='yard'&&p.id==='P09'&&
   openingRow?.event===g.serial-1&&openingRow.actorId==='P09'&&openingRow.yardOpening?.id===completedPass?.to&&
   completedPass?.move==='pass'&&outletPoint?.kind==='receive'&&outletPoint.id===completedPass.to;
 const cupReturnPass=m.storyFixture==='street'&&m.storyDistrictKey==='D-G1'&&p.team===0&&completedPass?.to==='P09'&&
   outletPoint?.kind==='receive'&&outletPoint.id==='P09';
 const passMap=measuredPass||pairedPass||cupReturnPass||user.bypassDecisive===true&&outletPoint?.kind==='receive'?{from:{x:before.ball.x,y:before.ball.y},to:{x:mid.ball.x,y:mid.ball.y}}:null;
 const replyGoal=goalSide==='rival'&&rival?.label==='Удар соперника'?{x:(m.half===1?0:105),y:34}:null;
 const readReceiver=patternRead&&m.storyFixture==='yard'&&outletPoint?.kind==='intercept'&&before.p[option.to];
 const readMap=readReceiver?{from:{x:before.ball.x,y:before.ball.y},target:{x:readReceiver.x,y:readReceiver.y},at:{x:outletPoint.point.x,y:outletPoint.point.y}}:null;
 const yardOpening=yardOutletMove&&mid.p[yardOutletMove]&&end.p[yardOutletMove]?
  {id:yardOutletMove,from:{...mid.p[yardOutletMove]},to:{...end.p[yardOutletMove]}}:null;
 const academyGoal=m.storyCity===true&&m.cityAcademy?.key==='finish'&&p.id==='P09'&&p.team===0&&attack&&!restart&&goalSide==='our'&&shotResult==='гол';
 const yardRoleGoal=m.storyFixture==='yard'&&m.yardRoleGoalRule===1&&m.yardRole==='FW'&&p.id==='P09'&&!restart&&shotResult==='гол'&&goalSide==='our'?'forward':null;
 const task=m.nationalTask;
 const nationalEvidence=m.official===true&&p.team===0&&!restart&&!interrupted&&(
  (task==='regular'||task==='wide')&&completedPass&&outletPoint?.kind==='receive'&&outletPoint.id===completedPass.to&&
    (task==='regular'||mid.ball.y<=17||mid.ball.y>=51)?{key:task,to:completedPass.to}:
  task==='block'&&['tackle','slide','wall','granite'].includes(id)&&yes&&mid.owner===p.id&&before.ball.y>=20&&before.ball.y<=48?{key:task}:null);
 const approachReceipt=approachGoal?(()=>{
  const owns=z=>get(m,z.owner)?.team===0;
  const gap=z=>dist(z.ball,approachGoal);
  const move=owns(mid)&&!interrupted,reply=owns(end)&&!g.restart&&m.score.join()===oldScore;
  const point=z=>({x:z.ball.x,y:z.ball.y});
  return {move:id,before:approach.metres,afterMove:move?gap(mid):null,afterReply:reply?gap(end):null,
   map:{goalX:approachGoal.x,start:point(before),move:move?point(mid):null,reply:reply?point(end):null}};
 })():null;
 // A tackle can win possession, then lose it during the opponent's reply.
 // Store both observed changes, not merely the outcome of our first action.
 const reclaim=motion?.won===true&&rival?.label==='Прессинг'&&rival.result==='перехват'&&!g.restart&&
  before.score.every((n,i)=>n===end.score[i])?get(m,end.owner):null;
 const turnover=reclaim?.team===1&&mid.owner===p.id&&get(m,before.owner)?.team===1?
  {actor:p.id,by:reclaim.id,name:reclaim.name}:null;
 const duoWish=m.yardDuoIntention;
 const duoIntentionProof=m.storyFixture==='yard-duo'&&m.yardDuoAttempt===1&&p.id==='P09'&&p.team===0&&!restart&&
  (duoWish?.id==='team'&&completedPass?.to===duoWish.target&&outletPoint?.kind==='receive'&&outletPoint.id===duoWish.target||
   duoWish?.id==='chance'&&duoWish.target==='P09'&&shotResult==='гол'&&goalSide==='our')?duoWish.id:null;
 g.timeline.push({event:g.serial,minute:Math.floor(minutes(g)),actor:p.name,actorId:p.id,...(turnover?{turnover}:{}),...(duoIntentionProof?{duoIntentionProof}:{}),...(m.storyFixture==='yard-duo'&&m.yardDuoAttempt===1&&p.id==='P09'&&m.firstShopPledge&&completedPass?.to===m.firstShopPledge.to&&outletPoint?.kind==='receive'&&outletPoint.id===completedPass.to?{firstShopPass:true}:{}),...(nationalEvidence?{nationalEvidence}:{}),...(approachReceipt?{approach:approachReceipt}:{}),...(captainOdds?{captainOdds}:{}),...(crowdHold&&crowdHold.withSupport>crowdHold.without?{crowdHold}:{}),...(yardRoleGoal?{yardRoleGoal}:{}),...(academyGoal?{academyGoal:true}:{}),...(completedPass?{completedPass}:{}),...(linkGain&&outletPoint?.kind==='receive'?{linkGain:{to:outlet.id,name:outlet.name,levels:linkGain}}:{}),...(audition?{audition}:{}),our:compact(user),reply:compact(rival),goal:goalSide,score:[...m.score],...(shotMap?{shotMap}:{}),...(passMap?{passMap}:{}),...(readMap?{readMap}:{}),...(yardOpening?{yardOpening}:{}),...(user.bypassDecisive===true&&passMap?{bypassDecisive:true}:{})});
 g.serial++;g.phase='show';
 g.fx={before,mid,end,user,rival,special:!!option.super,move:option.id,to:option.to??null,actor:p.id,foe:shotBlocker?.id??foe.id,shotResult,...(motion?{motion}:{}),...(replyGoal?{replyGoal}:{}),...(replyMotion?{replyMotion}:{}),...(turnover?{turnover}:{}),...(yardOutletMove?{yardOutletMove}:{}),...(metroOutletMove?{metroOutletMove}:{}),elapsed:0,duration:option.super?1.38:turnover?1.28:.82};
 if(exitPoint)mid.ball=exitPoint;
 else if(contact)mid.ball={...contact.point};
 else if(shotResult)mid.ball={x:attackX(m,option.pen?o:p),y:shotResult.startsWith('мимо')?(option.goalY===undefined?25:option.goalY<34?27:41):(option.goalY??34)};
 return g.fx
}
function goalPositions(m,frame){
 const scorer=get(m,frame.owner);if(!scorer||!frame.p[scorer.id])return null;
 return {scorer:scorer.name,goalX:attackX(m,scorer),ball:{...frame.ball},players:m.players.flatMap(p=>{
  const q=frame.p[p.id];return q?[{team:p.team,x:q.x,y:q.y,shooter:p.id===scorer.id}]:[];
 })};
}
function minutes(g){return 90*g.round/g.regTurns}
function finish(g){g.phase='end';g.m.phase='FINISHED';return true}
function flip(g,h,t){g.m.half=h;g.restart=null;g.air=null;if(g.afterPassRules===1)g.afterPass=null;if((g.defensiveHandoffRules===1||g.defensiveHandoffRules===2)){g.pressOnTurn=null;g.autoDefender=null;}for(const p of g.m.players)p.hx=105-p.hx;kick(g,t);return decide(g)}
function startShootout(g){
 const select=t=>side(g.m,t).sort((a,b)=>ef(g,b,'shot')-ef(g,a,'shot')).map(p=>p.id);
 const a=select(0),b=select(1),size=Math.min(a.length,b.length);
 g.shoot={order:[a.slice(0,size),b.slice(0,size)],counts:[0,0],goals:[0,0],entries:[],team:0};
 g.phase='shoot';g.m.phase='SHOOTOUT';g.restart=null;g.serial++;return true
}
function shooter(g){
 const s=g.shoot;if(g.phase!=='shoot'||!s)return null;
 const ids=s.order[s.team];return get(g.m,ids[s.counts[s.team]%ids.length]);
}
function firstKickerOptions(g){
 const s=g.shoot;
 if(g.phase!=='shoot'||s?.team!==0||s.counts.some(n=>n!==0)||s.entries.length)return [];
 return s.order[0].map(id=>get(g.m,id)).filter(p=>p?.team===0&&!p.sentOff);
}
function chooseFirstKicker(g,serial,id){
 if(g.serial!==serial||!firstKickerOptions(g).some(p=>p.id===id))return false;
 const s=g.shoot, i=s.order[0].indexOf(id);
 if(i<=0)return false;
 const [first]=s.order[0].splice(i,1);s.order[0].unshift(first);
 g.serial++;return true;
}
function shootoutChance(g,p,k,matched){
 return clamp(.72+(ef(g,p,'shot')-ef(g,k,'save'))*.003+(F.composure(p)-F.composure(k))*.002+(matched?-.25:.10),.28,.96);
}
function shootoutPreview(g){
 const p=shooter(g);if(!p)return null;
 const k=keeper(g.m,1-p.team);
 const score=(shootoutChance(g,p,k,true)+2*shootoutChance(g,p,k,false))/3;
 return {our:p.team===0?score:1-score,player:p.team===0?p:k,rival:p.team===0?k:p};
}
function seriesWinner([a,b],[i,j]){
 const decided=(i<=5&&j<=5&&(a>b+5-j||b>a+5-i))||(i>=5&&i===j&&a!==b);
 return decided?(a>b?0:1):null;
}
function seriesStake(g){
 const s=g.shoot;
 if(g.phase!=='shoot'||!s||![0,1].includes(s.team))return null;
 const team=s.team,counts=[...s.counts],miss=[...s.goals],scored=[...s.goals];
 counts[team]++;scored[team]++;
 const ifGoal=seriesWinner(scored,counts),ifMiss=seriesWinner(miss,counts);
 if(team===0)return ifGoal===0?'our-goal-wins':ifMiss===1?'our-miss-loses':null;
 return ifMiss===0?'our-save-wins':ifGoal===1?'their-goal-wins':null;
}
function kickout(g,serial,lane){
 if(g.phase!=='shoot'||g.serial!==serial||!Number.isInteger(lane)||lane<0||lane>2)return false;
 const s=g.shoot,t=s.team,p=shooter(g),k=keeper(g.m,1-t);
 const other=Math.min(2,Math.floor(rand(g)*3));
 const chance=shootoutChance(g,p,k,lane===other);
 const goal=rand(g)<chance;s.counts[t]++;if(goal)s.goals[t]++;
 const confidenceLoss=goal?0:missedPenalty(p);
 const result={team:t,name:p.name,goal,lane:t===0?lane:other,keeperLane:t===0?other:lane,confidenceLoss};s.entries.push(result);g.serial++;
 if(seriesWinner(s.goals,s.counts)!==null){g.m.penalties=[...s.goals];finish(g);}else s.team=1-t;
 return result
}
function complete(g){
 if(g.phase!=='show')return false;
 const halfRound=g.extra?21:g.regTurns/2;
 g.fx=null;if(g.restart?.kind==='pen'&&(g.round===g.maxTurns||g.round===halfRound&&g.m.half===1)){g.extension=true;return decide(g)}
 if(g.round>=g.maxTurns){
  if(g.m.storyDistrictKnockout&&g.m.score[0]===g.m.score[1])return startShootout(g);
  if(g.cup&&g.m.score[0]===g.m.score[1]){
   if(!g.extra){g.extra=true;g.m.extraTime=true;g.maxTurns=24;g.phase='extraStart';g.m.phase='EXTRA_TIME';return true}
   return startShootout(g)
  }
  return finish(g)
 }
 if(g.round===halfRound&&g.m.half===1){g.phase='half';g.m.phase='HALF_TIME';return true}
 if(g.round===g.stormRound&&!g.stormCleared&&g.restart?.kind!=='pen'){g.phase='storm';g.m.phase='WEATHER_HOLD';g.m.stormDelay={round:g.round,minute:Math.floor(minutes(g)),resumed:false};return true;}
 decide(g);return true
}
function resumeStorm(g){
 if(g.phase!=='storm'||g.stormCleared||g.round!==g.stormRound)return false;
 g.stormCleared=true;g.m.stormDelay={round:g.round,minute:Math.floor(minutes(g)),resumed:true};
 return decide(g);
}
function halftimeEnergy(g,p){
 if(g.phase!=='half'||g.extra||g.short||g.m.half!==1||p.sentOff||p.entered>0)return 0;
 return clamp(100-(p.energy-p.spent),0,15);
}
function halftimeFitness(g,p){
 const now=clamp(p.energy-(p.spent??0),0,100),after=clamp(now+halftimeEnergy(g,p),0,100);
 return {now,after,priority:p.strain?0:after<=35?1:2};
}
function halftimeRoleSkill(g,p,role,fresh=false){
 const key=({GK:'save',DF:'tackle',MF:'pass',FW:'shot'})[role];
 if(g.phase!=='half'||!key||!p||!Object.hasOwn(F.weather,g.m.weather)||!Number.isFinite(p.skills?.[key]))return null;
 const spent=Number.isFinite(p.spent)?p.spent:0;
 const rest=fresh?0:halftimeEnergy(g,{...p,spent}),back=Math.min(rest,spent);
 const value=F.skill(back<rest?{...p,energy:p.energy+rest-back}:p,key,g.m.weather,fresh?0:spent-back);
 return Number.isFinite(value)?{key,value}:null;
}
function half(g){
 if(g.phase==='extraStart')return flip(g,1,0);
 if(g.phase!=='half')return false;
 const before=g.districtFirstPlan?.kickoff;
 if(Plans.districtBreak(g)&&before!==g.m.playStyle&&Plans.valid(g.m.playStyle)){
  const boundary=g.timeline?.at(-1);
  g.m.districtHalf={from:before,to:g.m.playStyle,score:[...g.m.score],...(Number.isSafeInteger(boundary?.event)?{event:boundary.event}:{})};
 }
 if(Plans.networkBreak(g)&&g.m.networkKickoffPlan!==g.m.playStyle&&Plans.valid(g.m.playStyle))
  g.m.networkHalf={from:g.m.networkKickoffPlan,to:g.m.playStyle,score:[...g.m.score]};
 const handoff=g.m.worldCoach;
 if(handoff?.from&&Plans.valid(handoff.from)&&Plans.valid(g.m.playStyle)&&g.m.playStyle!==handoff.from&&g.m.half===1){
  handoff.half={from:handoff.from,to:g.m.playStyle,score:[...g.m.score]};
 }
 for(const p of g.m.players){
  const recovery=halftimeEnergy(g,p);if(!recovery)continue;
  const restore=Math.min(recovery,p.spent);p.spent-=restore;p.energy+=recovery-restore;
 }
 return flip(g,2,1)
}
return {create,bootStride,yardCaptainSupport,districtYardSupport,districtHoldComparison,plan,movePadOpen,setMovePad,nudgePlan,clearPlan,target,clearTarget,opts,movementAlternatives,anchorPreview,actionEnergy,attackDistance,cityAttackApproach,cityApproachReceipt,cityApproachMap,shotAimValue,setShotAim,shotAimChoices,shotLane,defendingShotChoices,explainOption,canAffordAction,learnedAvailability,receivers,receiverChoices,stageYardPartner,suggestYardPartner,passingGuide,yardOutletPassChance,yardOpenedReceiver,directPassLane,openPassFilter,setOpenPassFilter,fogView,windPreview,receivingPreview,availableReceiver,commit,complete,resumeStorm,half,halftimeEnergy,halftimeFitness,halftimeRoleSkill,snap,active,own,restartInfo,fieldStepLabel,auditionWindow,speed,minutes,shooter,firstKickerOptions,chooseFirstKicker,shootoutPreview,seriesStake,kickout};
});
