(function(root,factory){const c=factory(root);if(typeof module!=='undefined')module.exports=c;else root.Presentation=c})(globalThis,root=>{
 const tones={
  steps:[['triangle',116,64,.053,0,.15],['sine',65,41,.054,.006,.07]],
  boot:[['triangle',102,52,.06,0,.30],['sine',63,39,.043,.008,.16]],
  touch:[['triangle',145,65,.11,0,.7]],
  ballHandoff:[['triangle',132,62,.085,0,.38],['sine',69,45,.11,.012,.23]],
  ballMarket:[['sine',1050,720,.09,0,.16],['triangle',132,62,.10,.17,.35]],
  ballPump:[['triangle',188,109,.13,0,.12],['triangle',170,94,.14,.18,.14],['sine',115,53,.12,.35,.27]],
  net:[['triangle',218,143,.12,0,.24],['sine',132,77,.08,.032,.21]],
  glove:[['triangle',104,49,.075,0,.24],['sine',70,43,.06,.008,.19]],
  shot:[['triangle',190,53,.17,0,.85],['sine',90,45,.11,.015,.42]],
  goal:[['triangle',330,330,.18,0,.48],['triangle',440,440,.22,.11,.55],['sine',660,610,.48,.23,.7]],
  fullTime:[['sine',1920,1660,.13,0,.24],['sine',1960,1550,.24,.18,.27]],
  kickoff:[['sine',1480,1930,.19,0,.26],['sine',1770,1980,.145,.035,.15]],
  whistle:[['sine',1680,1980,.18,0,.34],['sine',1820,1600,.20,.23,.30]],
  special:[['triangle',270,560,.15,0,.45],['sine',430,830,.30,.11,.56]]
 };
 const values=[0,25,50,75,100], practiceTempos=[65,80,100];
 function read(s){return {volume:values.includes(s?.presentation?.volume)?s.presentation.volume:0,music:values.includes(s?.presentation?.music)?s.presentation.music:0,reduce:s?.presentation?.reduce===true,lite:s?.presentation?.lite===true,contrast:s?.presentation?.contrast===true,weatherFX:s?.presentation?.weatherFX!==false,practiceTempo:practiceTempos.includes(s?.presentation?.practiceTempo)?s.presentation.practiceTempo:100};}
 function setting(s,key,v){
  if(key==='practiceTempo'&&!practiceTempos.includes(v)||['volume','music'].includes(key)&&!values.includes(v)||['reduce','lite','contrast','weatherFX'].includes(key)&&typeof v!=='boolean'||!['volume','music','reduce','lite','contrast','weatherFX','practiceTempo'].includes(key))return false;
  s.presentation={...read(s),[key]:v};return true;
 }
 function practiceElapsed(s,practice,elapsed){return elapsed*(practice===true?read(s).practiceTempo/100:1);}
 function cue(fx){
  if(!fx)return null;
  if(fx.before?.score&&fx.end?.score&&fx.end.score.some((n,i)=>n>fx.before.score[i]))return 'goal';
  if([fx.user,fx.rival].some(e=>e&&/фол|офсайд|карточк/i.test(e.label+' '+e.result)))return 'whistle';
  if(fx.special)return 'special';
  if(fx.shotResult)return 'shot';
  return ['cover','close','recover','cede','hold'].includes(fx.move)?null:'touch';
 }
 let ctx=null;
 function play(k,v,allowed=()=>true){
  const events=Object.hasOwn(tones,k)&&tones[k],Audio=root.AudioContext||root.webkitAudioContext;
  if(!events||!values.includes(v)||!v||!Audio)return false;
  try {
   ctx??=new Audio();const context=ctx;
   const render=()=>{
    if(context.state!=='running'||!allowed())return;
    const t=context.currentTime+.015;
    for(const [type,from,to,length,delay,peak] of events){
     const x=t+delay,o=context.createOscillator(),gain=context.createGain();
     o.type=type;o.frequency.setValueAtTime(from,x);o.frequency.exponentialRampToValueAtTime(to,x+length);
     gain.gain.setValueAtTime(.0001,x);gain.gain.exponentialRampToValueAtTime(peak*v*.0015,x+.012);gain.gain.exponentialRampToValueAtTime(.0001,x+length);
     o.connect(gain);gain.connect(context.destination);o.onended=()=>{o.disconnect();gain.disconnect();};o.start(x);o.stop(x+length+.005);
    }
   };
   if(context.state==='running')render();else context.resume().then(render,()=>{});
   return true;
  }catch(_){return false;}
 }
 function kickoffSound(volume,current,emit=play){
  return values.includes(volume)&&volume>0&&current()?emit('kickoff',volume,current):false;
 }
 function fullTimeSound(volume,current,emit=play){
  return values.includes(volume)&&volume>0&&current()?emit('fullTime',volume,current):false;
 }
 function firstBallSound(action,route,volume,current,emit=play){
  if(!values.includes(volume)||!volume||!current())return false;
  const cue=action==='pumpFirstBall'&&route==='repair'?'ballPump':action==='pickFirstBall'&&route==='buy'?'ballMarket':
   action==='pickFirstBall'&&route==='borrow'?'ballHandoff':null;
  return cue?emit(cue,volume,current):false;
 }
 const yardBeats=Object.freeze([Object.freeze(['touch',1170]),Object.freeze(['touch',3218]),Object.freeze(['touch',5324]),Object.freeze(['shot',6120])]);
 function unlockEffects(){
  const Audio=root.AudioContext||root.webkitAudioContext;
  if(!Audio)return false;
  try{ctx??=new Audio();if(ctx.state!=='running')Promise.resolve(ctx.resume()).catch(()=>{});return true;}catch(_){return false;}
 }
 function yardShotSound(v,result,isCurrent,short=false,enqueue=setTimeout,cancel=clearTimeout,sfx=null,unlock=unlockEffects){
  if(!result||typeof result.hit!=='boolean'||!values.includes(v)||!v||!isCurrent()||!unlock())return ()=>{};
  let active=true;
  const allowed=()=>active&&isCurrent();
  const emit=key=>{if(allowed()){if(sfx)sfx(key,v);else play(key,v,allowed);}};
  if(short){emit(result.hit?'net':'shot');return ()=>{active=false;};}
  const pending=[enqueue(()=>emit('shot'),205)];
  if(result.hit)pending.push(enqueue(()=>emit('net'),760));
  return ()=>{active=false;pending.forEach(id=>cancel(id));};
 }
 function yardReplaySound(v,isCurrent,enqueue=setTimeout,cancel=clearTimeout,sfx=play,unlock=unlockEffects){
  if(!values.includes(v)||!v||!isCurrent()||!unlock())return ()=>{};
  let active=true;
  const pending=yardBeats.map(([key,ms])=>enqueue(()=>{if(active&&isCurrent())sfx(key,v);},ms));
  return ()=>{active=false;pending.forEach(id=>cancel(id));};
 }
 // Short, quiet ambient cues on explicit match actions; no autoplay or looping.
 const skies=Object.freeze({
  'дождь':{seconds:.66,low:450,high:4000,peak:.075,texture:1},
  'гроза':{seconds:.9,low:52,high:420,peak:.13,texture:2},
  'ветер':{seconds:.78,low:140,high:1350,peak:.095,texture:3}
 });
 let skySource=null, skySequence=0;
 function stopWeather(){
  skySequence++;
  if(!skySource)return;
  const {source,gain,low,high}=skySource;skySource=null;
  try {source.stop();}catch(_){}
  for(const node of [source,gain,low,high])try {node.disconnect();}catch(_){}
 }
 function playWeather(w,v){
  stopWeather();
  const cfg=Object.hasOwn(skies,w)?skies[w]:null,Audio=root.AudioContext||root.webkitAudioContext;
  if(!cfg||!values.includes(v)||!v||!Audio||root.document?.hidden)return false;
  try{
   ctx??=new Audio();const context=ctx,sequence=skySequence;
   const render=()=>{
    if(sequence!==skySequence||context.state!=='running'||root.document?.hidden)return false;
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*cfg.seconds),context.sampleRate),data=buffer.getChannelData(0);
    let n=1691;
    for(let i=0;i<data.length;i++){
     n=(Math.imul(n,1664525)+1013904223)>>>0;
     const t=i/data.length,noise=n/2147483648-1,tone=cfg.texture===1?.7+.3*Math.sin(t*90)**4:cfg.texture===2?Math.sin(Math.PI*t)**2:.55+.45*Math.sin(1.5*Math.PI*t)**2;
     data[i]=noise*tone;
    }
    const source=context.createBufferSource(),high=context.createBiquadFilter(),low=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=buffer;high.type='highpass';high.frequency.value=cfg.low;low.type='lowpass';low.frequency.value=cfg.high;
    const start=context.currentTime+.015,peak=cfg.peak*v*.01;
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(peak,start+.08);
    gain.gain.exponentialRampToValueAtTime(.0001,start+cfg.seconds);
    source.connect(high);high.connect(low);low.connect(gain);gain.connect(context.destination);
    skySource={source,high,low,gain};
    source.onended=()=>{if(skySource?.source===source){skySource=null;for(const node of [source,high,low,gain])node.disconnect();}};
    source.start(start);source.stop(start+cfg.seconds+.005);return true;
   };
   if(context.state==='running')return render();
   context.resume().then(()=>{try{render();}catch(_){}},()=>{});return true;
  }catch(_){stopWeather();return false;}
 }
 const contrastColors=Object.freeze({grass:'#142b28',edge:'#142330',line:'#eefcff',
  home:'#86e4ff',away:'#ffd27a',ball:'#fff',outline:'#091115'});
 function marker(team){return team===0?'circle':'square';}
 function goalChanges(effect){
  const schema=[['happy','Настроение',5],['mot','Мотивация',4],['conf','Уверенность',6],['focus','Концентрация',2],['stress','Стресс',-2]];
  return schema.flatMap(([key,name,limit])=>{
   const n=effect?.[key];
   if(!Number.isFinite(n)||n===0||Math.sign(n)!==Math.sign(limit)||Math.abs(n)>Math.abs(limit))return [];
   return [{name,text:(n>0?'+':'−')+Math.abs(Number(n.toFixed(1))).toLocaleString('ru-RU')}];
  });
 }
 function offlineStatus(supported,controlled,cached){
  if(!supported)return 'no-support';
  if(!controlled)return 'pending';
  return cached?'ready':'no-copy';
 }
 function graphics(lite,dpr){
  return {dpr:lite?1:Math.max(1,Math.min(2,dpr||1)),crowd:!lite,grass:!lite,weather:!lite,cinema:!lite};
 }
 return {values,practiceTempos,read,setting,practiceElapsed,cue,play,kickoffSound,fullTimeSound,firstBallSound,unlockEffects,yardReplaySound,yardShotSound,playWeather,stopWeather,graphics,contrastColors,marker,goalChanges,offlineStatus};
});
