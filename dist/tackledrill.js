(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.TackleDrill=c})(globalThis,()=>{
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',window:210,pace:1.24,feints:0}),
  normal:Object.freeze({name:'Обычно',window:135,pace:1,feints:1}),
  hard:Object.freeze({name:'Сложно',window:85,pace:.8,feints:2}),
 });
 function duel(seed,level='normal',round=0){
  if(!Object.hasOwn(levels,level))level='normal';
  const l=levels[level],v=(Math.imul((seed+round*973)>>>0,1664525)+1013904223)>>>0;
  const centre=Math.round((1040+v%520)*l.pace),span=l.window;
  return {centre,span,end:centre+span+420,feint:l.feints>0&&round%3!==0,feintAgain:l.feints===2&&round%3===0};
 }
 function cue(q,ms){
  if(!q||!Number.isFinite(ms)||ms<0)return 'wait';
  if(ms>q.end)return 'expired';
  if(Math.abs(ms-q.centre)<=q.span)return 'clean';
  const early=q.centre-q.span-ms;
  return (q.feint&&early>140&&early<=285||q.feintAgain&&early>290&&early<=420)?'feint':'wait';
 }
 function position(q,ms){
  if(cue(q,ms)==='feint')return 247;
  if(ms<=q.centre)return 60+240*Math.max(0,ms/q.centre);
  return 300+240*Math.min(1,(ms-q.centre)/(q.end-q.centre));
 }
 function label(state){return {clean:'● ЧИСТО',feint:'◆ ФИНТ — ЖДИ',wait:'○ ЖДИ',expired:'○ ОКНО ПРОШЛО',between:'— СЛЕДУЮЩАЯ ДУЭЛЬ'}[state]??'○ ЖДИ';}
 function attempt(q,ms){
  const state=cue(q,ms);
  return {points:state==='clean'?1:0,feedback:state==='clean'?'Чистый отбор · 100%.':state==='feint'?'Соперник показал финт. Дождись сигнала «ЧИСТО».':ms>q.centre+q.span?'Поздно: окно отбора закрыто.':'Рано: окно отбора ещё не открыто.'};
 }
 const score=(q,ms)=>attempt(q,ms).points;
 return {levels,duel,cue,position,score,label,attempt};
});
