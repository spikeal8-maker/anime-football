(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.StrengthDrill=c})(globalThis,()=>{
 const levels=Object.freeze({
  easy:Object.freeze({name:'Легко',trial:265,window:235,fall:7}),
  normal:Object.freeze({name:'Обычно',trial:215,window:195,fall:9}),
  hard:Object.freeze({name:'Сложно',trial:155,window:155,fall:10})
 });
 function create(seed,practice=false,level='normal'){
  if(!Object.hasOwn(levels,level))level='normal';
  const l=levels[level];
  let x=seed>>>0;
  const reps=Array.from({length:practice?2:12},(_,i)=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   return {aim:610+x%460,window:practice?l.trial:l.window-i*l.fall};
  });
  return {seed:seed>>>0,level,practice,reps,i:0,log:[],start:null};
 }
 const rep=g=>g.reps[g.i];
 function begin(g,now){if(!rep(g)||g.start!==null||g.log[g.i]||!Number.isFinite(now))return false;g.start=now;return true;}
 function elapsed(g,now,mult=1){return g.start!==null&&Number.isFinite(now)&&now>=g.start?(now-g.start)*mult:null;}
 function release(g,now,mult=1){
  const q=rep(g),used=elapsed(g,now,mult);if(!q||used===null||g.log[g.i])return null;
  g.start=null;return g.log[g.i]={used,ok:Math.abs(used-q.aim)<=q.window};
 }
 function cancel(g){if(g.start===null)return false;g.start=null;return true;}
 function next(g){if(!g.log[g.i])return false;g.i++;return true;}
 function score(g){return g.i===g.reps.length?g.log.filter(r=>r.ok).length/g.reps.length:null;}
 return {levels,create,rep,begin,elapsed,release,cancel,next,score};
});
