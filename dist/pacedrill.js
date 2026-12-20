(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.PaceDrill=c})(globalThis,()=>{
 const names=['Лёгкий','Средний','Быстрый'],quantum=250;
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',segment:6000,trial:4000,reserve:80,flow:Object.freeze([1.3,-.25,-1.2])}),
  normal:Object.freeze({name:'Обычно',segment:5000,trial:3000,reserve:65,flow:Object.freeze([2.05,-.45,-1.7])}),
  hard:Object.freeze({name:'Сложно',segment:4000,trial:2500,reserve:55,flow:Object.freeze([2.6,-.65,-2.1])})
 });
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  let x=seed>>>0;
  const l=levels[level];
  const targets=Array.from({length:practice?3:60000/l.segment},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   return i%3===0?0:i%3===1?level==='easy'?1:((x>>>17)%2)+1:null;
  });
  for(let i=2;i<targets.length;i+=3)targets[i]=3-targets[i-1];
  return {seed:seed>>>0,level,practice,targets,segment:practice?l.trial:l.segment,pace:0,reserve:l.reserve,on:0,ticks:0};
 }
 const duration=g=>g.targets.length*g.segment;
 function advance(g,ms){
  if(!Number.isFinite(ms)||ms<0)return false;
  const limit=Math.min(duration(g),ms);
  while((g.ticks+1)*quantum<=limit){
   const target=g.targets[Math.floor(g.ticks*quantum/g.segment)],actual=g.reserve<=0?0:g.pace;
   if(actual===target)g.on++;
   g.reserve=Math.min(100,Math.max(0,g.reserve+levels[g.level].flow[actual]));g.ticks++;
  }
  return true;
 }
 function choose(g,pace,ms){if(!Number.isInteger(pace)||pace<0||pace>2||!advance(g,ms)||g.ticks*quantum>=duration(g))return false;g.pace=pace;return true;}
 function view(g,ms){
  if(!advance(g,ms))return null;
  const meter=g.ticks*quantum,remaining=duration(g)-meter;
  return {remaining,reserve:Math.round(g.reserve),target:g.targets[Math.floor(meter/g.segment)],pace:g.reserve<=0?0:g.pace};
 }
 function result(g,ms){const v=view(g,ms);return v?.remaining===0?g.on/g.ticks:null;}
 return {names,levels,quantum,create,duration,advance,choose,view,result};
});
