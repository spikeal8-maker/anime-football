(function(root,factory){const v=factory();if(typeof module==='undefined')root.Pitch=v;else module.exports=v})(globalThis,()=>{
function camera(w,h,portrait,center={x:52.5,y:34},zoom=1){
 const vertical=portrait?.68:.89,rx=portrait?86:125,ry=portrait?125*vertical:86*vertical;
 const scale=Math.min((w-3)/rx,(h-3)/ry)*zoom;
 // One mild projective transform for both painting and touch; farther touchlines converge.
 const depth=portrait?.0024:.0032;
 const v=(x,y)=>{
  const dx=portrait?y-center.y:x-center.x,dy=(portrait?center.x-x:y-center.y)*vertical;
  const f=1-depth*dy;return [w/2+dx*scale/f,h/2+dy*scale/f]
 };
 const inverse=(x,y)=>{
  const q=(y-h/2)/scale,dy=q/(1+depth*q),dx=(x-w/2)*(1-depth*dy)/scale;
  return portrait?{x:center.x-dy/vertical,y:center.y+dx}:{x:center.x+dx,y:center.y+dy/vertical}
 };
 return {v,inverse,scale,portrait,center,w,h}
}
const fieldClamp=(x,y)=>({x:Math.min(105,Math.max(0,x)),y:Math.min(68,Math.max(0,y))});
const cameraZones=Object.freeze(['ball','defence','centre','attack']);
function savedCamera(g){
 const v=g?.cameraView;
 return v?.setting==='zoom'?{setting:'zoom',zone:cameraZones.includes(v.zone)?v.zone:'ball'}:{setting:'full',zone:'ball'};
}
function setCamera(g,setting,zone='ball'){
 if(!['zoom','full'].includes(setting)||!cameraZones.includes(zone))return false;
 g.cameraView={setting,zone:setting==='zoom'?zone:'ball'};return true;
}
function zoneCenter(zone,direction,ball){
 const map={defence:25,centre:52.5,attack:80};
 const x=Object.hasOwn(map,zone)?(direction<0?105-map[zone]:map[zone]):Math.min(80,Math.max(25,ball.x));
 const y=Object.hasOwn(map,zone)?34:Math.min(52,Math.max(16,ball.y));
 return {x,y};
}
function overview(p,w,h){
 const frame=[[0,0],[p.w,0],[p.w,p.h],[0,p.h]].map(([x,y])=>{const v=p.inverse(x,y);return fieldClamp(v.x,v.y)});
 return {frame,map:(x,y)=>[x*w/105,y*h/68]};
}
function hit(list,x,y,{touch=false,scale=3}={}){
 const radius=touch?24:Math.max(10,Math.min(16,scale*1.65));
 // Candidates are model IDs, never inferred from the apparent shirt or array order.
 const picked=list.filter(p=>p.eligible!==false).map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)}))
  .filter(p=>p.d<=radius).sort((a,b)=>a.d-b.d||String(a.id).localeCompare(String(b.id)));
 if(!picked.length)return {kind:'empty',ids:[]};
 const margin=touch?10:4;
 const close=picked.filter(p=>{
  const a=picked[0];return p.d-a.d<=margin||(touch&&Math.hypot(a.x-p.x,a.y-p.y)<=14);
 });
 return {kind:close.length===1?'direct':'choice',ids:close.map(x=>x.id)};
}
function passHit(list,x,y,options){
 // Resolve the shirt first. Filtering out unavailable players before hit
 // testing can silently pick a different teammate standing next to them.
 const result=hit(list.map(p=>({...p,eligible:true})),x,y,options);
 if(result.kind==='direct'&&list.find(p=>p.id===result.ids[0])?.eligible===false)
  return {kind:'blocked',ids:result.ids};
 return result;
}
function shotAimViewport(projection,choices){
 if(!choices?.length)return projection;
 const pad=Math.min(14,projection.w/8,projection.h/8);
 const framed=choices.every(({to})=>{
  const [x,y]=projection.v(to.x,to.y);
  return x>=pad&&x<=projection.w-pad&&y>=pad&&y<=projection.h-pad;
 });
 return framed?projection:camera(projection.w,projection.h,projection.portrait);
}
function goalAimHit(projection,choices,x,y,{touch=false}={}){
 if(choices?.length!==3)return null;
 const spots=choices.map(o=>{const [sx,sy]=projection.v(o.to.x,o.to.y);return {id:o.id,d:Math.hypot(sx-x,sy-y)};}).sort((a,b)=>a.d-b.d);
 const [near,next]=spots,radius=touch?10:7;
 if(near.d>radius)return null;
 return next.d-near.d<(touch?2.5:1.5)?{id:null}:{id:near.id};
}
function label(x,y,w,h,tagWidth,below=true){
 const width=Math.min(w-8,tagWidth+12),height=20,left=Math.max(4,Math.min(w-4-width,x-width/2));
 let top=below?y+13:y-38;if(top<4||top+height>h-4)top=below?y-38:y+13;
 return {left,top:Math.max(4,Math.min(h-4-height,top)),width,height};
}
function yardLabels(w,h,requests,blocked=[]){
 const fitted=[],out=[];
 for(const item of requests){
  const {x,y,width,below}=item;
  if(![x,y,width].every(Number.isFinite)||x<0||x>w||y<0||y>h||w<40||h<44)continue;
  const a=Math.min(w-8,Math.max(24,width+12)),b=19;
  const candidates=[[x-a/2,y+(below?12:-42)],[x-a/2,y+(below?-42:12)],
   [x+16,y-23],[x-a-16,y-23],[x+16,y+7],[x-a-16,y+7],
   [x-a/2,y+26],[x-a/2,y-58],[x+25,y+24],[x-a-25,y+24]];
  const overlap=(u,v)=>Math.max(0,Math.min(u.left+u.width,v.left+v.width)-Math.max(u.left,v.left))
   *Math.max(0,Math.min(u.top+u.height,v.top+v.height)-Math.max(u.top,v.top));
  const opts=candidates.map(([left,top],i)=>{
   const rect={left:Math.max(4,Math.min(w-a-4,left)),top:Math.max(4,Math.min(h-b-4,top)),width:a,height:b};
   const score=fitted.reduce((s,v)=>s+overlap(rect,v)*10,0)+blocked.reduce((s,v)=>s+overlap(rect,v),0)
    +i*2+Math.abs(left-rect.left)*.15+Math.abs(top-rect.top)*.15;
   return {rect,score};
  }).sort((a,b)=>a.score-b.score);
  const place=opts[0].rect;fitted.push(place);out.push({...item,...place});
 }
 return out;
}
const unit=x=>Math.min(1,Math.max(0,x));
const interp=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});
const ballRuns=new Set(['run','ghost','vortex','sprintburst','rocket']);
const firstBeat=.56,passRelease=.22,passArrive=.77,strikeRelease=.19,strikeContact=.77;
function passAudio(f){
 if(f?.move!=='pass'||f.motion?.kind!=='pass'||!(f.duration>0))return [];
 const sounds=[{at:f.duration*firstBeat*passRelease,key:'touch'}];
 if(f.motion.contact?.kind==='receive')sounds.push({at:f.duration*firstBeat*passArrive,key:'net'});
 return sounds;
}
function shotAudio(f){
 if(f?.special||!f?.shotResult||!['kick','header'].includes(f.motion?.kind)||!(f.duration>0))return [];
 const beat=f.duration*firstBeat;
 const sounds=[{at:beat*strikeRelease,key:'shot'}];
 const contact=f.motion.contact?.kind;
 if(contact==='save'||contact==='block'){
  const flight=1-(1-strikeContact)**(1/1.48);
  sounds.push({at:beat*(strikeRelease+(1-strikeRelease)*flight),key:contact==='save'?'glove':'touch'});
 }
 if(f.before?.score?.[0]<f.end?.score?.[0])sounds.push({at:beat,key:'goal'});
 if(f.replyGoal&&f.before?.score?.[1]<f.end?.score?.[1])sounds.push({at:f.duration*.83,key:'goal'});
 return sounds;
}
function carryMotion(f,a,b,second){
 const carry=second?f.rival?.label==='Продвижение'&&['соперник с мячом','соперник прошёл финтом'].includes(f.rival.result):ballRuns.has(f.move);
 const from=a?.p?.[a.owner],to=b?.p?.[b.owner];
 if(!carry||!a?.owner||a.owner!==b?.owner||!from||!to)return null;
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
 if(d<=1.4)return null;
 return {dx,dy,d,taps:Math.max(2,Math.min(5,d/2.5)),feint:second?f.rival?.result==='соперник прошёл финтом':['ghost','vortex'].includes(f.move)};
}
const easeStep=t=>t*t*(3-2*t);
function outletAudio(f){
 const id=f?.yardOutletMove??f?.metroOutletMove,middle=f?.mid?.p?.[id],end=f?.end?.p?.[id];
 const inside=q=>Number.isFinite(q?.x)&&q.x>=0&&q.x<=105&&Number.isFinite(q?.y)&&q.y>=0&&q.y<=68;
 if(f?.move!=='hold'||typeof id!=='string'||!Number.isFinite(f.duration)||f.duration<=0||!inside(middle)||!inside(end)||
    !f.before?.score?.every((n,i)=>n===f.end.score?.[i])||Math.hypot(end.x-middle.x,end.y-middle.y)<.45)return [];
 return [.21,.66].map(beat=>({at:f.duration*(firstBeat+(1-firstBeat)*beat),key:'steps'}));
}
function carryAudio(f){
 if(!f?.before?.score||!f?.end?.score||!(f.duration>0)||f.end.score.some((n,i)=>n!==f.before.score[i]))return [];
 const beats=[];
 for(const second of [false,true]){
  const q=carryMotion(f,second?f.mid:f.before,second?f.end:f.mid,second);
  if(!q)continue;
  const start=second?firstBeat:0,length=second?1-firstBeat:firstBeat;
  let previous=-1;
  for(let i=6;i<=90&&beats.length<4;i++){
   const step=i/100,phase=easeStep(step)*q.taps,cycle=Math.floor(phase);
   const at=f.duration*(start+step*length);
   if(cycle<=previous||phase-cycle>=.17||at-(beats.at(-1)?.at??-10)<.11)continue;
   beats.push({at,key:'boot'});previous=cycle;
  }
 }
 return beats;
}
const reclaimContact=.62,reclaimArrive=.88;
function pressReclaim(f){
 const q=f?.turnover,a=f?.mid,b=f?.end;
 if(!q||q.actor!==f.actor||typeof q.by!=='string'||q.actor===q.by||
    f.motion?.won!==true||!['tackle','slide'].includes(f.motion.kind)||
    f.rival?.label!=='Прессинг'||f.rival.result!=='перехват'||
    a?.owner!==q.actor||b?.owner!==q.by||!Object.hasOwn(a.p??{},q.by)||!Object.hasOwn(b.p??{},q.by)||
    !f.before?.score?.every((n,i)=>n===b.score?.[i]))return null;
 return q;
}
function reclaimAudio(f){
 if(!pressReclaim(f)||!Number.isFinite(f.duration)||f.duration<.5)return [];
 return [{at:f.duration*firstBeat*.60,key:'touch'},
  {at:f.duration*(firstBeat+(1-firstBeat)*reclaimContact),key:'boot'}];
}
function replayFrame(f,{brief=false}={}){
 const u=unit(f.elapsed/(f.duration||1)),split=firstBeat,second=u>=split;
 const a=second?f.mid:f.before,b=second?f.end:f.mid;
 const step=unit(second?(u-split)/(1-split):u/split),ease=easeStep(step);
 const ownGoal=f.before.score[0]<f.end.score[0],awayGoal=f.before.score[1]<f.end.score[1];
 const reset=second&&(ownGoal||awayGoal), kick=reset&&u>=.89;
 const p={},gait={},poses={},strains={};
 for(const [id,to] of Object.entries(b.p)){
  const from=a.p[id]??to;
  p[id]=reset?(kick?to:from):interp(from,to,ease);
  if(from.strain===true||to.strain===true&&step>=.62){
   strains[id]=!brief&&!from.strain&&step<1?Math.sin(Math.PI*unit((step-.62)/.38)):0;
  }
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
  if(!brief&&!reset&&d>.45&&step>0&&step<1){
   const strength=Math.min(1,d/4),phase=ease*Math.max(1.05,d/2.5)*Math.PI*2;
   gait[id]={dx,dy,stride:Math.sin(phase)*strength,bob:Math.abs(Math.sin(phase))*strength};
  }
 }
 // The second phase is always the rival response, never part of the user's command.
 const replyKind=second&&f.rival?.label==='Пас соперника'?f.rival.result:null;
 const replyPass=!reset&&a.owner!==b.owner&&a.p[a.owner]&&b.p[b.owner]&&typeof replyKind==='string'&&
  (replyKind==='передача прошла'||replyKind.startsWith('наш перехват'));
 const motion=second?(replyPass?{kind:'pass',actor:a.owner,toward:b.ball,contact:{id:b.owner,point:b.ball,kind:replyKind==='передача прошла'?'receive':'intercept'}}:f.rival?.label==='Удар соперника'?f.replyMotion??null:null):f.motion;
 const reclaim=second?pressReclaim(f):null;
 const passTiming=motion?.kind==='pass';
 const tackleTiming=!second&&['tackle','slide'].includes(motion?.kind)&&motion.won===true&&a.owner!==b.owner&&b.owner===motion.actor;
 // A normal pass keeps the ball at the plant foot, then reaches its actual holder.
 const release=passRelease,arrive=passArrive;
 const passTravel=unit((step-release)/(arrive-release));
 let touch=null;
 if(!brief&&motion&&step>0&&step<1){
  const actor=a.p[motion.actor],aim=motion.toward??motion.contact?.point??b.ball;
  if(actor)poses[motion.actor]={kind:motion.kind,t:step,amount:passTiming?Math.sin(Math.PI*unit(step/.56)):Math.sin(Math.PI*step),dx:aim.x-actor.x,dy:aim.y-actor.y};
  if(poses[motion.actor]&&['tackle','slide'].includes(motion.kind)){const plant=unit((step-.22)/.38);poses[motion.actor].sweep=step<.60?plant:1-unit((step-.60)/.40);}
  const contact=motion.contact,hit=contact&&(a.p[contact.id]??b.p[contact.id]);
  if(hit&&passTiming&&step>.59){
   const phase=unit((step-.59)/.41),pt=p[contact.id]??hit;
   poses[contact.id]={kind:contact.kind,t:phase,amount:Math.sin(Math.PI*phase),dx:a.ball.x-pt.x,dy:a.ball.y-pt.y};
   if(step>=arrive)touch={...contact.point,playerId:contact.id,kind:contact.kind,amount:1-unit((step-arrive)/.21)};
  }else if(hit&&!passTiming&&step>.32)poses[contact.id]={kind:contact.kind,t:step,amount:Math.sin(Math.PI*unit((step-.32)/.68)),dx:a.ball.x-hit.x,dy:a.ball.y-hit.y};
 }
 const aerial=['cross','loft','restart-long','orbit','header'].includes(f.move);
 const firstFlight=!second&&(a.owner!==b.owner||f.shotResult||aerial||f.move==='resonance');
 const rivalShot=second&&f.rival?.label==='Удар соперника';
 let lift=0,trail=null,feintBeat=null,ball;
 if(reset){
  if(kick)ball={...b.ball};
  else if(f.replyGoal){
   const t=unit((u-split)/(.83-split)),flight=1-(1-t)**1.55;
   ball=interp(a.ball,f.replyGoal,flight);
   if(!brief&&t<1){lift=Math.sin(Math.PI*t)*1.5;trail=interp(a.ball,f.replyGoal,Math.max(0,flight-.1));}
  }else ball={...a.ball};
 }else if(reclaim){
  // Let the ball settle after the tackle. The presser then reaches it,
  // before the snapshot-confirmed change of possession.
  const advance=unit((step-reclaimContact)/(reclaimArrive-reclaimContact));
  ball=interp(a.ball,b.ball,easeStep(advance));
  if(!brief&&step>.22&&step<1){
   const from=p[reclaim.by];
   const sweep=step<reclaimContact?unit((step-.22)/(reclaimContact-.22)):1-unit((step-reclaimContact)/(1-reclaimContact));
   poses[reclaim.by]={kind:'tackle',t:step,amount:sweep,sweep,dx:a.ball.x-from.x,dy:a.ball.y-from.y};
   if(step>=reclaimContact&&step<reclaimArrive)
    touch={...a.ball,playerId:reclaim.by,kind:'intercept',amount:1-advance};
  }
 }else if(firstFlight||rivalShot||replyPass){
  // A strike winds up before release. On a deflection, reach the player who
  // actually made contact before continuing to the saved endpoint.
  const strike=(firstFlight||rivalShot)&&['kick','header'].includes(motion?.kind);
  const flight=passTiming?passTravel:tackleTiming?unit((step-.60)/.26):strike?unit((step-strikeRelease)/(1-strikeRelease)):step,progress=1-(1-flight)**1.48;
  const bend=(firstFlight||rivalShot)&&!passTiming&&motion?.contact?.point;
  const travel=t=>bend?(t<strikeContact?interp(a.ball,bend,t/strikeContact):interp(bend,b.ball,(t-strikeContact)/(1-strikeContact))):interp(a.ball,b.ball,t);
  ball=travel(progress);
  if(!brief&&step>0&&step<1){
   lift=Math.sin(flight*Math.PI)*(firstFlight&&aerial?3.7:f.shotResult||rivalShot?1.7:.17);
   if(flight>0)trail=travel(Math.max(0,progress-.12));
   if(tackleTiming&&step>=.60&&step<.83)touch={...a.ball,playerId:motion.actor,kind:'tackle',amount:1-unit((step-.60)/.23)};
   const stop=(firstFlight||rivalShot)&&!passTiming&&motion?.contact,keeper=stop?.kind==='save'&&poses[stop.id];
   if(keeper){
    const peak=1-(1-.77)**(1/1.48),reach=unit((flight-.2)/(peak-.2)),recover=1-unit((flight-peak)/(1-peak));
    keeper.dive=flight<peak?reach*reach:recover*recover;
    if(progress>=.77&&progress<=.94)touch={...stop.point,playerId:stop.id,kind:'save',amount:1-unit((progress-.77)/.17),saveKind:stop.saveKind,dx:b.ball.x-stop.point.x,dy:b.ball.y-stop.point.y};
   }
   const defender=stop?.kind==='block'&&poses[stop.id];
   if(defender){
    const approach=unit((progress-.42)/.35),release=1-unit((progress-.77)/.22);
    defender.brace=progress<.77?approach:release*release;
    if(progress>=.77&&progress<.97){
     const amount=1-unit((progress-.77)/.20);
     touch={...stop.point,playerId:stop.id,kind:'block',amount,dx:b.ball.x-stop.point.x,dy:b.ball.y-stop.point.y};
    }
   }
  }
 }else {
  ball=interp(a.ball,b.ball,ease);
  const running=step>0&&step<1?carryMotion(f,a,b,second):null;
  if(running){
    const {dx,dy,d,taps,feint}=running,from=a.p[a.owner];
    const id=a.owner,fw={x:dx/d,y:dy/d},lat={x:-fw.y,y:fw.x};
    const beat=(ease*taps)%1;
    const cycle=Math.sin(Math.PI*step),sway=Math.sin(beat*Math.PI*2)*.25,lead=cycle*(.30+.65*Math.sin(beat*Math.PI));
    if(feint){
     // First sell the move toward the defender, then veer away. Only the
     // presentation bends: both match snapshots and the next turn stay exact.
     const foe=!second?a.p[f.foe]:a.p[a.who],side=foe&&foe!==from?Math.sign((foe.x-from.x)*lat.x+(foe.y-from.y)*lat.y)||1:1;
     const bend=side*Math.min(1.7,d*.19)*cycle*Math.cos(Math.PI*step);
     if(step>=.17&&step<=.83)feintBeat={id,marker:second?a.who:f.foe,stage:step<.5?'sell':'escape',amount:Math.abs(bend)};
     if(!brief){
      const spot=p[id];p[id]={x:Math.max(0,Math.min(105,spot.x+lat.x*bend)),y:Math.max(0,Math.min(68,spot.y+lat.y*bend))};
     }
     if(gait[id]){
      const tangent=side*Math.min(1.7,d*.19)*Math.PI*Math.cos(2*Math.PI*step);
      gait[id]={...gait[id],dx:dx+lat.x*tangent,dy:dy+lat.y*tangent};
     }
    }
    if(!brief){
     const feet=feint?p[id]:ball;
     ball={x:Math.max(0,Math.min(105,feet.x+lead*fw.x+sway*lat.x)),y:Math.max(0,Math.min(68,feet.y+lead*fw.y+sway*lat.y))};
     lift=cycle*Math.sin(beat*Math.PI)*.43;
     if(beat<.17)touch={...ball,playerId:id,kind:'carry',amount:cycle*(.70-beat)};
    }
  }
 }
 return {replyBeat:second,p,gait,poses,ball,lift,trail,touch,...(feintBeat?{feint:feintBeat}:{}),strains,net:brief?null:goalPulse(f),who:(kick?b:a).who,owner:(kick?b:step>=(passTiming?arrive:reclaim?reclaimArrive:tackleTiming?.86:.91)?b:a).owner,
  score:u>=(awayGoal?.83:ownGoal?split:.64)?f.end.score:f.before.score};
}
function replayCameraCenter(zone,direction,gameBall,visualBall,{follow=true,grid=1}={}){
 const dynamic=zone==='ball'&&follow&&visualBall&&Number.isFinite(visualBall.x)&&Number.isFinite(visualBall.y);
 const b=zoneCenter(zone,direction,dynamic?visualBall:gameBall);
 // Reuse a stadium background for nearby positions during the short replay.
 // The player markers, ball and pitch all use this exact same projection.
 if(!dynamic)return b;
 const q=n=>Math.round(n/grid)*grid;
 return zoneCenter('ball',direction,{x:q(b.x),y:q(b.y)});
}
function reviewHighlight(f){
 if(!f?.before?.p||!f?.mid?.p||!f?.end?.p||!(f.duration>0))return null;
 const labels={save:'К сейву',block:'К блоку',receive:'К приёму',intercept:'К перехвату',tackle:'К отбору'};
 let best=null;
 for(let i=1;i<24;i++){
  const v=replayFrame({...f,elapsed:f.duration*i/24}),t=v.touch;
  const net=v.net&&v.net.energy>.02;
  const key=net?'goal':t&&Object.hasOwn(labels,t.kind)?t.kind:v.feint?.stage==='escape'?'feint':null;
  const label=net?'К голу':key==='feint'?'К финту':Object.hasOwn(labels,key)?labels[key]:null;
  if(!label)continue;
  // Keep the decisive save/block above a later routine reception by either
  // side. Within the same kind, choose the clearest contact frame.
  const rank=net?5:key==='save'||key==='block'?3:key==='intercept'||key==='tackle'?2:1;
  const strength=(key==='feint'?1.5:rank)*4+unit(net?v.net.energy:key==='feint'?v.feint.amount/2:t.amount)+(i/24<.56?.005:0);
  if(!best||strength>best.strength)best={elapsed:f.duration*i/24,key,label,strength};
 }
 return best?{elapsed:best.elapsed,key:best.key,label:best.label}:null;
}
function reviewCloseCamera(f,frame,portrait){
 const q=frame?.p?.[frame?.feint?.id??f?.motion?.actor],b=frame?.ball;
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 if(!valid(b))return null;
 // A legitimate scoring frame can outlive the shooter's close-up. Keep the
 // whole goal mouth and the actual ball in view until the restart.
 const net=frame?.net,goal=net&&(net.x===0||net.x===105)&&net.energy>.012&&Number.isFinite(net.y)&&net.y>=30.1&&net.y<=37.9;
 if(goal&&Math.abs(b.x-net.x)<13&&b.y>=25&&b.y<=43){
  return {zoom:portrait?2.25:2.48,center:{x:net.x===0?4.5:100.5,y:34}};
 }
 // For a real save or block, follow the recorded point instead of the
 // distant attacking player, irrespective of which side took the shot.
 const touch=frame?.touch;
 if(['save','block'].includes(touch?.kind)&&valid(touch)&&Math.hypot(touch.x-b.x,touch.y-b.y)<=8){
  return {zoom:portrait?2.18:2.4,center:{x:Math.max(4.5,Math.min(100.5,(touch.x+b.x)/2)),y:Math.max(5,Math.min(63,(touch.y+b.y)/2))}};
 }
 if(frame.feint&&valid(q)){
  const marker=frame.p[frame.feint.marker];
  const near=valid(marker)&&Math.hypot(marker.x-q.x,marker.y-q.y)<12?marker:q;
  return {zoom:portrait?2.0:2.25,center:{x:Math.max(5,Math.min(100,(q.x+near.x)/2)),y:Math.max(5,Math.min(63,(q.y+near.y)/2))}};
 }
 if(!valid(q))return null;
 const dx=b.x-q.x,dy=b.y-q.y,gap=Math.hypot(dx,dy);
 const zoom=gap<=14?(portrait?2.45:2.8):gap<=24?2.1:1.8;
 const bias=gap>28?1:gap>14?.62:.5;
 const quantize=n=>Math.round(n*2)/2;
 return {zoom,center:{x:quantize(Math.max(4,Math.min(101,q.x+dx*bias))),y:quantize(Math.max(5,Math.min(63,q.y+dy*bias)))}};
}
function goalPulse(f){
 if(!f?.before?.score||!f?.end?.score||!(f.duration>0))return null;
 const home=f.end.score[0]>f.before.score[0],away=f.end.score[1]>f.before.score[1];
 if(home===away)return null;
 const cross=home?f.mid?.ball:f.replyGoal,at=home?.56:.83;
 if(!cross||!Number.isFinite(cross.x)||!Number.isFinite(cross.y)||Math.min(Math.abs(cross.x),Math.abs(cross.x-105))>.4||cross.y<30.1||cross.y>37.9)return null;
 const elapsed=unit(f.elapsed/f.duration)-at;
 if(elapsed<0||elapsed>.27)return null;
 const power=Math.exp(-elapsed*8.8)*Math.max(0,1-elapsed/.27);
 return {x:cross.x<52.5?0:105,y:cross.y,energy:power,flex:Math.sin(elapsed*49+.65)*power};
}
function crowdReaction(fx){
 if(!fx?.before?.score||!fx?.end?.score||!(fx.duration>0))return null;
 const h=fx.end.score[0]>fx.before.score[0],a=fx.end.score[1]>fx.before.score[1];
 if(h===a)return null;
 const at=h?.56:.83,u=unit(fx.elapsed/fx.duration);
 if(u<at)return null;
 return {side:h?0:1,energy:Math.min(1,(u-at)*12+.12)};
}
function flagDirection(p,x,y,side,fallback){
 if(side!==1&&side!==-1)return {x:fallback,y:0};
 const [a,b]=p.v(x,y),[c,d]=p.v(x,y+side*2),len=Math.hypot(c-a,d-b);
 return len>0?{x:(c-a)/len,y:(d-b)/len}:{x:fallback,y:0};
}
return {camera,passAudio,shotAudio,carryAudio,outletAudio,reclaimAudio,replayFrame,replayCameraCenter,reviewCloseCamera,reviewHighlight,goalPulse,crowdReaction,flagDirection,savedCamera,setCamera,zoneCenter,overview,hit,passHit,shotAimViewport,goalAimHit,label,yardLabels};
});
