(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.CatchDrill=c})(globalThis,()=>{
 const lanes=['Слева','По центру','Справа'],heights=['Низом','Верхом'];
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',time:1.22,window:1.28,reveal:0}),
  normal:Object.freeze({name:'Обычно',time:1,window:1,reveal:0}),
  hard:Object.freeze({name:'Сложно',time:.86,window:.74,reveal:.42}),
 });
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const scale=levels[level];
  let x=seed>>>0;
  const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x>>>8};
  const shots=Array.from({length:practice?2:10},(_,i)=>({lane:next()%3,height:next()%2,arrival:Math.round(((practice?1750:1500-i*35)+next()%380)*scale.time)}));
  return {practice,level,seed:seed>>>0,window:Math.round((practice?230:165)*scale.window),reveal:scale.reveal,shots,i:0,lane:null,height:null,log:[]};
 }
 const shot=g=>g.shots[g.i];
 function choose(g,key,value){
  if(!shot(g)||g.log[g.i]||!['lane','height'].includes(key)||!Number.isInteger(value)||value<0||value>=(key==='lane'?3:2))return false;
  g[key]=value;return true;
 }
 function cue(g,ms){
  const q=shot(g);if(!q||!Number.isFinite(ms))return null;
  const d=ms-q.arrival,window=g.window;
  return {progress:Math.min(1,Math.max(0,ms/q.arrival)),ready:Math.abs(d)<=window,expired:d>window*2,revealed:ms>=q.arrival*g.reveal};
 }
 function catchBall(g,ms,timeout=false){
  const q=shot(g),c=cue(g,ms);
  if(!q||!c||g.log[g.i]||(!timeout&&(g.lane===null||g.height===null))||(timeout&&!c.expired))return null;
  const good=!timeout&&g.lane===q.lane,delta=Math.abs(ms-q.arrival),window=g.window;
  const result=!good?0:c.ready&&g.height===q.height?100:delta<=window*1.6?50:0;
  return g.log[g.i]={result,label:result===100?'Поймал':result===50?'Отбил':'Пропустил'};
 }
 function next(g){if(!g.log[g.i])return false;g.i++;g.lane=g.height=null;return true;}
 function score(g){return g.i===g.shots.length?g.log.reduce((n,x)=>n+x.result,0)/(g.shots.length*100):null;}
 return {lanes,heights,levels,create,shot,choose,cue,catchBall,next,score};
});
