(function(root,factory){const r=factory();if(typeof module==='undefined')root.Ref=r;else module.exports=r})(globalThis,()=>{
const eps=1e-7;
function offsideLine(ball,opponents,direction=1,restart=''){
 if(!ball||!Number.isFinite(ball.x)||!['','free','offside','kickoff'].includes(restart))return null;
 const ahead=x=>(x-52.5)*direction;
 const defender=opponents.filter(p=>!p.sentOff).map(p=>ahead(p.x)).sort((a,b)=>b-a)[1]??-Infinity;
 return 52.5+direction*Math.max(0,ahead(ball.x),defender);
}
function offside(ball,receiver,opponents,direction=1,restart=''){
 if(!receiver)return false;
 const line=offsideLine(ball,opponents,direction,restart);
 return line!==null&&(receiver.x-line)*direction>eps;
}
function penalty(point,defendDirection){const goal=defendDirection===1?0:105;return Math.abs(point.x-goal)<=16.5+eps&&Math.abs(point.y-34)<=20.16+eps;}
function tackleContext(defender,carrier,attackDirection,wx){
 const d=Math.hypot(defender.x-carrier.x,defender.y-carrier.y),behind=(carrier.x-defender.x)*attackDirection>1.9;
 return {d,behind,risk:Math.max(.08,Math.min(.75,.20+.038*d+(behind?.18:0)+(wx==='дождь'||wx==='снег'?.13:0)))};
}
function sanction(p,reckless){if(!reckless)return null;p.yellows=(p.yellows||0)+1;if(p.yellows>=2){p.sentOff=true;return 'вторая жёлтая, удаление'}return 'жёлтая карточка'}
// A segment from an in-field ball to a point wholly outside. First line wins.
function exit(from,to,lastTeam,attackingRightTeam){
 const edges=[];
 const hit=(axis,line,other,len,kind)=>{const t=(line-from[axis])/(to[axis]-from[axis]),v=from[other]+t*(to[other]-from[other]);if(t>=0&&t<=1&&v>=-eps&&v<=len+eps)edges.push({t,v,kind,line})};
 if(to.y<0)hit('y',0,'x',105,'touch');if(to.y>68)hit('y',68,'x',105,'touch');
 if(to.x<0)hit('x',0,'y',68,'end');if(to.x>105)hit('x',105,'y',68,'end');
 const e=edges.sort((a,b)=>a.t-b.t)[0];if(!e)return null;
 if(e.kind==='touch')return {kind:'throwin',team:1-lastTeam,point:{x:e.v,y:e.line}};
 const attack=e.line===105?attackingRightTeam:1-attackingRightTeam;
 if(lastTeam!==attack)return {kind:'corner',team:attack,point:{x:e.line,y:e.v<34?0:68}};
 return {kind:'goalkick',team:1-attack,point:{x:e.line===105?99.5:5.5,y:e.v<34?27:41}};
}
return {offside,offsideLine,penalty,tackleContext,sanction,exit};
});
