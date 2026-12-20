(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.SignalDrill=c})(globalThis,()=>{
 const interval=1500, levels=Object.freeze({
  easy:Object.freeze({name:'Легко',interval:1900,visible:1900}),
  normal:Object.freeze({name:'Обычно',interval,visible:interval}),
  hard:Object.freeze({name:'Сложно',interval,visible:950})
 });
 const distractors=['Круг','Квадрат','Ромб'];
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const l=levels[level];
  const count=practice?4:20,n=count/2;let x=seed>>>0;
  const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x;};
  const cards=[...Array(n).fill('Звезда'),...Array.from({length:n},()=>level==='hard'&&next()%3===0?'Искра':distractors[next()%3])];
  for(let i=cards.length-1;i>0;i--){const j=next()%(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
  return {seed:seed>>>0,level,interval:l.interval,visible:l.visible,practice,cards,marked:{},last:-1};
 }
 function position(g,elapsed){if(!Number.isFinite(elapsed)||elapsed<0)return -1;return Math.min(g.cards.length,Math.floor(elapsed/g.interval));}
 function cue(g,elapsed){const i=position(g,elapsed);return i>=0&&i<g.cards.length&&elapsed%g.interval<g.visible?g.cards[i]:null;}
 function press(g,elapsed){
  const i=position(g,elapsed);
  if(!cue(g,elapsed)||i<g.last||Object.hasOwn(g.marked,i))return false;
  g.last=i;g.marked[i]=g.cards[i]==='Звезда';return true;
 }
 function result(g,elapsed){
  if(position(g,elapsed)!==g.cards.length)return null;
  const feedback=Object.values(g.marked),hit=feedback.filter(Boolean).length,miss=feedback.length-hit;
  return {hit,falseHits:miss,missed:g.cards.length/2-hit,score:Math.max(0,hit-miss)/(g.cards.length/2)};
 }
 return {interval,levels,create,position,cue,press,result};
});
