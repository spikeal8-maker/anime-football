(function(root,factory){const c=factory(root);if(typeof module!=='undefined')module.exports=c;else root.GameMusic=c})(globalThis,root=>{
const values=Object.freeze([0,25,50,75,100]);
const scores={
 narration:{beat:.60,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]],melody:[]},
 intro:{beat:.45,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]],melody:[69,null,72,76,74,null,72,null,67,72,null,76,74,71,null,67]},
 city:{beat:.53,chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62]],melody:[72,76,79,76,74,null,72,67,69,72,76,72,74,null,71,67]},
 match:{beat:.34,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,62]],melody:[69,72,76,81,77,76,72,74,79,76,72,79,74,71,67,76]}
};
const opening=Object.freeze({cutMs:4600,endMs:10800});
const freq=n=>440*2**((n-69)/12);
function samples(kind,rate=22050){
 if(!Object.hasOwn(scores,kind))return null;
 const q=scores[kind],arr=new Float32Array(Math.round(rate*q.beat*24));
 function note(midi,at,span,gain,bright){
  const count=Math.floor(span*rate),offset=Math.round(at*rate),phase=2*Math.PI*freq(midi)/rate;
  for(let i=0;i<count&&offset+i<arr.length;i++){
   const k=i/rate,env=Math.min(1,k/.023,(span-k)/.065)*Math.exp(-1.6*k);
   arr[offset+i]+=gain*env*(Math.sin(i*phase)+bright*.28*Math.sin(i*phase*2)+bright*.1*Math.sin(i*phase*3));
  }
 }
 for(let bar=0;bar<4;bar++){
  const chord=q.chords[bar],start=bar*6*q.beat;
  note(chord[0]-12,start,q.beat*2.7,.20,.25);
  note(chord[0]-12,start+3*q.beat,q.beat*2.7,.16,.25);
  for(let step=0;step<6;step++){
   note(chord[[1,2,3,2,1,3][step]],start+step*q.beat,q.beat*1.36,.1,.42);
   if(kind==='match'&&step%2===0)note(33,start+step*q.beat,.14,.08,.28);
  }
  for(let i=0;i<4;i++){const n=q.melody[bar*4+i];if(Number.isFinite(n))note(n,start+i*q.beat*1.5,q.beat*1.35,.17,kind==='match'?.74:.24);}
 }
 if(kind==='narration'){
  for(let i=0;i<arr.length;i++)arr[i]*=.32*Math.min(1,i/(rate*.18));
 }
 if(kind==='intro'){
  // While still indoors the hero hears one distant ball. The second scene has its own live cues.
  const distant=contactSamples('pass',rate),offset=Math.round(1.6*rate);
  for(let i=0;i<distant.length&&offset+i<arr.length;i++)arr[offset+i]+=distant[i]*.19;
 }
 const fade=Math.floor(rate*(kind==='intro'?.65:.12));for(let i=0;i<fade;i++)arr[arr.length-1-i]*=i/fade;
 return arr;
}
function contactSamples(kind,rate=22050){
 if(!['pass','trap'].includes(kind))return null;
 const pass=kind==='pass',arr=new Float32Array(Math.round((pass?.18:.12)*rate));
 let seed=32741,soft=0;
 for(let i=0;i<arr.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  soft+=(pass?.22:.12)*(seed/2147483648-1-soft);
  const t=i/rate,env=Math.min(1,t/.004)*Math.exp(-(pass?28:39)*t);
  arr[i]=(pass?.48:.30)*env*(.65*Math.sin(2*Math.PI*((pass?87:69)-70*t)*t)+.35*soft);
 }
 return arr;
}
function makeController(Audio){
 let ctx=null,source=null,amp=null,current=null,armed=false,revision=0,desired=null;
 const buffers=new Map(),fxBuffers=new Map(),fxSources=new Set();
 function stop(){
  for(const fx of fxSources){try{fx.stop();fx.disconnect();}catch{}}
  fxSources.clear();
  if(source){try{source.stop();source.disconnect();amp.disconnect();}catch{}source=null;amp=null;}
  current=null;
 }
 function sync(theme,volume,{gesture=false,hidden=false,onPlayback,openingOffset=0}={}){
  if(gesture)armed=true;
  const target=!hidden&&Object.hasOwn(scores,theme)&&values.includes(volume)&&volume?theme:null;
  if(!target){desired=null;revision++;stop();return;}
  if(!armed)return;
  if(!Audio){onPlayback?.('unavailable');return;}
  if(desired?.theme===theme&&desired.volume===volume&&(current||!gesture))return;
  desired={theme,volume};
  const rev=++revision;
  const fail=()=>{if(rev===revision){desired=null;stop();onPlayback?.('unavailable');}};
  try{
   ctx??=new Audio();
   const play=()=>{
    if(rev!==revision)return;
    if(ctx.state!=='running'){fail();return;}
    try{
     if(current===theme){amp.gain.value=volume*.0028;onPlayback?.('playing');return;}
     stop();
     if(!buffers.has(theme)){const a=samples(theme);const b=ctx.createBuffer(1,a.length,22050);b.copyToChannel(a,0);buffers.set(theme,b);}
     source=ctx.createBufferSource();amp=ctx.createGain();amp.gain.value=volume*.0028;
     source.buffer=buffers.get(theme);source.loop=theme!=='intro';source.connect(amp);amp.connect(ctx.destination);if(theme==='intro'&&openingOffset===opening.cutMs)source.start(0,openingOffset/1000);else source.start();current=theme;
    }catch{fail();return;}
    onPlayback?.('playing');
   };
   if(ctx.state==='running')play();else Promise.resolve(ctx.resume()).then(play,fail);
  }catch{fail();}
 }
 function openingContact(kind){
  if(!['intro','narration'].includes(current)||ctx?.state!=='running'||!amp||!['pass','trap'].includes(kind))return false;
  let fx;
  try{
   if(!fxBuffers.has(kind)){
    const a=contactSamples(kind),audio=ctx.createBuffer(1,a.length,22050);audio.copyToChannel(a,0);fxBuffers.set(kind,audio);
   }
   fx=ctx.createBufferSource();fx.buffer=fxBuffers.get(kind);fx.connect(amp);
   fxSources.add(fx);fx.onended=()=>{if(fxSources.delete(fx))fx.disconnect();};fx.start();return true;
  }catch{if(fx&&fxSources.delete(fx)){try{fx.disconnect();}catch{}}return false;}
 }
 return {sync,openingContact};
}
function makeNarrator(engine,Utterance){
 let active=null;
 function voice(){
  try{return typeof Utterance==='function'?(engine?.getVoices?.()??[]).find(v=>v.localService===true&&/^ru(?:[-_]|$)/i.test(v.lang)):null;}
  catch{return null;}
 }
 function stop(){
  if(!active)return;
  const reading=active;active=null;
  try{engine.cancel();}catch{}
  reading.onState?.(false);
 }
 function speak(text,onState,onEnd,onError){
  const selected=voice();
  if(!selected||typeof text!=='string'||!text.trim())return false;
  stop();
  try{
   const u=new Utterance(text);u.voice=selected;u.lang=selected.lang;u.rate=.94;
   active={u,onState};
   const finish=completed=>{if(active?.u===u){active=null;onState?.(false);if(completed)onEnd?.();else onError?.();}};
   u.onend=()=>finish(true);u.onerror=()=>finish(false);
   onState?.(true);engine.speak(u);return true;
  }catch{stop();onError?.();return false;}
 }
 return {ready:()=>!!voice(),reading:()=>!!active,stop,speak,watch:fn=>engine?.addEventListener?.('voiceschanged',fn)};
}
return {values,opening,samples,contactSamples,create:()=>makeController(root.AudioContext||root.webkitAudioContext),makeController,makeNarrator,
 createNarrator:()=>makeNarrator(root.speechSynthesis,root.SpeechSynthesisUtterance)};
});
