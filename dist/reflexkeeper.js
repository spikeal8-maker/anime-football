(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.ReflexKeeper=c})(globalThis,()=>{
const levels={easy:{name:'Легко',flight:1540,window:440,reveal:.42,feint:10},normal:{name:'Обычно',flight:1330,window:320,reveal:.56,feint:5},hard:{name:'Сложно',flight:1120,window:220,reveal:.68,feint:2}};
const count=practice=>practice?3:10;
function shot(seed,i,level='normal'){
 const p=Object.hasOwn(levels,level)?levels[level]:levels.normal,h=(Math.imul((seed>>>0)^0x72594d4a,23+i*6)>>>0);
 const lane=(((seed>>>0)%3)+i+i%2)%3,feint=i>=p.feint&&(h%4!==0||i===p.feint);
 const arrival=p.flight-i*12+(h%95);
 return {lane,fake:feint?(lane===1?h%2*2:2-lane):null,arrival,reveal:Math.floor(arrival*p.reveal),window:p.window,end:arrival+170};
}
function ball(q,t){
 const x=i=>125+175*i;
 if(t<q.reveal){const p=Math.max(0,t)/q.reveal;return {x:300+(q.fake===null?0:(x(q.fake)-300)*.48*Math.sin(Math.PI*p)),y:29+p*66};}
 const p=Math.min(1,(t-q.reveal)/(q.arrival-q.reveal));return {x:300+(x(q.lane)-300)*p,y:95+p*114};
}
function save(q,t,lane){
 if(!Number.isFinite(t)||t<q.arrival-q.window)return {points:0,message:'Ранний прыжок · гол'};
 if(t>q.end)return {points:0,message:'Вратарь опоздал · гол'};
 if(lane!==q.lane)return {points:0,message:'Не то направление · гол'};
 return {points:100,message:'Сейв · +100'};
}
function gesture(dx,dy,width){
 if(![dx,dy,width].every(Number.isFinite)||width<=0)return null;
 const threshold=Math.max(18,Math.min(45,width*.08));
 if(Math.abs(dx)>=threshold&&Math.abs(dx)>=Math.abs(dy))return dx<0?0:2;
 if(Math.abs(dy)>=threshold&&Math.abs(dy)>Math.abs(dx))return 1;
 return null;
}
return {levels,count,shot,ball,save,gesture};
});
