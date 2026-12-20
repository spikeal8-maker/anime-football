(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.PenTrain=c})(globalThis,()=>{
 const lanes=['Слева','По центру','Справа'];
 const levels={easy:{name:'Легко',pace:1.18,aim:1.24,read:.7},normal:{name:'Обычно',pace:1,aim:1,read:.46},hard:{name:'Сложно',pace:.82,aim:.72,read:.16}};
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const cfg=levels[level];
  let x=seed>>>0;
  const rounds=Array.from({length:practice?1:5},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   return {bias:x%3,goal:.50+(x%19)*.01,width:(practice?.18:.145-i*.012)*cfg.aim,period:(practice?1900:1700-i*85)*cfg.pace,read:cfg.read};
  });
  return {seed:seed>>>0,level,practice,rounds,i:0,lane:null,log:[]};
 }
 const current=g=>g.rounds[g.i];
 function choose(g,lane){
  if(!current(g)||g.log[g.i]||!Number.isInteger(lane)||lane<0||lane>2)return false;g.lane=lane;return true;
 }
 function marker(g,elapsed){
  const q=current(g);if(!q||!Number.isFinite(elapsed)||elapsed<0)return null;
  const n=elapsed%q.period/(q.period/2);return n<1?n:2-n;
 }
 function keeper(g,elapsed){
  const q=current(g),t=marker(g,elapsed);
  if(!q||t===null)return null;
  const late=t>q.goal+q.width*q.read;
  return {lane:late?(q.bias+1)%3:q.bias,late};
 }
 function kick(g,elapsed){
  const q=current(g),t=marker(g,elapsed);if(!q||t===null||g.lane===null||g.log[g.i])return null;
  const dive=keeper(g,elapsed).lane;
  const type=Math.abs(t-q.goal)>q.width?'мимо':dive===g.lane?'сейв':'гол';
  return g.log[g.i]={type,lane:g.lane,dive,t};
 }
 function next(g){if(!g.log[g.i])return false;g.i++;g.lane=null;return true;}
 function score(g){return g.i===g.rounds.length?g.log.filter(x=>x.type==='гол').length/g.rounds.length:null;}
 return {levels,lanes,create,current,choose,marker,keeper,kick,next,score};
});
