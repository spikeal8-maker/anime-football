(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.SprintDrill=c})(globalThis,()=>{
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',pace:1.23,reaction:2100,finish:4900,error:80}),
  normal:Object.freeze({name:'Обычно',pace:1,reaction:1600,finish:4200,error:60}),
  hard:Object.freeze({name:'Сложно',pace:.82,reaction:850,finish:3250,error:40}),
 });
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const scale=levels[level];
  let x=seed>>>0;
  const runs=Array.from({length:practice?1:3},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   return {go:1080+x%590,feint:level==='hard'||level==='normal'&&!practice&&i!==1,step:Math.round((practice?290:245-i*13)*scale.pace)};
  });
  return {practice,level,seed:seed>>>0,runs,i:0,log:[],launch:null,steps:[],nextSide:0};
 }
 const run=g=>g.runs[g.i];
 function signal(g,ms){
  const q=run(g),scale=levels[g.level];if(!q||!Number.isFinite(ms)||ms<0)return null;
  if(g.log[g.i])return 'over';
  if(g.launch!==null)return ms>g.launch+scale.finish?'expired':'running';
  if(ms>q.go+scale.reaction)return 'expired';
  return ms>=q.go?'go':q.feint&&(ms>=q.go-470&&ms<q.go-240||g.level==='hard'&&ms>=q.go-750&&ms<q.go-590)?'false':'wait';
 }
 function launch(g,ms){
  const s=signal(g,ms);if(!s||s==='running'||s==='over'||s==='expired')return false;
  if(s!=='go'){g.log[g.i]={points:0,label:'Фальстарт'};return true;}
  g.launch=ms;return true;
 }
 function step(g,ms,side){
  const q=run(g);if(signal(g,ms)!=='running'||g.nextSide!==side)return false;
  const last=g.steps.at(-1)??g.launch,dt=ms-last;
  if(dt<(g.practice?135:115))return false;
  g.steps.push(ms);g.nextSide=1-side;
  if(g.steps.length===8){
   const time=ms-q.go,errors=g.steps.reduce((n,t,i)=>n+Math.abs(t-(g.steps[i-1]??g.launch)-q.step),0);
   g.log[g.i]={points:Math.max(0,Math.min(100,Math.round((q.step*8+280)/time*100-errors/levels[g.level].error))),label:'Финиш',millis:time};
  }
  return true;
 }
 function expire(g,ms){if(signal(g,ms)!=='expired')return false;g.log[g.i]={points:0,label:g.launch===null?'Старт пропущен':'Не финишировал'};return true;}
 function next(g){if(!g.log[g.i])return false;g.i++;g.launch=null;g.steps=[];g.nextSide=0;return true;}
 function score(g){return g.i===g.runs.length?g.log.reduce((n,x)=>n+x.points,0)/(g.runs.length*100):null;}
 return {levels,create,run,signal,launch,step,expire,next,score};
});
