(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.Football=c})(globalThis,()=>{
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sigmoid=x=>1/(1+Math.exp(-x/15));
const yardBallRoll=id=>id==='repair'?.78:id==='buy'?1.22:1;
const weather={
 'солнце':{icon:'☀',speed:1,roll:2.4,drain:1,tip:'Обычное сцепление и расход энергии.'},
 'дождь':{icon:'☂',speed:.94,roll:1.55,drain:1.12,tip:'Игроки бегут медленнее; мяч по мокрой траве катится дальше.'},
 'снег':{icon:'❄',speed:.79,roll:3.3,drain:1.18,tip:'Бег медленнее; пас на ход по снегу короче.'},
 'гроза':{icon:'ϟ',speed:.87,roll:1.7,drain:1.28,tip:'Навесы менее точны. Судья может остановить официальный матч между ходами.'},
 'жара':{icon:'☀',speed:.98,roll:2.5,drain:1.35,tip:'Действия расходуют на 35% больше энергии.'},
 'туман':{icon:'≋',speed:1,roll:2.4,drain:1,tip:'Труднее оценить дальний пас и удар; игроки остаются видны.'},
 'ветер':{icon:'↝',speed:1,roll:2.4,drain:1,tip:'Высокий мяч сложнее доставить, особенно поперёк поля.'}};
// Fictional calendar, starting in summer. Weights follow the order of the seven weather profiles above.
const weatherSeasons=[
 {name:'лето',weights:[59,16,0,4,13,2,6]},
 {name:'осень',weights:[43,24,0,2,0,12,19]},
 {name:'зима',weights:[53,0,25,0,0,9,13]},
 {name:'весна',weights:[56,19,0,3,0,7,15]}
];
const weatherArena={
 aurora:{},
 port:{'дождь':1.32,'туман':1.5,'ветер':1.6},
 garden:{'туман':1.35,'ветер':.65},
 ember:{'дождь':.7,'жара':1.55,'туман':.6},
 atlantic:{'дождь':1.45,'туман':1.4,'ветер':2.8},
 continental:{'снег':2.4,'туман':1.55,'ветер':1.1},
 mediterranean:{'солнце':1.18,'дождь':.63,'жара':2.2,'туман':.55},
 humid:{'дождь':1.75,'гроза':1.5,'ветер':.8}
};
const weatherDay=day=>Number.isSafeInteger(day)&&day>0?day:1;
const weatherSeason=day=>weatherSeasons[Math.floor((weatherDay(day)-1)/28)%weatherSeasons.length];
function forecastWeather(day,arena='aurora'){
 day=weatherDay(day);
 if(!Object.hasOwn(weatherArena,arena))arena='aurora';
 const profile=weatherArena[arena];
 let hash=2166136261;
 for(const ch of 'rising-weather:11:'+day+':'+arena)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 hash=Math.imul(hash^(hash>>>16),0x85ebca6b);hash=Math.imul(hash^(hash>>>13),0xc2b2ae35);hash=(hash^(hash>>>16))>>>0;
 const names=Object.keys(weather),weights=weatherSeason(day).weights.map((w,i)=>w*(profile[names[i]]??1));
 let roll=hash/4294967296*weights.reduce((sum,w)=>sum+w,0);
 for(const [i,w] of weights.entries())if((roll-=w)<0)return names[i];
 return 'солнце';
}
function forecastSeason(day){return weatherSeason(day).name;}
const profiles={GK:'save pace hold',DF:'tackle hold pace',MF:'pass hold dribble',FW:'shot dribble pace'};
function profile(r){const [id,name,age,role,ovr,trait,like,dislike]=r,skills={};for(const k of ['shot','pass','dribble','tackle','hold','save','pace'])skills[k]=clamp(ovr+(profiles[role].split(' ').includes(k)?4:-14));return {id,name,age,role,ovr,trait,like,dislike,skills,form:1,energy:92,happy:72,mot:77,conf:73,stress:21,focus:79,last:1,bond:55,relation:15,low:0,medicalUntil:0}}
function potential(p){
 return clamp(Number.isFinite(p.potential)?p.potential:(Number.isFinite(p.ovr)?p.ovr:0)+15);
}
function profileRating(p,w=null){
 const role=Object.hasOwn(profiles,p.role)?p.role:p.originalRole,keys=Object.hasOwn(profiles,role)?profiles[role].split(' '):[];
 const initial=Number.isFinite(p.ovr)?clamp(p.ovr):0,baseline=clamp(initial+4),weights=[.5,.3,.2];
 const weighted=keys.reduce((total,k,i)=>{
  const raw=Number.isFinite(p.skills?.[k])?(w&&Object.hasOwn(weather,w)?skill(p,k,w):p.skills[k]):baseline;
  return total+weights[i]*(raw-baseline);
 },0);
 return clamp(initial+weighted);
}
const weatherMindDeltas=Object.freeze({
 preferred:Object.freeze({happy:10,mot:4,conf:2,focus:4,stress:-4}),
 disliked:Object.freeze({happy:-8,mot:-4,conf:-2,focus:-8,stress:10}),
 neutral:Object.freeze({happy:0,mot:0,conf:0,focus:0,stress:0})
});
function weatherDisposition(p,w){return !w?'neutral':p.like===w?'preferred':p.dislike===w?'disliked':'neutral';}
function condition(p,w){
 const offsets=weatherMindDeltas[p.weatherMind?'neutral':weatherDisposition(p,w)];
 return {happy:clamp(p.happy+offsets.happy),mot:clamp(p.mot+offsets.mot),conf:clamp(p.conf+offsets.conf),
  focus:clamp(p.focus+offsets.focus),stress:clamp(p.stress+offsets.stress),factor:1};
}
function weatherPreview(p,w){
 const mood=condition(p,w), disposition=weatherDisposition(p,w);
 const keys=[['happy','настроение'],['focus','концентрация'],['stress','стресс']];
 return {disposition,changes:keys.map(([k,label])=>({label,delta:mood[k]-p[k]})).filter(x=>x.delta!==0)};
}
function matchWeatherMind(m){
 if(m.weatherMindApplied===true)return false;
 for(const p of [...(m.players??[]),...(m.bench??[])]){
  if(p.weatherMind)continue;
  const type=weatherDisposition(p,m.weather),view=condition(p,m.weather);
  const applied={};
  for(const k of Object.keys(weatherMindDeltas.neutral)){applied[k]=view[k]-p[k];p[k]=view[k];}
  p.weatherMind={type,weather:m.weather,applied};
 }
 m.weatherMindApplied=true;return true;
}
function inRehab(p,day){return Number.isInteger(p.injuryUntil)&&p.injuryUntil>day}
function injuryRisk(p,w){const energy=p.energy-p.spent;if(energy>65)return 0;return clamp(.04+(65-energy)*.002+((w==='дождь'||w==='снег')?.035:0),.04,.22)}
function composure(p){return Number.isFinite(p?.skills?.composure)?clamp(p.skills.composure):65;}
function endurance(p){return Number.isFinite(p?.skills?.endurance)?clamp(p.skills.endurance):60;}
function effortFactor(p){return 1-Math.max(0,endurance(p)-60)*.004;}
function skillFactors(p,k,w,spent=0){
 const s=condition(p,w),psych=.55+.002*s.happy+.002*s.mot+.0015*s.conf-.0018*s.stress;
 const factors={base:p.skills[k],form:p.form,psych,strain:p.strain?.88:1,energy:.65+.0035*clamp(p.energy-spent),weather:s.factor,focus:k==='pace'?1:.86+.002*s.focus};
 factors.value=clamp(factors.base*factors.form*factors.psych*factors.strain*factors.energy*factors.weather*factors.focus);
 return factors;
}
function skill(p,k,w,spent=0){return skillFactors(p,k,w,spent).value}
function newCareer(rows){return {v:1,day:1,coins:1000,points:0,played:0,wins:0,draws:0,losses:0,weather:forecastWeather(1),p:rows.slice(0,11).map(profile),logs:['Атлетик Рэй готовится к первому сезону.'],records:{},trained:{},visits:{},relation:15,selected:'P09',nextMatch:0,settled:[]}}
function postCoins(s,delta,label,kind){
 if(!delta)return 0;
 const before=s.coins,after=before+delta;
 if(!Number.isSafeInteger(delta)||!Number.isSafeInteger(before)||!Number.isSafeInteger(after)||after<0)return 0;
 s.coins=after;s.coinLedger??=[];
 s.coinLedger.unshift({day:s.day,season:s.league?.number??1,label,kind,delta,before,after});
 s.coinLedger.length=Math.min(80,s.coinLedger.length);
 return delta;
}
const coinLedger=s=>Array.isArray(s.coinLedger)?s.coinLedger:[];
function seasonCashflow(s){
 const season=s.league?.number??1, ledger=coinLedger(s), categories={};
 let income=0,expense=0,count=0;
 for(const x of ledger){
  if(x.season!==season||!Number.isSafeInteger(x.delta)||!x.delta)continue;
  const kind=['match','market','base','city','daily','sponsor','rebuild','district','equipment','event','travel'].includes(x.kind)?x.kind:'other';
  const bucket=categories[kind]??={income:0,expense:0};
  if(x.delta>0){bucket.income+=x.delta;income+=x.delta;}
  else{bucket.expense-=x.delta;expense-=x.delta;}
  count++;
 }
 return {season,income,expense,net:income-expense,count,categories};
}
function log(s,t){s.logs.unshift(t);s.logs.length=Math.min(18,s.logs.length)}
const pool=s=>[...s.p,...(s.reserve||[])];
const skillSupport={penlab:{composure:.85},dribble:{pace:.32,hold:.28},pass:{hold:.20},tackle:{hold:.18}};
function lastSkill(p,k){return p.skillDays?.[k]??p.last??1}
function initializeSkills(p){p.skillDays??=Object.fromEntries(Object.keys(p.skills).map(k=>[k,p.last??1]))}
function changeSkill(p,k,next,day){if(p.skillDelta?.day!==day)p.skillDelta={day,delta:{}};const change=next-p.skills[k];p.skillDelta.delta[k]=(p.skillDelta.delta[k]??0)+change;p.skills[k]=next;return change}
function skillTrend(p,k,day){const daySince=Math.max(0,day-lastSkill(p,k));return {days:daySince,delta:p.skillDelta?.day===day?p.skillDelta.delta[k]??0:0,rest:day<=(p.medicalUntil??0)}}
const mentalBase=Object.freeze({happy:72,mot:77,conf:73,stress:21,focus:79});
const mentalProfiles=Object.freeze({
 'хладнокровный':{stress:16,focus:83},'эмоциональный':{happy:75,stress:26},
 'трудолюбивый':{mot:83,focus:82},'ленивый':{mot:69},'лидер':{conf:79,mot:80},
 'одиночка':{stress:24},'романтик':{happy:78},'звезда':{conf:82},
 'боец':{mot:84},'перфекционист':{stress:27,focus:84},'импульсивный':{focus:73}
});
function mentalBaseline(p){return {...mentalBase,...(Object.hasOwn(mentalProfiles,p.trait)?mentalProfiles[p.trait]:{})};}
function overnightMind(p){
 const base=mentalBaseline(p),prev=Object.fromEntries(Object.keys(base).map(k=>[k,Number.isFinite(p[k])?clamp(p[k]):base[k]]));
 const flow={
  mot:.04*((prev.happy-base.happy)-(prev.stress-base.stress)),
  focus:.04*(prev.mot-base.mot)-.06*(prev.stress-base.stress),
  conf:.03*(prev.mot-base.mot)
 };
 const next=Object.fromEntries(Object.keys(base).map(k=>[k,clamp(prev[k]+.08*(base[k]-prev[k])+(flow[k]??0))]));
 return {next,base,delta:Object.fromEntries(Object.keys(base).map(k=>[k,next[k]-prev[k]]))};
}
const lowDriveDays=p=>Number.isSafeInteger(p?.lowDriveDays)?clamp(p.lowDriveDays,0,999):0;
function playingStates(p,w=null,spent=0){
 const mood=condition(p,w),energy=clamp(p.energy-spent),low=lowDriveDays(p);
 const out=[];
 if(mood.mot>=85&&mood.conf>=85)out.push({id:'courage',label:'Кураж',reason:'Мотивация и уверенность от 85.'});
 if(mood.stress>=75&&mood.focus<=45)out.push({id:'anxious',label:'Сильное напряжение',reason:'Стресс от 75, концентрация не выше 45.'});
 if(energy<=25)out.push({id:'exhausted',label:'Истощение',reason:'Осталось не больше 25 энергии.'});
 if(low>=3&&mood.mot<=30)out.push({id:'low-drive',label:'Устойчивая апатия',reason:'Мотивация не выше 30 три игровых дня подряд.'});
 return out;
}
function recoveryNeed(p){
 const low=Number.isFinite(p?.low)?Math.max(0,Math.floor(p.low)):0,stress=p?.stress>=65,mot=p?.mot<=35;
 const energy=p?.energy<=25,drive=lowDriveDays(p)>=3&&p?.mot<=30;
 if(!stress&&!mot&&low<2&&!energy&&!drive)return null;
 return {stress,mot,energy,days:low,sustained:low>=2||drive,place:stress||mot?'psych':'home'};
}
function advance(s){const prev=s.day;s.day++;for(const p of pool(s)){p.lowDriveDays=p.mot<=30?Math.min(999,lowDriveDays(p)+1):0;initializeSkills(p);const gap=prev-p.last;
 if(s.day>(p.medicalUntil??0)){
  if(gap>=2)p.form=clamp(p.form-(gap>4?.014:.009),.7,1.1);
  for(const k of Object.keys(p.skills))if(prev-lastSkill(p,k)>=2)changeSkill(p,k,clamp(p.skills[k]-(k==='pace'?.13:.045),20),s.day);
 }
p.energy=clamp(p.energy+18);Object.assign(p,overnightMind(p).next);p.low=p.stress>=65||p.mot<=35?(p.low??0)+1:Math.max(0,(p.low??0)-1)}
s.visits={};s.cityTimes={};s.cityPlaces={};s.trained={};s.weather=forecastWeather(s.day);log(s,'День '+s.day+' · прогноз: '+s.weather+'. Форма снижается после двух дней без тренировок.')}
const drills={aim:['Удары по мишеням','shot'],keeper:['Сейвы вратаря','save'],dribble:['Дриблинг','dribble'],pass:['Передачи в движении','pass'],tackle:['Отбор без фола','tackle'],readplay:['Чтение игры','pass'],signal:['Реакция на сигнал','focus'],penlab:['Пенальти','shot'],rhythm:['Чеканка в ритм','hold'],catchlab:['Ловля мяча','save'],powerlab:['Сила удара','shot'],sprintlab:['Спринт со старта','pace'],pacelab:['Дистанция на выносливость','endurance'],strengthlab:['Силовые повторения','hold']};
const facilities=Object.freeze([
 Object.freeze({name:'Школьное поле',price:0,boost:0}),
 Object.freeze({name:'Тренировочная база',price:1000,boost:8}),
 Object.freeze({name:'Клубный центр',price:2500,boost:15}),
 Object.freeze({name:'Профессиональный комплекс',price:5000,boost:23})
]);
function baseLevel(s){return Number.isInteger(s.baseLevel)&&s.baseLevel>=0&&s.baseLevel<facilities.length?s.baseLevel:0}
function improveBase(s,expected){const i=baseLevel(s),next=facilities[i+1];if(expected!==i||!next||!Number.isSafeInteger(s.coins)||s.coins<next.price)return false;postCoins(s,-next.price,next.name,'base');s.baseLevel=i+1;s.baseReceipt={level:i+1,price:next.price,day:s.day,balance:s.coins};log(s,'Клуб · '+next.name+' · −'+next.price+' ◈');return next}
const spacePassName='Пас сквозь пространство';
const rocketName='Ракета I';
function canRocket(s,p){return ['FW','MF'].includes(p.role)&&careerProgress(p).level>=5;}
const sprintMoveName='Рывок I';
const keeperWingsName='Крылья I',keeperDomeName='Купол I';
function canKeeperDome(s,p){return p.role==='GK'&&(s.records?.[p.id+':keeper:hard']??0)>=80;}
const keeperGuardName='Страж I';
function canKeeperGuard(s,p){return p.role==='GK'&&careerProgress(p).level>=8&&(s.records?.[p.id+':catchlab:hard']??0)>=80;}
const cometName='Комета I';
function canComet(s,p){return p.role==='FW'&&Math.max(s.records?.[p.id+':powerlab:normal']??0,s.records?.[p.id+':powerlab:hard']??0)>=80;}
const thunderName='Гром I';
function canThunder(s,p){return p.role==='FW'&&careerProgress(p).level>=7&&(s.records?.[p.id+':powerlab:hard']??0)>=80;}
const phoenixName='Феникс I';
function canPhoenix(s,p){return p.role==='FW'&&careerProgress(p).level>=8&&(s.records?.[p.id+':powerlab:hard']??0)>=80;}
const vortexName='Вихрь I';
function canVortex(s,p){return p.role==='FW'&&careerProgress(p).level>=6&&Math.max(s.records?.[p.id+':dribble:normal']??0,s.records?.[p.id+':dribble:hard']??0)>=80;}
function careerProgress(p){
 const xp=Number.isSafeInteger(p?.matchXp)?Math.max(0,Math.min(9900,p.matchXp)):0;
 return {xp,level:1+Math.floor(xp/100),toward:xp%100,max:xp===9900};
}
const focusMoveName='Фокус I';
function canRhythmThree(s,p){return careerProgress(p).level>=17;}
function canRhythmTwo(s,p){return careerProgress(p).level>=12;}
const rhythmMoveName='Ритм I';
const experienceMoveName='Опыт I';
const balanceMoveName='Баланс I';
function canBalanceTwo(s,p){return careerProgress(p).level>=14;}
function canBalanceMove(s,p){return careerProgress(p).level>=9;}
function canExperienceThree(s,p){return careerProgress(p).level>=18;}
function canExperienceTwo(s,p){return careerProgress(p).level>=13;}
function canExperienceMove(s,p){return careerProgress(p).level>=8;}
function canRhythmMove(s,p){return careerProgress(p).level>=7;}
const willMoveName='Воля I';
function canWillThree(s,p){return careerProgress(p).level>=16;}
function canWillTwo(s,p){return careerProgress(p).level>=11;}
function canWillMove(s,p){return careerProgress(p).level>=6;}
function canFocusThree(s,p){return careerProgress(p).level>=15;}
function canFocusTwo(s,p){return careerProgress(p).level>=10;}
function canFocusMove(s,p){return careerProgress(p).level>=5;}
const anchorName='Якорь I';
function canAnchor(s,p){return p.role==='DF'&&careerProgress(p).level>=8;}
const shieldName='Щит I';
function canShield(s,p){return p.role==='DF'&&careerProgress(p).level>=7&&(s.records?.[p.id+':tackle:hard']??0)>=80;}
const graniteName='Гранит I';
function canGranite(s,p){return p.role==='DF'&&(s.records?.[p.id+':tackle']??0)>=80;}
function canKeeperWings(s,p){return p.role==='GK'&&(s.records?.[p.id+':catchlab:normal']>=80||s.records?.[p.id+':catchlab:hard']>=80||s.records?.[p.id+':catchlab']>=80&&s.records?.[p.id+':catchlab:easy']==null);}
function canSprintMove(s,p){return ['FW','MF'].includes(p.role)&&(s.records?.[p.id+':sprintlab']??0)>=80;}
const orbitName='Орбита I';
function canOrbit(s,p){return p.role==='MF'&&careerProgress(p).level>=6&&(s.records?.[p.id+':pass']??0)>=80;}
function canSpacePass(s,p){return p.role==='MF'&&Math.max(s.records?.[p.id+':pass']??0,s.records?.[p.id+':readplay']??0)>=80}
function train(s,id,key,score,{record=true}={}){const p=pool(s).find(x=>x.id===id);if(!p||!Object.hasOwn(drills,key)||inRehab(p,s.day)||p.energy<12||s.trainingPlan?.[id]?.week===Math.floor((s.day-1)/7)&&s.trainingPlan[id].days[(s.day-1)%7]?.mode==='rest'||!Number.isFinite(score))return null;const tag=id+':'+key,count=s.trained[tag]||0;if(count>=3)return null;score=clamp(score,0,1);if(key==='signal'){
 const before=p.focus,boost=score*3*Math.pow(.55,count)*(1+facilities[baseLevel(s)].boost/100);
 p.focus=clamp(p.focus+boost);p.energy=clamp(p.energy-12);s.trained[tag]=count+1;
 if(record)s.records[tag]=Math.max(s.records[tag]||0,Math.round(score*100));
 log(s,p.name+' · Реакция на сигнал · '+Math.round(score*100)+'%');return p.focus-before;
 }const k=drills[key][1],gain=(.14+1.6*score)*Math.pow(.55,count)*(p.trait==='трудолюбивый'?1.12:1)*(0.65+p.energy*.0035)*(1+facilities[baseLevel(s)].boost/100);if(k==='endurance'&&!Number.isFinite(p.skills[k]))p.skills[k]=endurance(p);if(key==='penlab'&&!Number.isFinite(p.skills.composure))p.skills.composure=composure(p);initializeSkills(p);const before=p.skills[k],ceil=potential(p);
 for(const [name,factor] of [[k,1],...Object.entries(skillSupport[key]??{})]){
  changeSkill(p,name,Math.max(p.skills[name],Math.min(ceil,p.skills[name]+gain*factor)),s.day);p.skillDays[name]=s.day;
 }p.form=clamp(p.form+.012+.014*score,.7,1.1);p.last=s.day;p.energy=clamp(p.energy-12);p.conf=clamp(p.conf+score*7-1);p.mot=clamp(p.mot+score*4);p.stress=clamp(p.stress+(p.energy<30?7:-2));s.trained[tag]=count+1;if(record)s.records[tag]=Math.max(s.records[tag]||0,Math.round(score*100));log(s,p.name+' · '+drills[key][0]+' · '+Math.round(score*100)+'%');return Math.max(0,p.skills[k]-before)}
const cityHours={home:[480,1380,90],park:[480,1380,45],psych:[480,1380,60],team:[480,1380,60],date:[480,1380,75],gift:[480,1380,30],clinic:[540,1080,45],cinema:[960,1350,120],talk:[480,1380,30],sofia:[600,1140,30],akira:[540,1080,30],victoria:[660,1200,30],luna:[960,1320,30],emilia:[600,1140,30],mia:[540,1200,30],dealer:[600,1140,30],agent:[540,1200,30]};
function cityMinute(s,id){const t=s.cityTimes?.[id];return Number.isInteger(t)&&t>=480&&t<=1380?t:480}
const districts=Object.freeze({home:'south',park:'south',stad:'north',academy:'north',clinic:'north',psych:'north',team:'center',date:'center',gift:'center',cinema:'center',dealer:'south',agent:'center'});
function cityPlace(s,id){const old=s.cityPlaces?.[id];return Object.hasOwn(districts,old)?old:'home'}
const travelMinutes=(from,to)=>from===to?0:districts[from]===districts[to]?15:30;
const matchConflict=(kickoff,end,place)=>Number.isInteger(kickoff)&&end+travelMinutes(place,'stad')>kickoff;
function travelOffer(s,id,to,kickoff=null){
 if(!pool(s).some(p=>p.id===id)||!Object.hasOwn(districts,to))return null;
 const from=cityPlace(s,id),now=cityMinute(s,id),minutes=travelMinutes(from,to);
 const arrival=now+minutes;
 const reason=arrival>1380?'closed':minutes&&!(to==='stad'&&Number.isInteger(kickoff))&&exhibitConflict(s,id,arrival,to)?'exhibit':minutes&&to!=='stad'&&matchConflict(kickoff,arrival,to)?'match':null;
 return {from,to,minutes,arrival,allowed:reason===null,...(reason?{reason}:{})};
}
function travel(s,id,to,kickoff=null){
 const q=travelOffer(s,id,to,kickoff);if(!q?.allowed||!q.minutes)return null;
 setCityMinute(s,id,q.arrival);s.cityPlaces??={};s.cityPlaces[id]=to;return q;
}
const vehicles=Object.freeze({
 sunset:{name:'Купе «Закат»',price:5000,mark:'#ffad72'},
 night:{name:'Хэтчбек «Ночь»',price:6800,mark:'#77aef9'}
});
function ownVehicle(s,id){return Object.hasOwn(vehicles,id)&&s.cityGarage?.includes(id)===true}
function equippedVehicle(s){return ownVehicle(s,s.cityRide)?vehicles[s.cityRide]:null}
function vehicleOffer(s,hero,id,kickoff=null){
 const v=Object.hasOwn(vehicles,id)?vehicles[id]:null;if(!v)return null;
 const h=cityStatus(s,hero,'dealer',kickoff);
 const reason=ownVehicle(s,id)?'owned':cityPlace(s,hero)!=='dealer'?'location':h.reason!=='ready'?h.reason:!Number.isSafeInteger(s.coins)||s.coins<v.price?'budget':'ready';
 return {...h,reason,price:v.price};
}
function buyVehicle(s,hero,id,kickoff=null){
 const q=vehicleOffer(s,hero,id,kickoff);if(q?.reason!=='ready')return false;
 postCoins(s,-q.price,vehicles[id].name,'city');s.cityGarage??=[];s.cityGarage.push(id);s.cityRide=id;setCityMinute(s,hero,q.now+q.duration);
 return true;
}
function equipVehicle(s,id){if(id!=='walk'&&!ownVehicle(s,id))return false;s.cityRide=id;return true}
const exhibitHours={from:1140,to:1200};
function exhibitStatus(s,id){
 const p=pool(s).find(q=>q.id===id);if(!p||bond(p,'emilia').chapter<2)return {state:'locked'};
 const e=s.exhibits?.[id],now=cityMinute(s,id),at=cityPlace(s,id);
 if(e?.seen)return {state:'seen',...e};
 if(!e?.day||e.day<s.day||e.day===s.day&&now>exhibitHours.from)return {state:'bookable',day:s.day+1};
 return {state:e.day>s.day?'booked':at==='cinema'?'ready':'travel',day:e.day,...exhibitHours};
}
function reserveExhibit(s,id){
 const p=exhibitStatus(s,id),loc=cityPlace(s,id);if(p.state!=='bookable'||!['park','cinema'].includes(loc))return null;
 s.exhibits??={};return s.exhibits[id]={day:p.day};
}
function cancelExhibit(s,id){
 if(!['booked','travel','ready'].includes(exhibitStatus(s,id).state))return false;
 delete s.exhibits[id];return true;
}
function attendExhibit(s,id,kickoff=null){
 const q=exhibitStatus(s,id),p=pool(s).find(p=>p.id===id);if(!p||q.state!=='ready'||matchConflict(kickoff,q.to,'cinema'))return null;
 const b=bond(p,'emilia'),candidate=b.last?.choice;
 const print=['«Город после свистка»','Подпись от Эмилии','Снимок без подписи'][candidate]??'Фотографии после финального свистка';
 const before=p.happy;p.happy=clamp(p.happy+8);p.stress=clamp(p.stress-6);setCityMinute(s,id,q.to);
 s.exhibits[id]={day:s.day,seen:true,print,mood:p.happy-before};log(s,p.name+' · выставка Эмилии');
 return s.exhibits[id];
}
const photoWalks=Object.freeze({
 light:Object.freeze({name:'Свет между деревьями',reply:'Эмилия замечает, как свет меняется от кадра к кадру.',focus:5,happy:4,stress:-3,trust:3}),
 together:Object.freeze({name:'Два взгляда на один кадр',reply:'Вы снимаете одно место по-разному и обсуждаете, почему выбрали эти ракурсы.',focus:2,happy:7,stress:-3,trust:5}),
 quiet:Object.freeze({name:'Прогулка без камеры',reply:'Эмилия убирает камеру. Сегодня не нужен ни один снимок.',focus:0,happy:5,stress:-8,trust:4})
});
function emiliaWalk(s,id,kickoff=null,arrival=null){
 const p=pool(s).find(p=>p.id===id),story=p&&bond(p,'emilia');if(!story||story.chapter<1)return {reason:'locked'};
 const receipt=s.emiliaWalks?.[id];if(receipt)return {...receipt,reason:'done'};
 const start=Math.max((arrival??cityMinute(s,id)),600),end=start+60;
 const reason=arrival===null&&cityPlace(s,id)!=='park'?'location':end>1080?'closed':
  matchConflict(kickoff,end,'park')?'match':exhibitConflict(s,id,end,'park')?'exhibit':'ready';
 return {reason,start,end};
}
function attendEmiliaWalk(s,id,choice,kickoff=null){
 const q=emiliaWalk(s,id,kickoff),o=Object.hasOwn(photoWalks,choice)?photoWalks[choice]:null;
 if(q.reason!=='ready'||!o)return null;
 const p=pool(s).find(p=>p.id===id),b=bond(p,'emilia'),trust=clamp(b.trust+o.trust);
 const effects={trust:trust-b.trust};
 for(const k of ['happy','focus','stress']){const prev=p[k];p[k]=clamp(prev+o[k]);effects[k]=p[k]-prev;}
 p.social.emilia={...b,trust};
 const receipt={day:s.day,start:q.start,end:q.end,choice,effects};
 s.emiliaWalks??={};s.emiliaWalks[id]=receipt;setCityMinute(s,id,q.end);
 log(s,p.name+' · прогулка с Эмилией: '+o.name);
 return receipt;
}
function lunaRehearsal(s,id,kickoff=null,arrival=null){
 const player=pool(s).find(p=>p.id===id),story=player&&bond(player,'luna');
 if(!story||story.chapter<2)return {reason:'locked'};
 const done=s.lunaRehearsals?.[id];if(done)return {...done,reason:'done'};
 const now=(arrival??cityMinute(s,id)),start=Math.max(now,720),end=start+60;
 const reason=s.day<=(story.last?.day??0)?'tomorrow':arrival===null&&cityPlace(s,id)!=='park'?'location':
  end>1020?'closed':matchConflict(kickoff,end,'park')?'match':exhibitConflict(s,id,end,'park')?'exhibit':'ready';
 return {reason,start,end};
}
function attendLunaRehearsal(s,id,kickoff=null){
 const slot=lunaRehearsal(s,id,kickoff);if(slot.reason!=='ready')return null;
 const p=pool(s).find(p=>p.id===id),before=p.focus,stress=p.stress;
 p.focus=clamp(p.focus+5);p.stress=clamp(p.stress-6);
 setCityMinute(s,id,slot.end);
 const receipt={day:s.day,start:slot.start,end:slot.end,focus:p.focus-before,stress:p.stress-stress};
 s.lunaRehearsals??={};s.lunaRehearsals[id]=receipt;
 log(s,p.name+' · репетиция Луны');
 return receipt;
}
const lunaFinales=Object.freeze({
 quiet:Object.freeze({name:'Послушать тихий финал',line:'Луна оставила финал почти без сопровождения. После последней ноты весь зал секунду молчал.',happy:7,focus:5,stress:-3}),
 pulse:Object.freeze({name:'Поддержать зал аплодисментами',line:'Луна предложила залу отбить ритм последнего припева. Из фойе было слышно, как публика продолжала хлопать.',happy:10,focus:0,stress:-6})
});
function lunaConcert(s,id,kickoff=null){
 const player=pool(s).find(p=>p.id===id),rehearsal=s.lunaRehearsals?.[id];
 if(!player||!rehearsal)return {reason:'locked'};
 const done=s.lunaConcerts?.[id];if(done)return {...done,reason:'done'};
 const start=Math.max(cityMinute(s,id),1020),end=start+45;
 const reason=s.day<=rehearsal.day?'tomorrow':cityPlace(s,id)!=='cinema'?'location':
  end>1230?'closed':matchConflict(kickoff,end,'cinema')?'match':exhibitConflict(s,id,end,'cinema')?'exhibit':'ready';
 return {reason,start,end};
}
function attendLunaConcert(s,id,choice,kickoff=null){
 const q=lunaConcert(s,id,kickoff),o=Object.hasOwn(lunaFinales,choice)?lunaFinales[choice]:null;
 if(q.reason!=='ready'||!o)return null;
 const p=pool(s).find(x=>x.id===id),effects={};
 for(const k of ['happy','focus','stress']){const before=p[k];p[k]=clamp(before+o[k]);effects[k]=p[k]-before;}
 const receipt={day:s.day,start:q.start,end:q.end,choice,effects};
 s.lunaConcerts??={};s.lunaConcerts[id]=receipt;setCityMinute(s,id,q.end);
 log(s,p.name+' · концерт Луны: '+o.name);
 return receipt;
}
const sofiaWalkChoices=Object.freeze({
 field:Object.freeze({label:'Помочь с репортажем о поле',reply:'«Запишу размеры и расписание. Твои слова не попадут в материал»',focus:6,stress:-3}),
 personal:Object.freeze({label:'Спросить, чего хочется ей',reply:'«Сегодня хочу говорить не о футболе. Диктофон оставлю в сумке»',focus:0,stress:-8})
});
function sofiaWalk(s,id,kickoff=null,arrival=null){
 const player=pool(s).find(p=>p.id===id);
 if(!player||bond(player,'sofia').chapter<2)return {reason:'locked'};
 const done=s.sofiaWalks?.[id];if(done)return {...done,reason:'done'};
 const played=leagueCityReceipt(s,id);
 if(!played)return {reason:'after-match'};
 const start=Math.max((arrival??cityMinute(s,id)),played.end),end=start+30;
 const reason=arrival===null&&cityPlace(s,id)!=='stad'?'location':end>1320?'closed':
  matchConflict(kickoff,end,'stad')?'match':exhibitConflict(s,id,end,'stad')?'exhibit':'ready';
 return {reason,start,end,match:played.key,opponent:played.opponent};
}
function attendSofiaWalk(s,id,kickoff=null,choice=null){
 if(choice!==null&&!Object.hasOwn(sofiaWalkChoices,choice))return null;
 const plan=choice&&sofiaWalkChoices[choice];
 const slot=sofiaWalk(s,id,kickoff);if(slot.reason!=='ready')return null;
 const p=pool(s).find(x=>x.id===id),before=p.stress;
 const focus=p.focus;
 p.stress=clamp(p.stress+(plan?.stress??-8));
 if(plan&&Number.isFinite(focus))p.focus=clamp(focus+plan.focus);
 setCityMinute(s,id,slot.end);
 const receipt={day:s.day,start:slot.start,end:slot.end,match:slot.match,opponent:slot.opponent,stress:p.stress-before,
  ...(plan?{choice,focus:p.focus-focus}:{})};
 s.sofiaWalks??={};s.sofiaWalks[id]=receipt;log(s,p.name+' · прогулка с Софией');
 return receipt;
}
const akiraCoffeeChoices=Object.freeze({
 football:{label:'Обсудить темп возвращения',reply:'Один спокойный день иногда полезнее ещё одного занятия.',focus:6,stress:-3},
 pause:{label:'Поговорить не о футболе',reply:'Хорошо. Сегодня можно не разбирать игру.',focus:0,stress:-8}
});
function akiraCoffee(s,id,kickoff=null,arrival=null){
 const p=pool(s).find(x=>x.id===id),story=p&&bond(p,'akira');
 if(!story||story.chapter<2)return {reason:'locked'};
 const done=s.akiraCoffeeVisits?.[id];if(done)return {...done,reason:'done'};
 const start=Math.max((arrival??cityMinute(s,id)),960),end=start+30;
 const reason=s.day<=(story.last?.day??0)?'tomorrow':arrival===null&&cityPlace(s,id)!=='date'?'location':
  end>1140?'closed':matchConflict(kickoff,end,'date')?'match':exhibitConflict(s,id,end,'date')?'exhibit':'ready';
 return {reason,start,end};
}
function attendAkiraCoffee(s,id,topic,kickoff=null){
 const slot=akiraCoffee(s,id,kickoff),o=Object.hasOwn(akiraCoffeeChoices,topic)?akiraCoffeeChoices[topic]:null;
 if(slot.reason!=='ready'||!o)return null;
 const p=pool(s).find(x=>x.id===id),before={focus:p.focus,stress:p.stress};
 p.focus=clamp(p.focus+o.focus);p.stress=clamp(p.stress+o.stress);
 setCityMinute(s,id,slot.end);
 const receipt={day:s.day,start:slot.start,end:slot.end,topic,focus:p.focus-before.focus,stress:p.stress-before.stress};
 s.akiraCoffeeVisits??={};s.akiraCoffeeVisits[id]=receipt;log(s,p.name+' · кофе с Акирой');
 return receipt;
}
const victoriaCollection=Object.freeze({
 dawn:'Виктория записывает: контрастные полосы лучше читаются издалека.',
 mint:'Виктория записывает: светлая форма лучше отделяется от тёмного газона.'
});
function victoriaShow(s,id,kickoff=null,arrival=null){
 const p=pool(s).find(x=>x.id===id),story=p&&bond(p,'victoria');
 if(!story||story.chapter<2||!s.kitUnlocked)return {reason:'locked'};
 const done=s.victoriaShows?.[id];if(done)return {...done,reason:'done'};
 const start=Math.max(arrival??cityMinute(s,id),780),end=start+45;
 const reason=s.day<=(story.last?.day??0)?'tomorrow':arrival===null&&cityPlace(s,id)!=='cinema'?'location':
  end>1020?'closed':matchConflict(kickoff,end,'cinema')?'match':exhibitConflict(s,id,end,'cinema')?'exhibit':'ready';
 return {reason,start,end};
}
function attendVictoriaShow(s,id,kit,kickoff=null){
 const slot=victoriaShow(s,id,kickoff);
 if(slot.reason!=='ready'||!Object.hasOwn(victoriaCollection,kit))return null;
 const receipt={day:s.day,start:slot.start,end:slot.end,kit};
 s.victoriaShows??={};s.victoriaShows[id]=receipt;setCityMinute(s,id,slot.end);
 log(s,'Выставка Виктории · '+kits[kit].name);
 return receipt;
}
const miaSessions=Object.freeze({
 technique:Object.freeze({name:'Точность под давлением',stat:'pass',energy:5,focus:5,confidence:0}),
 intensity:Object.freeze({name:'Рывки с остановкой',stat:'pace',energy:10,focus:0,confidence:5})
});
function miaPractice(s,id,kickoff=null,arrival=null){
 const p=pool(s).find(x=>x.id===id),story=p&&bond(p,'mia');
 if(!story||story.chapter<2)return {reason:'locked'};
 const done=s.miaPractices?.[id];if(done)return {...done,reason:'done'};
 const start=Math.max(arrival??cityMinute(s,id),600),end=start+45;
 const plan=s.trainingPlan?.[id],rest=plan?.week===Math.floor((s.day-1)/7)&&plan.days?.[(s.day-1)%7]?.mode==='rest';
 const reason=s.day<=(story.last?.day??0)?'tomorrow':inRehab(p,s.day)?'injury':rest?'rest':p.energy<20?'energy':
  arrival===null&&cityPlace(s,id)!=='team'?'location':end>1080?'closed':
  matchConflict(kickoff,end,'team')?'match':exhibitConflict(s,id,end,'team')?'exhibit':'ready';
 return {reason,start,end};
}
function attendMiaPractice(s,id,key,kickoff=null){
 const slot=miaPractice(s,id,kickoff),o=Object.hasOwn(miaSessions,key)?miaSessions[key]:null;
 if(slot.reason!=='ready'||!o)return null;
 const p=pool(s).find(x=>x.id===id),old=p.skills[o.stat],focus=p.focus,confidence=p.conf;
 const next=Math.max(old,Math.min(potential(p),old+.75));
 if(next>old){initializeSkills(p);changeSkill(p,o.stat,next,s.day);p.skillDays[o.stat]=s.day;}
 p.last=s.day;p.focus=clamp(focus+o.focus);p.conf=clamp(confidence+o.confidence);
 p.energy-=o.energy;
 const receipt={day:s.day,start:slot.start,end:slot.end,key,energy:o.energy,gain:p.skills[o.stat]-old,focus:p.focus-focus,confidence:p.conf-confidence};
 s.miaPractices??={};s.miaPractices[id]=receipt;setCityMinute(s,id,slot.end);
 log(s,p.name+' · тренировка с Мией');
 return receipt;
}
const outingRules=Object.freeze({
 emilia:['park',emiliaWalk],luna:['park',lunaRehearsal],sofia:['stad',sofiaWalk],akira:['date',akiraCoffee],victoria:['cinema',victoriaShow],mia:['team',miaPractice]
});
function outingOffer(s,id,key,kickoff=null){
 if(!Object.hasOwn(outingRules,key))return {reason:'locked'};
 const [pin,check]=outingRules[key],current=check(s,id,kickoff);
 if(current.reason!=='location')return current;
 const route=travelOffer(s,id,pin,kickoff);
 if(!route?.allowed)return {reason:route?.reason??'closed',route};
 return {...check(s,id,kickoff,route.arrival),route};
}
function exhibitConflict(s,id,end,projectedPlace=cityPlace(s,id)){
 const r=s.exhibits?.[id],now=cityMinute(s,id);
 return r?.day===s.day&&!r.seen&&now<=exhibitHours.from&&end+travelMinutes(projectedPlace,'cinema')>exhibitHours.from;
}
function leagueCityFinish(s,m){
 const x=m.cityFixture,key=m.worldKey??m.cupKey??m.fixture;
 if(m.phase!=='FINISHED'||!x||x.day!==s.day||!key||x.key!==key||![900,1080,1200].includes(x.kickoff))return null;
 const played=new Set([...(m.players??[]),...(m.exited??[])].filter(p=>p.team===0).map(p=>p.id));
 const known=new Set(pool(s).map(p=>p.id));
 const ids=(x.participants===true?[...played]:[x.id]).filter(id=>played.has(id)&&known.has(id));
 const records=[];
 for(const id of ids){
  const before=cityMinute(s,id),previous=leagueCityReceipt(s,id);
  if(previous?.key===key){records.push(previous);continue;}
  const end=Math.min(1380,Math.max(x.participants===true?0:before,x.kickoff+(m.extraTime?150:120)));
  const record={id,day:s.day,key,kind:m.worldKey?'world':m.cupKey?'cup':'league',start:x.kickoff,end,opponent:m.opponentName??'Соперник'};
  if(!previous||previous.start<=record.start){
   s.cityLeague??={};s.cityLeague[id]=record;
  }
  if(end>=before){setCityMinute(s,id,end);s.cityPlaces??={};s.cityPlaces[id]='stad';}
  records.push(record);
 }
 return records.find(r=>r.id===x.id)??records[0]??null;
}
function leagueCityReceipt(s,id){const x=s.cityLeague?.[id];return x?.day===s.day?x:null;}
function fanGreeting(s,id,kickoff=null){
 const hero=pool(s).find(p=>p.id===id),played=leagueCityReceipt(s,id);
 if(!hero||!played||!s.gateHistory?.some(r=>r.key===played.key))return {reason:'locked'};
 const done=s.fanGreetings?.[id];if(done?.key===played.key)return {...done,reason:'done'};
 const start=Math.max(cityMinute(s,id),played.end),end=start+30;
 const reason=cityPlace(s,id)!=='stad'?'location':end>1380?'closed':
  matchConflict(kickoff,end,'stad')?'match':exhibitConflict(s,id,end,'stad')?'exhibit':'ready';
 return {reason,start,end,key:played.key,motivation:Math.max(0,Math.min(15,100-hero.mot))};
}
function greetFans(s,id,kickoff=null){
 const q=fanGreeting(s,id,kickoff);if(q.reason!=='ready')return null;
 const hero=pool(s).find(x=>x.id===id);
 hero.mot=clamp(hero.mot+q.motivation);setCityMinute(s,id,q.end);
 const receipt={day:s.day,key:q.key,start:q.start,end:q.end,motivation:q.motivation};
 s.fanGreetings??={};s.fanGreetings[id]=receipt;log(s,hero.name+' · поблагодарил трибуны');
 return receipt;
}
function timedTrainingOffer(s,id,kickoff=null,earliest=480){
 const now=cityMinute(s,id),start=Math.max(now,earliest),end=start+60,booking=s.exhibits?.[id];
 const active=booking?.day===s.day&&!booking.seen&&now<=exhibitHours.from;
 const travel=active?travelMinutes(cityPlace(s,id),'cinema'):0;
 const leaveBy=active?exhibitHours.from-travel:null;
 const matchTravel=Number.isInteger(kickoff)?travelMinutes(cityPlace(s,id),'stad'):null;
 const matchLeave=matchTravel===null?null:kickoff-matchTravel;
 const reason=!pool(s).some(p=>p.id===id)?'missing':end>1380?'closed':active&&end>exhibitHours.from?'exhibit':active&&end>leaveBy?'travel':matchLeave!==null&&end>matchLeave?'match':'ready';
 return {start,end,reason,travel,leaveBy,...(matchLeave===null?{}:{kickoff,matchLeave,matchTravel})};
}
function trainingAgenda(s,id){
 const agenda=s.trainingHours;
 return agenda?.day===s.day&&Array.isArray(agenda.byPlayer?.[id])?agenda.byPlayer[id].slice(-9):[];
}
function cityAgenda(s,id,match=null){
 const out=trainingAgenda(s,id).map((r,i)=>({id:'train:'+i,kind:'training',label:r.key==='duo'?'Пас по сигналу':drills[r.key]?.[0]??'Тренировка',start:r.start,end:r.end,status:'done'}));
 const rest=s.homeRests?.[id];
 if(rest?.day===s.day&&Object.hasOwn(homeRestModes,rest.mode))out.push({id:'home-rest',kind:'social',label:homeRestModes[rest.mode].name,start:rest.start,end:rest.end,status:'done'});
 const gift=s.cityGifts?.[id];
 if(gift?.day===s.day&&Object.hasOwn(gifts,gift.item))out.push({id:'emilia-gift',kind:'social',label:'Подарок Эмилии · '+gifts[gift.item].name,start:gift.start,end:gift.end,status:'done'});
 const walk=s.emiliaWalks?.[id];
 if(walk?.day===s.day)out.push({id:'emilia-walk',kind:'social',label:'Прогулка с Эмилией',start:walk.start,end:walk.end,status:'done'});
 const rehearsal=s.lunaRehearsals?.[id];
 if(rehearsal?.day===s.day)out.push({id:'luna-rehearsal',kind:'social',label:'Репетиция Луны',start:rehearsal.start,end:rehearsal.end,status:'done'});
 const concert=s.lunaConcerts?.[id];
 if(concert?.day===s.day)out.push({id:'luna-concert',kind:'social',label:'Концерт Луны',start:concert.start,end:concert.end,status:'done'});
 const sofia=s.sofiaWalks?.[id];
 if(sofia?.day===s.day)out.push({id:'sofia-walk',kind:'social',label:'Прогулка с Софией',start:sofia.start,end:sofia.end,status:'done'});
 const coffee=s.akiraCoffeeVisits?.[id];
 if(coffee?.day===s.day)out.push({id:'akira-coffee',kind:'social',label:'Кофе с Акирой',start:coffee.start,end:coffee.end,status:'done'});
 const show=s.victoriaShows?.[id];
 if(show?.day===s.day)out.push({id:'victoria-show',kind:'social',label:'Выставка Виктории',start:show.start,end:show.end,status:'done'});
 const mia=s.miaPractices?.[id];
 if(mia?.day===s.day)out.push({id:'mia-practice',kind:'social',label:'Тренировка с Мией',start:mia.start,end:mia.end,status:'done'});
 const fans=s.fanGreetings?.[id];
 if(fans?.day===s.day)out.push({id:'fan-greeting',kind:'social',label:'Встреча с болельщиками',start:fans.start,end:fans.end,status:'done'});
 const hero=pool(s).find(p=>p.id===id);
 if(hero)for(const [key,n] of Object.entries(social))for(const r of dialogueHistory(hero,key)){
  if(r.day===s.day&&Number.isInteger(r.start)&&Number.isInteger(r.end))
   out.push({id:'dialogue:'+key+':'+r.chapter,kind:'social',label:'Разговор · '+n.name,start:r.start,end:r.end,status:'done'});
 }
 const played=leagueCityReceipt(s,id);
 if(played)out.push({id:played.key,kind:'match',label:played.opponent,start:played.start,end:played.end,status:'done'});
 if(match&&Number.isInteger(match.kickoff)&&match.key!==played?.key)
  out.push({id:match.key,kind:'match',label:match.label??'Матч',start:match.kickoff,end:null,status:'planned'});
 const e=s.exhibits?.[id];
 if(e?.day===s.day)out.push({id:'exhibit',kind:'exhibit',label:'Выставка Эмилии',start:exhibitHours.from,end:exhibitHours.to,status:e.seen?'done':cityMinute(s,id)>exhibitHours.from?'missed':'planned'});
 return out.sort((a,b)=>a.start-b.start||a.end-b.end||a.id.localeCompare(b.id));
}
function timedTrain(s,id,key,score,kickoff=null){
 const slot=timedTrainingOffer(s,id,kickoff);
 if(slot.reason!=='ready')return null;
 const gain=train(s,id,key,score);
 if(gain===null)return null;
 const receipt={key,gain,start:slot.start,end:slot.end};
 recordTrainingSlot(s,id,receipt);
 return {gain,start:slot.start,end:slot.end};
}
function recordTrainingSlot(s,id,receipt){
 setCityMinute(s,id,receipt.end);
 if(s.trainingHours?.day!==s.day)s.trainingHours={day:s.day,byPlayer:{}};
 s.trainingHours.byPlayer[id]=[...trainingAgenda(s,id),receipt].slice(-9);
}
const gifts=Object.freeze({
 book:Object.freeze({name:'Фотоальбом',price:120,interest:7,reply:'Спасибо. Здесь есть место и для снимков с нашей выставки.'}),
 flowers:Object.freeze({name:'Букет',price:90,interest:5,reply:'Спасибо за цветы. Поставлю их рядом с фотоаппаратом.'}),
 postcard:Object.freeze({name:'Открытка',price:35,interest:3,reply:'Спасибо. Оставлю её на столе в фотолаборатории.'})
});
function giftOffer(s,id,item,kickoff=null){
 const g=Object.hasOwn(gifts,item)?gifts[item]:null,p=pool(s).find(x=>x.id===id);
 if(!g||!p||bond(p,'emilia').chapter<1)return {reason:'locked'};
 const previous=s.cityGifts?.[id];if(previous?.day===s.day)return {...previous,reason:'used'};
 if(cityPlace(s,id)!=='gift')return {reason:'location'};
 const start=Math.max(cityMinute(s,id),660),end=start+30;
 const reason=s.visits[id+':gift']?'used':end>1200?'closed':matchConflict(kickoff,end,'gift')?'match':
  exhibitConflict(s,id,end,'gift')?'exhibit':s.coins<g.price?'budget':'ready';
 return {reason,start,end,price:g.price,interest:clamp(bond(p,'emilia').interest+g.interest)-bond(p,'emilia').interest};
}
function giveGift(s,id,item,kickoff=null){
 const q=giftOffer(s,id,item,kickoff);if(q.reason!=='ready')return null;
 const p=pool(s).find(x=>x.id===id),g=gifts[item],original=bond(p,'emilia');
 const receipt={day:s.day,item,price:q.price,interest:q.interest,start:q.start,end:q.end};
 postCoins(s,-q.price,'Подарок Эмилии · '+g.name,'city');p.social.emilia={...original,interest:original.interest+q.interest};
 s.cityGifts??={};s.cityGifts[id]=receipt;s.visits[id+':gift']=true;setCityMinute(s,id,q.end);
 log(s,p.name+' · подарок Эмилии: '+g.name);
 return receipt;
}
function projectedCityStatus(s,id,key,kickoff,now,place){
 const h=Object.hasOwn(cityHours,key)?cityHours[key]:null,p=pool(s).find(x=>x.id===id);if(!h||!p)return {reason:'missing'};
 const [opens,closes,duration]=h,loc=Object.hasOwn(locations,key)?locations[key]:null;
 const reason=loc&&s.visits[id+':'+key]?'used':loc&&s.coins<loc[2]?'budget':matchConflict(kickoff,Math.max(now,opens)+duration,place)?'match':now<opens?'early':now+duration>closes?'closed':exhibitConflict(s,id,now+duration,place)?'exhibit':'ready';
 return {reason,now,opens,closes,duration}
}
function cityStatus(s,id,key,kickoff=null){return projectedCityStatus(s,id,key,kickoff,cityMinute(s,id),cityPlace(s,id))}
function recoveryOffer(s,id,to,kickoff=null){
 if(!['home','psych','park'].includes(to))return null;
 const route=travelOffer(s,id,to,kickoff);
 if(!route?.allowed)return null;
 const status=projectedCityStatus(s,id,to,kickoff,route.arrival,to);
 if(status.reason!=='ready')return {reason:status.reason};
 const p=pool(s).find(x=>x.id===id),v=locations[to];
 const effects=Object.fromEntries([['energy',v[3]],['happy',v[4]],['mot',v[5]],['stress',v[6]],['focus',to==='psych'?9:0]].map(([k,n])=>[k,clamp(p[k]+n)-p[k]]));
 return {reason:'ready',from:route.arrival,to:route.arrival+status.duration,price:v[2],effects};
}
const homeRestModes=Object.freeze({
 short:Object.freeze({name:'Отдохнуть час',minutes:60,energy:30,happy:4,stress:-15}),
 nap:Object.freeze({name:'Вздремнуть два часа',minutes:120,energy:42,happy:6,stress:-18}),
 long:Object.freeze({name:'Отдохнуть четыре часа',minutes:240,energy:56,happy:8,stress:-23}),
 sleep:Object.freeze({name:'Выспаться восемь часов',minutes:480,energy:75,happy:10,stress:-28})
});
function homeRestOffer(s,id,mode,kickoff=null){
 const p=pool(s).find(x=>x.id===id),v=Object.hasOwn(homeRestModes,mode)?homeRestModes[mode]:null;
 if(!p||!v)return {reason:'missing'};
 const from=cityMinute(s,id),to=from+v.minutes,[open,close]=cityHours.home;
 const reason=cityPlace(s,id)!=='home'?'location':s.visits[id+':home']?'used':
  from<open?'early':to>close?'closed':matchConflict(kickoff,to,'home')?'match':exhibitConflict(s,id,to,'home')?'exhibit':'ready';
 const effects=Object.fromEntries(['energy','happy','stress'].map(k=>[k,clamp(p[k]+v[k])-p[k]]));
 return {reason,from,to,price:0,effects};
}
function takeHomeRest(s,id,mode,kickoff=null){
 const q=homeRestOffer(s,id,mode,kickoff);if(q.reason!=='ready')return null;
 const p=pool(s).find(x=>x.id===id);
 for(const [k,n] of Object.entries(q.effects))p[k]+=n;
 setCityMinute(s,id,q.to);s.visits[id+':home']=true;
 const receipt={day:s.day,start:q.from,end:q.to,mode,effects:q.effects};
 s.homeRests??={};s.homeRests[id]=receipt;log(s,p.name+' · '+homeRestModes[mode].name);
 return receipt;
}
function setCityMinute(s,id,t){s.cityTimes??={};s.cityTimes[id]=t}
function waitCity(s,id,key,kickoff=null){const x=cityStatus(s,id,key,kickoff);if(x.reason!=='early'||exhibitConflict(s,id,x.opens))return false;setCityMinute(s,id,x.opens);return true}
const locations={home:['Дом','Отдохнуть',0,30,4,0,-15],park:['Парк','Прогуляться',0,7,10,3,-8],psych:['Спортивный психолог','Записаться на занятие',0,0,0,9,-19],team:['Клубная база','Командная встреча',0,-4,8,7,-4],date:['Кафе у стадиона','Встретиться с Эмилией',60,-5,15,4,-10],clinic:['Клиника','Восстановительная процедура',0,12,0,0,-7],cinema:['Кинотеатр','Посмотреть фильм',40,4,17,0,-9]};
function visit(s,id,k,kickoff=null){const p=pool(s).find(x=>x.id===id), l=locations[k];const t=cityStatus(s,id,k,kickoff);if(!l||!p||t.reason!=='ready')return false;setCityMinute(s,id,t.now+t.duration);s.visits[id+':'+k]=true;postCoins(s,-l[2],l[1],'city');p.energy=clamp(p.energy+l[3]);p.happy=clamp(p.happy+l[4]);p.mot=clamp(p.mot+l[5]);p.stress=clamp(p.stress+l[6]);if(k==='team')p.bond=clamp(p.bond+10);if(k==='clinic'){if(inRehab(p,s.day))p.injuryUntil=Math.max(s.day+1,p.injuryUntil-1);p.medicalUntil=Math.max(p.medicalUntil??0,s.day+1,p.injuryUntil??0);}if(k==='psych'){p.focus=clamp(p.focus+9);p.medicalUntil=s.day+1}if(k==='date')p.relation=clamp((p.relation??15)+10);log(s,p.name+' · '+l[1]);return true}
const spots=[[6,34],[23,9],[20,25],[20,43],[23,59],[36,15],[41,34],[36,53],[51,34],[50,15],[50,53]];
const startingSpot=i=>Number.isInteger(i)&&i>=0&&i<spots.length?[...spots[i]]:null;
function rand(m){m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296}
function kickoff(m,t){for(const p of m.players){p.x=p.hx;p.y=p.hy}const p=m.players.find(p=>p.team===t&&p.slot===8);p.x=52.5-(p.team===0?.45:-.45);p.y=34;m.owner=p.id;m.ball={x:p.x,y:p.y,vx:0,vy:0};m.control=t===0?p.id:m.players.find(p=>p.team===0&&p.slot===6).id;m.cool=2;m.ai=0;m.snap=null}
const pairKey=(a,b)=>[a,b].sort().join(':');
const surfaces=Object.freeze({
 aurora:Object.freeze({name:'Натуральный газон',speed:1,wet:1}),
 'aurora-drain':Object.freeze({name:'Газон с дренажом',speed:.98,wet:1.08}),
 port:Object.freeze({name:'Плотный искусственный газон',speed:1.04,wet:.99}),
 garden:Object.freeze({name:'Мягкий газон',speed:.96,wet:.94}),
 ember:Object.freeze({name:'Гибридный газон',speed:1.02,wet:.98}),
 coastal:Object.freeze({name:'Упругий синтетический газон',speed:1.06,wet:.98}),
 deep:Object.freeze({name:'Густой натуральный газон',speed:.95,wet:.90})
});
const surface=(key)=>Object.hasOwn(surfaces,key)?surfaces[key]:surfaces.aurora;
function surfaceSpeed(key,weatherKey){const p=surface(key);return p.speed*(['дождь','гроза'].includes(weatherKey)?p.wet:1);}
function match(s,rows,seed){const m={players:[],links:{...s.links},playStyle:s.playStyle??'balanced',seed:seed>>>0,time:0,duration:116,half:1,phase:'LIVE',score:[0,0],weather:s.weather,cool:0,ai:0,log:[],events:[],superUsed:{},serial:0,snap:null,restart:0,lastTouch:0,matchId:'M'+s.nextMatch+'-'+(seed>>>0)};for(let t=0;t<2;t++)for(let i=0;i<11;i++){const p=t?profile(rows[i+11]):structuredClone(s.p[i]), [hx,hy]=spots[i];m.players.push({...p,team:t,slot:i,number:i+1,x:t?105-hx:hx,y:hy,hx:t?105-hx:hx,hy,spent:0})}kickoff(m,0);return m}
const get=(m,id)=>m.players.find(p=>p.id===id), dir=(m,p)=>(p.team===0?1:-1)*(m.half===1?1:-1), nearest=(a,arr)=>arr.reduce((v,p)=>!v||dist(a,p)<dist(a,v)?p:v,null);
function kick(m,p,x,y,power=20){const d=Math.hypot(x-p.x,y-p.y)||1;m.owner=null;m.lastTouch=p.team;m.ball={x:p.x,y:p.y,vx:(x-p.x)/d*power,vy:(y-p.y)/d*power};m.cool=.8}
function notice(m,t){m.log.unshift(t);m.log.length=Math.min(6,m.log.length)}
function goal(m,team){if(m.phase!=='LIVE')return;m.score[team]++;notice(m,team===0?'ГОЛ! Атлетик Рэй':'Гол · '+(m.opponentName||'Норд Юнайтед'));m.phase='RESTART';m.restart=1.5;m.restartTeam=1-team;m.goalPulse=2}
function select(m){const o=get(m,m.owner);const a=m.players.filter(p=>p.team===0&&p.id!==m.control);m.control=nearest(o?.team===1?o:m.ball,a)?.id??m.control}
const lane=(p,t)=>{const a=t.x-p.x,b=t.y-p.y,d=a*a+b*b||1;return o=>{const z=((o.x-p.x)*a+(o.y-p.y)*b)/d;return z>.03&&z<.97&&Math.hypot(o.x-p.x-z*a,o.y-p.y-z*b)<2.1}};
const kinds={pass:['Короткий пас','Пас сквозь пространство'],dribble:['Обводка','Призрачная обводка'],shot:['Удар','Удар дракона'],hold:['Удержать мяч'],tackle:['Отбор','Стальной заслон'],contain:['Сопровождать'],save:['Сейв','Руки титана']};
function open(m,mode){if(m.phase!=='LIVE')return false;const p=get(m,m.control),o=get(m,m.owner);if(!p)return false;const atk=o?.id===p.id;
if((!atk&&(!o||o.team===0||dist(p,o)>7))||(mode==='with'&&!atk))return false;
const foe=atk?nearest(p,m.players.filter(z=>z.team!==p.team)):o;
let mates=m.players.filter(z=>z.team===0&&z.id!==p.id&&dist(z,p)<37).sort((a,b)=>(dist(a,p)-.45*(a.x-p.x)*dir(m,p))-(dist(b,p)-.45*(b.x-p.x)*dir(m,p)));
let t=get(m,m.target);if(!t||t.team!==0||t.id===p.id||dist(t,p)>42)t=mates[0];
const ef=(x,k)=>skill(x,k,m.weather,x.spent), prob=(a,d,k)=>clamp(sigmoid(a-d+clamp(k,-25,25)),.03,.97);
const f=atk?dir(m,p):dir(m,foe), goalPt={x:f===1?105:0,y:34}, d=dist(p,goalPt);
const g=m.players.find(z=>z.team!==p.team&&z.role==='GK'),opps=m.players.filter(z=>z.team!==p.team&&z.role!=='GK');
const path=t?opps.filter(lane(p,t)).length:0, pressure=opps.filter(z=>dist(z,p)<4).length;
const shotParts=(bonus)=>{const target=clamp(sigmoid(.72*ef(p,'shot')+.16*ef(p,'hold')+.12*p.focus-35-.83*d-.25*Math.abs(p.y-34)+bonus),.04,.98);
const block=opps.some(lane(p,goalPt))?prob(.6*ef(foe,'tackle')+.4*ef(foe,'hold'),ef(p,'shot'),-14):0;
const save=prob(.7*ef(g,'save')+.3*g.focus,.8*ef(p,'shot')+.2*p.conf,-15-bonus+.26*d);
return [target,block,save]};
const opts=[];
function add(k,chance,superMove=false,parts=null){if(chance<=0)return;opts.push({k,p:chance,super:superMove,label:kinds[k][superMove?1:0],parts})}
const allow=!m.superUsed[p.id]&&p.energy-p.spent>=24;
if(atk){
if(t){add('pass',prob(.65*ef(p,'pass')+.35*ef(p,'hold'),ef(foe,'tackle'),20-.40*dist(t,p)-9*path));if(allow&&p.role==='MF')add('pass',prob(.65*ef(p,'pass')+.35*ef(p,'hold'),ef(foe,'tackle'),34-.4*dist(t,p)-7*path),true)}
add('dribble',prob(.55*ef(p,'dribble')+.25*ef(p,'pace')+.20*ef(p,'hold'),.66*ef(foe,'tackle')+.34*ef(foe,'hold')+Math.min(15,Math.max(0,pressure-1)*9),9-(m.weather==='дождь'?5:0)));
if(allow&&p.role==='FW')add('dribble',prob(ef(p,'dribble'),ef(foe,'tackle'),24-pressure*3),true);
if(d<43){const g0=shotParts(0);add('shot',g0[0]*(1-g0[1])*(1-g0[2]),false,g0);if(allow&&p.role==='FW'){const g1=shotParts(13);add('shot',g1[0]*(1-g1[1])*(1-g1[2]),true,g1)}}
add('hold',prob(ef(p,'hold'),.75*ef(foe,'tackle')+.25*ef(foe,'pace'),12));
}else{
add('tackle',prob(.72*ef(p,'tackle')+.28*ef(p,'pace'),.65*ef(foe,'hold')+.35*ef(foe,'dribble'),12-2*dist(p,foe)));
if(allow&&p.role==='DF')add('tackle',prob(ef(p,'tackle'),ef(foe,'hold'),24-dist(p,foe)),true);
if(p.role==='GK'){add('save',prob(ef(p,'save'),ef(foe,'shot'),12));if(allow)add('save',prob(ef(p,'save'),ef(foe,'shot'),25),true)}add('contain',.97)
}
m.snap={id:++m.serial,p:p.id,foe:foe.id,target:t?.id,opts,d,pressure,weather:m.weather};m.phase='DECISION';return true
}
function resolve(m,id,index){if(m.phase!=='DECISION'||m.snap?.id!==id||!m.snap.opts[index])return null;const s=m.snap,o=s.opts[index],p=get(m,s.p),f=get(m,s.foe),t=get(m,s.target);let yes=false;let outcome='';
if(o.parts){const [target,block,save]=o.parts;yes=rand(m)<target;outcome=yes?'створ':'мимо';if(yes&&block>0&&rand(m)<block){yes=false;outcome='блок'}if(yes&&rand(m)<save){yes=false;outcome='сейв'}if(yes)outcome='гол'}else yes=rand(m)<o.p;
m.phase='LIVE';m.snap=null;m.cool=2.2;if(o.super){m.superUsed[p.id]=true;p.spent+=16;m.cinematic={label:o.label,name:p.name,yes,left:1.05}}
if(o.k==='shot'){if(yes)goal(m,0);else{const other=outcome==='сейв'?m.players.find(z=>z.team===1&&z.role==='GK'):f;if(outcome==='мимо'){m.lastTouch=0;restart(m,1,dir(m,p)>0?99:6,34,'Удар от ворот')}else m.owner=other.id}}
if(o.k==='pass'){m.owner=yes&&t?t.id:f.id;if(yes&&t)m.control=t.id}
if(o.k==='dribble'){if(yes){p.x=clamp(p.x+dir(m,p)*5.5,1,104);p.y=clamp(p.y+(p.y>=f.y?1:-1)*2.5,2,66)}else m.owner=f.id}
if(o.k==='hold'&&!yes)m.owner=f.id;
if((o.k==='save'||o.k==='tackle')&&yes)m.owner=p.id;
if(o.k==='contain'&&yes){f.x-=dir(m,f)*2;m.ai=0;}
if(!outcome)outcome=yes?'успех':'неудача';notice(m,o.label+' · '+outcome+' · '+Math.round(o.p*100)+'%');
const ev={id,action:o.k,super:o.super,shown:o.p,yes,outcome,at:m.time};m.events.push(ev);return ev
}
function restart(m,t,x,y,label){m.phase='RESTART';m.restart=.85;m.restartTeam=t;m.freeRestart={x,y};notice(m,label)}
function move(p,x,y,sp,dt){const d=Math.hypot(x-p.x,y-p.y);if(d>.01){const v=Math.min(d,sp*dt);p.x+=v*(x-p.x)/d;p.y+=v*(y-p.y)/d}}
function step(m,dt,input={}){if(m.cinematic){m.cinematic.left-=dt;if(m.cinematic.left<=0)m.cinematic=null;return}
if(m.phase==='RESTART'){m.restart-=dt;if(m.restart<=0){const a=m.freeRestart;if(a){const z=nearest(a,m.players.filter(z=>z.team===m.restartTeam));z.x=a.x;z.y=a.y;m.owner=z.id;m.ball={...a,vx:0,vy:0};m.control=m.restartTeam===0?z.id:m.control;m.freeRestart=null;m.cool=1.3;m.ai=0}else kickoff(m,m.restartTeam);m.phase='LIVE'}return}
if(m.phase!=='LIVE')return;
m.time+=dt;
if(m.time>=m.duration){m.time=m.duration;m.phase='FINISHED';return}
if(m.half===1&&m.time>=m.duration/2){m.half=2;for(const p of m.players)p.hx=105-p.hx;m.phase='HALF_TIME';notice(m,'Перерыв · команды меняются воротами');return}
m.cool=Math.max(0,m.cool-dt);const p=get(m,m.control),o=get(m,m.owner),b=m.ball,w=weather[m.weather],sprint=!!input.sprint;
if(p){let x=input.x||0,y=input.y||0,sz=Math.max(1,Math.hypot(x,y));if(x||y){const v=(3.9+skill(p,'pace',m.weather,p.spent)*.029)*(sprint&&p.energy-p.spent>12?1.27:1)*w.speed*(o?.id===p.id?.92:1);p.x=clamp(p.x+x/sz*v*dt,.25,104.75);p.y=clamp(p.y+y/sz*v*dt,.25,67.75);p.spent=clamp(p.spent+dt*(sprint?.54:.17)*w.drain,0,p.energy)}}
const bs=o||b;
for(const z of m.players){if(z.id===m.control)continue;const d=dir(m,z),speed=(3.1+skill(z,'pace',m.weather,z.spent)*.024)*w.speed;
if(z.role==='GK'&&z.id!==o?.id){move(z,d>0?4.7:100.3,clamp(bs.y,28.7,39.3),speed,dt);continue}
if(o?.id===z.id){move(z,clamp(z.x+d*8,1,104),34+(z.hy-34)*.23,speed*.87,dt);continue}
const press=nearest(bs,m.players.filter(t=>t.team===z.team&&t.role!=='GK'&&t.id!==m.control));
if(press?.id===z.id&&(!o||o.team!==z.team)){move(z,clamp(bs.x,1,104),clamp(bs.y,1,67),speed*1.03,dt);continue}
move(z,clamp(z.hx+(bs.x-52)*.36+d*(o?.team===z.team?5:0),2,103),clamp(z.hy+(bs.y-34)*.26,2,66),speed*.72,dt)
}
if(o){b.x=o.x+dir(m,o)*.52;b.y=o.y+.42;
if(o.team===0&&o.id===p?.id&&m.cool<=0){const f=nearest(o,m.players.filter(z=>z.team===1));if(dist(o,f)<2.5){open(m,'with');return}}
if(o.team===1){m.ai+=dt;const defend=p&&dist(p,o)<2.4;if(defend&&m.cool<=0&&open(m,'def'))return;
const gd=dir(m,o)>0?105-o.x:o.x;
if((gd<20&&m.ai>.85)||(m.ai>3.1)){
m.ai=0;if(gd<24&&o.role!=='GK'){const keeper=m.players.find(z=>z.team===0&&z.role==='GK');const pp=clamp(sigmoid(skill(o,'shot',m.weather,o.spent)-.55*skill(keeper,'save',m.weather,keeper.spent)-.8*gd-16),.08,.75);if(rand(m)<pp)kick(m,o,dir(m,o)>0?106:-1,31.2+rand(m)*5.6,22);else{m.owner=keeper.id;m.control=keeper.id;notice(m,'Кай Шторм · сейв');m.cool=1.5}}
else{let t=m.players.filter(z=>z.team===1&&z.id!==o.id&&z.role!=='GK'&&dist(z,o)<39).sort((a,v)=>(dist(o,a)-.8*dir(m,o)*a.x)-(dist(o,v)-.8*dir(m,o)*v.x))[0];if(t)kick(m,o,t.x,t.y,21)}
}}
}else{
b.x+=b.vx*dt;b.y+=b.vy*dt;const drag=Math.max(.4,1-w.roll*dt*.2);b.vx*=drag;b.vy*=drag;
if(b.x<0||b.x>105){const homeRight=m.half===1,goalTeam=(b.x>105)===homeRight?0:1;if(Math.abs(b.y-34)<3.66){goal(m,goalTeam);return}
const attacking=m.lastTouch===goalTeam;restart(m,attacking?1-goalTeam:goalTeam,attacking?(b.x<0?6:99):(b.x<0?.65:104.35),attacking?34:(b.y<34?.65:67.35),attacking?'Удар от ворот':'Угловой');return}
if(b.y<0||b.y>68){restart(m,1-m.lastTouch,clamp(b.x,1,104),b.y<0?.6:67.4,'Вбрасывание');return}
let z=nearest(b,m.players);if(m.cool<.54&&dist(z,b)<(z.role==='GK'?1.65:1.15)){m.owner=z.id;if(z.team===0)m.control=z.id;m.cool=1.1;m.ai=0}
}
}
function half(m){if(m.phase!=='HALF_TIME')return false;kickoff(m,1);m.phase='LIVE';return true}
function matchCondition(s,m,result,{finalVictory=false}={}){
 const titleWon=finalVictory&&result>0;
 if(titleWon)m.titleMorale=true;
 if(m.links)s.links={...s.links,...m.links};
 for(const p of pool(s)){const on=get(m,p.id)??m.exited?.find(x=>x.id===p.id);if(!on)continue;
  const spent=on.spent??0,portion=on.entered>0||on.exited>0?.5:1;p.energy=clamp(p.energy-5*portion-spent*.37);
  const mind=(key,lo,hi)=>Number.isFinite(on.goalMind?.[key])?clamp(on.goalMind[key],lo,hi):0;
  const miss=(key,lo,hi)=>Number.isFinite(on.missMind?.[key])?clamp(on.missMind[key],lo,hi):0;
  p.happy=clamp(p.happy+(titleWon?20:result>0?9:result===0?2:-5)+mind('happy',0,5)+miss('happy',-3,0));
  p.conf=clamp(p.conf+(titleWon?15:result>0?6:result===0?1:-4)+mind('conf',0,6)+miss('conf',-5,0)-(Number.isFinite(on.penaltyConfidenceLoss)?clamp(on.penaltyConfidenceLoss,0,12):0));
  p.stress=clamp(p.stress+(result>0?-4:result===0?1:5)+mind('stress',-2,0)+miss('stress',0,5));p.bond=clamp(p.bond+2);
  if(on.goalMind||on.missMind){p.mot=clamp(p.mot+mind('mot',0,4)+miss('mot',-2,0));p.focus=clamp(p.focus+mind('focus',0,2)+miss('focus',-3,0));}
 }
}
function settle(s,m){if(m.phase!=='FINISHED'||m.cupKey||s.settled.includes(m.matchId))return false;s.settled.push(m.matchId);if(s.settled.length>100)s.settled.shift();const [a,b]=m.score;const n=a>b?150:a===b?100:70;s.played++;postCoins(s,n,'Матч · '+(m.opponentName??'Норд Юнайтед'),'match');s.points+=a>b?3:a===b?1:0;s[a>b?'wins':a===b?'draws':'losses']++;matchCondition(s,m,Math.sign(a-b));log(s,'Атлетик Рэй '+a+':'+b+' '+(m.opponentName||'Норд Юнайтед')+' · +'+n+' монет');return n}


const careerBoots=Object.freeze({
 basic:Object.freeze({label:'Универсальные',cost:0,wet:1,dry:1}),
 wet:Object.freeze({label:'Глубокие шипы',cost:60,wet:1.04,dry:.97}),
 dry:Object.freeze({label:'Короткие шипы',cost:60,wet:.97,dry:1.04}),
 winter:Object.freeze({label:'Зимние бутсы',cost:85,wet:.95,dry:.95,snow:1.08})
});
const ownCareerBoots=(s,id)=>Object.hasOwn(careerBoots,id)&&(id==='basic'||s.careerBoots?.owned?.[id]===true);
const chosenCareerBoots=s=>ownCareerBoots(s,s.careerBoots?.active)?s.careerBoots.active:'basic';
function careerBootsUnlocked(s,id){
 if(!Object.hasOwn(careerBoots,id??''))return false;
 const sprint=s.records?.['P09:sprintlab'];
 return id!=='winter'||(Number.isFinite(sprint)&&sprint>=80&&sprint<=100);
}
function buyCareerBoots(s,id){
 if(s.pendingMatch||!careerBootsUnlocked(s,id)||ownCareerBoots(s,id))return false;
 const q=careerBoots[id];
 if(postCoins(s,-q.cost,'Бутсы · '+q.label,'equipment')!==-q.cost)return false;
 s.careerBoots??={owned:{},active:'basic'};s.careerBoots.owned??={};s.careerBoots.owned[id]=true;return true;
}
function equipCareerBoots(s,id){
 if(s.pendingMatch||!ownCareerBoots(s,id)||chosenCareerBoots(s)===id)return false;
 s.careerBoots??={owned:{},active:'basic'};s.careerBoots.active=id;return true;
}
function careerBootsGrip(id,weather){
 const b=Object.hasOwn(careerBoots,id??'')?careerBoots[id]:careerBoots.basic;
 return weather==='снег'?(b.snow??1):['солнце','жара','ветер','туман'].includes(weather)?b.dry:['дождь','гроза'].includes(weather)?b.wet:1;
}
const kits=Object.freeze({
 classic:Object.freeze({name:'Небесный',main:'#58aeec',light:'#b0edff',dark:'#275d97'}),
 dawn:Object.freeze({name:'Северное сияние',main:'#bd91f0',light:'#f1e0ff',dark:'#64489a'}),
 mint:Object.freeze({name:'Первый свет',main:'#7ef0c8',light:'#d7fff1',dark:'#287366'})
});
function clubKit(s){return Object.hasOwn(kits,s.clubKit)&&(s.clubKit==='classic'||s.kitUnlocked)?s.clubKit:'classic'}
function equipKit(s,k){if(!Object.hasOwn(kits,k)||k!=='classic'&&!s.kitUnlocked)return false;s.clubKit=k;return true}
const social={
 emilia:{name:'Эмилия',age:24,role:'Фотограф',art:'N02',pin:'park',track:1,stages:[
  {line:'Готовлю выставку о городе. После матча все снимают табло, а я хочу снять жизнь вокруг поля. Какой кадр ты предложил бы?',options:[
   ['Снять пустое поле после матча','Попробуем поймать тишину после толпы. Принесу этот кадр завтра.',{trust:12,interest:5,focus:5}],
   ['Спросить у болельщиков, можно ли их снять','Договорились, сперва спрашиваем. Завтра принесу снимок с трибуны.',{trust:16,interest:8,happy:6}],
   ['Сегодня не сниматься, но прийти на выставку','Конечно. Я сама подберу снимок, а завтра покажу, что нашла.',{trust:9,stress:-4}]]},
  {line:'Покажу макет выставки. Можно оставить к снимку одну строку или обойтись без подписи.',follow:[
   'Смотри: пустая трибуна, на поле следы бутс. Какую строку оставим под этим кадром?',
   'Болельщики согласились на снимок. Теперь нужна подпись, которая не будет говорить за них.',
   'Вот снимок, который я выбрала сама. Можно просто посмотреть, без интервью и съёмки.'
  ],options:[
   ['«Город после свистка»','Поставлю рядом со входом. Это будет первым кадром выставки.',{trust:16,happy:7,focus:3}],
   ['Попросить её написать собственную подпись','Хорошо. Напишу от первого лица, чтобы зритель знал, чей это взгляд.',{trust:18,confidence:4}],
   ['Оставить снимок без подписи','Тогда зритель сам заметит, кто или что осталось в кадре.',{trust:12,stress:-6}]]}
 ]},
 mia:{name:'Мия',age:23,role:'Спортсменка',art:'N05',pin:'team',track:1,stages:[
  {line:'Готовлю открытый турнир. Мне нужен не партнёр, который поддаётся, а соперник, который честно проверит правила. С чего начнём?',options:[
   ['Отработать короткие передачи','Идёт. Заодно проверю, хватает ли разметки для вашей комбинации.',{trust:15,focus:6,energy:-5}],
   ['Попросить её сыграть в высокий прессинг','Тогда не буду ждать, пока ты развернёшься. Разберём первый приём мяча.',{trust:16,confidence:6,energy:-7}],
   ['Сначала вместе разобрать площадку','Без нагрузки. Отметим узкие зоны и где судьям лучше стоять.',{trust:10,focus:4,stress:-3}]]},
  {line:'Пора утвердить правила турнира. Какие условия помогут и новичкам, и сильным игрокам?',follow:[
   'Передачи показали, где скапливаются игроки. Как сделать турнир честным и для новичков?',
   'Прессинг выявил: новичку первые пять минут особенно тяжело. Что меняем в турнире?',
   'Разметка готова, судьи успевают видеть обе линии. Осталось решить, кто с кем играет.'
  ],options:[
   ['Развести новичков и опытных по группам','Так у новичков будет время освоиться, а у сильных останутся сложные игры.',{trust:17,focus:6,happy:5}],
   ['Перед первым матчем провести открытую разминку','Хорошо. Все узнают правила на поле, прежде чем пойдёт счёт.',{trust:16,confidence:7}],
   ['Поддержать её решение, не входя в оргкомитет','Тогда увидимся на игре. Организацию возьму на себя.',{trust:12,stress:-5}]]}
 ]},
 sofia:{name:'София',age:26,role:'Спортивный журналист',art:'N03',pin:'stad',stages:[
  {line:'Мне предлагают поставить в заголовок чужую ошибку. А я хочу понять, что команда сделала после неё. Расскажешь?',options:[
   ['Описать командное решение без имён','Так история остаётся честной, а человек не превращается в мишень.',{trust:16,focus:5,stress:-3}],
   ['Рассказать только от своего лица','Договорились. Чужих слов мы тебе не припишем.',{trust:12,confidence:5}],
   ['Отказаться от интервью','Хорошо. Не буду включать этот разговор в материал.',{trust:8,stress:-5}]]},
  {line:'Текст готов. Я хочу дать тебе посмотреть свои цитаты. Заголовок пока спорный, но его ещё можно поменять.',options:[
   ['Предложить заголовок о команде','Ставлю в заголовок ваш ответ на ошибку, а не сам промах.',{trust:18,focus:6,confidence:3}],
   ['Проверить только свои цитаты','Оставим материал без домыслов. Спасибо за точность.',{trust:14,focus:4,stress:-2}],
   ['Попросить снять свои цитаты','Уберу их. Рассказ о матче останется, но без личной части.',{trust:10,stress:-7}]]}
 ]},
 akira:{name:'Акира',age:27,role:'Клубный врач',art:'N04',pin:'clinic',stages:[
  {line:'Сегодня на поле ты спешил даже тогда, когда мяч не двигался. Давай решим, где тебе правда нужен отдых.',options:[
   ['Разобрать, как накопилась усталость','Запишем короткий план восстановления перед следующей тренировкой.',{trust:16,focus:6,stress:-5}],
   ['Попросить день без нагрузки','Отмечаю восстановление. До завтра базовые навыки не будут снижаться от паузы.',{trust:14,energy:12,stress:-7,recovery:1}],
   ['Пока не обсуждать личное','Можем не говорить о личном. Если захочешь, вернёмся к нагрузке позже.',{trust:8,stress:-3}]]},
  {line:'Мы уже знаем, что отнимает силы. Как ты хочешь построить следующую неделю, чтобы не сорваться перед матчем?',options:[
   ['Договориться о восстановлении перед матчем','Решено: восстановление до завтра включительно, без потери базы.',{trust:18,energy:15,stress:-10,recovery:1}],
   ['Сделать ставку на ровный темп','Запиши два спокойных дня и одну целевую тренировку. Начнём без гонки.',{trust:14,focus:8,stress:-4}],
   ['Оставить расписание без изменений','График твой. Встречу не превращаем в обязательство.',{trust:10,confidence:4,stress:-3}]]}
 ]},
 victoria:{name:'Виктория',age:25,role:'Дизайнер формы',art:'N06',pin:'gift',stages:[
  {line:'Мне дали клубные цвета, но в макете будто нет вас. Что должно остаться от «Атлетика Рэй» на новой форме?',options:[
   ['Оставить узнаваемые клубные линии','Сохраню полосы и поменяю оттенок, чтобы вас было видно на поле.',{trust:16,confidence:4}],
   ['Предложить ей показать свой вариант','Хорошо. Тогда сначала испытаем мой вариант, а не очередную копию старого.',{trust:15,focus:5}],
   ['Спросить мнение игроков','Соберу пожелания команды до финальной примерки.',{trust:12,stress:-3}]]},
  {line:'На примерку готовы два варианта. Они меняют только форму, не скорость игроков. Как показать их команде?',options:[
   ['Показать оба варианта','Оба комплекта теперь в «Составе». Пусть команда сама попробует каждый.',{trust:18,confidence:4,kit:1}],
   ['Начать с контрастного комплекта','Начнём с контраста, но я оставлю оба комплекта доступными.',{trust:15,focus:5,kit:1}],
   ['Пока оставить старую форму','Не тороплю с выбором. Оба комплекта можно примерить позднее.',{trust:12,stress:-3,kit:1}]]}
 ]},
 luna:{name:'Луна',age:24,role:'Музыкант',art:'N01',pin:'cinema',stages:[
  {line:'Я репетирую после сеанса. Слышишь, как в тишине слышнее даже один тихий удар? На поле с паузой, наверное, так же?',options:[
   ['Послушать, не перебивая','Вот теперь слышно, зачем в этом месте пауза. Спасибо, что дал ей прозвучать.',{trust:16,focus:6,stress:-5}],
   ['Рассказать о паузе перед пасом','Пауза, чтобы заметить партнёра. Эту мысль возьму для вступления.',{trust:13,focus:8}],
   ['Не задерживать её после репетиции','Спасибо. Увидимся, когда перестану сбиваться на вступлении.',{trust:9,stress:-3}]]},
  {line:'Концерт уже завтра. Мне предлагают начать громко, но мне нравится идея сначала дать залу выдохнуть.',options:[
   ['Оставить тихое вступление','Так и сыграю. Хочу, чтобы люди услышали начало, а не только припев.',{trust:18,focus:5,stress:-9}],
   ['Попробовать оба варианта на репетиции','Отлично: проверим, где лучше держится внимание.',{trust:16,focus:8,confidence:3}],
   ['Поддержать её собственное решение','Я выберу сама. Спасибо, что не стал решать за меня.',{trust:15,confidence:6,stress:-4}]]}
 ]
 }
};
function bond(p,k){
 const old=p.social?.[k];if(!old)return {trust:0,interest:0,chapter:0};
 return Object.hasOwn(social,k)&&social[k].track&&!old.track?{...old,chapter:0,last:undefined,history:undefined}:old;
}
function dialogueHistory(p,key){
 const n=Object.hasOwn(social,key)?social[key]:null;if(!n)return [];
 const b=bond(p,key),valid=r=>r&&Number.isInteger(r.day)&&typeof r.picked==='string'&&typeof r.text==='string';
 return (Array.isArray(b.history)?b.history:b.last&&b.chapter>0?[{...b.last,chapter:b.chapter}]:[])
  .filter(valid).slice(-n.stages.length);
}
function meetingPlan(s,id,k,kickoff=null){
 const n=Object.hasOwn(social,k)?social[k]:null,p=n&&pool(s).find(x=>x.id===id);
 if(!p)return {reason:'missing'};
 const b=bond(p,k),at=cityPlace(s,id)===n.pin,route=at?null:travelOffer(s,id,n.pin,kickoff);
 const arrival=route?.arrival??cityMinute(s,id),status=projectedCityStatus(s,id,k,kickoff,arrival,n.pin);
 const start=Math.max(arrival,status.opens),end=start+status.duration;
 // The actual visit always rechecks after confirming travel or waiting.
 const reason=b.chapter>=n.stages.length?'finished':s.visits['talk:'+id+':'+k]?'used':
  route&&!route.allowed?route.reason:end>status.closes?'closed':exhibitConflict(s,id,end,n.pin)?'exhibit':status.reason;
 return {reason,at,route,start,end,chapter:b.chapter,total:n.stages.length,pin:n.pin};
}
function meeting(s,id,k,kickoff=null){const n=Object.hasOwn(social,k)?social[k]:null,p=pool(s).find(x=>x.id===id);if(!p||!n)return {reason:'missing'};
 const x=cityStatus(s,id,k,kickoff),b=bond(p,k);return {...x,reason:b.chapter>=n.stages.length?'finished':s.visits['talk:'+id+':'+k]?'used':x.reason}
}
function talk(s,id,k,choice,kickoff=null){const p=pool(s).find(x=>x.id===id),n=Object.hasOwn(social,k)?social[k]:null,t=meeting(s,id,k,kickoff);if(!p||!n||![0,1,2].includes(choice)||t.reason!=='ready')return false;
 const old=bond(p,k),part=n.stages[old.chapter]?.options[choice];if(!part||dNeedsEnergy(part[2],p))return false;
 const [picked,text,d]=part;setCityMinute(s,id,t.now+t.duration);s.visits['talk:'+id+':'+k]=true;
 p.social??={};const result={trust:clamp(old.trust+d.trust),interest:clamp(old.interest+(d.interest??0)),chapter:old.chapter+1,last:{picked,text,day:s.day,start:t.now,end:t.now+t.duration,effects:{}}};
 if(n.track){result.track=n.track;result.last.choice=choice}
 for(const [key,field] of [['focus','focus'],['confidence','conf'],['stress','stress'],['energy','energy'],['happy','happy']])if(d[key]){const oldValue=p[field];p[field]=clamp(oldValue+d[key]);result.last.effects[key]=p[field]-oldValue}
 if(d.kit){s.kitUnlocked=true;result.last.kit=true}
 if(d.recovery){p.medicalUntil=Math.max(p.medicalUntil??0,s.day+d.recovery);result.last.until=p.medicalUntil}
 result.history=[...dialogueHistory(p,k),{...result.last,chapter:result.chapter}].slice(-n.stages.length);
 p.social[k]=result;log(s,p.name+' · разговор: '+n.name);return result
}
function dNeedsEnergy(d,p){return d.energy<0&&p.energy<-d.energy}
function warmup(m){const p=get(m,m.owner),back=m.players.find(z=>z.team===1&&z.slot===2),mate=m.players.find(z=>z.team===0&&z.slot===9);p.x=71;p.y=33;back.x=77.4;back.y=33;mate.x=81;mate.y=20;m.ball={x:p.x+.52,y:p.y+.42,vx:0,vy:0};m.cool=0;m.tutorial=true;return m}

return {yardBallRoll,inRehab,injuryRisk,playingStates,weatherPreview,matchWeatherMind,careerBoots,careerBootsUnlocked,ownCareerBoots,chosenCareerBoots,buyCareerBoots,equipCareerBoots,careerBootsGrip,kits,clubKit,equipKit,skillTrend,skillSupport,spacePassName,canSpacePass,orbitName,canOrbit,sprintMoveName,canSprintMove,rocketName,canRocket,keeperWingsName,canKeeperWings,keeperDomeName,canKeeperDome,keeperGuardName,canKeeperGuard,graniteName,canGranite,careerProgress,focusMoveName,canFocusMove,canFocusTwo,canFocusThree,willMoveName,canWillMove,canWillTwo,canWillThree,rhythmMoveName,canRhythmMove,canRhythmTwo,canRhythmThree,experienceMoveName,canExperienceMove,canExperienceTwo,canExperienceThree,balanceMoveName,canBalanceMove,canBalanceTwo,shieldName,canShield,anchorName,canAnchor,cometName,canComet,thunderName,canThunder,phoenixName,canPhoenix,vortexName,canVortex,vehicles,ownVehicle,equippedVehicle,exhibitStatus,reserveExhibit,cancelExhibit,attendExhibit,photoWalks,emiliaWalk,attendEmiliaWalk,lunaRehearsal,attendLunaRehearsal,lunaFinales,lunaConcert,attendLunaConcert,sofiaWalk,sofiaWalkChoices,attendSofiaWalk,akiraCoffee,akiraCoffeeChoices,attendAkiraCoffee,victoriaShow,attendVictoriaShow,victoriaCollection,miaPractice,attendMiaPractice,miaSessions,outingOffer,vehicleOffer,buyVehicle,equipVehicle,meetingPlan,meeting,cityMinute,timedTrainingOffer,timedTrain,recordTrainingSlot,trainingAgenda,cityAgenda,leagueCityFinish,leagueCityReceipt,fanGreeting,greetFans,cityPlace,travelOffer,travel,cityStatus,recoveryOffer,homeRestOffer,homeRestModes,takeHomeRest,profileRating,potential,gifts,giftOffer,giveGift,waitCity,facilities,baseLevel,improveBase,social,bond,dialogueHistory,talk,warmup,clamp,dist,weather,forecastWeather,forecastSeason,profile,condition,endurance,composure,effortFactor,skill,skillFactors,overnightMind,recoveryNeed,newCareer,advance,train,visit,locations,drills,surface,surfaceSpeed,startingSpot,match,get,open,resolve,step,select,half,settle,postCoins,coinLedger,seasonCashflow,matchCondition,pairKey,dir,log,restart}
});
