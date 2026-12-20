(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.RhythmDrill=c})(globalThis,()=>{
 const levels={easy:{name:'Легко',spacing:1.14,window:1.3},normal:{name:'Обычно',spacing:1,window:1},hard:{name:'Сложно',spacing:.8,window:.69}};
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const q=levels[level];
  let x=seed>>>0,t=740;
  const beats=Array.from({length:practice?4:20},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;t+=Math.round((610+x%470)*q.spacing);
   return {at:t,ideal:Math.round((practice?180:Math.max(94,147-i*2))*q.window),late:Math.round((practice?320:255)*q.window)};
  });
  return {practice,level,beats,taps:{},last:-1};
 }
 function position(g,ms){return g.beats.findIndex(b=>ms<b.at+b.late);}
 function tap(g,ms){
  if(!Number.isFinite(ms))return null;
  const i=position(g,ms),b=g.beats[i];
  if(!b||i<=g.last||ms<b.at-b.ideal)return null;
  const mark=ms<=b.at+b.ideal?100:50;g.last=i;g.taps[i]=mark;return mark;
 }
 function result(g,ms){
  if(!Number.isFinite(ms)||position(g,ms)>=0)return null;
  const values=Object.values(g.taps),perfect=values.filter(x=>x===100).length,late=values.length-perfect;
  return {perfect,late,missed:g.beats.length-values.length,score:(perfect+late*.5)/g.beats.length};
 }
 return {levels,create,position,tap,result};
});
