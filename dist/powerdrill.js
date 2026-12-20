(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.PowerDrill=c})(globalThis,()=>{
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',span:1.28,period:1.22}),
  normal:Object.freeze({name:'Обычно',span:1,period:1}),
  hard:Object.freeze({name:'Сложно',span:.72,period:.83}),
 });
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const scale=levels[level];
  let x=seed>>>0;
  const shots=Array.from({length:practice?2:8},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   return {aim:.51+x%23/100,span:(practice?.15:.145-i*.012)*scale.span,period:Math.round((practice?1800:1430-i*65)*scale.period)};
  });
  return {practice,level,seed:seed>>>0,shots,i:0,log:[]};
 }
 const shot=g=>g.shots[g.i];
 function mark(g,ms){const q=shot(g);return q&&Number.isFinite(ms)&&ms>=0?Math.min(1,ms/q.period):null;}
 function strike(g,ms){
  const q=shot(g),t=mark(g,ms);if(!q||t===null||g.log[g.i])return null;
  const error=Math.abs(t-q.aim),percent=Math.max(0,100-Math.round(100*error/(q.span*2)));
  return g.log[g.i]={t,percent,precise:error<=q.span};
 }
 function next(g){if(!g.log[g.i])return false;g.i++;return true;}
 function score(g){return g.i===g.shots.length?g.log.reduce((n,x)=>n+x.percent,0)/(g.shots.length*100):null;}
 return {create,levels,shot,mark,strike,next,score};
});
