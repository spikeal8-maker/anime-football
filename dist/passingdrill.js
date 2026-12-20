(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.PassingDrill=c})(globalThis,()=>{
const count=practice=>practice?3:10,flight=400;
const levels={easy:{name:'Легко',speed:1.18,wind:4,intercept:7,exact:38,late:86,reach:19},normal:{name:'Обычно',speed:1,wind:3,intercept:5,exact:25,late:68,reach:24},hard:{name:'Сложно',speed:.79,wind:1,intercept:3,exact:18,late:50,reach:32}};
function drill(seed,round,level='normal'){
 const cfg=Object.hasOwn(levels,level)?levels[level]:levels.normal;
 const n=(Math.imul((seed>>>0)^0x62cccb69,17+round*4)>>>0),sign=n%2?1:-1;
 return {speed:Math.max(300,460-round*13)*cfg.speed,phase:(n%360)*Math.PI/180,wind:round<cfg.wind?0:sign*(18+round*4),intercept:round>=cfg.intercept,limit:4200,exact:cfg.exact,late:cfg.late,reach:cfg.reach};
}
const runner=(q,t)=>300+203*Math.sin(t/q.speed+q.phase);
const defender=(q,t)=>300+116*Math.sin(t/455+q.phase+1.9);
function sample(q,t){
 const goal=300+q.wind,arrival=runner(q,t+flight),blocker=defender(q,t+flight/2);
 return {goal,arrival,blocker,cross:300+q.wind*.5};
}
function cue(q,t,k=sample(q,t)){
 if(!Number.isFinite(t)||t<0||t>q.limit)return 'expired';
 const d=Math.abs(k.goal-k.arrival);
 return q.intercept&&Math.abs(k.cross-k.blocker)<q.reach?'blocked':d<=q.exact?'exact':d<=q.late?'reach':'wait';
}
const outcomes={
 expired:{points:0,message:'Не успел отдать передачу.'},
 blocked:{points:0,message:'Защитник перехватил пас · 0'},
 exact:{points:100,message:'Точная передача · +100'},
 reach:{points:50,message:'Партнёр дотянулся · +50'},
 wait:{points:0,message:'Мяч прошёл мимо · 0'}
};
function pass(q,t){return {...outcomes[cue(q,t)]};}
function travel(q,t,elapsed,reduce=false){
 const mark=sample(q,t),result=cue(q,t,mark);
 if(result==='expired')return null;
 const duration=result==='blocked'?flight/2:flight;
 const dt=reduce?duration:Math.max(0,Math.min(duration,elapsed)),p=dt/flight;
 return {x:300+q.wind*p,y:207-146*p,time:t+dt,result,moving:dt<duration};
}
return {levels,count,drill,flight,runner,defender,sample,cue,pass,travel};
});
