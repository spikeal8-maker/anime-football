'use strict';
window.TurnView=(()=>{
const T=Tactical,F=Football,ell=(c,x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()};
const titleWeather=w=>typeof w==='string'&&Object.hasOwn(F.weather,w)?F.weather[w].icon+' '+w[0].toUpperCase()+w.slice(1):'Погода не записана';
function kickoffWeatherNote(player,weather){
 const mark=player?.weatherMind;
 if(!mark||mark.weather!==weather||!['preferred','disliked'].includes(mark.type))return '';
 const prefix=mark.type==='preferred'?'Любимая погода':'Нелюбимая погода';
 const format=n=>(n>0?'+':'−')+Math.abs(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
 const changes=[['happy','настроение'],['focus','концентрация'],['stress','стресс']].flatMap(([id,label])=>{
  const n=mark.applied?.[id];return Number.isFinite(n)&&Math.abs(n)<=100&&n!==0?[label+' '+format(n)]:[];
 });
 return '<small class="turn-weather-mind"><b>'+prefix+' при старте</b>'+(changes.length?' · '+changes.join(' · '):'')+'</small>';
}
const weatherTip=g=>g.groundRoll!==1&&g.m.weather==='дождь'?'Мокрое поле замедляет перемещение и усложняет обводку под давлением.':g.groundRoll!==1&&g.m.weather==='снег'?'Игроки проходят меньшую дистанцию за ход.':F.weather[g.m.weather]?.tip;
const resultLine=x=>x?'<b>'+buttonText(x.label)+'</b>: '+buttonText(x.result)+(x.p!==null?' · '+Math.round(x.p*100)+'%':''):'';
function passLinkReceipt(note){
 const level=note?.linkGain;
 if(!Array.isArray(level)||level.length!==2||!level.every(Number.isInteger)||level[0]<0||level[1]!==level[0]+1||level[1]>6)return '';
 return '<small class="pass-link-receipt">Сыгранность пары '+level[0]+' → '+level[1]+'/6'+(level[1]===2?' · достигнут порог сыгранности для «Двойного резонанса»':'')+'</small>';
}
function receiptLabel(g){
 if(g.phase==='show')return ['Розыгрыш…',''];
 const {result,label,bypassDecisive}=g.last?.user??{},reply=g.last?.rival?.result;
 if(typeof result!=='string')return ['Пока без ходов',''];
 const reclaim=receiptTurnover(g);
 if(reclaim)return ['Отобрали, но мяч снова у соперника','Прессинг: '+reclaim.name+' вернул мяч'];
 let headline=result.split(' · ')[0];
 if(headline==='успех'&&typeof label==='string'){
  const [action,recipient]=label.split(' → ');
  headline=recipient&&/пас|передача|навес/i.test(action)?(bypassDecisive===true&&action==='Пас на ход'?'Обошли защитника → ':'Пас дошёл → ')+recipient:action+' · '+headline;
  if(action==='Удержать мяч'&&g.m?.storyFixture==='yard'&&g.yardOutletUsed){
   const parts=result.split(' · '),outlet=parts.slice(1).find(x=>/^(?:Рен Солнце|Лео Вега) приблизился под короткий пас$/.test(x));
   if(outlet)headline=outlet.split(' ')[0]+' открылся под пас';
  }
 }
 return [headline,typeof reply==='string'?reply.split(' · ')[0]:''];
}
function receiptTurnover(g){
 if(g.phase==='show')return null;
 const row=g.timeline?.at(-1),q=row?.turnover;
 if(!q||row.actorId!==q.actor||typeof q.actor!=='string'||typeof q.by!=='string'||q.actor===q.by||
    typeof q.name!=='string'||!q.name||q.name.length>80||row.reply?.label!=='Прессинг'||row.reply.result!=='перехват'||
    row.our?.label!==g.last?.user?.label||row.our?.result!==g.last?.user?.result)return null;
 return q;
}
let R=null,obs=null,frameId=0,ambientId=0;
function canAnimateField(){
 const m=R?.opts.presentation;
 return !!R&&R.g.phase==='choose'&&!R.manual&&!R.review&&!m?.reduce&&!m?.lite&&!m?.contrast&&!document.hidden
  &&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function stopAmbient(){
 if(ambientId)cancelAnimationFrame(ambientId);
 ambientId=0;
 if(R)R.ambienceStamp=null;
}
function ambientFrame(ts){
 ambientId=0;
 if(!canAnimateField())return;
 // This is a display clock only. The saved match, timer and input remain frozen.
 const previous=R.ambienceStamp;
 if(previous===null||ts-previous>=38){
  R.ambience=(R.ambience??0)+(previous===null?0:Math.min(.10,(ts-previous)/1000));
  R.ambienceStamp=ts;paint(true);
 }
 ambientId=requestAnimationFrame(ambientFrame);
}
function syncAmbient(){
 if(!canAnimateField()){stopAmbient();return;}
 if(!ambientId)ambientId=requestAnimationFrame(ambientFrame);
}
const matchIcons={
 move:'<path d="M3 12h16m-5-5 5 5-5 5"/>',
 arrows:'<path d="M12 3v18M3 12h18m-12-6 3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 tackle:'<circle cx="18" cy="17" r="3"/><path d="m3 17 6-7 4 3v7M8 5a2 2 0 1 0 0 .01Z"/>',
 slide:'<circle cx="19" cy="17" r="3"/><path d="M3 18h10l4-7m-13-1 4 2 4-2"/>',
 save:'<path d="M6 21 3 13c-1-3 2-4 4-1l1 2V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 3-1 5-3 7z"/>',
 lob:'<path d="M3 17c5-13 12-13 18 0m-6 0h6v-6"/><circle cx="3" cy="17" r="1"/>',
 whistle:'<path d="M5 10h13l3-3v6l-3 2h-4a5 5 0 1 1-9-5zm2 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/>',
 analysis:'<path d="M4 20h16M7 16v-4m5 4V8m5 8V5"/>',
 pass:'<circle cx="5" cy="18" r="2"/><path d="m8 16 11-11m-6 0h6v6"/>',
 shot:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
 retreat:'<path d="M4 20V4m3 8h13m-9-4-4 4 4 4"/>',
 feint:'<path d="M5 18c9 0 1-9 11-9h3m-4-4 4 4-4 4"/><circle cx="5" cy="18" r="2"/>',
 shadow:'<circle cx="7" cy="8" r="2"/><circle cx="15" cy="15" r="2"/><path d="M12 5h7v7m-2-5 2-2M5 19l4-4"/>',
 intercept:'<path d="m3 18 18-12m-5 0h5v5M9 5l6 14"/><circle cx="4" cy="18" r="2" fill="currentColor"/>',
 lead:'<path d="m3 17 10-6m-2-2 2 2v3m2-4 6-4" stroke-dasharray="3 2"/><circle cx="4" cy="17" r="2"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 play:'<path d="m9 5 11 7-11 7Z"/>',
 hold:'<path d="m12 4 7 3v5c0 3-3 6-7 8-4-2-7-5-7-8V7z"/>',
 people:'<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 2c2 0 3 2 3 4v2"/>',
 aim:'<path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="6"/>',
 more:'<path d="M6 12h.01m5.99 0h.01m5.99 0h.01" stroke-width="3"/>',
 back:'<path d="M20 12H4m5 5-5-5 5-5"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5M8 10.5h5m-2.5-2.5v5"/>',
 unzoom:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5M8 10.5h5"/>'
};
function matchIcon(k){return '<svg class="match-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+matchIcons[k]+'</svg>'}
const quickText={
 run:['move','Бег'],cover:['move','Сдвиг'],retreat:['retreat','Отойти'],shadow:['shadow','Сдержать'],close:['tackle','Закрыть угол'],'lane-read':['intercept','Линия'],shot:['shot','Удар'],
 hold:['hold','Удержать'],tackle:['tackle','Отбор'],slide:['slide','Подкат'],save:['save','Сейв'],
 pass:['pass','Пас'],longpass:['lob','Длинный'],loft:['lob','Длинный'],through:['lead','На ход'],lob:['lob','Навес'],cross:['lob','Навес'],
 header:['shot','Головой'],dragon:['aim','Дракон'],'restart-short':['whistle','Коротко'],'restart-long':['lob','Длинный'],
 'pen-left':['shot','Влево'],'pen-mid':['shot','Центр'],'pen-right':['shot','Вправо'],
 'free-near':['shot','Ближний'],'free-far':['shot','Дальний'],shortStart:['pass','Розыгрыш']
};
const shotAngleWords=Object.freeze({near:'Ближний угол',far:'Дальний угол'});
function compactShotTitle(move){
 return move?.id==='shot'&&Object.hasOwn(shotAngleWords,move.aimLane)?shotAngleWords[move.aimLane]:null;
}
function compactPassTitle(move,receiver,short){
 if(!move?.to||receiver?.id!==move.to||!Number.isSafeInteger(receiver.number)||receiver.number<1)return short;
 return short+' → №'+receiver.number;
}
function movementCaption(option,planned){
 if(option.id==='run'&&option.label==='Обводка')return ['feint','Финт'];
 if(option.id==='run'||option.id==='cover')return [planned?'play':quickText[option.id][0],quickText[option.id][1]];
 return null;
}
function splitQuickActions(act,preferred,pinDragon=false,pinClose=false){
 if(act.length<=4)return [act,[]];
 const pick=(ids)=>act.find(x=>ids.includes(x.id)&&!x.tired)||act.find(x=>ids.includes(x.id));
 const retreat=act.find(x=>x.id==='retreat'&&!x.tired);
 const shadow=act.find(x=>x.id==='shadow'&&!x.tired);
 const lane=act.find(x=>x.id==='lane-read'&&!x.tired);
 const dragon=pinDragon&&act.some(x=>x.id==='shot'&&!x.tired)?act.find(x=>x.id==='dragon'&&x.super&&!x.tired):null;
 const compact=retreat||shadow||lane?[pick(['cover']),pick(['tackle','save','slide']),retreat,lane||shadow||pick(['close'])].filter(Boolean):[pick(['run','cover']),preferred||pick(['pass','shortStart']),pick(['shot','header','free-near']),dragon||pick(['hold','tackle','save','slide'])].filter(Boolean);
 const guard=pinClose?act.find(x=>x.id==='close'&&!x.tired):null;
 if(guard&&!compact.includes(guard)){
  if(compact.length<4)compact.push(guard);
  else compact[compact.findIndex(x=>!['cover','tackle','save'].includes(x.id))]=guard;
 }
 for(const x of act)if(compact.length<4&&!compact.includes(x))compact.push(x);
 return [compact,act.filter(x=>!compact.includes(x))];
}
function pageOptions(options,index){
 const total=Math.max(1,Math.ceil(options.length/3));
 const page=Number.isInteger(index)?Math.max(0,Math.min(total-1,index)):0;
 return {total,page,moves:options.slice(page*3,page*3+3)};
}
function recommendedPass(g,id,open=false,order='distance'){
 const best=filter=>T.receiverChoices(g,[id],filter,order)[0]?.best;
 return (open?best(true):null)??best(false)??null;
}
function defendingPlayers(g,nearby=null){
 const ball=T.own(g);
 return g.m.players.filter(p=>p.team===0&&!p.sentOff&&(!nearby||nearby.includes(p.id)))
  .sort((a,b)=>F.dist(a,ball)-F.dist(b,ball)||a.number-b.number);
}
function shotAimPanel(g,options){
 const names={near:'Ближний',center:'Центр',far:'Дальний'},risksRu={miss:'мимо',block:'блок',save:'сейв'};
 const choices=T.shotAimChoices(g,options);
 return choices.length?'<div class="match-aims match-angle-options" role="group" aria-label="Куда пробить">'+choices.map(({id,selected,chance,blockers,risks,mainRisk})=>{
  const odds=Math.round(chance*100)+'%',name=names[id];
  const breakdown=Object.entries(risks).map(([key,p])=>risksRu[key]+' '+Math.round(p*100)+'%').join(', ');
  const description=name+' · шанс гола '+odds+' · '+breakdown+(blockers?' · защитников на линии: '+blockers:' · линия свободна');
  const key={near:1,center:2,far:3}[id];
  return '<button class="turn-pick" type="button" data-turn="shotAim:'+id+'" aria-pressed="'+selected+'" aria-keyshortcuts="'+key+'" aria-label="'+description+'" title="'+description+'"><span>'+name+' <kbd class="aim-key" aria-hidden="true">'+key+'</kbd></span><b>'+odds+'</b><small class="aim-main-risk">Риск: '+risksRu[mainRisk]+'</small></button>';
 }).join('')+'</div>':'';
}
function derbyAimDock(angles,strike,hint,error){
 return '<section id="match-command-list" class="match-aim-dock" aria-label="Выбор угла удара">'+angles+
  '<div class="match-aim-actions"><button type="button" data-turn="shotLane:shot" class="turn-pick" aria-pressed="true">К действиям</button>'+strike+'</div>'+
  (error?'<p role="alert">Прицел не сохранён. Угол удара не изменился.</p>':'')+hint+'</section>';
}
function nearestDefender(g){
 if(g.phase!=='choose'||g.restart||T.own(g)?.team!==1)return null;
 const first=defendingPlayers(g)[0];
 return first&&first.id!==T.active(g)?.id?first:null;
}
function nextPlayer(list,current){
 const i=list.findIndex(p=>p.id===current);
 const next=list[(i+1)%list.length];
 return next&&next.id!==current?next:null;
}
function quickShortcut(x){
 if(x.tired)return '';
 if(x.id==='run'||x.id==='cover')return 'Space';
 if(x.to)return 'E';
 if(x.id==='shot'||x.id==='header')return 'R';
 return '';
}
function passKeyReady(g,move){
 return !!move?.to&&!move.tired&&g.target===move.to&&g.passKeyChoice?.serial===g.serial&&g.passKeyChoice?.to===move.to;
}
function active(){return !!R}
function clear(){if(obs)obs.disconnect();obs=null;cancelAnimationFrame(frameId);stopAmbient();Presentation.stopWeather();R=null}
function pairStatusText(chemistry,combo=null){
 const level=chemistry?.reliability;
 if(!Number.isInteger(level)||level<0||level>6)return null;
 const forecast=chemistry.ready&&combo?.id==='resonance'&&!combo.tired&&!combo.offside&&!combo.returnFlag&&
  [combo.p,combo.p1,combo.p2].every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&Math.abs(combo.p-combo.p1*combo.p2)<1e-8;
 const pct=p=>Math.round(p*100)+'%';
 return {label:'Сыгранность пары '+level+'/6',detail:forecast?
  '«Двойной резонанс»: первый пас '+pct(combo.p1)+', обратный при точном первом '+pct(combo.p2)+'. Оба вместе: '+pct(combo.p)+'.':
  chemistry.ready?'«Двойной резонанс»: расход указан отдельно для каждого.':chemistry.reason};
}
function matchFieldStatus(g){
 if(g.phase!=='choose'||(g.restart&&g.restart.kind!=='kickoff'))return null;
 const active=T.active(g),ball=T.own(g);
 if(active?.team!==0||active.sentOff||!ball)return null;
 const target=ball.team===0&&g.target?F.get(g.m,g.target):null;
 const lane=ball.team===0&&!g.target&&g.yardOutletUsed?T.yardOpenedReceiver(g):null;
 const opened=lane&&F.get(g.m,lane.id);
 return {active:active.name,ball:ball.team===0?(active.id===ball.id?'Мяч у тебя':'Мяч: '+ball.name):'Мяч у соперника: '+ball.name,
  target:target?.team===0&&target.id!==ball.id&&!target.sentOff?target.name:null,...(opened?{opened:opened.name}:{})};
}
function restartDisplay(restart){
 const info=T.restartInfo(restart);
 if(!info)return '';
 return '<div class="turn-whistle turn-restart-notice" role="status"><strong>'+info.title+'</strong>'+
  (info.owner?'<span class="turn-restart-owner" data-side="'+info.team+'">'+info.owner+'</span>':'')+'</div>';
}
function plannedMoveText(g,options){
 if(g.phase!=='choose'||g.restart||!g.plan)return '';
 const choice=options.find(x=>(x.id==='run'||x.id==='cover')&&Number.isFinite(x.d)&&Number.isFinite(x.p));
 if(!choice)return '';
 const metres=(Math.round(choice.d*10)/10).toLocaleString('ru-RU')+' м';
 const label=choice.id==='cover'?'Сдвиг':choice.label==='Обводка'?'Обводка':'Бег';
 const chance=choice.tired?'мало энергии':choice.p<1?'шанс '+Math.round(choice.p*100)+'%':'без борьбы';
 return label+' · '+metres+' · '+chance;
}
function districtReceiverNote(progress,actor,receiver,members=null,move=null){
 if(actor?.id!=='P09'||!Array.isArray(progress)||progress.length>=2||!receiver?.id)return '';
 if(progress.some(x=>x.id===receiver.id))return ' · уже получил зачётный пас';
 if(!members||!move||move.offside||move.returnFlag||move.tired)return '';
 if(!members.has(receiver.id))return ' · этот игрок вне зачёта';
 return ['pass','through','cross'].includes(move.id)?' · подходит для зачёта':'';
}
function orderDistrictReceivers(rows,progress,members,actor,order,nearby){
 if(!members||!Array.isArray(progress)||progress.length>=2||actor?.id!=='P09'||order!=='distance'||nearby)return rows;
 const seen=new Set(progress.map(x=>x.id)),fresh=[],other=[];
 for(const row of rows){
  const o=row.best,valid=o&&['pass','through','cross'].includes(o.id)&&!o.offside&&!o.returnFlag&&!o.tired;
  (members.has(row.id)&&!seen.has(row.id)&&valid?fresh:other).push(row);
 }
 return [...fresh,...other];
}
function goalOrderAvailable(g){
 const m=g?.m;
 return !!m&&!g.restart&&(['yard','street'].includes(m.storyFixture)||
  m.official===true&&typeof m.fixture==='string'&&m.fixture.length>0);
}
function currentPassOrder(g,order){return order==='goal'&&!goalOrderAvailable(g)?'distance':order;}
function offsideLabel(guide,player){
 if(!guide?.offside||guide.target!==player?.id)return '';
 const distance=Math.abs(player.x-guide.line);
 return 'офсайд'+(Number.isFinite(distance)&&distance>=.1?' · '+Number(distance.toFixed(1)).toLocaleString('ru-RU')+' м за линией':'');
}
function yardMatchCue(g,options,allOptions=options,expanded=false){
 if(g.m.storyFixture!=='yard'||g.phase!=='choose')return '';
 const a=T.active(g),owner=T.own(g);
 if(!a||!owner||g.restart&&g.restart.kind!=='kickoff')return '';
 const early=g.round<4,visible=options??T.opts(g),all=allOptions??visible;
 const ready=(id,list=visible)=>list.find(x=>x.id===id&&!x.tired);
 if(owner.team===1){
  if(g.restart)return early?'Соперник разыгрывает мяч. Выбери действие под полем.':'';
  if(ready('tackle'))return 'Мяч у '+owner.name+'. Можно попробовать отбор или выбрать другого защитника.';
  if(ready('close'))return 'Мяч у '+owner.name+'. Для отбора нужно подойти ближе.';
  return early?'Коснись своего игрока, чтобы выбрать защитника':'';
 }
 if(g.target){
  const usable=x=>x.to===g.target&&!x.tired&&!x.offside&&!x.returnFlag;
  const feet=all.find(x=>x.id==='pass'&&usable(x)&&x.patternPenalty>0);
  const lead=all.find(x=>x.id==='through'&&usable(x)&&x.patternBypass>0);
  if(feet&&lead&&[feet.p,lead.p].every(p=>Number.isFinite(p)&&p>=0&&p<=1)){
   const pc=x=>Math.round(x.p*100)+'%';
   return 'Защитник читает пас в ноги ('+pc(feet)+'). Пас на ход обходит его ('+pc(lead)+').'+
    (visible.includes(lead)?'':' Пас на ход есть в других действиях.');
  }
  const alternate=feet&&readDemoAlternative(g);
  if(alternate)return 'Защитник читает повторный пас ('+Math.round(feet.p*100)+'%). Свободный №'+alternate.number+' · '+Math.round(alternate.chance*100)+'% на точный пас.';
  const pass=visible.find(usable);
  if(pass)return early?'Нажми «'+((expanded?pass.label:quickText[pass.id]?.[1])??pass.label??'Пас')+'» для передачи':'';
  if(all.some(usable))return 'Передача этому партнёру есть в других действиях';
  const lanes=all.filter(x=>x.to===g.target);
  if(lanes.length&&lanes.every(x=>x.offside))return 'Адресат в офсайде: не отдать пас. Выбери партнёра ближе или сзади.';
  const legal=lanes.filter(x=>!x.offside&&!x.returnFlag);
  if(legal.length&&legal.every(x=>x.tired))return 'До адресата можно пасовать, но не хватает сил. Поищи более короткий пас.';
  if(lanes.some(x=>x.returnFlag)&&!legal.length)return 'Ответный пас в этой связке попал бы в офсайд. Выбери другого партнёра.';
  if(early)return 'Выбери другого адресата: этому игроку сейчас не отдать пас';
  return 'Этому партнёру сейчас не отдать пас. Выбери другого или сыграй сам.';
 }
 const holdRoute=ready('hold');
 if(holdRoute?.yardHoldOutletSpot&&['P10','P06'].includes(holdRoute.yardHoldOutlet)){
  const name=holdRoute.yardHoldOutlet==='P10'?'Рен':'Лео';
  return 'Можно удержать мяч: '+name+' попробует открыться. Или сыграй пасом сразу.';
 }
 if(g.yardOutletUsed&&g.last?.user?.label==='Удержать мяч'&&/^успех · (?:Рен Солнце|Лео Вега) приблизился под короткий пас$/.test(g.last.user.result??'')){
  const p=visible.find(x=>x.id==='pass'&&x.to===g.yardOutlet&&!x.tired&&!x.offside&&!x.returnFlag);
  const name=g.yardOutlet==='P10'?'Рен':g.yardOutlet==='P06'?'Лео':null;
  if(p&&name&&Number.isFinite(p.p))return name+' открылся, но мяч ещё у тебя. Короткий пас: '+Math.round(p.p*100)+'%.';
 }
 if(g.restart||g.round===0)return early?'Выбери партнёра на поле и отдай первый пас':'';
 if(ready('shot')&&T.shotAimValue(g))return 'Ты в зоне удара. Пробей или сравни углы в прицеле.';
 if(ready('shot',all)&&T.shotAimValue(g))return expanded?'Удар доступен в списке действий.':'Удар доступен в других действиях; угол можно выбрать в прицеле.';
 const distance=T.attackDistance(g);
 if(distance&&ready('run'))return 'Для удара ещё '+Math.ceil(distance.needed)+' м к воротам. Продвинься с мячом или сыграй пасом.';
 if(all.some(x=>x.id==='shot'&&x.tired))return 'До ворот достаёшь, но на удар не хватает сил.';
 return early?'Коснись партнёра для паса или свободного места для движения':'';
}
function readDemoAlternative(g){
 if(g?.readPassDemo!==true||g.round!==2||g.phase!=='choose'||!g.target||!T.directPassLane(g)?.read)return null;
 const r=T.receiverChoices(g,null,true,'chance').find(x=>x.id!==g.target&&x.best&&!x.best.offside&&!x.best.returnFlag);
 const p=r&&F.get(g.m,r.id);
 return p&&Number.isFinite(r.best.p)?{id:p.id,number:p.number,chance:r.best.p}:null;
}
function readLaneCue(g,lane,moves){
 const penalty=lane?.read?.penalty;
 if(!Number.isFinite(penalty)||penalty<=0)return '';
 const lead=moves.some(x=>x.id==='through'&&x.to===g.target&&!x.tired&&!x.offside&&!x.returnFlag);
 const other=readDemoAlternative(g);
 return '<div class="yard-read-lane"><p role="status"><b aria-hidden="true">∕∕</b> Защита ждёт короткий пас: −'+
  Math.round(penalty*100)+' п. п.'+(lead?' На доступный пас на ход этот штраф не действует.':'')+'</p>'+
  (other?'<button type="button" class="turn-pick yard-read-alternative" data-turn="target:'+buttonText(other.id)+'">Сравнить №'+
   other.number+' · '+Math.round(other.chance*100)+'%</button>':'')+'</div>';
}
function yardKickoffGuide(g,moves){
 if(g.m?.storyFixture!=='yard'||g.phase!=='choose'||g.round!==0||g.serial!==1||g.restart&&g.restart.kind!=='kickoff'||!g.target||T.own(g)?.team!==0)return null;
 const player=F.get(g.m,g.target);
 if(!player||player.team!==0||player.sentOff)return null;
 const move=moves.find(x=>x.to===player.id&&!x.tired&&!x.offside&&!x.returnFlag&&['pass','through','chip','loft'].includes(x.id));
 if(!move)return null;
 return {move,name:player.name,number:player.number};
}
function derbyTradeoff(g,move){
 if(g.m?.storyFixture!=='yard'||g.phase!=='choose'||g.round>=4&&!move?.patternPenalty&&!move?.patternBypass||T.own(g)?.team!==0||
  g.restart&&g.restart.kind!=='kickoff'||!move||move.tired||move.offside||move.returnFlag)return null;
 const a=T.active(g);if(!a)return null;
 const meters=(x)=>Number.isFinite(x)?Math.max(0,Math.round(x)):0;
 const energy=T.actionEnergy(g,move).actor;
 if(!Number.isFinite(energy))return null;
 const suffix=energy?' · −'+Number(energy.toFixed(1)).toLocaleString('ru-RU')+' энергии':'';
 if(move.id==='hold'){
  const mate=move.yardHoldOutlet?F.get(g.m,move.yardHoldOutlet):null;
  return {title:'Удержать',note:(mate?String(mate.name).split(' ')[0]+' может открыться под пас':'Мяч останется у тебя при успехе')+suffix};
 }
 if(move.id==='run'){
  const step=meters(move.d);
  return {title:move.label==='Обводка'?'Обвести':'Продвинуться',note:(step?'С мячом: '+step+' м':'Не отдаёшь мяч')+suffix};
 }
 if(!['pass','through','loft'].includes(move.id)||!move.to)return null;
 const b=F.get(g.m,move.to);if(!b||b.team!==0||b.sentOff)return null;
 const name='№'+b.number+' '+String(b.name).split(' ')[0];
 if(move.id==='through'){
  const d=move.landing?meters(F.dist(b,move.landing)):0;
  return {title:'На ход · '+name,note:(move.patternBypass?'Мимо защитника · +'+Math.round(move.patternBypass*100)+' п. п.':d?'Игрок побежит на '+d+' м':'Игрок получит мяч на ходу')+suffix};
 }
 return {title:(move.id==='loft'?'Верхом · ':'Пас · ')+name,note:(move.id==='loft'?'Через линию защиты':move.patternPenalty?'Соперник прочитал повтор · −'+Math.round(move.patternPenalty*100)+' п. п.':'Партнёр примет в ноги')+suffix};
}
function duoControlWord(id,word,receiver){
 const fixed={close:'Закрыть угол',cover:'Сместиться',tackle:'Отбор',slide:'Подкат',hold:'Удержать',loft:'Длинный пас',through:'Пас на ход'};
 if(id==='pass'&&receiver)return 'Пас №'+receiver.number;
 return Object.hasOwn(fixed,id)?fixed[id]:word;
}
function duoGoalStatus(g){
 const q=g?.m?.yardDuoIntention;
 if(g?.m?.storyFixture!=='yard-duo'||g.m.yardDuoAttempt!==1||!['team','chance'].includes(q?.id)||!Array.isArray(g.timeline))return '';
 const last=g.phase==='show'?g.timeline.length-1:g.timeline.length;
 const proof=g.timeline.slice(0,Math.max(0,last)).find(t=>t.duoIntentionProof===q.id&&t.actorId==='P09'&&
  Number.isSafeInteger(t.minute)&&t.minute>=0&&t.minute<=90);
 if(proof)return (q.id==='team'?'Пас принят':'Твой гол')+' · '+proof.minute+'′';
 if(g.phase==='end')return 'Цель не выполнена';
 return q.id==='team'?'Цель: точный пас':'Цель: личный гол';
}
function duoMatchNote(g,attacking,forecast,options=[]){
 if(g?.m?.storyFixture!=='yard-duo'||g.phase!=='choose'||g.round>=3||g.restart)return '';
 const cover=forecast?.choices?.some(x=>x.id==='close'),tackle=options.some(x=>x.id==='tackle'&&!x.tired);
 const line=attacking?'С мячом: пасуй товарищу или двигайся к воротам.':cover?
  (tackle?'Без мяча: закрой угол удара или рискни отбором.':'Без мяча: закрой угол удара и не дай пробить.') :
  tackle?'Без мяча: можешь попробовать отбор или изменить позицию.':'Без мяча: приблизься к сопернику, чтобы появился отбор.';
 return '<p class="duo-match-note">'+line+'</p>';
}
function cityAttackCue(g,act){
 const q=T.cityAttackApproach(g,act);if(!q)return '';
 const m=q.movement,p=q.target;
 return '<p class="district-shot-range city-approach-cue">До ворот '+Math.ceil(q.distance)+' м. Для удара с игры подойди ещё на '+Math.ceil(q.needed)+' м.'+
  (m?' С мячом: ближе на '+Math.round(m.gain)+' м ('+Math.round(m.chance*100)+'%).':'')+
  (p?' <button class="turn-pick" data-turn="target:'+buttonText(p.id)+'" aria-label="Выбрать '+buttonText(p.name)+' как адресата паса">№'+p.number+' '+buttonText(p.name)+' · ближе на '+Math.round(p.gain)+' м · '+Math.round(p.chance*100)+'%</button><small>Кнопка выбирает игрока, но не делает пас.</small>':'')+'</p>';
}
function cityApproachFollowup(g){
 if(g?.m?.storyCity!==true||g.phase!=='choose')return '';
 const row=g.timeline?.at(-1),q=row?.event===g.serial-1?T.cityApproachReceipt(row):null;
 if(!q)return '';
 const distance=x=>Number(x.toFixed(1)).toLocaleString('ru-RU')+' м';
 const line=q.afterMove===null?'После хода мяч не остался у команды.':q.afterReply===null?
  'После действия до ворот '+distance(q.afterMove)+', но ответ соперника прервал атаку.':
  'После ответа соперника до ворот '+distance(q.afterReply)+(q.withinRange?' · дистанция позволяет пробить.':' · для удара ещё далеко.');
 return '<p class="district-shot-range" data-city-approach-result><b>Что вышло:</b> '+line+'</p>';
}
function defensiveTradeText(g,forecast,move){
 if(!forecast||forecast.id!==move.id||move.tired||!Number.isFinite(forecast.chance))return null;
 const energy=T.actionEnergy(g,move).actor;
 const amount=Number.isFinite(energy)&&energy>0?' · −'+Number(energy.toFixed(2)).toLocaleString('ru-RU')+' энергии':'';
 return (forecast.id==='close'?'◇ ':'')+'Гол соперника: '+Math.round(forecast.chance*100)+'%'+amount;
}
function attackDirection(g,portrait){
 if(g?.phase!=='choose'||g.extension||g.restart?.kind==='pen')return null;
 if(g.m?.half!==1&&g.m?.half!==2)return null;
 const right=F.dir(g.m,{team:0})>0;
 return portrait?(right?{icon:'↑',where:'вверху'}:{icon:'↓',where:'внизу'}):
  right?{icon:'→',where:'справа'}:{icon:'←',where:'слева'};
}
function syncAttackDirection(R){
 const badge=R.host.querySelector('#turn-attack-direction');
 if(!badge)return;
 const dir=R.manual||R.review?null:attackDirection(R.g,R.size?.portrait===true);
 if(!dir){badge.hidden=true;return;}
 const name='Атакуем ворота '+dir.where;
 if(badge.getAttribute('aria-label')!==name){
  badge.textContent=dir.icon;badge.setAttribute('aria-label',name);badge.title=name;
 }
 badge.hidden=false;
}
function signedTravel(n){const q=Number.isFinite(n)?Math.round(n):0;return q>0?'+'+q:String(q);}
function restoredShotGuide(g){
 const angle=T.shotAimValue(g);
 return (angle==='near'||angle==='far')&&T.shotAimChoices(g).some(x=>x.id===angle&&x.selected)?{id:'shot',serial:g.serial}:null;
}
function shell(host,m,opts){
 clear();const g=opts.restore??T.create(m,{short:opts.short}),stands=Stadium.standProfile(m),lights=Stadium.lightProfile(m);
 R={host,m,g,opts,...Pitch.savedCamera(g),size:null,previousReplay:MatchSave.previousReplay(g),shotGuide:opts.restore?restoredShotGuide(g):null,fxStamp:0,ambience:0,ambienceStamp:null,stamp:null,manual:false,picker:false,openTargets:T.openPassFilter(g),targetOrder:'distance',nearby:null,profile:false,odds:false,moreActions:false,analysis:false,cameraOpen:false,movePad:T.movePadOpen(g),subOut:null};
 host.innerHTML='<section id="turn-match"'+(m.storyFixture==='yard'?' data-opening-match':m.storyFixture==='yard-duo'?' data-yard-duo-match':'')+(m.storyDistrictKey==='D-G1'?' data-first-district-match':m.storyDistrictKey==='D-G2'?' data-second-district-match':m.storyDistrictKey==='D-G3'?' data-third-district-match':m.storyDistrictKey==='D-TRY'?' data-academy-match':m.storyDistrictKey==='D-SF'?' data-district-semifinal-match':cityMetroScene(m)?' data-city-metro-match':'')+' aria-label="Пошаговый футбольный матч"><div class="turn-score"><div class="turn-our"><span class="possession-dot" role="img" hidden>● </span>'+buttonText(m.homeName||'Атлетик Рэй')+'</div><div><strong id="turn-score">0 : 0</strong><div class="turn-clock-row"><small id="turn-clock">00′</small><span id="turn-attack-direction" role="img" hidden></span></div><small id="turn-sponsor-progress" aria-live="polite" hidden></small></div><div class="turn-rival"><span class="possession-dot" role="img" hidden>● </span>'+buttonText(m.opponentName||'Норд Юнайтед')+(m.rivalPlan?'<small class="rival-plan">'+Tactics.rival(m).name+'</small>':'')+'</div></div><div class="turn-head"><details class="turn-context"><summary aria-label="Условия" id="turn-context-summary"><span class="turn-context-word">Условия</span><span id="turn-weather-mark" aria-hidden="true"></span></summary><div class="turn-meta" role="region" aria-label="Условия матча" tabindex="0"><span class="turn-location">'+(m.venue||'Аврора')+(m.fixturePlace?' · '+buttonText(m.fixturePlace):'')+' · <span class="turn-current-weather" id="turn-weather-label">'+titleWeather(m.weather)+'</span>'+(lights?' · '+lights.label:'')+(m.surface?' · '+F.surface(m.surface).name:'')+(stands.name?' · '+stands.name+' ('+stands.seats+' мест)':'')+(m.homeSupport&&m.stadium?' · трибуны +'+m.homeSupport+' к пасу, удару и сейву':'')+(m.formation?' · '+Squad.form[m.formation].name:'')+(m.clubKit&&m.clubKit!=='classic'&&F.kits[m.clubKit]?' · '+F.kits[m.clubKit].name:'')+'</span>'+'<span id="turn-tactic" class="turn-tactic"></span><span id="turn-captain" class="turn-tactic"></span><span id="turn-city-objective" class="turn-tactic" aria-live="polite" hidden></span>'+(m.districtCoachPrep?'<span class="turn-tactic">Разбор с тренером · концентрация '+signedTravel(m.districtCoachPrep.focus)+'</span>':'')+(m.districtReset?'<span class="turn-tactic">'+buttonText(m.districtReset.name)+' · '+buttonText(m.districtReset.label)+' · силы '+signedTravel(m.districtReset.energy)+' · концентрация '+signedTravel(m.districtReset.focus)+'</span>':'')+(m.firstShopPledge?'<span class="turn-tactic">Лавка: точная передача товарищу · '+m.firstShopPledge.reward+' ◈</span>':'')+(m.neighbourPromise?'<span class="turn-tactic">Мяч возвращён соседу · уверенность '+signedTravel(m.neighbourPromise.amount)+'</span>':'')+(m.yardMeet?'<span class="turn-tactic">'+buttonText(m.yardMeet.name)+' · подготовка: твои силы '+signedTravel(m.yardMeet.energy)+' · концентрация новичка '+signedTravel(m.yardMeet.focus)+'</span>':'')+(['block','wide'].includes(m.nationalOpeningPlan)?'<span class="turn-tactic">План дебюта: '+(m.nationalOpeningPlan==='block'?'удержать центр':'играть через края')+'</span>':'')+(m.cityAfter?'<span class="turn-tactic" data-city-after-kickoff>После городского дебюта: силы '+signedTravel(m.cityAfter.energy)+(m.cityAfter.pick==='partner'?' · концентрация товарища '+signedTravel(m.cityAfter.focus):'')+'</span>':'')+(m.nationalAfter?'<span class="turn-tactic">После дебюта: '+(m.nationalAfter.pick==='yard'?'уверенность ':'концентрация ')+signedTravel(m.nationalAfter.amount)+'</span>':'')+(m.awayPrep?'<span class="turn-tactic">Дорога: '+buttonText(m.awayPrep.label)+' · силы '+signedTravel(m.awayPrep.energy)+' · концентрация '+signedTravel(m.awayPrep.focus)+'</span>':'')+(['team','win'].includes(m.citySponsorPlan)?'<span class="turn-tactic">Условие спонсора: '+(m.citySponsorPlan==='team'?'передачи двум разным товарищам':'домашняя победа')+'</span>':'')+(m.yardLights?'<span class="turn-tactic">Разминка во дворе · концентрация '+signedTravel(m.yardLights.focus)+'</span>':'')+(m.yardRecruit?'<span class="turn-tactic">Новичок: '+buttonText(F.get(m,m.yardRecruit)?.name??'')+'</span>':'')+''+'<small class="turn-weather-tip" id="turn-weather-tip" hidden></small><small class="turn-weather-tip" id="turn-field-step" hidden></small>'+'</div></details><details class="turn-receipt"><summary aria-labelledby="turn-receipt-title turn-receipt-result" aria-describedby="turn-receipt-reply"><span class="yard-reader" id="turn-receipt-title">Последний розыгрыш</span><span id="turn-receipt-lines" aria-live="polite"><strong id="turn-receipt-result">Пока без ходов</strong><small id="turn-receipt-reply" hidden></small></span></summary><div id="turn-feed" role="region" aria-label="Подробности последнего хода" tabindex="0"></div></details><div class="turn-head-actions"><button class="match-icon-button" data-turn="camera" aria-label="Камера" title="Камера" aria-controls="turn-camera-tools" aria-expanded="false">'+matchIcon('zoom')+'</button><button class="match-icon-button" data-turn="menu" aria-label="Меню" title="Меню">'+matchIcon('more')+'</button><button class="turn-section-jump" data-turn="actionView">К действиям</button></div></div><div class="turn-layout"><section class="turn-field" aria-label="Поле и камера"><aside class="camera-tools" id="turn-camera-tools" aria-label="Ракурс поля" hidden><canvas class="camera-map" width="104" height="66" aria-hidden="true"></canvas><div class="camera-zones" role="group" aria-label="Зона камеры"><button data-turn="zone:full" aria-pressed="true">Всё поле</button><button data-turn="zone:ball" aria-pressed="true">За мячом</button><button data-turn="zone:defence" aria-pressed="false">Защита</button><button data-turn="zone:centre" aria-pressed="false">Центр</button><button data-turn="zone:attack" aria-pressed="false">Атака</button></div></aside><div id="turn-board"><canvas id="turn-canvas" tabindex="-1" aria-label="Поле. Коснитесь игрока для выбора цели, свободного места для задания направления."></canvas><div id="turn-cinema" hidden></div><div id="series-stage" hidden></div></div><div id="match-field-status" hidden aria-live="polite"></div><div class="field-key" aria-hidden="true"><span><i class="key-active"></i>Активный</span><span><i class="key-ball"></i>Мяч</span><span><i class="key-target"></i>Адресат</span>'+((['D-G1','D-G2','D-G3','D-TRY','D-SF','D-F'].includes(m.storyDistrictKey)||cityMetroScene(m))?'<span><i class="key-club-home"></i>'+(cityMetroScene(m)?'Атлетик Рэй':'Двор')+'</span><span><i class="key-club-away"></i>'+buttonText(m.opponentName??(m.storyDistrictKey==='D-G1'?'Мостовая':m.storyDistrictKey==='D-G2'?'Фонари':m.storyDistrictKey==='D-G3'?'Трамвайщики':m.storyDistrictKey==='D-SF'?'Южный парк':m.storyDistrictKey==='D-F'?'Северная гавань':'Академия'))+'</span>':'')+'</div></section><aside class="turn-sidebar" aria-label="Управление матчем"><div id="turn-panel" tabindex="-1"></div></aside></div></section>';
 syncCameraControls();
 R.canvas=host.querySelector('#turn-canvas');R.mini=host.querySelector('.camera-map');R.ctx=R.canvas.getContext('2d');R.panel=host.querySelector('#turn-panel');
 const matchRoot=host.querySelector('#turn-match');
 matchRoot.addEventListener('click',click);
 matchRoot.addEventListener('input',reviewRange);
 matchRoot.addEventListener('change',reviewRange);
 const input=pitchTapInput();
 R.canvas.addEventListener('pointerdown',input.start);
 R.canvas.addEventListener('pointermove',input.move);
 R.canvas.addEventListener('pointerup',e=>{if(input.end(e))pointer(e);});
 R.canvas.addEventListener('pointercancel',input.cancel);
 R.canvas.addEventListener('pointerleave',input.cancel);
 obs=new ResizeObserver(()=>{if(R){dimensions();paint()}});obs.observe(R.canvas);
 dimensions();ui();paint();if(g.phase==='show'){g.fx.elapsed=0;showCinema(g.fx);frameId=requestAnimationFrame(replay)}else syncAmbient();return g
}
function dimensions(){
 if(!R)return;const rect=R.canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height),dpr=Math.max(1,Math.min(2,window.devicePixelRatio||1));
 const portrait=width<530&&innerHeight>=innerWidth;
 const budget=Presentation.graphics(R.opts.presentation?.lite||R.opts.presentation?.contrast,dpr);R.size={w:width,h:height,dpr:budget.dpr,portrait,budget};R.canvas.width=Math.round(width*budget.dpr);R.canvas.height=Math.round(height*budget.dpr);R.bg=null;syncAttackDirection(R);
}
function projection(view,visualBall,close=null,angles=null){
 const {w,h,portrait}=R.size;
 const compact=R.opts.presentation?.reduce||R.opts.presentation?.lite||R.opts.presentation?.contrast||
  (typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const aiming=view==='zoom'&&!close&&R.g.phase==='choose'&&!R.manual&&!R.review&&aimingOnField(R);
 const center=view==='zoom'?Pitch.replayCameraCenter(R.zone,R.m.half===1?1:-1,R.m.ball,aiming?undefined:visualBall,{follow:!compact,grid:portrait?1:.75}):undefined;
 const frame=Pitch.camera(w,h,portrait,close?.center??center,close?.zoom??(view==='zoom'?1.43:1));
 return aiming?Pitch.shotAimViewport(frame,angles??fieldGuides(R,true).angles):frame;
}
function projectionCacheKey(frame){
 return [frame.w,frame.h,frame.portrait,frame.center.x,frame.center.y,frame.scale].join('/');
}
function path(c,p,points,fill,stroke,width=1){
 c.beginPath();for(let i=0;i<points.length;i++){const xy=p.v(...points[i]);if(i)c.lineTo(...xy);else c.moveTo(...xy)}
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
const polyRect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
function arcWorld(c,p,x,y,r,a,b,color,width){const ar=[];for(let i=0;i<=24;i++){let t=a+(b-a)*i/24;ar.push([x+r*Math.cos(t),y+r*Math.sin(t)])}path(c,p,ar,null,color,width)}
function seeded(){let n=611;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function groundWeather(c,p,kind){
 const tint={'дождь':'#0d4b6439','гроза':'#12213977','снег':'#bbdfdc70','жара':'#c3a74638','туман':'#c7e4df1c','ветер':'#3e79561e'}[kind];
 if(!tint)return;
 path(c,p,polyRect(0,0,105,68),tint);
 const wet=kind==='дождь'||kind==='гроза';
 if(!wet&&kind!=='снег')return;
 const rnd=seeded();
 for(let i=0;i<36;i++){
  const x=2+rnd()*99,y=2+rnd()*64,w=.5+rnd()*(wet?1.8:2.4),h=.14+rnd()*.85;
  path(c,p,[[x-w,y],[x+w*.48,y-h],[x+w,y],[x+w*.28,y+h],[x-w*.72,y+h*.54]],wet?'#bce3f438':'#e6f4f378');
 }
}
const paintedDistrictFields=Object.freeze({'D-G1':'district-port-overhead','D-G2':'district-garden-overhead','D-G3':'district-tram-overhead','D-TRY':'academy-overhead','D-SF':'district-garden-overhead','D-F':'harbor-final-overhead'});
const paintedFieldAssets=new Set(['surround','city-aurora-overhead','north-port-overhead','district-garden-snow','lisbon-harbor-overhead',...Object.values(paintedDistrictFields)]);
function lisbonLeagueScene(m,includeHome=true){
 return typeof m?.fixture==='string'&&/^L[1-9][0-9]*-D2-R(?:[1-9]|1[0-4])$/.test(m.fixture)&&
  !m.storyCity&&!m.storyFixture&&!m.communityKey&&!m.cupKey&&!m.worldKey&&m.opponentName==='Порт Лиссабон'&&
  (!m.stadium&&m.arena==='ember'&&m.venue==='Маяк'&&m.fixturePlace==='Португалия · Лиссабон'&&m.surface==='coastal'||
   includeHome&&m.arena==='aurora'&&m.venue==='Аврора'&&m.stadium?.fixture===m.fixture);
}
function gardenFieldKey(m,prefs){
 return m?.weather==='снег'&&prefs?.weatherFX!==false?'district-garden-snow':'district-garden-overhead';
}
function paintedFieldKey(m,prefs){
 if(prefs?.contrast||prefs?.lite)return null;
 if(m?.storyFixture==='yard')return m.kickoffLight==='night'?null:'surround';
 if(m?.storyDistrictKey==='D-G1'&&m?.arena==='aurora'&&m?.venue==='Муниципальное поле «Аврора»')return 'city-aurora-overhead';
 if(m?.storyDistrictKey==='D-G1'&&m?.arena==='garden'&&m?.venue==='Двор у школы')return 'surround';
 const originalAurora=m?.storyCity===true&&(!m.stadium||m.stadium.level===0)||
  typeof m?.fixture==='string'&&m.stadium?.fixture===m.fixture&&m.stadium.level===0;
 if(originalAurora&&m.arena==='aurora'&&m.venue==='Аврора'&&!m.communityKey&&!m.cupKey&&!m.worldKey)return 'city-aurora-overhead';
 if(typeof m?.fixture==='string'&&/^L[1-9]\d*-R(?:[1-9]|1[0-4])$/.test(m.fixture)&&!m.stadium&&
  !m.storyCity&&!m.storyFixture&&!m.communityKey&&!m.cupKey&&!m.worldKey){
  if(m.arena==='port'&&m.venue==='Северный порт'&&m.opponentName==='Норд Юнайтед')return 'north-port-overhead';
  // Same ground as the district rounds, not the same opposing squad.
  if(m.arena==='garden'&&m.venue==='Сад фонарей'&&m.opponentName==='Сора Сити')return gardenFieldKey(m,prefs);
 }
 if(lisbonLeagueScene(m,false))return 'lisbon-harbor-overhead';
 if(m?.storyDistrictKey==='D-F'&&m.arena!=='port')return null;
 if(m?.storyFixture==='street'&&Object.hasOwn(paintedDistrictFields,m.storyDistrictKey)){
  const key=paintedDistrictFields[m.storyDistrictKey];return key==='district-garden-overhead'?gardenFieldKey(m,prefs):key;
 }
 return null;
}
function districtLandmark(m,contrast){
 return !contrast&&m.storyFixture==='street'&&m.storyDistrictKey?
  (m.arena==='port'?(m.storyDistrictKey==='D-F'?'harbor':'overpass'):m.arena==='garden'?'park':m.arena==='aurora'?'terrace':null):null;
}
function districtSideline(c,p,kind,q){
 if(kind==='overpass'){
  for(const y of [-6.6,72]){
   q(2,y,101,.8,'#293f4b','#74858b');q(2,y+.19,101,.13,'#d5c292');
   for(const x of [5,23,42,63,82,100])q(x,y+.72,1.15,1.9,'#74858b');
  }
 }else if(kind==='harbor'){
  for(const y of [-10.5,75.5]){
   q(-3,y,110,3.4,'#376371','#61838a');
   for(const x of [12,76]){q(x,y+.7,11,1.15,'#d0cbb0','#80684f');q(x+2,y+.95,6,.55,'#875a49');}
  }
 }else if(kind==='park'){
  for(const y of [-5.9,73.6])for(const x of [6,16,28,41,64,77,91,100]){
   const [sx,sy]=p.v(x,y),r=Math.max(2.1,p.scale*.75);
   ell(c,sx,sy,r*1.4,r*.85,'#244739');ell(c,sx-r*.22,sy-r*.21,r,r*.74,'#749461');ell(c,sx+r*.34,sy-r*.18,r*.71,r*.60,'#4e7558');
  }
 }else if(kind==='terrace'){
  for(const y of [-6.5,72.4])for(const x of [5,37,69]){
   q(x,y,28,1.9,'#686774','#beb194');q(x+.5,y+.7,27,.15,'#e0bb92');q(x+1,y+1.3,26,.23,'#936879');
  }
 }
}
function paintYardPlate(c,img,w,h,minX,minY,maxX,maxY,extend){
 // Keep the original painting centered and reflect only the margins the camera exposes.
 if(!extend){c.drawImage(img,0,0,w,h);return;}
 for(let row=Math.floor(minY/h);row<Math.ceil(maxY/h);row++){
  for(let col=Math.floor(minX/w);col<Math.ceil(maxX/w);col++){
   const flipX=Math.abs(col)%2===1,flipY=Math.abs(row)%2===1;
   c.save();c.translate((col+Number(flipX))*w,(row+Number(flipY))*h);
   c.scale(flipX?-1:1,flipY?-1:1);c.drawImage(img,0,0,w,h);c.restore();
  }
 }
}
function paintedPlateBounds(p){
 const outer=[[-11,-11],[116,-11],[116,79],[-11,79]].map(q=>p.v(...q));
 const xs=outer.map(q=>q[0]),ys=outer.map(q=>q[1]),left=Math.min(...xs),top=Math.min(...ys);
 return {left,top,w:Math.max(...xs)-left,h:Math.max(...ys)-top};
}
function yardScenery(c,p,img,condition,extend=false){
 // Project the boundary, then paint only the outside. The turf, lines, goals and hit-testing use the original camera.
 const inner=[[0,0],[105,0],[105,68],[0,68]].map(q=>p.v(...q));
 const {left,top,w,h}=paintedPlateBounds(p);
 c.save();c.beginPath();c.rect(0,0,p.w,p.h);c.moveTo(...inner[0]);
 for(const q of inner.slice(1))c.lineTo(...q);
 c.closePath();c.clip('evenodd');
 if(!(w>0&&h>0)){c.restore();return;}
 c.save();
 if(p.portrait){
  c.translate(left,top+h);c.rotate(-Math.PI/2);
  paintYardPlate(c,img,h,w,top+h-p.h,-left,top+h,p.w-left,extend);
 }else{
  c.translate(left,top);paintYardPlate(c,img,w,h,-left,-top,p.w-left,p.h-top,extend);
 }
 c.restore();
 const tint={'дождь':'#1535455e','гроза':'#111f476e','снег':'#ddeefa58','туман':'#e1e9ed49'}[condition];
 if(tint){c.fillStyle=tint;c.fillRect(0,0,p.w,p.h);}
 c.restore();
}
function yardTurf(c,p,img,paintedGrass=false){
 // Take only grass from the same painted plate; no fence or buildings inside the touchlines.
 const shape=polyRect(0,0,105,68),corners=shape.slice(0,4).map(q=>p.v(...q));
 const xs=corners.map(q=>q[0]),ys=corners.map(q=>q[1]);
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 if(!(w>0&&h>0&&img.naturalWidth>0&&img.naturalHeight>0))return;
 const sw=img.naturalWidth,sh=img.naturalHeight,crop=paintedGrass?[0,0,sw,sh]:[sw*.23,sh*.25,sw*.55,sh*.53];
 c.save();path(c,p,shape,null);c.clip();
 c.fillStyle=paintedGrass?'#31594e':'#526a37';c.fillRect(x,y,w,h);
 c.globalAlpha=paintedGrass?.93:.78;
 if(p.portrait){
  c.save();c.translate(x,y+h);c.rotate(-Math.PI/2);c.drawImage(img,...crop,0,0,h,w);c.restore();
 }else c.drawImage(img,...crop,x,y,w,h);
 c.globalAlpha=1;
 // A thin green glaze maintains white-line and player-marker contrast under the warm palette.
 if(!paintedGrass){c.fillStyle='#2e522c29';c.fillRect(x,y,w,h);}
 c.restore();
}
function yardGrassWear(c,p,weather){
 // Mix neighborhood dirt into worn spots, not into lines, shadows or hit targets.
 if(weather==='снег')return false;
 c.save();path(c,p,polyRect(0,0,105,68),null);c.clip();
 const mud=weather==='дождь'||weather==='гроза';
 const wear=[
  [0,34,4.6,5.1,.40],[105,34,4.6,5.1,.40],
  [11,34,1.3,1.2,.25],[94,34,1.3,1.2,.25],[52.5,34,1.9,1.4,.23]
 ];
 for(const [x,y,rx,ry,opacity] of wear){
  const [sx,sy]=p.v(x,y),[ex,ey]=p.v(x+rx,y),[nx,ny]=p.v(x,y+ry);
  const a=p.portrait?Math.hypot(nx-sx,ny-sy):Math.hypot(ex-sx,ey-sy);
  const b=p.portrait?Math.hypot(ex-sx,ey-sy):Math.hypot(nx-sx,ny-sy);
  if(!(a>.1&&b>.1))continue;
  c.save();c.translate(sx,sy);c.scale(a,b);
  const g=c.createRadialGradient(-.04,.02,.06,0,0,1);
  const soil=mud?'62,52,39':'166,129,70';
  g.addColorStop(0,'rgba('+soil+','+opacity+')');
  g.addColorStop(.56,'rgba('+soil+','+(opacity*.53).toFixed(3)+')');
  g.addColorStop(1,'rgba('+soil+',0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 c.restore();return true;
}
function yardGroundLight(c,p,weather){
 if(!['солнце','ветер','жара'].includes(weather))return false;
 // The fence is on the far touchline: each post casts toward the same light direction.
 // Clip to grass and draw before the tactical markings so no shadow crosses a control or changes a hit target.
 c.save();path(c,p,polyRect(0,0,105,68),null);c.clip();
 const start=p.v(51,0),end=p.v(51,15),gradient=c.createLinearGradient(...start,...end);
 gradient.addColorStop(0,'#172f3e50');gradient.addColorStop(.54,'#172f3e36');gradient.addColorStop(1,'#172f3e00');
 for(let x=-9;x<105;x+=8.5)path(c,p,[[x,0],[x+.38,0],[x+8.62,15],[x+7.88,15]],gradient);
 path(c,p,[[-4,3],[105,3],[112,3.46],[0,3.46]],'#172f3e32');
 path(c,p,[[-4,6.1],[105,6.1],[112,6.46],[0,6.46]],'#172f3e2a');
 c.restore();return true;
}
function yardGoalRoof(depth){return 2.32-depth*.42;}
function yardGoalPath(c,p,points,fill,stroke,width=1){
 c.beginPath();
 for(let i=0;i<points.length;i++){
  const [x,y,z]=points[i];
  const [sx,sy]=p.v(x,y),lift=z*Math.max(.7,p.scale*.86);
  if(i)c.lineTo(sx,sy-lift);else c.moveTo(sx,sy-lift);
 }
 if(fill){c.closePath();c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function drawYardGoal(c,p,x){
 const d=x===0?-1:1,L=30.34,R=37.66,depth=2.7,back=x+d*depth;
 const h=yardGoalRoof(0),b=yardGoalRoof(1),line=Math.max(1.25,p.scale*.23);
 const draw=(pts,fill,stroke,w)=>yardGoalPath(c,p,pts,fill,stroke,w);
 draw([[x,L,0],[back,L,0],[back,R,0],[x,R,0]],'#172e3390');
 draw([[back,L,0],[back,L,b],[back,R,b],[back,R,0]],'#263b4959','#d5e9eb91',.76);
 for(const y of [L,R])draw([[x,y,0],[back,y,0],[back,y,b],[x,y,h]],'#c8e4dc29','#e1efe0ab',.8);
 draw([[x,L,h],[back,L,b],[back,R,b],[x,R,h]],'#c3d9d530','#d8edd9c2',.8);
 for(let i=1;i<9;i++){
  const y=L+(R-L)*i/9;
  draw([[x,y,h],[back,y,b],[back,y,0]],null,'#ebf4e2a0',.62);
 }
 for(let i=1;i<4;i++){
  const k=i/4,xx=x+d*depth*k,z=yardGoalRoof(k);
  draw([[xx,L,0],[xx,L,z],[xx,R,z],[xx,R,0]],null,'#ebf4e296',.6);
 }
 for(let i=1;i<4;i++){const hh=b*i/4;draw([[back,L,hh],[back,R,hh]],null,'#d9ece284',.57);}
 const front=[[x,L,0],[x,L,h],[x,R,h],[x,R,0]];
 draw(front,null,'#203743bb',line+1.45);
 draw(front,null,'#edf5ea',line);
}
function drawDuoCourt(c,p,prefs,weather,art=null){
 const contrast=prefs?.contrast,ink=Presentation.contrastColors;
 const line=contrast?ink.line:'#e5d8b6',width=Math.max(contrast?1.8:1.05,p.scale*.20);
 const box=(x,y,w,h,fill,stroke)=>path(c,p,polyRect(x,y,w,h),fill,stroke,width);
 c.fillStyle=contrast?ink.edge:'#222f34';c.fillRect(0,0,p.w,p.h);
 if(!contrast){
  box(-8,-7,121,82,'#68584b');
  if(art?.edge&&!prefs?.lite)yardScenery(c,p,art.edge,prefs?.weatherFX===false?null:weather,true);
  // Distinct worn green hardcourt remains a quiet background for the painted players.
  const curb=art?.edge?'#45453ac4':'#4c4541';
  box(-1.6,-1.7,108.2,71.4,curb);
  if(art?.edge)for(const y of [-2.9,70.5])path(c,p,[[1,y],[104,y]],null,'#b3a78a9c',.8);

  for(const y of [-4.5,72.5]){
   path(c,p,[[-6,y],[111,y]],null,'#a18a6a',1.1);
   for(let x=0;x<=105;x+=9)path(c,p,[[x,y-1],[x,y+1]],null,'#c2aa82',Math.max(.8,p.scale*.28));
  }
 }
 box(0,0,105,68,contrast?ink.grass:'#435851');
 if(!contrast){
  if(art?.turf&&!prefs?.lite){
   yardTurf(c,p,art.turf,true);
   box(0,0,105,68,'#304b4190');
  }

  const random=seeded();
  for(let i=0;i<85;i++){
   const x=2+random()*100,y=1+random()*65,l=.2+random()*1.8;
   path(c,p,[[x,y],[x+l,y+l*.17]],null,i%3?'#756e5960':'#131c1c55',.65);
  }
  for(const [x,y] of [[18,14],[81,52],[54,35]]){
   path(c,p,[[x,y],[x+1.3,y+.8],[x+1.7,y+2.1],[x+3.9,y+2.7]],null,'#25332e8c',1.2);
  }
  if(prefs?.weatherFX!==false)groundWeather(c,p,weather);
 }
 box(0,0,105,68,null,line);
 path(c,p,[[52.5,0],[52.5,68]],null,line,width);
 arcWorld(c,p,52.5,34,5,0,Math.PI*2,line,width);
 c.save();c.setLineDash([3,3]);
 for(const [x,y] of [[0,13.84],[88.5,13.84]])box(x,y,16.5,40.32,null,line);
 c.restore();
 for(const x of [0,105])drawYardGoal(c,p,x);
}
function drawLateTram(c,p){
 const q=(x,y,w,h,fill)=>path(c,p,polyRect(x,y,w,h),fill);
 q(-6,-9.5,117,2.55,'#66514d');
 for(let x=-5;x<111;x+=3.6)q(x,-9.5,.55,2.55,'#392f34');
 for(const y of [-9.35,-7.34])q(-6,y,117,.22,'#9d9691');
 c.save();path(c,p,polyRect(0,0,105,68),null);c.clip();
 q(0,0,105,68,'#0c173955');
 for(const [x,y] of [[12,7],[93,61]]){
  const [sx,sy]=p.v(x,y),radius=p.scale*41;
  const g=c.createRadialGradient(sx,sy,0,sx,sy,radius);
  g.addColorStop(0,'#ffdfa866');g.addColorStop(.43,'#f1ce7040');g.addColorStop(1,'#ffe0ac00');
  c.fillStyle=g;c.fillRect(sx-radius,sy-radius,radius*2,radius*2);
 }
 c.restore();
}
function stadium(R,p){
 const {w,h,dpr,budget}=R.size,stands=Stadium.standProfile(R.m),lights=Stadium.lightProfile(R.m),cvs=document.createElement('canvas');cvs.width=R.canvas.width;cvs.height=R.canvas.height;const c=cvs.getContext('2d');c.scale(dpr,dpr);
 if(R.m.storyFixture==='yard-duo'){
  R.canvas.dataset.fieldArtwork='yard-duo-court';
  delete R.canvas.dataset.fieldArtworkRequested;delete R.canvas.dataset.turfArtwork;
  const pref=R.opts.presentation,art=!pref?.lite&&!pref?.contrast?{edge:derbyCel('surround'),turf:derbyCel('yard-turf-compact')??derbyCel('yard-turf')}:null;
  R.canvas.dataset.yardFrame=art?.edge?'painted':'flat';
  drawDuoCourt(c,p,pref,R.m.weather,art);return cvs;
 }
 delete R.canvas.dataset.yardFrame;
 const contrast=R.opts.presentation?.contrast,ink=Presentation.contrastColors;
 if(contrast){c.fillStyle=ink.edge;c.fillRect(0,0,w,h);}
 const yard=R.m.storyFixture==='yard'&&!contrast,setting=R.opts.presentation,late=yard&&R.m.kickoffLight==='night';
 const fieldKey=paintedFieldKey(R.m,setting),requested=fieldKey?derbyCel(fieldKey):null;
 const gardenFallback=fieldKey==='district-garden-snow'&&!requested?derbyCel('district-garden-overhead'):null;
 const yardPlate=requested??gardenFallback;
 R.canvas.dataset.fieldArtwork=late?'yard-tram-night':requested?fieldKey:gardenFallback?'district-garden-overhead':'standard';
 if(fieldKey)R.canvas.dataset.fieldArtworkRequested=fieldKey;
 else delete R.canvas.dataset.fieldArtworkRequested;
 if(R.m.storyDistrictKey)R.canvas.dataset.districtFixture=R.m.storyDistrictKey;
 if(R.m.arena)R.canvas.dataset.fieldArena=R.m.arena;
 const cols=yard?['#54836b','#4b755e','#243d3e','#53605a']:{aurora:['#328451','#2d744a','#0d263f','#233e58'],port:['#337d5c','#2b6f53','#122a3c','#365567'],garden:['#368b4d','#2b8041','#1c2f35','#344f50'],ember:['#468a42','#3b793b','#2c223d','#503e5a']}[R.m.arena]||['#328451','#2d744a','#0d263f','#233e58'];
 const q=(x,y,w,h,col,st)=>path(c,p,polyRect(x,y,w,h),col,st);
 const band=c.createLinearGradient(0,0,w,h);band.addColorStop(0,yard&&!late?'#52655f':lights?.sky[0]??'#101e31');band.addColorStop(1,yard&&!late?'#22393a':lights?.sky[1]??'#08101d');c.fillStyle=band;c.fillRect(0,0,w,h);
 if(yard){
  q(-11.6,-11.6,128.2,91.2,'#2c4242');q(-7,-7,119,82,'#55726a');q(-2.6,-2.6,110.2,73.2,'#30574c');
  for(const y of [-6.6,73.9]){
   q(-7,y,119,.28,'#d0c49a');q(-7,y+1.4,119,.18,'#9bad9d');
   for(let x=-7;x<112;x+=7)q(x,y-1.3,.18,4.1,'#748f84');
  }
  for(const x of [-7.7,111.8])q(x,-6.6,.22,81,'#879d8c');
 }else{
 q(-11.6,-11.6,128.2,91.2,'#080f1f');q(-10.8,-10.8,126.6,89.6,cols[2]);q(-6.8,-6.8,118.6,81.6,'#344559');q(-5.55,-5.55,116.1,79.1,'#0b202f');q(-3.9,-3.9,112.8,75.8,'#233647');q(-2.8,-2.8,110.6,73.6,'#24694c');
 for(const [x,y,a,b] of [[-5,-5.7,115,.38],[-5,73.05,115,.38],[-5.7,-5,.38,78],[110.3,-5,.38,78]])q(x,y,a,b,'#d7eaff9c');
 for(const y of [-7.1,74.9])for(let x=0;x<=104;x+=13){q(x,y,1.05,1.75,'#879db5');q(x+.15,y+.18,.65,1.18,'#bacce0');}
 for(let i=0;i<3;i++){const a=-9+i*1.42,b=73+i*1.42;q(-10,a,125,.42,i%2?'#7e90a7':'#314b62');q(-10,b,125,.42,i%2?'#7e90a7':'#314b62');q(-9+i*1.35,-4,.42,76,'#557086');q(110+i*1.35,-4,.42,76,'#557086')}
 for(let i=0;i<15;i++){const x=2+i*7.25;q(x,-9,.56,4,stands.trim);q(x,73,.56,4,stands.trim)}
 for(let i=3;i<stands.rows;i++){
  const inset=(i-2)*.55;
  q(-9,-9.6-inset,123,.25,stands.trim);q(-9,78+inset,123,.25,stands.trim);
  q(-9.8-inset,-2,.25,72,stands.trim);q(114.1+inset,-2,.25,72,stands.trim);
 }
 }
 const grass=yardPlate&&fieldKey==='surround'?(derbyCel('yard-turf')??derbyCel('yard-turf-compact')):null;
 if(grass)R.canvas.dataset.turfArtwork='yard-turf';else delete R.canvas.dataset.turfArtwork;
 if(yardPlate){yardScenery(c,p,yardPlate,setting?.weatherFX===false?null:R.m.weather,fieldKey==='surround');yardTurf(c,p,grass??yardPlate,!!grass);}
 if(grass)yardGrassWear(c,p,setting?.weatherFX===false?null:R.m.weather);
 if(yard&&yardPlate&&setting?.weatherFX!==false)yardGroundLight(c,p,R.m.weather);
 if(contrast)q(0,0,105,68,ink.grass);
 for(let i=0;i<(contrast||yardPlate?0:14);i++){q(i*7.5,0,7.53,68,cols[i%2]);q(i*7.5,0,.4,68,'#b3e8b314');
  for(let j=1;j<5;j++)q(i*7.5+j*1.35,0,.075,68,j%2?'#e7ffd720':'#183d2d20');
 }
 for(const [x,y] of [[0,0],[0,68],[105,0],[105,68]]){const pt=p.v(x,y),size=Math.max(2,p.scale*.75);c.fillStyle='#253536';c.fillRect(pt[0]-.5,pt[1]-size*2.7,1,size*2.7);}
 const rnd=seeded();
 for(const [x,y,a,b] of [[-10,-9,125,4],[-10,73,125,4],[-9,-4,4,76],[110,-4,4,76]]){
   if(yardPlate||yard&&a<=b)continue;
   q(x,y,a,b,cols[3]);
   for(let i=0;i<(budget.crowd?(yard?22:a>b?stands.endCrowd:stands.sideCrowd):0);i++){
    const [sx,sy]=p.v(x+rnd()*a,y+rnd()*b);
    const v=Math.max(.4,p.scale*(.16+rnd()*.12));c.fillStyle=['#ccd6ec','#f5bd67','#60a6e4','#966c9f','#e38289'][Math.floor(rnd()*5)];c.globalAlpha=.37+rnd()*.54;c.fillRect(sx,sy,v,v*1.12);
   }c.globalAlpha=1;
 }
 const landmark=districtLandmark(R.m,contrast);
 if(landmark&&!yardPlate)districtSideline(c,p,landmark,q);
 for(let i=0;i<(contrast||yard||yardPlate||landmark?0:7);i++){
  for(const yy of [-4.3,70.15]){
   const bx=i*15+.3,bw=14,panel=i%2?'#20355c':'#293e62';q(bx,yy,bw,1.9,panel,'#95bad56b');
   const [sx,sy]=p.v(bx+bw/2,yy+.97);c.save();c.translate(sx,sy);if(p.portrait)c.rotate(-Math.PI/2);c.textAlign='center';c.textBaseline='middle';c.fillStyle=i%2?'#fbd185':'#a9d8f6';c.font='800 '+Math.max(3,Math.min(10,p.scale*1.20))+'px sans-serif';c.fillText(['RISING STARS','ЛИГА','ASA SPORT'][i%3],0,0,bw*p.scale*.87);c.restore();
  }
 }
 for(let i=0;i<(budget.grass&&!yardPlate?1900:0);i++){const [x,y]=p.v(rnd()*105,rnd()*68);c.globalAlpha=.12;c.fillStyle=rnd()>.55?'#c2ffb3':'#145439';c.fillRect(x,y,Math.max(.5,p.scale*.19),Math.max(.5,p.scale*.17))}c.globalAlpha=1;
 const vignette=c.createRadialGradient(w*.49,h*.48,Math.min(w,h)*.23,w*.49,h*.48,Math.max(w,h)*.64);
 vignette.addColorStop(0,'#080f2200');vignette.addColorStop(1,lights?.edge??'#08152263');c.fillStyle=vignette;c.fillRect(0,0,w,h);
 if(late)drawLateTram(c,p);
 if(budget.weather&&R.opts.presentation?.weatherFX!==false)groundWeather(c,p,R.m.weather);
 const white=contrast?ink.line:'#e5ffebed',lw=Math.max(contrast?1.6:.9,p.scale*.16);
 for(const box of [[0,0,105,68],[0,13.84,16.5,40.32],[88.5,13.84,16.5,40.32],[0,24.84,5.5,18.32],[99.5,24.84,5.5,18.32]])path(c,p,polyRect(...box),null,white,lw);
 path(c,p,[[52.5,0],[52.5,68]],null,white,lw);
 arcWorld(c,p,52.5,34,9.15,0,Math.PI*2,white,lw);
 arcWorld(c,p,11,34,9.15,-.93,.93,white,lw);
 arcWorld(c,p,94,34,9.15,Math.PI-.93,Math.PI+.93,white,lw);
 for(const [x,y,a] of [[0,0,0],[105,0,Math.PI/2],[105,68,Math.PI],[0,68,Math.PI*1.5]]){arcWorld(c,p,x,y,1,a,a+Math.PI*.5,white,lw);const z=p.v(x,y);ell(c,...z,2.1,2.1,'#ffb94b')}
 for(const x of [11,52.5,94]){const pt=p.v(x,34);ell(c,...pt,Math.max(1,p.scale*.24),Math.max(1,p.scale*.24),'#f4fff5')}
 for(const x of [0,105]){
  if(yard&&yardPlate){drawYardGoal(c,p,x);continue;}
  const d=x===0?-1:1,back=x+d*2.7;
  path(c,p,[[x,30.34],[back,29.8],[back,38.2],[x,37.66],[x,30.34]],'#d4eeff44','#eff9ff',Math.max(1,p.scale*.22));
  for(let i=0;i<9;i++){let yy=30.2+i*.9;path(c,p,[[x,yy],[back,yy]],null,'#f1ffff9c',.67)}
  for(let b=1;b<4;b++)path(c,p,[[x+d*b*.58,30.2],[x+d*b*.58,37.8]],null,'#e1f4ff83',.71)
 }
 for(const [x,y] of (contrast?[]:[[-2,-2],[-2,70],[107,-2],[107,70]])){
   const [sx,sy]=p.v(x,y),rad=p.scale*14;const g=c.createRadialGradient(sx,sy,0,sx,sy,rad);g.addColorStop(0,lights?.shine??'#d7f0ff59');g.addColorStop(1,'#eaf6ff00');c.fillStyle=g;c.fillRect(sx-rad,sy-rad,rad*2,rad*2)
 }
 return cvs
}
function stateVisual(g){
 const fx=R.review?.fx??g.fx;if(!fx)return T.snap(g);
 return Pitch.replayFrame(fx,{brief:R.opts.presentation?.lite||R.opts.presentation?.reduce||R.opts.presentation?.contrast||matchMedia('(prefers-reduced-motion: reduce)').matches});
}
function derbyWardrobe(q){
 if(q.team!==0)return null;
 const id=q.id;
 if(id==='P09')return {kit:'#679fae',hi:'#d6f1e7',dark:'#306579',hair:'#26263c'};
 if(id==='P10')return {kit:'#db765d',hi:'#ffd2a0',dark:'#944d3e',hair:'#412735'};
 if(id==='P06')return {kit:'#b9a0dc',hi:'#eee4ff',dark:'#6d5797',hair:'#34283c'};
 if(id==='P01')return {kit:'#e2ad65',hi:'#fff0bd',dark:'#94643b',hair:'#4a3434'};
 if(id==='P02')return {kit:'#81b882',hi:'#deefd0',dark:'#436b4c',hair:'#27343c'};
 if(id==='P08')return {kit:'#77b2b0',hi:'#dff0db',dark:'#3d7275',hair:'#604139'};
 if(id==='Y101')return {kit:'#a88cc3',hi:'#f5dfed',dark:'#5c487c',hair:'#3b3446'};
 if(id==='Y102')return {kit:'#b5a86e',hi:'#f9ebae',dark:'#6c653e',hair:'#413c35'};
 return null;
}
const nordLeagueArt=['north-derby-atlas','north-keeper-atlas','rival-a','rival-b','keeper-away','dive-away'];
const soraLeagueArt=['sora-league-atlas','sora-keeper-atlas','sora-league-step'];
const derbyCels=new Map(),derbyRoster=Object.freeze({
 P09:'ready',P10:'ren',P06:'leo',P01:'kai',P02:'dan',P08:'theo',Y101:'nikita',Y102:'sasha'
});
const yardBodyAtlas=new Map([['P10','ren-derby-atlas'],['P06','leo-derby-atlas'],['P08','theo-derby-atlas'],['P02','dan-derby-atlas']]);
const yardStanceAtlas=['hero-yard-ready','ready','ren','leo','kai','dan','theo','nikita','sasha','rival-a','rival-b','keeper-home','keeper-away'];
function derbyStanceTile(key){
 const cell=yardStanceAtlas.indexOf(key);
 if(cell<0)return null;
 const img=derbyCel('derby-stance-atlas');
 if(!img||img.naturalWidth!==240||img.naturalHeight!==168)return null;
 return {img,x:(cell%5)*48,y:Math.floor(cell/5)*56,w:48,h:56};
}
function derbyCel(key){
 const url=window.RisingDerbyOpeningArt?.[key]??window.RisingYardArt?.[key];
 if(!url)return null;
 let img=derbyCels.get(url);
 if(!img){
  img=new Image();derbyCels.set(url,img);
  img.onload=()=>{
   const field=R?.canvas?.isConnected&&paintedFieldKey(R.m,R.opts.presentation);
   const turf=key==='yard-turf'||key==='yard-turf-compact';
   const duo=R?.canvas?.isConnected&&R.m.storyFixture==='yard-duo';
   if(turf&&field!=='surround'&&!duo)return;
   if(duo&&yardDuoCels.includes(key)&&!R.opts.presentation?.lite&&!R.opts.presentation?.contrast){
    if(key==='surround'||turf)R.bg=null;
    paint();return;
   }
   const gardenFallback=field==='district-garden-snow'&&key==='district-garden-overhead';
   if(field&&(field===key||gardenFallback||!paintedFieldAssets.has(key))){if(field===key||gardenFallback||turf)R.bg=null;paint();}
   else if(R?.canvas?.isConnected&&!R.opts.presentation?.lite&&!R.opts.presentation?.contrast&&(nordLeagueArt.includes(key)&&northLeagueScene(R.m)||soraLeagueArt.includes(key)&&soraLeagueScene(R.m)||
    (key==='lisbon-outfield-atlas'||key==='lisbon-keeper-atlas')&&lisbonLeagueScene(R.m)))paint();
  };
  img.src=url;
 }
 return img.complete&&img.naturalWidth>0&&img.naturalHeight>0?img:null;
}
const yardMatchCels=['surround','keeper-home','keeper-away','dive-home','dive-away','ready','hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-shot-atlas','ren-derby-atlas','leo-derby-atlas','theo-derby-atlas','dan-derby-atlas','north-derby-atlas','kai-keeper-atlas','north-keeper-atlas','nikita-keeper-atlas','hero-receive-atlas','windup','contact','follow',
 'ren','leo','dan','kai','theo','nikita','sasha','rival-a','rival-b'];
const yardDuoCels=['surround','yard-turf-compact','yard-turf','derby-stance-atlas','hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-shot-atlas','hero-receive-atlas','ren-derby-atlas','leo-derby-atlas','rival-a','rival-b'];
function prewarmYardDuoArt(settings){
 if(settings?.lite||settings?.contrast||typeof Image!=='function')return;
 for(const key of yardDuoCels)derbyCel(key);
}
function prewarmYardStances(settings){if(!settings?.lite&&!settings?.contrast&&typeof Image==='function')derbyCel('derby-stance-atlas');}
function prewarmYardArt(settings,fieldOnly=false){
 if(settings?.lite||settings?.contrast||typeof Image!=='function')return;
 prewarmYardStances(settings);
 for(const key of fieldOnly?yardMatchCels.slice(0,1):yardMatchCels)derbyCel(key);
 derbyCel('yard-turf');
}
const metroBody=Object.freeze({a:'metro-a',b:'metro-b',ready:true});
function cityMetroScene(m){
 return m?.storyCity===true&&m.arena==='aurora'&&m.venue==='Аврора'&&m.opponentName==='Метро Старз'&&!m.communityKey&&!m.cupKey&&!m.worldKey;
}
function northLeagueScene(m){
 return typeof m?.fixture==='string'&&/^L[1-9]\d*-R(?:[1-9]|1[0-4])$/.test(m.fixture)&&
  !m.storyCity&&!m.storyFixture&&!m.communityKey&&!m.cupKey&&!m.worldKey&&m.opponentName==='Норд Юнайтед'&&
  (m.arena==='port'&&m.venue==='Северный порт'&&!m.stadium||
   m.arena==='aurora'&&m.venue==='Аврора'&&m.stadium?.fixture===m.fixture);
}
function soraLeagueScene(m){
 return typeof m?.fixture==='string'&&/^L[1-9]\d*-R(?:[1-9]|1[0-4])$/.test(m.fixture)&&
  !m.storyCity&&!m.storyFixture&&!m.communityKey&&!m.cupKey&&!m.worldKey&&m.opponentName==='Сора Сити'&&
  (m.venue==='Сад фонарей'&&m.arena==='garden'&&!m.stadium||
   m.venue==='Аврора'&&m.arena==='aurora'&&m.stadium?.fixture===m.fixture);
}
function prewarmCityDebutArt(settings,m){
 if(typeof Image!=='function')return;
 if(!settings?.lite&&!settings?.contrast&&northLeagueScene(m)){
  for(const key of nordLeagueArt)derbyCel(key);
 }
 if(!settings?.lite&&!settings?.contrast&&soraLeagueScene(m)){
  for(const key of soraLeagueArt)derbyCel(key);
 }
 if(!settings?.lite&&!settings?.contrast&&m?.opponentName==='Порт Лиссабон'&&lisbonLeagueScene(m)){
  derbyCel('lisbon-outfield-atlas');derbyCel('lisbon-keeper-atlas');
 }
 const field=paintedFieldKey(m,settings);
 if(field==='north-port-overhead'||field==='lisbon-harbor-overhead'||(field==='district-garden-overhead'||field==='district-garden-snow')&&!m.storyFixture){derbyCel(field);return;}
 if(field!=='city-aurora-overhead')return;
 derbyCel(field);
 if(!m.clubKit||m.clubKit==='classic')for(const key of ['hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-shot-atlas','hero-receive-atlas','district-home-ren','district-ren-run','district-ren-step'])derbyCel(key);
 if(cityMetroScene(m)){
  for(const key of [...yardMatchCels.slice(1,-2),'max-flint','district-home-ren','city-rio',metroBody.a,metroBody.b,metroBody.a+'-ready',metroBody.b+'-ready'])derbyCel(key);
 }
}
const districtBodies=Object.freeze({
 'D-G1':{a:'bridge-a',b:'bridge-b',ready:true},
 'D-G2':{a:'lantern-a',b:'lantern-b',ready:true},
 'D-G3':{a:'tram-a',b:'tram-b',ready:true},
 'D-TRY':{a:'academy-a',b:'academy-b',ready:true},
 'D-SF':{a:'south-park-a',b:'south-park-b',ready:true},
 'D-F':{a:'harbor-a',b:'harbor-b',ready:true}
});
function prewarmDistrictArt(settings,fixtureKey,weather){
 const field=paintedFieldKey({storyFixture:'street',storyDistrictKey:fixtureKey,weather,...(fixtureKey==='D-F'?{arena:'port'}:{})},settings);
 if(!field||typeof Image!=='function')return;
 derbyCel(field);
 const club=Object.hasOwn(districtBodies,fixtureKey)?districtBodies[fixtureKey]:null;
 if(!club)return;
 const sides=[club.a,club.b,...(club.ready?[club.a+'-ready',club.b+'-ready']:[]),'district-ren-run','district-ren-step'];
 if(fixtureKey==='D-G1')sides.push('bridge-keeper-atlas');
 for(const key of [...yardMatchCels.slice(1,-2),'max-flint','district-home-ren',...sides])derbyCel(key);
}
function duoBodyScale(height){
 return Number.isFinite(height)&&height>0?Math.min(1.48,1+12/height):1;
}
function drawDerbyCel(c,q,x,y,px,h,top,facing,shot,pose,gait=null){
 const city=cityMetroScene(R.m),derby=R.m.storyFixture==='yard',duo=R.m.storyFixture==='yard-duo',yard=derby||duo;
 const nord=q.team===1&&/^P(?:1[2-9]|2[0-2])$/.test(q.id)&&northLeagueScene(R.m);
 const soraKeeper=q.team===1&&q.id==='P12'&&q.role==='GK'&&soraLeagueScene(R.m);
 const sora=q.team===1&&q.role!=='GK'&&/^P(?:1[3-9]|2[0-2])$/.test(q.id)&&soraLeagueScene(R.m);
 const isLisbon=q.team===1&&R.m.opponentName==='Порт Лиссабон'&&lisbonLeagueScene(R.m);
 const lisbonKeeper=isLisbon&&q.role==='GK'&&q.id==='P12';
 const lisbon=isLisbon&&q.role!=='GK'&&/^P(?:1[3-9]|2[0-2])$/.test(q.id);
 const club=city?metroBody:R.m.storyFixture==='street'&&Object.hasOwn(districtBodies,R.m.storyDistrictKey)&&(R.m.storyDistrictKey!=='D-F'||R.m.arena==='port')?districtBodies[R.m.storyDistrictKey]:null,district=!!club;
 // Keep our two named players' art at the home arena, not the opponent's uniforms.
 const auroraPlayer=q.team===0&&q.role!=='GK'&&(q.id==='P09'||q.id==='P10')&&
  (R.m.storyCity===true||typeof R.m.fixture==='string'&&R.m.stadium?.fixture===R.m.fixture)&&
  typeof paintedFieldKey==='function'&&paintedFieldKey(R.m,R.opts.presentation)==='city-aurora-overhead';
 if(!yard&&!district&&!auroraPlayer&&!nord&&!sora&&!soraKeeper&&!lisbon&&!lisbonKeeper||R.opts.presentation?.lite||R.opts.presentation?.contrast||
  (district||auroraPlayer)&&q.team===0&&R.m.clubKit&&R.m.clubKit!=='classic'||
  pose?.kind==='slide'||!yard&&['header','block'].includes(pose?.kind)||pose?.kind==='save'&&q.role!=='GK')return false;
 const base=q.role==='GK'?(q.team===0?'keeper-home':'keeper-away'):q.team===0?(city&&q.id==='P07'?'city-rio':district&&q.id==='P11'?'max-flint':(district||auroraPlayer)&&q.id==='P10'?'district-home-ren':derbyRoster[q.id]??['dan','theo','sasha','nikita'][q.slot%4]):(q.slot%2?(club?.a??'rival-a'):(club?.b??'rival-b'));
 if(!base)return false;
 const t=pose?.t??0,moving=q.role!=='GK'&&q.id==='P09'&&shot;
 const reduced=R.opts.presentation?.reduce||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const kai=yard&&q.team===0&&q.id==='P01'&&q.role==='GK';
 const northKeeper=(yard&&q.team===1||nord&&q.id==='P12')&&q.role==='GK';
 const nikita=yard&&q.team===0&&q.id==='Y101'&&q.role==='GK';
 const bridgeKeeper=district&&R.m.storyDistrictKey==='D-G1'&&R.m.arena==='port'&&q.team===1&&q.role==='GK';
 const dive=(!(kai||northKeeper||nikita||bridgeKeeper||soraKeeper||lisbonKeeper)||!reduced)&&pose?.kind==='save'&&pose.dive>=.42?Math.min(1,pose.dive):0;
 // These clubs have distinct drawings for an actual movement frame versus a pause.
 const hasStance=club?.ready&&q.team===1&&q.role!=='GK';
 const clubKey=hasStance?(gait?base:base+'-ready'):base;
 if(hasStance&&gait)facing=gait.facing;
 const heroMove=(yard||district&&!city||auroraPlayer)&&q.team===0&&q.id==='P09'&&q.role!=='GK';
 const cupRen=(district&&!city||auroraPlayer)&&q.team===0&&q.id==='P10'&&q.role!=='GK';
 const running=(yard||heroMove||cupRen||nord||sora||lisbon)&&!reduced&&gait&&!pose&&q.role!=='GK';
 const renStep=running&&cupRen&&gait.stride<0?derbyCel('district-ren-step'):null;
 const renRun=renStep??(running&&cupRen?derbyCel('district-ren-run'):null);
 const runCel=renRun??(running&&heroMove?derbyCel(gait.stride>=0?'hero-run-a':'hero-run-b'):null);
 const key=dive?(q.team===0?'dive-home':'dive-away'):moving?(t<.22?'windup':t<.38?'contact':'follow'):clubKey;
 const heroPass=heroMove&&pose?.kind==='pass',heroShot=heroMove&&pose?.kind==='kick';
 const tap=heroShot&&t>=.19&&t<.32;
 const passSheet=!reduced&&(heroPass&&t<.55||tap)?derbyCel('hero-pass-atlas'):null;
 const passTile=passSheet?.naturalWidth===412&&passSheet.naturalHeight===260?{img:passSheet,x:tap||t>=.22?206:0,y:0,w:206,h:260}:null;
 // The high follow-through frames start only after the ball has left the contact plane.
 const shotSheet=heroShot&&!reduced&&t<.70&&!tap?derbyCel('hero-shot-atlas'):null;
 const shotTile=shotSheet?.naturalWidth===864&&shotSheet.naturalHeight===260?{img:shotSheet,x:t<.19?0:t<.46?288:576,y:0,w:288,h:260}:null;
 const partner=yard&&q.team===0&&q.role!=='GK'?yardBodyAtlas.get(q.id):null;
 const partnerSheet=partner?derbyCel(partner):null;
 const brace=yard&&!reduced&&pose?.kind==='block'?Math.max(0,Math.min(1,pose.brace??pose.amount??0)):0;
 const dan=partner==='dan-derby-atlas';
 const partnerFrame=running?(gait.stride>=0?1:2):dan&&brace>=.36?3:0;
 const partnerTile=partnerSheet?.naturalWidth===(dan?1024:768)&&partnerSheet.naturalHeight===260?{img:partnerSheet,x:partnerFrame*256,y:0,w:256,h:260}:null;
 const drawnBrace=!!partnerTile&&partnerFrame===3;
 const north=(derby&&q.team===1||nord)&&q.role!=='GK';
 const northSheet=north?derbyCel('north-derby-atlas'):null;
 const northFrame=(q.slot%2?0:2)+(running?1:0);
 const northTile=northSheet?.naturalWidth===1024&&northSheet.naturalHeight===260?{img:northSheet,x:northFrame*256,y:0,w:256,h:260}:null;
 const soraSheet=sora||lisbon?derbyCel(lisbon?'lisbon-outfield-atlas':'sora-league-atlas'):null;
 if((sora||lisbon)&&(soraSheet?.naturalWidth!==1024||soraSheet?.naturalHeight!==260))return false;
 const soraStep=sora&&running&&gait.stride<0?derbyCel('sora-league-step'):null;
 const soraA=q.slot%2!==0;
 const soraTile=sora||lisbon?(soraStep?.naturalWidth===512&&soraStep.naturalHeight===260?
  {img:soraStep,x:soraA?0:256,y:0,w:256,h:260}:
  {img:soraSheet,x:(soraA?0:512)+(running?256:0),y:0,w:256,h:260}):null;
 const receiveSheet=heroMove&&!reduced&&['receive','intercept'].includes(pose?.kind)&&pose.amount>.45?derbyCel('hero-receive-atlas'):null;
 const receiveTile=receiveSheet?.naturalWidth===576&&receiveSheet.naturalHeight===260?{img:receiveSheet,x:pose.kind==='intercept'?288:0,y:0,w:288,h:260}:null;
 const keeperSheet=kai?derbyCel('kai-keeper-atlas'):northKeeper?derbyCel('north-keeper-atlas'):nikita?derbyCel('nikita-keeper-atlas'):bridgeKeeper?derbyCel('bridge-keeper-atlas'):soraKeeper?derbyCel('sora-keeper-atlas'):lisbonKeeper?derbyCel('lisbon-keeper-atlas'):null;
 const keeperFrame=dive?2:!reduced&&pose?.kind==='save'?1:0;
 const keeperTile=keeperSheet?.naturalWidth===768&&keeperSheet.naturalHeight===260?{img:keeperSheet,x:keeperFrame*256,y:dive?80:0,w:256,h:dive?180:260}:null;
 if((soraKeeper||lisbonKeeper)&&!keeperTile)return false;
 const moveTile=passTile??shotTile??partnerTile??northTile??soraTile??receiveTile??keeperTile;
 const yardStance=heroMove&&(key===base||heroPass&&(t>=.55||reduced)||heroShot&&(t>=.70||reduced))?derbyCel('hero-yard-ready'):null;
 const img=moveTile?null:runCel??yardStance??(nikita&&!dive?derbyCel('nikita'):null)??derbyCel(key)??(!dive&&key!==base?derbyCel(base):null);
 const tile=moveTile??(!img&&yard&&!dive?derbyStanceTile(q.id==='P09'?'hero-yard-ready':base):null);
 if(!img&&!tile)return false;
 const sourceW=img?.naturalWidth??tile.w,sourceH=img?.naturalHeight??tile.h;
 // Boost grounded yard drawings, not the hit area or the position of the ball.
 // Cap the active player's gain at larger projections and keep full-size dives unchanged.
 const body=yard&&!dive?Math.min(top?1.46:1.3,1+9/h):1;
 const artW=dive?h*1.58:h*1.13*body*(duo?duoBodyScale(h):1)*sourceW/sourceH,artH=artW*sourceH/sourceW;
 // Motion is drawn around the planted foot. Selection and the shadow stay at the simulated spot.
 if(running)facing=gait.facing;
 const stride=running?Math.max(-1,Math.min(1,gait.stride??0)):0;
 const bob=running?Math.max(0,Math.min(1,gait.bob??0)):0;
 const jump=yard&&!reduced&&pose?.kind==='header'?Math.max(0,Math.min(1,pose.amount??0)):0;
 const lift=dive*px*.22+bob*px*((runCel||partnerTile||northTile||soraTile)?.04:.16)+jump*px*.52;
 const receive=(yard||heroMove)&&!reduced&&['receive','intercept'].includes(pose?.kind);
 const plant=receive?Math.max(0,Math.min(1,pose.amount??0)):0;
 c.save();c.translate(x+(dive?facing*dive*px*.25:0),y-lift);
 if(running&&!runCel&&!partnerTile&&!northTile&&!soraTile)c.rotate(facing*(.095+stride*.032));
 else if(plant&&!receiveTile)c.rotate(facing*plant*(pose.kind==='intercept'?.17:.11));
 else if(!drawnBrace&&(brace||jump))c.rotate(facing*(brace*.16+jump*.09));
 // A receiving player leans toward the arriving ball and takes weight through the planted foot.
 c.scale(hasStance||northTile||soraTile||soraKeeper||lisbonKeeper?-facing:facing,1-(receiveTile?0:plant*.075)-(drawnBrace?0:brace*.13));
 if(tile)c.drawImage(tile.img,tile.x,tile.y,tile.w,tile.h,-artW*(dive?.41:.5),-artH,artW,artH);
 else c.drawImage(img,-artW*(dive?.41:renStep?.36:renRun?.86:.5),-artH,artW,artH);
 c.restore();
 const markerSize=district||nord||sora||soraKeeper||lisbon||lisbonKeeper?Math.max(8,px*.93):px*.73;
 c.beginPath();
 if(q.team===0)c.ellipse(x,y+1,markerSize,markerSize*.43,0,.08,Math.PI-.08);
 else{c.moveTo(x-markerSize*.86,y+2);c.lineTo(x,y+markerSize*.58);c.lineTo(x+markerSize*.86,y+2);}
 const stroke=Math.max(district||nord||sora||soraKeeper||lisbon||lisbonKeeper?1.9:1.35,px*.18);
 // Separate the two silhouette markers from the warm illustrated grass, even where kits are similar.
 if(district||yard||nord||sora||soraKeeper||lisbon||lisbonKeeper){c.strokeStyle='#12282c';c.lineWidth=stroke+(yard?1.8:2.1);c.stroke();}
 c.lineWidth=stroke;c.strokeStyle=q.team===0?'#bdeaff':'#ffb088';c.stroke();
 if(q.yellows){c.fillStyle='#ffd556';c.fillRect(x+px*.66,y-h*.91*body,3,5);}
 if(top){
  c.fillStyle='#ffe285';c.beginPath();c.moveTo(x,y-lift-artH-2);c.lineTo(x-4,y-lift-artH-7);c.lineTo(x+4,y-lift-artH-7);c.closePath();c.fill();
 }
 return true;
}
function yardCaptainBadge(c,projection,players,m,contrast){
 if(m.storyFixture!=='yard'||!m.yardRole)return false;
 const captain=Squad.matchCaptain(m);
 const current=captain&&players.find(x=>x.id===captain.id&&x.team===0);
 if(!current)return false;
 const [x,y]=projection.v(current.x,current.y),r=Math.max(5,Math.min(8,projection.scale*.9));
 const cx=x+r*1.55,cy=y-r*.62;
 c.save();c.fillStyle=contrast?'#fffbec':'#f8d37a';c.strokeStyle='#15252d';c.lineWidth=1.4;
 c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle='#15252d';c.font='850 '+Math.round(r*1.40)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.fillText('К',cx,cy+.35);c.restore();return true;
}
function sprite(c,p,q,top,carrier,gait,pose,idle=0){
 const spot=p.v(q.x,q.y),x=Math.round(spot[0]),y=Math.round(spot[1]),px=Math.max(4.5,Math.min(12,p.scale*1.1)),h=px*2.42;
 if(R.opts.presentation?.contrast){
  const k=Presentation.contrastColors,round=Presentation.marker(q.team)==='circle',r=Math.max(7,Math.min(11,p.scale*1.35));
  if(top||carrier){c.fillStyle='#fffbec';c.beginPath();c.arc(x,y,r+3.1,0,Math.PI*2);c.fill();}
  c.fillStyle=q.team===0?k.home:k.away;c.strokeStyle=k.outline;c.lineWidth=1.6;
  if(round){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();}
  else {c.fillRect(x-r,y-r,2*r,2*r);c.strokeRect(x-r,y-r,2*r,2*r);}
  c.fillStyle=k.outline;c.font='800 '+Math.max(9,Math.round(r*.96))+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(q.number),x,y+.6);c.textBaseline='alphabetic';
  return;
 }
 const palette=F.kits[R.m.clubKit]??F.kits.classic,wardrobe=R.m.storyFixture==='yard'?derbyWardrobe(q):null;
 const kit=wardrobe?.kit??(q.team===0?(q.role==='GK'?'#e6b153':palette.main):(q.role==='GK'?'#c69bf1':R.m.storyFixture==='yard'?'#a84349':'#e47267'));
 const hi=wardrobe?.hi??(q.team===0?palette.light:'#ffd3a8'),dark=wardrobe?.dark??(q.team===0?palette.dark:'#963b56'),out='#142132',skin=['#f4c49d','#d59f84','#c38970','#a87662'][q.slot%4],hair=wardrobe?.hair??['#27263a','#5a3942','#54394b','#3a3539','#756175'][q.slot%5];
 const drift=gait?p.v(q.x+gait.dx,q.y+gait.dy):spot, lean=Math.max(-1,Math.min(1,(drift[0]-spot[0])/8))*(gait?.bob??0)*.20;
 const aim=pose?p.v(q.x+pose.dx,q.y+pose.dy):spot, facing=aim[0]<spot[0]?-1:1;
 const strength=pose?.amount??0, pass=pose?.kind==='pass', shot=pose?.kind==='kick'||pass, receive=pose?.kind==='receive'||pose?.kind==='intercept',slide=pose?.kind==='slide', save=pose?.kind==='save';
 const step=(gait?.stride??0)*.18, bounce=(gait?.bob??0)*.07+(pose?.kind==='header'?.22*strength:0);
 const sweep=pose?.sweep??0;
 const limb=shot?facing*Math.sign(pose.t-.22)*strength*(pass?.31:.38):receive?facing*strength*.28:sweep?facing*sweep*(slide?.74:.40):0;
 const dive=save?(pose.dive??0):0,brace=pose?.kind==='block'?(pose.brace??0):0,vy=Math.max(-1,Math.min(1,(aim[1]-spot[1])/8));
 const box=(xx,yy,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x+(xx+(lean+((save?.40:slide?.27:0)*strength+.86*dive+.26*brace)*facing)*Math.min(1,Math.max(0,-yy)))*px),Math.round(y+(yy*(1-(slide?.28:save?.14:0)*strength-.32*dive-.10*brace-(slide?.19:.05)*sweep)+vy*.12*dive-bounce-(yy<-.26?idle*.052:0))*h),Math.max(1,Math.round(ww*px)),Math.max(1,Math.round(hh*h)))};
 ell(c,x+px*.26,y+1,px*1.13,px*.46,'#091e20b6');
 if(top||carrier){c.beginPath();c.ellipse(x,y,px*1.51,px*.72,0,0,7);c.strokeStyle=top?'#ffe285':'#ffffffb0';c.lineWidth=top?2.15:1.1;c.stroke()}
 if(drawDerbyCel(c,q,x,y,px,h,top,pose?facing:(q.team===0?1:-1),shot,pose,gait?{facing:Math.abs(drift[0]-spot[0])>.1?Math.sign(drift[0]-spot[0]):(q.team===0?1:-1),stride:gait.stride,bob:gait.bob}:null))return;
 box(-.71,-.81,1.45,.66,out);box(-.55,-.49,1.1,.26,dark);box(-.52,-.7,1.04,.33,kit);box(-.70,-.68,.31,.20,kit);box(.42,-.68,.31,.20,dark);box(-.72,-.49,.27,.16,skin);box(.49,-.49,.25,.16,skin);box(-.47,-.72,.9,.07,hi);box(-.31,-.62,.22,.22,hi);
 if(R.m.storyFixture==='yard'&&q.role==='GK'){box(-.78,-.42,.23,.12,hi);box(.56,-.42,.23,.12,hi)}
 const shorts=q.team===0?'#dceaff':'#292137';
 box(-.49+step*.60-.16*brace,-.26-step*.26,.36,.19,shorts);box(.12-step*.60+.16*brace,-.26+step*.26,.36,.19,shorts);
 box(-.43+step,-.13-step*.65,.23,.12,kit);box(.19-step,-.13+step*.65,.23,.12,kit);
 if(receive&&strength>.1)box(facing>0?.31:-.53,-.12,.24,.09,hi);
  box(-.54+step*1.6+Math.min(0,limb),-.025-step*.9-(shot&&limb<0?.12*strength:0),.35,.07,out);
 box(.17-step*1.6+Math.max(0,limb),-.025+step*.9-(shot&&limb>0?.12*strength:0),.41,.07,out);
 if(save){
  const reachX=facing>0?.50+strength*.23+.33*dive:-.77-strength*.23-.33*dive,reachY=-.64-strength*.19+vy*.20*dive;
  if(dive>.05)box(facing>0?.38:-.62-.33*dive,reachY+.04,.32+.35*dive,.12,kit);
  box(reachX,reachY,.28+.05*dive,.13,'#fff1c5');
 }
 if(slide&&sweep>.15){
  for(let i=0;i<3;i++)ell(c,x-facing*px*(.62+i*.31)*sweep,y+1-i*.55,px*(.36-i*.065)*sweep,px*.18,'#d7c6a674');
 }
 if(brace>.1)box(facing>0?.33+.16*brace:-.69-.16*brace,-.57,.36,.12,hi);
 box(-.51,-1.05,1.02,.38,out);box(-.39,-.98,.79,.27,skin);box(-.48,-1.04,.96,.13,hair);box(-.54,-1.12,.55,.10,hair);box(-.42,-.96,.20,.20,hair);box(.17,-.89,.14,.06,out);box(-.08,-.88,.13,.061,out);box(.26,-.8,.12,.055,'#f0ac86');
 if(px>=8){c.fillStyle='#fcf4e6';c.font='800 '+Math.round(px*.69)+'px system-ui';c.textAlign='center';c.fillText(String(q.number),x+px*.17,y-h*.41)}
 if(q.yellows){c.fillStyle='#ffd556';c.fillRect(x+px*.65,y-h*.91,3,5)}
 if(top){c.fillStyle='#ffe285';c.beginPath();c.moveTo(x,y-h-4);c.lineTo(x-5,y-h-11);c.lineTo(x+5,y-h-11);c.closePath();c.fill();}

}

function drawYardLeaves(c,p,weather,t,side=1){
 if(!['солнце','ветер','жара'].includes(weather))return false;
 const windy=weather==='ветер',hot=weather==='жара',count=windy?11:hot?4:5,colors=['#d8ac61','#e3cc7b','#9eaa51'];
 c.save();
 for(let i=0;i<count;i++){
  const wave=t*(windy?1.75:.77)+i*1.27,band=i%2;
  const x=((i*37.7+side*t*(windy?8.1:hot?1.5:2.7))%104+104)%104;
  const y=(band?-3.8:72.3)+Math.sin(wave)*(windy?1.65:.85),[sx,sy]=p.v(x,y);
  const radius=Math.max(1,Math.min(2.4,p.scale*(.20+i%3*.035)));
  c.globalAlpha=.28+.22*(1+Math.sin(wave))/2;
  c.fillStyle=colors[i%colors.length];c.beginPath();c.ellipse(sx,sy,radius,radius*.46,wave,0,Math.PI*2);c.fill();
 }
 c.restore();return true;
}
function gardenLanterns(c,p,snow,t,steady){
 const {left,top,w,h}=paintedPlateBounds(p);if(!(w>0&&h>0))return;
 // Anchor the soft light to the actual illustrated lamp glass, including the rotated phone view.
 const lamps=snow?[[.135,.118],[.288,.116],[.425,.116],[.555,.117],[.69,.114],[.817,.117]]:
  [[.132,.12],[.283,.12],[.416,.118],[.562,.115],[.693,.117],[.822,.117]];
 const r=Math.max(5,Math.min(21,Math.min(w,h)*.033)),inner=[[0,0],[105,0],[105,68],[0,68]].map(q=>p.v(...q));
 c.save();c.beginPath();c.rect(0,0,p.w,p.h);c.moveTo(...inner[0]);
 for(const q of inner.slice(1))c.lineTo(...q);c.closePath();c.clip('evenodd');
 for(const [i,[u,v]] of lamps.entries()){
  const x=left+w*(p.portrait?v:u),y=top+h*(p.portrait?1-u:v);
  if(x+r<0||x-r>p.w||y+r<0||y-r>p.h)continue;
  const pulse=steady ? .26 : .26+Math.sin(t*1.25+i*.87)*.055;
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'rgba(255,201,112,'+pulse.toFixed(3)+')');light.addColorStop(1,'rgba(255,201,112,0)');
  c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
 }
 c.restore();
}
function lisbonHarborGlints(c,p,time){
 const {left,top,w,h}=paintedPlateBounds(p);
 if(!(w>0&&h>0))return;
 // Image coordinates point to the river outside the painted promenades.
 const wavePoint=(u,v)=>[left+w*(p.portrait?v:u),top+h*(p.portrait?1-u:v)];
 const bank=[[.23,.967],[.38,.946],[.56,.950],[.74,.937],[.89,.923],[.93,.977],[.93,.998],[.21,.998]];
 c.save();c.beginPath();
 for(const [i,[u,v]] of bank.entries())(i?c.lineTo:c.moveTo).call(c,...wavePoint(u,v));
 c.closePath();c.clip();
 c.strokeStyle='#82cfdf';c.lineWidth=.8;c.lineCap='round';
 for(let i=0;i<10;i++){
  const u=.25+i*.067+Math.sin(time*.7+i)*.009,v=.972+Math.sin(i*1.61+time*1.15)*.012;
  const reach=.015+.006*Math.cos(time*.9+i*.57);
  c.globalAlpha=.13+.055*Math.sin(time*.87+i);
  c.beginPath();c.moveTo(...wavePoint(u,v));c.lineTo(...wavePoint(u+reach,v));c.stroke();
 }
 c.restore();
}
function drawYardSupportFlags(c,p,cheer,time){
 if(!cheer||![0,1].includes(cheer.side)||!(cheer.energy>0))return false;
 // The illustrated grass is never overpainted: the short reaction belongs
 // to the groups standing beyond each side's touchline.
 const end=cheer.side===0?70.6:-2.7,palette=cheer.side===0?['#e0bc75','#91bdb2']:['#c77573','#ded0a8'];
 let drawn=false;
 for(const [i,x] of [24,38,62,77].entries()){
  const [sx,sy]=p.v(x,end),unit=Math.max(2.25,Math.min(6,p.scale*.85));
  if(sx<unit||sx>p.w-unit||sy<unit||sy>p.h-unit)continue;
  const weight=cheer.energy,phase=time*8.5-i*1.1;
  const h=unit*(2.4+weight*.6*Math.sin(phase)),wave=unit*.24*Math.sin(phase),lean=(i%2?1:-1)*unit*(.7+wave/unit);
  c.save();c.globalAlpha=Math.min(.94,.36+weight*.64);c.strokeStyle='#312c28';c.lineWidth=1.25;
  c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+lean,sy-h);c.stroke();
  const tip=sx+lean,bottom=sy-h;c.fillStyle=palette[i%2];
  c.beginPath();c.moveTo(tip,bottom);c.quadraticCurveTo(tip+unit*1.2,bottom+wave,tip+unit*2,bottom+unit*.35);
  c.lineTo(tip+unit*1.7,bottom+unit*1.35);c.quadraticCurveTo(tip+unit*.9,bottom+unit+wave,tip,bottom+unit);c.closePath();c.fill();c.restore();
  drawn=true;
 }
 return drawn;
}
function stadiumLife(c,p,t){
 if(R.opts.presentation?.contrast)return;
 const pref=R.opts.presentation,steady=pref?.reduce||pref?.lite||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const fx=R.g.fx,sceneTime=steady?0:t+(fx?.elapsed??0),after=R.cheer;
 const wind=R.m.weather==='ветер'&&pref?.weatherFX!==false?R.g.windSide:null;
 for(const [i,[x,y,d]] of [[0,0,1],[0,68,-1],[105,0,1],[105,68,-1]].entries()){
  const [sx,sy]=p.v(x,y),z=Math.max(2,p.scale*.75),wave=Math.sin(sceneTime*(wind?7:4)+i)*.32;
  const dir=Pitch.flagDirection(p,x,y,wind,d),tip=(n,h)=>[sx+dir.x*z*n,sy-z*h+dir.y*z*n];
  c.fillStyle='#ffcb70';c.beginPath();c.moveTo(sx,sy-z*2.7);c.quadraticCurveTo(...tip(.67,2.45+wave),...tip(1.52,2.64+wave));c.lineTo(...tip(1.39,1.81+wave));c.quadraticCurveTo(...tip(.6,2.14+wave),sx,sy-z*1.74);c.closePath();c.fill();
 }
 const live=!steady&&(Pitch.crowdReaction(fx)||(after&&t<after.until?{side:after.side,energy:Math.min(1,(after.until-t)/.55)}:null));
 const fieldKey=paintedFieldKey(R.m,pref);
 if(fieldKey&&derbyCel(fieldKey)){
  if(R.m.storyFixture==='yard'&&R.size.budget.crowd)drawYardSupportFlags(c,p,live,sceneTime);
  if(fieldKey==='surround'&&!steady&&pref?.weatherFX!==false)drawYardLeaves(c,p,R.m.weather,sceneTime,wind??1);
  if(fieldKey==='district-garden-overhead'||fieldKey==='district-garden-snow')gardenLanterns(c,p,fieldKey==='district-garden-snow',sceneTime,steady);
  if(fieldKey==='lisbon-harbor-overhead'&&!steady&&pref?.weatherFX!==false)lisbonHarborGlints(c,p,sceneTime);
  return;
 }
 if(!R.size.budget.crowd)return;
 const pens=[['#ffd186','#87bae3'],['#f28b91','#d4e4f6']];
 for(let i=0;i<48;i++){
  const band=i%2,y=band?(-7.15+(i%3)*.46):(73.7+(i%3)*.49),x=3+(i*37)%99,[sx,sy]=p.v(x,y);
  const phase=sceneTime*(live?.side===band?8:2.2)-x*.133, wave=(1+Math.sin(phase))/2;
  const jump=live?.side===band?wave*live.energy:0,height=Math.max(1.5,p.scale*.55),top=sy-height*(1.15+jump*.96);
  c.fillStyle=pens[band][i%3===0?1:0];c.globalAlpha=.52+.26*wave;
  c.fillRect(sx,top,height*.82,height);
  c.fillStyle='#ffe2bf';c.fillRect(sx+.18*height,top-.45*height,.43*height,.47*height);
  if(i%7===0||jump>.52){c.fillStyle=pens[band][0];c.fillRect(sx-height*.43,top-height*(.36+jump*.24),height*1.68,height*.30);}
  c.globalAlpha=1;
 }
 for(const [i,[x,y]] of [[22,-7.2],[78,75.2],[68,-7.5]].entries()){
  const [sx,sy]=p.v(x,y),s=Math.max(2.2,p.scale*.6),width=s*(4.1+Math.sin(sceneTime*3+i)*.5);
  c.fillStyle=i===1?'#e98477':'#f3bf66';c.fillRect(sx,sy-2.7*s,width,s*.95);c.fillStyle='#b8d5d9';c.fillRect(sx,sy-2.7*s,.7,s*2.6);
 }
}

function weather(c,p){
 const pref=R.opts.presentation,steady=!!(pref?.reduce||pref?.lite||pref?.contrast||
  typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 // The delay is over visually; rule and condition calculations still use the game's recorded weather.
 const kind=R.m.weather==='гроза'&&R.m.stormDelay?.resumed===true?'дождь':R.m.weather;
 if(!['жара','туман','ветер','дождь','снег','гроза'].includes(kind))return;
 if(kind==='жара'){c.fillStyle='#ffbb6111';c.fillRect(0,0,p.w,p.h);return;}
 if(kind==='туман'){
  const veil=c.createLinearGradient(0,0,0,p.h);veil.addColorStop(0,'#e7edf53a');veil.addColorStop(.58,'#e7edf509');veil.addColorStop(1,'#e7edf500');c.fillStyle=veil;c.fillRect(0,0,p.w,p.h);return;
 }
 if(kind==='ветер'){
  const side=R.g.windSide??1,t=steady?0:R.ambience??0,flow=[[0,0],[2.5,.9*side],[4.5,2.1*side]];
  for(let i=0;i<18;i++){
   const x=2+i*41%97,y=2+((i*19+side*t*7)%62+62)%62;
   path(c,p,flow.map(([dx,dy])=>[x+dx,y+dy]),null,'#e7edf574',1.25);
  }return;
 }
 const t=steady?0:R.ambience??0,snow=kind==='снег',storm=kind==='гроза';
 const count=Math.round((storm?78:snow?46:57)*Math.min(1,Math.max(.28,p.w*p.h/190000)));
 c.strokeStyle=storm?'#b9d1ff80':'#d7ecff55';c.fillStyle='#e3f4ff9d';
 const wrap=(n,extent)=>((n+16)%(extent+32)+extent+32)%(extent+32)-16;
 if(!snow)c.beginPath();
 for(let i=0;i<count;i++){
  // Two layers of snow sway independently; rain keeps one wind direction.
  // Wrap outside the picture so a flake never jumps visibly from edge to edge.
  const near=i%3===0,sway=snow?Math.sin(t*(near?1.13:.76)+i*1.7)*(near?10:4):0;
  const x=wrap(i*67+t*(snow?(near?8:4):62)+sway,p.w);
  const y=wrap(i*37+t*(snow?(near?24:11):160),p.h);
  if(snow){
   c.fillStyle=near?'#eef8ffd0':'#d8edff83';
   const r=near?2.35:1.25;
   c.fillRect(x,y,r,r);
  }else{c.moveTo(x,y);c.lineTo(x-(storm?5:2),y+(storm?11:6));}
 }
 if(!snow)c.stroke();
}

function replayContact(frame,players){
 const hit=frame?.touch;
 if(!hit?.playerId||!Object.hasOwn(frame.p??{},hit.playerId))return null;
 const player=players?.find(q=>q.id===hit.playerId);
 const labels={save:hit.saveKind==='catch'?'Поймал мяч':'Сейв',block:'Блок',receive:'Приём',intercept:'Перехват',tackle:'Отбор'};
 return player?.name&&Object.hasOwn(labels,hit.kind)?{id:player.id,text:labels[hit.kind]+' · '+player.name}:null;
}
function tag(c,p,q,fill,ink,below){
 const [x,y]=p.v(q.x,q.y),small=p.w<480,title='№'+q.number+(small?'':' '+q.name.split(' ').at(-1));
 c.font='800 '+(small?10:12)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 const b=Pitch.label(x,y,p.w,p.h,c.measureText(title).width,below);
 c.fillStyle=fill;c.fillRect(b.left,b.top,b.width,b.height);c.fillStyle=ink;c.fillText(title,b.left+b.width/2,b.top+b.height/2,b.width-6);
 c.textBaseline='alphabetic';
}
function fieldTagTitle(c,q,max){
 const no='№'+q.number,tokens=q.name.trim().split(/ +/);
 if(q.id!=='P09'){const label=no+' '+tokens.at(-1);return c.measureText(label).width<=max?label:no;}
 // The player's chosen identity is a name, not just a surname; keep its beginning on smaller screens.
 const full=no+' '+tokens.join(' ');
 if(c.measureText(full).width<=max)return full;
 const symbols=[...tokens.join(' ')];
 while(symbols.length>1){symbols.pop();const label=no+' '+symbols.join('').trimEnd()+'…';if(c.measureText(label).width<=max)return label;}
 return no;
}
function yardFieldTags(c,p,picked,active,roster,ball,offside,large=false){
 const thin=p.w<480, size=thin?11:12, duo=[[active,false],[picked,true]];
 const blocked=roster.map(q=>{
  const [x,y]=p.v(q.x,q.y),r=Math.max(7,Math.min(15,p.scale*1.25)),body=large?Math.max(33,2.95*r+7):2.45*r;
  const halfWidth=large?r*1.25:r;
  return {left:x-halfWidth,top:y-body,width:halfWidth*2,height:body+.35*r};
 });
 const b=p.v(ball.x,ball.y);blocked.push({left:b[0]-12,top:b[1]-12,width:24,height:24});
 c.save();c.font='800 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 const items=duo.flatMap(([q,below])=>{
  if(!q||below&&q.id===active?.id)return [];
  const [x,y]=p.v(q.x,q.y),title=fieldTagTitle(c,q,thin?90:132);
  return [{x,y,width:c.measureText(title).width,below,title}];
 });
 const labels=Pitch.yardLabels(p.w,p.h,items,blocked);
 for(const q of labels){
  const fill=q.below?(offside?'#612d39':'#153550'):'#252d20',ink=q.below?(offside?'#ffe9de':'#cdf4ff'):'#ecf6c6';
  const tx=Math.max(q.left+4,Math.min(q.left+q.width-4,q.x)),ty=q.top<q.y?q.top+q.height:q.top;
  c.strokeStyle=ink;c.globalAlpha=.74;c.lineWidth=1;c.beginPath();c.moveTo(tx,ty);c.lineTo(q.x,q.y+(q.top<q.y?-7:7));c.stroke();c.globalAlpha=1;
  c.fillStyle=fill;c.fillRect(q.left,q.top,q.width,q.height);
  c.fillStyle=ink;c.fillText(q.title,q.left+q.width/2,q.top+q.height/2,q.width-6);
 }
 c.restore();
}
function drawOverview(p,s){
 if(!R.cameraOpen||!R.mini)return;
 const w=104,h=66,c=R.mini.getContext('2d');if(!c)return;
 const {frame,map}=Pitch.overview(p,w,h);
 c.fillStyle='#194e3f';c.fillRect(0,0,w,h);c.strokeStyle='#98c9b2';c.lineWidth=.85;
 c.strokeRect(.5,.5,w-1,h-1);c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();
 c.beginPath();frame.forEach(({x,y},i)=>{const a=map(x,y);if(i)c.lineTo(...a);else c.moveTo(...a)});c.closePath();c.fillStyle='#ffe29e38';c.fill();c.strokeStyle='#ffde9a';c.stroke();
 for(const x of R.m.players){
  if(x.sentOff)continue;const q=s.p[x.id]??x,xy=map(q.x,q.y);
  ell(c,...xy,2,2,x.team===0?'#99e3ff':'#ff9199');
 }
 const where=map(s.ball.x,s.ball.y);ell(c,...where,3,3,'#102322');ell(c,...where,2,2,'#fffdf3');
}
function passReceiveGuide(g,order,open){
 if(order!=='goal'||!goalOrderAvailable(g))return T.receivingPreview(g);
 if(!g.target)return null;
 const preferred=recommendedPass(g,g.target,open,'goal'),to=preferred&&F.get(g.m,preferred.to);
 if(!to||!preferred.landing||preferred.tired||preferred.offside||preferred.returnFlag)return null;
 return {id:to.id,name:to.name,from:{x:to.x,y:to.y},landing:{...preferred.landing},metres:F.dist(to,preferred.landing)};
}
function fieldGuides(view,ambient){
 const g=view.g, signature=[g.serial,g.target,g.plan?.x,g.plan?.y,g.m.control,view.shotGuide?.id,g.shotAimPick?.lane,view.picker,view.analysis,view.moreActions,view.targetOrder,view.openTargets].join('/');
 if(ambient&&view.fieldGuides?.key===signature&&view.fieldGuides.match===g)return view.fieldGuides.value;
 const options=T.opts(g),shot=view.shotGuide?.serial===g.serial&&!view.picker?T.shotLane(g,view.shotGuide.id,options):null;
 const opt=T.availableReceiver(g),pass=shot||!opt?null:F.get(g.m,opt.id);
 const move=shot?null:options.find(v=>v.id==='run'||v.id==='cover');
 const threat=!view.picker&&!view.moreActions&&!shot?T.defendingShotChoices(g,options):null;
 const value={shot,threat,angles:shot&&view.shotGuide?.id==='shot'&&!view.moreActions?T.shotAimChoices(g,options):[],pass,target:opt?.id,
  guide:!shot?T.passingGuide(g):null,lane:!shot?T.directPassLane(g):null,
  yardHold:!shot&&!view.picker&&!view.moreActions&&!g.target?options.find(v=>v.id==='hold'&&!v.tired)?.yardHoldOutletSpot:null,
  yardOpened:g.yardOutletUsed&&!shot&&!view.picker&&!view.moreActions?T.yardOpenedReceiver(g):null,
  fog:!shot&&!view.picker?T.fogView(g):null,
  dest:move?.dst,feint:move?.id==='run'&&move.label==='Обводка',
  moves:shot?[]:T.movementAlternatives(g,options),retreat:view.analysis&&!view.picker&&!view.moreActions?options.find(v=>v.id==='retreat'&&!v.tired)?.dst:null,
  shadow:view.analysis&&!view.picker&&!view.moreActions?options.find(v=>v.id==='shadow'&&!v.tired)?.dst:null,
  laneRead:view.analysis&&!view.picker&&!view.moreActions?options.find(v=>v.id==='lane-read'&&!v.tired):null,anchor:T.anchorPreview(g,options),
  receive:shot?null:passReceiveGuide(g,view.targetOrder,view.openTargets),gust:shot?null:T.windPreview(g,options),
  resonance:!shot?opt?.options.find(x=>x.id==='resonance'):null,
  corners:!shot&&g.restart?.kind==='free'?options.filter(x=>x.goalY!==undefined):[]};
 view.fieldGuides={key:signature,match:g,value};return value;
}
function ballMarker(c,x,y,base,team){
 // The ring follows the ball's committed owner, not the selected defender.
 const r=base+3.8,ink=team===0?'#abdcff':'#ffb5a2';
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle='#142325';c.lineWidth=3.5;c.stroke();
 c.strokeStyle=ink;c.lineWidth=1.6;
 if(team===1)c.setLineDash([2.4,1.8]);
 c.stroke();c.restore();
}
function drawReplayBall(c,x,y,scale,rise){
 // Keep the physical ball visible without covering the player's boot with the HUD-sized disc.
 const r=Math.max(2.5,Math.min(4.1,scale*.25));
 const cy=y-r-rise;
 ell(c,x,y+.65,r*1.08,r*.38,'#17262480');
 ell(c,x,cy,r+.72,r+.72,'#1a2930');
 ell(c,x,cy,r,r,'#fff8df');
 ell(c,x+.17*r,cy-.24*r,r*.33,r*.28,'#3d4346');
 return r;
}
function drawWetTouch(c,p,touch,kind,contrast,weatherFX){
 if(contrast||weatherFX===false||!['дождь','гроза'].includes(kind)||!touch||
    !['carry','tackle','intercept'].includes(touch.kind)||!(touch.amount>0))return false;
 const [x,y]=p.v(touch.x,touch.y),r=touch.kind==='carry'?3.8:5+(1-touch.amount)*6;
 c.save();c.lineWidth=1.15;c.strokeStyle='#8eb4af';c.globalAlpha=touch.amount*.48;
 c.beginPath();c.ellipse(x+2,y+2,r,r*.37,0,0,Math.PI*2);
 if(touch.kind!=='carry'){
  c.moveTo(x-2,y-1);c.lineTo(x-r*.79,y-r*.58);
  c.moveTo(x+3,y-1);c.lineTo(x+r*.85,y-r*.61);
 }
 c.stroke();c.restore();return true;
}
function drawSnowTouch(c,p,touch,kind,prefs){
 if(kind!=='снег'||prefs?.weatherFX===false||prefs?.contrast||prefs?.lite||prefs?.reduce||
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||
    !['carry','tackle','intercept'].includes(touch?.kind)||!Number.isFinite(touch.amount)||touch.amount<=.04||
    ![touch.x,touch.y].every(Number.isFinite))return false;
 const [x,y]=p.v(touch.x,touch.y),strength=Math.min(1,touch.amount),spread=2.6+(1-strength)*5;
 const soft=touch.kind==='carry',flecks=soft?3:6;
 c.save();c.globalAlpha=strength*.66;c.fillStyle='#e7f5fd';
 for(let i=0;i<flecks;i++){
  const phase=(i+.7)*2.399,dx=Math.cos(phase)*spread*(i%2?.72:1),dy=Math.sin(phase)*spread*.45;
  const r=i%2===0?1.45:1;
  c.fillRect(x+dx,y+2+dy,r,r);
 }
 c.restore();return true;
}
function drawGoalPulse(c,p,impact,raised=false){
 if(!impact||impact.energy<.012)return;
 const {x,y,energy,flex}=impact,d=x===0?-1:1;
 const mesh=(depth,yy)=>{
  const near=Math.max(0,1-Math.abs(yy-y)/4.1),pull=depth*near;
  return [x+d*(depth*2.7+flex*pull*2.0),yy+flex*pull*(yy-y)*.11,...(raised?[yardGoalRoof(depth)]:[])];
 };
 const draw=raised?yardGoalPath:path;
 c.save();c.lineWidth=1.15;c.globalAlpha=.26+energy*.6;
 for(let i=0;i<=10;i++){
  const yy=30.34+(37.66-30.34)*i/10;
  draw(c,p,[mesh(0,yy),mesh(.34,yy),mesh(.67,yy),mesh(1,yy)],null,'#fff1bd',1.1);
 }
 for(let j=1;j<=4;j++){
  const d=j/4;draw(c,p,[mesh(d,30.34),mesh(d,32.1),mesh(d,34),mesh(d,35.9),mesh(d,37.66)],null,'#ffe8a2',1);
 }
 const [gx,gy]=p.v(x,y),r=5+(1-energy)*12;
 c.globalAlpha=energy*.68;c.strokeStyle='#fff4bd';c.lineWidth=1.7;
 c.beginPath();c.ellipse(gx,gy,r,r*.77,0,0,Math.PI*2);c.stroke();c.restore();
}
function drawClosingGuide(c,p,actor,threat,defaultMove,contrast=false){
 const close=threat?.choices?.find(x=>x.id==='close');
 if(!close)return false;
 const best=defaultMove?p.v(defaultMove.x,defaultMove.y):null;
 const [cx,cy]=p.v(close.to.x,close.to.y),[ox,oy]=p.v(actor.x,actor.y);
 if(Math.hypot(cx-ox,cy-oy)<6||best&&Math.hypot(cx-best[0],cy-best[1])<8)return false;
 const yellow=contrast?'#fff4b3':'#f8b587',danger=contrast?'#fff':'#f7a993';
 c.save();
 c.setLineDash([4,4]);path(c,p,[[threat.shooter.x,threat.shooter.y],[threat.goal.x,threat.goal.y]],null,'#1c2d25',3.4);
 path(c,p,[[threat.shooter.x,threat.shooter.y],[threat.goal.x,threat.goal.y]],null,danger,1.35);
 c.setLineDash([2,4]);path(c,p,[[actor.x,actor.y],[close.to.x,close.to.y]],null,yellow,1.8);
 c.setLineDash([]);c.beginPath();c.moveTo(cx,cy-5);c.lineTo(cx+5,cy);c.lineTo(cx,cy+5);c.lineTo(cx-5,cy);c.closePath();
 c.fillStyle='#26382c';c.fill();c.strokeStyle=yellow;c.lineWidth=1.9;c.stroke();c.restore();
 return true;
}
function drawMoveGuide(c,p,from,dest,feint,contrast=false){
 const [x,y]=p.v(dest.x,dest.y),ink=contrast?'#fff3b0':feint?'#ffad74':'#ffe294';
 c.save();c.setLineDash(feint?[6,3,1,3]:[3,5]);
 path(c,p,[[from.x,from.y],[dest.x,dest.y]],null,'#253033',3.6);
 path(c,p,[[from.x,from.y],[dest.x,dest.y]],null,ink,1.8);c.restore();
 if(feint){
  c.beginPath();c.moveTo(x,y-6);c.lineTo(x+6,y);c.lineTo(x,y+6);c.lineTo(x-6,y);c.closePath();
  c.fillStyle='#283538';c.fill();c.strokeStyle=ink;c.lineWidth=1.7;c.stroke();
 }else{ell(c,x,y,4.7,4.7,ink);ell(c,x,y,2,2,'#5d553c');}
}
function drawBypassPass(c,p,lane,contrast=false){
 const route=lane?.bypass??lane?.ballRoute;
 if(!lane?.from||!route?.landing||lane.offside)return false;
 const {from}=lane,{landing,covered}=route,[x,y]=p.v(landing.x,landing.y),[sx,sy]=p.v(from.x,from.y);
 const len=Math.hypot(x-sx,y-sy);if(len<10)return false;
 const dx=(x-sx)/len,dy=(y-sy)/len,ink=contrast?'#fff':covered?'#ffd079':lane.bypass?'#90f7df':'#c8e9ed';
 c.save();c.setLineDash(covered?[2,3]:[7,4]);c.beginPath();c.moveTo(sx,sy);c.lineTo(x,y);
 c.strokeStyle='#112d2e';c.lineWidth=4;c.stroke();c.strokeStyle=ink;c.lineWidth=1.7;c.stroke();
 c.setLineDash([]);c.beginPath();c.moveTo(x-dx*8-dy*4,y-dy*8+dx*4);c.lineTo(x,y);c.lineTo(x-dx*8+dy*4,y-dy*8-dx*4);c.stroke();
 if(covered){
  c.beginPath();c.moveTo(x-4,y-4);c.lineTo(x+4,y+4);c.moveTo(x+4,y-4);c.lineTo(x-4,y+4);c.stroke();
 }
 if(route.ordinary&&Math.abs(route.ordinary.x-landing.x)>.05){
  const [ox,oy]=p.v(route.ordinary.x,route.ordinary.y),ax=x-ox,ay=y-oy,d=Math.hypot(ax,ay);
  if(d>=3){const px=-ay/d,py=ax/d;
   c.setLineDash([]);c.beginPath();c.moveTo(ox-px*5,oy-py*5);c.lineTo(ox+px*5,oy+py*5);
   c.strokeStyle='#243332';c.lineWidth=4;c.stroke();c.strokeStyle=contrast?'#fff':'#fff0c1';c.lineWidth=1.6;c.stroke();
  }
 }
 c.restore();
 return true;
}
function drawReadPass(c,p,lane,contrast=false){
 if(!lane?.read?.spot||lane.offside)return false;
 const {x,y}=lane.read.spot,[px,py]=p.v(x,y);
 c.save();
 c.lineWidth=3.6;c.strokeStyle='#151a19';c.beginPath();
 c.moveTo(px-6,py+4);c.lineTo(px,py-5);c.moveTo(px,py+4);c.lineTo(px+6,py-5);c.stroke();
 c.lineWidth=1.7;c.strokeStyle=contrast?'#ffffff':'#ffd87c';c.stroke();c.restore();return true;
}
function drawYardHoldPreview(c,p,outlet,contrast=false){
 const {from,to}=outlet??{};
 const good=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.y)&&q.x>=0&&q.x<=105&&q.y>=0&&q.y<=68;
 if(!good(from)||!good(to)||Math.hypot(to.x-from.x,to.y-from.y)<.2)return false;
 const [ax,ay]=p.v(from.x,from.y),[bx,by]=p.v(to.x,to.y);
 c.save();c.setLineDash([3,3]);c.strokeStyle='#17342c';c.lineWidth=4;
 c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
 c.strokeStyle=contrast?'#fff':'#c1fad7';c.lineWidth=2;c.stroke();
 c.beginPath();c.arc(bx,by,6,0,Math.PI*2);c.stroke();c.restore();
 return true;
}
function drawYardOpenedMarker(c,p,mate,contrast=false){
 if(!mate)return false;
 const [x,y]=p.v(mate.x,mate.y);
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<17||y<17||x>p.w-17||y>p.h-17)return false;
 c.save();c.beginPath();
 for(const h of [-1,1]){c.moveTo(x+h*12,y-8);c.lineTo(x+h*16,y);c.lineTo(x+h*12,y+8);}
 c.lineWidth=4;c.strokeStyle='#162c26';c.stroke();c.lineWidth=2;c.strokeStyle=contrast?'#fff':'#c1fad7';c.stroke();
 c.restore();return true;
}
function drawYardSupportPath(c,p,fx,contrast=false,frame=null,still=false){
 const metro=fx?.metroOutletMove,id=metro??fx?.yardOutletMove;
 if(!(metro?/^[A-Za-z0-9_-]{1,32}$/.test(id):['P06','P10'].includes(id))||!(fx.duration>0)||!Number.isFinite(fx.elapsed))return false;
 const finished=fx.elapsed>=fx.duration;
 if(!finished&&(still||frame?.replyBeat!==true||!frame.p?.[id]))return false;
 if(fx.before?.score?.some((n,i)=>n!==fx.end?.score?.[i]))return false;
 const from=fx.mid?.p?.[id],to=fx.end?.p?.[id],tip=finished?to:frame.p[id];
 const inside=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.y)&&q.x>=0&&q.x<=105&&q.y>=0&&q.y<=68;
 if(!inside(from)||!inside(to)||!inside(tip)||Math.hypot(to.x-from.x,to.y-from.y)<.2)return false;
 const [ax,ay]=p.v(from.x,from.y),[tx,ty]=p.v(to.x,to.y),[bx,by]=p.v(tip.x,tip.y),length=Math.hypot(bx-ax,by-ay);
 const vx=tx-ax,vy=ty-ay,extent=Math.hypot(vx,vy);
 if(length<1||extent<1||(bx-ax)*vx+(by-ay)*vy<=0||Math.abs((bx-ax)*vy-(by-ay)*vx)>extent*.1||length>extent+.1)return false;
 const dx=(bx-ax)/length,dy=(by-ay)/length,wing=Math.min(5,length*.65);
 c.save();c.strokeStyle=contrast?'#fff':'#c1fad7';c.lineWidth=2;c.beginPath();
 c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(bx-dx*wing-dy*wing*.6,by-dy*wing+dx*wing*.6);
 c.moveTo(bx,by);c.lineTo(bx-dx*wing+dy*wing*.6,by-dy*wing-dx*wing*.6);c.stroke();
 if(finished){c.beginPath();c.arc(bx,by,8,0,Math.PI*2);c.stroke();}
 c.restore();return true;
}
function drawAuditionMarker(c,p,window,contrast=false){
 if(window?.state!=='press'||!Number.isFinite(window.x)||!Number.isFinite(window.y))return false;
 const [x,y]=p.v(window.x,window.y);
 c.save();c.setLineDash([4,3]);
 c.beginPath();c.arc(x,y,13,0,Math.PI*2);
 c.lineWidth=4;c.strokeStyle='#182523';c.stroke();
 c.lineWidth=2;c.strokeStyle=contrast?'#fff':'#ffdf97';c.stroke();
 c.restore();return true;
}
function drawAlternativeMarker(c,p,players,id,contrast=false){
 if(!id)return false;
 const player=players.find(x=>x.id===id&&x.team===0&&!x.sentOff);
 if(!player)return false;
 const [x,y]=p.v(player.x,player.y),r=Math.min(23,Math.max(15,p.scale*2.5)),tick=5;
 if(x<r||y<r||x>p.w-r||y>p.h-r)return false;
 c.save();c.beginPath();
 for(const dx of [-1,1])for(const dy of [-1,1]){
  c.moveTo(x+dx*(r-tick),y+dy*r);c.lineTo(x+dx*r,y+dy*r);c.lineTo(x+dx*r,y+dy*(r-tick));
 }
 c.strokeStyle=contrast?'#151522':'#302521';c.lineWidth=4.3;c.stroke();
 c.strokeStyle=contrast?'#fff':'#ffe095';c.lineWidth=1.8;c.stroke();c.restore();
 return true;
}
function paint(ambient=false){
 if(!R?.size)return;
 const g=R.g,s=stateVisual(g),a=T.active(g),picking=g.phase==='choose'&&!R.review,hints=picking?fieldGuides(R,ambient):null;
 const c=R.ctx,{dpr,w,h,portrait}=R.size;
 const close=R.review?.close?Pitch.reviewCloseCamera(R.review.fx,s,portrait):null;
 const p=projection(R.setting,g.phase==='show'||R.review?s.ball:null,close,hints?.angles);c.setTransform(dpr,0,0,dpr,0,0);
 const index=projectionCacheKey(p);
 if(!R.bg||R.bg.index!==index)R.bg={index,img:stadium(R,p)};
 c.drawImage(R.bg.img,0,0,w,h);
 drawGoalPulse(c,p,s.net,R.canvas.dataset.fieldArtwork==='surround');
 const ambience=R.ambience??0;if(g.m.storyFixture!=='yard-duo')stadiumLife(c,p,ambience);
 if(R.size.budget.weather&&R.opts.presentation?.weatherFX!==false)weather(c,p);
 if(picking){
  if(g.restart?.point){const [rx,ry]=p.v(g.restart.point.x,g.restart.point.y);c.beginPath();c.arc(rx,ry,11,0,Math.PI*2);c.lineWidth=2;c.strokeStyle='#ffd779';c.stroke();}
  const {shot,angles,threat,guide,lane,fog,dest,feint,pass,moves,anchor,retreat,shadow,laneRead,receive,gust,resonance,corners}=hints;
  if(fog){
   c.save();path(c,p,polyRect(0,0,105,68),null);c.clip();c.setLineDash([2,5]);
   arcWorld(c,p,fog.x,fog.y,fog.passRange,0,Math.PI*2,'#172d33ba',3.3);
   arcWorld(c,p,fog.x,fog.y,fog.passRange,0,Math.PI*2,'#e4f2dc',1.45);c.restore();
  }
  if(shot){
   const {from,to,blockers}=shot,[gx,gy]=p.v(to.x,to.y),color=blockers.length?'#ffcb71':'#91f7dd';
   c.save();c.setLineDash([6,4]);
   path(c,p,[[from.x,from.y],[to.x,to.y]],null,'#162a34',4.4);
   path(c,p,[[from.x,from.y],[to.x,to.y]],null,color,2.1);
   c.restore();
   for(const target of angles.filter(x=>!x.selected)){
    const [ax,ay]=p.v(target.to.x,target.to.y);
    ell(c,ax,ay,3,3,'#162a34');ell(c,ax,ay,1.5,1.5,'#e8edc6');
   }
   ell(c,gx,gy,5,5,'#162a34');ell(c,gx,gy,3,3,color);
   for(const blocker of blockers){
    const [bx,by]=p.v(blocker.x,blocker.y);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(bx-12,by-12,24,24);
   }
  }
  if(guide){
   c.save();c.setLineDash([6,5]);path(c,p,[[guide.line,0],[guide.line,68]],null,'#3b2724',3.8);
   path(c,p,[[guide.line,0],[guide.line,68]],null,guide.offside?'#ff8b89':'#ffd584',1.8);c.restore();
  }
  if(hints.yardHold)drawYardHoldPreview(c,p,hints.yardHold,R.opts.presentation?.contrast);
  if(dest)drawMoveGuide(c,p,a,dest,feint,R.opts.presentation?.contrast);
  if(threat)drawClosingGuide(c,p,a,threat,dest,R.opts.presentation?.contrast);
  for(const route of moves){
   const [x,y]=p.v(route.to.x,route.to.y),color=route.id==='rocket'?'#9cfbe5':'#e5b9ff';
   c.save();c.setLineDash([2,4]);path(c,p,[[route.from.x,route.from.y],[route.to.x,route.to.y]],null,color,1.3);c.restore();
   if(route.id==='rocket'){c.strokeStyle=color;c.lineWidth=1.6;c.strokeRect(x-3.5,y-3.5,7,7);}
   else{c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.strokeStyle=color;c.lineWidth=1.6;c.stroke();}
  }
  if(retreat){
   const [x,y]=p.v(retreat.x,retreat.y);
   c.save();c.setLineDash([6,3]);path(c,p,[[a.x,a.y],[retreat.x,retreat.y]],null,'#9bdbff',2.2);c.restore();
   c.strokeStyle='#9bdbff';c.lineWidth=2;c.strokeRect(x-4,y-4,8,8);
  }
  if(laneRead){
   const foe=T.own(g),target=F.get(g.m,laneRead.laneTarget),end=laneRead.dst,[x,y]=p.v(end.x,end.y);
   c.save();c.setLineDash([2,4]);path(c,p,[[foe.x,foe.y],[target.x,target.y]],null,'#ffc081',2.2);c.restore();
   path(c,p,[[a.x,a.y],[end.x,end.y]],null,'#ffd4a5',1.8);
   c.strokeStyle='#ffc081';c.lineWidth=2;c.strokeRect(x-4,y-4,8,8);
  }
  if(shadow){
   const [x,y]=p.v(shadow.x,shadow.y);
   c.save();c.setLineDash([2,4]);path(c,p,[[a.x,a.y],[shadow.x,shadow.y]],null,'#b3efb1',2);c.restore();
   c.strokeStyle='#b3efb1';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.stroke();
  }
  if(anchor){
   const {from,to}=anchor,[x,y]=p.v(to.x,to.y);
   c.save();c.setLineDash([5,4]);path(c,p,[[from.x,from.y],[to.x,to.y]],null,'#b4eaff',1.8);c.restore();
   c.beginPath();c.moveTo(x,y-8);c.lineTo(x+7,y+6);c.lineTo(x-7,y+6);c.closePath();
   c.fillStyle='#15364a';c.fill();c.strokeStyle='#b4eaff';c.lineWidth=2;c.stroke();
  }
  if(receive){
   const {from,landing}=receive,[x,y]=p.v(landing.x,landing.y),[sx,sy]=p.v(from.x,from.y);
   c.save();c.setLineDash([6,3]);path(c,p,[[from.x,from.y],[landing.x,landing.y]],null,'#9bffb5',2.2);c.restore();
   const length=Math.hypot(x-sx,y-sy);
   if(length>6){
    const dx=(x-sx)/length,dy=(y-sy)/length;
    c.fillStyle='#b8ffc6';c.beginPath();c.moveTo(x,y);c.lineTo(x-7*dx-4*dy,y-7*dy+4*dx);c.lineTo(x-7*dx+4*dy,y-7*dy-4*dx);c.closePath();c.fill();
   }
   c.strokeStyle='#c9ffd5';c.lineWidth=1.6;c.strokeRect(x-4,y-4,8,8);
  }
  if(gust){
   const {from,landing}=gust,[x,y]=p.v(landing.x,landing.y);
   c.save();c.setLineDash([3,3]);path(c,p,[[from.x,from.y],[landing.x,landing.y]],null,'#ffe7a7',2);c.restore();
   c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fillStyle='#ffe7a7';c.fill();c.strokeStyle='#242937';c.lineWidth=1.6;c.stroke();
  }
  if(!shot&&g.restart?.kind==='free'){
   for(const option of corners){const [tx,ty]=p.v(F.dir(g.m,a)>0?105:0,option.goalY);ell(c,tx,ty,3.8,3.8,'#ffde87');}
  }
  if(pass&&resonance){c.save();c.setLineDash([6,4]);path(c,p,[[pass.x,pass.y],[resonance.landing.x,resonance.landing.y]],null,'#f1bbff',2.2);c.restore();const [ex,ey]=p.v(resonance.landing.x,resonance.landing.y);ell(c,ex,ey,4,4,'#ffd3ff');}
  if(pass){c.save();c.setLineDash([2,4]);path(c,p,[[a.x,a.y],[pass.x,pass.y]],null,lane?.offside?'#ff8b89':lane?.read||lane?.blockers.length?'#ffcb71':'#abdcffbf',lane?2.1:1.25);c.restore();const [x,y]=p.v(pass.x,pass.y);c.strokeStyle=guide?.offside?'#ff8b89':'#a9eaff';c.lineWidth=2;c.beginPath();c.arc(x,y,9,0,7);c.stroke();}
  drawBypassPass(c,p,lane,R.opts.presentation?.contrast===true);
  drawReadPass(c,p,lane,R.opts.presentation?.contrast===true);
  drawYardOpenedMarker(c,p,hints.yardOpened,R.opts.presentation?.contrast===true);
  if(!R.manual)drawAuditionMarker(c,p,T.auditionWindow(g),R.opts.presentation?.contrast===true);
  if(lane&&!lane.offside)for(const obstacle of lane.blockers){
   const [x,y]=p.v(obstacle.x,obstacle.y);c.save();c.lineWidth=2;c.strokeStyle='#ffcb71';c.setLineDash([3,3]);
   c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.stroke();c.restore();
  }
 }
 if((g.m.storyFixture==='yard'||g.m.storyCity)&&(g.phase==='show'||R.review))drawYardSupportPath(c,p,R.review?.fx??g.fx,R.opts.presentation?.contrast===true,s,R.opts.presentation?.reduce===true||matchMedia('(prefers-reduced-motion: reduce)').matches);
 const q=R.m.players.filter(p=>!p.sentOff).map(p=>({...p,...s.p[p.id]})).sort((a,b)=>p.v(a.x,a.y)[1]-p.v(b.x,b.y)[1]);
 const target=hints?.target??null;
 if(picking&&R.picker)drawAlternativeMarker(c,p,q,R.alternativeTarget,R.opts.presentation?.contrast);
 else if(picking&&R.readDemoTarget)drawAlternativeMarker(c,p,q,R.readDemoTarget,R.opts.presentation?.contrast);
 for(const x of q){sprite(c,p,x,x.id===s.who,x.id===s.owner,s.gait?.[x.id],s.poses?.[x.id],picking&&ambience>0?(1+Math.sin(ambience*3+x.slot*.73+x.team*1.2))/2:0);}
 yardCaptainBadge(c,p,q,R.m,R.opts.presentation?.contrast);
 // Read the phase snapshot, not the already-committed roster, while replaying.
 for(const x of q){
  const replayStrain=s.strains&&Object.hasOwn(s.strains,x.id);
  if(s.strains?!replayStrain:!x.strain)continue;
  const [cx,cy]=p.v(x.x,x.y),pulse=s.strains?.[x.id]??0;
  c.save();
  if(pulse>0&&!R.opts.presentation?.contrast){c.beginPath();c.arc(cx,cy,12+pulse*6,0,Math.PI*2);c.lineWidth=1.6;c.strokeStyle='#ffc682';c.globalAlpha=pulse*.58;c.stroke();c.globalAlpha=1;}
  ell(c,cx+9,cy-10,5,5,'#ffe1a7');
  c.beginPath();c.moveTo(cx+6.5,cy-10);c.lineTo(cx+11.5,cy-10);c.moveTo(cx+9,cy-12.5);c.lineTo(cx+9,cy-7.5);c.strokeStyle='#422b22';c.lineWidth=1.45;c.stroke();c.restore();
 }
 if(picking){
  const picked=q.find(x=>x.id===target),active=q.find(x=>x.id===s.who);
  // Labels avoid the ball and bodies on all pitches, including the high-contrast and lite renderers.
  yardFieldTags(c,p,picked,active,q,s.ball,hints?.guide?.offside,g.m.storyFixture==='yard-duo'&&!R.opts.presentation?.contrast&&!R.opts.presentation?.lite);
  if(R.nearby)for(const id of R.nearby){const x=q.find(y=>y.id===id);if(!x)continue;const [cx,cy]=p.v(x.x,x.y);c.beginPath();c.arc(cx,cy,12,0,Math.PI*2);c.strokeStyle='#c2f6ff';c.lineWidth=1.6;c.stroke();}
 }
 if(R.review?.slow&&R.review.paused){
  const contact=replayContact(s,q),player=contact&&q.find(person=>person.id===contact.id);
  if(player)tag(c,p,player,'#163849','#fff6c6',true);
 }
 const [x,y]=p.v(s.ball.x,s.ball.y),earlyYard=R.m.storyFixture==='yard'&&g.round<4&&picking&&!s.lift&&!R.opts.presentation?.contrast;
 const b=Math.max(earlyYard?4.5:3.2,p.scale*.42),rise=Math.min(26,(s.lift??0)*p.scale*1.32);
 if(earlyYard){
  ell(c,x+2,y-2,b+4.5,b+3,'#152b23d9');
  c.beginPath();c.arc(x+2,y-2,b+4.8,0,Math.PI*2);c.strokeStyle='#ffe3a2';c.lineWidth=1.15;c.stroke();
 }
 if(s.trail&&!close){
  const [tx,ty]=p.v(s.trail.x,s.trail.y),d=Math.hypot(x-tx,y-ty);
  if(d>5){const r=Math.min(1,25/d);c.save();c.lineCap='round';c.beginPath();c.moveTo(x+(tx-x)*r+3,y+(ty-y)*r-rise*.60);c.lineTo(x+3,y-2-rise);c.strokeStyle='#e6f4ff76';c.lineWidth=2.1;c.stroke();c.restore();}
 }
 const wetTouch=drawWetTouch(c,p,s.touch,R.m.weather,R.opts.presentation?.contrast,R.opts.presentation?.weatherFX);
 const snowTouch=drawSnowTouch(c,p,s.touch,R.m.weather,R.opts.presentation);
 if(s.touch&&!wetTouch&&!snowTouch&&!R.opts.presentation?.contrast&&s.touch.amount>0){
  const [cx,cy]=p.v(s.touch.x,s.touch.y),r=s.touch.kind==='carry'?3.8:5+(1-s.touch.amount)*9;
  c.save();c.globalAlpha=s.touch.amount*.72;c.strokeStyle=['intercept','block'].includes(s.touch.kind)?'#ffc18d':s.touch.kind==='tackle'?'#8ff4df':s.touch.kind==='carry'?'#93b89b':'#d8f5ad';c.lineWidth=1.55;
  c.beginPath();
  if(s.touch.kind==='block'||s.touch.kind==='save'&&s.touch.saveKind==='parry'){
   const [ex,ey]=p.v(s.touch.x+s.touch.dx,s.touch.y+s.touch.dy),ax=ex-cx,ay=ey-cy;
   const angle=Math.hypot(ax,ay)>1?Math.atan2(ay,ax):0,cy0=cy-rise*.55;
   for(const a of [-.95,-.32,.32,.95]){const j=angle+a;c.moveTo(cx+Math.cos(j)*r*.47,cy0+Math.sin(j)*r*.47);c.lineTo(cx+Math.cos(j)*r,cy0+Math.sin(j)*r);}
  }else if(s.touch.kind==='save'&&s.touch.saveKind==='catch'){
   c.ellipse(cx+3,cy-1,r,r*.61,0,Math.PI*.1,Math.PI*.9);
   c.moveTo(cx+3-r*.47,cy-r*.6);c.lineTo(cx+3-r*.65,cy-r*.95);
   c.moveTo(cx+3+r*.47,cy-r*.6);c.lineTo(cx+3+r*.65,cy-r*.95);
  }else c.ellipse(cx+3,cy+1,r,r*.51,0,0,Math.PI*2);
  c.stroke();c.restore();
 }
 if(close)drawReplayBall(c,x,y,p.scale,rise);
 else{
  const team=picking&&!g.restart?F.get(R.m,s.owner)?.team:null;
  if(team===0||team===1)ballMarker(c,x+3,y-2-rise,b,team);
  ell(c,x+3,y+1,b*1.15,b*.56,'#122c20a0');ell(c,x+3,y-2-rise,b+1.6,b+1.6,'#162a34');ell(c,x+3,y-2-rise,b,b,'#fbfff4');ell(c,x+3+b*.28,y-2-rise-b*.24,b*.32,b*.30,'#384054');
 }
 drawOverview(p,s);const score=R.host.querySelector('#turn-score');const label=(R.review?g.m.score:s.score).join(' : ');if(score.textContent!==label)score.textContent=label;
}
function seriesStage(g,prefs={},art=null){
 if(g.phase!=='shoot'&&!(g.phase==='end'&&g.shoot?.entries.length))return '';
 const safeArt=v=>typeof v==='string'&&(/^\/runtime\/yard-art-[a-f0-9]{24}\.webp$/.test(v)||/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(v));
 const src=g.m?.storyFixture==='street'&&g.m.storyDistrictKey==='D-F'&&g.m.arena==='port'&&!prefs?.contrast&&!prefs?.lite?art?.['harbor-penalty-end']:null;
 const harbor=safeArt(src);
 const backdrop=harbor?'<img class="series-harbor-backdrop" src="'+src+'" alt="" aria-hidden="true" decoding="async">':'';
 const last=g.shoot.entries.at(-1),places=[53,100,147];
 const ball=places[last?.lane],keeper=places[last?.keeperLane];
 const team=last?last.team:g.shoot.team;
 const lane=last?.keeperLane,side=lane===0?'left':lane===2?'right':null;
 const club=team===1?'ray':team===0?'nord':null;
 const celKey=harbor&&club&&(!last||[0,1,2].includes(lane))?'harbor-keeper-'+club+(side?'-dive':'-ready'):null;
 const cel=celKey?art?.[celKey]:null;
 const pose=safeArt(cel)?'<g data-series-keeper="'+club+'"'+(side?' class="series-keeper-dive series-keeper-'+side+'"':'')+'>'+
  '<image href="'+cel+'" '+(side?'x="57" y="39" width="39" height="26"'+(side==='right'?' transform="translate(200 0) scale(-1 1)"':''):'x="87" y="36" width="26" height="31"')+' preserveAspectRatio="xMidYMax meet"/></g>':'';
 const outcome=last?(last.goal?'Гол':'Без гола'):'Выбери направление';
 const title=last?'Последний удар: '+last.name+' · '+outcome:'Ворота · вид со стороны бьющего';
 const shadow='<path d="M37 67h126L181 81H19z" fill="#192d2380"/>';
 const net='<path d="M43 32v35m19-35v35m19-35v35m19-35v35m19-35v35m19-35v35m19-35v35M43 44h114M43 56h114" stroke="#859a8c" stroke-width=".8" opacity=".58"/><path d="M43 68V32h114v36" fill="none" stroke="#e1eadc" stroke-width="2.5"/>';
 const zones=places.map((x,i)=>'<rect x="'+(x-12)+'" y="46" width="24" height="16" rx="4" fill="none" stroke="#a9c5af" stroke-opacity="'+(i===1?.67:.45)+'" stroke-dasharray="2 3"/>').join('');
 const trail=Number.isFinite(ball)?'<path class="series-flight" d="M100 97Q'+(100+(ball-100)*.3)+' 70 '+ball+' 51" pathLength="1" stroke="'+(last.goal?'#d8fa8f':'#ffce99')+'" stroke-width="2.1" fill="none"/><circle cx="'+ball+'" cy="51" r="4.3" fill="#f3fae9" stroke="#15261e"/>':'<circle cx="100" cy="97" r="4.3" fill="#f3fae9" stroke="#15261e"/>';
 const dive=Number.isFinite(keeper)?'<path d="M100 68L'+keeper+' 63" stroke="#84c9ff" stroke-width="2" stroke-dasharray="3 2" fill="none"/><rect x="'+(keeper-2.8)+'" y="60.2" width="5.6" height="5.6" rx="1" transform="rotate(45 '+keeper+' 63)" fill="#84c9ff"/>':'';
 return backdrop+'<div class="series-stage-title">'+buttonText(title)+'</div><svg viewBox="0 0 200 112" aria-hidden="true">' +shadow+net+zones+pose+dive+trail+'</svg><div class="series-stage-legend">'+(last?'○ Мяч'+(dive?' · ◇ Вратарь':''):'Лево и право показаны со стороны бьющего')+'</div>';
}
function syncSeriesStage(host,g,disabled,reduced,prefs){
 const stage=host.querySelector('#series-stage');if(!stage)return;
 const html=disabled?'':seriesStage(g,prefs,window.RisingYardArt);stage.hidden=!html;
 stage.dataset.reduced=String(Boolean(reduced));if(stage.seriesMarkup!==html){stage.innerHTML=html;stage.seriesMarkup=html;}
}
function seriesPanel(g,expanded,saveError){
 const s=g.shoot,shot=T.shooter(g),attacking=s.team===0;
 const directions=['Влево','Центр','Вправо'],icons=['back','aim','move'];
 const labels=attacking?['Пробить влево','Пробить в центр','Пробить вправо']:['Прыгнуть влево','Остаться в центре','Прыгнуть вправо'];
 const last=s.entries.at(-1),first=T.firstKickerOptions(g),estimate=T.shootoutPreview(g);
 const tally=team=>{const kicks=s.entries.filter(x=>x.team===team).slice(-5);return '<span aria-hidden="true">'+kicks.map(x=>x.goal?'●':'○').join(' ')+'</span>'};
 const receipt=last?'<p class="series-note" role="status">'+buttonText(last.name)+': '+(last.goal?'гол':'не забил')+(last.confidenceLoss?' · уверенность −'+Number(last.confidenceLoss.toFixed(1)):'')+'</p>':'';
 const picker=first.length&&expanded?'<section class="turn-picker" id="series-lineup"><h3>Первый пенальтист</h3><div class="turn-player-grid">'+first.map(p=>button('series-first:'+g.serial+':'+p.id,buttonText(p.name)+(p.id===shot.id?' · выбран':''),'pass-target',p.id===shot.id)).join('')+'</div></section>':'';
 const toggle=first.length?'<button class="turn-pick series-picker-toggle" data-turn="series-picker" aria-expanded="'+Boolean(expanded)+'" aria-label="'+(expanded?'Скрыть список':'Выбрать первого бьющего')+'">'+matchIcon('people')+'<span>Бьющий</span></button>':'';
 const stake=T.seriesStake(g),stakes={'our-goal-wins':'Гол принесёт победу','our-miss-loses':'Нужно забить, чтобы остаться','our-save-wins':'Если соперник не забьёт, мы победим','their-goal-wins':'Гол соперника закончит серию'};
 const stakeNote=stake?'<span class="series-stake" data-stake="'+stake+'">'+stakes[stake]+'</span>':'';
 const controls=directions.map((v,i)=>'<button class="turn-opt series-lane" data-turn="series:'+g.serial+':'+i+'" aria-label="'+labels[i]+'" aria-keyshortcuts="'+(i+1)+'">'+matchIcon(icons[i])+'<span>'+v+'</span><kbd aria-hidden="true">'+(i+1)+'</kbd></button>').join('');
 return '<div class="series-dock"><div class="series-heading"><div class="turn-info"><strong>Пенальти · '+s.goals.join(' : ')+'</strong><small>'+(attacking?'Наш удар: ':'Бьёт соперник: ') +buttonText(shot.name)+' · №'+(s.counts[s.team]+1)+stakeNote+'</small></div>'+toggle+'</div>'+
  '<div class="series-controls" role="group" aria-label="'+(attacking?'Куда пробить':'Куда прыгнуть')+'">'+controls+'</div></div>'+
  '<div class="series-options">'+(saveError?'<p role="alert">Не удалось сохранить. Серия не продвинулась; можно повторить выбор.</p>':'')+picker+receipt+
  '<p class="series-note" aria-label="Попытки: '+s.counts.join(' : ')+'">'+tally(0)+' <span aria-hidden="true">/</span> '+tally(1)+(estimate?' · '+(attacking?'Гол':'Сейв')+' ≈ '+Math.round(estimate.our*100)+'%':'')+'</p></div>';
}
function buttonText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);}
function button(key,text,cls='',disabled=false,accessible=''){return '<button class="'+cls+'" data-turn="'+key+'"'+(disabled?' disabled':'')+(accessible?' aria-label="'+accessible+'"':'')+'>'+text+'</button>'}
const byId=id=>R.host.querySelector('#'+id);
function oddsPanel(g,options){
 const pc=x=>Math.round(x*100)+'%', w=g.m.weather;
 const surfaceNote=w==="солнце"?null:weatherTip(g);
 const outlook=T.active(g),mindNote=kickoffWeatherNote(outlook,w);
 const conditions=surfaceNote||mindNote?'<div class="odds-weather" aria-label="Условия прогноза">'+
  (surfaceNote?'<small><b>'+titleWeather(w)+':</b> '+surfaceNote+'</small>':'')+mindNote+'</div>':'';
 return '<section class="turn-odds" id="turn-odds" aria-label="Прогноз действий"><p>Это оценка твоего действия, без ответного хода ИИ. На кнопках проценты округлены.</p>'+conditions+'<ul>'+options.map(o=>{
  const e=T.explainOption(g,o);let detail;
  if(e.type==='shot')detail=e.outcomes.map(([name,p],i)=>(i===0?'Гол':name)+' '+pc(p)).join(' · ')+' · '+(e.screenCount?'На линии: '+e.screenCount:'Линия удара свободна')+(e.willBonus?' · Воля I: +'+Number((e.willBonus*100).toFixed(1))+' п. п. в створ.':'')+(e.pressureWillBonus?' · Воля II: +'+Number((e.pressureWillBonus*100).toFixed(1))+' п. п. в створ.':'')+(e.linkWillBonus>0?' · Воля III: +'+Number((e.linkWillBonus*100).toFixed(1))+' п. п. в створ после приёма.':'')+(e.willScoreBonus?' (+'+e.willScoreBonus+' к расчёту)':'')+(e.yardFinishBonus?' · Удар после связки: +'+Number((e.yardFinishBonus*100).toFixed(1))+' п. п. в створ.':'');
  else if(e.type==='lane-read')detail='Перекрывает предполагаемый пас на '+buttonText(e.to)+'. '+(e.metroScreen?'Низкий блок один раз ухудшает именно этот пас соперника. ':'')+'Мяч можно перехватить, только если соперник отдаст этот пас и не попадёт точно.';
  else if(e.type==='shadow')detail='Сопровождение: занять позицию в 4,5 м от соперника со стороны ворот. Не попытка отбора.';
  else if(e.type==='retreat')detail='Отступление к своим воротам на '+Math.round(e.metres*10)/10+' м. Само по себе не забирает мяч.';
  else if(e.type==='position')detail='Смещение '+Math.round(e.metres*10)/10+' м. До +'+e.dribbleBonus+' п. п. на отбор при обводке именно этого защитника. Пас и удар обходят приём.';
  else if(e.type==='keeper-outlet')detail='Сейв и мяч к защитнику '+buttonText(e.to)+' · '+pc(e.chance);
  else if(e.type==='guard')detail='Шанс гола с прямого удара ИИ: '+pc(e.normal)+' → '+pc(e.dome)+' с «Куполом».';
  else if(e.type==='pass')detail='→ '+buttonText(e.to)+' · '+Math.round(e.metres)+' м'+(e.blockers==null?'':' · перекрытий: '+e.blockers)+(e.offside?' · при точном пасе будет офсайд':' · точный пас '+pc(e.chance))+(e.windDrift?' · снос ветром '+Number(e.windDrift.toFixed(1))+' м':'')+(e.focusBonus>0?' · Фокус I: +'+Number((e.focusBonus*100).toFixed(1))+' п. п.':'')+(e.pressureFocusBonus>0?' · Фокус II: +'+Number((e.pressureFocusBonus*100).toFixed(1))+' п. п.':'')+(e.linkFocusBonus>0?' · Фокус III: +'+Number((e.linkFocusBonus*100).toFixed(1))+' п. п. после приёма мяча.':'')+(e.focusScoreBonus?' (+'+e.focusScoreBonus+' к расчёту)':'')+(e.linkExperienceBonus>0?' · Опыт III: +'+Number((e.linkExperienceBonus*100).toFixed(1))+' п. п. после приёма мяча.':'')+(e.pressureExperienceBonus>0?' · Опыт II: +'+Number((e.pressureExperienceBonus*100).toFixed(1))+' п. п. (пас под опекой, свободная линия, +8 к расчёту).':'')+(e.experienceBonus>0?' · Опыт I: +'+Number((e.experienceBonus*100).toFixed(1))+' п. п.'+(e.experienceScoreBonus?' (свободная линия, +6 к расчёту)':''):'');
  else if(e.type==='combo')detail='→ '+buttonText(e.to)+' · первый пас '+pc(e.first)+' · ответный '+pc(e.second)+' при точном первом'+(e.offside?' · есть офсайд':'');
  else if(e.type==='tackle')detail='Чистый отбор '+pc(e.chance)+' · фол '+pc(e.foul);
  else detail=e.chance===1?'Команда выполняется без случайного исхода.':'Шанс действия '+pc(e.chance)+(e.rhythmBonus?' · Ритм I: +'+Number((e.rhythmBonus*100).toFixed(1))+' п. п. на удержание.':'')+(e.linkRhythmBonus?' · Ритм III: +'+Number((e.linkRhythmBonus*100).toFixed(1))+' п. п. после приёма мяча.':'')+(e.pressureRhythmBonus?' · Ритм II: +'+Number((e.pressureRhythmBonus*100).toFixed(1))+' п. п. на удержание под опекой.':'')+(e.pressureBalanceBonus?' · Баланс II: +'+Number((e.pressureBalanceBonus*100).toFixed(1))+' п. п. на обводку из-под опеки.':'')+(e.balanceBonus?' · Баланс I: +'+Number((e.balanceBonus*100).toFixed(1))+' п. п. к обводке.':'')+(e.controlScoreBonus?' (+'+e.controlScoreBonus+' к расчёту)':'');
  const captainOdds=e.captainPass??e.captainDefence;
  if(captainOdds)detail+=' · Подсказка капитана: '+captainOdds.to+'% вместо '+captainOdds.from+'% с той же позиции.';
  if(e.districtPlan)detail+=' · Наш план: '+e.districtPlan.to+'% вместо '+e.districtPlan.from+'% при обычной тактике на этой позиции.';
  return '<li><b>'+buttonText(o.label)+'</b><small>'+detail+(o.tired?' · не хватает энергии':'')+'</small></li>';
 }).join('')+'</ul></section>';
}
function possessionLabel(g){
 if(g.phase!=='choose'||g.restart)return [null,''];
 const team=T.own(g)?.team;
 return team===0?[0,'Мяч у нас']:team===1?[1,'Мяч у соперника']:[null,''];
}
function syncPossession(host,g,disabled){
 const [team,label]=disabled?[null,'']:possessionLabel(g);
 for(const side of [0,1]){
  const el=host.querySelector(side===0?'.turn-our':'.turn-rival'),mark=el?.querySelector('.possession-dot');
  if(!mark)continue;
  mark.hidden=side!==team;
  if(side===team)mark.setAttribute('aria-label',label);
  else mark.removeAttribute('aria-label');
 }
}
function yardRoleCallout(g,personal,replay){
 if(g?.m?.storyFixture!=='yard'||g.readPassDemo||g.phase!=='choose'||!personal?.done||
  !Number.isSafeInteger(personal.event)||typeof personal.label!=='string')return '';
 const last=g.timeline?.at(-1),now=last?.event===personal.event;
 return '<div class="yard-goal-credit"><p role="status"><b>Личная задача выполнена</b> · '+buttonText(personal.label)+
  (now&&Number.isSafeInteger(last.minute)?' · '+last.minute+'′':'')+'</p>'+
  (now&&replay?button('reviewSlow','Посмотреть эпизод','turn-pick'):'')+'</div>';
}
function previousReadPassText(g,record){
 if(g.readPassDemo!==true||g.round!==2||!record||record.matchId!==g.m.matchId||
    typeof record.label!=='string'||typeof record.result!=='string'||![0,1].includes(record.owner))return '';
 return 'Прошлый ход: '+record.label+' · '+record.result+' · мяч '+(record.owner===0?'у нас':'у соперника')+practiceScore(record.score)+'.';
}
function practiceScore(score){
 return Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0)?' · счёт '+score.join(' : '):'';
}
function readPassComparison(g,record,team){
 if(g.readPassDemo!==true||g.round!==3||!['choose','half'].includes(g.phase))return [];
 const previous=previousReadPassText({...g,round:2},record);
 const now=g.timeline?.at(-1)?.our;
 if(!previous||!now||typeof now.label!=='string'||typeof now.result!=='string'||![0,1].includes(team))return [];
 const score=practiceScore(g.m.score),sameScore=practiceScore(record.score)===score;
 if(now.label===record.label&&now.result===record.result&&team===record.owner&&sameScore)return [previous,'Тот же выбор дал тот же результат.'];
 return [previous,'Текущий ход: '+now.label+' · '+now.result+' · мяч '+(team===0?'у нас':'у соперника')+score+'.'];
}
function actionScore(g,clock){
 const team=T.own(g)?.team;
 return '<p class="turn-panel-score"><span>Счёт <b>'+g.m.score.join(' : ')+'</b></span><span>'+buttonText(clock)+'</span>'+(team===0||team===1?'<span>Мяч: '+(team===0?'у нас':'у соперника')+'</span>':'')+'</p>';
}
function readPassExtras(g){
 if(g.readPassDemo!==true||R?.manual||R?.review)return '';
 const team=T.own(g)?.team;
 const previous=g.readPassDemo===true?previousReadPassText(g,R?.opts?.previousReadPass):'';
 const compare=g.readPassDemo===true?readPassComparison(g,R?.opts?.previousReadPass,team):[];
 const archive=(previous||compare.length)&&Array.isArray(R?.opts?.readPassArchive)?R.opts.readPassArchive.slice(-2)
  .map(record=>previousReadPassText({...g,round:2},record)).filter(Boolean):[];
 const older=archive.length?'<details class="yard-match-cue"><summary>Более ранние попытки ('+archive.length+')</summary>'+
  '<ol>'+archive.map(x=>'<li>'+buttonText(x)+'</li>').join('')+'</ol></details>':'';
 const retry=g.readPassDemo===true&&g.round===3&&['choose','half'].includes(g.phase)&&R?.opts?.retryReadPass&&!R.manual&&!R.review?button('retryReadPass','Сравнить другой ход','quiet'):'';
 const receipt=compare.length?'<div class="read-pass-result" role="status" aria-label="Сравнение ходов">'+
  compare.map(line=>'<p>'+buttonText(line)+'</p>').join('')+'</div>':'';
 const history=previous?'<details class="yard-match-cue"><summary>Прошлая попытка</summary><p>'+buttonText(previous)+'</p></details>':'';
 return retry||receipt||history||older?'<div class="read-pass-tools">'+retry+receipt+history+older+'</div>':'';
}
function cityAttackTrialTools(g){
 if(!R?.opts?.retryCityAttack||R.manual||R.review||g.phase!=='choose'||![0,1].includes(g.round))return '';
 const last=R.opts.cityAttackPrevious;
 const fmt=v=>typeof v==='number'?Number(v.toFixed(1)).toLocaleString('ru-RU')+' м до ворот':null;
 const describe=(prefix,v)=>v?.label?'<p>'+buttonText(prefix+v.label+' · '+v.result+(v.outcomeKnown?' · '+(fmt(v.remaining)??'атака прервана'):''))+'</p>':'';
 const row=g.round===1?g.timeline?.at(-1):null,q=T.cityApproachReceipt(row);
 return '<div class="read-pass-tools" data-city-attack-trial>'+
  (g.round===0?'<p class="yard-match-cue"><b>Пробная атака.</b> Подойди к воротам с мячом или выбери адресата и отдай пас. Карьера не меняется.</p>':
      button('retryCityAttack','Вернуться к той же позиции','quiet'))+
  (last?'<div class="read-pass-result" role="status" aria-label="Сравнение атаки">'+describe('Прошлый ход: ',last)+
   (row?describe('Текущий ход: ',{...row.our,remaining:q?.afterReply??null,outcomeKnown:!!q}):'')+'</div>':'')+'</div>';
}
function outletDemoExtras(g){
 if(!R?.opts?.retryOutlet||R.manual||R.review||g.phase!=='choose'||![0,1].includes(g.round))return '';
 const last=R.opts.previousOutlet;
 const describe=(prefix,v)=>typeof v?.label==='string'&&typeof v.result==='string'&&[0,1].includes(v.owner)?
  '<p>'+buttonText(prefix+v.label+' · '+v.result+' · мяч'+((typeof v.ownerName==='string'&&v.ownerName.trim())?': '+v.ownerName:(v.owner===0?' у нас':' у соперника'))+practiceScore(v.score))+'</p>':'';
 const prior=last?.matchId===g.m.matchId?describe('Прошлый ход: ',last):'';
 const current=g.round===1&&prior?describe('Текущий ход: ',{...g.timeline?.at(-1)?.our,owner:T.own(g)?.team,ownerName:T.own(g)?.name,score:g.m.score}):'';
 const retry=g.round===1?button('retryOutlet','Сравнить другой первый ход','quiet'):'';
 const opened=g.round===1&&g.yardOutletUsed&&g.timeline?.at(-1)?.yardOpening?.id===g.yardOutlet&&g.timeline?.at(-1)?.our?.label==='Удержать мяч';
 const before=R.opts.outletStartChance,after=opened?T.yardOutletPassChance(g):null;
 const line=Number.isInteger(before)&&Number.isInteger(after)?
  '<p class="yard-match-cue">'+buttonText('Пас в ноги → '+(g.yardOutlet==='P06'?'Лео':'Рен')+': '+before+'% до хода → '+after+'% сейчас. Мяч ещё у тебя: пас предстоит отдать.')+'</p>':'';
 return retry||prior||line?'<div class="read-pass-tools">'+retry+line+(prior?'<div class="read-pass-result" role="status" aria-label="Сравнение первого хода">'+prior+current+'</div>':'')+'</div>':'';
}
function syncMatchWeather(g,lookup){
 const w=g.m.weather,c=Object.hasOwn(F.weather,w)?F.weather[w]:null;
 const resumed=w==='гроза'&&g.m.stormDelay?.resumed===true;
 const label=titleWeather(w)+(resumed?' · матч возобновлён':'');
 const icon=lookup('turn-weather-mark'),summary=lookup('turn-context-summary'),name=lookup('turn-weather-label'),tip=lookup('turn-weather-tip');
 if(icon){icon.textContent=c?.icon??'';icon.hidden=!c;}
 if(summary){summary.setAttribute('aria-label','Условия: '+label);summary.setAttribute('title',label);}
 if(name)name.textContent=label;
 const line=resumed?'Пауза закончилась, дождь остаётся. Условия расчёта хода не изменились.':weatherTip(g);
 if(tip){tip.textContent=line??'';tip.hidden=!line;}
}
function bootStrideText(g,p){
 const q=T.bootStride(g,p);
 if(!q||!Number.isFinite(q.actual)||!Number.isFinite(q.base))return '';
 const n=x=>String(Math.round(x*10)/10).replace('.',',');
 const delta=Math.round((q.multiplier-1)*100);
 return 'Бутсы «'+q.label+'»: базовый шаг '+n(q.base)+' → '+n(q.actual)+' м'+(delta?' ('+(delta>0?'+':'')+delta+'%)':', без изменения')+'.';
}
function syncFieldStep(g,lookup){
 const node=lookup('turn-field-step');if(!node)return;
 const hero=g.m?.players?.find(p=>p.team===0&&p.id==='P09'&&!p.sentOff);
 const label=[T.fieldStepLabel(g),bootStrideText(g,hero)].filter(Boolean).join(' · ');
 if(node.textContent!==label)node.textContent=label;
 node.hidden=!label;
}
function blockedPassAlternative(g,nearby){
 if(nearby?.length!==1)return null;
 const choices=T.receiverChoices(g,null,false,'distance').filter(r=>!nearby.includes(r.id)&&r.best&&!r.best.offside&&!r.best.returnFlag);
 return choices.find(r=>r.open)??choices[0]??null;
}
function focusMatchNotes(panel,selector){
 const node=panel.querySelector(selector);
 if(!node||node.hidden)return false;
 const notes=panel.querySelector('.match-action-details');
 if(notes?.contains(node)&&notes.clientHeight>0&&notes.scrollHeight>notes.clientHeight){
  const window=notes.getBoundingClientRect(),target=node.getBoundingClientRect();
  if(target.top<window.top||target.bottom>window.bottom)notes.scrollTop+=target.top-window.top;
 }
 node.focus({preventScroll:true});
 return true;
}
// A point selected on the pitch changes the command, not the action panel's scroll ownership.
function usesActionDock(r,g,variants,aimedStrike){
 return !r.picker&&!variants&&!aimedStrike&&!g.restart;
}
function ui(){
 if(!R)return;const {g,m,opts}=R,a=T.active(g),o=T.own(g),P=R.panel;const feed=byId('turn-feed');
 R.alternativeTarget=null;R.readDemoTarget=null;
 syncMatchWeather(g,byId);syncFieldStep(g,byId);syncAttackDirection(R);
 const paneKey=[g.serial,g.phase,R.manual,!!R.review,R.picker,!!R.nearby].join(':');
 if(R.paneKey!==paneKey){if(P.parentElement)P.parentElement.scrollTop=0;R.paneKey=paneKey;}
 const turn=Math.min(g.maxTurns,g.round+(g.phase==='choose'?1:0));const clock=String(Math.floor(T.minutes(g))).padStart(2,'0')+'′ · '+(g.phase==='shoot'?'Серия пенальти':g.extension?'добавленный пенальти':'Ход '+turn+'/'+g.maxTurns);byId('turn-clock').textContent=clock;
 const {user,rival}=g.phase==='show'?{}:g.last??{};const tac=byId('turn-tactic');if(tac)tac.textContent=Tactics.read(m.playStyle).name;const cap=byId('turn-captain');if(cap){const p=g.short&&!m.yardRole?null:Squad.matchCaptain(m);cap.hidden=!p;cap.textContent=p?'Капитан: '+p.name:'';}
 const objective=byId('turn-city-objective'),cityTask=g.phase!=='show'&&!R.review?opts.cityObjective?.(m):null,academy=g.phase!=='show'&&!R.review?opts.academyObjective?.(g):null;
 if(objective&&g.phase!=='show'&&!R.review){
  const task=cityTask,label=task?(opts.heroAlias?(task.done?'Выполнено: ':'Твоя задача: '):(task.done?'Алекс выполнил: ':'Задача Алекса: '))+task.label:'';
  const national=opts.nationalObjective?.(g);
  const summary=[label,national?'Задача: '+national.label+' · '+national.count+'/'+national.needed:'',academy?'Академия: '+academy.label+' · '+academy.count+'/'+academy.needed:''].filter(Boolean).join(' | ');
  objective.hidden=!summary;if(objective.textContent!==summary)objective.textContent=summary;
 }
 const sponsor=byId('turn-sponsor-progress');
 if(sponsor){
  const text=R.review?'':duoGoalStatus(g)||opts.citySponsorProgress?.(g)||'';
  if(sponsor.textContent!==text)sponsor.textContent=text;
  sponsor.hidden=!text;
 }
 const receipt=byId('turn-receipt-lines'),[headline,reply]=receiptLabel(g);
 if(receipt){
  const resultNode=byId('turn-receipt-result'),replyNode=byId('turn-receipt-reply');
  if(resultNode.textContent!==headline)resultNode.textContent=headline;
  const nextReply=reply?'ИИ: '+reply:'';
  if(replyNode.textContent!==nextReply)replyNode.textContent=nextReply;
  replyNode.hidden=!reply;
 }
 feed.innerHTML=(user?'<div><span>Наш ход</span> '+resultLine(user)+passLinkReceipt(user)+'</div>':g.phase==='show'?'<div>Идёт розыгрыш.</div>':'<div>Сделай первый ход, чтобы увидеть его результат.</div>')+(rival?'<div><span>Ответ ИИ</span> '+resultLine(rival)+'</div>':'')+
  (receiptTurnover(g)?'<p class="muted">После отбора мы владели мячом, но '+buttonText(receiptTurnover(g).name)+' вернул его в ответном действии.</p>':'')+
  (g.phase==='choose'&&!R.manual&&!R.review&&R.previousReplay?button('reviewLast','Повтор розыгрыша','turn-pick turn-review-control')+button('reviewSlow','Повтор по кадрам','turn-pick turn-review-control'):'');
 syncPossession(R.host,g,R.manual||R.review);
 const fieldStatus=byId('match-field-status'),s=!(R.manual||R.review)?matchFieldStatus(g):null;
 if(fieldStatus){
  fieldStatus.hidden=!s;
  const line=s?'<span><i class="key-active" aria-hidden="true"></i> Ты: <b>'+buttonText(s.active)+'</b></span><span><i class="key-ball" aria-hidden="true"></i> '+buttonText(s.ball)+'</span>'+(s.target?'<span><i class="key-target" aria-hidden="true"></i> Пас: <b>'+buttonText(s.target)+'</b></span>':s.opened?'<span class="key-opened">Открылся: <b>'+buttonText(s.opened)+'</b></span>':''):'';
  if(fieldStatus.innerHTML!==line)fieldStatus.innerHTML=line;
 }
 syncSeriesStage(R.host,g,R.manual||R.review,opts.presentation?.reduce||opts.presentation?.lite,opts.presentation);
 if(R.manual){P.innerHTML='<div class="turn-info"><strong>Меню матча</strong><small>Можно оставить матч на паузе и продолжить с этого места.</small></div><div class="turn-buttons">'+button('menu','Вернуться к игре','primary')+button('pause','Сохранить и выйти')+button('confirmLeave','Отменить матч')+'</div>'+(opts.setPresentation?'<div class="turn-choicebar"><button class="turn-pick" data-turn="matchContrast" aria-pressed="'+(opts.presentation?.contrast===true)+'">Контрастное поле: '+(opts.presentation?.contrast?'вкл.':'выкл.')+'</button><button class="turn-pick" data-turn="matchWeather" aria-pressed="'+(opts.presentation?.weatherFX!==false)+'">Эффекты погоды: '+(opts.presentation?.weatherFX!==false?'вкл.':'выкл.')+'</button></div>':'');return}
 if(R.review){
  const v=R.review,ended=v.fx.elapsed>=v.fx.duration,frame=Math.round(24*v.fx.elapsed/v.fx.duration);
  const controls=v.slow?'<div class="turn-buttons turn-review-controls">'+
   (!ended?button('reviewToggle',v.paused?'Воспроизвести':'Пауза','turn-pick'):'')+
   (v.paused&&!ended?button('reviewStep','Следующий кадр','turn-pick'):'')+
   (v.highlight?button('reviewHighlight',v.highlight.label,'turn-pick'):'')+
   button('reviewRestart','С начала','turn-pick')+
   (reviewCanClose(v)?'<button data-turn="reviewClose" class="turn-pick" aria-pressed="'+(v.close===true)+'">'+(v.close?'Обычный ракурс':'Крупный план')+'</button>':'')+'</div>':'';
  const mark=v.slow&&v.paused?' · кадр '+frame+'/24':'';
  const range=v.slow?'<label class="turn-review-range"><span class="yard-reader">Кадр повтора</span><input type="range" id="turn-review-frame" min="0" max="24" step="1" value="'+frame+'" aria-valuetext="Кадр '+frame+' из 24"></label>':'';
  P.innerHTML=actionScore(g,clock)+'<div class="turn-info" role="status"><strong id="turn-review-heading">Повтор прошлого хода'+mark+'</strong><small id="turn-review-caption">'+buttonText(reviewCaption(v,m.players))+'</small></div>'+range+controls+button('reviewStop','Вернуться к текущему ходу','turn-pick primary');
  return;
 }
 if(g.phase==='choose'){
  if(g.restart?.kind==='pen'){R.picker=false;R.nearby=null;R.profile=false}
  const act=T.opts(g), attacking=o.team===0,r=attacking?T.availableReceiver(g):null, b=r?F.get(m,r.id):null;
  const desc=g.restart?g.restart.message+'. '+(g.restart.kind==='pen'?'Выбери направление.':attacking?'Выбери адресата и способ розыгрыша.':['corner','throwin','goalkick'].includes(g.restart.kind)?'Выбери, какую зону прикрыть.':'Возобнови игру.'): attacking?'Коснись поля для выбора точки или партнёра.':'Мяч у '+o.name+' · коснись своего игрока для смены.';
  const pk=(p,o,text,attrs='')=>'<button class="pass-target '+(o?'chosen':'')+'" data-turn="target:'+p.id+'" aria-pressed="'+(o?'true':'false')+'" '+attrs+'><span class="shirt">'+p.number+'</span><span class="pass-name">'+p.name+'<small>'+({GK:'ВР',DF:'ЗЩ',MF:'ПЗ',FW:'НП'}[p.role])+' · '+text+'</small></span></button>';
  R.targetOrder=currentPassOrder(g,R.targetOrder);
  const goalOrder=goalOrderAvailable(g);
  const targets=attacking?T.receiverChoices(g,R.nearby,R.openTargets&&!R.nearby,R.nearby?'distance':R.targetOrder):[];
  const alternative=attacking&&R.picker?blockedPassAlternative(g,R.nearby):null;
  R.alternativeTarget=alternative?.id??null;
  R.readDemoTarget=!R.picker&&attacking?readDemoAlternative(g)?.id??null:null;
  const openProgress=R.picker&&attacking?opts.districtOpenProgress?.(g):null;
  const openMembers=openProgress&&openProgress.length<2?opts.districtOpenMembers?.(g):null;
  const passTargets=orderDistrictReceivers(alternative?[...targets,alternative]:targets,openProgress,openMembers,a,R.targetOrder,R.nearby);
  const list=attacking?passTargets.map(z=>{
   const p=F.get(m,z.id),best=z.best;
   return pk(p,b?.id===p.id,(alternative===z?'Другой адресат · ':'')+Math.round(z.metres)+' м · '+((best?.offside||best?.returnFlag)?'офсайд при приёме':best?best.label+' '+Math.round(best.p*100)+'%'+((best.blocks??z.route)>0?' · линия перекрыта':''):z.reason==='energy'?'мало энергии':'слишком далеко')+(goalOrder&&R.targetOrder==='goal'&&z.goalMetres!==null&&z.goalMetres!==undefined?' · '+Math.ceil(z.goalMetres)+' м до ворот':'')+districtReceiverNote(openProgress,a,p,openMembers,best),best?'':'disabled');
  }).join(''):defendingPlayers(g,R.nearby).map(p=>pk(p,p.id===a.id,Math.round(F.dist(p,o))+' м до мяча · отбор '+Math.round(F.skill(p,'tackle',m.weather,p.spent)))).join('');
  const targetFilters=attacking&&!R.nearby?'<div class="turn-target-filters'+(goalOrder?' turn-target-goal-order':'')+'" role="group" aria-label="Фильтр адресатов"><button data-turn="targetFilter:all" aria-pressed="'+!R.openTargets+'">Все</button><button data-turn="targetFilter:open" aria-pressed="'+R.openTargets+'">Свободная линия</button><button data-turn="targetOrder:chance" aria-pressed="'+(R.targetOrder==='chance')+'">Выше шанс</button>'+(goalOrder?'<button data-turn="targetOrder:goal" aria-pressed="'+(R.targetOrder==='goal')+'">К воротам</button>':'')+'</div>':'';

  const fatigue=Math.round(a.energy-a.spent),sig={GK:'Руки титана · сейвы',DF:'Стальной заслон · отбор',MF:'Пас вразрез · комбинация',FW:'Удар дракона / Призрачная обводка'}[a.role];
  const fmtEnergy=n=>Number(n.toFixed(2)).toLocaleString('ru-RU',{maximumFractionDigits:2});
  const learned=R.profile?T.learnedAvailability(g,act):[];
  const status=learned.length?'<ul class="turn-abilities">'+learned.map(x=>'<li><b>'+x.name+'</b><small>'+(x.ready?'Готов · −'+fmtEnergy(x.cost)+' энергии':x.need)+'</small></li>').join('')+'</ul>':'';
  const goalMood=R.profile?Presentation.goalChanges(a.goalMind):[];
  const goalNote=goalMood.length?'<small class="turn-goal-mood"><b>После первого гола:</b> '+goalMood.map(x=>x.name.toLowerCase()+' '+x.text).join(' · ')+'</small>':'';
  const mindTags=R.profile?F.playingStates(a,m.weather,a.spent).map(x=>'<small class="turn-condition"><b>'+x.label+':</b> '+x.reason+'</small>').join(''):'';
  const profile=R.profile?'<div class="turn-profile"><div>'+Manga.face(a,'home')+'</div><div><b>'+a.name+'</b><small>'+a.trait+' · форма '+Math.round(a.form*100)+'% · энергия '+fatigue+'</small><small>Пас '+Math.round(F.skill(a,'pass',m.weather,a.spent))+' · отбор '+Math.round(F.skill(a,'tackle',m.weather,a.spent))+' · удар '+Math.round(F.skill(a,'shot',m.weather,a.spent))+'</small><small>'+sig+'</small>'+kickoffWeatherNote(a,m.weather)+goalNote+mindTags+status+'</div></div>':'';
  const energyLabel=x=>{const c=T.actionEnergy(g,x);return c.recovery?' · +'+fmtEnergy(c.recovery)+' энергии': ' · −'+fmtEnergy(c.actor)+(c.partner===null?'':' / −'+fmtEnergy(c.partner))+' энергии'};
   const combo=act.find(x=>x.id==='resonance'&&x.to===g.target);
  const pairStatus=b&&g.target===b.id&&a.role!=='GK'&&b.role!=='GK'?pairStatusText(r.chemistry,combo):null;
  const pairHint=pairStatus?'<p class="pair-hint"><b>'+buttonText(pairStatus.label)+'</b> · '+buttonText(pairStatus.detail)+'</p>':'';
 const guide=T.passingGuide(g),receive=passReceiveGuide(g,R.targetOrder,R.openTargets),lane=T.directPassLane(g),gust=T.windPreview(g,act),fog=T.fogView(g);
 const pad=!g.restart&&!R.picker&&R.movePad?'<div class="turn-dpad" role="group" aria-label="Подвинуть точку движения">'+[['up','↑','Вверх'],['left','←','Влево'],['down','↓','Вниз'],['right','→','Вправо']].map(([key,arrow,name])=>button('nudge:'+key,arrow,'turn-pick',false,name)).join('')+'</div>':'';
 const gear=g.plan&&!g.restart?bootStrideText(g,a):'';
 const movement=g.plan&&!g.restart?'<p class="pass-route-hint">Точка движения: '+Math.round(Math.hypot(g.plan.x-a.x,g.plan.y-a.y)*10)/10+' м. Игрок ещё не двинулся.'+(gear?' <small>'+buttonText(gear)+'</small>':'')+'</p>':'';
 const anchor=T.anchorPreview(g,act);
 const retreat=act.find(x=>x.id==='retreat'&&!x.tired);
 const shadow=act.find(x=>x.id==='shadow'&&!x.tired);
 const rhythmTwo=g.rhythmTwoRules===1&&a.rhythmTwo;
 const rhythm=attacking&&a.rhythmMove&&g.cleanPassRun>0&&!g.restart&&!R.picker?'<p class="pass-route-hint">Ритм'+(rhythmTwo?' I/II':' I')+' · точные пасы '+Math.min(2,g.cleanPassRun)+'/2'+(g.cleanPassRun===2?(act.some(o=>(o.rhythmBonus||o.pressureRhythmBonus)&&!o.tired)?' · удержание усилено':(rhythmTwo?' · сейчас без усиления':' · нужна свободная позиция')):'')+'.</p>':'';
 const shots=R.picker?[]:act.filter(o=>!o.tired&&o.parts&&['shot','header','phoenix','free-near','free-far'].includes(o.id));
 const shotId=R.shotGuide?.serial===g.serial?R.shotGuide.id:null;
 const shot=shots.some(o=>o.id===shotId)?T.shotLane(g,shotId,act):null;
 const aimMode=shots.some(x=>x.id==='shot')?T.shotAimValue(g):null;
 const aimedLabel=Object.hasOwn(shotAngleWords,aimMode)?shotAngleWords[aimMode]:null;
 const shotNames={shot:aimMode?[aimedLabel??'Прицел',aimedLabel?'Изменить прицел: '+aimedLabel.toLowerCase():'Выбрать угол удара']:['Линия','Линия удара'], 'free-near':['Ближний','Линия: ближний угол'], 'free-far':['Дальний','Линия: дальний угол'], header:['Головой','Линия удара головой'], phoenix:['Феникс','Линия «Феникса»']};
 const shotButtons=shots.length?'<div class="match-aims" role="group" aria-label="Линия удара на поле">'+shots.map(o=>{
  const [short,name]=shotNames[o.id];return '<button class="turn-pick" data-turn="shotLane:'+o.id+'" aria-label="'+name+'" title="'+name+'" aria-pressed="'+(o.id===shotId)+'">'+matchIcon('shot')+'<span>'+short+'</span></button>';
 }).join('')+'</div>':'';
 const shotAimButtons=!R.moreActions&&aimMode&&shotId==='shot'?shotAimPanel(g,act):'';
 const shotHint=shot?'<span class="match-aim-result" role="status">Гол '+Math.round(shot.chance*100)+'% · '+(shot.blockers.length?'защитников на линии: '+shot.blockers.length:'линия свободна')+'</span>':'';

 const moveChoices=T.movementAlternatives(g,act);
 const moveLegend=moveChoices.length?'<p class="turn-move-preview">Разметка поля: '+moveChoices.map(x=>
  '<span><b aria-hidden="true">'+(x.id==='rocket'?'□':'◇')+'</b> '+buttonText(x.label)+' +'+Math.round(x.extra*10)/10+' м</span>').join('')+'</p>':'';

 const preferred=attacking&&g.target?recommendedPass(g,g.target,R.openTargets,R.targetOrder):null;
 const picked=preferred&&act.find(x=>x.id===preferred.id&&x.to===g.target&&!x.tired);
 const defenderForecast=!R.picker&&!attacking?T.defendingShotChoices(g,act):null;
 let [quick,more]=splitQuickActions(act,picked,m.storyFixture==='street'&&attacking&&!g.restart,!!defenderForecast);
 const advancePass=more.find(x=>x.id==='through'&&derbyTradeoff(g,x));
 if(advancePass&&!quick.some(x=>x.id==='shot'||x.id==='header')){
  const replace=quick.length===4?quick.findIndex(x=>!['run','hold','pass','through'].includes(x.id)&&x!==picked):-1;
  if(quick.length<4||replace>=0){
   const former=replace>=0?quick[replace]:null;
   quick=replace>=0?quick.map((x,i)=>i===replace?advancePass:x):[...quick,advancePass];
   more=more.filter(x=>x!==advancePass);if(former)more.unshift(former);
  }
 }
 if(!more.length)R.moreActions=false;
 const paging=pageOptions(more,R.morePage);
 R.morePages=paging.total;R.morePage=R.moreActions?paging.page:0;
 const variants=R.moreActions&&!R.picker;
 const aimedStrike=shotAimButtons?act.find(x=>x.id==='shot'&&!x.tired):null;
 R.visibleMoves=aimedStrike?[aimedStrike]:variants?paging.moves:quick;
 const firstPass=!R.picker&&!variants?yardKickoffGuide(g,R.visibleMoves):null;
 const command=(x,i)=>{
  const receiver=x.to?F.get(m,x.to):null,outlet=x.clearTo?F.get(m,x.clearTo):null;
  const [icon,short]=movementCaption(x,g.plan)??quickText[x.id]??[receiver?'pass':x.super?'aim':x.dst?'move':x.parts?'shot':'hold',x.label];
  const chance=(x.offside||x.returnFlag)?'ОФС':(x.id==='anchor'||x.id==='lane-read')?'Позиция':x.p===1?'✓':Math.round(x.p*100)+'%';
  const full=x.label+(receiver?' → '+receiver.name:outlet?' → '+outlet.name:x.laneTarget?' · линия к '+F.get(m,x.laneTarget).name:'')+(x.d?' · '+Math.round(x.d)+' м':'')+
   (x.tired?' · мало энергии':energyLabel(x))+(x.yardHoldOutlet&&F.get(m,x.yardHoldOutlet)?' · '+F.get(m,x.yardHoldOutlet).name+' может открыться под пас':'')+(x.patternPenalty?' · соперник прочитал два последних паса · −'+Math.round(x.patternPenalty*100)+' п. п.':'')+(x.patternBypass?' · в свободную зону мимо защитника · +'+Math.round(x.patternBypass*100)+' п. п.':'')+(x.foulOnMiss?' · фол '+Math.round((1-x.p)*x.foulOnMiss*100)+'%':'')+
   (x.rhythmBonus?' · Ритм I':'')+(x.linkRhythmBonus?' · Ритм III':'')+(x.pressureRhythmBonus?' · Ритм II':'')+(x.yardFinishBonus?' · Удар после связки':'')+(x.willBonus?' · Воля I':'')+(x.linkWillBonus?' · Воля III':'')+(x.pressureWillBonus?' · Воля II':'')+(x.experienceBonus?' · Опыт I':'')+(x.linkExperienceBonus?' · Опыт III':'')+(x.pressureExperienceBonus?' · Опыт II':'')+(x.balanceBonus?' · Баланс I':'')+(x.pressureBalanceBonus?' · Баланс II':'')+(x.linkFocusBonus?' · Фокус III':'')+(x.pressureFocusBonus?' · Фокус II':'')+(chance==='ОФС'?' · офсайд':chance==='Позиция'?'':' · шанс '+Math.round(x.p*100)+'%');
  const forecast=defenderForecast?.choices.find(q=>q.id===x.id);
  const defensiveNote=defensiveTradeText(g,forecast,x);
  const label=buttonText(full+(defensiveNote?' · Гол соперника: '+Math.round(forecast.chance*100)+'%':'')),candidate=x.to&&!passKeyReady(g,x)?'':quickShortcut(x);
  const shortcut=!R.moreActions&&candidate&&!R.visibleMoves.slice(0,i).some(o=>quickShortcut(o)===candidate)?candidate:'';
  const trade=!variants?(derbyTradeoff(g,x)??(defensiveNote?{title:short,note:defensiveNote}:null)):null;
  const word=trade?.title??(R.moreActions?x.label:compactShotTitle(x)??compactPassTitle(x,receiver,short));
  const visibleWord=m.storyFixture==='yard-duo'&&!variants?duoControlWord(x.id,word,receiver):word;
  return '<button class="turn-opt match-command'+(trade?' match-tradeoff':'')+((!trade&&(picked?x===picked:i===0))?' primary':'')+(x.super?' special':'')+'" data-turn="play:'+g.serial+':'+x.id+':'+(x.to||'')+'" title="'+label+(shortcut?' · '+(shortcut==='Space'?'Пробел':shortcut):'')+'" aria-label="'+label+'"'+(shortcut?' aria-keyshortcuts="'+shortcut+'"':'')+(x.tired?' disabled':'')+'><span class="match-command-icon">'+matchIcon(icon)+'<b>'+chance+'</b></span><span class="match-command-word">'+buttonText(visibleWord)+(trade?'<small class="match-tradeoff-note">'+buttonText(trade.note)+'</small>':'')+'</span></button>';
 };
 const pickText=attacking?(g.restart?.kind==='throwin'?'Кому вбросить':'Кому пасовать'):'Кем защищаться';
 const mini=(key,icon,label,extra='')=>'<button class="turn-pick match-icon-button" data-turn="'+key+'" title="'+label+'" aria-label="'+label+'" '+extra+'>'+matchIcon(icon)+'</button>';
 const targetClass='turn-target-mini'+(guide?.offside?' pass-offside':'');
 const illegal=offsideLabel(guide,b);
 const targetText=b?(g.target?'Пас':'Цель')+' → №'+b.number+' '+buttonText(b.name)+(illegal?' · '+illegal:''):'';
 const nearest=!R.picker&&!attacking?nearestDefender(g):null;
 const defenceHint=nearest?'<button type="button" class="turn-target-mini match-clear-target match-nearest" data-turn="target:'+buttonText(nearest.id)+'" aria-label="Выбрать ближайшего: '+buttonText(nearest.name)+'" title="Выбрать ближайшего к мячу"><span>Ближе: №'+nearest.number+' · '+Math.round(F.dist(nearest,o))+' м</span></button>':'';
 const nearText=!b?defenceHint:g.target&&!R.picker?'<button type="button" class="'+targetClass+' match-clear-target" data-turn="clearTarget" aria-label="Снять выбор адресата: '+buttonText(b.name)+'" title="Снять выбор адресата"><span>'+targetText+'</span><b aria-hidden="true">×</b></button>':'<span class="'+targetClass+'">'+targetText+'</span>';
 const planned=plannedMoveText(g,act);
 const distLabel=planned?'<div class="turn-move-status"><span class="turn-distance" role="status">'+buttonText(planned)+'</span>'+mini('clearPlan','close','Снять точку движения')+'</div>':'';
 const extraToggle=variants||g.restart?.kind==='pen'?'':mini('analysis','analysis',R.analysis?'Скрыть подробности':'Подробности хода','aria-controls="turn-analysis" aria-expanded="'+R.analysis+'"');
 const nextPage=variants&&paging.total>1?mini('morePage','next','Другие действия: стр. '+(paging.page+1)+'/'+paging.total+'. Следующая страница','aria-controls="match-command-list"'):'';
 const energyMark='<span class="match-energy-mini" aria-label="Энергия '+fatigue+'" title="Энергия '+fatigue+'"><span aria-hidden="true">ϟ</span> '+fatigue+'</span>';
 const autoCover=!attacking&&g.autoDefender?.id===a.id&&g.autoDefender.serial===g.serial;
 const coverLabel=g.autoDefender?.afterLoss?'Подстраховка после потери мяча':'Подстраховка после перехвата';
 const toolbar='<div class="match-control-row"><div class="match-player"><div class="match-player-line"><strong'+(autoCover?' title="'+coverLabel+'" aria-label="'+buttonText(a.name)+' · '+coverLabel.toLowerCase()+'"':'')+'>№'+a.number+' '+buttonText(a.name)+'</strong>'+energyMark+'</div>'+nearText+'</div><div class="match-pills">'+
  (g.restart?.kind==='pen'?'':mini('picker',R.picker?'back':'people',R.picker?'Назад к ходу':pickText,'aria-expanded="'+R.picker+'"'))+
  (g.restart||R.picker||variants?'':mini('movePad','arrows',R.movePad?'Скрыть стрелки':'Стрелки движения','aria-controls="turn-direction" aria-expanded="'+R.movePad+'"'))+
  (!R.picker&&more.length?mini('moreActions',R.moreActions?'back':'more',R.moreActions?'Основные действия':'Другие действия','aria-expanded="'+R.moreActions+'"'):'')+
  (nextPage?'<span class="match-page-label" aria-hidden="true">'+(paging.page+1)+'/'+paging.total+'</span>':'')+nextPage+extraToggle+'</div></div>';
 const directions=(!g.restart&&!R.picker&&!variants)?'<div id="turn-direction" class="match-direction"'+(R.movePad||g.plan?'':' hidden')+'>'+pad+distLabel+'</div>':'';
 const restartAims=!variants&&g.restart?.kind==='free'&&shots.length;
 const ballShift=lane?.ballRoute?Number(Math.abs(lane.ballRoute.landing.x-lane.ballRoute.ordinary.x).toFixed(1)):0;
 const ballHint=ballShift&&!R.picker?'<p class="pass-route-hint">Пас на ход: с этим мячом точка приёма сдвинута на '+
  ballShift.toLocaleString('ru-RU')+' м '+((lane.ballRoute.key??g.yardBall)==='buy'?'дальше':'ближе')+'. Поперечная отметка показывает обычный мяч.</p>':'';

 const readCue=!R.picker&&lane?.read?readLaneCue(g,lane,act):'';
 const yardCue=aimedStrike?'':defenderForecast&&!variants?'Соперник может пробить. Шанс гола зависит от твоей позиции.':firstPass?'Выбери, что важнее: сохранить мяч, продвинуться или сыграть на партнёра. Соперник ответит только после твоего действия.':!R.picker?yardMatchCue(g,R.visibleMoves,act,variants):'';
 const distance=!R.picker&&!variants&&m.storyFixture==='street'?T.attackDistance(g):null;
 const distanceHint=distance?'<p class="district-shot-range" aria-label="До ворот '+Math.ceil(distance.metres)+' м. Для удара нужно приблизиться на '+Math.ceil(distance.needed)+' м">До ворот <b>'+Math.ceil(distance.metres)+' м</b> · для удара ещё '+Math.ceil(distance.needed)+' м</p>':'';

 const cityDebutCue=m.storyCity&&cityTask&&!R.picker?
   cityTask.done?'Зачёт дебюта: выполнено':cityTask.off?'Цель можно выполнить в следующем матче':'Цель дебюта: '+cityTask.label:null;
 const personal=opts.yardRoleProgress?.(g);
 const districtCue=opts.districtObjective?.(g)??(!R.picker&&!aimedStrike?opts.networkObjective?.(g):null)??cityDebutCue??(personal&&!yardCue&&!aimedStrike&&!R.picker&&!personal.done&&personal.known?'Задача дерби: '+personal.label.toLowerCase():null);
 const scoutHint=districtCue&&opts.districtPassPending?.(g)&&!R.picker?
   (attacking?(a.id==='P09'?'Выбери партнёра и отдай пас.':'Отдай мяч №9: следующий точный пас должен сделать он.'):'Сначала верни мяч команде.'):'';
 const captainSupport=!R.picker&&!aimedStrike?T.yardCaptainSupport(g):null;
 const captainEffect=captainSupport?'<p class="yard-captain-effect"><b>'+buttonText(captainSupport.name)+' · +'+captainSupport.bonus+' '+({save:'к сейвам',tackle:'к отбору защитников',pass:'к пасу полузащиты и атаки'}[captainSupport.skill])+'</b><small>Ходов: '+captainSupport.remaining+'</small></p>':'';
 const yardStand=m.districtYardBoost===2&&!R.picker&&!aimedStrike?T.districtYardSupport(g):null;
 const crowdHold=yardStand?T.districtHoldComparison(g,act):null;
 const matchObjectives=(()=>{const q=opts.nationalObjective?.(g);return q?'<p class="yard-match-cue" data-national-task-progress><b>'+buttonText(q.label)+'</b> · '+q.count+'/'+q.needed+'</p>':'';})()+captainEffect+(yardStand?'<p class="yard-captain-effect"><b>Поддержка двора · +2 к контролю героя</b><small>'+
  (crowdHold?'Удержание: '+crowdHold.without+'% без поддержки → '+crowdHold.withSupport+'% сейчас · ':'')+'Ходов: '+yardStand.remaining+'</small></p>':'')+(districtCue?'<p class="district-live-cue" role="status">'+buttonText(districtCue)+(scoutHint?' <small>'+buttonText(scoutHint)+'</small>':'')+'</p>':'')+
  (yardCue?'<p class="yard-match-cue" role="status">'+buttonText(yardCue)+'</p>':'');
 const quickDock=usesActionDock(R,g,variants,aimedStrike);
 const noteScroll=quickDock?P.querySelector('.match-action-details')?.scrollTop:0;
 P.innerHTML=(quickDock?'<div class="match-action-dock">':'')+actionScore(g,clock)+(R.playError?'<p role="alert">Ход не сохранился. Можно повторить действие.</p>':'')+restartDisplay(g.restart)+toolbar+directions+(restartAims?'<div class="match-restart-aims">'+shotButtons+'</div>':'')+
  '<div class="turn-live-actions">'+(R.picker?'<section class="turn-picker" aria-label="'+pickText+'"><h3>'+(R.nearby?'Игроки рядом':pickText)+'</h3>'+(R.nearby?'<p class="muted">'+(R.nearby.length===1?'Этому игроку сейчас нельзя отдать пас.'+(alternative?' Можешь выбрать другого здесь.':''):'Точки пересеклись. Выбери игрока по номеру и имени.')+'</p>':'')+targetFilters+'<div class="turn-player-grid">'+(list||'<p class="muted">Открытых адресатов нет. Посмотри все варианты.</p>')+'</div>'+(R.nearby?button('allTargets','Показать всех','quiet'):'')+'</section>': aimedStrike?derbyAimDock(shotAimButtons,command(aimedStrike,0),shotHint,R.aimError):'<div id="match-command-list" class="turn-buttons match-command-grid'+(R.moreActions?' match-variants':'')+'">'+
   R.visibleMoves.map(command).join('')+'</div>')+'</div>'+(quickDock?'</div><div class="match-action-details" role="region" aria-label="Подсказки к ходу" tabindex="0">':'')+(!R.picker&&!variants&&!aimedStrike?duoMatchNote(g,attacking,defenderForecast,act):'')+matchObjectives+readCue+(!R.picker&&!aimedStrike?yardRoleCallout(g,personal,R.previousReplay)+readPassExtras(g)+outletDemoExtras(g)+cityAttackTrialTools(g):'')+
  (!aimedStrike&&!variants&&!restartAims&&shotButtons?'<div class="match-aim-strip">'+shotButtons+'</div>':'')+(aimedStrike?'':shotHint)+distanceHint+(!R.picker&&!variants&&!aimedStrike?cityApproachFollowup(g)+cityAttackCue(g,act):'')+
  (g.restart||R.picker||R.moreActions||aimedStrike?'':'<p class="match-keys" aria-label="Горячие клавиши"><kbd>Q</kbd> '+(attacking?'адресат':'защитник')+(quick.some(x=>quickShortcut(x)==='E')?' · <kbd>E</kbd> '+(quick.some(x=>passKeyReady(g,x))?'пас':'выбрать адресата'):'')+(quick.some(x=>quickShortcut(x)==='R')?' · <kbd>R</kbd> удар':'')+(g.plan?' · <kbd>Пробел</kbd> движение':'')+'</p>')+

  '<div id="turn-analysis" class="turn-extras" tabindex="-1" aria-label="Подробности хода"'+(R.analysis&&!variants?'':' hidden')+'><p class="turn-context-hint">'+(R.hint||desc)+'</p>'+(g.restart?.kind==='pen'?'':'<div class="turn-choicebar turn-tools">'+button('profile',R.profile?'Скрыть карточку':'Карточка игрока','turn-pick')+'</div>')+movement+moveLegend+(retreat&&!R.picker?'<p class="turn-move-preview">□ Голубая линия: отход на '+Math.round(retreat.d*10)/10+' м к своим воротам.</p>':'')+(shadow&&!R.picker?'<p class="turn-move-preview">○ Зелёная линия: сопровождение, позиция со стороны ворот.</p>':'')+rhythm+(anchor&&!R.picker?'<p class="turn-move-preview anchor-preview"><span><b aria-hidden="true">△</b> Якорь I: позиция в '+Math.round(anchor.metres*10)/10+' м. Не отбирает мяч сразу.</span></p>':'')+(lane&&!lane.offside&&lane.blockers.length?'<p class="pass-route-hint">Прямую линию закрывают: <b>'+lane.blockers.map(x=>buttonText(x.name)).join(', ')+'</b>. Можно выбрать другой пас.</p>':'')+ballHint+(receive?'<p class="pass-route-hint">Пас на ход: пунктир отмечает точку приёма в '+Math.round(receive.metres)+' м впереди.</p>':'')+(act.some(x=>x.id==='header')?'<p class="pair-hint"><b>Мяч после навеса:</b> можно пробить головой этим ходом.</p>':'')+(gust&&!R.picker?'<p class="pass-route-hint">Ветер: ромб показывает, где принять верховой пас. Снос '+Number(gust.metres.toFixed(1)).toLocaleString('ru-RU')+' м.</p>':'')+(fog&&!R.picker?'<p class="pass-route-hint">Туман: пунктирный круг показывает '+fog.passRange+' м. '+(fog.outside?'Адресат дальше круга, пас менее точен. ':'За кругом пас менее точен. ')+'Удары сложнее с расстояния больше '+fog.shotRange+' м.</p>':'')+pairHint+profile+(g.restart?.kind==='pen'?'':'<button class="turn-pick turn-odds-toggle" data-turn="odds" aria-expanded="'+(R.odds===true)+'">'+(R.odds?'Скрыть объяснение':'Из чего складывается шанс?')+'</button>'+(R.odds?oddsPanel(g,act):''))+'</div>'+(quickDock?'</div>':'');
 if(noteScroll){const notes=P.querySelector('.match-action-details');if(notes)notes.scrollTop=noteScroll;}

 }else if(g.phase==='show'){
  P.innerHTML='<div class="turn-info"><strong>Розыгрыш · ход '+g.round+'</strong><small>Сначала твоё действие, затем ответ соперника. Следующий ход ждёт выбора.</small></div>';
 }else if(g.phase==='storm'){
  P.innerHTML=actionScore(g,clock)+(R.breakError?'<p role="alert">Не удалось сохранить. Матч остаётся на паузе.</p>':'')+'<div class="turn-whistle" role="status">Матч остановлен из-за грозы</div><div class="turn-info"><strong>Судья ждёт, пока гроза отойдёт</strong><small>Счёт и позиции сохраняются. Продолжение не тратит ход или энергию.</small></div>'+button('resumeStorm','Дождаться свистка','primary');
 }else if(g.phase==='extraStart'){
  P.innerHTML=(R.breakError?'<p role="alert">Не удалось сохранить. Дополнительное время не началось.</p>':'')+'<div class="turn-whistle">Дополнительное время</div><div class="turn-info"><strong>Ничья после 90 минут</strong><small>Два тайма по 15 минут. Если снова ничья, исход решит серия пенальти.</small></div>'+button('half','Начать дополнительное время','primary');
 }else if(g.phase==='shoot'){
  P.innerHTML=seriesPanel(g,R.seriesPicker,R.seriesError);
 }else if(g.phase==='half'){
  const starting=m.players.filter(p=>p.team===0&&!p.sentOff),out=starting.find(p=>p.id===R.subOut);
  const choices=out?Squad.changes(g,out.id).slice().sort((a,b)=>
   (T.halftimeRoleSkill(g,b,out.role,true)?.value??0)-(T.halftimeRoleSkill(g,a,out.role,true)?.value??0)||
   T.halftimeFitness(g,b).now-T.halftimeFitness(g,a).now):[], nm={GK:'ВР',DF:'ЗЩ',MF:'ПЗ',FW:'НП'};
  const show=!g.short&&!g.extra&&Array.isArray(m.subs);
  const candidates=show&&m.subs.length<3?starting.filter(p=>Squad.changes(g,p.id).length).map(p=>({p,...T.halftimeFitness(g,p)})).sort((a,b)=>a.priority-b.priority||a.after-b.after):[];
  const energyLine=(now,after)=>Math.round(now)+'%'+(Math.round(after)!==Math.round(now)?' → '+Math.round(after)+'%':'');
  const roleSkill=(p,fresh)=>{const v=T.halftimeRoleSkill(g,p,out?.role,fresh);
   return v?' · '+({save:'сейв',tackle:'отбор',pass:'пас',shot:'удар'})[v.key]+' после перерыва '+Math.round(v.value):'';};
  const players=out?choices.map(p=>button('subin:'+out.id+':'+p.id,buttonText(p.name)+'<small>Энергия '+Math.round(T.halftimeFitness(g,p).now)+'%'+roleSkill(p,true)+'</small>'+kickoffWeatherNote(p,m.weather),'pass-target')).join(''):
   candidates.map(({p,now,after,priority})=>button('subout:'+p.id,buttonText(p.name)+'<small>'+nm[p.role]+' · '+energyLine(now,after)+(priority<2?' · '+(priority===0?'Повреждение':'Мало энергии'):'')+'</small>','pass-target'+(priority<2?' half-priority':''))).join('');
  const options=show&&m.subs.length<3?'<section class="turn-picker"><h3 tabindex="-1">'+(out?'Кто выйдет вместо '+buttonText(out.name):'Кого заменить?')+'</h3>'+
   (out?'<p class="half-fit-note">Если оставить на поле: '+energyLine(T.halftimeFitness(g,out).now,T.halftimeFitness(g,out).after)+roleSkill(out,false)+kickoffWeatherNote(out,m.weather)+'</p>':candidates.length?'<p class="half-fit-note">Слева энергия сейчас, справа после отдыха.</p>':'<p class="half-fit-note">Нет подходящих запасных на эти позиции.</p>')+
   '<div class="turn-player-grid">'+players+'</div>'+(out?button('subback','Назад к составу','quiet'):'')+'</section>':'';
  const cur=Tactics.read(m.playStyle);
  const districtBreak=Tactics.districtBreak(g),networkBreak=Tactics.networkBreak(g);
  const coach=m.worldCoach&&Tactics.valid(m.worldCoach.from)?
   '<p class="muted">Задача играющего тренера: смени тактику и '+(m.score[0]>m.score[1]?'сохрани лидерство':'улучши разницу голов')+'.</p>':'';
  const shape=Squad.halfShapeOptions(g);
  const shapeChoice=shape?.candidates.length?'<details class="match-tactics half-shape"'+(shape.selected?' open':'')+'><summary>Схема: '+Squad.form[shape.from].name+' → '+Squad.form[shape.to].name+'</summary>'+
   '<small>'+(shape.dest==='MF'?'Оттяни одного форварда в полузащиту.':'Подними одного полузащитника в атаку.')+' Игроки перестроятся после свистка.</small>'+
   '<div class="row">'+shape.candidates.map(p=>'<button data-turn="halfShape:'+p.id+'" aria-pressed="'+(p===shape.selected)+'">'+buttonText(p.name)+'</button>').join('')+
   (shape.selected?button('halfShape:keep','Оставить прежнюю схему','quiet'):'')+'</div></details>':'';
  const tactic=show||districtBreak||networkBreak?'<section class="match-tactics"><strong>Тактика второго тайма</strong>'+coach+'<small>'+cur.description+'</small><div class="row">'+
   (districtBreak??networkBreak??Object.keys(Tactics.plans)).map(k=>'<button data-turn="plan:'+k+'" aria-pressed="'+(Tactics.plans[k]===cur)+'">'+Tactics.plans[k].name+'</button>').join('')+'</div></section>':'';
  const saved=show&&m.subs.length?'<div class="turn-sub-log">'+m.subs.map(e=>'↑ '+e.in+' · ↓ '+e.out).join('<br>')+'</div>':'';
  const leader=show?Squad.matchCaptain(m):null,talk=g.captainTalk;
  const captain=leader?'<section class="match-tactics captain-talk"><strong>Капитан · '+leader.name+'</strong>'+(talk?'<small role="status" tabindex="-1">'+talk.name+' поддержал игроков на поле: мотивация +'+talk.mot+', стресс −'+talk.stress+'.</small>':'<small>Один разговор за матч; настрой меняется только у партнёров на поле.</small>'+button('rally','Поддержать команду','quiet'))+'</section>':'';
  const tabButton=(key,icon,label,enabled=true)=>'<button data-turn="halfView:'+key+'" class="turn-pick half-tab" aria-pressed="'+(R.halfView===key)+'" aria-label="'+label+'"'+(enabled?'':' disabled')+'>'+matchIcon(icon)+'<span>'+label+'</span></button>';
  const tools=show?'<nav class="half-tabs" aria-label="Подготовка второго тайма">'+tabButton('tactic','aim','Тактика')+tabButton('subs','people','Замены '+(3-m.subs.length))+tabButton('captain','hold','Капитан',!!leader)+'</nav>':districtBreak||networkBreak?'<nav class="half-tabs district-half-tab" aria-label="Подготовка второго тайма">'+tabButton('tactic','aim','Сменить тактику')+'</nav>':'';
  const content=R.halfView==='tactic'?tactic+shapeChoice:R.halfView==='subs'?saved+options:R.halfView==='captain'?captain:'';
  const networkCue=opts.networkObjective?.(g);
  P.innerHTML=(networkCue?'<p class="district-live-cue" role="status">'+buttonText(networkCue)+'</p>':'')+'<div class="half-dock">'+(R.breakError?'<p role="alert">Не удалось сохранить. Перерыв и состав не изменились; повтори действие.</p>':'')+'<div class="half-heading"><div class="turn-info"><strong>Перерыв</strong><small>'+(show||districtBreak||networkBreak?'Тактика: '+cur.name:'Команды меняются воротами.')+'</small></div>'+button('half',g.extra?'Второй дополнительный тайм':'Второй тайм','primary')+'</div>'+tools+readPassExtras(g)+'</div>'+
   (content?'<div class="half-options">'+content+'</div>':'<p class="half-rest">'+(!g.short&&!g.extra?'При выходе на поле игроки первого тайма восстановят до 15 энергии.':'После перерыва команды меняются воротами.')+'</p>');

 }else if(g.phase==='end'){
  if(!R.paid&&!R.resultError){
   const earned=opts.done(g);
   if(earned===null)R.resultError=true;
   else {R.paid=true;R.earned=earned;}
  }
  if(R.resultError){
   P.innerHTML='<div class="turn-info"><strong>Финальный свисток · '+m.score.join(' : ')+'</strong><p role="alert">Итог не сохранён. Награда, таблица и протокол ещё не обновились.</p></div>'+button('retryResult','Сохранить итог','primary');
   return;
  }
  const awards=m.xpAwards??[],ups=awards.filter(x=>x.after>x.before),unlocked=awards.reduce((n,x)=>n+Cinema.unlockedLabels(x).length,0);
  const xp=awards.length?'<details class="match-xp"><summary>Опыт получили '+awards.length+' игроков'+(ups.length?' · новый уровень у '+ups.length:'')+(unlocked?' · новых приёмов '+unlocked:'')+'</summary><ul>'+
   awards.map(x=>{const labels=Cinema.unlockedLabels(x);return '<li>'+buttonText(x.name)+' · +'+x.gain+' опыта'+(x.after>x.before?' · уровень '+x.before+' → '+x.after:'')+(labels.length?'<br><b>Открыто:</b> '+labels.map(buttonText).join(', '):'')+'</li>';}).join('')+'</ul></details>':'';
  const districtDone=districtFinishLabel(m)??yardFinishLabel(m),credit=opts.cityCredit?.(m),club=opts.worldClub?.(m);
  const yard=opts.yardRoleProgress?.(g);
  const yardDone=yard?.known?'<p class="turn-info"><strong>'+buttonText(yard.label)+'</strong><small>'+(yard.done?'Задача выполнена.':'В этом матче не получилось. Путь в Кубок открыт.')+'</small></p>':'';

  const clubNote=club?'<div class="turn-info"><strong>Открыты предложения второго клуба</strong><small>'+(club.shortfall>0?'До самого доступного предложения с резервом не хватает '+club.shortfall+' ◈.':'Можно сравнить предложения, не совершая покупку.')+'</small></div>':'';

  const cityNote=credit?'<p class="turn-info"><strong>'+(opts.heroAlias?'Тренер записал твой вклад':'Тренер записал вклад Алекса')+'</strong><small>'+buttonText(credit.label)+' · '+credit.count+'</small></p>':'';
  P.innerHTML='<div class="turn-info"><strong>'+(districtDone?.title??(opts.short?'Эпизод сыгран':'Финальный свисток'))+' · '+m.score.join(' : ')+(m.penalties?' · по пенальти '+m.penalties.join(' : '):'')+'</strong><small>'+(districtDone?districtDone.note:m.networkKey?'Результат записан в таблицу второго клуба. '+(R.earned?'В бюджет клуба: +'+R.earned+' ◈.':''):opts.short?''+(m.storyFixture?'Итог записан в путь команды. Таблица лиги не меняется.':'Учебный эпизод не влияет на таблицу.')+'':(m.communityKey?'Результат турнира Мии записан. ':m.worldKey?'Результат мирового финала записан. ':m.cupKey?'Результат записан в кубок. ':m.fixture?'Результат записан в сезон. ':'')+(R.earned?'Награда '+R.earned+' ◈. ':'')+(m.gateIncome?'Трибуны: +'+m.gateIncome+' ◈ из этой награды. ':'')+(m.intlSponsorPayout===100?'Спонсор: +100 ◈ из этой награды. ':m.intlSponsorPayout===0?'Спонсор не заплатил: матч проигран. ':'')+'Протокол: Сезон → История матчей.'+(m.discipline?.issued?.length?' Пропустят следующий официальный матч: '+m.discipline.issued.map(id=>F.get(m,id)?.name).filter(Boolean).join(', ')+'.':''))+'</small></div>'+yardDone+cityNote+clubNote+xp+(credit?button('leaveCity',opts.heroAlias?'К твоему зачёту':'К зачёту Алекса','primary'):'')+(club?button('leaveWorldClub','Сравнить вторые клубы','primary'):'')+button('leave',districtDone?districtDone.leave:m.networkKey?'Ко второму клубу':m.communityKey?'К турниру Мии':m.worldKey?'К итогу сезона':m.cupKey?'К сетке кубка':m.fixture?'К таблице':'В карьеру','primary');
 }
}
// A finger sliding across the pitch is not a request to change the current move.
function districtFinishLabel(match){
 const key=match.storyDistrictKey;
 if(/^D-G[1-3]$/.test(key??''))return {title:'Финальный свисток',note:'Счёт записан в таблицу группы Кубка районов.',leave:'К Кубку районов'};
 if(key==='D-SF'||key==='D-F')return {title:'Финальный свисток',note:'Счёт записан в результаты Кубка районов.',leave:'К итогам матча'};
 if(key==='D-TRY')return {title:'Просмотр завершён',note:'Результат городского просмотра записан.',leave:'К городскому клубу'};
 return null;
}
function yardFinishLabel(match){
 if(match.storyFixture==='yard-duo')return {title:'Свисток матча 2×2',note:'Счёт сохранён. От него зависит время на поле и кто сможет прийти на сбор.',leave:'К договорённости о поле'};
 if(match.storyFixture==='yard')return {title:'Финальный свисток дерби',note:'Счёт сохранён. Дальше решишь, как готовиться к Кубку районов.',leave:'К итогам дерби'};
 return null;
}
function pitchTapInput(){
 let tap=null;
 const within=e=>Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=(tap.touch?12:6);
 const start=e=>{tap=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'}:null;};
 const move=e=>{if(tap?.id===e.pointerId&&!within(e))tap=null;};
 const cancel=e=>{if(tap?.id===e.pointerId)tap=null;};
 const end=e=>{
  if(!tap||tap.id!==e.pointerId)return false;
  const ok=e.isPrimary&&e.button===0&&within(e);tap=null;return ok;
 };
 return {start,move,cancel,end};
}
function selectMatchTarget(id,reveal){
 const {g}=R;
 const at=attackingTurn(g),order=currentPassOrder(g,R.targetOrder),open=R.openTargets;
 const best=at?recommendedPass(g,id,open,order):null;
 if(at&&!best)return;
 if(T.target(g,id)){
  if(at)g.passKeyChoice={serial:g.serial,to:id};
  R.shotGuide=null;R.opts.store?.(g);R.hint='';R.picker=false;R.nearby=null;R.moreActions=false;ui();paint();
  if(R.panel.parentElement)R.panel.parentElement.scrollTop=0;
  const recommended=best?R.panel.querySelector('[data-turn="play:'+g.serial+':'+best.id+':'+id+'"]:not([disabled])'):null;
  const focus=recommended||R.panel.querySelector('[data-turn="picker"]');
  focus?.focus({preventScroll:true});
  // Picking on the pitch leaves that pitch at the same position on the screen.
  if(reveal)focus?.scrollIntoView?.({block:'nearest',inline:'nearest'});
 }
}
function aimingOnField(view){
 return view.shotGuide?.serial===view.g.serial&&view.shotGuide.id==='shot'&&!view.picker&&!view.moreActions;
}
function pointer(e){
 const details=R?activeMatchDetails(R.host):null;if(details){dismissMatchDetails(R.host);return;}
 if(R?.cameraOpen){R.cameraOpen=false;syncCameraControls();return;}
 if(!R||R.g.phase!=='choose'||R.manual||R.review)return;
 const rect=R.canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,p=projection(R.setting);
 const g=R.g,a=T.active(g),at=attackingTurn(g);
 if(R.shotGuide&&aimingOnField(R)){
  const aim=Pitch.goalAimHit(p,T.shotAimChoices(g),x,y,{touch:e.pointerType!=='mouse'});
  if(aim?.id)action('shotAim:'+aim.id);
  return;
 }
 const canPass=at?new Set(T.receiverChoices(g).filter(v=>v.best).map(v=>v.id)):null;
 const selectable=g.m.players.filter(b=>b.team===0&&b.id!==a.id&&!b.sentOff).map(b=>{const [x,y]=p.v(b.x,b.y);return {id:b.id,x,y,eligible:!canPass||canPass.has(b.id)}});
 const tap={touch:e.pointerType!=='mouse',scale:p.scale};
 const selection=(at?Pitch.passHit:Pitch.hit)(selectable,x,y,tap),pt=p.inverse(x,y);
 if(selection.kind==='empty'&&(pt.x<0||pt.x>105||pt.y<0||pt.y>68))return;
 if(selection.kind==='choice'){
  R.picker=true;R.nearby=selection.ids;R.hint='Рядом несколько игроков. Уточни выбор.';
 }else if(selection.kind==='direct'){
  selectMatchTarget(selection.ids[0],false);return;
 }else if(selection.kind==='blocked'){
  R.picker=true;R.nearby=selection.ids;R.hint='Этому игроку сейчас нельзя отдать пас. Выбери другого.';
 }else {R.nearby=null;R.hint='';if(T.plan(g,pt.x,pt.y))R.picker=false;R.opts.store?.(g);}
 R.moreActions=false;ui();paint();
 // Tapping the pitch is a return to the current decision, not to the
 // scroll position of a previously opened report or list.
 if(R.panel.parentElement)R.panel.parentElement.scrollTop=0;
 if(R.picker)R.panel.querySelector('.pass-target:not([disabled])')?.focus({preventScroll:true});
}
function showCinema(fx){
 if(R.opts.presentation?.lite||R.opts.presentation?.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches){fx.duration=.18;return;}
 const actor=F.get(R.m,fx.actor),receiver=F.get(R.m,fx.to),foe=F.get(R.m,fx.foe);
 const other=['split','resonance','spacepass','orbit'].includes(fx.move)&&receiver?receiver:foe;
 const shot=Cinema.describe(fx,actor,other);if(!shot)return;
 const c=byId('turn-cinema');
 c.className='cinema-card cinema-'+shot.skin;
 c.innerHTML=Cinema.frame(shot,Manga.face(actor,'home'),other?Manga.face(other,shot.teammate?'home':'away'):'')+button('skipCut','Пропустить заставку','quiet cinema-skip');
 c.hidden=false;
}
function resetTurnDock(view,focus=false){
 if(view?.g?.phase!=='choose'||view.manual||!view.panel?.parentElement)return false;
 view.panel.parentElement.scrollTop=0;
 if(focus)(view.panel.querySelector('#match-command-list button:not([disabled])')??view.panel).focus?.({preventScroll:true});
 return true;
}
function finishReplay(locked=false){
 if(!R||R.g.phase!=='show')return false;
 if(!locked&&R.opts.exclusive){const view=R,g=view.g;return view.opts.exclusive(()=>R===view&&R.g===g&&finishReplay(true));}
 cancelAnimationFrame(frameId);const view=R,g=view.g,live=view.liveReplay===g.fx;
 const moveFocus=view.commandFocus===true;view.commandFocus=false;
 const cheer=Pitch.crowdReaction({...g.fx,elapsed:g.fx.duration}),last=structuredClone(g.fx);
 if(!T.complete(g))return false;
 view.liveReplay=null;
 R.previousReplay=last;
 g.lastReplay=MatchSave.replayRecord(g,last);
 R.cheer=cheer?{side:cheer.side,until:(R.ambience??0)+1.4}:null;
 R.opts.store?.(g);byId('turn-cinema').hidden=true;ui();paint();syncAmbient();
 if(live)resetTurnDock(view,moveFocus);
 if(live&&g.phase==='end'&&g.m.storyFixture==='yard')Presentation.fullTimeSound(view.opts.presentation?.volume,
  ()=>R===view&&view.g===g&&g.phase==='end'&&view.paid===true&&!document.hidden);
 return true;
}
function replay(ts){
 if(!R||R.g.phase!=='show')return;const g=R.g;
 if(document.hidden){R.fxStamp=0;frameId=requestAnimationFrame(replay);return;}
 if(R.manual){R.fxStamp=ts;frameId=requestAnimationFrame(replay);return}
 const dt=R.fxStamp===0?0:Math.min(.06,(ts-R.fxStamp)/1000);R.fxStamp=ts;g.fx.elapsed+=dt;
 const view=R,audio=view.contactAudio;
 if(audio?.fx===g.fx)while(audio.rest.length&&g.fx.elapsed>=audio.rest[0].at){
  const beat=audio.rest.shift();
  const epoch=view.contactEpoch;
  if(!document.hidden)Presentation.play(beat.key,view.opts.presentation?.volume,()=>R===view&&R.g.fx===audio.fx&&R.contactEpoch===epoch&&!document.hidden);
 }
 paint();if(g.fx.elapsed>=g.fx.duration){finishReplay();return}frameId=requestAnimationFrame(replay)
}
function startReview(slow=false){
 if(!R||R.g.phase!=='choose'||R.manual||R.review||!R.previousReplay)return false;
 const pref=R.opts.presentation,brief=!!(pref?.reduce||pref?.lite||pref?.contrast||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
 const fx=structuredClone(R.previousReplay);fx.elapsed=0;fx.duration=slow?Math.max(3,fx.duration*3):brief?.18:Math.max(.9,fx.duration*1.55);
 R.review={fx,stamp:null,slow,brief,paused:slow,highlight:slow?Pitch.reviewHighlight(fx):null};stopAmbient();ui();paint();
 R.panel.querySelector(slow?'[data-turn="reviewStep"]':'[data-turn="reviewStop"]')?.focus({preventScroll:true});
 if(!slow)frameId=requestAnimationFrame(reviewFrame);
 return true;
}
function stopReview(){
 if(!R?.review)return false;
 const mode=R.review.slow?'reviewSlow':'reviewLast';
 cancelAnimationFrame(frameId);R.review=null;ui();paint();syncAmbient();
 const feed=byId('turn-feed'),trigger=feed?.querySelector('[data-turn="'+mode+'"]');
 const details=trigger?.closest?.('details');
 if(details)details.open=true;
 trigger?.focus({preventScroll:true});
 return true;
}
function reviewCanClose(v){
 return !!v?.fx?.motion?.actor||['goal','save','block','feint'].includes(v?.highlight?.key);
}
function reviewControl(value){
 const v=R?.review;
 if(!v?.slow)return false;
 let focus=value;
 if(value==='reviewClose'&&reviewCanClose(v)){v.close=!v.close;}
 else if(value==='reviewHighlight'&&v.highlight){v.fx.elapsed=v.highlight.elapsed;v.paused=true;if(reviewCanClose(v))v.close=true;}
 else if(value==='reviewRestart'){v.fx.elapsed=0;v.paused=true;focus='reviewStep';}
 else if(value==='reviewStep'&&v.paused&&v.fx.elapsed<v.fx.duration){
  const next=Math.min(24,Math.floor(24*v.fx.elapsed/v.fx.duration+1e-7)+1);
  v.fx.elapsed=next===24?v.fx.duration:v.fx.duration*next/24;
  if(next===24)focus='reviewRestart';
 }else if(value==='reviewToggle'&&v.fx.elapsed<v.fx.duration)v.paused=!v.paused;
 else return false;
 cancelAnimationFrame(frameId);v.stamp=null;ui();paint();
 R.panel.querySelector('[data-turn="'+focus+'"]')?.focus({preventScroll:true});
 if(!v.paused)frameId=requestAnimationFrame(reviewFrame);
 return true;
}
function reviewCaption(review,players){
 const frame=review?.slow&&review.paused&&players?.length?Pitch.replayFrame(review.fx):null;
 if(frame?.feint){
  const name=players.find(p=>p.id===frame.feint.id)?.name;
  if(name)return name+': '+(review.brief?'после финта мяч остался у него':frame.feint.stage==='sell'?'показывает ложное движение':'уходит в другую сторону, мяч остаётся у него')+'.';
 }
 const hit=frame?replayContact(frame,players):null;
 return hit?.text??'Повтор не меняет счёт, время и выбор игрока.';
}
function reviewRange(event){
 const el=event.target,v=R?.review;
 if(el?.id!=='turn-review-frame'||!v?.slow||!/^\d{1,2}$/.test(el.value))return false;
 const frame=Number(el.value);
 if(frame<0||frame>24)return false;
 cancelAnimationFrame(frameId);v.paused=true;v.stamp=null;v.fx.elapsed=v.fx.duration*frame/24;
 if(event.type==='change'){
  ui();R.panel.querySelector('#turn-review-frame')?.focus({preventScroll:true});
 }else{
  el.setAttribute('aria-valuetext','Кадр '+frame+' из 24');
  const h=R.panel.querySelector('#turn-review-heading');
  if(h)h.textContent='Повтор прошлого хода · кадр '+frame+'/24';
  const caption=R.panel.querySelector('#turn-review-caption');
  if(caption)caption.textContent=reviewCaption(v,R.m?.players);
 }
 paint();return true;
}
function reviewFrame(ts){
 if(!R?.review||R.review.paused)return;
 const review=R.review;
 if(!document.hidden){review.fx.elapsed+=review.stamp===null?0:Math.min(.06,(ts-review.stamp)/1000);
  const scrub=R.panel.querySelector('#turn-review-frame'),frame=Math.min(24,Math.round(24*review.fx.elapsed/review.fx.duration));
  if(scrub&&Number(scrub.value)!==frame){scrub.value=String(frame);scrub.setAttribute('aria-valuetext','Кадр '+frame+' из 24');}
  paint();}
 review.stamp=document.hidden?null:ts;
 if(review.fx.elapsed>=review.fx.duration){
  if(review.slow){review.fx.elapsed=review.fx.duration;review.paused=true;ui();paint();R.panel.querySelector('[data-turn="reviewRestart"]')?.focus({preventScroll:true});}
  else stopReview();
  return;
 }
 frameId=requestAnimationFrame(reviewFrame);
}
const attackingTurn=g=>T.own(g)?.team===0;
function applyBreak(change,after=null,focus=null,errorKey='breakError'){
 const next=structuredClone(R.g);
 if(!change(next))return;
 if(R.opts.storeDecision&&R.opts.storeDecision(next)!==true){R[errorKey]=true;ui();return;}
 R.g=next;R.m=next.m;R[errorKey]=false;
 if(!R.opts.storeDecision)R.opts.store?.(next);
 after?.();ui();paint();syncAmbient();
 if(focus)(focus==='#turn-panel'?R.panel:R.panel.querySelector(focus))?.focus?.({preventScroll:true});
}
function substituteWithForecast(g,outId,inId){
 const out=g.m.players.find(p=>p.id===outId&&p.team===0),incoming=out&&Squad.changes(g,out.id).find(p=>p.id===inId);
 if(!out||!incoming)return false;
 const stay=T.halftimeRoleSkill(g,out,out.role),replace=T.halftimeRoleSkill(g,incoming,out.role,true);
 if(!Squad.substitute(g,outId,inId))return false;
 if(stay&&replace&&stay.key===replace.key)g.m.subs.at(-1).forecast={skill:stay.key,stay:stay.value,replace:replace.value};
 return true;
}
function action(value){
 const locked=arguments[1]===true;
 if(!R)return;const {g,m}=R;
 if(!locked&&R.opts.exclusive&&/^(?:play:|series(?:-first)?:|subin:|plan:|halfShape:|shotAim:|half$|rally$|resumeStorm$|retryResult$)/.test(value)){
  const view=R,serial=g.serial,phase=g.phase;
  return view.opts.exclusive(()=>R===view&&R.g===g&&R.g.serial===serial&&R.g.phase===phase&&action(value,true));
 }
 const receipt=R.host?.querySelector('.turn-receipt');if(receipt?.open)receipt.open=false;
 if(R.review){if(value==='reviewStop'||value==='menu')stopReview();else reviewControl(value);return;}
 if(value==='retryCityAttack'){if(!R.manual&&g.round===1&&g.phase==='choose')R.opts.retryCityAttack?.(g);return;}
 if(value==='retryOutlet'){if(!R.manual&&g.round===1&&g.phase==='choose')R.opts.retryOutlet?.(g);return;}
 if(value==='retryReadPass'){if(!R.manual&&g.readPassDemo===true&&g.round===3&&['choose','half'].includes(g.phase))R.opts.retryReadPass?.(g);return;}
 if(value==='reviewLast'||value==='reviewSlow'){startReview(value==='reviewSlow');return;}
 if(value==='actionView'||value==='fieldView'){
  const node=R.host.querySelector(value==='actionView'?'#turn-panel':'#turn-canvas');
  node?.focus?.({preventScroll:true});node?.scrollIntoView?.({block:'start',inline:'nearest'});return;
 }
 if(value==='skipCut'&&!R.manual){finishReplay();return}
 if(value==='menu'){
  if(g.phase==='end')return;
  R.manual=!R.manual;if(R.manual)Presentation.stopWeather();syncAmbient();ui();
  const focus=R.manual?R.panel.querySelector('[data-turn="menu"]'):R.host.querySelector('.turn-head [data-turn="menu"]');
  focus?.focus({preventScroll:true});return;
 }
 if((value==='matchContrast'||value==='matchWeather')&&R.manual){
  const contrast=value==='matchContrast',mode=contrast?'contrast':'weatherFX';
  const next=R.opts.setPresentation?.(mode,contrast?!R.opts.presentation?.contrast:R.opts.presentation?.weatherFX===false);
  if(!next)return;
  R.opts.presentation=next;if(contrast)dimensions();else R.bg=null;ui();paint();
  R.panel.querySelector('[data-turn="'+value+'"]')?.focus({preventScroll:true});return;
 }
 if(value==='pause'&&R.manual){const pause=R.opts.pause;R.opts.store?.(g);clear();pause();return}
 if(value==='confirmLeave'&&R.manual){R.panel.innerHTML='<div class="turn-info"><strong>Отменить матч?</strong><small>Ходы и счёт этого матча будут удалены. Очки и награда не начислятся.</small></div><div class="turn-buttons">'+button('leave','Да, отменить матч','quiet')+button('backMenu','Назад','primary')+'</div>';return}
 if(value==='backMenu'&&R.manual){ui();return}
 if(value==='retryResult'&&g.phase==='end'&&R.resultError){R.resultError=false;ui();paint();return}
 if(value==='leaveWorldClub'){
  if(g.phase!=='end'||!R.paid||!R.opts.worldClub?.(R.m))return;
  const exit=R.opts.exit;clear();exit(true,'world-club');return;
 }
 if(value==='leaveCity'){
  if(g.phase!=='end'||!R.paid||!R.opts.cityCredit?.(R.m))return;
  const exit=R.opts.exit;clear();exit(true,'city-credit');return;
 }
 if(value==='leave'&&g.phase==='end'&&!R.paid)return;
 if(value==='leave'){const done=g.phase==='end',exit=R.opts.exit;clear();exit(done);return}
 if(!R.manual&&g.phase==='shoot'&&value==='series-picker'&&T.firstKickerOptions(g).length){
  R.seriesPicker=!R.seriesPicker;if(R.panel.parentElement)R.panel.parentElement.scrollTop=0;ui();
  R.panel.querySelector(R.seriesPicker?'[data-turn^="series-first:"]:not([disabled])':'[data-turn="series-picker"]')?.focus();return;
 }
 if(!R.manual&&g.phase==='shoot'&&(value.startsWith('series:')||value.startsWith('series-first:'))){
  const [kind,serial,pick]=value.split(':'),next=structuredClone(g);
  const kicked=kind==='series',result=kicked?T.kickout(next,+serial,+pick):T.chooseFirstKicker(next,+serial,pick);
  if(!result)return;
  if(R.opts.storeDecision&&R.opts.storeDecision(next)!==true){R.seriesError=true;ui();return;}
  R.g=next;R.m=next.m;R.seriesError=false;R.seriesPicker=false;
  if(!R.opts.storeDecision)R.opts.store?.(next);
  if(kicked)Presentation.play('shot',R.opts.presentation?.volume);
  ui();paint();R.panel.querySelector(kicked?'[data-turn^="series:"]':'[data-turn="series-picker"]')?.focus({preventScroll:true});return;
 }
 if(value==='resumeStorm'&&!R.manual&&g.phase==='storm'){applyBreak(T.resumeStorm,null,'#turn-panel');return}
 if(!R.manual&&g.phase==='half'&&value.startsWith('halfView:')){
  const section=value.split(':')[1];if(!['tactic','subs','captain'].includes(section)||g.extra||g.short&&!(section==='tactic'&&Tactics.districtBreak(g)))return;
  R.halfView=R.halfView===section?null:section;R.subOut=null;
  if(R.panel.parentElement)R.panel.parentElement.scrollTop=0;
  ui();R.panel.querySelector('[data-turn="'+value+'"]')?.focus({preventScroll:true});return;
 }
 if(value==='rally'&&!R.manual){applyBreak(Squad.rally,null,'.captain-talk [role=status]');return}
 if(value==='half'&&!R.manual){applyBreak(q=>{Squad.applyHalfShape(q);return T.half(q);},()=>{R.subOut=null;R.halfView=null},'#turn-panel');return}
 if(g.phase==='half'&&!R.manual){const [name,out,into]=value.split(':');
  if(name==='halfShape'){applyBreak(q=>Squad.chooseHalfShape(q,out),null,out==='keep'?'.half-shape summary':'[data-turn="halfShape:'+out+'"]');return;}
  if(name==='plan'){applyBreak(q=>Tactics.swap(q,out),null,'[data-turn="plan:'+out+'"]');return;}
  if(name==='subout'&&Squad.changes(g,out).length){R.subOut=out;ui();R.panel.querySelector('.turn-picker h3')?.focus({preventScroll:true});if(R.panel.querySelector('.half-options'))R.panel.querySelector('.half-options').scrollTop=0;return}
  if(name==='subin'&&R.subOut===out){applyBreak(q=>substituteWithForecast(q,out,into),()=>{R.subOut=null},'[data-turn="half"]');return;}
  if(name==='subback'){const selected=R.subOut;R.subOut=null;ui();R.panel.querySelector('[data-turn="subout:'+selected+'"]')?.focus();return}
 }

 if(value==='camera'){
  R.cameraOpen=!R.cameraOpen;syncCameraControls();paint();
  if(R.cameraOpen)R.host.querySelector('.camera-zones [aria-pressed="true"]')?.focus({preventScroll:true});
  return;
 }
 if(R.cameraOpen&&value.startsWith('zone:')){
  const zone=value.split(':')[1],setting=zone==='full'?'full':'zoom',key=zone==='full'?'ball':zone;
  if(setting!==R.setting||key!==R.zone){
   if(!Pitch.setCamera(g,setting,key))return;
   R.cameraOpen=false;applyCameraView();
  }else {R.cameraOpen=false;syncCameraControls();}
  R.host.querySelector('[data-turn=camera]')?.focus({preventScroll:true});return;
 }
 const selected=value.split(':');if(g.phase==='choose'&&!R.manual){
  if(value==='morePage'&&R.moreActions&&!R.picker&&R.morePages>1){
   R.morePage=(R.morePage+1)%R.morePages;ui();R.panel.querySelector('[data-turn="morePage"]')?.focus({preventScroll:true});return;
  }
  if(value==='analysis'){
   R.analysis=!R.analysis;ui();paint();
   if(!R.analysis||!focusMatchNotes(R.panel,'#turn-analysis'))R.panel.querySelector('[data-turn="analysis"]')?.focus({preventScroll:true});
   return;
  }
  if(value==='moreActions'){
   R.moreActions=!R.moreActions;R.morePage=0;if(R.panel.parentElement)R.panel.parentElement.scrollTop=0;
   ui();paint();R.panel.querySelector('[data-turn="moreActions"]')?.focus({preventScroll:true});return;
  }
  if(value==='movePad'&&!g.restart&&!R.picker&&T.setMovePad(g,!R.movePad)){R.movePad=T.movePadOpen(g);R.opts.store?.(g);ui();R.panel.querySelector('[data-turn="movePad"]')?.focus({preventScroll:true});return;}
  if(selected[0]==='nudge'&&R.movePad&&!R.picker&&T.nudgePlan(g,selected[1],R.size.portrait)){
   R.hint='';R.opts.store?.(g);ui();paint();R.panel.querySelector('[data-turn="'+value+'"]')?.focus({preventScroll:true});return;
  }
  if(value==='clearPlan'&&T.clearPlan(g)){R.hint='';R.opts.store?.(g);ui();paint();R.panel.querySelector('[data-turn="picker"]')?.focus({preventScroll:true});return;}
  if(value==='clearTarget'&&T.clearTarget(g)){R.hint='';R.nearby=null;R.moreActions=false;R.opts.store?.(g);ui();paint();R.panel.querySelector('[data-turn="picker"]')?.focus({preventScroll:true});return;}
  if(value==='allTargets'){R.nearby=null;if(T.setOpenPassFilter(g,false))R.opts.store?.(g);R.openTargets=T.openPassFilter(g);R.hint='';ui();paint();return}
  if(selected[0]==='targetFilter'&&R.picker&&!R.nearby&&attackingTurn(g)&&['all','open'].includes(selected[1])){
   if(T.setOpenPassFilter(g,selected[1]==='open'))R.opts.store?.(g);R.openTargets=T.openPassFilter(g);ui();R.panel.querySelector('[data-turn="'+value+'"]')?.focus({preventScroll:true});return;
  }
  if(R.picker&&!R.nearby&&attackingTurn(g)&&(value==='targetOrder:chance'||value==='targetOrder:goal'&&goalOrderAvailable(g))){
   const order=value==='targetOrder:goal'?'goal':'chance';
   R.targetOrder=R.targetOrder===order?'distance':order;ui();R.panel.querySelector('[data-turn="'+value+'"]')?.focus({preventScroll:true});return;
  }
  if(value==='picker'){R.picker=!R.picker;R.nearby=null;R.openTargets=T.openPassFilter(g);R.hint='';ui();paint();if(R.picker){(R.panel.querySelector('[data-turn="targetFilter:all"]')??R.panel.querySelector('.pass-target:not([disabled])'))?.focus({preventScroll:true});}else R.panel.querySelector('[data-turn="picker"]')?.focus({preventScroll:true});return}
  if(selected[0]==='shotAim'&&!R.picker&&R.shotGuide?.id==='shot'&&R.shotGuide.serial===g.serial){
   applyBreak(q=>T.setShotAim(q,selected[1]),null,'[data-turn="'+value+'"]','aimError');return;
  }
  if(selected[0]==='shotLane'&&!R.picker&&['shot','header','phoenix','free-near','free-far'].includes(selected[1])&&T.shotLane(g,selected[1])){
   const id=selected[1];R.shotGuide=R.shotGuide?.serial===g.serial&&R.shotGuide.id===id?null:{id,serial:g.serial};
   ui();paint();const focus=R.shotGuide&&id==='shot'?R.panel.querySelector('.match-angle-options [aria-pressed="true"]'):null;
   (focus??R.panel.querySelector('[data-turn="shotLane:'+id+'"]'))?.focus({preventScroll:true});return;
  }
  if(value==='odds'&&!R.picker&&g.restart?.kind!=='pen'){R.odds=!R.odds;ui();R.panel.querySelector('[data-turn="odds"]')?.focus({preventScroll:true});return;}
  if(value==='profile'){R.profile=!R.profile;ui();paint();return}
  if(selected[0]==='target'){selectMatchTarget(selected[1],true);return}
 }
 const [k,v,id,to]=value.split(':');if(k!=='play'||R.manual||g.phase!=='choose')return;
 const next=R.opts.storeDecision?structuredClone(g):g;
 const fx=T.commit(next,+v,id,to);if(!fx)return;
 if(R.opts.storeDecision&&R.opts.storeDecision(next)!==true){R.playError=true;ui();return;}
 R.g=next;R.m=next.m;R.playError=false;R.liveReplay=fx;
 R.commandFocus=!!document.activeElement?.closest?.('#match-command-list');
 stopAmbient();
 showCinema(fx);
 const volume=R.opts.presentation?.volume,cue=Presentation.cue(fx);
 const contacts=!volume||cue==='whistle'?[]:cue==='touch'||cue===null?[...Pitch.passAudio(fx),...Pitch.carryAudio(fx),...Pitch.outletAudio(fx),...Pitch.reclaimAudio(fx)].sort((a,b)=>a.at-b.at):Pitch.shotAudio(fx);
 R.contactAudio=contacts.length&&Presentation.unlockEffects()?{fx,rest:contacts}:null;
 if(!contacts.length)Presentation.play(cue,volume);
 Presentation.playWeather(m.weather,volume);if(!R.opts.storeDecision)R.opts.store?.(g);R.picker=false;R.nearby=null;R.profile=false;R.moreActions=false;R.analysis=false;R.aimError=false;
 R.fxStamp=0;
 syncPossession(R.host,g,true);
 byId('turn-clock').textContent=String(Math.floor(T.minutes(g))).padStart(2,'0')+'′ · Розыгрыш';
 ui();paint();frameId=requestAnimationFrame(replay)
}
function cameraKeyTarget(zones,current,key){
 if(!zones.length)return null;
 const n=zones.indexOf(current);
 if(key==='home')return zones[0];
 if(key==='end')return zones.at(-1);
 const d=key==='arrowright'||key==='arrowdown'?1:key==='arrowleft'||key==='arrowup'?-1:0;
 if(!d)return null;
 return zones[(n<0?(d>0?0:zones.length-1):n+d+zones.length)%zones.length];
}
function syncCameraControls(){
 const active=R.setting==='zoom',choice=active?R.zone:'full';
 R.host.querySelector('.camera-tools').hidden=!R.cameraOpen;
 for(const z of R.host.querySelectorAll('[data-turn^="zone:"]'))z.setAttribute('aria-pressed',String(z.dataset.turn==='zone:'+choice));
 const b=R.host.querySelector('[data-turn=camera]');
 const names={full:'Всё поле',ball:'За мячом',defence:'Защита',centre:'Центр',attack:'Атака'};
 const label='Камера: '+(names[choice]??names.full);
 b.innerHTML=matchIcon(active?'unzoom':'zoom');b.setAttribute('aria-expanded',String(R.cameraOpen));b.classList.toggle('zoom-active',active);
 b.setAttribute('aria-label',label);b.setAttribute('title',label);
}
function applyCameraView(){
 Object.assign(R,Pitch.savedCamera(R.g));R.bg=null;syncCameraControls();R.opts.store?.(R.g);paint();
}
function activeMatchDetails(host){
 return host?.querySelector('details.turn-context[open],details.turn-receipt[open]');
}
function dismissMatchDetails(host,keep=null){
 for(const d of host.querySelectorAll('details.turn-context,details.turn-receipt'))if(d!==keep)d.open=false;
}
function click(e){
 if(!R)return;
 const summary=e.target.closest('.turn-context>summary,.turn-receipt>summary');
 const inside=e.target.closest('details.turn-context,details.turn-receipt');
 const b=e.target.closest('button[data-turn]');
 if(summary)dismissMatchDetails(R.host,summary.parentElement);
 else if(b&&!inside)dismissMatchDetails(R.host);
 if(R.cameraOpen&&b?.dataset.turn!=='camera'&&!e.target.closest('.camera-tools')){R.cameraOpen=false;syncCameraControls();}
 if(b)action(b.dataset.turn)
}
function fieldVisibility(){
 if(!R)return;
 R.fxStamp=0;
 if(R.review)R.review.stamp=null;
 if(document.hidden)R.contactEpoch=(R.contactEpoch??0)+1;
 syncAmbient();
}
function key(e){
 if(!R||e.defaultPrevented||e.target.matches?.('select,input,textarea,[contenteditable=true]')||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const k=e.key.toLowerCase(),g=R.g;
 if(k==='escape'&&R.cameraOpen){e.preventDefault();R.cameraOpen=false;syncCameraControls();R.host.querySelector('[data-turn=camera]')?.focus({preventScroll:true});return;}
 if(R.cameraOpen&&e.target?.closest?.('.camera-zones')){
  const zones=[...R.host.querySelectorAll('.camera-zones [data-turn^="zone:"]')];
  const next=cameraKeyTarget(zones,e.target,k);
  if(next){e.preventDefault();next.focus({preventScroll:true});return;}
 }
 if(R.review){if(k==='escape'){e.preventDefault();stopReview();}return;}
 if(k==='escape'){e.preventDefault();const conditions=activeMatchDetails(R.host);if(conditions?.open){dismissMatchDetails(R.host);conditions.querySelector('summary')?.focus({preventScroll:true});return;}
  if(g.phase==='choose'&&!R.manual&&aimingOnField(R)){action('shotLane:shot');return;}
  action(!R.manual&&R.picker?'picker':!R.manual&&R.moreActions?'moreActions':!R.manual&&R.analysis?'analysis':'menu');return}
 if(activeMatchDetails(R.host))return; // Reading a panel must not commit a hidden match shortcut.
 if(k==='enter'&&!R.manual&&!e.target.closest?.('button,a,summary')&&(g.phase==='half'||g.phase==='extraStart')){e.preventDefault();action('half');return}
 if(g.phase==='shoot'){
  if(R.manual||R.seriesPicker||R.cameraOpen||!/^[123]$/.test(k))return;
  const key='series:'+g.serial+':'+(Number(k)-1),control=R.panel.querySelector('[data-turn="'+key+'"]');
  if(control&&!control.disabled){e.preventDefault();action(key);}
  return;
 }
 if(g.phase!=='choose'||R.manual||R.picker||R.cameraOpen)return;
 if(R.shotGuide&&aimingOnField(R)){
  const angle=/^[123]$/.test(k)?['near','center','far'][Number(k)-1]:null;
  const command=angle&&R.panel.querySelector('[data-turn="shotAim:'+angle+'"]:not([disabled])');
  if(command){e.preventDefault();action('shotAim:'+angle);}
  return;
 }
 if(!R.moreActions&&(k==='e'||k==='у'||k==='r'||k==='к'||k===' ')){
  if(k===' '&&(!g.plan||e.target.closest?.('button,a,summary')))return;
  const want=k===' '?'Space':k==='e'||k==='у'?'E':'R';
  const o=R.visibleMoves?.find(x=>quickShortcut(x)===want&&(want!=='E'||passKeyReady(g,x)));
  if(want==='E'&&!o&&R.visibleMoves?.some(x=>quickShortcut(x)==='E')){e.preventDefault();action('picker');return;}
  if(o){e.preventDefault();action('play:'+g.serial+':'+o.id+':'+(o.to||''));}
  return;
 }
 if(/^[1-9]$/.test(k)){const o=R.visibleMoves?.[+k-1];if(o&&!o.tired){e.preventDefault();action('play:'+g.serial+':'+o.id+':'+(o.to||''))}return}
 if(k==='q'||k==='й'){
  const at=T.own(g).team===0,a=T.active(g);
  const choices=at?T.receiverChoices(g,null,R.openTargets,R.targetOrder).filter(x=>x.best):defendingPlayers(g);
  const next=nextPlayer(choices,at?T.availableReceiver(g)?.id:a.id);
  if(next){e.preventDefault();action('target:'+next.id);}
  return;
 }
 const ds={arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'};
 if(Object.hasOwn(ds,k)&&T.nudgePlan(g,ds[k],R.size.portrait)){e.preventDefault();R.opts.store?.(g);ui();paint()}
}
document.addEventListener('keydown',key);
document.addEventListener('visibilitychange',fieldVisibility);
return {shell,active,syncAmbient,prewarmYardStances,prewarmYardArt,prewarmYardDuoArt,prewarmDistrictArt,prewarmCityDebutArt,paintedFieldKey,receiptLabel,yardMatchCue,matchFieldStatus,pairStatusText,derbyWardrobe,districtLandmark,districtFinishLabel};
})();
