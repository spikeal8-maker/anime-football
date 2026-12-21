(()=>{
 const $=id=>document.getElementById(id),k='rising-field-seat-v1',recentKey='rising-field-recent-guest-v1',NS='http://www.w3.org/2000/svg';
 let seat=null,v=null,timer=0,busy=false,committed=false,hintBusy=false,inviteBusy=false,terminal=false,signedIn=false,syncing=false,playerMotion=null,roomsRequest=0,lastMotion=null,fieldWriteEpoch=0;
 const artModeKey='rising-field-full-team-art-v1';
 let fullTeamArt=false;
 try{fullTeamArt=localStorage.getItem(artModeKey)==='1';}catch{}
 const notice=t=>{if($('status').textContent!==t)$('status').textContent=t;};
 const roomOk=x=>/^[a-f0-9]{24}$/.test(x?.id??'')&&(/^[a-f0-9]{48}$/.test(x?.token??'')||x?.accounts===true);
 try{seat=JSON.parse(sessionStorage.getItem(k));}catch{}
 function pastedInvite(value,origin){
  if(typeof value!=='string'||value.length>512)return null;
  let u;
  try{u=new URL(value.trim());}catch{return null;}
  if(u.origin!==origin||u.pathname!=='/field'||u.username||u.password||u.search)return null;
  const p=new URLSearchParams(u.hash.slice(1));
  if([...p.keys()].some(k=>!['match','invite','account'].includes(k))||p.getAll('match').length!==1||p.getAll('invite').length!==1||p.getAll('account').length>1)return null;
  const id=p.get('match'),token=p.get('invite'),account=p.get('account');
  if(!/^[a-f0-9]{24}$/.test(id??'')||!/^[a-f0-9]{48}$/.test(token??'')||account!==null&&account!=='1')return null;
  return '/field#match='+id+'&invite='+token+(account?'&account=1':'');
 }
 const fragment=new URLSearchParams(location.hash.slice(1)),inv={id:fragment.get('match'),token:fragment.get('invite'),guest:true,accounts:fragment.get('account')==='1'};
 let inviteOnlyInUrl=false;
 if(roomOk(inv)){seat=inv;preserveInvite();}if(!roomOk(seat))seat=null;
 function recentGuest(candidate){
  if(!roomOk(candidate)||candidate.accounts||!candidate.token||candidate.guest&&!candidate.joined)return null;
  const saved={id:candidate.id,token:candidate.token};
  if(candidate.guest){saved.guest=true;saved.joined=true;}
  else if(/^[a-f0-9]{48}$/.test(candidate.guestToken??''))saved.guestToken=candidate.guestToken;
  return saved;
 }
 function readRecentGuest(){
  try{return recentGuest(JSON.parse(sessionStorage.getItem(recentKey)));}
  catch{return null;}
 }
 function storeRecentGuest(candidate){
  const recent=recentGuest(candidate);if(!recent)return false;
  try{sessionStorage.setItem(recentKey,JSON.stringify(recent));return true;}
  catch{return false;}
 }
 function clearInvite(){
  if(!roomOk(inv)||!location.hash)return;
  try{history.replaceState(null,'',location.pathname+location.search);}catch{}
 }
 function keep(){try{sessionStorage.setItem(k,JSON.stringify(seat));return true;}catch{return false;}}
 function preserveInvite(){
  inviteOnlyInUrl=!keep();
  if(!inviteOnlyInUrl)clearInvite();
 }
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function options(control,entries,pick){
  const n=String(pick??'');
  // An unchanged roster must not close the phone's native select on a remote hint or sync.
  const current=control.options;
  if(current.length!==entries.length||entries.some((p,i)=>current[i].value!==String(p.id)||current[i].text!==p.label)){
   control.replaceChildren(...entries.map(p=>new Option(p.label,String(p.id))));
  }
  const next=entries.some(p=>String(p.id)===n)?n:String(entries[0]?.id??'');
  if(control.value!==next)control.value=next;
 }
 function movementMarkers(points,make){
  if(!points||typeof points!=='object'||Array.isArray(points))return [];
  return ['west','up','down','east'].flatMap(direction=>{
   const at=points[direction];
   if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||at.x<.5||at.x>19.5||at.y<.5||at.y>11.5)return [];
   return [make(direction,at)];
  });
 }
 function fieldInShotRange(direction,player){
  if(!['left','right'].includes(direction)||!Number.isFinite(player?.x)||player.x<.5||player.x>19.5)return false;
  return (direction==='right'?20-player.x:player.x)<=6;
 }
 function fieldShotRangeSteps(points,direction,carrier){
  if(!carrier||!['left','right'].includes(direction))return [];
  if(!Number.isFinite(carrier.x)||fieldInShotRange(direction,carrier))return [];
  return movementMarkers(points,(key,at)=>fieldInShotRange(direction,at)?key:null).filter(Boolean);
 }
 function fieldTackleRangeSteps(points,actor,opponent){
  if(!actor||!opponent||actor.side===opponent.side||!Number.isFinite(opponent.x)||!Number.isFinite(opponent.y))return [];
  const distance=p=>Math.hypot(p.x-opponent.x,p.y-opponent.y);
  if(!Number.isFinite(distance(actor))||distance(actor)<=2.15)return [];
  return movementMarkers(points,(key,at)=>distance(at)<=2.15?key:null).filter(Boolean);
 }
 function shotPoint(direction,lane,actor,enabled){
  if(!enabled||!['left','right'].includes(direction)||!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.y))return null;
  const ys={left:4.7,center:6,right:7.3};if(!Object.hasOwn(ys,lane))return null;
  return {x:direction==='right'?20:0,y:ys[lane]};
 }
 function passInterception(players,source,dest){
  if(!source||!dest||source.side!==dest.side)return null;
  const dx=dest.x-source.x,dy=dest.y-source.y,length=dx*dx+dy*dy;
  if(!Number.isFinite(length)||length<=0)return null;
  return players.filter(p=>p.side!==source.side).map(p=>{
   const t=((p.x-source.x)*dx+(p.y-source.y)*dy)/length;
   return [p,t>.12&&t<.94?Math.hypot(p.x-source.x-dx*t,p.y-source.y-dy*t):Infinity];
  }).filter(([,d])=>d<=.75).sort((a,b)=>a[1]-b[1]||a[0].id-b[0].id)[0]?.[0]??null;
 }
 function fieldPassBlocker(players,actor,target,preview){
  if(preview?.actor===actor?.id&&preview.targets&&Object.hasOwn(preview.targets,target?.id)){
   const blocker=preview.targets[target.id];
   return Number.isSafeInteger(blocker)?players.find(p=>p.id===blocker&&p.side!==actor.side)??null:null;
  }
  return passInterception(players,actor,target);
 }
 function fieldReceiverPressure(players,receiver,preview){
  const rival=receiver?preview?.pressure?.[receiver.id]:null;
  return Number.isSafeInteger(rival)?players.find(p=>p.id===rival&&p.side!==receiver.side)??null:null;
 }
 function fieldPassStatus(players,receiver,preview){
  if(!receiver||!preview?.targets||!Object.hasOwn(preview.targets,receiver.id))return '';
  const blocker=preview.targets[receiver.id];
  if(Number.isSafeInteger(blocker))return 'перекрыт';
  if(blocker!==null)return '';
  if(fieldReceiverPressure(players,receiver,preview))return 'под отбором';
  return preview.pressure&&Object.hasOwn(preview.pressure,receiver.id)&&preview.pressure[receiver.id]===null?'свободен':'';
 }
 function fieldOpenReceiver(players,actor,target,preview=null){
  const marked=players.find(p=>p.id===target);
  const blocked=fieldPassBlocker(players,actor,marked,preview),pressed=fieldReceiverPressure(players,marked,preview);
  if(!blocked&&!pressed)return null;
  const distance=p=>Math.hypot(p.x-actor.x,p.y-actor.y);
  return players.filter(p=>p.side===actor.side&&p.id!==actor.id&&p.id!==target&&distance(p)<=8.1&&
   !fieldPassBlocker(players,actor,p,preview)&&(!pressed||fieldPassStatus(players,p,preview)==='свободен')).sort((a,b)=>
   Number(!!fieldReceiverPressure(players,a,preview))-Number(!!fieldReceiverPressure(players,b,preview))||distance(a)-distance(b)||a.id-b.id)[0]??null;
 }
 function fieldShotCue(preview,actor,lane){
  if(!preview||preview.actor!==actor||!['left','center','right'].includes(lane))return '';
  const pct=preview.lanes?.[lane],cover=preview.coverage?.[lane];
  if(!Number.isInteger(pct)||pct<8||pct>91||![0,1,2,3].includes(cover))return '';
  return pct+'% на гол · '+['линия открыта','на линии защитник','угол прикрыт вратарём','защитник на линии, вратарь в углу'][cover]+'.';
 }
 function fieldPassDirection(direction,from,to){
  if(!['left','right'].includes(direction)||!Number.isFinite(from?.x)||!Number.isFinite(to?.x))return '';
  const gain=(to.x-from.x)*(direction==='right'?1:-1);
  return gain>.35?'вперёд':gain<-.35?'назад':'поперёк';
 }
 function fieldAlternativeGuide(ball,receiver){
  if(!ball||!receiver||ball.id===receiver.id||ball.side!==receiver.side)return [];
  const {x,y}=receiver;
  const line=document.createElementNS(NS,'path'),mark=document.createElementNS(NS,'path');
  line.setAttribute('d','M'+ball.x+' '+ball.y+'L'+x+' '+y);
  mark.setAttribute('d','M'+(x-.70)+' '+(y-.42)+'v-.28h.28m.84 0h.28v.28m0 .84v.28h-.28m-.84 0h-.28v-.28');
  line.classList.add('pass-alternative');mark.classList.add('pass-alternative-target');
  for(const el of [line,mark])el.setAttribute('aria-hidden','true');
  return [line,mark];
 }
 function selectedPlayerCel(player,assets,focus=true,runs=false){
  const href=(assets??'').split(',')[(runs?4:0)+player.side*2+player.number%2];
  if(!/^\/runtime\/yard-art-[a-f0-9]{24}\.webp$/.test(href??''))return null;
  const cel=document.createElementNS(NS,'image');
  for(const [key,value] of Object.entries({href,x:focus?'-.51':'-.40',y:focus?'-1.14':'-.95',width:focus?'1.02':'.80',height:focus?'1.02':'.80','aria-hidden':'true','pointer-events':'none',class:'network-player-cel'+(focus?'':' network-team-cel')+(runs?' network-running-cel':'')}))cel.setAttribute(key,value);
  return cel;
 }
 function fieldAimLabels(preview,actor){
  if(!preview||preview.actor!==actor)return [];
  return ['left','center','right'].flatMap(id=>{
   const pct=preview.lanes?.[id],cover=preview.coverage?.[id];
   return Number.isInteger(pct)&&pct>=8&&pct<=91&&[0,1,2,3].includes(cover)?[{id,pct,covered:cover!==0}]:[];
  });
 }
 function fieldDefenceGuide(actor,owner,allowed,take){
  if(!allowed||!actor||!owner||actor.side===owner.side||
     ![actor.x,actor.y,owner.x,owner.y].every(Number.isFinite))return null;
  return {line:'M'+actor.x+' '+actor.y+'L'+owner.x+' '+owner.y,cx:owner.x,cy:owner.y,inRange:take===true};
 }
 function draw(x,owner,field,hint,target,steps,aim,lane,interceptor,free,preview,rangeSteps,tackleSteps,defence=null,pressure=null,escape=[]){


  const elements=field.map(p=>{
   const g=document.createElementNS(NS,'g');g.classList.add('token');g.dataset.player=String(p.id);
   g.setAttribute('transform','translate('+p.x+' '+p.y+')');
   const hit=document.createElementNS(NS,'circle');hit.setAttribute('r','.59');hit.setAttribute('fill','transparent');g.append(hit);
   const c=document.createElementNS(NS,p.side===0?'circle':'rect');
   if(p.side===0)c.setAttribute('r','.41');else for(const [a,b] of Object.entries({x:'-.4',y:'-.4',width:'.8',height:'.8',rx:'.12'}))c.setAttribute(a,b);
   c.setAttribute('fill',p.side===0?'#3775b3':'#ab4834');c.setAttribute('stroke','#152b25');c.setAttribute('stroke-width','.07');g.append(c);
   if(p.id===x){
    const c=document.createElementNS(NS,'circle');c.classList.add('ring');c.setAttribute('r','.55');g.append(c);
   }
   if(p.id===x||fullTeamArt){const cel=selectedPlayerCel(p,$('pitch').dataset.playerArt,p.id===x);if(cel)g.append(cel);}
   const t=document.createElementNS(NS,'text');t.textContent=p.number;g.append(t);
   if(p.id===owner){const b=document.createElementNS(NS,'circle');b.setAttribute('cx','.39');b.setAttribute('cy','.38');b.setAttribute('r','.14');b.setAttribute('fill','#ffec7a');b.classList.add('field-ball');g.append(b);}
   return g;
  });
  const receiver=hint&&field.find(p=>p.id===hint.player),ball=field.find(p=>p.id===owner);
  if(receiver){
   const outline=document.createElementNS(NS,'circle');outline.classList.add('hint-mark');outline.setAttribute('cx',receiver.x);outline.setAttribute('cy',receiver.y);outline.setAttribute('r','.7');elements.push(outline);
   if(hint.type==='pass'&&ball){
    const l=document.createElementNS(NS,'path');l.setAttribute('d','M'+ball.x+' '+ball.y+'L'+receiver.x+' '+receiver.y);l.classList.add('hint-mark');elements.unshift(l);
   }
  }
  if(defence){
   const line=document.createElementNS(NS,'path'),mark=document.createElementNS(NS,'circle');
   line.setAttribute('d',defence.line);mark.setAttribute('cx',defence.cx);mark.setAttribute('cy',defence.cy);mark.setAttribute('r','.68');
   for(const el of [line,mark]){
    el.classList.add('defence-guide');el.setAttribute('data-range',defence.inRange?'ready':'far');el.setAttribute('aria-hidden','true');
   }
   elements.unshift(line);elements.push(mark);
  }
  const destination=target&&field.find(p=>p.id===target);
  if(destination&&ball){
   const line=document.createElementNS(NS,'path');
   line.setAttribute('d','M'+ball.x+' '+ball.y+'L'+destination.x+' '+destination.y);
   line.classList.add('pass-mark');elements.unshift(line);
   const circle=document.createElementNS(NS,'circle');
   circle.setAttribute('cx',destination.x);circle.setAttribute('cy',destination.y);circle.setAttribute('r','.61');
   circle.classList.add('pass-mark');elements.push(circle);
   if(interceptor){
    line.classList.add('pass-contested');circle.classList.add('pass-contested');
    const risk=document.createElementNS(NS,'circle');
    risk.setAttribute('cx',interceptor.x);risk.setAttribute('cy',interceptor.y);risk.setAttribute('r','.6');
    risk.classList.add('pass-mark','pass-contested');elements.push(risk);
   }
  }
  if(pressure&&destination&&!interceptor){
   const line=document.createElementNS(NS,'path'),mark=document.createElementNS(NS,'circle');
   line.setAttribute('d','M'+pressure.x+' '+pressure.y+'L'+destination.x+' '+destination.y);
   mark.setAttribute('cx',pressure.x);mark.setAttribute('cy',pressure.y);mark.setAttribute('r','.64');
   for(const el of [line,mark]){el.classList.add('receiving-pressure');el.setAttribute('aria-hidden','true');}
   elements.unshift(line);elements.push(mark);
  }
  if(interceptor&&free){const [line,mark]=fieldAlternativeGuide(ball,free);if(line){elements.unshift(line);elements.push(mark);}}
  const shot=$('field-shot-guide');
  if(aim&&ball){
   const ray=document.createElementNS(NS,'path'),dot=document.createElementNS(NS,'circle');
   ray.setAttribute('d','M'+ball.x+' '+ball.y+'L'+aim.x+' '+aim.y);
   dot.setAttribute('cx',aim.x===0?.29:19.71);dot.setAttribute('cy',aim.y);dot.setAttribute('r','.17');
   const markers=['left','center','right'].map(id=>{
    const at=shotPoint(aim.x===0?'left':'right',id,ball,true),button=document.createElementNS(NS,'circle');
    button.setAttribute('cx',aim.x===0?.65:19.35);button.setAttribute('cy',at.y);
    button.setAttribute('r','.54');button.setAttribute('data-shot-lane',id);
    if(id===lane)button.setAttribute('data-selected','true');
    return button;
   });
   const labels=fieldAimLabels(preview,ball.id).map(({id,pct,covered})=>{
    const point=shotPoint(aim.x===0?'left':'right',id,ball,true);
    const label=document.createElementNS(NS,'text');
    label.setAttribute('x',aim.x===0?1.42:18.58);label.setAttribute('y',point.y+.13);
    label.setAttribute('text-anchor',aim.x===0?'start':'end');
    label.setAttribute('class','shot-odds'+(covered?' shot-odds-covered':''));
    label.textContent=pct+'%';return label;
   });
   shot.replaceChildren(ray,...markers,dot,...labels);
  }else shot.replaceChildren();
  const state=$('field-step-options');
  state.replaceChildren(...movementMarkers(steps,(direction,at)=>{
   const c=document.createElementNS(NS,'circle');
   for(const [key,value] of Object.entries({cx:at.x,cy:at.y,r:'.21','data-step-preview':direction}))c.setAttribute(key,value);
   if(rangeSteps?.includes(direction))c.classList.add('field-step-shot-range');
   if(tackleSteps?.includes(direction))c.classList.add('field-step-tackle-range');
   if(escape.includes(direction))c.classList.add('field-step-escape');
   return c;
  }));
  $('players').replaceChildren(...elements);
  if(playerMotion)animatePlayers(elements,playerMotion);
 }
 function fieldTurnBadge(state,{sending=false,reconciling=false,ended=false,offline=false}={}){
  if(ended||!state?.joined||state.done||![0,1].includes(state.side)||![0,1].includes(state.sideToAct))return null;
  if(offline)return {text:'Нет связи',kind:'offline'};
  if(reconciling)return {text:'Сверяем ход',kind:'pending'};
  if(sending)return {text:'Отправляем ход',kind:'pending'};
  return state.sideToAct===state.side?{text:'Твой ход',kind:'own'}:
   {text:state.coop?'Ход товарища':'Ход соперника',kind:'other'};
 }
 function status(){notice(v?.done?'Матч завершён.':!v?.joined?'Поделись ссылкой с другом.':(fieldTurnBadge(v)?.text??'Ждём ход')+'.');}
 const fieldTeam=state=>state.coop?0:state.side;
 const myTeam=()=>fieldTeam(v);
 function fieldAttack(state){
  if(!state?.joined||state.done||![0,1].includes(state.side)||![1,2].includes(state.half))return null;
  return ((fieldTeam(state)===0)===(state.half===1))?'right':'left';
 }
 function displayedTurn(turn,coop){
  return coop?Math.floor(turn/2)+1:turn+1;
 }
 function fieldClock(state){
  return 'Тайм '+state.half+' · '+(state.coop?'Раунд ':'Ход ')+displayedTurn(state.turn,state.coop)+'/'+(state.coop?state.limit/2:state.limit);
 }
 function fieldTakeAllowed(actor,owner,quote){
  if(!actor||!owner||actor.side===owner.side)return false;
  return quote?.owner===owner.id&&Array.isArray(quote.eligible)?quote.eligible.includes(actor.id):gap(actor,owner)<=2.15;
 }
 function fieldTackleCandidate(players,actor,owner,quote){
  if(!actor||!owner||actor.side===owner.side||fieldTakeAllowed(actor,owner,quote))return null;
  return players.filter(p=>p.side===actor.side&&fieldTakeAllowed(p,owner,quote))
   .sort((a,b)=>gap(a,owner)-gap(b,owner)||a.id-b.id)[0]??null;
 }
 function fieldDecision({allowed,ours,withRivals,fieldLength,actor,owner,take,pass,nearby}){
  if(!allowed||!actor||!owner)return '';
  if(ours)return '№'+owner.number+' с мячом. '+(fieldLength<=6?(pass?'Можно пробить или отдать пас.':'Можно пробить; адресата паса рядом нет.'):(pass?'Для удара подойди ближе или отдай пас.':'Для удара подойди ближе. Адресата паса рядом нет.'));
  if(!withRivals)return 'Мяч у своего №'+owner.number+'.';
  return 'Мяч у соперника №'+owner.number+'. '+(take?'Отбор заберёт мяч, если позиция не изменилась.':nearby?'Товарищ уже в радиусе отбора.':'Подведи защитника ближе для отбора.');
 }
 function fieldFinal(state){
  if(!state?.done||!state.joined||!Array.isArray(state.score)||state.score.length!==2||
     !state.score.every(n=>Number.isSafeInteger(n)&&n>=0)||![0,1].includes(state.side))return null;
  const own=state.coop?0:state.side,ours=state.score[own],theirs=state.score[1-own];
  return {title:ours===theirs?'Ничья':ours>theirs?(state.coop?'Вы выиграли':'Ты выиграл'):(state.coop?'ИИ выиграл':'Друг выиграл'),
   score:ours+' : '+theirs,teams:state.coop?'Ваша команда · ИИ':'Твоя команда · Команда друга'};
 }
 function finalFieldStats(state){
  if(!fieldFinal(state)||!Array.isArray(state.stats)||state.stats.length!==2||
     !state.stats.every(x=>x&&['shots','passes','completedPasses','tackles'].every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=28)&&x.completedPasses<=x.passes))return null;
  const sides=state.coop||state.side===0?state.stats:[state.stats[1],state.stats[0]];
  return ['Удары: '+sides[0].shots+' : '+sides[1].shots,
   'Точные пасы: '+sides.map(x=>x.completedPasses+'/'+x.passes).join(' : '),'Отборы: '+sides[0].tackles+' : '+sides[1].tackles];
 }
 function coopContributions(state,live=false){
  if(!state?.coop||!state.joined||![0,1].includes(state.side)||!Number.isInteger(state.turn)||state.turn<1||state.turn>28||
     !Array.isArray(state.events)||state.events.length!==state.turn||(!live&&(!fieldFinal(state)||state.turn!==28))||
     (live&&state.done))return [];
  const seats=Array.from({length:2},()=>({shots:0,passes:0,precise:0,unknownPass:false,takes:0,hints:0}));
  for(let i=0;i<state.turn;i+=2){
   const e=state.events[i],seat=(i/2)%2;
   if(e?.turn!==i+1||e.side!==0||e.coachSeat!==seat||!['move','pass','shot','take','hold'].includes(e.action))return [];
   if(e.action==='shot')seats[seat].shots++;
   if(e.action==='pass'){
    seats[seat].passes++;
    if(e.passCompleted===true)seats[seat].precise++;
    else if(e.passCompleted!==false)seats[seat].unknownPass=true;
   }
   if(e.action==='take')seats[seat].takes++;
   if(fieldUsedHint(e))seats[1-seat].hints++;
  }
  return [state.side,1-state.side].map((seat,i)=>{
   const q=seats[seat];
   const passes=q.unknownPass?'попытки паса '+q.passes:'точные пасы '+q.precise+' из '+q.passes;
   return (i===0?'Ты':'Товарищ')+': удары '+q.shots+' · '+passes+' · отборы '+q.takes+' · принятые подсказки '+q.hints+'.';
  });
 }
 function fieldUsedHint(e){
  const hint=e?.side===0?e.usedHint:null;
  return !!(hint&&Number.isInteger(hint.number)&&hint.number>=1&&hint.number<=11&&(
   hint.type==='pass'&&e.action==='pass'||hint.type==='press'&&['move','take'].includes(e.action)));
 }
 function fieldJournal(state){
  if(!state?.joined||!Array.isArray(state.events)||state.events.length!==state.turn||
     !Number.isInteger(state.turn)||state.turn<1||state.turn>28)return [];
  const labels={move:'Движение',pass:'Пас',shot:'Удар',take:'Отбор',hold:'Удержание'};
  if(!state.events.every((e,i)=>e&&e.turn===i+1&&[0,1].includes(e.side)&&Object.hasOwn(labels,e.action)&&typeof e.line==='string'&&e.line.length>0&&e.line.length<=220))return [];
  return state.events.map(e=>{
   const hint=state.coop&&!e.side?e.usedHint:null;
   const known=hint&&fieldUsedHint(e);
   const note=known?' По подсказке товарища: '+(hint.type==='pass'?'пас на №':'защищался №')+hint.number+'.':'';
   const actor=e.side?'ИИ':e.coachSeat===Math.floor((e.turn-1)/2)%2&&[0,1].includes(state.side)?
    (state.side===e.coachSeat?'Ты':'Товарищ'):'Вы';
   return {key:e.turn,label:(state.coop?'Раунд '+displayedTurn(e.turn-1,true)+' · '+actor:'Ход '+e.turn)+
    ' · '+labels[e.action],line:e.line+note};
  });
 }
 let journalReceipt=null;
 function renderFieldJournal(state){
  const details=$('field-journal'),list=$('field-events'),rows=fieldJournal(state);
  const ownWork=$('field-coop-progress'),progress=rows.length?coopContributions(state,true):[];
  details.hidden=!rows.length;
  const receipt=JSON.stringify([seat?.id??null,rows,progress]);
  if(journalReceipt===receipt)return;
  journalReceipt=receipt;
  if(ownWork){
   ownWork.hidden=!progress.length;
   ownWork.replaceChildren(...progress.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
  }
  list.replaceChildren(...rows.map(row=>{
   const li=document.createElement('li'),strong=document.createElement('b'),span=document.createElement('span');
   strong.textContent=row.label;span.textContent=row.line;li.append(strong,span);return li;
  }));
 }
 function describeMode(){
  $('mode-note').textContent=$('mode').value==='coop'?'Одна команда, 14 раундов. Твой ход и ответ ИИ — один раунд; затем играет товарищ.':'Две команды, 28 ходов. Хозяин и гость ходят по очереди.';
 }
 function roomBadge(id){
  return /^[a-f0-9]{24}$/.test(id??'')?'Матч '+id.slice(-6).toUpperCase():'';
 }
 function roomTimeLeft(expires,at=Math.floor(Date.now()/1000)){
  if(!Number.isSafeInteger(expires)||!Number.isSafeInteger(at)||expires<=at)return '';
  const minutes=Math.ceil((expires-at)/60),hours=Math.floor(minutes/60),rest=minutes%60;
  return 'Комната ещё '+(hours?hours+' ч'+(rest?' '+rest+' мин':''):rest+' мин');
 }
 function fieldLobbyState(seat,v,terminal){
  if(!seat||terminal||v?.joined===true)return null;
  if(seat.guest)return {heading:'Подключаем к матчу',steps:'Поле откроется, когда сервер подтвердит место.'};
  return {heading:'Ждём второго игрока',
   steps:seat.accounts?'Отправь ссылку другу. На своём устройстве он должен войти под другим аккаунтом ChatGPT.':
    'Отправь ссылку другу. Он может открыть её на своём устройстве без входа.'};
 }
 function fieldSeatContinuity(state,terminal){
  if(terminal||!state?.joined||typeof state.accounts!=='boolean'||![0,1].includes(state.side))return null;
  return state.accounts?{label:'Место по аккаунту',detail:'На другом устройстве войди в тот же аккаунт ChatGPT и открой «Мои матчи».'}:
   {label:'Место в этой вкладке',detail:'Гостевое место не переносится через аккаунт. Продолжай в той же вкладке.'};
 }
 const fieldDraftKey='rising-field-choice-v1';
 function fieldDraft(candidate,state,room){
  if(!/^[a-f0-9]{24}$/.test(room??'')||!state?.joined||state.done||![0,1].includes(state.side)||state.side!==state.sideToAct||
     !Number.isSafeInteger(state.revision)||candidate?.id!==room||candidate.side!==state.side||candidate.revision!==state.revision||
     !Array.isArray(state.players))return null;
  const team=state.coop?0:state.side;
  const player=state.players.find(p=>p.id===candidate.actor&&p.side===team);
  if(!player)return null;
  const target=state.players.find(p=>p.id===candidate.target&&p.side===team&&p.id!==player.id);
  const targetOk=player.id===state.owner&&target&&Math.hypot(target.x-player.x,target.y-player.y)<=8.1;
  return {id:room,side:state.side,revision:state.revision,actor:player.id,target:targetOk?target.id:0,
   lane:['left','center','right'].includes(candidate.lane)?candidate.lane:'center'};
 }
 function saveFieldDraft(){
  if(!seat||!v||terminal||committed||syncing)return;
  const choice=fieldDraft({id:seat.id,side:v.side,revision:v.revision,actor:Number($('actor').value),target:Number($('target').value),lane:$('lane').value},v,seat.id);
  if(choice)try{sessionStorage.setItem(fieldDraftKey,JSON.stringify(choice));}catch{}
 }
 function readFieldDraft(){
  try{return fieldDraft(JSON.parse(sessionStorage.getItem(fieldDraftKey)),v,seat?.id);}catch{return null;}
 }
 function render(fresh=false){
  if($('stage'))$('stage').classList.toggle('live-match',!!(seat&&v?.joined));
  $('home').hidden=!!seat;$('leave').hidden=!seat;$('match').hidden=!v?.joined||terminal;
  paintRetry();
  const wait=$('field-wait'),lobby=fieldLobbyState(seat,v,terminal);
  if(wait){wait.hidden=!lobby;if(lobby){
   if($('field-wait-title').textContent!==lobby.heading)$('field-wait-title').textContent=lobby.heading;
   if($('field-wait-steps').textContent!==lobby.steps)$('field-wait-steps').textContent=lobby.steps;
  }}
  $('guest-recent').hidden=!!seat||!readRecentGuest();
  const hasLink=!!(seat?.guestToken&&!v?.joined&&!terminal&&!seat.guest);
  const canRenew=!!(seat?.accounts&&v?.accounts&&v.side===0&&!v.joined&&!terminal&&!hasLink);
  $('invite').hidden=!(hasLink||canRenew);
  const matchBadge=$('field-room-badge'),waitingBadge=$('field-wait-room'),label=roomBadge(seat?.id);
  if(matchBadge)matchBadge.textContent=label;
  const roomTime=$('field-room-time'),expiry=roomTimeLeft(v?.expires);
  if(roomTime){roomTime.hidden=!expiry;roomTime.textContent=expiry;}
  const continuity=fieldSeatContinuity(v,terminal),seatMode=$('field-seat-mode');
  if(seatMode){seatMode.hidden=!continuity;if(continuity){
   if(seatMode.textContent!==continuity.label)seatMode.textContent=continuity.label;
   if(seatMode.title!==continuity.detail)seatMode.title=continuity.detail;
  }}

  if(waitingBadge)waitingBadge.textContent=[label,expiry].filter(Boolean).join(' · ');
  if($('invite-link'))$('invite-link').hidden=!hasLink;
  if($('invite-restore'))$('invite-restore').hidden=!canRenew;
  if($('reinvite'))$('reinvite').disabled=inviteBusy;
  $('link').value=hasLink?location.origin+'/field#match='+seat.id+'&invite='+seat.guestToken+(seat.accounts?'&account=1':''):'';
  const share=$('share');
  if(share)share.hidden=!hasLink||!shareable($('link').value);
  const replay=$('field-replay');
  if(replay)replay.hidden=!canReplay();

  const final=fieldFinal(v),record=$('field-final'),controls=$('field-controls');
  record.hidden=!final;controls.hidden=!!final;
  renderFieldJournal(v);
  if(final){
   $('field-final-heading').textContent=final.title;
   $('field-final-score').textContent=final.score;
   $('field-final-teams').textContent=final.teams;
   const stats=finalFieldStats(v),details=$('field-final-stats');
   details.hidden=!stats;details.textContent=stats?.join(' · ')??'';
   const work=$('field-coop-final'),contributions=coopContributions(v);
   if(work){
    work.hidden=!contributions.length;
    work.replaceChildren(...contributions.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
   }

  }
  const offline=navigator.onLine===false;
  const turnBadge=$('field-turn-badge'),turnNow=fieldTurnBadge(v,{sending:committed,reconciling:syncing,ended:terminal,offline});
  if(turnBadge){
   turnBadge.hidden=!turnNow;turnBadge.dataset.kind=turnNow?.kind??'';
   const label=turnNow?.text??'';if(turnBadge.textContent!==label)turnBadge.textContent=label;
  }
  if(!v?.joined||terminal)return;
  $('score').textContent=(v.coop?'Вы ':'Хозяева ')+v.score[0]+' : '+v.score[1]+(v.coop?' ИИ':' Гости');
  $('seat').textContent=v.coop?(v.side===0?'Ты начинаешь.':'Ты ходишь вторым.')+' Оба управляете синей командой.':(v.side===0?'Твоя команда: хозяева.':'Твоя команда: гости.');
  const seatHelp=$('field-seat-help');
  if(seatHelp){seatHelp.hidden=!continuity;if(continuity&&seatHelp.textContent!==continuity.detail)seatHelp.textContent=continuity.detail;}

  $('turn').textContent=final?'Финальный свисток':fieldClock(v);
  const direction=fieldAttack(v),attack=$('field-direction');
  attack.hidden=!direction;
  const attackLabel=direction==='right'?'Атака вправо →':direction==='left'?'← Атака влево':'';
  if(attack.textContent!==attackLabel)attack.textContent=attackLabel;
  const pitch=$('pitch');
  if(direction)pitch.dataset.attackGoal=direction;
  else delete pitch.dataset.attackGoal;
  $('last').textContent=v.last;
  const players=v.players.filter(p=>p.side===myTeam()),owner=v.players.find(p=>p.id===v.owner);
  const old=Number($('actor').value), a=players.find(p=>p.id===old);
  const auto=owner.side===myTeam()?owner:players.slice().sort((x,y)=>gap(x,owner)-gap(y,owner))[0];
  const draft=fresh?readFieldDraft():null;
  const actor=(draft?players.find(p=>p.id===draft.actor):null)??(fresh&&(a?.id!==owner.id&&owner.side===myTeam())?auto:a??auto);
  if(draft)$('lane').value=draft.lane;
  if(fresh||!a)options($('actor'),players.map(p=>({id:p.id,label:'№'+p.number+' '+p.role})),actor.id);
  const allowed=v.joined&&!v.done&&!committed&&!syncing&&!terminal&&!offline&&v.sideToAct===v.side,ours=actor.id===owner.id, withRivals=owner.side!==myTeam();
  const fieldLength=direction==='right'?20-actor.x:actor.x;
  $('actor').disabled=!allowed;
  const legalMovement=v.movement?.[actor.id];
  const rangeSteps=fieldShotRangeSteps(legalMovement,direction,allowed&&ours?actor:null);
  const tackleSteps=fieldTackleRangeSteps(legalMovement,allowed&&withRivals?actor:null,owner);
  const carry=allowed&&ours&&v.carryPreview?.actor===actor.id&&Array.isArray(v.carryPreview.escape)?v.carryPreview:null;
  const carryFoe=carry?v.players.find(p=>p.id===carry.pressure&&p.side!==actor.side):null;
  const escape=carryFoe?movementMarkers(legalMovement,key=>carry.escape.includes(key)?key:null).filter(Boolean):[];

  for(const b of document.querySelectorAll('[data-move]')){
   const blocked=legalMovement!=null&&!(Array.isArray(legalMovement)?legalMovement.includes(b.dataset.move):Object.hasOwn(legalMovement,b.dataset.move));
   b.disabled=!allowed||blocked;
   b.title=allowed&&blocked?'Край поля или занятая позиция':escape.includes(b.dataset.move)?'Выйти из зоны отбора':rangeSteps.includes(b.dataset.move)?'Шаг на дистанцию удара':tackleSteps.includes(b.dataset.move)?'Шаг на дистанцию отбора':'';
  }
  $('take').disabled=!allowed||!withRivals||!fieldTakeAllowed(actor,owner,v.takePreview);
  const passPreview=v.passPreview?.actor===actor.id&&v.passPreview.targets?v.passPreview:null;
  const passOptions=players.filter(p=>p.id!==actor.id&&(passPreview?Object.hasOwn(passPreview.targets,p.id):gap(p,actor)<=8.1));
  const cover=allowed&&withRivals?fieldTackleCandidate(players,actor,owner,v.takePreview):null;
  const decision=$('field-decision'),tip=fieldDecision({allowed,ours,withRivals,fieldLength,actor,owner,take:!$('take').disabled,pass:passOptions.length>0,nearby:!!cover});
  const ownerChoice=$('field-select-owner');
  ownerChoice.hidden=!(allowed&&!ours&&!withRivals||cover);
  const ownerLabel=cover?'К защитнику №'+cover.number:'Выбрать №'+owner.number;
  if(ownerChoice.textContent!==ownerLabel)ownerChoice.textContent=ownerLabel;
  const chosen=draft?.target??(fresh?0:Number($('target').value));
  options($('target'),[{id:0,label:'Выбрать'},...passOptions.map(p=>{const risk=fieldPassStatus(v.players,p,passPreview);return {id:p.id,label:'№'+p.number+' '+p.role+(risk?' · '+risk:'')+(fieldInShotRange(direction,p)?' · зона удара':'')};})],chosen);
  $('target').disabled=!allowed||!ours||!passOptions.length;
  $('pass').disabled=$('target').disabled||$('target').value==='0';
  $('lane').disabled=$('shot').disabled=!allowed||!ours||fieldLength>6;$('hold').disabled=!allowed||!ours;
  for(const option of $('lane').options){
   const label={left:'Верх',center:'Центр',right:'Низ'}[option.value];
   const pct=!$('shot').disabled&&v.shotPreview?.actor===actor.id?v.shotPreview.lanes?.[option.value]:null;
   const next=label+(Number.isInteger(pct)&&pct>=8&&pct<=91?' · '+pct+'%':'');
   if(option.text!==next)option.text=next;
  }
  const suggest=v.coop&&v.joined&&!v.done&&v.sideToAct!==v.side&&!v.hint;
  const hintTargets=owner.side===0?players.filter(p=>p.id!==owner.id&&gap(owner,p)<=8.1):players;
  if($('hints')){
  $('hints').hidden=!(suggest||v.hint);
  $('hint-controls').hidden=!suggest;
  $('hint-use').hidden=!(allowed&&v.hint&&v.hint.seat!==v.side);
  options($('hint-player'),hintTargets.map(p=>({id:p.id,label:'№'+p.number+' '+p.role})),Number($('hint-player').value));
  $('hint-send').disabled=hintBusy||syncing||offline||!hintTargets.length;
  const suggestion=v.hint&&players.find(p=>p.id===v.hint.player);
  const hintText=suggestion?(v.hint.seat===v.side?'Твоя подсказка: ':'Подсказка друга: ')+(v.hint.type==='pass'?'пас №':'прессинг игроком №')+suggestion.number+'.':suggest?(owner.side===0?'Предложи, кому пасовать.':'Подскажи, кем идти в прессинг.'):'';
  if($('hint-text').textContent!==hintText)$('hint-text').textContent=hintText;
  }
  const target=allowed&&ours?Number($('target').value):0;
  const clear=$('field-clear-target');
  if(clear){
   clear.hidden=!target;
   const name=$('shot').disabled?'Снять адресата':'К прицелу';
   if(clear.textContent!==name)clear.textContent=name;
   clear.setAttribute('aria-label',$('shot').disabled?'Снять адресата паса':'Снять адресата и вернуться к прицелу');
  }

  const aim=shotPoint(direction,$('lane').value,actor,!$('shot').disabled&&!target);
  const receiver=target?passOptions.find(p=>p.id===target):null;
  const passDirection=fieldPassDirection(direction,actor,receiver);
  const interceptor=receiver?fieldPassBlocker(v.players,actor,receiver,passPreview):null;
  const pressure=!interceptor?fieldReceiverPressure(v.players,receiver,passPreview):null;
  const other=$('field-open-receiver');
  const free=interceptor||pressure?fieldOpenReceiver(v.players,actor,target,passPreview):null;
  if(other){
   other.hidden=!free;
   const freeDirection=fieldPassDirection(direction,actor,free);
   const label=free?'К №'+free.number+' · '+(fieldInShotRange(direction,free)?'зона удара':freeDirection||'свободно'):'';
   if(other.textContent!==label)other.textContent=label;
   other.onclick=free?()=>{if(v?.sideToAct===v?.side&&!$('target').disabled&&$('target').value===String(target)&&selectPass(free.id))$('pass').focus();}:null;
  }
  const selectedPass=receiver&&passDirection?'Пас '+passDirection+' к №'+receiver.number:'';
  const cue=interceptor?(selectedPass?selectedPass+' перекрыт: соперник №'+interceptor.number+'.':'Соперник №'+interceptor.number+' перекрывает пас.'):
   selectedPass?selectedPass+(fieldInShotRange(direction,receiver)?' · линия свободна, в зону удара.':' · линия свободна.')+(pressure?' После приёма №'+pressure.number+' сможет отобрать.':''):(aim&&fieldShotCue(v.shotPreview,actor.id,$('lane').value))||(rangeSteps.length?'Золотая точка: шаг на дистанцию удара. Удержи мяч до своего хода.':tackleSteps.length?'Голубая точка: шаг к мячу. Соперник может сменить позицию.':carryFoe?'№'+carryFoe.number+' может отобрать мяч. '+(escape.length?'Зелёные точки выводят из зоны отбора.':'Шаг не выводит из зоны отбора. Ищи пас.'):tip);
  decision.hidden=!cue;
  if(decision.textContent!==cue)decision.textContent=cue;
  draw(actor.id,v.owner,v.players,v.hint,target,allowed&&!target?legalMovement:null,aim,$('lane').value,interceptor,free,v.shotPreview,rangeSteps,tackleSteps,fieldDefenceGuide(actor,owner,allowed,!$('take').disabled),pressure,escape);
 }
 const fieldRequestDeadline=7000;
 async function fieldJSON(path,init){
  const controller=typeof AbortController==='function'?new AbortController():null;
  let clock;
  try{
   return await Promise.race([
    (async()=>{const r=await fetch(path,{...init,...(controller?{signal:controller.signal}:{})});return [r,await r.json()];})(),
    new Promise((_,reject)=>{clock=setTimeout(()=>{controller?.abort();reject(Error('Field request timed out'));},fieldRequestDeadline);})
   ]);
  }finally{clearTimeout(clock);}
 }
 async function req(tail,method='GET',cmd){
  return fieldJSON(seat?'/api/field/'+seat.id+tail:'/api/field'+tail,{method,cache:'no-store',headers:{...(seat?.token?{Authorization:'Bearer '+seat.token}:{}),...(cmd?{'Content-Type':'application/json'}:{})},body:cmd?JSON.stringify(cmd):undefined});
 }
 function schedule(){clearTimeout(timer);timer=0;if(!globalThis.document?.hidden&&seat&&!v?.done&&!terminal&&navigator.onLine!==false)timer=setTimeout(refresh,1750);}
 function paintRetry(){
  const retry=$('field-retry');
  if(!retry)return;
  const visible=!!(seat&&syncing&&!terminal&&!v?.done);
  if(!visible&&!retry.hidden&&document.activeElement===retry)$('status').focus();
  retry.hidden=!visible;
  retry.disabled=busy||committed||navigator.onLine===false;
 }
 function retryMatch(){
  if(!seat||!syncing||busy||committed||terminal||v?.done||navigator.onLine===false)return;
  clearTimeout(timer);
  notice('Сверяем эту комнату с сервером…');
  return refresh();
 }
 function lost(message){
  if(!seat)return;
  syncing=true;notice(message);render();
 }
 function resumeSync(){
  if(globalThis.document?.hidden){clearTimeout(timer);timer=0;return;}
  if(!seat){if(navigator.onLine!==false)void accountRooms();return;}
  if(terminal||v?.done)return;
  if(navigator.onLine===false){clearTimeout(timer);lost('Нет связи. Ходы недоступны до синхронизации.');return;}
  clearTimeout(timer);if(committed){schedule();return;}
  lost('Сверяем ход с сервером…');return refresh();
 }
 function adjacentViews(a,b){
  return a?.joined&&b?.joined&&b.turn>a.turn&&b.turn-a.turn<=(a.coop?2:1)&&
   a.half===b.half&&a.score.every((n,i)=>n===b.score[i]);
 }
 function playerTransitions(a,b){
  if(!adjacentViews(a,b))return [];
  const before=new Map(a.players.map(p=>[p.id,p]));
  return b.players.flatMap(p=>{const start=before.get(p.id);
   return start&&gap(start,p)>.08?[[p.id,start,p]]:[];});
 }
 function animatePlayers(elements,motion){
  const elapsed=performance.now()-motion.time;
  if(elapsed>=280||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const byId=new Map(elements.filter(x=>x.dataset.player).map(x=>[Number(x.dataset.player),x]));
  for(const [id,a,b] of motion.steps){
   const g=byId.get(id);if(!g)continue;
   const baseCel=g.querySelector('.network-player-cel');
   if(baseCel){
    const running=selectedPlayerCel(b,$('pitch').dataset.playerArt,!baseCel.classList.contains('network-team-cel'),true);
    if(running){
     if(b.x>a.x)running.setAttribute('transform','scale(-1 1)');
     g.append(running);g.classList.add('field-cel-moving');
     setTimeout(()=>{running.remove();g.classList.remove('field-cel-moving');},280-Math.max(0,elapsed));
    }
   }
   const link=document.createElementNS(NS,'animateTransform'),t=Math.max(0,elapsed/280);
   for(const [k,v] of Object.entries({attributeName:'transform',type:'translate',from:(a.x+(b.x-a.x)*t)+' '+(a.y+(b.y-a.y)*t),to:b.x+' '+b.y,dur:(280-elapsed)+'ms',begin:'indefinite'}))link.setAttribute(k,v);
   g.append(link);link.beginElement?.();
  }
 }
 function onFieldReplayPoint(p){
  return p&&Number.isFinite(p.x)&&p.x>=.5&&p.x<=19.5&&Number.isFinite(p.y)&&p.y>=.5&&p.y<=11.5;
 }
 function savedBallReplay(state){
  if(!state?.joined||!Number.isInteger(state.turn)||state.turn<1||state.turn>28||
     !Array.isArray(state.events)||state.events.length!==state.turn)return null;
  const count=state.coop===true?2:1,first=Math.max(0,state.turn-count);
  for(let i=state.turn-1;i>=first;i--){
   const e=state.events[i];
   if(e?.turn!==i+1||![0,1].includes(e.side))return null;
   const goal=e.action==='shot'&&e.goalFlight;
   if(goal&&onFieldReplayPoint(goal.start)&&[.1,19.9].includes(goal.end?.x)&&[4.7,6,7.3].includes(goal.end?.y))
    return {start:goal.start,end:goal.end,goal:true};
  }
  for(let i=state.turn-1;i>=first;i--){
   const e=state.events[i],leg=e.action==='pass'?e.passFlight:e.action==='shot'?e.saveFlight:null;
   if(!onFieldReplayPoint(leg?.start)||!onFieldReplayPoint(leg?.end))continue;
   if(onFieldReplayPoint(leg.via))return {start:leg.start,via:leg.via,end:leg.end};
   if(state.turn!==14&&state.turn===i+2&&state.events[i+1]?.action==='take'){
    const owner=state.players?.find(p=>p.id===state.owner);
    if(onFieldReplayPoint(owner)&&gap(owner,leg.end)>=.08)return {start:leg.start,via:leg.end,end:{x:owner.x,y:owner.y}};
   }
   return {start:leg.start,end:leg.end};
  }
  return null;
 }
 function ballTransition(a,b){
  if(a?.joined&&b?.joined&&b.turn>a.turn&&b.turn-a.turn<=(a.coop?2:1)&&Array.isArray(b.events)){
   const e=b.events.slice(a.turn,b.turn).reverse().find(e=>e?.action==='shot'&&e.goalFlight&&[0,1].includes(e.side)&&
    e.turn>a.turn&&e.turn<=b.turn&&b.score[e.side]===a.score[e.side]+1);
   const start=e?.goalFlight.start,end=e?.goalFlight.end;
   if(start&&end&&Number.isFinite(start.x)&&start.x>=.5&&start.x<=19.5&&Number.isFinite(start.y)&&start.y>=.5&&start.y<=11.5&&
     [.1,19.9].includes(end.x)&&[4.7,6,7.3].includes(end.y))return {start,end,goal:true};
  }
  if(!adjacentViews(a,b))return null;
  const start=a.players.find(p=>p.id===a.owner),end=b.players.find(p=>p.id===b.owner);
  const event=b.events?.[a.turn],leg=event?.passFlight;
  const onField=onFieldReplayPoint;
  const save=event?.saveFlight;
  if(event?.turn===a.turn+1&&event.action==='shot'&&onField(save?.start)&&onField(save?.end)&&start&&gap(start,save.start)<.08)
   return onField(save.via)?{start:save.start,via:save.via,end:save.end}:{start:save.start,end:save.end};
  if(event?.turn===a.turn+1&&event.action==='pass'&&onField(leg?.start)&&onField(leg?.end)&&start&&gap(start,leg.start)<.08){
   if(b.turn===a.turn+2&&onField(end)&&gap(leg.end,end)>=.08)
    return {start:leg.start,via:leg.end,end:{x:end.x,y:end.y}};
   return {start:leg.start,end:leg.end};
  }
  if(!start||!end||gap(start,end)<.08)return null;
  return {start,end};
 }
 function flyBall(motion){
  const layer=$('ball-flight');if(!layer)return;
  layer.replaceChildren();
  if(!motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const {start,end,goal,via}=motion,b=document.createElementNS(NS,'circle');
  for(const [k,v] of Object.entries({cx:end.x+(goal?0:.39),cy:end.y+(goal?0:.38),r:.19,fill:'#fff2a0',stroke:'#534b27','stroke-width':.07}))b.setAttribute(k,v);
  for(const [attr,d,offset] of [['cx','x',.39],['cy','y',.38]]){
   const a=document.createElementNS(NS,'animate');
   for(const [k,v] of Object.entries({attributeName:attr,from:start[d]+offset,to:end[d]+(goal?0:offset),dur:'280ms',begin:'indefinite',fill:'freeze'}))a.setAttribute(k,v);
   if(via){
    a.removeAttribute('from');a.removeAttribute('to');
    a.setAttribute('values',[start[d],via[d],end[d]].map(x=>x+offset).join(';'));
    a.setAttribute('keyTimes','0;.68;1');
   }
   b.append(a);
  }
  layer.append(b);
  for(const a of b.children)a.beginElement?.();
  setTimeout(()=>b.remove(),300);
 }
 function goalSides(a,b){
  if(!a?.joined||!b?.joined||b.turn<=a.turn||b.turn-a.turn>(a.coop?2:1)||
     !a.score.every((x,i)=>Number.isInteger(b.score[i]-x)&&b.score[i]-x>=0&&b.score[i]-x<=1))return [];
  if(a.half!==1&&a.half!==2)return [];
  return a.score.flatMap((n,i)=>b.score[i]===n+1?[(i===0)===(a.half===1)?'right':'left']:[]);
 }
 function showGoals(sides,motion){
  if(!sides.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const side of sides){
   const arrival=motion?.goal&&side===(motion.end.x>10?'right':'left')?280:0;
   const net=$('goal-'+side);if(!net)continue;
   net.getAnimations?.().forEach(a=>a.cancel());
   net.animate?.([{opacity:.18,transform:'scale(.82)'},{opacity:1,transform:'scale(1.09)',offset:.3},{opacity:.18,transform:'scale(1)'}],{duration:640,delay:arrival,easing:'ease-out'});
  }
 }
 function canReplay(){
  return !!(lastMotion&&lastMotion.seat===seat&&v?.joined&&v.turn===lastMotion.turn&&!committed&&!syncing&&!terminal&&
   !matchMedia('(prefers-reduced-motion: reduce)').matches);
 }
 function replayMotion(){
  if(!canReplay())return;
  const {motion,steps,goals}=lastMotion;
  playerMotion=steps.length?{time:performance.now(),steps}:null;
  render();flyBall(motion);showGoals(goals,motion);
 }
 function apply(d){
  if(v&&d.revision<=v.revision)return;
  const fresh=!v||v.turn!==d.turn, motion=ballTransition(v,d), steps=playerTransitions(v,d), goals=goalSides(v,d);
  if(fresh){
   const saved=!v?savedBallReplay(d):null;
   const recorded=motion??saved;
   lastMotion=recorded||steps.length||goals.length?{seat,turn:d.turn,motion:recorded,steps,
    goals:saved?.goal?[saved.end.x>10?'right':'left']:goals}:null;
   playerMotion=steps.length?{time:performance.now(),steps}:null;
  }
  v=d;status();render(fresh);if(fresh&&!globalThis.document?.hidden){flyBall(motion);showGoals(goals,motion);}
 }
 async function missingAccountSession(before){
  if(!before?.accounts||before.token)return false;
  try{
   const [r,result]=await fieldJSON('/api/field/account',{cache:'no-store'});
   return r.ok&&seat===before&&typeof result?.signedIn==='boolean'?!result.signedIn:null;
  }catch{return null;}
 }
 async function refresh(){
  if(globalThis.document?.hidden||!seat||busy||committed||terminal||navigator.onLine===false)return;
  const before=seat,epoch=fieldWriteEpoch,current=()=>seat===before&&epoch===fieldWriteEpoch;
  busy=true;if(syncing)paintRetry();
  try{
   const joining=seat.guest&&!seat.joined,[r,d]=await req(joining?'/join':'',joining?'POST':'GET');
   if(!current())return;
   if(!r.ok){
    if(d.error==='sign_in'){
     terminal=true;$('guest-signin').hidden=false;notice('Войди через ChatGPT, чтобы занять место в этой комнате.'+(inviteOnlyInUrl?' После входа снова открой исходную ссылку от друга.':''));
    }else if(d.error==='distinct_accounts'){
     terminal=true;$('guest-signout').hidden=false;notice('Хозяин и гость должны войти под разными аккаунтами ChatGPT.');
    }else if(d.error==='invite_claimed'){
     terminal=true;notice('Гостевое место принадлежит другому аккаунту.');
    }else if(r.status===404){
     const expired=await missingAccountSession(before);
     if(!current())return;
     if(expired===null){lost('Не удалось проверить вход. Сверь матч после восстановления связи.');return;}
     terminal=true;
     if(expired){$('guest-signin').hidden=false;notice('Вход истёк. Войди в тот же аккаунт ChatGPT, чтобы продолжить матч.');}
     else notice('Приглашение недействительно или матч не принадлежит этому аккаунту.');
    }
    else lost('Связь с комнатой временно недоступна.');
    if(terminal)render();
    return;
   }
   if(navigator.onLine===false)return;
   if(!Array.isArray(d.players)){lost('Сервер не прислал состояние комнаты.');return;}
   const recovered=syncing;syncing=false;
   if(joining){seat.joined=true;if(d.accounts){seat.accounts=true;delete seat.token;}preserveInvite();}apply(d);
   if(recovered)render();
   if(!committed)status();
  }catch{if(current())lost('Нет связи. Матч можно продолжить после подключения.');}
  finally{busy=false;if(syncing)paintRetry();schedule();}
 }
 async function move(action,extra){
  if(!v?.joined||v.done||v.side!==v.sideToAct||committed||syncing||terminal||navigator.onLine===false)return;
  const before=seat,requestedTurn=v.turn;++fieldWriteEpoch;
  committed=true;render();
  try{const [r,d]=await req('/move','POST',{turn:requestedTurn,actor:Number($('actor').value),action,...extra});if(seat!==before)return;
    if((r.ok||r.status===409)&&Array.isArray(d.players)){
     apply(d);
     if(!r.ok)notice(v.turn>requestedTurn?'Ход уже сделан. Показано актуальное поле.':'Этот ход недоступен. Попробуй другое действие.');
    }
    else lost('Ход пока не подтверждён. Сверяю состояние.');
  }catch{if(seat===before)lost('Ход пока не подтверждён. Сверяю состояние.');}
  finally{committed=false;render();if(seat===before)schedule();}
 }
 async function accountRooms(){
  if(seat)return;
  const request=++roomsRequest,current=()=>request===roomsRequest&&!seat;
  const reload=$('rooms-refresh'),note=$('rooms-status'),direct=$('rooms-direct');
  reload.disabled=true;
  if(direct){direct.hidden=true;direct.onclick=null;}
  try{
   const [r,d]=await fieldJSON('/api/field/account',{cache:'no-store'});
   if(!r.ok)throw Error('account rooms');
   if(!current())return;
   if(typeof d?.signedIn!=='boolean'||!Array.isArray(d.rooms))throw Error('account rooms');
   signedIn=d.signedIn;
   $('signin').hidden=signedIn;
   $('lobby-signout').hidden=!signedIn;
   const rooms=signedIn?d.rooms.filter(x=>/^[a-f0-9]{24}$/.test(x?.id??'')&&Array.isArray(x.score)&&x.score.length===2&&x.score.every(Number.isSafeInteger)):[];
   // Keep server order among rooms at the same stage, but never bury a playable turn below completed matches.
   const priority=x=>x.done?3:!x.joined?2:x.yourTurn===true?0:1;
   rooms.sort((a,b)=>priority(a)-priority(b));
   const turns=rooms.filter(x=>x.joined===true&&x.done===false&&x.yourTurn===true);
   const openRoom=x=>{if(!current())return;seat={id:x.id,accounts:true};terminal=false;v=null;keep();render();void refresh();};
   $('account-rooms').hidden=!rooms.length;
   note.textContent=!signedIn?'Войди в тот же аккаунт ChatGPT, чтобы продолжить сетевой матч на другом устройстве.':!rooms.length?'Сохранённых матчей пока нет.':turns.length>1?'Твой ход в нескольких матчах. Выбери нужный.':'';
   if(direct&&turns.length===1){direct.hidden=false;direct.onclick=()=>openRoom(turns[0]);}
   $('account-list').replaceChildren(...rooms.map(x=>{
    const li=document.createElement('li'),b=document.createElement('button');
    const state=x.done?'Завершён':!x.joined?'Ждём друга':x.yourTurn?'Твой ход':x.coop?'Ход товарища':'Ход соперника';
    b.textContent=roomBadge(x.id)+' · '+state+' · '+(x.coop?'Вместе против ИИ':'Друг против друга')+' · '+x.score.join(' : ')+(x.joined&&!x.done?(x.coop?' · раунд ':' · ход ')+displayedTurn(x.turn,x.coop):'');
    const time=roomTimeLeft(x.expires);if(time)b.append(document.createElement('br'),document.createTextNode(time));
    b.classList.toggle('room-your-turn',x.yourTurn===true);
    b.onclick=()=>openRoom(x);li.append(b);return li;
   }));
  }catch{
   if(current()){ $('account-rooms').hidden=true;$('lobby-signout').hidden=true;note.textContent='Не удалось загрузить список матчей. Обнови его вручную.'; }
  }finally{if(request===roomsRequest)reload.disabled=false;}
 }
 $('rooms-refresh').onclick=()=>void accountRooms();
 const pasteForm=$('invite-paste');
 if(pasteForm)pasteForm.addEventListener('submit',e=>{
  e.preventDefault();if(seat||busy)return;
  const field=$('invite-paste-url'),status=$('invite-paste-status'),target=pastedInvite(field.value,location.origin);
  if(!target){field.setAttribute('aria-invalid','true');status.textContent='Нужна полная ссылка-приглашение из онлайн 11×11 этой игры.';field.focus();return;}
  field.removeAttribute('aria-invalid');field.value='';status.textContent='';
  history.replaceState(null,'',target);location.reload();
 });

 $('rooms-panel').addEventListener('toggle',()=>{if($('rooms-panel').open&&!$('rooms-refresh').disabled)void accountRooms();});
 async function create(accounts){
  if(busy||seat)return;
  const guest=$('create'),account=$('create-account'),trigger=accounts?account:guest,label=trigger.textContent;
  busy=true;guest.disabled=account.disabled=true;
  trigger.textContent='Создаём комнату…';trigger.setAttribute('aria-busy','true');
  notice('Создаём комнату. Ссылка появится здесь, когда сервер подтвердит создание.');
  try{
   const [r,d]=await req(accounts?'/account':'','POST',{coop:$('mode').value==='coop'});
   if(r.status===401){$('signin').hidden=false;notice('Для матча с аккаунтами сначала войди через ChatGPT.');return;}
   const created={id:d?.id,...(accounts?{accounts:true}:{token:d?.host}),guestToken:d?.guest};
   if(!r.ok||!roomOk(created)||!/^[a-f0-9]{48}$/.test(created.guestToken??''))throw Error('create');
   seat=created;keep();render();
   notice('Комната создана. Отправь ссылку другу.');
  }catch{notice('Сервер не подтвердил создание комнаты. Ссылки пока нет.');}
  finally{
   busy=false;guest.disabled=account.disabled=false;
   trigger.textContent=label;trigger.removeAttribute('aria-busy');
   if(seat)void refresh();
  }
 }
 $('create').onclick=()=>create(false);$('create-account').onclick=()=>create(true);
 if($('hint-send'))$('hint-send').onclick=async()=>{
  if(!v?.coop||v.done||!v.joined||v.side===v.sideToAct||v.hint||hintBusy||syncing||terminal||navigator.onLine===false)return;
  const who=seat,owner=v.players.find(p=>p.id===v.owner);hintBusy=true;render();
  try{const [res,d]=await req('/hint','POST',{turn:v.turn,player:Number($('hint-player').value),type:owner.side===0?'pass':'press'});if(seat!==who)return;
   if(Array.isArray(d.players))apply(d);
   if(!res.ok)notice('Подсказку не приняли. Возможно, ход уже сделан.');
  }catch{notice('Не удалось отправить подсказку.');}
  finally{hintBusy=false;render();if(seat===who)schedule();}
 };
 if($('hint-use'))$('hint-use').onclick=()=>{
  if(!v?.hint||v.hint.seat===v.side||v.sideToAct!==v.side)return;
  $('actor').value=String(v.hint.type==='pass'?v.owner:v.hint.player);render();
  if(v.hint.type==='pass'){selectPass(v.hint.player);if(!$('pass').disabled)$('pass').focus();}
  else $('actor').focus();
 };
 if($('reinvite'))$('reinvite').onclick=async()=>{
  if(inviteBusy||!seat?.accounts||!v?.accounts||v.side!==0||v.joined||seat.guestToken||terminal)return;
  const before=seat;inviteBusy=true;render();
  try{
   const [r,d]=await req('/reinvite','POST',{revision:v.revision});
   if(seat!==before)return;
   if(!r.ok||!(/^[a-f0-9]{48}$/.test(d.guest??''))){
    notice('Не удалось обновить ссылку. Проверь, не вошёл ли уже друг.');return;
   }
   seat.guestToken=d.guest;keep();notice('Новая ссылка готова. Отправь её другу.');
  }catch{if(seat===before)notice('Нет связи. Попробуй обновить ссылку ещё раз.');}
  finally{inviteBusy=false;render();if(seat===before)schedule();}
 };
 function shareable(url){
  if(!url||typeof navigator.share!=='function')return false;
  try{return !navigator.canShare||navigator.canShare({url});}catch{return false;}
 }
 function currentInvite(){
  const url=$('link').value;
  return seat?.guestToken&&!seat.guest&&!v?.joined&&!terminal&&url?url:'';
 }
 async function copyInvite(){
  const url=currentInvite();if(!url)return;
  try{await navigator.clipboard.writeText(url);if(currentInvite()===url)notice('Ссылка скопирована. Отправь её другу.');}
  catch{if(currentInvite()===url){$('link').focus();$('link').select();notice('Скопируй выделенную ссылку.');}}
 }
 async function openShareInvite(){
  const url=currentInvite();if(!url||!shareable(url))return;
  try{await navigator.share({title:'Rising Stars: матч с другом',url});}
  catch(err){if(err?.name!=='AbortError'&&currentInvite()===url)notice('Не удалось открыть меню отправки. Можно скопировать ссылку.');}
 }
 $('copy').onclick=copyInvite;
 if($('share'))$('share').onclick=openShareInvite;
 function returnToLobby(){
  clearTimeout(timer);if(!terminal)storeRecentGuest(seat);seat=null;v=null;terminal=false;syncing=false;playerMotion=null;lastMotion=null;
  try{sessionStorage.removeItem(k);sessionStorage.removeItem(fieldDraftKey);}catch{}
  clearInvite();inviteOnlyInUrl=false;$('guest-signin').hidden=$('guest-signout').hidden=true;notice('');render();void accountRooms();
 }
 $('leave').onclick=returnToLobby;
 $('field-again').onclick=()=>{
  if(!seat||!fieldFinal(v)||terminal||committed||busy)return;
  const mode=v.coop?'coop':'versus',withAccounts=seat.accounts===true;
  returnToLobby();
  $('mode').value=mode;describeMode();
  notice('Режим сохранён. Создай новую комнату и отправь другу новую ссылку.');
  $(withAccounts?'create-account':'create').focus();
 };
 $('guest-resume').onclick=()=>{
  if(seat)return;const recent=readRecentGuest();if(!recent)return;
  seat=recent;v=null;terminal=false;keep();render();void refresh();
 };
 $('guest-forget').onclick=()=>{
  if(seat)return;
  try{sessionStorage.removeItem(recentKey);}catch{}
  render();
 };
 $('field-replay').onclick=replayMotion;
 const artToggle=$('field-art-toggle');
 artToggle.setAttribute('aria-pressed',String(fullTeamArt));
 artToggle.onclick=()=>{
  fullTeamArt=!fullTeamArt;
  artToggle.setAttribute('aria-pressed',String(fullTeamArt));
  try{localStorage.setItem(artModeKey,fullTeamArt?'1':'0');}catch{}
  render();
 };
 function clearFieldTarget(target,lane,redraw,remember){
  if(target.disabled||Number(target.value)<=0)return false;
  target.value='0';redraw();remember();(lane.disabled?target:lane).focus?.({preventScroll:true});return true;
 }
 const clearTargetControl=$('field-clear-target');
 if(clearTargetControl)clearTargetControl.onclick=()=>clearFieldTarget($('target'),$('lane'),render,saveFieldDraft);
 function selectPass(id){
  if($('target').disabled||!Array.from($('target').options).some(o=>o.value===String(id)&&id>0))return false;
  $('target').value=String(id);render();saveFieldDraft();return true;
 }
 function selectBallOwner(state,actor,target,redraw){
  if(!state?.joined||state.done||state.side!==state.sideToAct||actor.disabled)return false;
  const owner=state.players.find(p=>p.id===state.owner);
  if(!owner||owner.side!==fieldTeam(state)||String(owner.id)===actor.value||
     !Array.from(actor.options).some(p=>p.value===String(owner.id)))return false;
  actor.value=String(owner.id);target.value='0';redraw();actor.focus();return true;
 }
 function selectTackleCandidate(state,actor,target,redraw){
  if(!state?.joined||state.done||state.side!==state.sideToAct||actor.disabled)return false;
  const player=state.players.find(p=>String(p.id)===actor.value&&p.side===fieldTeam(state));
  const owner=state.players.find(p=>p.id===state.owner),picked=fieldTackleCandidate(state.players,player,owner,state.takePreview);
  if(!picked||!Array.from(actor.options).some(p=>p.value===String(picked.id)))return false;
  actor.value=String(picked.id);target.value='0';redraw();actor.focus();return true;
 }
 $('field-select-owner').onclick=()=>{if(selectBallOwner(v,$('actor'),$('target'),render)||selectTackleCandidate(v,$('actor'),$('target'),render))saveFieldDraft();};
 $('target').onchange=()=>{render();saveFieldDraft();};
 $('lane').onchange=()=>{render();saveFieldDraft();};
 $('actor').onchange=()=>{$('target').value='0';render();saveFieldDraft();};
 function selectShotLane(id){
  if(!['left','center','right'].includes(id)||$('shot').disabled||$('lane').disabled||Number($('target').value))return false;
  $('lane').value=id;render();saveFieldDraft();return true;
 }
 $('pitch').onclick=e=>{
  const lane=e.target.closest('[data-shot-lane]')?.dataset.shotLane;
  if(lane){selectShotLane(lane);return;}
  const p=e.target.closest('[data-player]');if(!p||$('actor').disabled)return;
  const picked=v.players.find(x=>x.id===Number(p.dataset.player));if(!picked||picked.side!==myTeam())return;
  if(Number($('actor').value)===v.owner){
   if(picked.id!==v.owner&&!selectPass(picked.id))notice('Игрок слишком далеко для паса. Выбери другого.');
   return;
  }
  $('actor').value=String(picked.id);$('target').value='0';render();saveFieldDraft();
 };
 for(const b of document.querySelectorAll('[data-move]'))b.onclick=()=>move('move',{direction:b.dataset.move});
 $('pass').onclick=()=>move('pass',{target:Number($('target').value)});
 $('shot').onclick=()=>move('shot',{lane:$('lane').value});
 $('take').onclick=()=>move('take',{});$('hold').onclick=()=>move('hold',{});
 $('field-retry').onclick=retryMatch;
 addEventListener('offline',resumeSync);
 addEventListener('online',resumeSync);
 document.addEventListener('visibilitychange',resumeSync);
 $('mode').onchange=describeMode;describeMode();render();if(seat)void refresh();else void accountRooms();
})();
