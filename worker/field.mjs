const fieldLimit=28;
const fieldRoles=['ВР','ЗЩ','ЗЩ','ЗЩ','ЗЩ','ПЗ','ПЗ','ПЗ','НП','НП','НП'];
const formations=[[1,6],[4,2],[4,4],[4,8],[4,10],[7,3],[7,6],[7,9],[9,6],[9,2],[9,10]];
const deltas={up:[0,-2],down:[0,2],west:[-2,0],east:[2,0]};
const fDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fClamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const fDir=(z,side)=>(side===0?1:-1)*(z.turn<14?1:-1);
function fieldReset(z,side){
 z.players=[0,1].flatMap(team=>formations.map(([x,y],i)=>({id:team*11+i+1,side:team,role:fieldRoles[i],number:i+1,x:fDir(z,team)===1?x:20-x,y})));
 const centre=z.players.find(x=>x.side===side&&x.number===9);
 centre.x=fDir(z,side)===1?9.5:10.5;z.owner=centre.id;
}
function fieldInitial(coop=false){
 const z={mode:'field',coop,seed:Number.parseInt(random(4),16),turn:0,join:false,score:[0,0],events:[],stats:[0,1].map(()=>({shots:0,passes:0,completedPasses:0,tackles:0})),done:false,last:coop?'Первый удар с центра у вашей команды.':'Первый удар с центра у хозяев.'};
 fieldReset(z,0);return z;
}
function fieldView(z){
 return {mode:'field',coop:z.coop===true,sideToAct:z.coop?Math.floor(z.turn/2)%2:z.turn%2,half:z.turn<14?1:2,players:z.players,owner:z.owner,last:z.last,hint:z.coop&&z.hint?.turn===z.turn?z.hint:null,stats:z.stats,events:z.events,limit:fieldLimit};
}
function fieldMovePoint(z,a,direction){
 if(!Object.hasOwn(deltas,direction))return null;
 const [dx,dy]=deltas[direction],p={x:fClamp(a.x+dx,.5,19.5),y:fClamp(a.y+dy,.5,11.5)};
 return fDistance(a,p)<.01||z.players.some(b=>b!==a&&fDistance(b,p)<.8)?null:p;
}
function fieldMovement(z,seat,activeSeat){
 if(!z.join||z.done||seat!==activeSeat)return {};
 return Object.fromEntries(z.players.filter(p=>p.side===(z.coop?0:seat)).map(p=>[p.id,
  Object.fromEntries(Object.keys(deltas).flatMap(direction=>{
   const at=fieldMovePoint(z,p,direction);return at?[[direction,at]]:[];
  }))]));
}
function laneGap(p,a,b){
 const vx=b.x-a.x,vy=b.y-a.y,along=((p.x-a.x)*vx+(p.y-a.y)*vy)/(vx*vx+vy*vy);
 if(along<=.12||along>=.94)return Infinity;
 return Math.hypot(p.x-a.x-vx*along,p.y-a.y-vy*along);
}
function fieldPassQuote(z,a,b){
 if(!a||!b||a.id!==z.owner||a.side!==b.side||a.id===b.id||fDistance(a,b)>8.1)return null;
 const blocker=z.players.map(p=>[p,p.side===a.side?Infinity:laneGap(p,a,b)]).filter(x=>x[1]<=.75)
  .sort((x,y)=>x[1]-y[1]||x[0].id-y[0].id)[0]?.[0]??null;
 return {blocker};
}
function fieldPassPreview(z,seat,activeSeat){
 if(!z.join||z.done||seat!==activeSeat)return null;
 const a=z.players.find(p=>p.id===z.owner&&p.side===(z.coop?0:seat));
 if(!a)return null;
 const targets={},pressure={};
 for(const b of z.players){
  const q=fieldPassQuote(z,a,b);if(!q)continue;
  targets[b.id]=q.blocker?.id??null;
  if(!q.blocker&&z.turn!==13&&z.turn+1<fieldLimit){
   const nearest=fieldNearestTaker(z,b);
   pressure[b.id]=nearest?.id??null;
  }
 }
 return {actor:a.id,targets,pressure};
}
function fieldShot(z,a,lane){
 const edge=fDir(z,a.side)===1?20:0,distance=Math.abs(edge-a.x),y={left:4.7,center:6,right:7.3}[lane];
 if(distance>6||!lanes.includes(lane))return null;
 const op=z.players.filter(p=>p.side!==a.side),keeper=op.find(p=>p.number===1);
 if(!keeper)return null;
 const blocker=op.filter(p=>p!==keeper&&laneGap(p,a,{x:edge,y})<.78)
  .sort((u,v)=>fDistance(a,u)-fDistance(a,v)||u.id-v.id)[0]??null;
 const closed=!!blocker,covered=Math.abs(keeper.y-y)<1;
 const chance=fClamp(.86-distance*.055-(closed?.34:0)-(covered?.28:0)+Math.min(.11,Math.abs(keeper.x-edge)*.025),.08,.91);
 return {chance,closed,covered,keeper,blocker};
}
function fieldMayTake(a,owner){
 return !!a&&!!owner&&a.side!==owner.side&&fDistance(a,owner)<=2.15;
}
function fieldNearestTaker(z,owner){
 return z.players.filter(p=>fieldMayTake(p,owner)).sort((u,v)=>fDistance(u,owner)-fDistance(v,owner)||u.id-v.id)[0]??null;
}
function fieldCarryPreview(z,seat,activeSeat){
 if(!z.join||z.done||seat!==activeSeat||z.turn===13||z.turn+1>=fieldLimit)return null;
 const a=z.players.find(p=>p.id===z.owner&&p.side===(z.coop?0:seat));
 if(!a)return null;
 const pressure=fieldNearestTaker(z,a);
 if(!pressure)return null;
 return {actor:a.id,pressure:pressure.id,escape:Object.keys(deltas).filter(direction=>{
  const at=fieldMovePoint(z,a,direction);
  return at&&!fieldNearestTaker(z,{...a,...at});
 })};
}
function fieldTakePreview(z,seat,activeSeat){
 if(!z.join||z.done||seat!==activeSeat)return null;
 const owner=z.players.find(p=>p.id===z.owner),team=z.coop?0:seat;
 if(!owner||owner.side===team)return null;
 return {owner:owner.id,eligible:z.players.filter(p=>p.side===team&&fieldMayTake(p,owner)).map(p=>p.id)};
}
function fieldShotPreview(z,seat,activeSeat){
 if(!z.join||z.done||seat!==activeSeat)return null;
 const actor=z.players.find(p=>p.id===z.owner&&p.side===(z.coop?0:seat));
 if(!actor||!fieldShot(z,actor,'center'))return null;
 const quotes=lanes.map(lane=>[lane,fieldShot(z,actor,lane)]);
 return {actor:actor.id,lanes:Object.fromEntries(quotes.map(([lane,q])=>[lane,Math.round(q.chance*100)])),
  coverage:Object.fromEntries(quotes.map(([lane,q])=>[lane,(q.closed?1:0)+(q.covered?2:0)]))};
}
const fieldTeamName=(z,side)=>z.coop?(side===0?'Ваша команда':'ИИ'):(side===0?'Хозяева':'Гости');
const fieldPlayerName=(z,p)=>'№'+p.number+' ('+fieldTeamName(z,p.side)+')';
function submitField(z,side,c){
 if(!z.join||z.done||z.turn!==c.turn||side!==z.turn%2)return false;
 const a=z.players.find(p=>p.id===c.actor&&p.side===side),owner=z.players.find(p=>p.id===z.owner);
 if(!a||!owner)return false;
 const withBall=a===owner,stat=z.stats?.[side];
 let goalFlight=null,passCompleted=null,passFlight=null,saveFlight=null;
 if(c.action==='move'){
  const p=fieldMovePoint(z,a,c.direction);
  if(!p)return false;
  a.x=p.x;a.y=p.y;z.last=fieldTeamName(z,side)+' · №'+a.number+(withBall?' повёл мяч.':' сменил позицию.');
 }else if(c.action==='pass'){
  const b=z.players.find(p=>p.id===c.target&&p.side===side);
  const quote=fieldPassQuote(z,a,b);
  if(!quote)return false;
  const {blocker}=quote;
  passCompleted=!blocker;
  const landing=blocker??b;
  passFlight={start:{x:a.x,y:a.y},end:{x:landing.x,y:landing.y}};
  if(stat){stat.passes++;if(passCompleted)stat.completedPasses++;}
  z.owner=blocker?.id??b.id;z.last=blocker?'Перехват: '+fieldPlayerName(z,blocker)+' забрал пас от '+fieldPlayerName(z,a)+'.':'Пас в ноги: '+fieldTeamName(z,side)+' №'+a.number+' → №'+b.number+'.';
 }else if(c.action==='take'){
  if(!fieldMayTake(a,owner))return false;
  if(stat)stat.tackles++;
  z.owner=a.id;z.last='Отбор: '+fieldPlayerName(z,a)+' забрал мяч у '+fieldPlayerName(z,owner)+'.';
 }else if(c.action==='shot'){
  const shot=withBall?fieldShot(z,a,c.lane):null;
  if(!shot)return false;
  const {chance,closed,keeper,blocker}=shot;
  if(stat)stat.shots++;
  z.seed=(Math.imul(z.seed,1664525)+1013904223)>>>0;
  if(z.seed/4294967296<chance){
   goalFlight={start:{x:a.x,y:a.y},end:{x:fDir(z,side)===1?19.9:.1,y:{left:4.7,center:6,right:7.3}[c.lane]}};
   z.score[side]++;fieldReset(z,1-side);z.last='Гол: '+fieldTeamName(z,side)+'.';
  }
  else {
   const point=p=>({x:p.x,y:p.y});
   saveFlight={start:point(a),end:point(keeper),...(blocker?{via:point(blocker)}:{})};
   z.owner=keeper.id;z.last=closed?'Удар заблокирован. Мяч у вратаря.':'Вратарь поймал удар.';
  }
 }else if(c.action==='hold'){
  if(!withBall)return false;z.last=fieldPlayerName(z,a)+' сохранил мяч.';
 }else return false;
 z.turn++;
 if(z.turn===14){fieldReset(z,1);z.last+=' Перерыв: команды поменялись сторонами.';}
 if(z.turn>=fieldLimit)z.done=true;
 if(Array.isArray(z.events)&&z.events.length===z.turn-1)
  z.events.push({turn:z.turn,side,action:c.action,line:z.last,...(goalFlight?{goalFlight}:{}),...(passFlight?{passCompleted,passFlight}:{}),...(saveFlight?{saveFlight}:{})});
 return true;
}

