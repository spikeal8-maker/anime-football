(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.TargetShot=c})(globalThis,()=>{
const levels={easy:{name:'Легко',centre:18,edge:39,swing:0,windAt:5},normal:{name:'Обычно',centre:13,edge:30,swing:25,windAt:3},hard:{name:'Сложно',centre:9,edge:24,swing:45,windAt:1}};
const count=practice=>practice?2:5;
function shot(seed,i,level){
 const q=Object.hasOwn(levels,level)?levels[level]:levels.normal,h=Math.imul((seed>>>0)^0xd13e7,25+4*i)>>>0;
 return {...q,anchor:145+h%311,wind:i<q.windAt?0:(h%2?1:-1)*(16+i*7),phase:h%310/50,period:700-i*65};
}
function target(q,elapsed){return q.anchor+q.swing*Math.sin(elapsed/q.period+q.phase);}
function score(q,elapsed,aim,hold){
 const centre=target(q,elapsed),land=aim+q.wind,charge=Math.min(1,Math.max(0,hold/1200)),distance=Math.abs(centre-land);
 if(charge<.42||charge>.91||distance>q.edge)return {points:0,message:'Мимо · 0'};
 if(distance<=q.centre&&Math.abs(charge-.67)<=.15)return {points:100,message:'В центр · +100'};
 return {points:60,message:'Край мишени · +60'};
}
return {levels,count,shot,target,score};
});