function defendOrAttack(z){
 const team=1,dir=fDir(z,team),ours=z.players.filter(p=>p.side===team),owner=z.players.find(p=>p.id===z.owner);
 const action=(a,act,extra={})=>submitField(z,team,{turn:z.turn,actor:a.id,action:act,...extra});
 const directions=(a,x,y)=>Object.entries(deltas).sort(([,u],[,v])=>
  Math.hypot(a.x+u[0]-x,a.y+u[1]-y)-Math.hypot(a.x+v[0]-x,a.y+v[1]-y)).map(([key])=>key);
 if(owner.side===team){
  if((dir===1?20-owner.x:owner.x)<=6&&action(owner,'shot',{lane:lanes[(z.turn+Number(owner.number))%3]}))return true;
  const forward=ours.filter(p=>p!==owner&&dir*(p.x-owner.x)>=1&&fDistance(p,owner)<=8.1&&
   !z.players.some(q=>q.side===0&&laneGap(q,owner,p)<=.75)).sort((a,b)=>dir*(b.x-a.x)||a.id-b.id);
  if(forward.length&&action(owner,'pass',{target:forward[0].id}))return true;
  for(const direction of directions(owner,dir===1?20:0,6))if(action(owner,'move',{direction}))return true;
  return action(owner,'hold');
 }
 const defence=ours.filter(p=>p.number!==1||fDistance(p,owner)<2.15).sort((a,b)=>fDistance(a,owner)-fDistance(b,owner)||a.id-b.id);
 for(const a of defence)if(fDistance(a,owner)<=2.15&&action(a,'take'))return true;
 for(const a of defence)for(const direction of directions(a,owner.x,owner.y))if(action(a,'move',{direction}))return true;
 return false;
}
function submitOnlineField(z,seat,c){
 if(!z.coop)return submitField(z,seat,c);
 if(z.turn%2!==0||Math.floor(z.turn/2)%2!==seat)return false;
 const draft=structuredClone(z);
 if(!submitField(draft,0,c))return false;
 const first=draft.last,hint=z.hint,played=draft.events?.at(-1);
 const followed=hint?.turn===c.turn&&hint.seat===1-seat&&(
  hint.type==='pass'&&c.action==='pass'&&c.target===hint.player||
  hint.type==='press'&&['move','take'].includes(c.action)&&c.actor===hint.player);
 const suggested=followed&&z.players.find(p=>p.id===hint.player&&p.side===0);
 if(played?.turn===draft.turn&&played.side===0){
  played.coachSeat=seat;
  if(suggested)played.usedHint={type:hint.type,number:suggested.number};
 }
 delete draft.hint;
 if(!draft.done&&!defendOrAttack(draft))return false;
 draft.last=first+(draft.last!==first?' Ответ ИИ: '+draft.last:'');
 Object.assign(z,draft);return true;
}

function suggestOnlineField(z,seat,c){
 if(!z.coop||!z.join||z.done||z.turn!==c.turn||z.turn%2!==0||Math.floor(z.turn/2)%2===seat||z.hint?.turn===z.turn)return false;
 const p=z.players.find(a=>a.id===c.player&&a.side===0),owner=z.players.find(a=>a.id===z.owner);
 if(!p||!owner)return false;
 if(c.type==='pass'){
  if(owner.side!==0||owner.id===p.id||fDistance(owner,p)>8.1)return false;
 }else if(c.type==='press'){
  if(owner.side===0)return false;
 }else return false;
 z.hint={turn:z.turn,seat,type:c.type,player:p.id};return true;
}
