'use strict';
const yardPreview=typeof location!=='undefined'&&typeof location.search==='string'&&/(?:^|[?&])intro=1(?:&|$)/.test(location.search);
const awayTrial=yardPreview&&/(?:^|[?&])scene=away-prep(?:&|$)/.test(location.search);
const cityChallengePreview=yardPreview&&/(?:^|[?&])scene=city-challenge(?:&|$)/.test(location.search);
const cityChallengeDefence=cityChallengePreview&&/(?:^|[?&])goal=defence(?:&|$)/.test(location.search);
const clubBudgetPreview=yardPreview&&/(?:^|[?&])scene=club-budget(?:&|$)/.test(location.search);
const cityWorldPreview=yardPreview&&/(?:^|[?&])scene=city-world(?:&|$)/.test(location.search);
const cityWorldGuest=cityWorldPreview&&/(?:^|[?&])entry=guest(?:&|$)/.test(location.search);
const citySponsorPreview=yardPreview&&/(?:^|[?&])scene=city-sponsor(?:&|$)/.test(location.search);
const worldFinalTrial=yardPreview&&/(?:^|[?&])scene=world-final(?:&|$)/.test(location.search);
const intlAwayTrial=yardPreview&&/(?:^|[?&])scene=international-away(?:&|$)/.test(location.search);
const intlTrialResults=new Map();
const nationalTrial=yardPreview&&/(?:^|[?&])scene=national-debut(?:&|$)/.test(location.search);
const cityAttackPreview=yardPreview&&/(?:^|[?&])scene=city-attack(?:&|$)/.test(location.search);
const cityFestivalPreview=yardPreview&&/(?:^|[?&])scene=city-festival(?:&|$)/.test(location.search);
const rebuildPreview=yardPreview&&/(?:^|[?&])scene=rebuild(?:&|$)/.test(location.search);
const openingPreview=yardPreview&&/(?:^|[?&])scene=opening(?:&|$)/.test(location.search);
const yardTrainingPreview=yardPreview&&/(?:^|[?&])scene=training(?:&|$)/.test(location.search);
const yardDrawPreview=yardPreview&&/(?:^|[?&])scene=yard-draw(?:&|$)/.test(location.search);
const yardDuoPreview=yardDrawPreview||yardPreview&&/(?:^|[?&])scene=yard-duo(?:&|$)/.test(location.search);
const derbyPreview=yardPreview&&/(?:^|[?&])scene=derby(?:&|$)/.test(location.search);
const derbyReadPreview=derbyPreview&&/(?:^|[?&])demo=read-pass(?:&|$)/.test(location.search);
const derbyOutletPreview=derbyPreview&&/(?:^|[?&])demo=outlet(?:&|$)/.test(location.search);
const derbyOutletFriend=derbyOutletPreview&&/(?:^|[?&])friend=leo(?:&|$)/.test(location.search)?'leo':'ren';
let openingPreviewSave=null,readPassStart=null,readPassPrevious=null,readPassArchive=[],outletDemoStart=null,outletDemoPrevious=null;
let cityAttackStart=null,cityAttackPrevious=null;
const trialDerbyScores=new Map();
const temporaryOpeningStore={getItem:()=>openingPreviewSave,setItem:(key,raw)=>{openingPreviewSave=raw;}};
const careerStorage=()=>openingPreview||derbyPreview||yardTrainingPreview||yardDuoPreview||rebuildPreview||clubBudgetPreview||cityFestivalPreview||citySponsorPreview||cityWorldPreview||cityChallengePreview||cityAttackPreview||nationalTrial||intlAwayTrial||worldFinalTrial||awayTrial?temporaryOpeningStore:yardPreview?sessionStorage:localStorage;
const F=Football,$=s=>document.querySelector(s),root=$('#root'),tabs=$('#tabs'),rows=ROSTER,key=yardPreview?'rising-stars-prologue-preview-v1':'rising-stars-v1',palette=['#f3c679','#82dccc','#caa5fb','#f39e82','#9fc5ff'];
let s,tab=clubBudgetPreview?'club-network':cityChallengePreview||rebuildPreview||cityFestivalPreview||citySponsorPreview||cityAttackPreview||intlAwayTrial||worldFinalTrial||awayTrial?'league':'career',d=null,msgId,scene=null,movePin='home',lineSlot=null,offerId=null,marketRole='all',academyTab='training',candidate=null,trialReview=-1,chapterId=null,baseQuote=null,reportId=null;
function replayDrawExample(trial){
 const m=Story.yardDuoMatch(trial,rows,1);
 if(!m)return false;
 const g=Tactical.create(m,{short:true,windFlight:1,groundRoll:1,defensiveHandoffRules:2});
 if(!MatchSave.begin(trial,g,'short'))return false;
 for(let i=0;i<12&&g.phase!=='end';i++){
  if(g.phase==='half'){if(!Tactical.half(g))return false;continue;}
  const options=Tactical.opts(g).filter(x=>!x.tired&&!x.offside&&!x.returnFlag);
  const x=options.find(x=>x.id==='shot')??options.find(x=>x.id==='run')??options[0];
  if(!x||!Tactical.commit(g,g.serial,x.id,x.to)||!Tactical.complete(g))return false;
 }
 return m.score[0]===0&&m.score[1]===0&&Story.recordYardDuo(trial,g)&&MatchSave.clear(trial,m.matchId);
}
function freshCareer(derbyRole='forward'){
 const newStory=()=>Story.beginRoad(F.newCareer(rows),!yardPreview||yardDuoPreview||yardTrainingPreview&&/(?:^|[?&])duo=1(?:&|$)/.test(location.search)),trial=newStory();
 if(worldFinalTrial){
  // Sample regular season only. There is deliberately no final result.
  delete trial.campaign.solo;
  const l=League.ensure(trial);
  trial.campaign.route='open';trial.campaign.city={route:'borrow'};
  trial.campaign.results={yard:{},street:{},city:{season:1}};
  Object.assign(l,{level:3,number:4});
  for(const _ of League.rounds(l)){
   const f=League.next(trial);trial.day=f.day;
   if(!League.record(trial,{fixture:f.key,matchId:'final-prelude-'+f.key,phase:'FINISHED',score:[3,0],weather:f.weather}))return newStory();
  }
  const f=WorldFinal.next(trial);if(!f)return newStory();
  trial.day=f.day;trial.coins=3000;
  return trial;
 }
 if(clubBudgetPreview){
  League.ensure(trial);
  trial.coins=6500;
  trial.worldFinals=[{won:true,season:2,key:'W2-final',id:'demo-club-final',score:[2,1]}];
  return trial;
 }
 if(intlAwayTrial){
  // Only previous rounds are sample history. The first foreign away match starts 0:0.
  delete trial.campaign.solo;
  const l=League.ensure(trial);
  trial.campaign.route='open';trial.campaign.city={route:'borrow'};
  trial.campaign.results={yard:{},street:{},city:{season:1}};
  Object.assign(l,{level:2,number:3});
  for(const _ of League.rounds(l)){
   const f=League.next(trial);trial.day=f.day;
   if(League.intlSponsorOffer(trial,f))return trial;
   if(!League.record(trial,{fixture:f.key,matchId:'away-example-'+f.key,phase:'FINISHED',score:[1,1],weather:f.weather}))break;
  }
  return newStory();
 }
 if(nationalTrial){
  // The earlier season is a demo fixture. The national match must be played.
  delete trial.campaign.solo;
  const league=League.ensure(trial);
  trial.campaign.route='open';trial.campaign.city={route:'borrow'};
  trial.campaign.results={yard:{},street:{},city:{season:league.number}};
  for(const _ of League.rounds(league)){
   const f=League.next(trial);trial.day=f.day;
   if(!League.record(trial,{fixture:f.key,matchId:'national-rehearsal-'+f.key,phase:'FINISHED',score:[3,0]}))return newStory();
  }
  if(!League.rollSeason(trial))return newStory();
  trial.day=League.next(trial).day;
  return trial;
 }
 if(awayTrial){
  delete trial.campaign.solo;
  const league=League.ensure(trial);
  Object.assign(league,{number:3,calendarPattern:1});
  for(let i=0;i<3;i++){
   const f=League.next(trial);trial.day=f.day;
   if(!League.record(trial,{fixture:f.key,matchId:'away-example-'+i,phase:'FINISHED',score:[1,1],weather:f.weather}))return newStory();
  }
  trial.day=League.next(trial).day;
  const hero=Story.hero(trial);hero.energy=76;hero.focus=70;return trial;
 }
 if(cityFestivalPreview||citySponsorPreview||cityAttackPreview||cityWorldPreview||cityChallengePreview){
  delete trial.campaign.solo;
  delete trial.campaign.yardSettings;
  League.ensure(trial);
  const road=(id,key,score)=>Story.recordRoad(trial,{storyFixture:id,storyDistrictKey:key,phase:'FINISHED',matchId:'demo-festival-'+key,score});
  if(!road('yard','yard',[0,0])||!Story.chooseRoad(trial,'open'))return newStory();
  for(let i=0;i<3;i++){
   const f=Story.roadFixture(trial,'street');
   if(!f||!road('street',f.districtKey,[0,2]))return newStory();
  }
  if(cityWorldPreview){
   const f=Story.roadFixture(trial,'street');
   if(f?.districtKey!=='D-TRY'||!Story.recordRoad(trial,{storyFixture:'street',storyDistrictKey:f.districtKey,phase:'FINISHED',matchId:'city-world-preview',score:cityWorldGuest?[0,1]:[1,0],auditionGuestRule:1}))return newStory();
   trial.day=League.next(trial).day;return trial;
  }
  if(!road('street','D-TRY',[1,0])||!Story.cityDecision(trial,'borrow'))return newStory();
  if(cityChallengePreview){
   const record=score=>{
    const f=League.next(trial);trial.day=f.day;
    const m={fixture:f.key,matchId:'city-challenge-sample-'+f.key,phase:'FINISHED',score,storyCity:!trial.campaign.results.city,weather:f.weather};
    return League.record(trial,m)&&(!m.storyCity||Story.recordCity(trial,m));
   };
   const goalSeason=cityChallengeDefence?3:2;
   while(trial.league.number<goalSeason){
    for(const _ of League.rounds(trial.league))if(!record([0,2]))return newStory();
    if(!League.rollSeason(trial))return newStory();
   }
   trial.day=League.next(trial).day;
   if(!Story.enterCitySeasonEvent(trial))return newStory();
   const prior=cityChallengeDefence?[[1,0],[1,1]]:[[1,0],[0,2]];
   for(const score of prior)if(!record(score))return newStory();
   trial.day=League.next(trial).day;return trial;
  }
  if(citySponsorPreview||cityAttackPreview){trial.day=League.next(trial).day;return trial;}
  if(!Story.enterCityFestival(trial))return newStory();
  const first=League.next(trial),sample={fixture:first.key,matchId:'demo-festival-first-tour',phase:'FINISHED',score:[1,1],weather:first.weather,storyCity:true};
  trial.day=first.day;
  if(!League.record(trial,sample)||!Story.recordCity(trial,sample))return newStory();
  trial.day=League.next(trial).day;
  return trial;
 }
 if(rebuildPreview){
  const league=League.ensure(trial);
  league.level=1;
  for(let i=0;i<League.rounds(league).length;i++){
   const f=League.next(trial);
   trial.day=f.day;
   if(!League.record(trial,{fixture:f.key,matchId:'demo-rebuild-'+(i+1),phase:'FINISHED',score:i%3===2?[1,2]:[0,1],weather:f.weather}))return newStory();
  }
  return trial;
 }
 if(yardTrainingPreview){
  const windy=/(?:^|[?&])weather=wind(?:&|$)/.test(location.search);
  if(windy)trial.day=Array.from({length:60},(_,i)=>i+1).find(day=>F.forecastWeather(day)==='ветер')??trial.day;
  return Story.pickFirstBall(trial,'borrow')&&Story.roadStage(trial)==='solo'?trial:newStory();
 }
 if(!derbyPreview&&!yardDuoPreview)return trial;
 const friend=derbyOutletFriend,steps=friend==='leo'?['lead','left']:['feet','right'];
 const motive=yardDuoPreview&&!yardDrawPreview?/(?:^|[?&])motive=(team|chance)(?:&|$)/.exec(location.search)?.[1]:null;
 if(['team','chance'].includes(motive))Story.pickYardIntention(trial,motive);
 if(!Story.pickFirstBall(trial,'borrow')||!Story.soloTargets.every(lane=>Story.soloShot(trial,lane).hit)||
  !Story.inviteRoad(trial,friend)||!steps.every(step=>Story.pairChoice(trial,step)?.ok)||
  !Story.pairChoice(trial,derbyOutletPreview?'layoff':'shot')?.done)return newStory();
 if(yardDuoPreview)return Story.roadStage(trial)==='yard-duo'&&(!yardDrawPreview||replayDrawExample(trial))?trial:newStory();
 if(!Story.pickYard(trial,'recruit','kai')||!Story.pickYard(trial,'captain','ren')||
  !Story.pickYard(trial,'role',derbyRole==='midfield'?'midfield':'forward')||Story.roadStage(trial)!=='yard')return newStory();
 return trial;
}
let careerRaw=null;
try{careerRaw=careerStorage().getItem(key)??null;const q=JSON.parse(careerRaw);if(q?.v===1&&q.p?.length===11)s=q}catch(_){}s??=freshCareer();Story.prepareRoadIntro(s);
if(yardPreview){
 const back=$('#yard-preview-return');
 if(back){back.href=location.pathname==='/play-current'?'/play-current':'/';if(derbyPreview)back.textContent='Пробное дерби · к своей карьере';if(yardTrainingPreview)back.textContent='Пробная тренировка · к своей карьере';if(yardDuoPreview)back.textContent=yardDrawPreview?'Три решения после 0:0 · к своей карьере':'Пробный матч 2×2 · к своей карьере';if(rebuildPreview)back.textContent='Пробный сезон · к своей карьере';if(cityFestivalPreview)back.textContent='Пробное событие · к своей карьере';if(citySponsorPreview)back.textContent='Пробный договор · к своей карьере';if(cityWorldPreview)back.textContent='Пробный город · к своей карьере';if(clubBudgetPreview)back.textContent='Пробный второй клуб · к своей карьере';if(cityChallengePreview)back.textContent='Пробный вызов · к своей карьере';if(cityAttackPreview)back.textContent='Пробная атака · к своей карьере';if(nationalTrial)back.textContent='Пробный дебют · к своей карьере';if(intlAwayTrial)back.textContent='Международный выезд · к своей карьере';if(worldFinalTrial)back.textContent='Пробный финал · к своей карьере';if(awayTrial)back.textContent='Пробный выезд · к своей карьере';back.hidden=false;}
 const online=tabs.querySelector('[data-tab="duel"]');if(online)online.hidden=true;
}
const rk={GK:'ВР',DF:'ЗЩ',MF:'ПЗ',FW:'НП'},sn={shot:'Удар',pass:'Пас',dribble:'Дриблинг',tackle:'Отбор',hold:'Контроль',save:'Сейв',pace:'Скорость',endurance:'Выносливость',composure:'Самообладание',focus:'Концентрация'};
const psel=()=>Squad.known(s,s.selected)||s.p[8],fmt=n=>Math.round(n),cap=x=>x[0].toUpperCase()+x.slice(1);
function save(state=s){
 try{
  const raw=careerStorage().getItem(key)??null;
  if(staleCareer(raw))return false;
  const next=JSON.stringify(state);
  if(next!==raw)careerStorage().setItem(key,next);
  careerRaw=next;return true;
 }catch(_){return false}
}
function staleCareer(raw){
 if(raw===careerRaw)return false;
 const dialog=$('#stale-career');
 if(dialog?.showModal&&!dialog.open){
  let persisted;try{persisted=JSON.parse(raw)}catch(_){}
  const reset=!!persisted?.resetStamp&&persisted.resetStamp!==s.resetStamp;
  const title=$('#stale-career-title'),note=$('#stale-career-note'),button=$('#stale-career-reload');
  if(title)title.textContent=reset?'Прохождение сброшено':'Прогресс изменился в другой вкладке';
  if(note)note.textContent=reset?'Другая вкладка начала новую карьеру. Старый матч или тренировка больше не сохраняются.':'Эта вкладка не перезапишет новое сохранение. Открой актуальную версию, чтобы продолжить с записанного хода.';
  if(button)button.textContent=reset?'Открыть новую карьеру':'Открыть свежий прогресс';
  dialog.showModal();
 }
 return true;
}
function toast(x){$('#toast').textContent=x;clearTimeout(msgId);msgId=setTimeout(()=>$('#toast').textContent='',3800)}
function hud(matchForecast=null){
 s.weather=F.forecastWeather(s.day);
 const atFixture=Object.hasOwn(F.weather,matchForecast),weather=atFixture?matchForecast:s.weather;
 const label=atFixture?'Погода на поле':'Погода в городе';
 $('#club-hud').innerHTML='<span class="tag">День <strong>'+s.day+'</strong></span><span class="tag"><strong>'+s.coins+' ◈</strong></span><span class="tag weather" data-weather-context="'+(atFixture?'fixture':'city')+'" aria-label="'+label+': '+cap(weather)+'" title="'+label+'">'+F.weather[weather].icon+' '+cap(weather)+'</span>';
}
const music=GameMusic.create();
const openingMusic=GameMusic.create(),openingNarrator=GameMusic.createNarrator?.();
function updateOpeningVoice(){
 const b=root.querySelector('[data-action="readOpening"]');
 if(!b)return;
 b.hidden=!openingNarrator?.ready();
 const reading=Boolean(openingNarrator?.reading());
 b.setAttribute?.('aria-pressed',String(reading));b.textContent=reading?'Остановить озвучку':openingStep===0?'Слушать вступление':'Озвучить сцену';
 const status=$('#story-voice-status');
 if(status){const failed=openingVoiceError===openingStep;status.textContent=failed?'Не удалось включить голос. Можно читать самому или продолжить со звуком без озвучки.':'';status.hidden=!failed;}
}
function savedOpeningStep(state){
 const step=state.campaign?.firstBall?.introScene;
 return Story.roadStage(state)==='first-ball'&&[1,2].includes(step)?step:0;
}
let openingStep=savedOpeningStep(s),openingPlaying=false,openingAudioState='',openingTimers=[],openingNameDraft=null,openingVoiceError=null;
function setOpeningStep(step){
 if(![0,1,2].includes(step)||step===openingStep)return;
 openingStep=step;
 // Only a scene boundary is saved, never draft name, sound, or animation state.
 if(Story.roadStage(s)!=='first-ball'||MatchSave.read(s)||savedOpeningStep(s)===step)return;
 const next=structuredClone(s);
 if(step)next.campaign.firstBall.introScene=step;
 else delete next.campaign.firstBall.introScene;
 if(save(next))s=next;
}
openingNarrator?.watch(updateOpeningVoice);
function readOpeningScene(continueThroughIntro,gesture=false){
 const step=openingStep;
 openingVoiceError=null;
 return openingNarrator?.speak(YardPrologue.openingNarration(step,Story.heroAlias(s)),reading=>{
  if(reading&&gesture)openingMusic.sync('narration',Presentation.read(s).music,{gesture:true,hidden:document.hidden===true});
  else if(!reading){
   // Keep the accompaniment between scenes without restarting the chord.
   queueMicrotask(()=>{if(!openingNarrator?.reading()&&!openingPlaying)openingMusic.sync(null,0);});
  }
  updateOpeningVoice();
 },()=>{
  if(!continueThroughIntro||step>=1||openingStep!==step||openingPlaying||document.hidden||
   tab!=='career'||Story.roadStage(s)!=='first-ball'||MatchSave.read(s))return;
  setOpeningStep(step+1);showOpening(true);readOpeningScene(true);
 },()=>{
  if(tab==='career'&&openingStep===step&&!openingPlaying){openingVoiceError=step;updateOpeningVoice();}
 });
}
function stopOpening(){
 cancelOpeningReturnFeedback();
 for(const timer of openingTimers)clearTimeout(timer);
 openingTimers=[];openingPlaying=false;openingAudioState='';openingVoiceError=null;openingMusic.sync(null,0);openingNarrator?.stop();
}
const warmedOpeningArt=new Map();
function warmOpeningArt(){
 const first=root.querySelector('.story-opening[data-opening-step="0"] .story-opening-art,.story-opening[data-opening-step="1"] .story-opening-art');
 if(!first)return;
 const url=first.dataset?.storyShot==='sideline'?window.RisingOpeningChoice:window.RisingOpeningSideline;
 if(warmedOpeningArt.has(url)||typeof window.Image!=='function'||typeof url!=='string'||!/^\/runtime\/intro-shot-[a-f0-9]{24}\.webp$/.test(url)||typeof navigator!=='undefined'&&navigator.connection?.saveData)return;
 const prepare=()=>{
  if(warmedOpeningArt.has(url)||!first.isConnected||typeof navigator!=='undefined'&&navigator.connection?.saveData)return;
  const img=new window.Image();warmedOpeningArt.set(url,img);
  img.fetchPriority='low';img.decoding='async';
  img.addEventListener('error',()=>{if(warmedOpeningArt.get(url)===img)warmedOpeningArt.delete(url);},{once:true});
  img.src=url;
 };
 if(first.complete&&first.naturalWidth)prepare();
 else first.addEventListener('load',prepare,{once:true});
}
let animatedOpeningReturn=null,openingReturnFeedback=null;
function cancelOpeningReturnFeedback(){
 if(openingReturnFeedback)clearTimeout(openingReturnFeedback.timer);
 openingReturnFeedback=null;
}
function revealOpeningReturn(token){
 if(openingReturnFeedback!==token)return;
 cancelOpeningReturnFeedback();
 if(tab!=='career'||openingStep!==1||Story.roadStage(s)!=='first-ball'||Story.openingBallReturn(s)?.selected!==token.id)return;
 const skipHadFocus=document.activeElement?.dataset?.action==='skipYardIntro';
 showOpening(false,true);
 const target=skipHadFocus?'skipYardIntro':token.id==='partner'?'nextOpening':'openingBallReturn:partner';
 $('[data-action="'+target+'"]')?.focus?.({preventScroll:true});
}
function openingIncoming(canvas,prefs,eligible){
 if(!canvas?.dataset||!eligible||prefs.lite||yardMotionReduced(prefs)||canvas.dataset.mounted)return null;
 canvas.dataset.openingHandoff='incoming';
 let wait;
 const done=fallback=>{
  if(canvas.dataset.openingHandoff!=='incoming')return;
  clearTimeout(wait);
  if(fallback===true&&canvas.isConnected){
   YardPrologue.pauseOpeningPass?.(canvas);
   canvas.dataset.mounted='fallback';canvas.dataset.openingFallback='timeout';delete canvas.dataset.openingDrawn;
  }
  canvas.dataset.openingHandoff='ready';
 };
 wait=setTimeout(()=>done(true),2800);
 return done;
}
function playOpeningPass(){
 if(openingStep===1&&YardPrologue.mountOpeningPass){
  const prefs=Presentation.read(s);
  const saved=Story.openingBallReturn(s),returned=saved?.lines?.[saved.selected],play=animatedOpeningReturn===saved?.selected&&returned;
  const token=openingReturnFeedback,canvas=root.querySelector('[data-opening-pass]');
  const incoming=openingIncoming(canvas,prefs,!returned&&!openingPlaying);
  const mounted=YardPrologue.mountOpeningPass(canvas,prefs.lite||yardMotionReduced(prefs)||!!returned&&!play,kind=>{
   if(openingStep!==1||document.hidden)return;
   if(play)Presentation.play(kind==='trap'?'ballHandoff':'touch',prefs.volume,()=>openingStep===1&&!document.hidden);
   else if(openingNarrator?.reading()||openingPlaying&&openingAudioState==='playing')openingMusic.openingContact?.(kind);
  },play?returned:null,play&&token?()=>revealOpeningReturn(token):incoming);
  if(mounted!==true)incoming?.();
  animatedOpeningReturn=null;
  if(play&&token&&mounted!==true)revealOpeningReturn(token);
 }
}
function preserveOpeningFrame(markup,step,host,doc){
 const section=host.querySelector('.story-opening');
 const frame=section?.querySelector('.story-opening-frame'),copy=section?.querySelector('.story-opening-copy');
 if(!frame||!copy||section.dataset.openingStep!==String(step)||typeof doc.createElement!=='function')return false;
 const draft=doc.createElement('template');draft.innerHTML=markup;
 const nextCopy=draft.content.querySelector('.story-opening-copy');
 if(!nextCopy)return false;
 copy.replaceWith(nextCopy);
 const targets=frame.querySelector('.opening-pass-targets'),nextTargets=draft.content.querySelector('.opening-pass-targets');
 if(!targets&&nextTargets)frame.append(nextTargets);
 if(targets&&!nextTargets)targets.remove();
 const trace=frame.querySelector('.opening-return-fallback'),nextTrace=draft.content.querySelector('.opening-return-fallback');
 if(!trace&&nextTrace)frame.append(nextTrace);
 const replay=frame.querySelector('[data-action="replayOpeningPass"]'),nextReplay=draft.content.querySelector('[data-action="replayOpeningPass"]');
 if(!replay&&nextReplay){
  const canvas=frame.querySelector('[data-opening-pass]');
  if(['paused','complete'].includes(canvas?.dataset.mounted)){
   nextReplay.hidden=false;nextReplay.setAttribute('aria-disabled','false');
  }
  frame.append(nextReplay);
 }
 return true;
}
function openingYardIntention(){return {selected:s.campaign?.yardIntention,options:Story.yardIntentions};}
function showOpening(focus=false,preserveFrame=false,homeMotion=false){
 const markup=YardPrologue.opening(s.coins,Story.firstBallOffers(s),openingStep,openingPlaying,openingAudioState,Presentation.read(s).volume,Story.heroAlias(s),openingNameDraft,Story.homeTouch(s),homeMotion,openingYardIntention(),Story.openingBallReturn(s),!!openingReturnFeedback);
 if(!preserveFrame||!preserveOpeningFrame(markup,openingStep,root,document)){root.innerHTML=openingFrame(markup);warmOpeningArt();playOpeningPass();}
 updateOpeningVoice();
 if(focus)$('#opening-title')?.focus?.({preventScroll:true});
}
function syncMusic(gesture=false){music.sync(TurnView.active()?'match':tab==='city'?'city':null,Presentation.read(s).music,{gesture,hidden:document.hidden===true});}
const btn=(a,t,c='')=>'<button class="'+c+'" data-action="'+a+'">'+t+'</button>';
const yardNav=$('#yard-mobile-nav');
yardNav?.addEventListener?.('click',()=>yardNav.setAttribute('aria-expanded',yardNav.getAttribute('aria-expanded')==='true'?'false':'true'));
function closeYardNavOnEscape(e){
 if(e.key!=='Escape'||yardNav?.getAttribute('aria-expanded')!=='true'||!root.querySelector('.yard-intro,.story-opening'))return;
 e.preventDefault();e.stopPropagation();yardNav.setAttribute('aria-expanded','false');yardNav.focus({preventScroll:true});
}
tabs.addEventListener('keydown',closeYardNavOnEscape);
yardNav?.addEventListener('keydown',closeYardNavOnEscape);
function drillLeaveBlock(drill){
 if(!drill)return null;
 if(!drill.done)return 'Завершите тренировку или нажмите «Выйти».';
 if(!drill.claimed&&Number.isFinite(drill.pendingScore))return 'Сначала зачтите результат или выйдите без начисления.';
 return null;
}
function nav(v){if(TurnView.active()){toast('Сначала завершите матч или выйдите через его меню.');return}const block=drillLeaveBlock(d);if(block){toast(block);return}if(v!==tab){stopOpening();stopYardShot();d=null;}if(tab==='settings'&&v!=='settings'){clearPreparedCareer();resetIntent=false;resetMessage='';}yardNav?.setAttribute?.('aria-expanded','false');if(v!=='team'){teamCityTrial=false;teamLineupContext=null;}tab=v;baseQuote=null;giftQuote=null;backupIntent=null;backupMessage='';render()}
function render(){hud();for(const b of [...tabs.children].flatMap(node=>node.dataset?.tab?[node]:[...node.children])){b.classList.toggle('active',b.dataset.tab===(tab==='cup'||tab==='reports'?'league':tab==='story'?'career':tab==='abilities'?abilityFrom:tab));if(b.dataset.tab===(tab==='cup'||tab==='reports'?'league':tab==='story'?'career':tab==='abilities'?abilityFrom:tab))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}if(tab==='career')career();if(tab==='story')storyPage();if(tab==='league')leaguePage();if(tab==='club-network')networkPage();if(tab==='cup')cupPage();if(tab==='reports')reportsPage();if(tab==='team')team();if(tab==='abilities')abilitiesPage();if(tab==='academy')academy();if(tab==='city')city();if(tab==='market')market();if(tab==='settings')settingsPage();const pending=MatchSave.read(s);if(pending&&['league','cup','club-network'].includes(tab))root.insertAdjacentHTML('afterbegin',matchBanner(pending));syncMusic()}
function activeOfflineCopy(controller,repair=null){
 return new Promise(resolve=>{
  const channel=new MessageChannel();
  const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
  const timer=setTimeout(()=>finish(null),repair?15000:750);
  channel.port1.onmessage=e=>finish(/^\d{4,6}$/.test(e.data?.release)&&typeof e.data.cached==='boolean'?e.data:null);
  try{controller.postMessage(repair?{kind:'offline-copy-install',release:repair}:'offline-copy-status',[channel.port2]);}
  catch(_){channel.port2.close();finish(null);}
 });
}
async function refreshOfflineStatus(){
 const el=$('#offline-status'),button=$('#offline-install');if(!el)return;
 const sw=typeof navigator==='undefined'?null:navigator.serviceWorker;
 const available=!!sw&&typeof MessageChannel!=='undefined'&&typeof caches!=='undefined';
 if(button)button.hidden=!available||yardPreview;
 const controller=sw?.controller,copy=available&&controller?await activeOfflineCopy(controller):null;
 if(!el.isConnected||sw?.controller!==controller)return;
 const current=$('#game-release')?.dataset.release;
 el.textContent=!available?'Этот браузер не поддерживает автономное открытие.':
  !controller?(yardPreview?'Просмотр пролога не загружает офлайн-копию. Открой свою карьеру с интернетом.':navigator.connection?.saveData?'Экономия трафика включена. Копия загрузится только после нажатия кнопки.':'Копия ещё не готова. Можно начать загрузку вручную.'):
  !copy?'Активная копия не подтверждена. Закрой другие вкладки игры и открой её снова с интернетом.':
  !copy.cached?'Локальной копии нет. Открой игру снова с интернетом.':
  copy.release===current?'Офлайн-копия '+(Number(copy.release)/1000).toFixed(3)+' готова в этом браузере.':
  'Автономно откроется версия '+(Number(copy.release)/1000).toFixed(3)+', а не текущая. Чтобы обновить копию, закрой все вкладки игры и открой её снова с интернетом.';
}
async function installOfflineCopy(){
 const status=$('#offline-status'),button=$('#offline-install');
 const sw=typeof navigator==='undefined'?null:navigator.serviceWorker;
 if(yardPreview||!status||!button||button.hidden||button.disabled||!sw?.register)return;
 button.disabled=true;status.textContent='Готовлю копию. Не закрывай эту вкладку…';
 try{
  const reg=await sw.register('/offline-worker.js',{scope:'/'});
  if(sw.controller&&reg?.update)await reg.update();
  if(!status.isConnected)return;
  const controller=sw.controller,release=$('#game-release')?.dataset.release;
  if(controller&&/^\d{4,6}$/.test(release??'')){
   const copy=await activeOfflineCopy(controller);
   if(copy?.release===release&&!copy.cached&&!(await activeOfflineCopy(controller,release))?.cached)throw Error('offline repair unavailable');
   if(status.isConnected)await refreshOfflineStatus();
  }else status.textContent='Копия загружается. Здесь появится отметка, когда браузер сможет открыть её без сети.';
 }catch(_){if(status.isConnected)status.textContent='Не удалось начать загрузку копии. Проверь интернет и попробуй ещё раз.';}
 finally{button.disabled=false;}
}
function releaseFromManifest(text){
 return /^([0-9]{4,6})\n?$/.exec(text)?.[1]??null;
}
async function checkGameRelease(){
 const status=$('#game-update-status'),check=$('#game-update-check'),link=$('#game-update-link');
 if(!status||!check||!link||check.disabled)return;
 check.disabled=true;link.hidden=true;status.textContent='Проверяю версию на сайте…';
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),9000);
 try{
  const remote=await fetch('/game-release.txt',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
  if(!remote.ok||!/^text\/plain\b/i.test(remote.headers.get('content-type')||''))throw new Error('release unavailable');
  const newest=releaseFromManifest(await remote.text()),current=$('#game-release')?.dataset.release;
  if(!newest||!/^\d{4,6}$/.test(current)||Number(newest)<Number(current))throw new Error('release unavailable');
  if(!status.isConnected)return;
  if(Number(newest)===Number(current)){status.textContent='У тебя последняя опубликованная версия.';return;}
  const params=new URL(window.location.href).searchParams,intro=params.get('intro')==='1',fresh=intro&&params.get('scene')==='opening';
  link.href='/play-current'+(intro?'?intro=1'+(fresh?'&scene=opening':''):'');
  link.hidden=false;status.textContent='На сайте есть версия '+(Number(newest)/1000).toFixed(3)+(fresh?'. Просмотр начнётся с первой сцены.':'. Сохранение не сбросится.');
 }catch(_){if(status.isConnected)status.textContent='Не удалось проверить версию на сайте. Текущая игра и сохранение не изменились.';}
 finally{clearTimeout(timer);check.disabled=false;}
}
let installOffer=null,installDone=false,installMessage='';
function installStatus(){
 const node=$('#install-instructions'),button=$('#install-game');if(!node||!button)return;
 const standalone=(typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches)||(typeof navigator!=='undefined'&&navigator.standalone===true);
 button.hidden=standalone||installDone||!installOffer;
 node.textContent=standalone?'Игра уже открыта отдельно от браузера.':installDone?'Игра добавлена. Открой её значок на главном экране.':installMessage||(installOffer?'Можно добавить игру как отдельный ярлык. Браузер попросит подтверждение.':'Если браузер поддерживает установку, открой его меню и выбери «Установить приложение» или «На экран “Домой”». На iPhone: Safari → «Поделиться» → «На экран “Домой”».');
}
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installOffer=event;installStatus();});
addEventListener('appinstalled',()=>{installDone=true;installOffer=null;installStatus();});
async function installGame(){
 const offer=installOffer;if(!offer)return;
 installOffer=null;installMessage='Проверь окно подтверждения браузера.';installStatus();
 try {
  await offer.prompt();const choice=await offer.userChoice;
  if(choice?.outcome==='accepted'){if(!installDone)installMessage='Браузер принял установку.';}
  else installMessage='Установка отменена. Её можно повторить через меню браузера.';
 }catch{installMessage='Не удалось открыть окно установки. Проверь меню браузера.';}
 installStatus();
}
let backupIntent=null,backupMessage='',backupInspectEpoch=0,backupExportEpoch=0,exportUrl=null;
function careerBackupPanel(){
 const saved=MatchSave.backupInfo(s);
 const label=info=>'Сезон '+info.season+' · день '+info.day+(info.pending?' · '+reportEscape(info.pending)+
  (info.score?' '+info.score.join(' : '):'')+' · '+info.phase:' · без открытого матча');
 const summary=saved?'<dl class="career-copy-compare"><div><dt>Сейчас играешь</dt><dd>'+label(MatchSave.careerInfo(s))+'</dd></div>'+
  '<div><dt>В контрольной копии</dt><dd>'+label(saved)+'</dd></div></dl>':'<p>Контрольной копии пока нет.</p>';
 let controls=saved?btn('backupPreview:restore','Переключиться на копию','quiet')+btn('backupPreview:replace','Заменить копию','quiet'):btn('backupCreate','Сохранить контрольную копию','quiet');
 if(backupIntent==='restore')controls='<p>Текущая карьера останется в копии. Можно переключиться обратно.</p>'+btn('backupSwap','Переключить карьеры','primary')+btn('backupCancel','Отмена','quiet');
 if(backupIntent==='replace')controls='<p>Старая контрольная копия будет заменена текущей карьерой.</p>'+btn('backupCreate','Заменить старую копию','primary')+btn('backupCancel','Отмена','quiet');
 return '<div><h2>Контрольная копия карьеры</h2>'+summary+'<p class="muted">Эта копия хранит прогресс и матч на паузе в том же браузере. Очистка данных сайта удалит и текущую карьеру, и контрольную копию.</p><div class="row">'+controls+'</div><div class="row">'+btn('backupExport','Подготовить файл карьеры','quiet')+'<a id="career-download" class="career-file-link" hidden>Скачать файл карьеры</a></div><p class="muted">Файл содержит карьеру и матч на паузе. Сейчас его можно только проверить: загрузить из него карьеру на этом или другом устройстве нельзя.</p><label>Проверить скачанный файл <input id="career-inspect-file" type="file" accept=".json,application/json"></label><p id="career-inspect-status" role="status">Проверка не заменяет карьеру.</p><p id="backup-status" role="status">'+backupMessage+'</p></div>';
}
function clearPreparedCareer(){
 backupExportEpoch++;backupInspectEpoch++;
 if(exportUrl){URL.revokeObjectURL(exportUrl);exportUrl=null;}
}
let resetIntent=false,resetMessage='';
function careerResetPanel(){
 if(citySponsorPreview)return '<div class="career-reset"><h2>Пробный договор</h2><p>Обычная карьера не изменится.</p>'+btn('restartSponsorPreview','Попробовать другой договор','quiet')+'</div>';
 if(cityFestivalPreview)return '<div class="career-reset"><h2>Пробное событие</h2><p>Обычная карьера не изменится.</p>'+btn('restartFestivalPreview','Сыграть решающий тур снова','quiet')+'</div>';
 if(rebuildPreview)return '<div class="career-reset"><h2>Пробный сезон</h2><p>Возвращает к выбору после вылета. Основная карьера не изменится.</p>'+btn('restartRebuildPreview','Сравнить другой план','quiet')+'</div>';
 if(yardTrainingPreview){
  if(!resetIntent)return '<div class="career-reset"><h2>Повторить пробную тренировку</h2><p>Обычная карьера не изменится.</p>'+btn('previewReset','Начать заново','quiet')+'</div>';
  return '<div class="career-reset"><h2>Начать пробную тренировку заново?</h2><label><input id="career-reset-accept" type="checkbox"> Сбросить только пробную тренировку</label><div class="row">'+btn('cancelReset','Отмена','quiet')+'<button class="career-reset-confirm" data-action="confirmReset" disabled>Начать сначала</button></div><p role="status">'+resetMessage+'</p></div>';
 }
 if(yardDuoPreview){
  if(!resetIntent)return '<div class="career-reset"><h2>Повторить пробный матч 2×2</h2><p>Карьера не изменится.</p>'+btn('previewReset','Начать заново','quiet')+'</div>';
  return '<div class="career-reset"><h2>Начать пробный матч заново?</h2><label><input id="career-reset-accept" type="checkbox"> Сбросить только пробный матч</label><div class="row">'+btn('cancelReset','Отмена','quiet')+'<button class="career-reset-confirm" data-action="confirmReset" disabled>Начать сначала</button></div><p role="status">'+resetMessage+'</p></div>';
 }
 if(derbyPreview){
  if(!resetIntent)return '<div class="career-reset"><h2>Повторить пробное дерби</h2><p>Твоя обычная карьера не изменится.</p>'+btn('previewReset','Начать с выхода на поле','quiet')+'</div>';
  return '<div class="career-reset"><h2>Начать пробное дерби заново?</h2><label><input id="career-reset-accept" type="checkbox"> Сбросить только пробный матч</label><div class="row">'+btn('cancelReset','Отмена','quiet')+'<button class="career-reset-confirm" data-action="confirmReset" disabled>Начать сначала</button></div><p role="status">'+resetMessage+'</p></div>';
 }
 if(yardPreview){
  if(!resetIntent)return '<div class="career-reset"><h2>Начать пролог заново</h2><p>Сбросится только этот просмотр. Карьера не изменится.</p>'+btn('previewReset','Начать пролог заново','quiet')+'</div>';
  return '<div class="career-reset"><h2>Вернуться к первой сцене?</h2><p>Выборы в этом просмотре будут сброшены. Основная карьера останется на месте.</p><label><input id="career-reset-accept" type="checkbox"> Сбросить только просмотр пролога</label><div class="row">'+btn('cancelReset','Отмена','quiet')+'<button class="career-reset-confirm" data-action="confirmReset" disabled>Начать с первой сцены</button></div><p role="status">'+resetMessage+'</p></div>';
 }
 if(!resetIntent)return '<div class="career-reset"><h2>Начать прохождение заново</h2><p>Сброс касается только этой игры в этом браузере.</p>'+btn('previewReset','Сбросить прохождение','quiet')+'</div>';
 return '<div class="career-reset"><h2>Удалить всё прохождение?</h2><p>Будут удалены сезоны, матчи, тренировки, сюжет, трансферы и контрольная копия в браузере. Начнёшь с первого дня и 1 000 монет. Звук, музыка и графика не изменятся. Отменить удаление после сброса нельзя.</p><label><input id="career-reset-accept" type="checkbox"> Я понимаю, что прохождение будет удалено</label><div class="row">'+btn('cancelReset','Отмена','quiet')+'<button class="career-reset-confirm" data-action="confirmReset" disabled>Удалить прохождение</button></div><p role="status">'+resetMessage+'</p></div>';
}
function careerLocationPanel(preview){
 if(preview)return '';
 return '<div class="career-location" aria-labelledby="career-location-title"><h2 id="career-location-title">Где хранится прогресс</h2>'+
  '<p><b>Карьера: этот браузер.</b> Герой, клуб, сезоны и матч на паузе не переносятся при входе в аккаунт.</p>'+
  '<p><b>Сетевой матч: сервер.</b> Вход через ChatGPT открывает твои сетевые комнаты. Он не меняет карьеру.</p>'+
  '<a class="settings-prologue-link" href="/field">Открыть сетевые матчи 11×11</a></div>';
}
function settingsPage(){
 clearPreparedCareer();
 const p=Presentation.read(s);
 const control=(key,on,label)=>'<button class="quiet settings-toggle" data-action="'+key+'" aria-pressed="'+on+'"><span>'+label+'</span><b>'+(on?'Вкл':'Выкл')+'</b></button>';
 const options=(values,current,off)=>values.map(v=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+(v?v+'%':off)+'</option>').join('');
 const sound='<section class="panel settings-group settings-sound" aria-labelledby="settings-sound-title"><div class="settings-sound-head"><h2 id="settings-sound-title">Звук</h2><button class="quiet" data-action="soundPreview"'+(p.volume?'':' disabled')+'>Проверить звук</button></div><div class="settings-fields"><label>Эффекты матча<select id="game-volume">'+options(Presentation.values,p.volume,'Выключены')+'</select></label><label>Музыка<select id="game-music">'+options(GameMusic.values,p.music,'Выключена')+'</select></label></div><span id="sound-status" role="status"></span></section>';
 const game='<section class="panel settings-group settings-play" aria-labelledby="settings-play-title"><h2 id="settings-play-title">Матч и тренировки</h2><div class="settings-switches">'+control('reducePresentation',p.reduce,'Короткие повторы')+control('litePresentation',p.lite,'Облегчённая графика')+control('contrastPresentation',p.contrast,'Контрастное поле')+control('weatherPresentation',p.weatherFX,'Эффекты погоды')+'</div><label class="settings-practice">Темп бесплатной пробы <select id="practice-tempo">'+options(Presentation.practiceTempos,p.practiceTempo,'100%')+'</select></label><details class="settings-help"><summary>Что меняют эти параметры</summary><p>Короткие повторы убирают вставки. Лёгкая графика скрывает трибуны и декор, сохраняя поле и игроков. Контраст различает команды по форме маркеров. Эффекты погоды меняют только картинку, не физику. Темп зачёта всегда 100%.</p></details></section>';
 const identity=!MatchSave.read(s)?'<section class="panel settings-group settings-play" aria-label="Твой футболист">'+YardPrologue.nameField(Story.heroAlias(s),'settings')+'</section>':'';
 const archive='<section class="panel settings-group settings-archive" aria-labelledby="settings-archive-title"><h2 id="settings-archive-title" tabindex="-1">Карьера и офлайн</h2><div class="game-settings"><div><h2>Игра без интернета</h2><p id="offline-status" role="status">Проверяю локальную копию…</p><div class="game-update-row"><button id="offline-install" type="button" data-action="installOfflineCopy" class="quiet" hidden>Загрузить офлайн-копию</button><button id="game-update-check" type="button" data-action="checkGameRelease" class="quiet">Проверить обновление</button><a id="game-update-link" hidden>Открыть новую версию</a></div><p id="game-update-status" role="status"></p><p class="muted" data-offline-storage>Офлайн-копия загружает игру в этот браузер, а не сохраняет карьеру в аккаунт. Чтобы продолжить без сети, дождись отметки «готова» и открой игру здесь же.</p>'+(!yardPreview?'<a class="settings-prologue-link" href="/?intro=1&amp;scene=opening">Посмотреть пролог с начала</a> · <a class="settings-prologue-link" href="/?intro=1&amp;scene=yard-duo">Сыграть 2×2 за поле</a> · <a class="settings-prologue-link" href="/?intro=1&amp;scene=derby">Сыграть пробное дерби</a> · <a class="settings-prologue-link" href="/?intro=1&amp;scene=training">Опробовать тренировку</a> · <a class="settings-prologue-link" href="/?intro=1&amp;scene=rebuild">Попробовать новый сезон после вылета</a><p class="muted">Пробные сцены начинаются заново при перезагрузке. Карьера не изменится.</p>':'')+'<details class="settings-help"><summary>Установить ярлык</summary><p id="install-instructions" role="status"></p><button id="install-game" data-action="installGame" class="quiet" hidden>Добавить игру</button><p class="muted">Ярлык не переносит прогресс в другой браузер.</p></details></div>' +careerLocationPanel(yardPreview)+(!yardPreview?careerBackupPanel():'')+careerResetPanel()+'</div></section>';
 root.innerHTML='<div class="settings-heading"><h1>Настройки игры</h1>'+btn('settingsArchive','Карьера и офлайн','quiet')+'</div><div class="settings-layout">'+sound+game+identity+'</div><p class="muted settings-autosave">Звук, графика и темп сохраняются сразу в этом браузере.</p>'+archive;
 installStatus();refreshOfflineStatus();
}

let stopYardShot=()=>{};
function yardMotionReduced(settings){
 return settings.reduce||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function cueYardShot(result){
 stopYardShot();
 const settings=Presentation.read(s);
 stopYardShot=Presentation.yardShotSound(settings.volume,result,
  ()=>tab==='career'&&roadShotResult===result&&!document.hidden&&!!root.querySelector('.yard-drill'),yardMotionReduced(settings));
}
let roadAim=null,roadShotResult=null,pairFeedback=false,pairMotion=null,yardBallArrival=null,yardNetMotion=null;
function openingRoadMarker(stage,progress=null){
 if(progress&&Number.isInteger(progress.level)&&progress.level>=1&&progress.level<=10&&
    Array.isArray(progress.stages)&&progress.stages.length===10){
  const at=progress.level-1;
  return '<aside class="opening-road-marker career-ten" aria-label="Дорога от двора до города"><span data-career-level="'+progress.level+'"><b>Уровень '+progress.level+' из 10</b> · '+
   progress.stages[at]+'</span><ol aria-hidden="true">'+progress.stages.map((name,n)=>'<li title="'+name+'" data-step="'+(n===at?'current':n<at?'complete':'later')+'"></li>').join('')+'</ol></aside>';
 }

 const milestones=['Первый мяч','Тренировка','Товарищи','Команда','Дерби'];
 const stages={'first-ball':0,'pump-ball':0,solo:1,invite:2,pair:2,'yard-duo':3,'yard-loan-gear':3,'yard-recruit':3,'yard-captain':3,'yard-role':3,yard:4,decision:4};
 if(!Object.hasOwn(stages,stage))return '';
 const i=stages[stage];
 const text=stage==='decision'?'Дерби сыграно':(i+1)+' из '+milestones.length+' · '+milestones[i];
 return '<aside class="opening-road-marker" aria-label="Дорога к первому матчу"><span>'+text+(progress?' <small data-career-level="'+progress.level+'">· Уровень '+progress.level+'</small>':'')+'</span><ol aria-hidden="true">'+milestones.map((name,n)=>'<li title="'+name+'" data-step="'+(n===i?'current':n<i?'complete':'later')+'"></li>').join('')+'</ol></aside>';
}
const drawTrialBanner=()=>yardDrawPreview?'<section class="panel" aria-label="Пробный выбор после ничьей"><b>Одна ничья, три решения</b><p>Движок уже сыграл пробный 2×2 со счётом 0:0. Поделите время, уступите его или восстановите разметку. Собери состав и сыграй дерби. Обычная карьера не изменится.</p>'+(Story.yardDuoPlan(s)?btn('restartDrawPreview','Вернуться к ничьей и сравнить','quiet'):'')+'</section>':'';
const openingFrame=markup=>drawTrialBanner()+openingRoadMarker(Story.roadStage(s),Story.careerProgression(s))+(markup.includes('class="story-opening"')?markup:Story.heroCopy(s,markup)).replace(' aria-labelledby="yard-title"',' data-opening-frame aria-labelledby="yard-title"');
function firstBallScene(stage){
 if(stage==='first-ball')return YardPrologue.opening(s.coins,Story.firstBallOffers(s),openingStep,openingPlaying,openingAudioState,Presentation.read(s).volume,Story.heroAlias(s),openingNameDraft,Story.homeTouch(s),false,openingYardIntention(),Story.openingBallReturn(s),!!openingReturnFeedback)+
  (!yardPreview&&openingStep===0?'<p class="try-derby"><a href="/?intro=1&amp;scene=yard-duo">Сыграть пробный матч 2×2</a><small>Шесть ходов за время на поле. Карьера не изменится.</small></p>':'');
 const w=Story.workshopState(s);
 if(w){const arrival=yardBallArrival==='repair';yardBallArrival=null;return YardPrologue.workshop(false,Presentation.read(s).reduce,arrival,Story.heroAlias(s),w);}
 const entry=yardBallArrival==='repair';yardBallArrival=null;
 return YardPrologue.workshop(false,Presentation.read(s).reduce,entry,Story.heroAlias(s));
}
const decodedPracticeArt=new Map();
function mountPracticeArt(){
 const frame=root.querySelector?.('.yard-drill .yard-window, .yard-pair .yard-window, .yard-kickoff .yard-window, .yard-aftermath .yard-window');
 if(!frame||typeof window.Image!=='function'||typeof frame.querySelectorAll!=='function')return;
 const interview=frame.querySelector('[data-yard-interview]');
 if(interview){
  const reveal=()=>{if(interview.isConnected&&interview.naturalWidth>0)frame.setAttribute('data-yard-interview-ready','yes');};
  if(interview.complete)reveal();else interview.addEventListener('load',reveal,{once:true});
 }
 const imgs=[...frame.querySelectorAll('[data-yard-anime-image]')];
 if(!imgs.length)return;
 const ready=el=>{
  const url=el.getAttribute('href');
  if(decodedPracticeArt.get(url)===true)return Promise.resolve(true);
  if(decodedPracticeArt.has(url))return decodedPracticeArt.get(url);
  const img=new window.Image();
  const result=new Promise(resolve=>{
   img.onload=()=>{decodedPracticeArt.set(url,true);resolve(true);};
   img.onerror=()=>{decodedPracticeArt.delete(url);resolve(false);};
  });
  decodedPracticeArt.set(url,result);img.src=url;return result;
 };
 const gated=frame.getAttribute('data-district-warmup-art')==='waiting';
 const startFallback=()=>{if(gated&&frame.isConnected&&frame.getAttribute('data-district-warmup-art')==='waiting')frame.setAttribute('data-district-warmup-art','fallback');};
 const reveal=()=>{if(frame.isConnected){
  frame.setAttribute('data-yard-anime-ready','yes');
  if(gated)frame.setAttribute('data-district-warmup-art','ready');
 }};
 if(imgs.every(img=>decodedPracticeArt.get(img.getAttribute('href'))===true)){reveal();return;}
 const limit=gated?window.setTimeout(startFallback,2400):null;
 const loading=imgs.map(ready);
 if(frame.getAttribute('data-district-painted')==='yes'){
  const backdrops=new Set(['district-port','district-garden','district-tram','academy-touchline','harbor-final-touchline']);
  const groups=new Map();
  imgs.forEach((el,i)=>{
   if(backdrops.has(el.getAttribute('data-yard-anime-image'))){
    loading[i].then(ok=>{if(ok&&frame.isConnected)frame.setAttribute('data-district-backdrop-ready','yes');});
   }
   const sprite=el.closest?.('.yard-anime-sprite'),holder=sprite?.parentElement;
   if(holder){if(!groups.has(holder))groups.set(holder,[]);groups.get(holder).push(loading[i]);}
  });
  for(const [holder,files] of groups)Promise.all(files).then(out=>{
   if(frame.isConnected&&holder.isConnected&&out.every(Boolean))holder.setAttribute('data-district-sprite-ready','yes');
  });
 }
 Promise.all(loading).then(out=>{
  if(limit!==null)window.clearTimeout(limit);
  if(out.every(Boolean))reveal();else startFallback();
 });
}
function districtBudgetCard(fixture){
 const q=Story.districtBudget(s,fixture);
 if(!q)return '';
 if(q.selected)return '<p class="road-choice-receipt" data-district-budget-receipt role="status" tabindex="-1"><b>'+q.plan.ledger+'</b> · −'+q.plan.cost+' монет. '+q.plan.note+'</p>';
 return '<details class="form-details"><summary>Бюджет Кубка · '+q.coins+' ◈</summary><p>Можно оплатить один из вариантов или ничего не тратить и сразу играть.</p>'+
  '<div class="yard-places">'+Object.entries(q.options).map(([id,x])=>'<button type="button" data-action="districtBudget:'+id+'"'+(q.coins<x.cost?' disabled':'')+'><span><b>'+x.title+' · '+x.cost+' ◈</b><small class="yard-route-story">'+x.note+'</small></span></button>').join('')+'</div></details>';
}
function soloScene(){
 const route=Story.yardBallReceipt(s);
 if(route){
  const short=Presentation.read(s).reduce;
  return route==='buy'?YardPrologue.market(short,s.coins,s.campaign.firstBall.cost,Story.firstBallReferralPaid(s),Story.firstShopOffer(s)):route==='borrow'?YardPrologue.borrowedBall(short):YardPrologue.workshop(true,short,false,Story.heroAlias(s));
 }
 if(Story.earlyBallVisit(s))return YardPrologue.earlyBallVisit(Presentation.read(s).reduce);
 const stage=Story.roadStage(s),solo=s.campaign.solo,targets=Story.soloTargets,labels=Story.soloLabels;

 const ballId=s.campaign.firstBall?.id;
 const origin=reportEscape(Story.heroCopy(s,Object.hasOwn(Story.firstBalls,ballId??'')?(Story.firstBallReferralPaid(s)?'Мяч из лавки обошёлся в 25 монет: помог игрок, которому ты вернул мяч.':Story.firstBalls[ballId].text):'Сосед одолжил Алексу мяч.'));
 const arrival=yardBallArrival;yardBallArrival=null;
 return YardPrologue.drill(solo.goals,roadAim,targets[solo.goals],labels,roadShotResult,stage==='invite'?Story.invites:null,Presentation.read(s).reduce,origin,arrival,ballId,Story.soloGoalLanes(s),Presentation.read(s).volume,
  stage==='invite'?Object.fromEntries(Object.keys(Story.invites).map(id=>[id,Story.invitePreview(s,id)])):null,Boolean(Story.heroAlias(s)),!roadAim&&!roadShotResult?Story.savedSoloShot(s):null,F.forecastWeather(s.day),Presentation.read(s).weatherFX,Story.heroAlias(s),stage==='solo'?{...Story.soloReading(s),drift:Story.soloWind(s)}:null,stage==='invite'?Story.soloMastery(s):null,roadShotResult?Story.soloShotLayout(s):null,Story.soloTechniqueGoal(s));
}
function pairRoutesStayOpen(root,player,lesson){
 if(!['P10','P06'].includes(player)||![0,1,2].includes(lesson))return false;
 return root.querySelector?.('.yard-pair[data-pair-scene="'+player+'-'+lesson+'"] .yard-pair-routes')?.open===true;
}
function pairStory(){
 const q=Story.pairScene(s),story=s.campaign.solo,friend=Story.invites[story.invite];
 const prep=Story.friendPrep(s);
 const effect=q=>q?'Доверие '+(q.trust>0?'+'+q.trust:'без изменения')+' · сыгранность '+(q.link>0?'+'+q.link:'без изменения'):'';
 const choice=(id,title)=>'<button data-action="helpFriend:'+id+'" type="button" class="quiet yard-help-option"><b>'+title+'</b><small>'+effect(prep.delta[id])+'</small></button>';
 const replayPrep=prep?.action&&story.lesson===0&&!yardMotionReduced(Presentation.read(s))?
  '<button type="button" class="quiet yard-help-replay" data-action="replayFriendHelp">Повторить сцену</button>':'';
 const extra=prep?.receipt?'<p class="road-choice-receipt">'+prep.receipt+(prep.applied?' <small>'+effect(prep.applied)+'</small>':'')+'</p>'+replayPrep:prep?.can?'<details class="form-details"><summary>Помочь другу перед тренировкой</summary><p class="muted">Личная помощь даёт больше доверия. Совместная подготовка сильнее улучшает сыгранность. Монеты и силы не тратятся.</p><div class="road-choices">'+choice('friend',prep.plan.task)+choice('together',prep.plan.joint)+'</div></details>':'';
 return YardPrologue.pair(q,story.lesson,friend,extra,pairMotion?.lesson===story.lesson&&pairMotion.friend===story.invite?pairMotion:null,pairFeedback,Presentation.read(s).reduce,Story.yardMatchBall(s)??s.campaign.firstBall?.id,Story.savedPairPass(s),F.forecastWeather(s.day),Presentation.read(s).weatherFX,Story.heroAlias(s),pairRoutesStayOpen(root,friend.player,story.lesson));
}
function yardMeetCard(){
 const q=Story.yardMeet(s);if(!q)return '';
 const fmtDelta=n=>n===0?'без изменений':(n>0?'+':'−')+Math.round(Math.abs(n)*10)/10;
 return '<details class="yard-meet form-details"'+(q.choice?' open':'')+'><summary>О чём договориться с новичком</summary><p>'+reportEscape(q.name)+
  ' не знает эту площадку. Показать ему поле заранее или поберечь силы перед дерби?</p><div class="yard-places">'+
  Object.entries(q.options).map(([id,x])=>'<button type="button" data-action="yardMeet:'+id+'" aria-pressed="'+(q.choice===id)+'"><span><b>'+x.label+
  '</b><small>Твои силы: '+fmtDelta(x.energy)+' · концентрация новичка: '+fmtDelta(x.focus)+'</small></span></button>').join('')+
  '</div><small>Влияет только на дерби. Можно ничего не менять.</small></details>';
}
function buildYardDuoKickoff(state,seed,rematch=false){
 const match=Story.yardDuoMatch(state,rows,seed,rematch);
 return match?Tactical.create(match,{short:true,windFlight:1,groundRoll:1,defensiveHandoffRules:2}):null;
}
function yardDuoOpeningRead(state){
 const shape=Story.yardDuoShape(state);
 if(!shape||MatchSave.read(state))return null;
 const g=buildYardDuoKickoff(state,2);
 const to=g?.m.players.find(p=>p.team===0&&p.id!=='P09');
 if(!to||g.m.owner!=='P09'||!Tactical.target(g,to.id))return null;
 const options=Tactical.opts(g);
 const offer=id=>{
  const q=options.find(x=>x.id===id&&x.to===to.id);
  return q&&Number.isFinite(q.p)&&!q.offside&&!q.tired&&!q.returnFlag?Math.round(q.p*100):null;
 };
 const hero=F.get(g.m,'P09');
 return {feet:offer('pass'),lead:offer('through'),hero:{x:hero.x,y:hero.y}};
}
function duoGoalGrowth(q){
 if(!q?.growth)return '';
 const g=q.growth,name=g.kind==='link'?'Сыгранность с товарищем':'Уверенность героя';
 return name+': '+(g.delta>0?(fmt(g.before)+' → '+fmt(g.after)):'уже на максимуме')+'.';
}
function yardDuoDecisionText(plan){
 return ({regular:'выиграли удобное время',shared:'поделили время с соседями',
  late:'выбрали позднее время',restore:'вместе с соседями восстановили разметку'})[plan]??'';
}
function yardPathCard(q){
 if(!q)return '';
 const ball={borrow:'одолженный мяч',repair:'старый подкачанный мяч',buy:'подержанный мяч',team:'командный мяч'}[q.ball];
 const outcome=yardDuoDecisionText(q.plan);
 return '<details class="form-details yard-path"><summary>Как собрали команду</summary><ul>'+
  '<li><b>Матч 2×2:</b> '+q.score.join(':')+(outcome?' · '+outcome:'')+'.</li>'+
  '<li><b>Дерби:</b> '+reportEscape(q.venue)+(q.night?' · 20:00':'')+' · новичок '+reportEscape(q.recruit)+'.</li>'+
  '<li><b>Мяч:</b> '+(q.returned?'одолженный вернули, взяли замену: ':'')+ball+' · потрачено '+q.spent+' монет.</li></ul></details>';
}
function yardHuddle(stage){
 const prep=Story.friendPrep(s),recruit=stage==='yard-recruit',captain=stage==='yard-captain',list=recruit?Story.yardDuoRecruitList(s):captain?Story.yardCaptainChoices(s):Story.yardRoles;
 const step=recruit?'recruit':captain?'captain':'role', title=recruit?'Кого позвать в команду?':captain?'Кто поведёт команду?':Story.heroAlias(s)?'Где ты сыграешь?':'Где сыграет Алекс?';
 const ask=recruit?'Нужны вратарь и защитник. Выбери, кто придёт первым.':captain?'Кому доверить подсказки во время матча?':Story.heroAlias(s)?'Выбери: завершать атаки или вести розыгрыш.':'Выбери: Алекс завершает атаки или ведёт розыгрыш.';
 return YardPrologue.lineup(step,title,ask,list,Story.invites[s.campaign.solo?.invite],pairMotion?.finish?pairMotion.finish:null,recruit?[prep?.receipt?prep.plan.later:'',Story.pairFinishNote(s)].filter(Boolean).join(' '):'',Presentation.read(s).reduce,s.campaign.yardSettings?.recruit,pairMotion?.recruit,Story.borrowedBallReturn(s),pairMotion?.returned===true,s.campaign.yardSettings?.captain,pairMotion?.captain,recruit?Story.pairReceipt(s):null,recruit?Object.fromEntries(Object.keys(list).map(id=>[id,Story.yardRecruitPreview(s,id)])):null,Story.heroAlias(s),
  step==='role'&&!yardPreview&&!derbyPreview?Object.fromEntries(Object.keys(list).map(id=>[id,Story.yardRoleStake(s,id)])):null,recruit&&!!Story.pairFinishReplay(s),captain?yardMeetCard():'',recruit?Story.yardCourtWork(s):null);
}
function districtResetReport(state){
 const first=state.campaign?.district?.group?.[0];
 return typeof first?.matchId==='string'?MatchReport.find(state,first.matchId):null;
}
function districtResetCard(f){
 const q=Story.districtReset(s,f,districtResetReport(s));if(!q)return '';
 const p=s.p.find(x=>x.id===q.friend),shown=n=>String(Math.round(n*10)/10).replace('.',',');
 const change=(name,before,after)=>name+' '+shown(before)+(shown(before)===shown(after)?' (без изменений)':' → '+shown(after));
 const option=(id,plan)=>{
  const effect=Story.districtResetImpact(p,id);
  const numbers=effect?'<small>'+change('Силы',p.energy,effect.energy)+' · '+change('концентрация',p.focus,effect.focus)+'</small>':'';
  return '<button class="quiet" type="button" data-action="districtReset:'+id+'" aria-pressed="'+(q.selected===id)+'">'+plan.label+numbers+'</button>';
 };
 return '<details class="form-details district-reset"'+(q.selected?' open':'')+'><summary>'+reportEscape(q.name)+' · разговор перед вторым туром</summary>'+
   '<p>Первый тур не задался, но на '+q.minute+'′ вы нашли друг друга передачей. '+btn('openDistrictResetPass','К этому пасу','quiet')+'</p>'+
   '<div class="row district-reset-options">'+Object.entries(Story.districtResetPlans).map(([id,plan])=>option(id,plan)).join('')+
   (q.selected?btn('districtReset:none','Без особой подготовки','quiet'):'')+'</div><p class="muted">Влияет только на товарища во втором туре, если он выйдет на поле.</p></details>';
}
function firstDistrictCourtReceipt(next,report){
 const q=Story.yardGround(s),first=s.campaign?.district?.group?.[0],option=q?.options[q.selected];
 if(next?.districtKey!=='D-G2'||first?.key!=='D-G1'||!option||
    report?.id!==first.matchId||report.kind!=='district'||report.districtKey!==first.key||
    report.partial!==false||report.venue!==option.place||!Array.isArray(first.score)||first.score.length!==2||
    !first.score.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n===report.score?.[i]))return '';
 const line={stay:'Вы договорились с соседями лично.',sofia:'София передала ваши слова на встрече.',move:'Команда согласилась сменить площадку.'}[q.selected];
 return '<p class="road-choice-receipt" data-first-district-court><b>Куда привело решение после дерби.</b> '+line+
  ' Первый тур сыграли: '+reportEscape(report.venue)+' · '+first.score.join(':')+'.</p>';
}
function districtCard(){
 const d=s.campaign.district, f=Story.districtNext(s);
 if(!d)return '';
 if(d.version===1&&!Story.districtSaveValid(s))return '<section class="panel district-cup"><h2>Кубок районов</h2><p>Не удалось прочитать сохранённые результаты Кубка. Новый матч не запущен, сохранение не сброшено.</p></section>';
 if(!f&&d.state!=='done')return '';
 const games=[...d.group,...d.knockout];
 const routeRow=r=>'<li>'+reportEscape(r.title)+' · '+reportEscape(r.opponent)+' · '+r.score.map(Number).join(' : ')+(r.penalties?' · пенальти '+r.penalties.map(Number).join(' : '):'')+
    (MatchReport.find(s,r.matchId)?.kind==='district'&&/^[a-zA-Z0-9_-]+$/.test(r.matchId)?' '+btn('openDistrictReport:'+r.matchId,'Протокол','quiet'):'')+'</li>';
 const finish={champion:'Победители Кубка районов','runner-up':'Финалисты Кубка районов',trial:'Прошли городской просмотр'}[d.finish];
 if(!f)return '<section class="panel district-cup"><h2>'+finish+'</h2>'+
  YardPrologue.districtStandings(Story.districtTable(s))+YardPrologue.districtCalendar(Story.districtCalendar(s))+
  '<details><summary>Протоколы и результаты</summary><ul>'+games.map(routeRow).join('')+'</ul></details></section>';
 return '<section class="panel district-cup"><h2>Кубок районов</h2><p><b>'+f.title+'</b> · '+f.place+' · '+f.rival+'</p>'+
 YardPrologue.districtStandings(Story.districtTable(s))+'<p>Два лучших проходят в полуфинал. Если вылетишь, останется открытый городской просмотр.</p>'+
 YardPrologue.districtCalendar(Story.districtCalendar(s))+
 (games.length?'<details><summary>Результаты · '+games.length+'</summary><ul>'+games.map(routeRow).join('')+'</ul></details>':'')+'</section>';
}
function campaignPage(waiting=false){
 const state=Story.roadStage(s), current=state==='decision'?'yard':state==='city-debut'?'city':state;
 const recent=s.campaign.results.city??s.campaign.results.street??s.campaign.results.yard;
 const chosenCity=Story.cityRoutes[s.campaign.city?.route], promotion=League.nationalPromotion(s);
 const reading=state==='decision'
  ? (recent.outcome==='win'?'София видела, как двор удержал победу.':'draw'===recent.outcome?'София отметила, что команда не бросила игру до свистка.':'Рен переживает из-за поражения. София предлагает разобрать один пропущенный мяч перед новым шансом.')+' Она предлагает помочь с заявкой в районную лигу. Как Алекс соберёт команду?'
  :state==='city'?'Город готов принять команду в лигу, но Алексу ещё нужно достать инвентарь. Купить свой или договориться со школьным тренером?'
  :state==='city-debut'?'Команда заявлена. Теперь сыграй свой первый официальный матч: счёт пойдёт в городскую таблицу.'
  :state==='national'?(League.ensure(s).level===0?'Команда вернулась в любительскую лигу. Первое повышение осталось в истории; за новое место в чемпионате страны нужно бороться снова.':League.ensure(s).level===1?'В чемпионат страны команда пришла тем же составом и с тем же бюджетом. Следующая цель: удержаться и побороться за выход в международную лигу.':'Первое повышение осталось в истории. Сейчас команда играет в лиге выше национальной.')
  :state==='pro'?'Теперь важен весь сезон: тренировки между турами, состав и место в таблице. В двух лучших командах лиги откроется повышение.':'';
 const controls=waiting?'':state==='city'?'<div class="road-choices">'+Object.entries(Story.cityRoutes).map(([id,x])=>'<button class="quiet" data-action="roadCity:'+id+'"'+(s.coins<x.cost?' disabled':'')+'>'+x.name+' · '+(x.cost?x.cost+' ◈':'бесплатно')+'</button>').join('')+'</div>':state==='decision'?'<div class="road-choices">'+Object.entries(Story.routes).map(([id,x])=>btn('roadChoice:'+id,x.title,'quiet')).join('')+'</div>'
   :['yard','street'].includes(state)?btn('roadMatch:'+state,state==='yard'?'Сыграть во дворе':'Сыграть в Кубке районов','primary'):btn('openLeague',state==='city-debut'?'К первому туру':'Открыть сезон клуба','primary');
 const invited=Object.hasOwn(Story.invites,s.campaign.solo?.invite??'')?Story.invites[s.campaign.solo.invite]:null;
 const receipt=Object.hasOwn(Story.routes,s.campaign.route??'')?'<p class="road-choice-receipt">'+Story.roadRouteText(s,s.campaign.route)+'</p>':'';
 return '<section class="panel road-map" aria-label="Путь команды"><div class="eyebrow">История Алекса Рэя</div><h2>Путь команды</h2>'+ (recent?'<p class="road-score">Последний матч: '+recent.score.map(n=>Number.isSafeInteger(n)?n:0).join(' : ')+'</p>':'')+(promotion?'<p class="road-score">Первое повышение: сезон '+promotion.number+' · '+promotion.rank+'-е место</p>':'')+(reading?'<p>'+reading+'</p>':'')+(invited&&state==='yard'?'<p class="road-choice-receipt">'+invited.line+'</p>':'')+receipt+(chosenCity?'<p class="road-choice-receipt">'+chosenCity.text+'</p>':'')+controls+
   '<ol>'+Story.road.map((x,i)=>'<li'+(x.id===current?' aria-current="step"':'')+'><span class="road-step">'+(i+1)+'</span><div><h3>'+x.title+'</h3><p>'+x.brief+'</p><small>'+(s.campaign.results[x.id]?'Матч сыгран':x.id==='pro'&&promotion?'Повышение заработано':x.id===current?(x.id==='city'&&state==='city-debut'?'Официальный дебют':'Текущий этап'):'Будущая глава')+'</small></div></li>').join('')+'</ol></section>';
}
function roadWeather(day,road){return F.forecastWeather(day,road?.arena??'aurora');}
function districtPlanPicker(road){
 const plan=Tactics.districtChoice(s,road),options=Tactics.districtOptionsFor(road?.districtKey);
 if(!plan)return '';
 return '<fieldset class="district-plan"><legend>Наш план на этот матч</legend><div>'+
 Object.entries(options).map(([id,[name]])=>'<button type="button" aria-pressed="'+(id===plan)+'" data-action="districtPlan:'+id+'">'+name+'</button>').join('')+
 '</div><p role="status">'+options[plan][1]+'</p></fieldset>';
}
function renderDistrictChoice(selector,fallback=null,reopen=false){
 const pane=root.querySelector('.district-match-prep'),top=pane?.scrollTop;
 render();
 const next=root.querySelector('.district-match-prep');
 const box=reopen?root.querySelector('.district-reset'):null;
 if(box)box.open=true;
 if(next&&Number.isFinite(top))next.scrollTop=top;
 const target=root.querySelector(selector)??(fallback?root.querySelector(fallback):null);
 target?.focus({preventScroll:true});
 if(next?.contains?.(target)){
  const bounds=next.getBoundingClientRect(),at=target.getBoundingClientRect();
  if(at.top<bounds.top)next.scrollTop+=at.top-bounds.top;
  else if(at.bottom>bounds.bottom)next.scrollTop+=at.bottom-bounds.bottom;
 }
}
function districtStakes(s,road){
 const sample=[[0,0],[1,0],[0,1]],read=score=>Story.districtQualification(s,road,score);
 const draw=read(sample[0]);if(!draw)return '';
 const win=read(sample[1]),wideWin=read([2,0]);
 if(win.qualifies!==wideWin.qualifies)sample.push([2,0]);
 const {home,away,score}=draw.parallel;
 return '<div class="district-stakes" aria-label="Выход из группы"><b>Что даст счёт?</b><small>Если '+reportEscape(home)+' — '+reportEscape(away)+' '+score.join(':')+'</small><ul>'+
  sample.map(score=>{const row=read(score);return '<li><b>'+score.join(':')+'</b> '+(row.qualifies?'Полуфинал':'Просмотр')+' <small>· '+row.rank+'-е место</small></li>';}).join('')+'</ul></div>';
}
function auditionPicker(road){
 const plan=Story.auditionChoice(s,road);if(plan===null)return '';
 return '<fieldset class="district-plan audition-plan"><legend>Что показать тренеру?</legend><div>'+
  Object.entries(Story.auditionPlans).map(([id,[name]])=>'<button type="button" data-action="auditionPlan:'+id+'" aria-pressed="'+(plan===id)+'">'+name+'</button>').join('')+
  '</div><p role="status">'+Story.auditionPlans[plan][1]+'</p></fieldset>';
}
function auditionCityReceipt(finalDistrict){
 const q=s.campaign?.auditionCredit;
 if(!q||finalDistrict?.kind!=='trial'||finalDistrict.matchId!==q.matchId||!['link','finish'].includes(q.key)||!Number.isFinite(q.gain)||q.gain<0||q.gain>4||!Number.isSafeInteger(q.minute)||q.minute<0||q.minute>90)return '';
 const proof=Story.auditionArchive(s,MatchReport.find(s,q.matchId));
 return '<p class="road-choice-receipt"><b>Тренер запомнил:</b> '+(q.key==='link'?'пас под опекой':'твой гол')+' на '+q.minute+'′.'+
  (q.gain>0?' '+(q.key==='link'?'Концентрация':'Уверенность')+' +'+fmt(q.gain)+'.':'')+
  (proof?' '+btn('openAuditionArchive','К эпизоду','quiet'):'')+'</p>';
}
function districtLiveStake(s,g){
 if(g.m.storyDistrictKey!=='D-G3')return null;
 const q=Story.districtQualification(s,{id:g.m.storyFixture,districtKey:g.m.storyDistrictKey},g.m.score);
 return q?'При таком счёте: '+(q.qualifies?'полуфинал':'городской просмотр')+' · '+q.rank+'-е место':null;
}
function networkLiveStake(s,g){
 const m=g?.m;
 if(!['choose','half'].includes(g?.phase)||typeof m?.networkClub!=='string'||m.networkClub!==ClubNetwork.state(s)?.id)return null;
 const current=ClubNetwork.finalRoundProjection(s,m.networkKey,m.score);
 if(!current)return null;
 const tags={promotion:'повышение',relegation:'вылет',title:'титул',stay:'сохраняем лигу'};
 const [us,them]=current.score,forward=ClubNetwork.finalRoundProjection(s,m.networkKey,[us+1,them]),
  conceded=ClubNetwork.finalRoundProjection(s,m.networkKey,[us,them+1]);
 const swing=forward&&forward.outcome!==current.outcome?' · Наш гол: '+tags[forward.outcome]:
  conceded&&conceded.outcome!==current.outcome?' · Пропустим: '+tags[conceded.outcome]:'';
 return 'Если счёт сохранится: '+current.rank+'-е место · '+tags[current.outcome]+swing;
}
function roadRivalPlan(road){return MatchReport.districtOpponentRead(s,road)?.plan??(Object.hasOwn(Tactics.rivals,road?.tactics??'')?road.tactics:'counter');}
let cityScoutRole=null,cityScoutExpanded=false;
function cityShortlist(){
 const invite=Story.invites[s.campaign?.solo?.invite]?.player;
 return Market.cityShortlist(s,Academy,invite,cityScoutRole);
}
function cityRecruitCard(){
 const r=Market.cityRecruit(s);if(!r)return '';
 const debut=Market.cityRecruitDebut(s,r),proof=MatchReport.recruitReport(s,debut);
 const trial=r.available&&!debut?Squad.approvedLineupTrial(s,r.id,r.role):null;
 const played=debut?'<p><b>Первый матч в лиге</b> · сезон '+debut.season+', тур '+debut.round+' · '+debut.score.join(': ')+(debut.contributions.length?' · '+debut.contributions.map(x=>x.label+' '+x.count).join(' · '):'')+'</p>':'';
 const next=trial?.kind==='starting'?'В прогнозе состава на ближайший официальный матч он выходит с первых минут.':trial?.kind==='compare'?'Можно сравнить его с игроком основы на той же позиции.':trial?.kind==='unavailable'?'Сейчас он не может выйти в ближайшем официальном матче.':r.available?'Проверь его позицию в составе.':'Игрок больше не в команде.';
 return '<section class="panel city-recruit-receipt"><h2>Первое пополнение клуба</h2><p><b>'+reportEscape(r.name)+'</b> · '+positionNames[r.role]+' · день '+r.day+'</p><p>'+(r.source==='market'?'Подписан за '+r.fee+' ◈.':'Зачислен из академии бесплатно.')+' '+(debut?(r.available?'':'Игрок больше не в команде.'):next)+'</p>'+played+(proof?btn('openRecruitReport','Протокол дебюта','quiet'):'')+
  (r.available?btn('cityRecruitTeam','К профилю игрока','quiet'):'')+(trial?.kind==='compare'?btn('cityRecruitLineup','Сравнить с игроком основы','quiet'):'')+'</section>';
}
function cityShortlistCard(){
 const q=cityShortlist();
 if(!q)return '';
 const wx=League.next(s)?.weather??s.weather,k=marketSkills[q.role][0];
 const select='<label for="city-scout-role">Позиция <select id="city-scout-role">'+Object.entries(positionNames).filter(([id])=>id!=='all').map(([id,name])=>'<option value="'+id+'"'+(id===q.role?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
 const labels={ready:'Можно зачислить',full:'Нет места в составе',active:'Просмотр уже начат',retry:'Следующая попытка завтра',open:'Нужно сыграть 3 эпизода'};
 const card=(kind,x,note,action)=>x?'<article><small>'+kind+'</small><h3>'+reportEscape(x.p.name)+'</h3><p>'+sn[k]+' '+fmt(F.skill(x.p,k,wx))+' · '+reportEscape(x.p.trait)+(x.potential?' · потенциал '+x.potential:'')+'</p><p>'+note+'</p>'+action+'</article>':'';
 return '<details class="panel city-shortlist"'+(cityScoutExpanded?' open':'')+'><summary>Пополнение команды: '+positionNames[q.role]+'</summary><div class="city-shortlist-filter">'+select+'<span>Свободных мест: '+q.room+' · Погода: '+cap(wx)+'</span></div><div class="city-shortlist-grid">'+
  (q.friend?card('Товарищ со двора',q.friend,'Уже в команде · сыгранность '+fmt(q.friend.p.bond),btn('cityScout:friend','К товарищу','quiet')):'<article><small>Товарищ со двора</small><p>На этой позиции нет знакомого из двора.</p></article>')+
  card('Академия',q.academy,q.academy?'Бесплатно · '+labels[q.academy.status]:'',btn('cityScout:academy','К просмотру','quiet'))+
  card('Свободный игрок',q.market,q.market?q.market.quote.fee+' ◈'+(q.market.quote.ok?' · Остаток '+q.market.walletAfter+' ◈':' · '+reportEscape(q.market.quote.reason)):'',btn('cityScout:market','К отчёту скаута','quiet'))+
  '</div></details>';
}
function cityKickoffPlans(f){
 const plan=Story.cityDebutPlan(s,f?.key);
 if(!plan)return '';
 return '<details class="form-details city-kickoff-plans"'+(plan!=='team'?' open':'')+'><summary>Наш ответ «Метро» · '+Story.cityDebutPlans[plan][0]+'</summary>'+
  '<div class="district-plan audition-plan"><div role="group" aria-label="План на первый городской тур">'+
   Object.entries(Story.cityDebutPlans).map(([id,[name]])=>'<button type="button" data-action="cityDebutPlan:'+id+'" aria-pressed="'+(plan===id)+'">'+name+'</button>').join('')+
  '</div><p role="status">'+Story.cityDebutPlans[plan][1]+' Только на этот матч.</p></div></details>';
}
function nationalPlanCard(entry){
 const plan=Story.nationalPlan(s,entry.fixture.key);if(!plan)return '';
 const rival=Tactics.rivals[officialRivalTactic(entry.fixture.opponent)];
 return '<section class="panel city-kickoff-plans" aria-labelledby="national-plan-title"><h3 id="national-plan-title">План на дебют</h3>'+
  '<p><b>'+reportEscape(rival.name)+'.</b> '+reportEscape(rival.tip)+'</p><div class="row" role="group" aria-label="Тактика первого матча чемпионата страны">'+
  Object.entries(Story.nationalPlans).map(([id,[label]])=>'<button type="button" class="quiet" data-action="nationalPlan:'+id+'" aria-pressed="'+(id===plan)+'">'+label+'</button>').join('')+
  '</div><p role="status">'+Story.nationalPlans[plan][1]+' Только на этот тур.</p><p><b>Задача:</b> '+Story.nationalTasks[plan].label+'.</p></section>';
}
function cityRoleControls(){
 const choice=Squad.cityLineupOption(s);
 if(!choice||MatchSave.read(s))return '';
 const who=reportEscape(Story.heroAlias(s)||'Алекс');
 return '<div class="city-role-switch">'+(choice.want?'<p>План на официальный матч: '+who+' в центре, Тео впереди. '+(!choice.available?'Сейчас один из них не в стартовом составе.':'')+'</p>':'')+
  (choice.want||choice.available?btn('cityLineupRole:'+(choice.want?'original':'midfield'),choice.want?'Вернуть обычные позиции':who+' в центр · Тео вперёд','quiet'):'')+'</div>';
}
function cityAcademySource(){
 return MatchReport.find(s,s.campaign?.auditionCredit?.matchId);
}
function cityAcademyCard(q,inXI){
 if(!q)return '';
 return '<details class="form-details city-academy-offer"'+(q.chosen?' open':'')+'><summary>Предложение академии после просмотра</summary>'+
  '<p>Можно остаться со своим клубом и отдельно подготовиться с тренером академии. Это не трансфер.</p>'+
  '<p>Если №9 в старте: силы '+q.energy+'. Цель: '+reportEscape(q.label)+'. За выполнение '+q.skillLabel+' до +2. Без зачёта ничего не начислится.</p>'+(!inXI?'<p>Сейчас №9 вне стартового состава. Если так и начнёшь матч, силы не спишутся и зачёта не будет.</p>':'')+
  (q.chosen?'<p role="status">'+(q.chosen==='academy'?'Согласовано с академией.':'Остаёшься на обычной подготовке клуба.')+'</p>':'')+
  '<div class="row">'+[['academy','Готовиться с академией'],['club','Обычная подготовка']].map(([id,label])=>'<button type="button" class="quiet" data-action="cityAcademy:'+id+'" aria-pressed="'+(q.chosen===id)+'">'+label+'</button>').join('')+'</div>'+'</details>';
}
function cityAcademyReceipt(r=null){
 const q=Story.cityAcademyResult(s,r);if(!q)return '';
 return '<p class="road-choice-receipt" data-city-academy-result><b>Зачёт академии:</b> '+reportEscape(q.label)+' · '+q.count+'/'+q.needed+
  (q.done?' · '+q.skillLabel+' '+q.before+' → '+q.after:' · прибавки нет')+'.</p>'+q.evidence.map((x,i)=>btn('jumpAcademy:'+x.event,(q.key==='link'?'Пас '+(i+1):'Гол')+' · '+x.minute+'′','quiet')).join('');
}
function cityPracticeCard(f){
 const q=Story.cityTrainingBoost(s,f?.key);
 if(!q)return '';
 const skill={pass:'пас',tackle:'отбор',save:'сейв',shot:'удар'}[q.skill];
 const planned=Squad.matchPlan(s,s.formation,true)?.slots.find(x=>x.id==='P09');
 return '<p class="road-choice-receipt"><b>Зачёт тренера:</b> '+(planned?.role===q.role?'В туре '+f.round+' у №9 '+skill+' получит +'+q.bonus+' к расчёту.':'Чтобы использовать зачёт в туре '+f.round+', верни №9 на его позицию в составе.')+'</p>';
}
function cityTrialCard(appendAction=true){
 const q=Story.cityTrialProgress(s);
 if(!q)return '';
 const evidence=Story.cityRoleMilestones(s),match=evidence?.match,drill=evidence?.drill,goal=Story.cityRoleObjective(s);
 const planned=!q.useful?Squad.matchPlan(s,s.formation,true)?.slots.find(x=>x.id==='P09'):null;
 const lineupMismatch=!q.useful&&planned?.role!==q.role;
 const rep=match&&MatchReport.leagueReport(s,s.league,s.league.results[match.index]);
 const matchNote=match?'<small>Тур '+match.round+' · '+match.label+': '+match.count+'</small>':'';
 const drillNote=drill?'<small>День '+drill.day+' · '+drill.score+' из 100</small>':'';
 const slot=q.ready?Squad.approvedLineupTrial(s,'P09',q.role):null;
 const alias=Story.heroAlias(s),who=reportEscape(alias||'Алекс');
 const readyText=slot?.kind==='starting'?who+' в стартовом составе на своей позиции.':slot?.kind==='compare'?(alias?'Рекомендация тренера: '+who+'. Сравни его с игроком основы, прежде чем менять состав.':'Тренер рекомендует Алекса. Сравни его с игроком основы, прежде чем менять состав.'):slot?.kind==='unavailable'?'Тренер отметил готовность, но сейчас '+who+' не может выйти.':alias?'Тренер отметил твою готовность. Проверь свою позицию в составе.':'Тренер отметил готовность. Проверь позицию Алекса в составе.';
 const check=(done,label,note='')=>'<li><span aria-hidden="true">'+(done?'✓':'○')+'</span> '+label+'<span class="sr-only">'+(done?', выполнено':', не выполнено')+'</span>'+note+'</li>';
 return '<section class="panel city-trial-progress"><h2 id="city-trial-heading" tabindex="-1">Путь в стартовый состав</h2><ul>'+
  check(q.played,'Сыграть городской дебют')+check(q.useful,goal.label+' · '+positionNames[goal.role],matchNote)+check(q.trained,q.name+': зачёт от 80%',drillNote)+
  '</ul><p>'+(q.ready?readyText:!q.useful?'В дебюте профильного действия не было. Его можно зачесть в следующем официальном туре.':'Осталось зачесть упражнение, которое предложил тренер.')+'</p>'+
  (lineupMismatch?'<p><strong>Проверь состав:</strong> '+(planned?who+' сейчас на другой позиции: '+positionNames[planned.role]+'.':who+' сейчас не в стартовых 11.')+' Для зачёта нужна позиция из дебюта.</p>'+btn('goteam','К составу','quiet'):'')+
  (rep?btn('openCityRoleReport','Протокол зачётного тура','quiet'):'')+(appendAction&&!q.trained?btn('cityDebutTrain','К упражнению','quiet'):'')+(q.ready?btn('cityTrialLineup',slot?.kind==='compare'?'Сравнить с игроком основы':'Открыть состав','quiet'):'')+'</section>';
}
function derbyComparison(report){
 if(!derbyPreview||report?.kind!=='yard'||report.partial!==false||!['FW','MF'].includes(report.yardRole))return '';
 const review=Story.yardRoleReview(report);
 if(typeof review?.done!=='boolean')return '';
 const completed={role:report.yardRole,score:[...report.score],label:review.label,done:review.done,minute:review.minute};
 const other=trialDerbyScores.get(report.yardRole==='FW'?'MF':'FW');
 if(!other)return '';
 const roles={FW:'Нападающий',MF:'Полузащитник'};
 return '<div class="derby-compare" aria-label="Итоги двух пробных матчей">'+[completed,other].sort((a,b)=>a.role.localeCompare(b.role)).map(q=>
  '<div data-derby-comparison-role="'+q.role+'"><b>'+roles[q.role]+' · '+q.score.join(':')+'</b>'+
  '<small>'+reportEscape(q.label)+' · '+(q.done?'выполнено на '+q.minute+'′':'не выполнено')+'</small></div>').join('')+'</div>';
}
const cityFirstStops=Object.freeze({
 stad:['Стадион «Аврора»','Календарь, стадион и болельщики.'],
 academy:['Академия','Тренировки и развитие игроков.'],
 team:['Клуб','Командные занятия и встречи.']
});
function cityWorldRehearsal(){
 if(!cityWorldPreview)return '';
 return '<section class="panel" aria-label="Пробный выход в город"><p><b>Пробный город:</b> районный этап уже пройден в этом сценарии. Первый городской тур ещё не сыгран. Твоя карьера не изменится.</p>'+
  '<a href="/?intro=1&amp;scene=city-world'+(cityWorldGuest?'':'&amp;entry=guest')+'">'+
  (cityWorldGuest?'Сравнить с обычным зачислением':'Сравнить с гостевым сезоном после поражения')+'</a></section>';
}
function cityWorldRoad(){
 if(!Story.careerProgression(s)?.cityAccess)return '';
 const q=League.worldRoad(s.league,s.leagueHistory,s.leagueChronicle);if(!q)return '';
 const away=q.next?.away==='ray',badge={current:'Играем сейчас',played:'Уже играли',locked:'Пока недоступно'};
 const hint=q.nextLevel!==null?'Следующий сезон: '+reportEscape(q.stages[q.nextLevel].title)+'.':
  q.level===q.stages.length-1?'В этой лиге первое место приносит мировой титул.':
  'Займи 1-е или 2-е место по итогам сезона, чтобы подняться в следующую лигу.';
 const tour=q.next?'<p><b>Следующий матч:</b> тур '+q.next.round+' из '+q.total+' · день '+q.next.day+' · '+reportEscape(q.next.opponent.name)+' · '+
  (away?'в гостях':'дома')+' · '+reportEscape(q.next.place??q.next.venue)+'.</p>':'';
 return '<section class="panel city-world-road" aria-label="Карта футбольной карьеры"><h2>От Заречья к мировой лиге</h2>'+tour+'<p>'+hint+'</p>'+
  '<ol class="city-world-stages">'+q.stages.map(x=>'<li data-world-stage="'+x.level+'" data-world-stage-status="'+x.status+'"><details>'+
    '<summary><span>'+reportEscape(x.title)+'</span><small>'+badge[x.status]+'</small></summary>'+
    '<p>'+(x.status==='locked'?'Посмотреть поля заранее. Игры здесь пока закрыты.':'Стадионы и направления выездов:')+'</p>'+
    '<ul>'+x.destinations.map(name=>'<li>'+reportEscape(name)+'</li>').join('')+'</ul></details></li>').join('')+'</ol>'+
  btn('openLeague',q.next?'Открыть тур в календаре':'Посмотреть итоги сезона','primary')+'</section>';
}
function cityArrivalDistrict(){
 const q=Story.careerProgression(s);
 if(!q?.cityAccess)return '';
 return '<section class="panel city-arrival-district" aria-label="Первые маршруты Заречья"><h2>Заречье открыто</h2><p>'+
  (Stadium.guestSeason(s)?'Начинаешь с гостевого сезона. ':'Команда получила место в городской лиге. ')+
  'Куда пойдём? Маршрут можно посмотреть, не тратя игровое время.</p><div class="city-arrival-stops">'+
  Object.entries(cityFirstStops).map(([id,[label,note]])=>'<div>'+btn('cityArrivalRoute:'+id,label,'quiet')+'<small>'+note+'</small></div>').join('')+
  '</div><p class="muted">Это твой локальный город. Общая карта с другими клубами пока не открыта.</p></section>';
}
function cityLightsCard(){
 const q=Story.cityFestivalLights(s);
 if(!q)return '';
 if(q.installed){
  const row=s.league.number===q.season?s.league.results.find(r=>r.key===q.fixture):null;
  const report=row?MatchReport.leagueReport(s,s.league,row):MatchReport.all(s).find(r=>MatchReport.yardLightsReceipt(s,r));
  const effect=MatchReport.yardLightsReceipt(s,report),closed=!!row||s.league.number>q.season;
  return '<p class="road-choice-receipt" role="status"><b>Во дворе снова горят фонари.</b> Вложение: 60 ◈. '+
   (effect?'Перед домашним туром '+q.round+' герой получил '+(effect.focus?('+'+fmt(effect.focus)+' к концентрации'):'обычную концентрацию, уже на максимуме')+'. '+btn('openYardLightsReport:'+reportEscape(report.id),'Протокол','quiet'):
   closed?'Домашний тур '+q.round+' уже сыгран; прибавка не подтверждена.':'Вечерняя разминка перед домашним туром '+q.round+' (сезон '+q.season+').')+'</p>';
 }
 return '<div><p>Оставь премию в кассе или восстанови фонари того двора, где началась история. На старте домашнего тура '+q.round+' герой получит до +6 к концентрации, если выйдет в основе.'+
  (q.available?' После ремонта в кассе останется '+(s.coins-q.price)+' ◈.':'')+'</p>'+
  (q.available?btn('cityFestivalLights','Восстановить свет · '+q.price+' ◈','quiet'):'<p>Для ремонта нужно '+q.price+' ◈.</p>')+'</div>';
}
function cityFestivalReturnScene(){
 const q=Story.cityFestivalReturn(s);if(!q)return '';
 const r=q.receipt;
 const story=r?(r.choice==='promise'?'Ты пообещал, что площадка останется открытой для ребят.':'Ты поблагодарил первого товарища за то, что он пришёл играть.')+
  (r.gain?' '+reportEscape(r.metric)+' · '+reportEscape(r.player)+' +'+fmt(r.gain)+'.':' Показатель уже на максимуме.'):
  q.friend?'Под фонарями снова ждёт '+reportEscape(q.friend)+'. Что ты скажешь, вернувшись туда, где всё началось?':'Под фонарями снова тренируются ребята. Что ты пообещаешь двору?';
 return '<details class="city-yard-return"'+(r?' open':'')+'><summary>Вернуться на площадку</summary>'+YardPrologue.revivedYardScene()+
  '<p'+(r?' role="status"':'')+'>'+story+'</p>'+(!r&&q.options.length?'<div class="city-arrival-stops">'+q.options.map(x=>
   '<div>'+btn('cityYardReturn:'+x.choice,x.label,'quiet')+'<small>'+reportEscape(x.metric)+' · '+reportEscape(x.player)+(x.gain?' +'+fmt(x.gain):' уже на максимуме')+'</small></div>').join('')+'</div>':'')+'</details>';
}
function cityChallengeIntro(){
 if(!cityChallengePreview)return '';
 return '<section class="panel" aria-label="Пробный сезонный вызов"><h2>Последний матч вызова</h2><p>Два счёта уже заданы для примера. '+
  (cityChallengeDefence?'Теперь не пропусти, чтобы выполнить задачу.':'Теперь сыграй вничью или выиграй, чтобы набрать нужные очки.')+
  ' Твоя карьера и её бюджет не изменятся.</p><a href="/?intro=1&amp;scene=city-challenge'+(cityChallengeDefence?'':'&amp;goal=defence')+'">'+
  (cityChallengeDefence?'Попробовать вызов на очки':'Попробовать вызов на сухой матч')+'</a></section>';
}
function citySeasonEventCard(){
 const e=Story.citySeasonEvent(s);if(!e)return '';
 const progress=e.status==='offered'?'Вход бесплатный. До конца дня '+e.deadline+'.':
  (e.value+' / '+e.plan.need+(e.id==='points'?' очк.':' матчей на ноль')+' · '+e.played+' / 3 тура · день '+e.deadline+'.');
 const action=e.status==='offered'?btn('citySeasonEnter','Принять вызов','quiet'):
  e.status==='ready'?btn('citySeasonClaim','Забрать '+e.plan.reward+' ◈','primary'):
  e.status==='active'&&tab==='career'?btn('openLeague','К ближайшему туру','quiet'):'';
 const schedule='<ol class="city-season-board">'+e.fixtures.map(f=>{
  const r=f.state==='played'?MatchReport.leagueReport(s,s.league,s.league.results[f.index]):null;
  const after=f.state==='played'?f.score.join(':')+' · '+(e.id==='points'?'+'+f.earned+' очк.':f.earned?'Сухой матч':'Пропустили'):
   f.state==='missed'?'Не засчитан':'В календаре';
  return '<li data-season-tie="'+f.key+'"><b>Тур '+f.round+' · '+reportEscape(f.opponent)+'</b><small>День '+f.day+' · '+(f.home?'дома':'в гостях')+' · '+after+'</small>'+
   (r?.id===f.matchId&&r?btn('citySeasonReport:'+f.index,'Протокол','quiet'):'')+'</li>';
 }).join('')+'</ol>';
 return '<section class="panel" aria-label="Событие сезона"><h2 id="city-season-event-title" tabindex="-1">'+e.plan.label+'</h2><p>'+e.plan.rule+'. Премия: '+e.plan.reward+' ◈.</p>'+
  '<p role="status">'+progress+(e.status==='claimed'?' Премия получена.':e.status==='missed'?' Вызов завершён без премии.':'')+'</p>'+schedule+action+'</section>';
}
function cityFestivalCard(){
 const seasonal=citySeasonEventCard(),e=Story.cityFestival(s);
 if(!e)return seasonal;
 const progress=e.count===undefined?'':'<p role="status">'+e.count+'/2 завершённых матчей'+
  (e.status==='claimed'?' · '+e.reward+' ◈ получено':'')+'</p>';
 const text={offered:'Сыграй два матча лиги за семь игровых дней. Вход бесплатный. Победа, ничья и поражение засчитываются.',
  active:'До конца дня '+e.deadline+'. Матчи, начатые до записи на событие, не считаются.',
  ready:'Оба матча сыграны вовремя. Забери премию до перехода в новый сезон.',
  missed:'Событие завершилось. На допуск к лиге это не влияет.',
  claimed:'Премия записана в бюджет клуба.'}[e.status];
 return seasonal+'<section class="panel" id="city-festival" aria-labelledby="city-festival-title"><h2 id="city-festival-title" tabindex="-1">Неделя дворов</h2><p>'+text+'</p>'+progress+
  (e.status==='offered'?btn('cityFestivalEnter','Записаться · '+e.reward+' ◈ за два матча','quiet'):
   e.status==='ready'?btn('cityFestivalClaim','Забрать '+e.reward+' ◈','quiet'):e.status==='active'&&tab!=='league'?btn('openLeague','Календарь лиги','quiet'):'')+cityLightsCard()+cityFestivalReturnScene()+'</section>';
}
function cityLeagueContinue(l,f,available){
 const us=League.standings(l).find(x=>x.id==='ray');
 const previous=l.results.at(-1),report=previous&&MatchReport.leagueReport(s,l,previous),match=previous?.matches.find(x=>x.home==='ray'||x.away==='ray');
 const last=match?'<p>Последний тур: '+reportEscape(League.club(match.home).name)+' '+match.goalsHome+':'+match.goalsAway+' '+reportEscape(League.club(match.away).name)+'</p>':'';
 const status=available&&!Squad.matchPlan(s,s.formation,true)?'Подготовь стартовый состав.':f?'Игровой день '+f.day+' · '+(f.home==='ray'?'Дома':'В гостях')+(f.place?' · '+reportEscape(f.place):''):'Сезон завершён. Посмотри итоги, прежде чем начинать новый.';
 const outcome=f?null:League.outcome(l);
 const previousSeason=l.results.length===0?s.leagueHistory?.[0]:null;
 const transition=outcome?'<p class="road-choice-receipt" data-career-season-end><b>'+movementText[outcome.movement]+'.</b> Следующий сезон: '+League.division(outcome.to).name+' · начислено '+l.award+' ◈.</p>':
  previousSeason?.number===l.number-1&&previousSeason.nextLevel===l.level&&Object.hasOwn(movementText,previousSeason.movement)?
   '<p class="road-choice-receipt" data-career-season-next><b>Сезон '+l.number+'.</b> В прошлом сезоне команда заняла '+previousSeason.rank+'-е место. '+movementText[previousSeason.movement]+'. Состав и казна сохраняются.</p>':'';
 const title=f?'Тур '+f.round+': '+reportEscape(f.opponent.name):'Итоги сезона';
 return '<section class="panel" aria-labelledby="city-league-title"><div class="eyebrow">'+League.division(l.level).name+' · сезон '+l.number+'</div><h2 id="city-league-title">'+title+'</h2><p>'+status+'</p>'+last+transition+guestGraduation(f)+(MatchReport.matchLearning(report)?btn('openCityLossReview:'+reportEscape(report.id),'Разобрать пропущенный гол','quiet'):'')+
  '<p>Сейчас: '+us.pts+' очк. · '+(us.p?us.rank+'-е место · ':'')+l.results.length+' из '+League.rounds(l).length+' туров</p>'+
  (Story.awayPrepContext(s,f?.key)?.kind==='city-first'?firstAwayCard(f):'')+'<div class="home-links">'+btn('openLeague',f?'Подготовка и календарь':'Посмотреть итоги','primary')+(f?btn('goteam','Состав','quiet')+btn('cityGearHome','Бутсы героя','quiet'):'')+'</div></section>';
}
function career(){
 const waiting=MatchSave.read(s),league=League.ensure(s),stage=League.division(league.level),f=League.next(s),first=!s.chapterSeen,next=League.available(s),chapter=Story.next(s);
 const hero=Squad.known(s,'P09')??s.p[8],wx=F.weather[(f?.weather)||s.weather];
 const copy=first?'Начни путь Алекса Рэя. Выбери пас, удар или движение, а соперник ответит своим ходом.':f?'Готовь команду к следующему туру. Тренировки, отдых и решения вне поля меняют игру.':'Сезон завершён. Посмотри итог и начни новый круг.';
 const title=first?'ПЕРВЫЙ <br>СВИСТОК':'ДОРОГА <br>К ТИТУЛУ';
 const roadState=Story.roadStage(s), roadPlay=Story.roadFixture(s,roadState);
 // Do not wait or change the career state. Start loading the largest plate as soon as paired practice is reached.
 if(waiting?.g.m.storyFixture==='yard'||!waiting&&['yard-recruit','yard-captain','yard-role','yard'].includes(roadState))TurnView.prewarmYardArt(Presentation.read(s));
 else if(waiting?.g.m.storyFixture==='yard-duo'||!waiting&&roadState==='yard-duo')TurnView.prewarmYardDuoArt(Presentation.read(s));
 else if(!waiting&&roadState==='pair')TurnView.prewarmYardArt(Presentation.read(s),true);
 else if(!waiting&&roadState==='first-ball')TurnView.prewarmYardStances(Presentation.read(s));
 const districtKey=waiting?waiting.g.m.storyDistrictKey:roadPlay?.districtKey;
 if(districtKey)TurnView.prewarmDistrictArt(Presentation.read(s),districtKey,waiting?.g.m.weather??roadWeather(s.day,roadPlay));
 const cityPlate=waiting?.g.m??leagueVenueContext(f,roadState==='city-debut');
 if(cityPlate)TurnView.prewarmCityDebutArt(Presentation.read(s),cityPlate);
 if(!waiting&&['first-ball','pump-ball'].includes(roadState)){root.innerHTML=openingFrame(firstBallScene(roadState));if(roadState==='first-ball'){warmOpeningArt();updateOpeningVoice();playOpeningPass();}return;}
 if(!waiting&&(roadState==='solo'||roadState==='invite'||roadState==='pair')){root.innerHTML=openingFrame(roadState==='pair'?pairStory():soloScene());mountPracticeArt();return;}
 if(!waiting&&['yard-recruit','yard-captain','yard-role'].includes(roadState)){root.innerHTML=openingFrame(yardHuddle(roadState));mountPracticeArt();return;}
 if(!waiting&&roadState==='yard-loan-gear'){
  root.innerHTML=openingFrame(YardPrologue.loanGear(Story.yardLoanGear(s),s.coins));return;
 }
 if(!waiting&&roadState==='yard-duo'){
  const offer=Story.firstShopOffer(s),q=offer?.receipt;
  const shop=q?'<p class="road-choice-receipt" data-first-shop-result><b>Лавка:</b> '+(q.earned?'мяч дошёл до товарища на '+q.minute+'′ · возвращено '+q.earned+' ◈.':'точной передачи не было · без выплаты.')+'</p>':
   offer?.accepted?'<p class="road-choice-receipt" data-first-shop-stake><b>Лавка:</b> отдай точный пас товарищу в первой игре. Вернут '+offer.reward+' ◈ независимо от счёта.</p>':'';
  const result=Story.yardDuoResult(s),friend=Story.invites[s.campaign.solo.invite];
  const ball=Story.yardDuoBall(s);
  const wish=Story.yardDuoGoal(s),wishNote=wish?'<p class="road-choice-receipt" data-duo-goal-result><b>'+reportEscape(wish.label)+':</b> '+(wish.done?(wish.id==='team'?reportEscape(wish.friend)+' принял пас':'Ты забил')+' на '+wish.minute+'′.':'Не получилось в первом матче. Дерби всё равно впереди.')+' '+duoGoalGrowth(wish)+'</p>':'';
  root.innerHTML=drawTrialBanner()+openingRoadMarker(roadState,Story.careerProgression(s))+YardPrologue.duo(friend.name,Story.heroAlias(s),result,result?Story.duoPlans[result.kind]:null,F.forecastWeather(s.day,'garden'),Presentation.read(s).weatherFX,yardDuoPreview,Story.yardDuoIntention(s),Story.yardDuoChoices(result),Story.yardDuoShape(s),ball,Story.hero(s)?.energy,yardDuoOpeningRead(s))+wishNote+shop;mountPracticeArt();return;
 }
 if(!waiting&&roadState==='yard'&&roadPlay){
  const y=s.campaign.yardSettings,weather=roadWeather(s.day,roadPlay);
  const leoOutlet=derbyOutletFriend==='leo';
  hud(weather);
  const readIntro=derbyOutletPreview?'<p class="pass-route-hint">На тренировке ты отдал '+(leoOutlet?'Лео':'Рену')+' под удар. В дерби он может открыться под короткий пас. Выбери «Удержать» или сыграй по-своему. Обычная карьера не изменится. <a href="/?intro=1&amp;scene=derby&amp;demo=outlet'+(leoOutlet?'':'&amp;friend=leo')+'">Связка с '+(leoOutlet?'Реном':'Лео')+'</a></p>':derbyReadPreview?'<p class="pass-route-hint">Пробный эпизод: два первых паса разыграет движок. Третий ход выбираешь ты. Карьера не изменится.</p>':derbyPreview?'<p class="pass-route-hint"><a href="/?intro=1&amp;scene=derby&amp;demo=read-pass">Попробовать один тактический ход</a> · <a href="/?intro=1&amp;scene=derby&amp;demo=outlet">Сыграть связку с Реном</a> · <a href="/?intro=1&amp;scene=derby&amp;demo=outlet&amp;friend=leo">Сыграть связку с Лео</a></p>':'';
  root.innerHTML=openingFrame(readIntro+YardPrologue.kickoff(roadPlay,Story.yardCaptains[y?.captain]?.name,Story.yardRoles[y?.role]?.name,Presentation.read(s).reduce,y,weather,Presentation.read(s).weatherFX,s.campaign.solo?.invite,Story.yardMatchBall(s),!derbyReadPreview&&Story.canReviseYardRole(s),Story.yardTrainingLink(s),Story.yardCaptainChoices(s),Story.heroAlias(s),Story.yardSupport(s),Story.yardFinishDrill(s),Story.yardRoleGoal(y?.role),derbyReadPreview,!derbyPreview&&Story.borrowedBallReturn(s)==='available',!yardPreview&&!derbyPreview?Story.yardRoleStake(s,y?.role):null,!yardPreview&&!derbyPreview?Story.yardCaptains[y?.captain]?.brief:null,Presentation.read(s).volume,!derbyReadPreview?Story.yardRecruitSwap(s,weather):null,yardPathCard(Story.yardPath(s))));mountPracticeArt();return;
 }
 const yardResult=s.campaign?.results?.yard;
 if(!waiting&&roadState==='decision'&&Array.isArray(yardResult?.score)&&yardResult.score.length===2&&yardResult.score.every(x=>Number.isSafeInteger(x)&&x>=0)){
  const report=MatchReport.yardReport(s,yardResult);
  const alternateRole=s.campaign.yardSettings?.role;
  const trialNext=derbyPreview?'<section class="panel derby-role-trial"><b>Сравни две роли в одном дерби</b><p>Тот же состав и поле. Другие стартовая позиция, задача и командный рисунок. Обычная карьера не изменится.</p>'+derbyComparison(report)+
   btn('replayOtherYardRole',alternateRole==='midfield'?'Попробовать нападающего':'Попробовать полузащитника','quiet')+'</section>':'';
  root.innerHTML=openingFrame(YardPrologue.aftermath(yardResult,Story.routes,Presentation.read(s).reduce,Story.yardDebrief(s),!!report,s.campaign.solo?.invite,Story.yardNet(s),yardNetMotion===s,MatchReport.yardLearning(report),report?.weather,Presentation.read(s).weatherFX,{open:Story.roadRoutePreview(s,'open'),trial:Story.roadRoutePreview(s,'trial')},Story.heroAlias(s),Story.districtOpeningPreview(s),s.campaign.firstBall?.returnedAfterMatch===true?'returned-after':Story.borrowedBallReturn(s),Story.yardLinkGrowth(s),MatchReport.yardFirstGoal(report),MatchReport.yardRolePass(report),Story.yardRoleReview(report),MatchReport.yardBypassMoment(report),Story.yardRoleReward(s,report),MatchReport.yardOpeningMoment(report),Story.yardGround(s),Story.yardIntention(s))+yardPathCard(Story.yardPath(s,report))+trialNext);yardNetMotion=null;mountPracticeArt();return;
 }
 if(!waiting&&roadState==='street'&&roadPlay?.districtKey){
  const standings=Story.districtTable(s),teamAt=standings.findIndex(q=>q.id==='ray');
  const teamRow=standings[teamAt],groupProgress=teamRow?{played:teamRow.p,rank:teamAt+1}:null;
  const points=teamRow?.pts??0;
  const previous=Story.districtPrevious(s,roadPlay),report=previous&&MatchReport.find(s,previous.matchId);
  const weather=roadWeather(s.day,roadPlay);
  const scout=MatchReport.districtScout(s,roadPlay),scoutPrep=MatchReport.districtCoachPrep(s,roadPlay);
  const achieved=roadPlay.districtKey==='D-G2'?MatchReport.districtOpenArchive(s):null;
  const missed=Story.openDistrictMiss(s,roadPlay,report);
  const openMiss=missed?'<p class="road-choice-receipt"><b>Открытая тренировка: '+missed.count+'/2 партнёров.</b> '+
   (missed.receiver?'Точный пас принял '+reportEscape(missed.receiver)+'. ':'')+'Бонуса уверенности нет, но команда играет второй тур.</p>':'';
  const ready=achieved&&achieved.report.id===previous?.matchId?
   '<p class="road-choice-receipt"><b>Двое получили мяч в первом туре:</b> '+achieved.targets.map(x=>reportEscape(x.name)+' · уверенность '+fmt(x.before)+' → '+fmt(x.after)).join('; ')+'.</p>':'';
  const read=MatchReport.districtOpponentRead(s,roadPlay);
  const signal=read?'<p class="road-choice-receipt"><b>Соперник разобрал первый матч.</b> '+read.count+' из '+read.total+
   (read.kind==='short'?' точных передач были короткими. Теперь он поднимает прессинг.':' точных передач шли на ход или навесом. Теперь он садится глубже.')+'</p>':'';
  const lastRound=firstDistrictCourtReceipt(roadPlay,report)+ready+openMiss+signal+districtResetCard(roadPlay)+(ready?btn('openDistrictOpenReport','Два паса в протоколе','quiet'):'');
  hud(weather);
  const districtScene=YardPrologue.district({...roadPlay,tactics:roadRivalPlan(roadPlay)},points,Presentation.read(s).reduce,weather,Presentation.read(s).weatherFX,Story.districtArrival(s,roadPlay),previous,report?.kind==='district',Tactics.rivals[roadRivalPlan(roadPlay)],groupProgress,scoutPrep?{...scout,prep:scoutPrep.focus}:scout,s.campaign?.yardSettings?.role,Story.heroAlias(s),districtStakes(s,roadPlay)+districtPlanPicker(roadPlay)+auditionPicker(roadPlay)+lastRound+districtBudgetCard(roadPlay));
  root.innerHTML=(roadPlay.districtKey==='D-G1'?openingFrame(districtScene):openingRoadMarker(roadState,Story.careerProgression(s))+districtScene)+
   '<details class="yard-district-more"><summary>Таблица и результаты</summary>'+districtCard()+'</details>';mountPracticeArt();return;
 }
 if(!waiting&&['city','city-debut'].includes(roadState)){
  const finalDistrict=Story.districtFinish(s),report=finalDistrict&&MatchReport.find(s,finalDistrict.matchId);
  const plan=roadState==='city-debut'&&next?Squad.matchPlan(s,s.formation,true):null;
  const blocked=roadState==='city-debut'&&!!next&&!plan;
  const readiness=blocked?{recovery:leagueRecoveryDay()}:null;
  const yardRole=Object.hasOwn(Story.yardRoles,s.campaign.yardSettings?.role??'')?Story.yardRoles[s.campaign.yardSettings.role].role:null;
  const debutRole=plan?.slots.find(slot=>slot.id==='P09')?.role;
  const roleAtKickoff=plan?{yard:yardRole?positionNames[yardRole]:null,city:debutRole?positionNames[debutRole]:null,task:Story.cityDebutTask(debutRole)?.label}:null;
  const visual=Presentation.read(s),rival=officialRivalTactic(f?.opponent);
  const warmup=roadState==='city-debut'&&!visual.lite&&!visual.contrast?{key:rival,tip:Tactics.rivals[rival].tip}:null;
  root.innerHTML=cityWorldRehearsal()+openingRoadMarker(roadState,Story.careerProgression(s))+YardPrologue.cityEntry(Story.cityRoutes,s.coins,s.campaign.city?.route,f,!!next,s.campaign.district?.finish,Presentation.read(s).reduce,finalDistrict,report?.kind==='district',Presentation.read(s).weatherFX,s.campaign.city,{borrow:Story.cityGearPreview(s,'borrow'),repair:Story.cityGearPreview(s,'repair')},readiness,roleAtKickoff,roadState==='city-debut'?cityRoleControls()+cityKickoffPlans(f)+cityAcademyCard(Story.cityAcademyOffer(s,cityAcademySource()),!!debutRole):'',Story.heroAlias(s),warmup,Stadium.guestSeason(s))+
   guestGateLine(Stadium.guestGateForecast(s,f),'forecast')+auditionCityReceipt(finalDistrict)+cityWorldRoad()+cityArrivalDistrict()+citySponsorCard(f)+cityFestivalCard()+'<details class="yard-district-more"><summary>Итоги Кубка районов</summary>'+districtCard()+'</details>'+'<div class="home-links city-entry-links">'+(blocked?'':btn('goteam','Состав','quiet'))+btn('openLeague','Календарь','quiet')+'</div>';mountPracticeArt();return;
 }
 const debut=Story.cityDebrief(s);
 const debutArchive=debut??Story.cityDebrief(s,true);
 if(!waiting&&roadState==='pro'&&debutArchive){
  const archive=!debut||Story.awayPrepContext(s,f?.key)?.kind==='city-first';
  const result=YardPrologue.cityResult(debutArchive,!!f,!!next,Presentation.read(s).reduce,MatchReport.cityReport(s,debutArchive),Presentation.read(s).weatherFX,Story.heroAlias(s),archive);
  root.innerHTML=(archive?cityLeagueContinue(league,f,next):result)+cityAfterCard(f)+cityWorldRoad()+cityAcademyReceipt()+cityTrialCard(false)+cityPracticeCard(f)+citySponsorCard(f)+cityRecruitCard()+cityShortlistCard()+cityFestivalCard()+
   (archive?'<details class="yard-district-more"><summary>Первый городской матч · '+debutArchive.score.join(':')+'</summary>'+result+'</details>':'<div class="home-links city-entry-links">'+btn('goteam','Состав','quiet')+'</div>');mountPracticeArt();return;
 }
 if(!waiting&&roadState==='pro'&&league.level===0&&Story.careerProgression(s)?.cityAccess){
  root.innerHTML=cityLeagueContinue(league,f,next)+leagueRebuildReceipt(league)+cityRecruitCard()+cityShortlistCard()+cityFestivalCard();mountPracticeArt();return;
 }
 const national=roadState==='national'?Story.nationalEntry(s,f):null;
 if(!waiting&&national){
  const mode=!next?'prepare':Squad.matchPlan(s,s.formation,true)?'play':'roster';
  root.innerHTML=(nationalTrial?'<p class="road-choice-receipt" data-national-trial><b>Пробный дебют.</b> Прошлый сезон уже заполнен для примера. Этот матч ты сыграешь сам. Карьера не меняется.</p>':'')+YardPrologue.nationalKickoff(national,mode,Presentation.read(s).reduce,Story.heroAlias(s))+nationalPlanCard(national)+
   '<div class="home-links city-entry-links">'+(mode==='roster'?'':btn('goteam','Состав','quiet'))+btn('goacademy','Академия','quiet')+btn('openLeague','Календарь','quiet')+(!yardPreview?'<a class="quiet" href="?intro=1&amp;scene=national-debut">Пробный матч без изменения карьеры</a>':'')+'</div>';mountPracticeArt();return;
 }
 if(!waiting&&roadState==='national'&&Story.nationalAfterMoment(s,f?.key)){
  root.innerHTML=nationalAfterCard(f)+'<div class="home-links city-entry-links">'+
   btn(next?'leagueMatch':'openLeague',next?'Играть следующий тур':'К подготовке и календарю','primary')+
   btn('openStory','История дебюта','quiet')+'</div>';return;
 }
 const heroAction=roadPlay?btn('roadMatch:'+roadState,roadState==='yard'?'Сыграть во дворе':roadPlay.districtKey?(roadPlay.districtKey==='D-TRY'?'Играть на городском просмотре':'Играть · '+roadPlay.title):'Сыграть в Кубке районов','primary'):roadState==='decision'?btn('roadView','Выбрать путь команды','primary'):roadState==='city'?btn('roadView','Подготовить городской клуб','primary'):roadState==='city-debut'?btn(next?'leagueMatch':'openLeague',next?'Играть первый городской тур':'К календарю лиги','primary'):btn(first?'prologue':next?'leagueMatch':'openLeague',first?'Играть: первый эпизод':next?'Играть матч лиги':'Открыть сезон','primary');
 const queue=f?'Тур '+f.round+' / '+League.rounds(league).length:'Сезон завершён';
 const arena=f?(f.home==='ray'?'Дома':'В гостях')+' · '+(f.place??f.venue)+' · '+wx.icon+' '+cap(f.weather):'Таблица и итоги в разделе «Сезон»';
 const pts=League.standings(league).find(x=>x.id==='ray').pts;
 const heroHtml=waiting?matchBanner(waiting,true):'<section class="home-hero" aria-labelledby="home-title"><div class="home-hero-copy"><div class="home-label"><i></i>'+(roadPlay?(roadState==='yard'?'Глава 01':'Глава 02'):first?'Глава 01':'Сезон '+league.number)+' <span>·</span> '+(roadPlay||roadState==='decision'?'Двор Рэя':'Атлетик Рэй')+'</div><h1 id="home-title">'+(roadPlay?roadPlay.title:roadState==='decision'?'ПОСЛЕ СВИСТКА':roadState==='city'||roadState==='city-debut'?'Городской клуб':title)+'</h1><p>'+(roadPlay?roadPlay.brief:roadState==='decision'?'София принесла заявку в районную лигу. Сначала реши, кто и как собирает команду.':roadState==='city'?'Перед первым туром помоги команде найти мячи и сетки.':roadState==='city-debut'?'Теперь счёт, как и результаты соперников, попадёт в таблицу сезона.':copy)+'</p>'+'<div class="home-hero-action">'+heroAction+'</div>'+'</div><div class="home-hero-art"><div class="home-art-number" aria-hidden="true">09</div>'+Manga.face(hero,'home')+'<span class="home-photo-caption">09 / АЛЕКС РЭЙ</span></div></section>';
 root.innerHTML=Story.heroCopy(s,'<div class="home-stack">'+heroHtml+(!waiting?cityFestivalCard():'')+(!waiting&&roadState==='pro'?cityTrialCard()+cityRecruitCard()+cityShortlistCard():'')+(!waiting&&!yardPreview?'<section class="panel"><h2>Играть с другом</h2><p>Матч 11×11 или пенальти на двух устройствах. Карьера не меняется.</p><a class="quiet" href="/field">Матч 11×11</a> · <a class="quiet" href="/duel">Пенальти</a></section>':'')+
 (roadState&&!['city-debut','pro','national'].includes(roadState)?'': '<div class="home-secondary"><section class="panel home-fixture"><div class="home-meta"><span>'+(waiting?'Календарь лиги':'Следующий матч')+'</span><b>'+queue+'</b></div><h2>'+(f?'Атлетик Рэй <em>против</em> '+f.opponent.name:'Итоги чемпионата')+'</h2><p>'+arena+'</p><div class="home-links">'+btn('goteam','Состав','quiet')+btn('openLeague','Календарь','quiet')+(!waiting&&!next?btn('advance','Следующий день','quiet'):'')+'</div></section>'+
 '<section class="panel home-status"><div class="home-meta"><span>'+stage.name+'</span><b>Сезон '+league.number+'</b></div><dl><div><dt>Туры</dt><dd>'+league.results.length+'</dd></div><div><dt>Очки</dt><dd>'+pts+'</dd></div><div><dt>Бюджет</dt><dd>'+s.coins+' <small>◈</small></dd></div></dl><p>'+reportEscape(s.logs[0])+'</p></section></div>')+(roadState?((!waiting?districtCard():'')+campaignPage(!!waiting)):!waiting?'<section class="panel road-map"><h2>Путь команды</h2><p>Сыграй начало истории от двора до города, не сбрасывая сезон и состав.</p>'+btn('roadEnable','Открыть дворовую историю','primary')+'</section>':'')+storyEntry(chapter)+'</div>');
}

function storyEntry(chapter){
 const tip=chapter?Story.status(s,chapter.id)==='ready'?'Доступна глава «'+chapter.title+'».':chapter.gate+'.':'Все главы этой версии пройдены.';
 return '<section class="panel story-entry"><div><div class="eyebrow">История Алекса Рэя</div><h2>За пределами поля</h2><p>'+tip+'</p></div>'+btn('openStory','Открыть главы','primary')+'</section>';
}
const storyDeltas=delta=>'<ul class="story-delta">'+delta.map(d=>'<li class="'+((d.to-d.from)*(d.k==='stress'?-1:1)<0?'cost':'')+'">'+d.label+' <b>'+Math.round(d.from)+' → '+Math.round(d.to)+'</b></li>').join('')+'</ul>';
function nationalAfterCard(f){
 const q=Story.nationalAfterMoment(s,f?.key);if(!q||MatchSave.read(s))return '';
 const banner=window.RisingYardArt?.['chapter-locker'], hero=reportEscape(Story.heroAlias(s)||'Алекс');
 const amounts={yard:'до +5 уверенности',team:'до +6 концентрации'};
 const active=q.pick?'Выбран план: '+q.options[q.pick].label.toLowerCase()+'. Сработает, только если №9 выйдет в старте следующего тура.':'Можно пропустить и сыграть без прибавки.';
 return '<section class="panel national-after" aria-labelledby="national-after-title"><div class="national-after-copy"><div class="eyebrow">'+q.result.score.join(' : ')+' · После дебюта</div><h2 id="national-after-title">Когда трибуны стихли</h2><p>'+reportEscape(q.line)+'</p><div class="row">'+
  Object.entries(q.options).map(([id,c])=>'<button type="button" class="quiet" data-action="nationalAfter:'+id+'" aria-pressed="'+(q.pick===id)+'">'+c.label+' <small>'+amounts[id]+'</small></button>').join('')+
  '</div><p class="muted" role="status">'+hero+' · '+active+'</p></div>'+
  (banner?'<img src="'+reportEscape(banner)+'" alt="" width="1240" height="698" loading="lazy" decoding="async">':'')+'</section>';
}
function nationalDebutChapter(){
 const result=League.nationalDebut(s);if(!result)return '';
 const art=window.RisingYardArt?.['national-tunnel'],report=MatchReport.nationalDebutReport(s,result);
 const task=report?.partial===false&&report.nationalTask?MatchReport.nationalTaskProgress(report.turns,report.nationalTask):null;
 return '<details id="national-debut-chapter" class="panel national-debut-chapter"><summary><b>Первый матч чемпионата страны</b> · сезон '+result.season+'</summary>'+
  '<p>После '+result.rank+'-го места команда поднялась из любительской лиги. '+reportEscape(result.venue)+' · день '+result.day+'.</p>'+
  '<p><b>Атлетик Рэй '+result.score.join(' : ')+' '+reportEscape(result.name)+'</b></p>'+
  (task?'<p data-national-task-result><b>'+Story.nationalTasks[task.key].label+':</b> '+task.count+'/'+task.needed+
   (task.done?' · выполнено'+(task.events.length?' на '+task.events.map(x=>x.minute+'′').join(', '):''):' · не выполнено. Результат матча засчитан.')+'</p>':'')+
  (typeof nationalTrial!=='undefined'&&nationalTrial?'<p>Это матч пробной карьеры. <a class="quiet" href="?intro=1&amp;scene=national-debut">Сыграть с другим планом</a></p>'+
   (Story.nationalAfterMoment(s,League.next(s)?.key)?btn('goStoryCareer','В раздевалку','primary'):''):'')+
  (art?'<figure class="fixture-venue-preview"><img src="'+reportEscape(art)+'" alt="Футболисты в тоннеле перед выходом на поле" width="1240" height="698" loading="lazy" decoding="async"></figure>':'')+(report?btn('openNationalDebutReport','Ходы дебютного матча','quiet'):'')+'</details>';
}
function storyStageMarkup(p,c){
 const illustrations={locker:['chapter-locker','Футболист завязывает бутсы. Рен показывает схему первого розыгрыша.'],
  photos:['chapter-photo','Эмилия показывает снимок на камере у опустевших после матча трибун.'],
  rain:['chapter-rain','Крис и герой укрылись на скамейке. Мяч у ног Криса, за навесом идёт дождь.'],
  station:['chapter-station','На перроне Рен протягивает герою билет на поезд.']};
 const spec=Object.hasOwn(illustrations,c.id)?illustrations[c.id]:null,image=spec?window.RisingYardArt?.[spec[0]]:null;
 const fallback='<div class="story-cast">'+Manga.face(p,'home')+Manga.face(c.guest,c.id==='locker'?'home':'away')+'</div>';
 const visual=image?'<img class="story-chapter-art" src="'+reportEscape(image)+'" alt="'+spec[1]+'" width="1240" height="698" decoding="async" hidden>':'';
 return '<figure class="story-stage story-'+c.id+'"'+(image?' data-story-illustration="'+c.id+'"':'')+'>'+fallback+visual+'<figcaption class="story-place">'+c.place+'</figcaption></figure>';
}
function revealStoryStage(host){
 const art=host.querySelector?.('.story-chapter-art');if(!art)return;
 const ready=()=>{const frame=art.closest('[data-story-illustration]');
  if(!art.naturalWidth||art.isConnected===false||!frame)return;
  art.hidden=false;frame.setAttribute('data-story-art-ready','yes');};
 if(art.complete)ready();else art.addEventListener('load',ready,{once:true});
}
function storyTrailFacts(){
 const c=s.campaign,rows=[],pair=x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isSafeInteger(n)&&n>=0);
 const add=(title,text,kind=null,matchId=null,score=null)=>{
  const r=typeof matchId==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(matchId)?MatchReport.find(s,matchId):null;
  rows.push({title,text,report:r?.kind===kind&&pair(score)&&pair(r.score)&&score.every((n,i)=>n===r.score[i])?r.id:null});
 };
 const b=c?.firstBall;
 if(b?.version===1&&Object.hasOwn(Story.firstBalls,b.id??'')&&Number.isSafeInteger(b.cost)&&b.cost>=0){
  const names={borrow:'Одолжили у соседа',repair:b.ready?'Починили свой':'Выбрали ремонт, мяч ещё не готов',buy:'Купили подержанный'};
  add('Первый мяч',names[b.id]+(b.cost?' · '+b.cost+' ◈'+(Story.firstBallReferralPaid(s)?' по рекомендации двора.':'.'):'.'));
 }
 const duo=Story.yardDuoResult(s),plan=Story.yardDuoPlan(s);
 if(duo)add('Матч 2×2',duo.score.join(':')+(plan?' · '+yardDuoDecisionText(plan.id)+' · '+plan.place:' · время следующей игры ещё не выбрано')+'.');
 const wish=Story.yardDuoGoal(s);
 if(wish)add('Личная цель',wish.label+' · '+(wish.done?'выполнена на '+wish.minute+'′':'не выполнена, путь продолжился')+'. '+duoGoalGrowth(wish));
 const work=Story.yardCourtWork(s);
 if(work)add('Разметка двора','Восстановили вместе с соседями · −'+work.energy+' энергии героя.');
 const yard=c?.results?.yard;
 if(pair(yard?.score))add('Первое дерби',yard.score.join(':')+' · '+(yard.score[0]>yard.score[1]?'победа':yard.score[0]===yard.score[1]?'ничья':'поражение')+'.','yard',yard.matchId,yard.score);
 const ground=Story.yardGround(s)?.selected;
 if(ground)add('Судьба площадки',ground==='move'?'Первый тур перенесли на «Аврору».':ground==='sofia'?'София договорилась о дворе от имени команды.':'Герой договорился о дворе лично.');
 const district=Story.districtFinish(s);
 if(district)add('Дорога в город',(district.kind==='champion'?'Выиграли Кубок районов':district.kind==='runner-up'?'Дошли до финала Кубка':'Прошли через городской просмотр')+
  ' · '+district.score.join(':')+(district.penalties?' · пенальти '+district.penalties.join(':'):'')+'.','district',district.matchId,district.score);
 const city=c?.results?.city;
 if(pair(city?.score))add('Дебют в городе',city.score.join(':')+'.','league',city.matchId,city.score);
 const national=League.nationalDebut(s);
 if(pair(national?.score))add('Дебют в чемпионате страны',national.score.join(':')+' · сезон '+national.season+'.','league',national.matchId,national.score);
 const world=s.worldFinals?.filter(r=>typeof r.won==='boolean'&&pair(r.score)).at(-1);
 if(world)add('Мировой финал',(world.won?'Выиграли':'Проиграли')+' · '+world.score.join(':')+(pair(world.penalties)?' · пенальти '+world.penalties.join(':'):'')+'.','world',world.id,world.score);
 const tim=Academy.yardDebut(s)?.first;
 if(pair(tim?.score))add('Тим выходит в лиге',tim.score.join(':')+(tim.start?' · в стартовом составе.':' · вышел на замену.'),'league',tim.id,tim.score);
 return rows;
}
function storyTrailCard(){
 const rows=storyTrailFacts(),stage=Story.roadStage(s),progress=Story.careerProgression(s);
 const levels=progress?'<div class="story-levels"><b data-career-level="'+progress.level+'">Уровень '+progress.level+' · '+progress.name+'</b>'+
  '<progress aria-label="Уровень сюжетного пути" max="10" value="'+progress.level+'"></progress>'+
  '<p>'+(Stadium.guestSeason(s)?'Город открыт: гостевой сезон с меньшими сборами.':progress.cityAccess?'Городская лига открыта.':'Город откроется после Кубка или городского просмотра, даже если просмотр проигран и предложен гостевой сезон.')+
  ' Общий мир с клубами других игроков пока не открыт.</p></div>':'';
 const steps={'first-ball':'Найди первый мяч.', 'pump-ball':'Подкачай старый мяч.',solo:'Потренируй три удара.',invite:'Позови первого друга.',pair:'Потренируйтесь вдвоём.',
  'yard-duo':'Сыграй 2×2 за время на поле.', 'yard-loan-gear':'Реши, каким мячом играть.', 'yard-recruit':'Выбери, кого взять в команду.',
  'yard-captain':'Назначь капитана.', 'yard-role':'Выбери роль героя.', yard:'Сыграй первое дерби.',decision:'Реши, как сохранить двор или где играть дальше.',
  street:'Продолжи Кубок районов или городской просмотр.',city:'Выбери, как получить инвентарь.', 'city-debut':'Сыграй первый официальный тур.',
  pro:'Открой календарь и продолжи сезон.',national:'Открой календарь. Повышение не отменяет риск вылета.'};
 return '<section class="panel" aria-label="Мой путь"><h2>Мой путь</h2>'+levels+(Object.hasOwn(steps,stage)?'<p><b>Следующий шаг:</b> '+steps[stage]+' '+btn(['pro','national'].includes(stage)?'openLeague':'goStoryCareer',['pro','national'].includes(stage)?'К календарю':'Продолжить','primary')+'</p>':'')+
  (rows.length?'<ol class="story-trail">'+rows.map(x=>'<li><b>'+reportEscape(x.title)+'</b> <span>'+reportEscape(x.text)+'</span>'+
   (x.report?' '+btn('storyTrailReport:'+x.report,'Ходы матча','quiet'):'')+'</li>').join('')+'</ol>':'<p>Здесь появятся твои решения и сыгранные матчи.</p>')+'</section>';
}
function storyPage(){
 const p=Story.hero(s), c=chapterId&&Story.find(chapterId),wx=League.next(s)?.weather??s.weather;
 if(!c){
  root.innerHTML=Story.heroCopy(s,'<div class="subhead"><div class="eyebrow">Карьера · История Алекса Рэя</div><h1 id="story-list-title" tabindex="-1">Главы</h1><p class="muted">Решения меняют состояние Алекса и остаются в истории. Можно играть матчи, не проходя главы.</p></div>'+storyTrailCard()+'<div class="story-list">'+Story.chapters.map((x,i)=>{
   const st=Story.status(s,x.id),e=Story.entry(s,x.id),requirements=st==='locked'?Story.chapterProgress(s,x.id):[];
   const gate=requirements.length?'<ul class="story-requirements">'+requirements.map(q=>'<li>'+reportEscape(q.label)+'</li>').join('')+'</ul>':'<p>'+x.gate+'.</p>';
   return '<article class="panel story-list-card"><div class="eyebrow">Глава '+(i+1)+' · '+x.place+'</div><h2>'+x.title+'</h2>'+
    (st==='locked'?gate:'<p>'+(st==='seen'?'Пройдена в день '+e.day:'Доступна сейчас')+'</p>')+
    (st!=='locked'?btn('chapter:'+x.id,st==='seen'?'Перечитать':'Открыть главу',st==='ready'?'primary':'quiet'):
     requirements.some(q=>q.kind==='league')?btn('openLeague','К календарю лиги','quiet'):'')+'</article>';
  }).join('')+'</div>'+nationalDebutChapter());return
 }
 const e=Story.entry(s,c.id),o=e&&c.options.find(v=>v.id===e.option),note=Story.callback(s,c);
 const away=c.id==='station'?Story.stationFixture(s):null;
 const trip=away?'<p class="story-trip"><b>Первый выезд:</b> тур '+away.round+' · день '+away.day+' · '+reportEscape(away.venue)+' · '+reportEscape(away.opponent.name)+'</p>':'';
 const next=Story.chapters[Story.chapters.indexOf(c)+1],canReadNext=next&&o&&Story.status(s,next.id)==='ready';
 const choices=o?'<div class="story-receipt"><div class="eyebrow">Твоё решение · День '+e.day+'</div><h2 id="story-receipt-title" tabindex="-1">'+o.label+'</h2><p>'+o.reply+'</p>'+storyDeltas(e.delta)+
  '<div class="story-next-actions">'+(canReadNext?btn('chapter:'+next.id,'Следующая глава: '+next.title,'primary'):'')+btn('storyList','Вернуться к главам',canReadNext?'quiet':'primary')+'</div></div>':'<div class="story-choices"><p class="muted">Выбор изменит состояние героя. Оценки навыков рассчитаны для погоды следующего матча: '+wx+'.</p>'+c.options.map(option=>{
  const q=Story.choicePreview(p,option,wx);
  return '<article class="story-choice">'+btn('storyChoose:'+c.id+':'+option.id,option.label,'primary')+storyDeltas(q.delta)+
   '<details class="story-choice-forecast"><summary>Как изменится игра</summary><dl>'+q.skills.map(({label,before,after})=>'<div><dt>'+label+'</dt><dd>'+fmt(before)+' → '+fmt(after)+'</dd></div>').join('')+'</dl></details></article>';
 }).join('')+'</div>';
 root.innerHTML=Story.heroCopy(s,'<section class="panel story-page">'+btn('storyList','К списку глав','quiet')+'<div class="story-layout">'+storyStageMarkup(p,c)+'<div class="story-copy"><div class="eyebrow">Глава '+(Story.chapters.indexOf(c)+1)+'</div><h1 id="story-chapter-title" tabindex="-1">'+c.title+'</h1><p>'+c.scene+'</p>'+trip+(note?'<p>'+note+'</p>':'')+'<blockquote><b>'+c.guest.name+'</b><p>'+c.opening+'</p></blockquote></div></div>'+choices+'</section>');
 revealStoryStage(root);
}
const movementText={up:'Повышение',down:'Вылет',stay:'Сохраняем место',champion:'Победа в мировой лиге'};
function worldCard(l){
 const pending=WorldFinal.next(s),past=s.worldFinals?.find(x=>x.season===l.number);
 if(past)return '<section class="world-final"><h3>Мировой финал: '+(past.won?'победа':'поражение')+'</h3><p>Атлетик Рэй '+past.score.join(' : ')+' '+reportEscape(past.rival)+(past.penalties?' · по пенальти '+past.penalties.join(' : '):'')+' · +'+past.earned+' ◈</p></section>';
 if(!pending)return '';
 const ready=!!WorldFinal.available(s);
 return '<section class="world-final"><div class="eyebrow">Матч за мировой трофей</div><h3>Атлетик Рэй — '+reportEscape(pending.opponent.name)+'</h3><p>День '+pending.day+' · нейтральное поле. При ничьей: дополнительное время и пенальти.</p>'+fixtureWeather(pending)+(!yardPreview&&!MatchSave.read(s)?'<p><a class="quiet" href="?intro=1&amp;scene=world-final">Пробный финал без сохранения</a></p>':'')+btn(ready?'worldMatch':'advance',ready?'Играть мировой финал':'Перейти к следующему дню','primary')+'</section>';
}
function worldFinalTrialCard(l){
 if(!worldFinalTrial)return '';
 const pending=WorldFinal.next(s),past=s.worldFinals?.find(x=>x.season===l.number);
 if(!pending&&!past)return '';
 const path=past&&ClubNetwork.worldClubOpportunity(s,past.id);
 return '<section class="panel" aria-labelledby="final-trial-title"><div class="eyebrow">Пробная карьера</div><h2 id="final-trial-title" tabindex="-1">Мировой финал</h2>'+
  '<p>Заречье осталось далеко. Сегодня «Атлетик Рэй» выходит на «Меридиан» за мировым трофеем. Туры лиги записаны для примера; итог финала решает твоя игра.</p>'+
  '<p class="muted">Матч, монеты и покупки здесь не меняют основное сохранение.</p>'+
  (past?worldCard(l)+(path?'<p>Победа открыла путь к покупке второго клуба.</p>'+btn('trialWorldClubs','Посмотреть клубы','primary'):
   past.won?'<p>Второй клуб уже в управлении.</p>'+btn('clubNetwork','Открыть управление клубами','quiet'):
   '<p>Поражение не открывает покупку второго клуба. Дальнейшую роль в «Атлетик Рэй» можно выбрать ниже.</p>')+
   btn('restartWorldTrial','Переиграть с 0:0','quiet'):worldCard(l))+'</section>';
}
function worldArmbandCard(){
 const q=WorldFinal.captainLegacy(s,Squad);if(!q)return '';
 const from=reportEscape(q.from.name);
 return '<details id="world-armband" class="form-details"'+(q.chosen?' open':'')+'><summary>Капитанская повязка после финала</summary>'+
  (q.chosen?'<p tabindex="-1" id="world-armband-result" role="status">'+(q.chosen.to.id===q.from.id?from+' сохранил повязку.':from+' передал повязку игроку «'+reportEscape(q.chosen.to.name)+'».')+'</p>':
  '<p>В финале команду вывел '+from+'. Оставь его капитаном, если он в старте, или назови преемника. В перерыве именно капитан может приободрить команду.</p>'+
  (q.choices.length?'<ul class="world-armband-list">'+q.choices.map(p=>'<li>'+btn('worldArmband:'+p.id,reportEscape(p.name)+(p.id===q.from.id?' · сохранить повязку':''),'quiet')+
   '<small>Мотивация +'+p.mot+' · стресс −'+p.stress+'</small></li>').join('')+'</ul>':'<p class="muted">Выбор снова доступен, когда нет незаконченного матча и собран стартовый состав.</p>'))+'</details>';
}
function worldYardLegacyCard(){
 const q=Academy.yardProspectOffer(s);
 if(!q)return '';
 const d=Academy.yardDebut(s);
 if(d){
  const r=d.linked&&MatchReport.find(s,d.linked.id),valid=r?.timLink?.event===d.linked?.event;
  return '<section class="panel" aria-label="Возвращение Тима"><h2>Тим Орлов: из соперников в партнёры</h2>'+
   (d.first?'<p>Дебют '+(d.first.start?'в стартовом составе':'со скамейки')+' · '+d.first.score.join(':')+'.</p>':'<p>Тим прошёл просмотр. Поставь его в состав или выпусти на замену в матче лиги.</p>')+
   (d.linked?'<p>Первый точный пас между вами: '+d.linked.minute+'′'+(d.linked.gain?' · сыгранность +'+d.linked.gain:'')+'.</p>'+
    (valid?btn('worldYardLegacy:pass','Посмотреть передачу','quiet'):''):'<p>Первый точный пас между вами улучшит сыгранность. Победа не обязательна.</p>'+btn('goteam','Открыть состав','quiet'))+'</section>';
 }
 return '<section class="panel" aria-label="Вернуться во двор"><h2>Вернуться во двор</h2><p>Тим Орлов играл против тебя в 2×2 ('+q.score.join(':')+'). Теперь можно помочь ему добраться до просмотра. Место в составе не обещано: надо решить хотя бы два эпизода из трёх.</p>'+
  (q.paid?btn('worldYardLegacy:trial','Открыть просмотр Тима','quiet'):
   '<button type="button" class="quiet" data-action="worldYardLegacy:fund"'+(q.eligible?'':' disabled')+'>Оплатить дорогу · '+q.cost+' ◈</button><p class="muted">После оплаты должно остаться хотя бы '+q.reserve+' ◈.</p>')+'</section>';
}
function worldPathCard(){
 const q=WorldFinal.path(s);if(!q)return '';
 const r=q.selected,done=r?.done;
 const chosen=r?(r.role==='player'?'Продолжать играть':r.role==='manager'?'Руководить составом':r.role==='coach'?'Стать играющим тренером':q.member?'Стать наставником: '+reportEscape(q.member.name):'Игрок больше не в составе. Выбери другого.'):'';
 const goal=r?.role==='manager'?(s.reserve?.some(x=>x.id===r.recruit?.id)?'Поставь новичка в стартовый состав и закончи матч лиги.':'Подпиши новичка из академии или на рынке. Если покупаешь, оставь в кассе хотя бы 450 ◈.') :r?.role==='coach'?'Выйди героем в старте матча лиги и смени план в перерыве. Если команда впереди, сохрани лидерство; иначе улучши разницу голов.':r?.role==='player'?'Забей героем в матче лиги. Награда: +1 к удару.':'Отдай героем точный пас подопечному в матче лиги. Награда для него: +1 к контролю мяча.';
 const choices=s.pendingMatch||done?'':'<div class="world-path-actions">'+btn('worldPath:player:P09','Продолжать играть','quiet')+btn('worldPath:manager:club','Руководить составом','quiet')+btn('worldPath:coach:P09','Играющий тренер','quiet')+
  q.youth.map(x=>btn('worldPath:mentor:'+x.id,'Наставник · '+reportEscape(x.name),'quiet')).join('')+'</div>';
 const manager=r?.role==='manager',signed=manager&&r?.recruit&&(done||s.reserve?.some(x=>x.id===r.recruit.id))?r.recruit:null;
 const routes=manager&&!done?'<div class="world-path-actions">'+(signed?btn('worldRecruit:team','Открыть состав','quiet'):btn('worldRecruit:academy','В академию','quiet')+btn('worldRecruit:market','На рынок','quiet'))+'</div>':'';
 const mp=WorldFinal.mentorTrack(s);
 const mentorNext=mp?'<div class="world-mentor-next"><b>Следующие два матча с '+reportEscape(mp.member.name)+'</b>'+
  (mp.kind?'<p>'+(mp.kind==='receive'?'Приём: герой отдаёт точный пас в ноги подопечному.':'Первый пас: подопечный отдаёт точный пас герою.')+' · '+mp.entries.length+'/2 матчей.</p>':'<p>Выбери, чему его учить дальше. Точные передачи должны быть в двух разных матчах лиги.</p>')+
  (mp.complete?'<p role="status">'+(mp.kind==='receive'?'Контроль мяча':'Пас')+' '+mp.receipt?.before+' → '+mp.receipt?.after+'</p>':
   !mp.entries.length&&!s.pendingMatch?'<div class="world-path-actions">'+btn('mentorMethod:receive','Приём мяча','quiet')+btn('mentorMethod:build','Первый пас','quiet')+'</div>':'')+'</div>':'';
 const cp=r?.role==='coach'&&(done??r.lastPlan);
 const coaching=cp&&Tactics.valid(cp.from)&&Tactics.valid(cp.to)&&Array.isArray(cp.half)&&Array.isArray(cp.score)?
   '<p role="status">'+(done?'Тренерская задача выполнена':'План испытан; задача пока не выполнена')+' · '+Tactics.read(cp.from).name+' → '+Tactics.read(cp.to).name+
   ' · перерыв '+cp.half.join(':')+' · итог '+cp.score.join(':')+'</p>':'';
 const evidence=manager&&done&&Array.isArray(done.score)?'<p role="status">Дебют в старте · '+reportEscape(signed?.name??'Новичок')+' · '+done.score.join(':')+' · контракт '+done.fee+' ◈</p>'+(MatchReport.managerReport(s,r)?btn('openManagerDebut','Протокол дебюта','quiet'):''):done&&Number.isSafeInteger(done.minute)&&Number.isFinite(done.before)&&Number.isFinite(done.after)?
  '<p role="status">Цель выполнена · '+done.minute+'′ · '+(done.skill==='shot'?'удар':'контроль мяча')+' '+done.before+' → '+done.after+'</p>':'';
 return '<section class="panel world-career-path" aria-labelledby="world-path-title"><h2 id="world-path-title" tabindex="-1">Кем быть после финала?</h2>'+
  '<p>Можно остаться игроком, взять под крыло молодого футболиста, стать играющим тренером или руководить составом. Состав, бюджет и твой прогресс не сбрасываются.</p>'+
  (r?'<p><b>'+chosen+'</b></p>'+(!done?'<p>'+goal+'</p>':''):'')+(signed&&!done?'<p>Новичок: '+reportEscape(signed.name)+' · контракт '+signed.fee+' ◈</p>':'')+evidence+coaching+mentorNext+routes+choices+worldArmbandCard()+'</section>';
}
function fixtureWeather(f){return '<p class="muted">Прогноз: '+F.weather[f.weather].icon+' '+cap(f.weather)+' · '+f.venue+'</p>'+weatherBriefing(f.weather);}
function fixtureFooting(f){
 const info=Tactical.fieldStepLabel({m:{surface:f.surface??f.arena,weather:f.weather}});
 return info?'<p class="fixture-field-step"><b>'+info+' из-за поля и погоды.</b> Сравнение с сухим натуральным газоном, без учёта игрока.</p>':'';
}
function weatherBriefing(w){
 const notes={
  'гроза':'Навесы менее точны. Судья может остановить матч между ходами.',
  'дождь':F.weather['дождь'].tip,
  'снег':F.weather['снег'].tip,
  'жара':'Действия расходуют больше энергии. Следи за запасом перед рывком.',
  'туман':'Дальние пасы и удары менее точны; ищи ближнего партнёра.',
  'ветер':'Длинные передачи и навесы чувствительнее к ветру, чем короткие пасы.'
 };
 return Object.hasOwn(notes,w)?'<p class="fixture-weather-guide"><b>Что меняет погода:</b> '+notes[w]+'</p>':'';
}
// Read the same venue identity used by the actual match, not the opponent's badge.
function leagueVenueContext(f,storyCity=false){
 if(!f)return null;
 return {storyCity,fixture:f.key,stadium:Stadium.snapshot(s,f),arena:f.arena,venue:f.venue,weather:f.weather,surface:f.surface??f.arena,fixturePlace:f.place,opponentName:f.opponent?.name};
}
function leagueVenuePreview(f){
 const match=leagueVenueContext(f,Story.roadStage(s)==='city-debut'),key=TurnView.paintedFieldKey?.(match,Presentation.read(s));
 const src=key&&window.RisingYardArt?.[key];
 if(!src)return '';
 const alt=key==='lisbon-harbor-overhead'?'Красный мост, крыши Лиссабона и маяк вокруг футбольного поля':key==='north-port-overhead'?'Маяк, море и синие трибуны за футбольным полем':key==='district-garden-snow'?'Заснеженные деревья и светящиеся фонари вокруг поля':key==='district-garden-overhead'?'Фонари, деревья и беседка вокруг поля':'Трибуны домашней «Авроры» вокруг поля';
 return '<figure class="fixture-venue-preview" data-venue-preview="'+key+'"><img src="'+reportEscape(src)+'" alt="'+alt+'" width="1240" height="698" loading="lazy" decoding="async"><figcaption>'+reportEscape(f.venue)+'</figcaption></figure>';
}
function officialRivalTactic(opponent){return Tactics.rivalKey(opponent?.style||'Контратаки');}
function leagueRivalPreview(f){
 const prefs=Presentation.read(s);
 if(!f||prefs.lite||prefs.contrast||f.home!=='sora'||f.away!=='ray'||f.opponent?.name!=='Сора Сити'||
  f.venue!=='Сад фонарей'||f.arena!=='garden'||!/^L[1-9]\d*-R(?:[1-9]|1[0-4])$/.test(f.key??''))return '';
 const src=window.RisingYardArt?.['sora-match-briefing'];
 if(!src)return '';
 return '<figure class="fixture-venue-preview" data-league-rival="sora"><img src="'+reportEscape(src)+'" alt="Два полевых игрока «Сора Сити» в бирюзовой форме и вратарь с бордовыми перчатками у бровки" width="1056" height="594" loading="lazy" decoding="async"><figcaption>«Сора Сити» перед игрой. Погода на иллюстрации не является прогнозом.</figcaption></figure>';
}
function intlSponsorTactic(f){const base=officialRivalTactic(f.opponent);return Tactics.rivals[League.intlSponsorOffer(s,f)?.public?(base==='high'?'block':'high'):base];}
function intlSponsorCard(f){
 const q=League.intlSponsorOffer(s,f);
 if(!q)return '';
 const base=officialRivalTactic(f.opponent),rival=Tactics.rivals[base==='high'?'block':'high'];
 const blocked=MatchSave.read(s)?' disabled':'';
 return '<section class="form-details" aria-label="Решение перед первым международным выездом"><h3>Первый выезд · '+reportEscape(q.place)+'</h3>'+
  '<p>Спонсор хочет открытую разминку. Если согласиться, тренер соперника увидит настрой команды и сменит план на «'+rival.name+'». За ничью или победу клуб получит '+q.coins+' ◈; за поражение не заплатят.</p>'+
  '<div class="actions" role="group" aria-label="Формат разминки"><button type="button" data-action="intlSponsor:closed" aria-pressed="'+!q.public+'"'+blocked+'>Закрытая разминка</button>'+
  '<button type="button" data-action="intlSponsor:open" aria-pressed="'+q.public+'"'+blocked+'>Открыть разминку для спонсора</button></div>'+
  (!yardPreview?'<p><a class="quiet" href="?intro=1&amp;scene=international-away">Сначала попробовать без сохранения</a></p>':'')+
  '<p class="muted" role="status">'+(q.public?'На этом матче соперник сыграет так: '+rival.tip:'Плана соперника не меняем; контракта нет.')+'</p></section>';
}
function intlSponsorResult(l){
 const q=League.intlSponsorReceipt(l);
 if(!q||l.results.length>3)return '';
  const section=MatchReport.leagueReport(s,l,l.results[q.index]);
 const shortcut=MatchReport.intlSponsorDetail(section)&&section.id===q.matchId?' '+btn('openCalendarReport:'+q.index,'Протокол выезда','quiet'):'';
 return '<p class="road-choice-receipt" data-intl-sponsor-result><b>'+reportEscape(q.place)+' · '+q.score.join(':')+'</b> · '+(q.earned?'Спонсор заплатил '+q.earned+' ◈.':'Спонсор не заплатил: матч проигран.')+shortcut+'</p>';
}
function intlCampCard(f,l){
 const q=League.intlCampOffer(s,f),done=League.intlCampReceipt(l);
 if(!q){
  if(!done||l.results.length!==done.index+1)return '';
  const count=done.players.filter(x=>x.gain>0).length;
  return '<p class="road-choice-receipt" data-intl-camp-result><b>'+reportEscape(done.place)+'</b> · '+League.intlCampPlans[done.plan].title+' · '+count+' игроков получили прибавку к старту · '+done.cost+' ◈.</p>';
 }
 const blocked=!!MatchSave.read(s)||s.coins<q.cost;
 return '<section class="form-details" aria-label="Сбор перед вторым международным выездом"><h3>Совет от хозяев · '+reportEscape(q.from)+'</h3>'+
  '<p>После первого выезда тренер хозяев предложил контакт местной академии. Перед поездкой в '+reportEscape(q.to)+' можно провести один короткий сбор. Только на этот матч.</p>'+
  (q.selected?'<p role="status">Оплачено: '+League.intlCampPlans[q.selected].title+' · '+q.cost+' ◈.</p>':
   '<div class="actions">'+Object.entries(League.intlCampPlans).map(([id,p])=>'<button type="button" class="quiet" data-action="intlCamp:'+id+'"'+(blocked?' disabled':'')+'>'+
    p.title+' · '+q.cost+' ◈ <small>'+(id==='defence'?'До +6 концентрации':'До +6 уверенности')+' игрокам в старте</small></button>').join('')+'</div>'+
   '<p class="muted">'+(s.coins<q.cost?'Не хватает монет клуба. ':'Монеты списываются при выборе. ')+'Можно играть без сбора.</p>')+'</section>';
}
function cityAfterCard(f){
 const q=Story.cityAfterMoment(s,f?.key);if(!q||MatchSave.read(s))return '';
 const tips={partner:'До +6 концентрации товарищу, −4 энергии герою. Оба должны выйти в старте.',rest:'До +6 энергии герою, если он в старте.'};
 return '<section class="panel" aria-label="Разговор после первого городского тура"><h3>После первого городского тура</h3><p><b>'+reportEscape(q.name)+'</b>: '+reportEscape(q.line)+'</p>'+
  '<div class="actions">'+Object.entries(q.options).map(([id,x])=>'<button type="button" class="quiet" data-action="cityAfter:'+id+'" aria-pressed="'+(q.pick===id)+'">'+x.label+' <small>'+tips[id]+'</small></button>').join('')+
  '</div><p role="status">'+(q.pick?'План сохранён на следующий тур.':'Можно ничего не выбирать.')+'</p></section>';
}
function firstAwayCard(f){
 const q=Story.awayPrep(s,f?.key);if(!q)return '';
 const context=Story.awayPrepContext(s,f.key);
 const pending=!!MatchSave.read(s);
 const hero=pending?null:Squad.matchPlan(s,s.formation,true)?.slots.find(slot=>slot.p?.id==='P09')?.p;
 const number=x=>Number(x.toFixed(2)).toLocaleString('ru-RU');
 const preview=id=>{const p=Story.awayPrepImpact(hero,id);return p?
  ' <small>Силы '+number(p.energy)+' · концентрация '+number(p.focus)+'</small>':'';};
 return '<section class="form-details first-away"><h3>'+(context.kind==='double'?'Следующий выезд':context.kind==='city-first'?'Первый выезд из Заречья':'Первый выезд')+' · что делать в дороге?</h3>'+
 (context.kind==='double'?'<p class="muted">'+'Прошлый выезд: '+reportEscape(context.previous.venue)+' · Следующий: '+reportEscape(f.venue)+'</p>':'')+
 '<p class="muted">Влияет только на этот матч и только если герой в стартовом составе.</p>'+
 '<div class="actions" role="group" aria-label="Подготовка к выезду">'+Object.entries(Story.awayPrepPlans).map(([id,x])=>
 '<button type="button" data-action="awayPrep:'+id+'" aria-pressed="'+(q===id)+'"'+(pending?' disabled':'')+'>'+x.label+preview(id)+'</button>').join('')+'</div>'+
 '<p class="muted" aria-live="polite">'+(!pending&&!hero?'Герой не в стартовом составе: подготовка его показатели не изменит. ':'')+Story.awayPrepPlans[q].note+'</p></section>';
}
function leagueSeasonReview(row,verdict){
 const labels={up:'Место в первой двойке даёт повышение.',down:'Место в последней двойке означает вылет.',champion:'Первое место в высшей лиге приносит чемпионство.',stay:'Команда остаётся в этом дивизионе.'};
 if(!row||!verdict||row.rank!==verdict.rank||!Object.hasOwn(labels,verdict.movement)||
  !['pts','w','d','l','gf','ga'].every(key=>Number.isSafeInteger(row[key])&&row[key]>=0))return '';
 const groups=[['Очки',row.pts],['Победы / ничьи / поражения',[row.w,row.d,row.l].join(' / ')],['Забито / пропущено',row.gf+' / '+row.ga]];
 return '<p class="season-verdict-reason">'+labels[verdict.movement]+'</p><dl class="season-review-stats" aria-label="Как команда сыграла сезон">'+
  groups.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
function leagueTableStakes(table,division,total,top){
 const us=table.find(x=>x.id==='ray');
 if(!us||!Number.isInteger(total)||!Number.isInteger(division)||!Number.isInteger(top)||division<0||division>top||
  us.p<=0||us.p>=total||!Number.isSafeInteger(us.pts)||!Number.isInteger(us.rank))return '';
 const at=rank=>table.find(x=>x.rank===rank&&x.id!=='ray');
 const boundary=(title,row,inside)=>{
  if(!row||!Number.isSafeInteger(row.pts)||typeof row.name!=='string')return '';
  const gap=us.pts-row.pts,mark=gap===0?'равно очков':(gap>0?'на '+gap+' очк. впереди':'на '+(-gap)+' очк. позади');
  return '<li><b>'+title+': '+inside+'</b><span>'+mark+' относительно «'+reportEscape(row.name)+'» ('+row.rank+'-е место)</span></li>';
 };
 const up=division<top?boundary('Повышение',at(us.rank<=2?3:2),us.rank<=2?'в зоне':'вне зоны'):'';
 const down=division>0?boundary('Вылет',at(us.rank>=7?6:7),us.rank>=7?'в зоне':'вне зоны'):'';
 return up||down?'<section class="league-table-stakes" aria-label="Что решает таблица сейчас"><ul>'+up+down+'</ul><small>Осталось туров: '+(total-us.p)+' · Положение на сейчас, не прогноз.</small></section>':'';
}
function leagueSponsorPreview(){
 if(!citySponsorPreview)return '';
 if(!Story.careerProgression(s)?.cityAccess)return '<p role="status">Не удалось открыть пробный договор. Карьера не изменена.</p>';
 return '<section class="panel" aria-label="Пробный договор"><b>Пробный спонсорский матч</b><p>Команда уже прошла городской просмотр в примере. Выбери условие «Лавки у двора» и сыграй домашний матч с 0:0. Премия относится только к пробному клубу.</p>'+
  (!MatchSave.read(s)&&s.league.results.length?btn('restartSponsorPreview','Сравнить другой договор','quiet'):'')+'</section>';
}
function leagueFestivalPreview(){
 if(!cityFestivalPreview)return '';
 if(!s.campaign?.cityFestival)return '<section class="panel"><p>Не удалось открыть пробное событие. Обычная карьера не изменена.</p></section>';
 return '<section class="panel" aria-label="Пробное событие"><b>Пробная «Неделя дворов»</b><p>Первый тур (1:1) уже записан для примера. Сыграй второй до финального свистка и забери 90 ◈. Это пробные монеты, обычная карьера не изменится.</p>'+
  (MatchSave.read(s)?'':btn('restartFestivalPreview','Начать пробный тур заново','quiet'))+'</section>';
}
function leagueIntlTrial(){
 if(!intlAwayTrial)return '';
 const progress=intlTrialResults.size>0;
 return '<section class="panel" aria-label="Пробный международный выезд"><h2 id="intl-trial-title" tabindex="-1">Первый выезд за границу</h2>'+
  '<p>Заречье осталось позади. Спонсор предлагает деньги за открытую разминку, но соперник увидит, как вы готовитесь. Выбери условия и сыграй матч с 0:0.</p>'+
  '<p class="muted">Предыдущие туры добавлены для примера. Пробные матчи и монеты не меняют твою карьеру.</p>'+
  (progress?'<ul data-intl-trial-results>'+['closed','open'].flatMap(id=>{
   const r=intlTrialResults.get(id);if(!r)return [];
   return ['<li><b>'+(id==='open'?'Открытая':'Закрытая')+' разминка</b> · '+r.score.join(':')+
    ' · '+reportEscape(Tactics.rivals[r.plan].name)+' · '+(id==='open'?'Спонсор: '+r.earned+' ◈':'Без контракта')+'</li>'];
  }).join('')+'</ul>':'')+
  (progress&&!MatchSave.read(s)?btn('restartIntlTrial','Сыграть тот же матч с другим решением','quiet'):'')+'</section>';
}
function leagueAwayTrial(){
 if(!awayTrial)return '';
 const r=s.league.results[3],report=MatchReport.leagueReport(s,s.league,r);
 return '<section class="panel" aria-label="Пробный выезд"><b>Пробный выезд · один матч, три способа подготовки</b>'+
  '<p>Первые три тура записаны для примера. Сравни отдых и разбор соперника на одном поле. Обычная карьера не изменится.</p>'+
  (report?btn('openCalendarReport:3','Протокол пробного выезда','quiet'):'')+
  (MatchSave.read(s)?'':btn('restartAwayTrial','Начать с той же позиции','quiet'))+'</section>';
}
function leagueRebuildPreview(){
 if(!rebuildPreview)return '';
 const active=!!MatchSave.read(s);
 return '<section class="panel rebuild-demo" aria-label="Пробный сезон"><b>Пробный сезон · решение после вылета</b><p>Сезон со стартовыми результатами для примера. Выбери план, начни следующий сезон и сыграй первый матч. Твоя карьера не изменится.</p>'+
  (active?'':btn('restartRebuildPreview','Вернуться к выбору и сравнить','quiet'))+'</section>';
}
function leagueRebuildCard(l){
 const q=League.rebuildOffer(s,l);if(!q)return '';
 const city=q.reason==='city';
 const title=city?'Как начать снова после трудного сезона?':'Как собраться после вылета?';
 return '<section class="form-details" aria-label="'+title+'"><h3>'+title+'</h3>'+
  '<p>'+(city?'Команда остаётся в городской лиге.':'Новый сезон начнётся уровнем ниже.')+' Сейчас '+q.balance+' ◈. Решение применяется один раз при старте сезона.</p>'+
  '<div class="actions" role="group" aria-label="План восстановления">'+Object.entries(q.options).map(([id,p])=>
   '<button type="button" data-action="leagueRebuild:'+id+'" aria-pressed="'+(q.selected===id)+'"'+(q.balance<p.cost?' disabled':'')+'>'+p.title+' · '+(p.cost?p.cost+' ◈':'бесплатно')+'</button>').join('')+
  '<button type="button" data-action="leagueRebuild:none" aria-pressed="'+!q.selected+'">Без подготовки</button></div>'+
  (q.selected?'<p role="status">'+q.options[q.selected].note+(q.options[q.selected].cost?' После оплаты: '+(q.balance-q.options[q.selected].cost)+' ◈.':' Списаний не будет.')+'</p>':'')+'</section>';
}
function leagueRebuildReceipt(l){
 const q=League.rebuildReceipt(s,l);if(!q||l.results.length>=2)return '';
 const amount=q.changes.reduce((n,x)=>n+x.delta,0);
 return '<p class="road-choice-receipt" data-league-rebuild><b>'+(q.reason==='city'?'После городского сезона: ':'После вылета: ')+q.plan.title+'.</b> '+(q.cost?'В кассе −'+q.cost+' ◈. ':'Без расходов. ')+
  (amount?'Игроков с улучшением: '+q.changes.length+' · '+(q.plan.stat==='bond'?'связь с командой':'мотивация')+' выросла.':'Показатели уже на пределе.')+'</p>';
}
function citySponsorCard(f){
 const q=Story.citySponsorOffer(s,f);
 if(!q)return '';
 const options=Story.citySponsorPlans;
 if(q.receipt){
  const r=q.receipt;
  const exact=Story.citySponsorReport(s,MatchReport.find(s,r.match));
  return '<section class="panel" aria-label="Спонсор двора"><h2>Лавка у двора</h2><p>«'+options[q.plan].label+'» · '+r.score.join(':')+
   (q.plan==='team'?' · точных адресатов: '+r.count:'')+' · '+(r.earned?'получено '+r.earned+' ◈':'условие не выполнено, без выплаты')+'.</p>'+(exact?btn('citySponsorReport:'+reportEscape(r.match),'Протокол договора','quiet'):'')+'</section>';
 }
 return '<section class="panel" aria-label="Спонсор двора"><h2>Лавка у двора</h2><p>Один договор на ближайший домашний тур. Без взноса.</p><div class="city-arrival-stops">'+
  Object.entries(options).map(([id,x])=>'<div><button type="button" class="quiet" data-action="citySponsor:'+id+'" aria-pressed="'+(q.plan===id)+'">'+x.label+' · '+x.coins+' ◈</button><small>'+x.rule+'</small></div>').join('')+
  (q.plan?btn('citySponsor:none','Отказаться до матча','quiet'):'')+'</div></section>';
}
function seasonDealPanel(){
 const q=League.seasonDealOffer(s);if(!q)return '';
 const progress=q.progress;
 return '<section class="panel" aria-label="Спонсор сезона"><h2>Спонсор сезона</h2><p>Один договор без взноса. Учитываются первые два официальных тура, дома и на выезде.</p>'+
 (q.locked?(progress?'<p role="status"><b>'+progress.name+': '+progress.value+' / '+progress.target+'</b> · сыграно '+progress.played+' / 2'+
   (progress.closed?' · '+(progress.earned?'Выплачено '+progress.earned+' ◈':'Без выплаты'):'')+'</p>':''):
  '<div class="actions">'+Object.entries(q.options).map(([id,x])=>'<button data-action="seasonDeal:'+id+'" aria-pressed="'+(progress?.id===id)+'">'+x.name+' · '+x.reward+' ◈</button>').join('')+
   (progress?btn('seasonDeal:none','Отказаться','quiet'):'')+'</div>')+'</section>';
}
function leaguePage(){const l=League.ensure(s),stage=League.division(l.level),f=League.next(s),can=League.available(s),table=League.standings(l),ours=table.find(x=>x.id==='ray'),dayType=s.day%2===0?'восстановиться в городе':'завершить тренировку в академии';
const verdict=League.outcome(l),nextStage=verdict&&League.division(verdict.to);
const result=verdict?'<div class="season-summary">'+YardPrologue.seasonClose(l.number,verdict.movement,movementText[verdict.movement],Presentation.read(s).reduce)+'<p>'+ours.rank+'-е место · награда <b>'+l.award+' ◈</b></p>'+leagueSeasonReview(ours,verdict)+'<p>Следующий сезон: <b>'+nextStage.name+'</b>. Состав сохраняется.</p>'+leagueRebuildCard(l)+(worldFinalTrial?'':worldCard(l))+(WorldFinal.next(s)?'':btn('rollSeason','Начать сезон '+(l.number+1),'primary'))+'</div>':'';
const ladder='<div class="league-ladder" aria-label="Ступени карьеры">'+League.ladder.map(x=>'<div class="league-step '+(x.level===l.level?'here':'')+'"'+(x.level===l.level?' aria-current="step"':'')+'><span>'+ (x.level===l.level?'Текущая лига':x.level<l.level?'Нижняя лига':x.level===l.level+1?'Следующая ступень':'Высшая ступень')+'</span><b>'+x.name+'</b></div>').join('')+'</div>';
const zone=t=>t.rank<=2&&l.level<3?'Повышение':t.rank>=7&&l.level>0?'Вылет':'';
const fbox=f?'<div class="fixture-card"><div class="eyebrow">'+(can?'Матч доступен':'Подготовка')+' · тур '+f.round+' из 14</div><h2>'+f.opponent.name+'</h2><p class="fixture-brief">'+(f.place??(f.home==='ray'?'Дома':'В гостях'))+' · день '+f.day+' · '+F.weather[f.weather].icon+' '+cap(f.weather)+'</p><div class="actions fixture-actions">'+(can?(Squad.matchPlan(s,s.formation,true)?btn('leagueMatch','Играть матч лиги','primary'):''):btn('advance','Следующий день','primary'))+btn('goteam','Состав','quiet')+'</div>'+
 '<details class="form-details fixture-details"><summary>Условия матча и тактика</summary><p class="muted">'+f.venue+' · '+Stadium.lightProfile({kickoffLight:Stadium.fixtureLight(f)}).label+' · '+F.surface(Stadium.homeTurf(s,f)).name+' · '+F.forecastSeason(f.day)+'</p>'+leagueVenuePreview(f)+weatherBriefing(f.weather)+fixtureFooting({...f,surface:Stadium.homeTurf(s,f)})+'<p>Тактика соперника: <b>'+intlSponsorTactic(f).name+'</b>. '+intlSponsorTactic(f).tip+'</p>'+leagueRivalPreview(f)+'</details>'+firstAwayCard(f)+intlSponsorCard(f)+
 (can?leagueLineupPreview()+'<p class="rehearsal">Тур засчитывается только после финального свистка.</p>':'<p class="rehearsal">'+(l.mission.day===s.day?'План дня выполнен.':'План дня: '+dayType+' · награда 50 ◈.')+'</p>')+'</div>':result;
const played=l.results.length,total=League.rounds(l).length;
const progress='<div class="season-progress"><label for="season-progress">Сыграно туров: '+played+' из '+total+'</label><progress id="season-progress" value="'+played+'" max="'+total+'"></progress></div>';
root.innerHTML='<div class="subhead"><div class="eyebrow">Карьера клуба · Сезон '+l.number+'</div><h1>'+stage.name+'</h1></div>'+cityChallengeIntro()+worldFinalTrialCard(l)+leagueIntlTrial()+leagueAwayTrial()+leagueRebuildPreview()+leagueFestivalPreview()+leagueSponsorPreview()+cityAfterCard(f)+seasonDealPanel()+nationalAfterCard(f)+seasonNav(false)+'<div class="season-grid"><div class="vstack">'+(!MatchSave.read(s)?(citySponsorPreview?'':cityFestivalCard())+citySponsorCard(f):'')+'<section class="panel season-fixture">'+leagueRebuildReceipt(l)+intlSponsorResult(l)+intlCampCard(f,l)+(Stadium.guestSeason(s)?'<p class="road-choice-receipt" data-city-guest-season>Гостевой сезон: клуб получает половину выручки с домашних матчей лиги. Матчевые премии и очки обычные.</p>':'')+fbox+guestGraduation(f)+guestGateLine(Stadium.guestGateForecast(s,f),'forecast')+'</section>'+worldPathCard()+worldYardLegacyCard()+'<section class="panel"><h2>Турнирная таблица</h2>'+progress+leagueTableStakes(table,l.level,total,League.ladder.length-1)+'<table class="standings"><thead><tr><th scope="col">№</th><th scope="col">Клуб</th><th scope="col" title="Матчи">И</th><th scope="col" title="Победы">В</th><th scope="col" title="Ничьи">Н</th><th scope="col" title="Поражения">П</th><th scope="col" title="Разница голов">РГ</th><th scope="col" title="Очки">О</th></tr></thead><tbody>'+table.map(x=>'<tr class="'+(x.id==='ray'?'us':'')+'"><th scope="row">'+(x.p?x.rank:'·')+'</th><td>'+x.name+(x.p&&zone(x)?' <span class="league-zone">'+zone(x)+'</span>':'')+'</td><td>'+x.p+'</td><td>'+x.w+'</td><td>'+x.d+'</td><td>'+x.l+'</td><td>'+((x.gd>0?'+':'')+x.gd)+'</td><td class="pts">'+x.pts+'</td></tr>').join('')+'</tbody></table><p class="form-guide">Победа 3 · ничья 1 · поражение 0. Два первых поднимаются, два последних вылетают, если есть соседняя лига. При равенстве: разница голов, забитые мячи, личные встречи.</p><details class="form-details"><summary>Ступени карьеры</summary>'+ladder+'</details></section></div><section class="panel"><h2>Календарь</h2>'+([1,2].includes(l.calendarPattern)?'<p class="muted">Не больше двух туров подряд дома или на выезде. Во втором круге меняется хозяин поля.</p>':'')+'<div class="calendar">'+League.rounds(l).map((_,i)=>{const a=League.fixture(l,i),r=l.results[i],g=r?.matches[0],rep=MatchReport.leagueReport(s,l,r);return '<details class="'+(f?.index===i?'next-fixture':'')+'"'+(f?.index===i||rep?.id===calendarReportId&&rep?' open':'')+'><summary><span class="calendar-fixture"><b>'+a.round+'.</b> '+a.opponent.name+'</span><span class="calendar-score">'+(g?g.goalsHome+':'+g.goalsAway:'день '+a.day)+'</span></summary><div class="calendar-extra">'+(a.home==='ray'?'Дома':'В гостях')+' · '+a.venue+(a.place?' · '+a.place:'')+' · '+(r?(F.weather[r.weather]?cap(r.weather):'Погода не записана'):'Прогноз: '+cap(a.weather)+' ('+F.forecastSeason(a.day)+')')+(r?'<ul>'+r.matches.map(z=>'<li>'+League.club(z.home).name+' '+z.goalsHome+':'+z.goalsAway+' '+League.club(z.away).name+'</li>').join('')+'</ul>':'')+(rep?btn('openCalendarReport:'+i,'Протокол тура','quiet'):'')+'</div></details>'}).join('')+'</div>'+'</section></div>'+clubBudget()+trophyCabinet()+networkTeaser()+seasonArchive()}
function leagueRecoveryDay(){
 if(!League.available(s)||WorldFinal.available(s)||Squad.matchPlan(s,s.formation,true))return null;
 const eligible=Squad.pool(s).filter(p=>!Squad.suspension(s,p.id));
 if(eligible.length<11)return null;
 return eligible.map(p=>Math.max(F.inRehab(p,s.day)?p.injuryUntil:s.day,p.networkPlayedDay===s.day?s.day+1:s.day)).sort((a,b)=>a-b)[10];
}
function lineupWeather(p,w){
 const q=F.weatherPreview(p,w);
 if(q.disposition==='neutral')return '';
 const rule=q.disposition==='preferred'?'Любит эту погоду':'Не любит эту погоду';
 return '<small class="lineup-weather">'+rule+(q.changes.length?' · '+q.changes.map(x=>x.label+' '+(x.delta>0?'+':'−')+fmt(Math.abs(x.delta))).join(' · '):'')+'</small>';
}
function leagueLineupPreview(w=League.next(s)?.weather??s.weather){
 const plan=Squad.matchPlan(s,s.formation,true);
 if(!plan){
  const day=leagueRecoveryDay();
  return '<p class="ban-status" role="status">Нет 11 доступных игроков. '+(day?'Если состав не изменится, к дню '+day+' вернутся достаточно игроков. Тур останется в календаре.':'Проверь дисквалификации и пополни состав через академию или трансферы.')+'</p>'+
   '<div class="row">'+btn('goteam','Проверить состав','quiet')+(day?btn('advance','Дождаться следующего дня','primary'):'')+'</div>';
 }
 const wanted=Squad.shape(s),view=Squad.lineupReadiness(plan,wanted,w);
 const map='<div class="lineup-map" role="img" aria-label="Расстановка стартовых 11 игроков. Имена и состояние в списке ниже."><span class="lineup-map-goal" aria-hidden="true"></span>'+
 view.map(({role,x,y,number,tone,changed})=>'<span class="lineup-token" aria-hidden="true" data-tone="'+tone+'" style="--lineup-x:'+(12+x*1.48)+'%;--lineup-y:'+(8+y/68*84)+'%">'+number+(changed?'<i>↔</i>':'')+'</span>').join('')+'</div>';
 const changes=plan.slots.flatMap((slot,i)=>slot.id===wanted[i].id?[]:[{from:wanted[i].p,to:slot.p,role:slot.role}]);
 return '<details class="form-details lineup-preview"><summary>Кто выйдет на поле · 11 игроков'+(changes.length?' · замен: '+changes.length:'')+'</summary>'+
 (changes.length?'<ul>'+changes.map(({from,to,role})=>'<li>'+reportEscape(from.name)+' → <b>'+reportEscape(to.name)+'</b> · '+(F.inRehab(from,s.day)?'травма':'дисквалификация')+(to.role!==role?' · не родная позиция':'')+'</li>').join('')+'</ul>':'<p>Выйдет выбранный стартовый состав.</p>')+
 map+'<p class="muted">Обводка: зелёная — кураж, янтарная — риск. ↔ — вынужденная замена. Условия рассчитаны для погоды матча.</p><ol class="lineup-state-list">'+view.map((item,i)=>{
 const comparison=item.states.some(q=>q.id==='exhausted')?Squad.recoveryReplacement(s,i,w):null;
 return '<li><b>№'+item.number+'</b> '+rk[item.role]+' · '+reportEscape(item.name)+' <small>· энергия '+item.energy+'%</small>'+
  (item.states.length?'<small class="lineup-state-label" data-tone="'+item.tone+'">'+item.states.map(q=>q.label).join(' · ')+'</small>':'')+lineupWeather(plan.slots[i].p,w)+
  (comparison?btn('lineupRest:'+i,'Сравнить: '+reportEscape(comparison.in.name),'quiet lineup-rest')+
   '<small>Запасной: энергия '+fmt(comparison.in.energy)+'% · рейтинг на эту погоду '+fmt(F.profileRating(comparison.in,w))+'</small>':'')+'</li>';
 }).join('')+'</ol></details>';
}
let worldCareerPage=0,seasonBookPage=0,seasonBookHighlight=null,calendarReportId=null,cityRoleReportId=null,nationalDebutReportId=null;
function olderSeasonArchive(){
 const a=League.archivePage(s,seasonBookPage);
 if(!a.count)return '';
 const places={up:'Повышение',down:'Вылет',stay:'Остались в лиге',champion:'Чемпион'};
 return '<section class="season-older"><h3 id="season-older-title" tabindex="-1">Более ранние сезоны</h3><p class="muted">Восемь последних хранят таблицу и счёт по турам. Здесь только краткие итоги из сохранения.</p><div class="row archive-search"><label for="older-season-number">Номер сезона</label><input id="older-season-number" type="number" inputmode="numeric" min="1" step="1">'+btn('seasonBookFind','Найти сезон','quiet')+'</div><ul class="season-compact-list">'+a.rows.map(x=>'<li'+(x.number===seasonBookHighlight?' class="season-found"':'')+'><b>Сезон '+x.number+'</b><span>'+League.division(x.level).name+' · '+x.rank+'-е место · '+places[x.movement]+(Number.isInteger(x.pts)?' · очки: '+x.pts:'')+' · '+x.award+' ◈</span></li>').join('')+'</ul><div class="row archive-pager" aria-label="Страницы архива">'+(a.page>0?btn('seasonBook:'+(a.page-1),'« Новее','quiet'):'')+'<span role="status">'+(a.page+1)+' / '+a.total+'</span>'+(a.page+1<a.total?btn('seasonBook:'+(a.page+1),'Старше »','quiet'):'')+'</div></section>';
}
function guestGraduation(f){
 const q=Stadium.afterGuest(s);if(!q)return '';
 const forecast=Stadium.fullGateForecast(s,f);
 return '<p class="road-choice-receipt" data-guest-graduation><b>Гостевой сезон завершён.</b> В новом сезоне вся домашняя выручка остаётся клубу.'+
  (forecast?' Если сыграть предстоящий домашний тур с текущей трибуной: '+forecast.coins+' ◈.':f?.away==='ray'?' За выезд домашняя выручка не начисляется.':'')+'</p>';
}
function guestFullGateLine(r){
 const x=Stadium.fullGateReceipt(s,r);
 return x?'<p class="road-choice-receipt" data-full-gate-receipt><b>Домашняя выручка после гостевого сезона</b><br>Клуб получил '+x.coins+' ◈ полностью.</p>':'';
}
function guestGateLine(q,mode){
 if(!q)return '';
 const total=mode==='total';
 return '<p class="road-choice-receipt" data-guest-gates="'+mode+'"><b>'+(total?'Выручка гостевого сезона · матчей: '+q.count+'':'Домашняя выручка · гостевой сезон')+
  '</b><br>'+(mode==='forecast'?'При текущем стадионе клубу полагается ':'Клуб получил ')+q.coins+' ◈ из '+q.gross+
  ' ◈. Остальное остаётся организаторам.</p>';
}
function seasonArchive(){
 const seasons=s.leagueHistory??[];
 if(!seasons.length)return '';
 const places={up:'Повышение',down:'Вылет',stay:'Остались в лиге',champion:'Чемпион'};
 return '<section class="panel season-archive"><h2>Архив сезонов</h2>'+seasons.map(x=>
  '<details class="form-details"><summary>Сезон '+x.number+' · '+League.division(x.level).name+' · место '+x.rank+'</summary>'+
  '<p>'+places[x.movement]+' · награда '+x.award+' ◈.</p>'+(x.number===1?guestGateLine(Stadium.guestGateTotal(s),'total'):'')+
  (x.table?.length?'<table class="standings"><thead><tr><th>Место</th><th>Клуб</th><th>Очки</th></tr></thead><tbody>'+
    x.table.map(t=>'<tr'+(t.id==='ray'?' class="ours"':'')+'><td>'+t.rank+'</td><td>'+reportEscape(t.name)+'</td><td>'+t.pts+'</td></tr>').join('')+'</tbody></table>'+
    '<h3>Матчи Атлетика Рэй</h3><ol>'+x.fixtures.map(m=>'<li>Тур '+m.round+' · '+(m.home?'дома':'в гостях')+' · '+reportEscape(m.opponent)+' · <b>'+m.score.join(' : ')+'</b></li>').join('')+'</ol>':
    '<p class="muted">Для этого старого сезона сохранён итог, но нет таблицы и счёта по турам.</p>')+'</details>'
 ).join('')+olderSeasonArchive()+'</section>';
}
function clubBudget(){
 const rows=F.coinLedger(s),shown=rows.slice(0,20);
 const money=n=>(n<0?'−':n>0?'+':'')+Math.abs(n).toLocaleString('ru-RU');
 const flow=F.seasonCashflow(s),groups={match:'Матчи и награды',market:'Трансферы',base:'База и стадион',city:'Город',daily:'План дня',sponsor:'Спонсорские выплаты',rebuild:'Подготовка после вылета',district:'Кубок районов',equipment:'Экипировка',travel:'Выездные сборы',event:'Городские события',other:'Прочее'};
 const summary=flow.count?'<h3>Сезон '+flow.season+' · записано операций: '+flow.count+'</h3>'+
 '<p><b>Доходы:</b> '+money(flow.income)+' ◈ · <b>Расходы:</b> '+money(-flow.expense)+' ◈ · <b>Итог:</b> '+money(flow.net)+' ◈</p>'+
 '<details><summary>По категориям</summary><ul>'+Object.entries(groups).filter(([k])=>flow.categories[k]).map(([k,label])=>{
  const x=flow.categories[k];return '<li><b>'+label+'</b><span>'+money(x.income)+' / '+money(-x.expense)+' ◈</span></li>';
 }).join('')+'</ul></details>':'<p>В этом сезоне записанных операций пока нет.</p>';
 return '<section class="panel club-budget"><div class="row spread"><h2>Бюджет клуба</h2><span class="tag">'+s.coins.toLocaleString('ru-RU')+' ◈</span></div><p class="muted">Только игровые монеты. Сводка учитывает записи текущего сезона среди последних 80 операций, а не весь исторический оборот.</p>'+summary+
 (shown.length?'<details><summary>Последние операции · '+shown.length+'</summary><ol>'+shown.map(x=>'<li><b>'+reportEscape(x.label)+'</b><small>Сезон '+x.season+' · день '+x.day+'</small><span class="'+(x.delta<0?'skill-down':'skill-up')+'">'+money(x.delta)+' ◈</span><small>Осталось '+x.after.toLocaleString('ru-RU')+' ◈</small></li>').join('')+'</ol></details>':'<p>Новые начисления и расходы появятся здесь.</p>')+'</section>';
}
function worldCareerArchive(){
 const a=WorldFinal.history(s);
 if(!a.length)return '';
 const pages=Math.ceil(a.length/6),page=Math.min(worldCareerPage,pages-1);
 const roleNames={player:'Игрок',mentor:'Наставник',coach:'Играющий тренер',manager:'Руководитель'};
 const text=x=>x.role==='coach'?'смена плана: '+x.half.join(':')+' → '+x.score.join(':'):
  x.role==='manager'?'дебют новичка '+x.score.join(':')+' · контракт '+x.fee+' ◈':
  (x.role==='player'?'удар':'контроль мяча')+' '+x.before+' → '+x.after+' · '+x.minute+'′';
 return '<details id="world-career-archive" class="form-details"'+(page?' open':'')+'><summary>Решения после финалов · '+a.length+'</summary>'+
  '<p class="muted">История не меняется при выборе новой роли.</p><ol class="trophy-list">'+
  a.slice(page*6,page*6+6).map(x=>'<li><b>Финал сезона '+x.season+' · '+roleNames[x.role]+'</b><span>'+text(x)+'</span></li>').join('')+'</ol>'+
  (pages>1?'<div class="row archive-pager" aria-label="Страницы решений">'+(page?btn('worldHistoryPage:'+(page-1),'« Новее','quiet'):'')+
   '<span role="status">'+(page+1)+' / '+pages+'</span>'+(page+1<pages?btn('worldHistoryPage:'+(page+1),'Старше »','quiet'):'')+'</div>':'')+'</details>';
}
function trophyCabinet(){
 const worlds=s.worldFinals??[],won=worlds.filter(x=>x.won),league=s.leagueHistory??[];
 const medals=league.filter(x=>x.movement==='champion').length;
 const score=x=>x.score.join(' : ')+(x.penalties?' · по пенальти '+x.penalties.join(' : '):'');
 return '<section class="panel trophy-cabinet"><div class="row spread"><h2>Зал трофеев</h2><span class="tag">Мировые трофеи: '+won.length+'</span></div>'+
 (worlds.length?'<ol class="trophy-list">'+worlds.map(x=>'<li><b>Сезон '+x.season+' · '+(x.won?'Мировой трофей':'Поражение в финале')+'</b><span>Атлетик Рэй '+score(x)+' '+reportEscape(x.rival)+' · '+x.earned+' ◈</span></li>').join('')+'</ol>':'<p class="muted">Трофей выдаётся за победу в отдельном мировом финале, а не за первое место в таблице.</p>')+
 worldCareerArchive()+'<p class="muted">Победы в мировой лиге в архиве: '+medals+' · Кубки клуба: '+(s.cupTitles??0)+' · Турнир Мии: '+(s.communityCup?.status==='won'?'выигран':'трофея пока нет')+'.</p></section>';
}
function networkTeaser(){
 const path=ClubNetwork.purchasePath(s);
 const title=path.owned?'Управление двумя клубами':'Путь ко второму клубу';
 const threshold=path.owned?'Доходы, составы и календари у клубов раздельные.':
  'Минимум '+path.minimum+' ◈ в кошельке, включая резерв первого клуба '+path.reserve+' ◈.'+
  (path.shortfall>0?' Не хватает '+path.shortfall+' ◈.':'');
 if(!path.qualified&&!path.owned)return '<details class="panel trophy-cabinet"><summary>'+title+'</summary><p>Сначала выиграй отдельный мировой финал. Первое место в лиге само по себе не открывает покупку.</p><p>'+threshold+'</p></details>';
 return '<section class="panel trophy-cabinet"><h2>'+title+'</h2><p>'+threshold+'</p>'+btn('clubNetwork',path.owned?'Управление клубами':'Сравнить клубы','primary')+'</section>';
}
let networkOffer=null,networkSaleSelection=null,networkLoanSelection=null,networkArchiveQuery=null,networkRecallSelection=null;
function clubPortfolio(primary,affiliate,cash,budget,name){
 const fixture=(x,op)=>x?'<span>День '+reportEscape(x.day)+' · '+reportEscape(op)+'</span>':'<span>Все туры сыграны</span>';
 return '<section class="panel club-portfolio" aria-label="Мои клубы"><article><small>Первый клуб</small><h2>Атлетик Рэй</h2><strong>'+reportEscape(cash)+' ◈</strong>'+fixture(primary,primary?.opponent?.name)+btn('openLeague','К календарю','quiet')+
  '</article><article><small>Второй клуб</small><h2>'+reportEscape(name)+'</h2><strong>'+reportEscape(budget)+' ◈</strong>'+fixture(affiliate,affiliate?.op)+
  '</article></section>';
}
function clubRoundSummary(row,fixture){
 if(!row||!fixture||row.key!==fixture.key||!Array.isArray(row.score)||row.score.length!==2||!row.score.every(x=>Number.isSafeInteger(x)&&x>=0))return '';
 const mode=row.mode==='simulated'?'Симуляция тренера':row.mode==='played'?'Пошаговый матч':null,plan=Object.hasOwn(ClubNetwork.plans,row.plan)?ClubNetwork.plans[row.plan]:null;
 const pct=x=>Math.round(100*x)+'%';
 const odds=row.mode==='simulated'&&[row.attackChance,row.defenceChance].every(x=>Number.isFinite(x)&&x>=0&&x<=1)?
  '<p>Шансы за одну атаку: '+pct(row.attackChance)+' у нас · '+pct(1-row.defenceChance)+' у соперника.</p>':'';
 return '<div class="club-round-summary"><strong>Тур '+reportEscape(row.round)+' · '+reportEscape(fixture.op)+' · '+row.score.join(' : ')+'</strong>'+
  (mode||plan?'<small>'+[mode,plan].filter(Boolean).map(reportEscape).join(' · ')+'</small>':'')+odds+'</div>';
}
function clubStandingsTable(rows){
 const show=n=>Number.isSafeInteger(n)?(n>0?'+':'')+n:'—';
 return '<table class="standings club-standings"><caption>Таблица второго клуба</caption><thead><tr><th scope="col">Место</th><th scope="col">Клуб</th><th scope="col" aria-label="Игры">И</th><th scope="col" aria-label="Забито : пропущено">Голы</th><th scope="col" aria-label="Разница голов">±</th><th scope="col" aria-label="Очки">О</th></tr></thead><tbody>'+
  rows.map((t,i)=>'<tr'+(t.own?' class="us"':'')+'><td>'+(t.played?i+1:'—')+'</td><th scope="row">'+reportEscape(t.name)+(t.own?' <span class="sr-only">(наш клуб)</span>':'')+'</th><td>'+t.played+'</td><td>'+(t.played?t.gf+':'+t.ga:'—')+'</td><td>'+(t.played?show(t.gf-t.ga):'—')+'</td><td>'+t.pts+'</td></tr>').join('')+
 '</tbody></table><p class="muted club-standing-rule">Порядок: очки, разница голов, забитые, затем название клуба.</p>';
}
function networkSuccessionCard(){
 const q=ClubNetwork.successionOptions(s),c=ClubNetwork.state(s),last=c?.lastSuccession;
 const receipt=last?.season===ClubNetwork.season(c)?'<p role="status">Контракт открыт: '+reportEscape(last.to)+' вместо '+reportEscape(last.from)+
  ' · рейтинг '+last.rating+' · −'+last.fee+' ◈ из бюджета второго клуба.</p>':'';
 if(!q)return receipt;
 const can=q.affordable,selected=q.selected;
 return receipt+'<details class="form-details" id="network-succession"'+(selected?' open':'')+'><summary>Кто заменит ветерана?</summary>'+
  '<p>Академия бесплатно заменит всех уходящих. Один опытный игрок может заменить одного из них: 28 лет, рейтинг выше на 4, зато без молодёжного роста. '+q.fee+' ◈ только из бюджета второго клуба.</p>'+
  '<p>'+(can?'После оплаты останется '+q.after+' ◈.':'Нельзя купить: после оплаты должно остаться не меньше '+q.reserve+' ◈ на выплаты.')+'</p>'+
  '<div class="road-choices">'+q.picks.map(p=>'<button type="button" class="quiet" data-action="networkSuccession:'+reportEscape(p.id)+'" aria-pressed="'+(selected?.id===p.id)+'"'+(!can?' disabled':'')+'>'+
   reportEscape(p.name)+' · '+reportEscape(p.role)+' · академия '+p.youth+' / опытный '+p.senior+'</button>').join('')+
  (selected?btn('networkSuccession:academy','Оставить только академию','quiet'):'')+'</div></details>';
}
function clubFixtureBudget(estimate){
 if(!estimate)return '';
 const {before,wage,trained,shortfall,outcomes}=estimate,labels={loss:'Поражение',draw:'Ничья',win:'Победа'};
 return '<details class="form-details club-fixture-budget"><summary>Деньги на тур · выплаты '+wage+' ◈</summary>'+
  '<p>Сейчас '+before+' ◈'+(trained?' · занятие уже оплачено: '+trained+' ◈':'')+'.</p>'+
  (shortfall?'<p>Не хватает '+shortfall+' ◈ до начала матча.</p>':
   '<ul aria-label="Бюджет после матча">'+outcomes.map(x=>'<li><b>'+labels[x.id]+': '+x.after+' ◈</b><small>Доход +'+x.income+' ◈</small></li>').join('')+'</ul>')+'</details>';
}
function clubFinalRoundCard(s,f){
 if(f?.round!==6)return '';
 const outcomes=[[0,1],[0,0],[1,0],[2,0]].map(x=>ClubNetwork.finalRoundProjection(s,f.key,x));
 if(!outcomes.every(Boolean))return '';
 const forms={promotion:'Повышение',relegation:'Вылет',title:'Титул',stay:'Остаёмся в лиге'};
 return '<details class="form-details club-fixture-budget"><summary>Что решит последний тур</summary>'+
  '<p>Примеры при этих счётах. Вторая пара разыгрывает матч по правилам турнира; разница голов может изменить место.</p>'+
  '<ul aria-label="Варианты исхода сезона">'+outcomes.map(x=>'<li><b>'+x.score.join(':')+' · '+x.rank+'-е место</b>'+
   '<small>'+forms[x.outcome]+' · '+reportEscape(x.league)+'</small></li>').join('')+'</ul></details>';
}
function clubLoanProgress(q){
 if(!q)return '';
 return '<p><b>Стартов: '+q.starts+'/3.</b> '+(q.atCap?'Профильный навык уже не вырастет.':!q.needed?'При возврате профильный навык вырастет на 1.':
  q.possible?'Нужно ещё выходов в старте: '+q.needed+'. Непроведённых туров: '+q.remaining+'.':'До конца сезона не набрать три старта: непроведённых туров '+q.remaining+', а нужно ещё '+q.needed+'.')+
  (q.inLineup===false?' Сейчас игрок в запасе. Поставь его через «Старт и запас».':'')+'</p>';
}
function networkSaleCard(){
 const q=ClubNetwork.saleQuote(s);
 if(!q)return '';
 const open=networkSaleSelection?.id===q.id&&networkSaleSelection?.season===q.season&&
  networkSaleSelection?.from===q.from&&networkSaleSelection?.clubBudget===q.clubBudget;
 return '<section class="panel" aria-label="Продажа второго клуба"><h2>Продать второй клуб</h2><p>Сезон завершён. Можно выйти из управления и купить другой клуб.</p>'+
  (open?'<p>«'+reportEscape(q.name)+'»: '+q.price+' ◈ поступят в Атлетик Рэй. Там станет '+q.after+' ◈. Второй клуб сохранит свою кассу: '+q.clubBudget+' ◈.'+
  (q.loan?' Аренда завершится: '+reportEscape(q.loan)+' вернётся в Атлетик Рэй.':'')+
  ' В истории останутся итог сезона и счёт по турам; управлять составом и открывать подробные протоколы после продажи нельзя.</p>'+
  btn('networkSaleConfirm','Подтвердить продажу за '+q.price+' ◈','quiet')+btn('networkSaleCancel','Отмена','quiet'):
  btn('networkSalePreview','Посмотреть условия продажи','quiet'))+'</section>';
}
function soldClubStory(){
 const rows=ClubNetwork.soldClubs(s);if(!rows.length)return '';
 return '<section class="panel"><h2>История проданных клубов</h2>'+rows.map(r=>'<details class="form-details"><summary>'+reportEscape(r.name)+' · сезон '+r.season+' · +'+r.price+' ◈</summary>'+
  '<p>'+reportEscape(r.division)+' · место '+r.rank+' · очки '+r.points+'. Бюджет клуба при продаже: '+r.clubBudget+' ◈.</p>'+
  (Array.isArray(r.rounds)?'<ol>'+r.rounds.filter(x=>Array.isArray(x)&&x.length===7&&Number.isInteger(x[3])&&Number.isInteger(x[4])).map(x=>'<li>'+(x[2]===1?'Дома':'Выезд')+' · '+x[3]+' : '+x[4]+'</li>').join('')+'</ol>':'')+'</details>').join('')+'</section>';
}
function clubRunwayCard(q){
 if(!q)return '';
 const cash=n=>n===null?'—':n+' ◈';
 return '<details class="form-details"'+(clubBudgetPreview?' open':'')+'><summary>Касса на три ближайших тура</summary>'+
  '<p>Это два расчёта, а не прогноз счёта. Учитываются только доходы тура и выплаты '+q.wage+' ◈ за игру; казна Атлетик Рэй не меняется.</p>'+
  '<ol>'+q.fixtures.map((f,i)=>'<li><b>Тур '+f.round+' · '+reportEscape(f.op)+'</b> · день '+f.day+' · '+(f.home?'дома':'в гостях')+
   (q.base.rows[i].shortfall?' <small>До игры не хватает '+q.base.rows[i].shortfall+' ◈. Доход этого матча нельзя потратить заранее.</small>':
    ' <small>Остаток после тура: при поражениях '+cash(q.base.rows[i].after)+' · при ничьих '+cash(q.draw.rows[i].after)+'.</small>')+'</li>').join('')+'</ol>'+
  (q.clinic?'<p>Если сейчас купить одно занятие за '+q.clinic.cost+' ◈, остаток при поражениях составит '+cash(q.clinic.after)+' вместо '+cash(q.base.after)+'. Баланс пока не изменён.</p>':'')+'</details>';
}
function clubDebutGuide(c,offer,f,lineupStatus,pending){
 if(ClubNetwork.season(c)!==1||!ClubNetwork.purchaseReceipt(s)||c.results.length>1)return '';
 const heading='<section class="panel club-debut-guide" aria-labelledby="club-debut-title"><div class="eyebrow">После мирового финала</div><h2 id="club-debut-title" tabindex="-1">';
 if(!c.results.length&&f?.round===1){
  const price=ClubNetwork.wages(c),wait=s.day<f.day;
  const action=pending?'':wait?btn('advance','Следующий день','primary'):
   lineupStatus!=='ready'?'<p>Собери 11 разных игроков на своих позициях.</p>':c.budget<price?'<p>Не хватает монет на выплаты. Внизу можно проверить перевод из первого клуба.</p>':
   btn('networkKickoff:'+f.key,'Играть первый матч','primary')+btn('networkPlay:'+f.key,'Доверить матч тренеру','quiet');
  return heading+'Дебют «'+reportEscape(offer.name)+'»</h2><p>'+reportEscape(f.op)+' · '+(f.home?'дома':'в гостях')+' · день '+f.day+'.</p>'+
   '<p>Касса: <b>'+c.budget+' ◈</b> · выплаты за матч: '+price+' ◈. Бюджет Атлетик Рэй отдельно.</p>'+(action?'<div class="actions">'+action+'</div>':'')+'</section>';
 }
 const first=c.results[0],source=c.schedule[0],money=ClubNetwork.roundBudget(first);
 if(!first||first.round!==1||first.key!==source?.key||!money||!['played','simulated'].includes(first.mode))return '';
 const r=first.mode==='played'?MatchReport.find(s,first.matchId):null;
 const review=r?.networkKey===first.key&&r.kind==='network'?btn('openClubRoundReport','Разобрать дебют','quiet'):'';
 return heading+'Первый результат «'+reportEscape(offer.name)+'»</h2>'+
  '<p><b>'+first.score.join(':')+'</b> против «'+reportEscape(source.op)+'» · '+(first.mode==='played'?'сыграно вручную':'тренер провёл матч')+'.</p>'+
  '<p>Касса: '+money.before+' ◈'+(money.support?' + '+money.support+' ◈ перевод':'')+(money.training?' − '+money.training+' ◈ тренировка':'')+
  ' + '+money.income+' ◈ доход − '+money.wage+' ◈ выплаты = <b>'+money.after+' ◈</b>.</p>'+review+'</section>';
}
function networkPage(){
 const c=ClubNetwork.state(s),pending=MatchSave.read(s);
 const heading='<div class="subhead"><h1 id="club-network-title" tabindex="-1">Управление клубами</h1>'+btn('openLeague','К чемпионату Атлетик Рэй','quiet')+'</div>'+
 (clubBudgetPreview?'<section class="panel" aria-label="Пробный бюджет клуба"><h2>Попробуй управлять вторым клубом</h2><p>Мировой финал и стартовые 6500 ◈ заданы для примера. Сравни клубы и выбери один. Можно оплатить тренировку или сохранить деньги, затем провести первый тур. Обычная карьера не изменится.</p><a href="/?intro=1&amp;scene=club-budget">Начать пробу заново</a></section>':'');
 if(!c){
  const q=ClubNetwork.quote(s,networkOffer);
  const catalogue=Object.keys(ClubNetwork.offers).map(id=>{const x=ClubNetwork.quote(s,id);if(!x)return '';return '<article class="panel"><h2>'+x.name+'</h2><p>'+x.level+' · '+x.place+'<br>'+x.pitch+' · тренер '+x.coach+'</p><p>13 игроков · средний рейтинг '+x.rosterRating+'<br>Бюджет клуба: '+x.budget+' ◈ · выплаты за тур: '+x.wage+' ◈<br>Без доходов хватит на '+x.openingRounds+' туров</p>'+(x.first?'<p>Дебют: день '+x.first.day+' · '+(x.first.home?'дома':'в гостях')+' · '+reportEscape(x.first.op)+'</p>':'')+'<ul class="club-offer-roster" aria-label="Все игроки по позициям">'+x.roster.map(z=>'<li><b>'+z.role+'</b> '+z.count+' · рейтинг '+z.rating+'</li>').join('')+'</ul>'+btn('quoteSecond:'+id,'Рассмотреть за '+x.price+' ◈','quiet')+'</article>';}).join('');
  root.innerHTML=heading+soldClubStory()+'<section class="panel"><p>Кошелёк Атлетик Рэй: <b>'+s.coins+' ◈</b>. После покупки должно остаться не меньше 450 ◈. Деньги игровые.</p></section>'+
   (q?'<section class="panel" aria-label="Подтверждение покупки"><h2>Подтвердить покупку «'+q.name+'»?</h2><p>Спишется '+q.price+' ◈ из бюджета Атлетик Рэй. '+(q.after!==null?'У Атлетик Рэй останется '+q.after+' ◈. ':'')+'У нового клуба свой бюджет '+q.budget+' ◈. Состав и календарь первого клуба не меняются.</p>'+(q.first?'<p>Первый тур: день '+q.first.day+' · '+reportEscape(q.first.op)+'.</p>':'')+(q.available&&!pending?btn('buySecond:'+q.id,'Купить за '+q.price+' ◈','primary'):'<p>Покупка недоступна: '+(pending?'сначала закончи сохранённый матч.':q.shortfall>0?'до покупки с резервом не хватает '+q.shortfall+' ◈.':'сумма не подтверждена.')+'</p>')+btn('cancelSecond','Отмена','quiet')+'</section>':'')+'<div class="season-grid">'+catalogue+'</div>';
  if(q)root.querySelector('[aria-label="Подтверждение покупки"] button')?.focus({preventScroll:true});return;
 }
 const x=ClubNetwork.offers[c.id],f=ClubNetwork.next(s),mustWait=f&&s.day<f.day, sameDay=c.results.at(-1)?.day===s.day;
 const lineupStatus=ClubNetwork.lineupStatus(s,c),conditions=ClubNetwork.fixtureConditions(s);
 const forecast=conditions?'<p class="network-forecast"><strong>'+reportEscape(conditions.venue)+' · '+F.weather[conditions.weather].icon+' '+cap(conditions.weather)+'</strong><br><small>'+reportEscape(conditions.place)+' · '+reportEscape(F.surface(conditions.surface).name)+'</small><br><small>'+reportEscape(conditions.tip)+'</small></p>':'';
 const enemy=conditions&&Tactics.rivals[conditions.rivalPlan];
 const adaptation=conditions?.adjustment;
 const opponentRead=enemy?'<details class="form-details"'+(adaptation?' open':'')+'><summary>Соперник: '+enemy.name+'</summary><p>'+
  (adaptation?'В первой встрече '+adaptation.count+' из '+adaptation.total+' точных передач '+(adaptation.kind==='short'?'были короткими. Поэтому соперник поднимает прессинг.':'шли на ход или навесом. Поэтому соперник садится глубже.')+' ':'')+
  enemy.tip+'</p></details>':'';
 const map=ClubNetwork.lineupPreview(s);
 const lineBoard=map.length===11?'<div class="lineup-map second-club-board" role="img" aria-label="Стартовые 11 на своей половине поля. Имена под полем."><span class="lineup-map-goal" aria-hidden="true"></span>'+
  map.map(p=>'<span class="lineup-token" aria-hidden="true" data-tone="'+(p.trained?'ready':p.loan?'risk':'normal')+'" style="--lineup-x:'+(8+p.x/56*84)+'%;--lineup-y:'+(8+p.y/68*84)+'%">'+p.number+'</span>').join('')+'</div>':'';
 const fit=id=>{
  const q=ClubNetwork.lineupWeatherEffect(s,id);if(!q)return '';
  return q.modifier>0?' · любит эту погоду':q.modifier<0?' · не любит эту погоду':'';
 };
 const roster='<details class="form-details"><summary>Старт и запас · '+c.players.length+' игроков</summary>'+lineBoard+'<ol>'+c.lineup.map(id=>{const a=c.players.find(p=>p.id===id);if(!a)return '';return '<li>'+reportEscape(a.role)+' · '+reportEscape(a.name)+' · возраст '+ClubNetwork.age(a,c.players.indexOf(a))+' · рейтинг '+reportEscape(a.rating)+fit(a.id)+(a.loan?' · аренда':'')+c.players.filter(p=>p.role===a.role&&!c.lineup.includes(p.id)&&(!p.loan||s.day>=c.loan.availableFrom)).map(b=>' '+btn('networkSwap:'+reportEscape(a.id)+':'+reportEscape(b.id),'Вместо него '+reportEscape(b.name)+' · возраст '+ClubNetwork.age(b,c.players.indexOf(b))+fit(b.id),'quiet')).join('')+'</li>';}).join('')+'</ol></details>';
 const loanList=ClubNetwork.loanOptions(s);
 const loanQuote=ClubNetwork.loanPreview(s,networkLoanSelection),recall=ClubNetwork.recallPreview(s);
 const recallOpen=recall&&networkRecallSelection?.id===recall.id&&networkRecallSelection.day===recall.day&&networkRecallSelection.starts===recall.starts;
 const recallControls=recall?(recallOpen?'<p>Выходов в старте: '+recall.starts+' · '+(recall.growth?'профильный навык +1 при возврате':recall.atCap?'профильный навык уже не вырастет':'рост ещё не заработан, нужно 3')+
  '. За Атлетик Рэй сможет играть с дня '+recall.eligibleDay+'.'+(recall.replacement?' В старте второго клуба его заменит '+reportEscape(recall.replacement)+'.':'')+
  ' Повторной аренды этого игрока в текущем сезоне не будет.</p>'+btn('networkRecallConfirm','Подтвердить возврат','primary')+btn('networkRecallCancel','Отмена','quiet'):
  btn('networkRecallPreview','Вернуть досрочно','quiet')):'';
 const loanInfo='<details class="form-details"'+(loanQuote||c.loan?' open':'')+'><summary id="network-loan-summary">Аренда из Атлетик Рэй</summary>'+
  (c.loan?'<p>'+reportEscape(c.loan.profile.name)+' играет только за второй клуб, пока действует аренда. Доступен с дня '+reportEscape(c.loan.availableFrom)+'.</p>'+clubLoanProgress(ClubNetwork.loanProgress(s))+recallControls:
   loanList.length?'<p>На сезон, без оплаты. Можно отдать одного запасного без ущерба стартовой схеме. Автоматический возврат в межсезонье.</p><div class="road-choices">'+loanList.map(p=>btn('networkLoanPreview:'+reportEscape(p.id),'Рассмотреть: '+reportEscape(p.name),'quiet')).join('')+'</div>':'<p>Нет свободных запасных для аренды.</p>')+
  (loanQuote?'<section aria-label="Подтверждение аренды"><p><b>'+reportEscape(loanQuote.name)+'</b> · '+reportEscape(loanQuote.role)+' · рейтинг '+reportEscape(loanQuote.rating)+'. Выйдет с дня '+reportEscape(loanQuote.availableFrom)+'. До конца сезона '+reportEscape(loanQuote.season)+' не играет за Атлетик Рэй.</p>'+clubLoanProgress(loanQuote)+
   (loanQuote.alternatives.length?'<p>На его позиции сейчас: '+loanQuote.alternatives.map(p=>reportEscape(p.name)+' ('+reportEscape(p.rating)+')').join(', ')+'. После аренды сам выбери, кого заменить.</p>':'')+btn('networkLoan:'+reportEscape(loanQuote.id),'Подтвердить аренду','primary')+btn('networkLoanCancel','Отмена','quiet')+'</section>':'')+
  (c.lastLoan?'<p>'+(c.lastLoan.early?'Вернулся досрочно: ':'Вернулся: ')+reportEscape(c.lastLoan.name)+' · выходов в старте: '+reportEscape(c.lastLoan.starts)+(c.lastLoan.growth?' · профильный навык +1':'')+'.</p>':'')+'</details>';
 const generations=c.retired?.length?'<details class="form-details"><summary>Поколения клуба</summary>'+(c.mentor?'<p>Наставник: '+reportEscape(c.mentor.name)+' ('+reportEscape(c.mentor.role)+'). Помогает молодым своей позиции, если они выходят в старте.</p>':'')+'<ul>'+c.retired.slice(0,8).map(r=>'<li>Сезон '+reportEscape(r.season)+' · '+reportEscape(r.name)+' завершил карьеру (возраст '+reportEscape(r.age)+'). На его позицию пришёл '+reportEscape(r.youth)+'.</li>').join('')+'</ul></details>':'';
 const clinic=ClubNetwork.clinicOptions(s),trained=f&&c.training?.fixture===f.key?c.training:null;
 const prep=trained?'<p role="status">Подготовка: '+reportEscape(trained.name)+' · рейтинг '+reportEscape(trained.rating)+' · '+ClubNetwork.clinicPrice+' ◈ из бюджета клуба.</p>':
  clinic.length?'<details class="form-details"><summary>Занятие с тренером · +1 к рейтингу</summary><p>Один молодой игрок старта на тур. Стоимость '+ClubNetwork.clinicPrice+' ◈; деньги на выплаты сохраняются.</p><div class="road-choices">'+clinic.map(p=>btn('networkClinic:'+reportEscape(p.id)+':'+reportEscape(f.key),reportEscape(p.name),'quiet')).join('')+'</div></details>':'';
 const plan='<div class="road-choices">'+Object.entries(ClubNetwork.plans).map(([id,label])=>'<button class="quiet" data-action="networkPlan:'+id+'" aria-pressed="'+(c.plan===id)+'">'+label+'</button>').join('')+'</div>';
 const odds=ClubNetwork.simulationChances(s,c.plan);
 const strategy=odds?'<p class="muted"><b>Симуляция:</b> вероятность гола в одной атаке '+Math.round(100*odds.attackChance)+'% у нас и '+Math.round(100*(1-odds.defenceChance))+'% у соперника. В ручном матче решают твои действия.</p>':'';
 const last=c.results.at(-1), verdict=ClubNetwork.verdict(s), n=ClubNetwork.season(c);
 const transition=ClubNetwork.rollPreview(s);
 const following=transition?'<p><b>Сезон '+transition.nextSeason+' · '+reportEscape(transition.league)+'</b><br>Первый тур: день '+transition.first.day+' · '+(transition.first.home?'дома':'в гостях')+' · '+reportEscape(transition.first.op)+'<br>Бюджет перейдёт без списания: '+transition.budget+' ◈. Выплаты за тур: '+transition.wage+' ◈.'+
  (transition.shortfall?' Не хватает '+transition.shortfall+' ◈ на выплаты первого тура.':'')+'</p>':'';
 const objective=ClubNetwork.seasonObjective(s);
 const mission=objective&&!verdict?'<p class="road-choice-receipt"><b>Цель сезона:</b> '+(objective.top?'первое место даёт выход в «'+reportEscape(objective.top)+'».':'первое место даёт титул национальной лиги.')+(objective.bottom?' Четвёртое место: вылет в «'+reportEscape(objective.bottom)+'».':'')+'<br>'+(objective.rank===null?'Место появится после первого тура.':'Сейчас: '+objective.rank+'-е место · '+objective.points+' очк.')+' Осталось туров: '+objective.remaining+'.</p>':'';
 const growth=ClubNetwork.growthPreview(s);
 const rollover=growth.length?'<details class="form-details"><summary>Что изменится в составе</summary><ul>'+growth.map(p=>'<li>'+reportEscape(p.name)+' · '+(p.retire?'завершит карьеру, придёт выпускник':p.apps+' матчей в старте · рейтинг '+(p.delta>0?'+':'')+p.delta+(p.coached?' · с наставником':''))+'</li>').join('')+'</ul></details>':'';

 const mentorPool=ClubNetwork.mentorOptions(s),nextMentor=mentorPool.find(x=>x.id===c.nextMentor?.id&&c.nextMentor?.season===n);
 const mentorProjection=mentorPool.length?ClubNetwork.mentorProjection(s):null;
 const mentorTargets=q=>{
  if(!mentorProjection)return '';
  const players=mentorProjection.eligible.filter(p=>p.role===q.role);
  return '<small class="mentor-targets">'+(players.length?players.map(p=>reportEscape(p.name)+(p.starter?' (старт)':' (запас)')).join(', '):'Пока нет молодых игроков, которым эта позиция даст прирост.')+'</small>';
 };
 const mentorChoice=mentorPool.length?'<details class="form-details"'+(nextMentor?' open':'')+'><summary>Наставник следующего сезона</summary>'+
  '<p>Под именем наставника показано, кому он может помочь в новом составе. Дополнительный балл рейтинга можно получить после трёх выходов в старте. Изменения вступают в силу с нового сезона.</p>'+
  (nextMentor?'<p role="status">Выбран: '+reportEscape(nextMentor.name)+' · '+reportEscape(nextMentor.role)+'.</p>':'')+
  '<div class="road-choices">'+mentorPool.map(q=>'<button type="button" class="quiet" data-action="networkMentor:'+reportEscape(q.id)+'" aria-pressed="'+(nextMentor?.id===q.id)+'">'+
   reportEscape(q.name)+' · '+reportEscape(q.role)+(q.leaving?' · завершает карьеру':'')+mentorTargets(q)+'</button>').join('')+'</div></details>':'';
 const aid=ClubNetwork.wageSupportQuote(s);
 const support=aid?'<div class="road-choice-receipt"><b>Не хватает на выплаты: '+aid.amount+' ◈.</b> '+
  (aid.available?'У Атлетик Рэй останется '+(aid.from-aid.amount)+' ◈. '+btn('networkSupport:'+aid.fixture+':'+aid.amount,'Перевести '+aid.amount+' ◈ игровых монет','quiet'):
   'Перевод недоступен: Атлетик Рэй должен сохранить резерв '+aid.reserve+' ◈.')+'</div>':
  f&&c.wageSupport?.fixture===f.key?'<p class="road-choice-receipt" role="status">На выплаты переведено '+c.wageSupport.amount+' ◈.</p>':'';
 const table=clubStandingsTable(ClubNetwork.standings(s));
 const financeLabel=b=>'начальный бюджет '+reportEscape(b.before)+' ◈'+(b.support?' · перевод +'+reportEscape(b.support)+' ◈':'')+' · доход +'+reportEscape(b.income)+' ◈ · выплаты −'+reportEscape(b.wage)+' ◈'+(b.training?' · занятия −'+reportEscape(b.training)+' ◈':'')+' · остаток '+reportEscape(b.after)+' ◈';
 const seasonMoney=ClubNetwork.seasonBudget(c);
 const seasonFinance=seasonMoney?'<details class="form-details"><summary>Бюджет сыгранных туров</summary><p>'+financeLabel(seasonMoney)+'</p></details>':'';
 const archiveRow=row=>{
  const fb=ClubNetwork.archiveBudget(c,row);
  return '<b>Сезон '+reportEscape(row.season)+'</b> · '+reportEscape(ClubNetwork.levels[row.from])+' · '+reportEscape(row.rank)+'-е место · '+reportEscape(row.pts)+' очк.'+(fb?'<small class="muted"> · '+financeLabel(fb)+'</small>':'');
 };
 const archived=networkArchiveQuery!==null?ClubNetwork.archiveLookup(c,networkArchiveQuery):null;
 const lookup=networkArchiveQuery===null?'':'<p id="network-archive-result" tabindex="-1">'+(archived?archiveRow(archived)+(ClubNetwork.archiveBudget(c,archived)?'':'<br><small>Подробный бюджет за этот сезон не сохранён.</small>'):'Этого сезона нет в архиве второго клуба.')+'</p>';
 const pastRounds=archived?ClubNetwork.archivedRounds(c,archived):null;
 const calendarEvidence=!archived?'':pastRounds?'<ol aria-label="Туры сезона '+archived.season+'">'+pastRounds.map(r=>'<li>Тур '+r.round+' · '+reportEscape(r.op)+' · '+r.score.join(':')+' · день '+r.day+'<small> · '+(r.home?'дома':'в гостях')+' · '+(r.mode==='played'?'Сыгран вручную':'Симуляция')+' · '+reportEscape(ClubNetwork.plans[r.plan])+'</small></li>').join('')+'</ol>':'<p class="muted">Результаты отдельных туров за этот сезон не сохранены.</p>';

 const archive=c.archive?.length?'<details class="form-details"'+(networkArchiveQuery!==null?' open':'')+'><summary>Архив · '+c.archive.length+'</summary><div class="row"><label>Номер сезона <input id="network-archive-number" type="number" min="1" inputmode="numeric" step="1" value="'+(networkArchiveQuery??'')+'"></label>'+btn('networkArchiveFind','Найти','quiet')+'</div>'+lookup+calendarEvidence+'<ol>'+c.archive.slice(0,12).filter(Boolean).map(row=>'<li>'+archiveRow(row)+'</li>').join('')+'</ol></details>':'';
 const networkHalf=last?.halftime,networkTactic=networkHalf&&Tactics.valid(networkHalf.from)&&Tactics.valid(networkHalf.to)&&Array.isArray(networkHalf.score)?
  '<p>В перерыве при '+reportEscape(networkHalf.score.join(':'))+': '+Tactics.read(networkHalf.from).name+' → '+Tactics.read(networkHalf.to).name+'.</p>':'';
 const networkSubs=Array.isArray(last?.changes)&&last.changes.length?
  '<p>Замены в перерыве: '+last.changes.map(q=>reportEscape(q.out)+' → '+reportEscape(q.in)).join(' · ')+'.</p>':'';
 const exact=last?.mode==='played'?MatchReport.find(s,last.matchId):null;
 const matchReview=exact?.kind==='network'&&exact.networkKey===last.key&&!(n===1&&c.results.length===1&&ClubNetwork.purchaseReceipt(s))?btn('openClubRoundReport','Протокол ручного матча','quiet'):'';
 const result=last?clubRoundSummary(last,c.schedule.find(x=>x.key===last.key))+ '<p>Доход +'+reportEscape(last.income)+' ◈ · выплаты −'+reportEscape(last.wage)+' ◈</p>'+networkTactic+networkSubs+matchReview:'';
 const honours=ClubNetwork.honours(s);
 const achievements=honours?.seasons?'<details class="form-details"><summary>Достижения клуба</summary><p>Сезонов в истории: '+honours.seasons+' · Повышений: '+honours.promotions+' · Национальных титулов: '+honours.titles+'.</p>'+
  (honours.lastTitle?'<p>Последний национальный титул: сезон '+honours.lastTitle+'.</p>':'')+
  (honours.lastPromotion?'<p>Последнее повышение: сезон '+honours.lastPromotion+'.</p>':'')+
  (honours.partial?'<p class="muted">Считаются только сезоны с сохранённым итогом.</p>':'')+'</details>':'';
 const purchase=ClubNetwork.purchaseReceipt(s),debut=clubDebutGuide(c,x,f,lineupStatus,pending),debutActions=!!debut&&c.results.length===0;
 const purchaseNote=purchase?'<details class="panel form-details"><summary>Покупка клуба · день '+purchase.day+'</summary><p>Атлетик Рэй: '+purchase.before+' → '+purchase.after+' ◈ (−'+purchase.price+' ◈). Стартовый бюджет «'+reportEscape(x.name)+'»: '+purchase.openingBudget+' ◈.</p></details>':'';
 root.innerHTML=heading+debut+soldClubStory()+clubPortfolio(League.next(s),f,s.coins,c.budget,x.name)+purchaseNote+YardPrologue.secondClubArrival(x,c,Presentation.read(s).reduce)+'<div class="season-grid"><section class="panel"><h2>'+x.name+'</h2><p>'+x.place+' · '+ClubNetwork.levels[ClubNetwork.level(c)]+' · Сезон '+n+'<br>Тренер: '+x.coach+' · '+x.pitch+'</p>'+roster+loanInfo+generations+'</section><section class="panel"><h2>Следующий матч</h2><p>Выбери состав и установку. Сыграй пошагово или доверь матч тренеру.</p>'+plan+strategy+prep+
  (f?'<p>Тур '+f.round+'/6 · '+(f.home?'Дома':'В гостях')+' · '+f.op+' · день '+f.day+'</p>'+forecast+opponentRead+clubFinalRoundCard(s,f)+clubFixtureBudget(ClubNetwork.fixtureBudgetPreview(s))+clubRunwayCard(ClubNetwork.planningRunway(s))+support+(debutActions?'':(!pending&&!mustWait&&!sameDay&&lineupStatus==='ready'&&c.budget>=ClubNetwork.wages(c)?(btn('networkKickoff:'+f.key,'Играть матч','primary')+btn('networkPlay:'+f.key,'Симулировать тур','quiet')):'<p class="muted">'+(pending?'Сначала закончи сохранённый матч.':mustWait?'До тура нужно дождаться дня '+f.day+'.':sameDay?'Следующий тур нельзя провести в тот же день.':lineupStatus==='loan'?'Арендованный игрок сможет выйти с дня '+reportEscape(c.loan.availableFrom)+'.':lineupStatus==='invalid'?'В стартовом составе нужны 11 разных игроков на своих позициях.':'Не хватает средств на выплаты.')+'</p>')+(mustWait&&!pending?btn('advance','Следующий день','quiet'):'')):verdict?'<p>Итог сезона: '+verdict.rank+'-е место.</p>'+following+rollover+mentorChoice+networkSuccessionCard()+(transition?btn('networkRoll:'+n,'Начать сезон '+transition.nextSeason,'primary'):''):'')+result+mission+table+achievements+seasonFinance+archive+
   '<details class="form-details"><summary>Календарь второго клуба</summary><ol>'+c.schedule.map(y=>{const r=c.results.find(z=>z.key===y.key),b=ClubNetwork.roundBudget(r);
    const label=reportEscape(y.op)+' · день '+reportEscape(y.day)+(r?' · '+r.score.join(' : '):'');
    return '<li>'+(b?'<details class="club-round-budget"><summary>'+label+'</summary>'+clubRoundSummary(r,y)+'<p>До тура '+b.before+' ◈'+(b.support?' · перевод +'+b.support+' ◈':'')+(b.training?' · занятие −'+b.training+' ◈':'')+' · доход +'+b.income+' ◈ · выплаты −'+b.wage+' ◈ · остаток '+b.after+' ◈</p></details>':label)+'</li>';
   }).join('')+'</ol></details></section></div>'+networkSaleCard();
}
function seasonNav(cup){
 return '<div class="season-switch" role="group" aria-label="Соревнования"><button data-action="openLeague" aria-pressed="'+(cup===false)+'">Чемпионат</button><button data-action="openCup" aria-pressed="'+(cup===true)+'">Кубок</button><button data-action="openReports" aria-pressed="'+(cup===null)+'">История матчей</button></div>';
}
const reportEscape=x=>String(x??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[k]);
function slumpPlayer(row){
 if(!row)return null;
 if(row.id)return Squad.known(s,row.id)||null;
 const matches=Squad.pool(s).filter(p=>p.name===row.name);
 return matches.length===1?matches[0]:null;
}
function penaltyLog(rows){
 if(!rows.length)return '';
 return '<ol class="report-series">'+rows.map(x=>'<li class="penalty-entry"><div><b>'+reportEscape(x.name)+'</b><small>'+(x.team===0?'Наши':'Соперник')+' · попытка '+x.attempt+(x.lane?' · удар '+x.lane:'')+(x.keeper?' · вратарь '+x.keeper:'')+'</small></div><div><b>'+x.score.join(' : ')+'</b><small>'+(x.goal?'Гол':'Нет гола')+(x.decisive?' · решающий удар':'')+'</small></div></li>').join('')+'</ol>';
}
function goalDiagram(row){
 const q=MatchReport.goalMap(row);if(!q)return '';
 return '<details class="goal-diagram"><summary>Позиции перед голом · '+reportEscape(q.scorer)+'</summary><svg viewBox="-5 -3 115 74" role="img" aria-label="Расположение игроков перед голом. Круги свои, квадраты соперника. Кольцо отмечает мяч."><rect x="0" y="0" width="105" height="68" rx="1" fill="#204839" stroke="#adcdaf" stroke-width=".6"/><path d="M52.5 0v68M0 13.84h16.5v40.32H0m105-40.32H88.5v40.32H105" fill="none" stroke="#a9c8b3" stroke-width=".5"/><circle cx="52.5" cy="34" r="9.15" fill="none" stroke="#a9c8b3" stroke-width=".55"/><path d="M'+q.goalX+' 29v10" stroke="#ffe096" stroke-width="2"/>'+
  q.players.map(p=>p.team===0?'<circle cx="'+p.x+'" cy="'+p.y+'" r="1.25" fill="#a2eafd"/>':'<rect x="'+(p.x-1.05)+'" y="'+(p.y-1.05)+'" width="2.1" height="2.1" fill="#ffa7a0"/>').join('')+
  '<circle cx="'+q.ball.x+'" cy="'+q.ball.y+'" r="2.6" fill="none" stroke="#ffe096" stroke-width=".9"/></svg><p class="muted">Снимок расстановки, не повтор удара.</p></details>';
}
function cityApproachDiagram(row){
 const q=Tactical.cityApproachMap(row);if(!q)return '';
 const {start,move,reply,goalX}=q;
 const line=(from,to,paint,extra='')=>'<path d="M'+from.x+' '+from.y+'L'+to.x+' '+to.y+'" stroke="'+paint+'" stroke-width="1.2" '+extra+'/>';
 const mark=(p,shape)=>{
  if(shape==='start')return '<circle cx="'+p.x+'" cy="'+p.y+'" r="2.75" fill="none" stroke="#fbe8a1" stroke-width=".8"/>';
  if(shape==='move')return '<rect x="'+(p.x-1.6)+'" y="'+(p.y-1.6)+'" width="3.2" height="3.2" fill="#fbe8a1"/>';
  return '<path d="M'+p.x+' '+(p.y-1.35)+'l1.35 1.35 -1.35 1.35 -1.35 -1.35Z" fill="#e1ffef" stroke="#16382e" stroke-width=".35"/>';
 };
 return '<details class="goal-diagram" data-city-approach-map><summary>Посмотреть, куда продвинулся мяч</summary>'+
  '<svg viewBox="-4 -4 113 76" role="img" aria-label="Снимки мяча: круг до хода, квадрат после нашего действия, ромб после ответа.">'+
  '<rect width="105" height="68" fill="#244536" stroke="#b4c8b3" stroke-width=".7"/><path d="M52.5 0v68M0 13.84h16.5v40.32H0m105-40.32H88.5v40.32H105" fill="none" stroke="#a9c8b3" stroke-width=".5"/><circle cx="52.5" cy="34" r="9.15" fill="none" stroke="#a9c8b3" stroke-width=".5"/><path d="M'+goalX+' 30.34v7.32" stroke="#fff4cc" stroke-width="1.4"/>'+
  (move?line(start,move,'#fbe8a1'):'')+(reply?line(move??start,reply,'#b7ffe0','stroke-dasharray="2 2"'):'')+
  mark(start,'start')+(move?mark(move,'move'):'')+(reply?mark(reply,'reply'):'')+
  '</svg><p class="muted">○ До хода'+(move?' · ■ После действия':'')+(reply?' · ◆ После ответа':'')+'. Это снимки позиций, не траектория.'+(reply?'':' После ответа атака не продолжилась.')+'</p></details>';
}
function districtPassDiagram(row,bypass=null,caption=null,replay=false){
 const pass=bypass??MatchReport.districtPassMap(row);if(!pass)return '';
 const {from,to}=pass,x=to.x,y=to.y,r=2.1;
 const motion=replay?'<circle cx="'+from.x+'" cy="'+from.y+'" r="1.75" fill="#fff" stroke="#1b332a" stroke-width=".55" data-prep-pass-ball visibility="hidden"><animateMotion data-prep-pass-motion begin="indefinite" dur=".85s" fill="freeze" path="M0 0L'+(x-from.x)+' '+(y-from.y)+'"/></circle>':'';
 const replayButton=replay?'<button type="button" class="quiet" data-action="replayDistrictResetPass">Повторить пас</button>':'';
 return '<figure class="goal-diagram district-pass-diagram"><figcaption>'+(caption?reportEscape(caption):bypass?'Пас на ход мимо защитника':'Куда прошёл пас')+'</figcaption><svg viewBox="-3 -3 111 74" role="img" aria-label="Схема передачи: круг отмечает начало, квадрат место приёма"><rect width="105" height="68" fill="#244536" stroke="#b4c8b3" stroke-width=".7"/><path d="M52.5 0v68M0 13.84h16.5v40.32H0m105-40.32H88.5v40.32H105" fill="none" stroke="#a9c8b3" stroke-width=".5"/><circle cx="52.5" cy="34" r="9.15" fill="none" stroke="#a9c8b3" stroke-width=".5"/><path d="M'+from.x+' '+from.y+'L'+x+' '+y+'" stroke="#fae197" stroke-width="1.25"/><circle cx="'+from.x+'" cy="'+from.y+'" r="'+r+'" stroke="#fae197" stroke-width=".7" fill="#244536"/><rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+(r*2)+'" height="'+(r*2)+'" fill="#fbe9ac"/>'+motion+'</svg>'+replayButton+'</figure>';
}
function yardReadDiagram(report,row){
 const q=MatchReport.yardReadMap(report,row);if(!q)return '';
 return '<figure class="goal-diagram district-pass-diagram"><figcaption>Где защитник перехватил мяч</figcaption>'+
  '<svg viewBox="-3 -3 111 74" role="img" aria-label="Пунктир показывает выбранного адресата; красная линия и крест показывают фактический перехват.">'+
  '<rect width="105" height="68" fill="#244536" stroke="#b4c8b3" stroke-width=".7"/><path d="M52.5 0v68M0 13.84h16.5v40.32H0m105-40.32H88.5v40.32H105" fill="none" stroke="#a9c8b3" stroke-width=".5"/>'+
  '<path d="M'+q.from.x+' '+q.from.y+'L'+q.target.x+' '+q.target.y+'" stroke="#fbe9ac" stroke-width="1.15" stroke-dasharray="2 2"/>'+
  '<path d="M'+q.from.x+' '+q.from.y+'L'+q.at.x+' '+q.at.y+'" stroke="#ffa095" stroke-width="1.25"/>'+
  '<circle cx="'+q.target.x+'" cy="'+q.target.y+'" r="1.9" fill="none" stroke="#fbe9ac"/>'+
  '<path d="M'+(q.at.x-1.4)+' '+(q.at.y-1.4)+'l2.8 2.8m0 -2.8l-2.8 2.8" stroke="#ffa095" stroke-width="1.25"/></svg></figure>';
}
function yardOpeningDiagram(report,row){
 const m=MatchReport.yardOpeningMap(report,row);if(!m)return '';
 const moment=MatchReport.yardOpeningMoment(report),second=moment?.event===row.event&&moment.passPath?districtPassDiagram(null,moment.passPath,'Следующий ход: пас в ноги · '+moment.name):'';
 const distance=Math.hypot(m.to.x-m.from.x,m.to.y-m.from.y);
 const label=reportEscape(m.name)+': открывание на '+Math.round(distance*10)/10+' м';
 return '<figure class="goal-diagram district-pass-diagram" data-yard-opening-diagram><figcaption>'+label+' · мяч остался у героя</figcaption>'+
  '<svg viewBox="-3 -3 111 74" role="img" aria-label="Движение товарища без мяча. Кольцо — его новая позиция.">'+
  '<rect width="105" height="68" fill="#244536" stroke="#b4c8b3" stroke-width=".7"/><path d="M52.5 0v68M0 13.84h16.5v40.32H0m105-40.32H88.5v40.32H105" fill="none" stroke="#a9c8b3" stroke-width=".5"/>'+
  '<path d="M'+m.from.x+' '+m.from.y+'L'+m.to.x+' '+m.to.y+'" stroke="#b9f1d0" stroke-width="1.25"/>'+
  '<circle cx="'+m.from.x+'" cy="'+m.from.y+'" r="1.2" fill="#b9f1d0"/><circle cx="'+m.to.x+'" cy="'+m.to.y+'" r="2" fill="none" stroke="#b9f1d0" stroke-width=".8"/></svg></figure>'+second;
}
let reportFilter='all', scoutReportOrigin=null, districtResetOrigin=null;
function currentDistrictScout(){return MatchReport.districtScout(s,Story.roadFixture(s,Story.roadStage(s)));}
function reportPracticeResult(q){
 if(!q)return '';
 return '<p class="road-choice-receipt">Проба: '+q.last+'%'+(q.before===null?'':' · было '+q.before+'% · '+(q.difference>0?'+':'')+q.difference+' п. п.')+'</p>';
}
const reportKinds=Object.freeze({league:'Чемпионат',cup:'Кубок',world:'Мировой финал',community:'Турнир Мии',friendly:'Товарищеский',yard:'Дворовый матч',district:'Кубок районов',network:'Второй клуб'});
function formationReportCard(q){
 if(!q)return '';
 const p=(v)=>[12+v.x,12+v.y],a=p(q.start),b=p(q.end),name=reportEscape(q.name);
 const field='<svg class="report-shape-field" width="206" height="120" viewBox="0 0 129 92" role="img" aria-label="На схеме: прежнее место игрока отмечено кольцом, новое место сплошной точкой. Направление атаки одинаковое для обоих таймов.">'+
  '<rect x="12" y="12" width="105" height="68" rx="2"/><path d="M64.5 12v68 M12 32h16v28H12 M117 32h-16v28h16"/><circle cx="64.5" cy="46" r="9"/>'+
  '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/><circle class="shape-old" cx="'+a[0]+'" cy="'+a[1]+'" r="4"/><circle class="shape-new" cx="'+b[0]+'" cy="'+b[1]+'" r="4"/>'+
  '<text x="111" y="89" text-anchor="end">Атака →</text></svg>';
 return '<aside class="fixture-weather-guide report-shape"><b>45′ · '+Squad.form[q.from].name+' → '+Squad.form[q.to].name+'</b><div class="report-shape-body">'+field+
  '<div><p>'+name+(q.to==='442'?' перешёл в полузащиту.':' перешёл в атаку.')+'</p><p>Точные передачи этого игрока с игры: '+q.passes[0]+' в первом тайме, '+q.passes[1]+' во втором.</p><small>Это статистика таймов, а не оценка пользы перестроения.</small></div></div></aside>';
}
function reportSubstitutionForecast(q){
 const names={save:'Сейв',tackle:'Отбор',pass:'Пас',shot:'Удар'};
 if(!q||!Object.hasOwn(names,q.skill)||![q.stay,q.replace].every(n=>Number.isFinite(n)&&n>=0&&n<=100))return '';
 return ' · '+names[q.skill]+' при решении: '+Math.round(q.stay)+' → '+Math.round(q.replace);
}
function timReportCard(r){
 const e=r.timLink;
 if(r.kind!=='league'||e?.id!==r.id||!Number.isSafeInteger(e.event)||!Number.isSafeInteger(e.minute)||![0,1].includes(e.gain))return '';
 const turn=r.turns?.find(x=>x.event===e.event&&x.minute===e.minute&&['pass','through','cross'].includes(x.completedPass?.move)&&
  (x.actorId==='P09'&&x.completedPass.to==='P139'||x.actorId==='P139'&&x.completedPass.to==='P09'));
 if(!turn)return '';
 return '<p class="road-choice-receipt" data-tim-link-turn tabindex="-1"><b>Первый точный пас с Тимом · '+e.minute+'′.</b> '+(e.gain?'Сыгранность +1.':'Сыгранность уже на пределе.')+'</p>';
}
function intlSponsorReportCard(r){
 const q=MatchReport.intlSponsorDetail(r);
 if(!q)return '';
 return '<p class="road-choice-receipt" data-intl-sponsor-report><b>Открытая разминка.</b> План соперника: «'+Tactics.rivals[q.response].name+'». '+
  (q.earned?'За результат клуб получил '+q.earned+' ◈.':'Выплаты нет: матч проигран.')+'</p>';
}
function citySponsorReportCard(r){
 const x=Story.citySponsorReport(s,r);
 if(!x)return '';
 const what=x.plan==='team'?'Точные передачи получили разные товарищи: '+x.count+' / 2. ':'Условие: победить дома. ';
 return '<p class="road-choice-receipt" data-city-sponsor-report><b>Договор с лавкой у двора.</b> '+what+
  (x.earned?'В кассу клуба зачислено '+x.earned+' ◈.':'Выплаты нет.')+'</p>';
}
function cityTrialLoanReportCard(r){
 const x=Market.cityTrialLoanReport(s,r);
 if(!x)return '';
 const work=x.played?(x.contributions.length?x.contributions.map(q=>q.label+' '+q.count).join(' · '):'Сыграл, но без результативных действий в протоколе.'):'Остался в запасе, без сыгранного времени.';
 return '<p class="road-choice-receipt" data-city-trial-report><b>Пробная аренда: '+reportEscape(x.name)+'</b> · '+x.fee+' ◈.<br>'+reportEscape(work)+'</p>';
}
function cityAfterReportCard(r){
 const q=r.kind==='league'&&r.partial===false?MatchReport.cityAfterEffect(r.cityAfter):null;
 if(!q)return '';
 const signed=n=>Number(n.toFixed(2)).toLocaleString('ru-RU',{signDisplay:'exceptZero'});
 const text=q.pick==='rest'?'Герой отдохнул: энергия '+signed(q.energy)+'.':
  'Герой разобрал игру с товарищем: энергия героя '+signed(q.energy)+' · концентрация товарища '+signed(q.focus)+'.';
 return '<p class="road-choice-receipt" data-city-after-result><b>После дебюта:</b> '+text+'</p>';
}
function awayPreparationCard(r){
 const q=r.kind==='league'?MatchReport.awayPreparation(r.awayPreparation):null;
 if(!q)return '';
 const signed=n=>n===0?'0':(n>0?'+':'−')+Number(Math.abs(n).toFixed(2)).toLocaleString('ru-RU');
 const title=Story.awayPrepPlans[q.plan].label;
 return '<p class="fixture-field-step"><b>Подготовка к выезду: '+reportEscape(title)+'</b><br>На старте · силы '+signed(q.energy)+' · концентрация '+signed(q.focus)+'. Это не изменение навыков в карьере.</p>';
}
function yardLightsReportCard(r){
 const x=MatchReport.yardLightsReceipt(s,r);if(!x)return '';
 return '<p class="fixture-field-step" data-yard-lights-receipt><b>Разминка при восстановленных фонарях:</b> '+(x.focus?'+'+fmt(x.focus)+' к концентрации героя на старте':'концентрация героя уже была на максимуме')+'. Только этот матч.</p>';
}
function footballGearCard(r){
 const gear=MatchReport.footballGear(r);if(!gear)return '';
 const change=gear.step?(gear.step>0?'+':'−')+Math.abs(gear.step)+'% к расчётной длине шага':'без надбавки к длине шага';
 return '<p class="fixture-field-step" data-boots-receipt><b>Бутсы героя: '+reportEscape(gear.label)+'</b><br>'+change+' для героя при погоде матча. Сам навык не изменился.</p>';
}
function reportsPage(){
 const e=reportEscape,items=MatchReport.all(s),r=reportId?MatchReport.find(s,reportId):null;
 const kind=reportKinds;
 const header='<div class="subhead"><div class="eyebrow">Карьера клуба</div><h1>История матчей</h1></div>'+seasonNav(null);
 if(!r){
  const shown=items.filter(x=>reportFilter==='all'||x.kind===reportFilter);
  const filters=items.length?'<div class="report-filter"><label for="report-filter">Соревнование</label><select id="report-filter"><option value="all">Все матчи</option>'+Object.entries(kind).map(([v,label])=>'<option value="'+v+'"'+(reportFilter===v?' selected':'')+'>'+label+'</option>').join('')+'</select><span class="muted" role="status">'+shown.length+' из '+items.length+'</span></div>':'';
  root.innerHTML=header+filters+(shown.length?'<div class="report-list">'+shown.map(x=>'<button type="button" class="report-entry" data-action="matchReport:'+e(x.id)+'" aria-label="Протокол: '+e(x.opponent)+' · '+x.score.join(' : ')+' · день '+x.day+'"><span class="report-entry-text"><b>'+e(x.opponent)+'</b><small>'+kind[x.kind]+' · день '+x.day+'</small></span><strong aria-hidden="true">'+x.score.join(' : ')+'</strong><span class="report-arrow" aria-hidden="true">›</span></button>').join('')+'</div>':'<section class="panel"><p>'+(items.length?'По этому соревнованию протоколов пока нет.':'Здесь появятся протоколы новых завершённых матчей. Учебные эпизоды не учитываются.')+'</p></section>');
  return;
 }
 const managerMatch=MatchReport.managerReport(s,WorldFinal.path(s)?.selected)?.id===r.id?r.managerDebut:null;
 const managerSummary=managerMatch?'<aside class="fixture-weather-guide"><b>'+e(managerMatch.name)+' · первый матч в старте</b><p>'+
  [['goals','Голы'],['completed','Точные передачи'],['tackles','Отборы'],['saves','Сейвы']].map(([key,label])=>label+' '+managerMatch.counts[key]).join(' · ')+'</p></aside>':'';
 const linkGain=x=>{
  const q=MatchReport.turnLinkGain(x);
  return q?'<small class="pass-link-receipt">Сыгранность пары с игроком '+e(q.name)+': '+q.before+' → '+q.after+'/6</small>':'';
 };
 const crowdQuote=x=>{const q=MatchReport.districtCrowdHold(r,x);return q?'<small class="pass-link-receipt" data-district-crowd-odds>Поддержка двора: шанс удержания '+q.without+'% → '+q.withSupport+'%</small>':'';};
 const captainQuote=x=>{const q=MatchReport.yardCaptainOdds(r,x);return q?'<small class="pass-link-receipt">'+e(q.name)+' · шанс '+q.to+'% вместо '+q.from+'% без поддержки</small>':'';};
 const advanceFact=x=>{
  const q=r.kind==='league'&&r.fixture==='L1-R1'&&r.partial===false?Tactical.cityApproachReceipt(x):null;
  if(!q)return '';
  return '<small data-city-approach-fact>До ворот перед ходом: '+fmt(q.before)+' м. '+
   (q.afterMove===null?'Мяч не остался у команды.':('После нашего действия: '+fmt(q.afterMove)+' м. '+
    (q.afterReply===null?'Атака прервана ответом соперника.':'После ответа: '+fmt(q.afterReply)+' м.')) )+'</small>'+cityApproachDiagram(x);
 };
 const event=x=>x?'<b>'+e(x.label)+'</b><span>'+e(x.result)+'</span>':'<span>Ответного хода не было</span>';
 const point=MatchReport.matchLearning(r),firstYardGoal=MatchReport.yardFirstGoal(r),yardRolePass=MatchReport.yardRolePass(r),yardRoleMoment=Story.yardRoleReview(r)?.event;
 const derbyReward=Story.yardRoleReward(s,r),pathCard=r.kind==='yard'?yardPathCard(Story.yardPath(s,r)):'';
 const derbyGrowth=derbyReward?'<aside class="fixture-weather-guide"><b>Личный зачёт дерби · '+derbyReward.minute+'′</b><p>'+
  e(derbyReward.label)+' '+(derbyReward.after>derbyReward.before?derbyReward.before+' → '+derbyReward.after:'уже 100')+'</p></aside>':'';
 const lesson=point?'<aside class="fixture-weather-guide yard-review" tabindex="-1"><b>'+point.minute+'′ · '+e(point.title)+'</b><p>'+e(point.tip)+'</p>'+reportPracticeResult(MatchReport.practiceReceipt(s,MatchReport.practiceKey(r,psel().id,'normal',Presentation.read(s).practiceTempo)))+btn('reportLesson:'+point.event,'Показать этот ход','quiet')+(!MatchSave.read(s)?btn('reportPractice:'+point.exercise,e(point.exerciseLabel),'quiet'):'')+'</aside>':'';
 const recruitProof=MatchReport.recruitReport(s,Market.cityRecruitDebut(s)),sameRecruit=recruitProof?.report.id===r.id;
 const firstAction=sameRecruit?recruitProof.event:null;
 const districtProof=r.kind==='district'&&r.districtKey==='D-G1'?MatchReport.districtScoutArchive(s):null;
 const scoutEvent=districtProof?.matchId===r.id?districtProof.event:null;
 const prepPass=districtResetOrigin===r.id?Story.districtReset(s,Story.roadFixture(s,'street'),r):null;
 const prepDiagram=row=>{
  const map=MatchReport.districtResetPassMap(r,row,prepPass);
  return map?districtPassDiagram(row,map,'Передача из первого тура',!Presentation.read(s).reduce):'';
 };
 const openReport=MatchReport.districtOpenArchive(s),openEvents=new Map(openReport?.report.id===r.id?openReport.targets.map(t=>[t.event,t]):[]);
 const openPasses=openEvents.size?'<aside class="fixture-weather-guide"><b>Кому доверил мяч</b><div class="row">'+
  [...openEvents.values()].map(t=>btn('jumpOpenDistrict:'+t.event,t.minute+'′ · '+e(t.name),'quiet')).join('')+'</div></aside>':'';
 const audition=Story.auditionArchive(s,r),academyEvents=new Set((Story.cityAcademyResult(s,r)?.evidence??[]).map(x=>x.event));
 const shape=formationReportCard(MatchReport.formationReview(r));
 const shift=MatchReport.districtHalfReceipt(s,r),shiftCard=shift?'<aside class="fixture-weather-guide"><b>Смена тактики в перерыве</b><p>'+
  e(Tactics.read(shift.from).name)+' → '+e(Tactics.read(shift.to).name)+'<br>После первого тайма '+shift.score.join(' : ')+' · итог '+r.score.join(' : ')+'</p>'+
  btn('reportDistrictHalf','К последнему ходу первого тайма','quiet')+'</aside>':'';
 const bypassMoment=MatchReport.yardBypassMoment(r),openingMoment=MatchReport.yardOpeningMoment(r);
 const crowdMoment=r.turns.find(x=>MatchReport.districtCrowdHold(r,x));
 const shortcuts=(crowdMoment?btn('reportCrowdHold:'+crowdMoment.event,'Поддержка двора · '+crowdMoment.minute+'′','quiet'):'')+(openingMoment?btn('reportYardOpening:'+openingMoment.event,'Открывание · '+openingMoment.minute+'′','quiet'):'')+(bypassMoment?btn('reportYardBypass:'+bypassMoment.event,'Обход защитника · '+bypassMoment.minute+'′','quiet'):'')+(firstAction!==null?btn('reportRecruitAction','Первый ход новичка · '+recruitProof.minute+'′','quiet'):'')+(r.turns.length?btn('reportJump:turns','Ходы · '+r.turns.length,'quiet'):'')+(r.series?.length?btn('reportJump:series','Серия пенальти','quiet'):'');
 root.innerHTML=seasonNav(null)+'<section class="panel report-sheet"><header class="report-overview">'+btn('openReports','К списку','quiet')+(managerMatch?btn('backManagerDebut','К задаче руководителя','quiet'):nationalDebutReportId===r.id?btn('backNationalDebutChapter','К главе о дебюте','quiet'):r.kind==='yard'&&Story.roadStage(s)==='decision'?btn('backYardStory','К истории','quiet'):r.kind==='district'?btn('backDistrict','К Кубку районов','quiet'):r.kind==='network'?btn('backClubRound','К управлению клубом','quiet'):cityRoleReportId===r.id?btn('backCityRole','К зачёту Алекса','quiet'):calendarReportId===r.id?btn('backCalendar','К календарю','quiet'):MatchReport.cityReport(s,Story.cityDebrief(s,true))?.id===r.id?btn('backCityStory','К городскому дебюту','quiet'):sameRecruit?btn('backRecruitStory','К новичку','quiet'):Market.cityTrialLoanReport(s,r)?btn('gomarket','На трансферный рынок','quiet'):'')+'<div><div class="eyebrow">'+kind[r.kind]+' · сезон '+r.season+' · день '+r.day+'</div><h1 tabindex="-1">'+e(r.home||'Атлетик Рэй')+' <b>'+r.score.join(' : ')+'</b> '+e(r.opponent)+'</h1><p class="muted">'+e(r.venue)+' · '+e(r.weather)+'</p></div></header>'+guestGateLine(Stadium.guestGateReceipt(s,r),'actual')+guestFullGateLine(r)+cityAcademyReceipt(r)+cityAfterReportCard(r)+awayPreparationCard(r)+footballGearCard(r)+yardLightsReportCard(r)+intlSponsorReportCard(r)+citySponsorReportCard(r)+cityTrialLoanReportCard(r)+timReportCard(r)+managerSummary+openPasses+shiftCard+shape +pathCard+derbyGrowth+lesson+(shortcuts?'<div class="report-shortcuts" role="group" aria-label="Разделы протокола">'+shortcuts+'</div>':'')+(r.stormDelay&&Number.isInteger(r.stormDelay.minute)?'<p class="fixture-weather-guide"><b>'+r.stormDelay.minute+'′ · Пауза из-за грозы.</b> Матч продолжился с того же счёта.</p>':'')+(r.penalties?'<p><b>Пенальти: '+r.penalties.join(' : ')+'</b></p>':'')+(r.partial?'<p class="muted">Начало матча было до этой версии. Показаны только сохранённые ходы.</p>':'')+
 (r.goalMind?.length?'<details class="form-details"><summary>Как гол изменил состояние игроков</summary><ul>'+r.goalMind.map(x=>'<li>'+e(x.name)+': '+Presentation.goalChanges(x.change).map(c=>c.name.toLowerCase()+' '+c.text).join(' · ')+'</li>').join('')+'</ul></details>':'')+
 (r.missMind?.length?'<details class="form-details"><summary>Упущенные верные моменты</summary><p>Первый такой промах за матч влияет на состояние игрока. Сейв вратаря и блок защитника не считаются промахом.</p><ul>'+r.missMind.map(x=>'<li>'+e(x.name)+' · уверенность −'+fmt(x.lost)+'</li>').join('')+'</ul></details>':'')+
 (r.leagueSlump?.length?'<details class="form-details"><summary>Три поражения подряд: снижение мотивации</summary><p>В городе доступны отдых и спортивный психолог. Следующее поражение в этой серии не повторяет штраф.</p><ul>'+r.leagueSlump.map((x,i)=>'<li><div class="row spread"><span>'+e(x.name)+' · −'+fmt(x.loss)+' мотивации</span>'+(slumpPlayer(x)?btn('slumpRoute:'+i,'К спортивному психологу','quiet'):'')+'</div></li>').join('')+'</ul></details>':'')+
 (r.titleMorale?'<p><b>Победа в финале:</b> вышедшим на поле до +20 настроения и до +15 уверенности. Штраф за промах в серии сохраняется.</p>':'')+
 (r.xpAwards?.length?'<details class="form-details match-xp"><summary>Опыт за матч · '+r.xpAwards.length+' игроков</summary><ul>'+r.xpAwards.map(x=>{const labels=Cinema.unlockedLabels(x);return '<li><b>'+e(x.name)+'</b> · +'+x.gain+' опыта'+(x.after>x.before?' · уровень '+x.before+' → '+x.after:'')+(labels.length?'<br><b>Открыто:</b> '+labels.map(e).join(', '):'')+'</li>';}).join('')+'</ul></details>':'')+
 (r.benchMorale?.length?'<p>Не вышли на поле: '+r.benchMorale.map(x=>e(x.name)+' · мотивация −'+Math.round(x.loss*10)/10).join(' · ')+'</p>':'')+
 (r.substitutions.length?'<p>Замены: '+r.substitutions.map(x=>e(x.out)+' → '+e(x.in)+reportSubstitutionForecast(x.forecast)).join(' · ')+'</p>':'')+
 (r.turns.length?'<h3 id="report-turns-title" tabindex="-1">Ходы и счёт</h3><ol class="report-turns">'+r.turns.map(x=>'<li'+(academyEvents.has(x.event)?' data-academy-turn="'+x.event+'"':'')+(prepPass?.event===x.event?' data-district-reset-turn':'')+(MatchReport.districtCrowdHold(r,x)?' data-crowd-hold-turn="'+x.event+'"':'')+(openingMoment?.event===x.event?' data-yard-opening-turn':'')+(bypassMoment?.event===x.event?' data-yard-bypass-turn':'')+(yardRoleMoment===x.event?' data-yard-role-moment'+(point?.event===x.event||firstYardGoal?.event===x.event||yardRolePass?.event===x.event?'':' tabindex="-1"'):'')+(firstYardGoal?.event===x.event?' data-yard-first-goal'+(point?.event===x.event?'':' tabindex="-1"'):'')+(yardRolePass?.event===x.event?' data-yard-role-pass'+(point?.event===x.event?'':' tabindex="-1"'):'')+(point?.event===x.event?' id="report-lesson-turn" tabindex="-1"':firstAction!==null&&firstAction===x.event?' id="report-recruit-turn" tabindex="-1"':scoutEvent!==null&&scoutEvent===x.event?' id="report-district-pass" tabindex="-1"':openEvents.has(x.event)?' id="report-open-district-'+x.event+'" tabindex="-1"':shift?.event===x.event?' id="report-district-half" tabindex="-1"':audition?.event===x.event?' id="report-audition-turn" tabindex="-1"':'')+' class="'+(x.goal?'report-goal':'')+'"><div class="row spread"><strong>'+x.minute+'′ · '+e(x.actor)+(prepPass?.event===x.event?' · Пас для совместного разбора':yardRoleMoment===x.event?' · Личная задача выполнена':scoutEvent!==null&&scoutEvent===x.event?' · Пас, который отметил тренер':openEvents.has(x.event)?' · Пас: '+e(openEvents.get(x.event).name):audition?.event===x.event?' · Тренер отметил эпизод':'')+'</strong><span class="tag">'+(x.goal?'Гол · ':'')+x.score.join(' : ')+'</span></div><div class="report-events"><div><small>Наш ход</small>'+event(x.our)+linkGain(x)+captainQuote(x)+crowdQuote(x)+'</div><div><small>Ответ соперника</small>'+event(x.reply)+advanceFact(x)+'</div></div>'+goalDiagram(x)+yardReadDiagram(r,x)+yardOpeningDiagram(r,x)+(prepDiagram(x)||(MatchReport.yardBypassMap(r,x)?districtPassDiagram(x,MatchReport.yardBypassMap(r,x)):scoutEvent!==null&&scoutEvent===x.event||openEvents.has(x.event)||audition?.event===x.event&&audition.key==='link'||r.yardRole==='MF'&&yardRoleMoment===x.event||yardRolePass?.event===x.event?districtPassDiagram(x):''))+'</li>').join('')+'</ol>':'')+
 (r.series?.length?'<h3 id="report-series-title" tabindex="-1">Серия пенальти</h3>'+penaltyLog(MatchReport.seriesRows(r.series,r.penalties)):'')+'</section>';
}
function cupPage(){
 const l=League.ensure(s),c=Cup.ensure(s),f=Cup.next(s),ready=Cup.available(s);
 const help=f?(ready?'Один матч на выбывание. При ничьей играем дополнительное время, затем пенальти.':League.available(s)?'Сегодня матч чемпионата. Кубок доступен в ближайший свободный день.':'Матч будет доступен с '+f.day+'-го игрового дня.'):'Кубок завершён.';
 const result=c.finished?(c.winner==='ray'?'Атлетик Рэй выиграл кубок!':'Победитель: '+League.club(c.winner).name):'';
 const label=x=>League.club(x).name;
 const schedule=Cup.names.map((name,index)=>{
   const pairs=c.rounds[index]??[];
   return '<section class="panel cup-round"><h2>'+name+'</h2>'+(pairs.length?'<ul>'+pairs.map(x=>'<li class="'+([x.home,x.away].includes('ray')?'our-pair':'')+'"><div>'+label(x.home)+'</div><div>'+label(x.away)+'</div><small>'+(x.score?x.score.join(' : ')+(x.penalties?' · пенальти '+x.penalties.join(' : '):x.extra?' · доп. время':''):'Матч не сыгран')+'</small>'+(x.winner?'<strong>Прошёл: '+label(x.winner)+'</strong>':'')+'</li>').join('')+'</ul>':'<p class="muted">Участники определятся после предыдущего раунда.</p>')+'</section>';
 }).join('');
 const nextStep=ready?btn('cupmatch','Играть матч кубка','primary'):f?(League.available(s)?btn('openLeague','К матчу чемпионата','primary'):btn('advance','Следующий день','primary')):'';
 root.innerHTML='<div class="subhead"><div class="eyebrow">'+League.division(l.level).name+' · Сезон '+l.number+'</div><h1>Кубок</h1></div>'+seasonNav(true)+'<section class="panel cup-next"><div class="eyebrow">'+(c.finished?'Итоги кубка':f.title)+'</div><h2>'+(result||'Следующий соперник: '+f.opponent.name)+'</h2><div class="actions fixture-actions">'+nextStep+(c.cupCash?'<span class="tag">Награды кубка '+c.cupCash+' ◈</span>':'')+'</div><p>'+help+'</p>'+(f?.opponent?'<details class="form-details fixture-details"><summary>Условия матча и тактика</summary>'+fixtureWeather(f)+'<p>Тактика соперника: <b>'+f.opponent.style+'</b>. '+Tactics.rivals[Tactics.rivalKey(f.opponent.style)].tip+'</p></details>':'')+'</section><div class="cup-grid">'+schedule+'</div>';
}
function bar(n,v,red=false){return '<div class="stat"><div class="row spread"><span>'+n+'</span><b>'+fmt(v)+'</b></div><div class="bar'+(red?' red':'')+'"><span style="width:'+F.clamp(v)+'%"></span></div></div>'}
const signatures={GK:'Руки титана · сейв',DF:'Стальной заслон · отбор',MF:'Пас вразрез · комбинация',FW:'Удар дракона / Призрачная обводка'};
function portrait(p){return Manga.face(p,'home')}
function clubKits(){
 const k=F.clubKit(s);
 return '<section class="panel club-tactics"><div class="row spread"><h2>Форма клуба</h2><span class="tag">'+F.kits[k].name+'</span></div><p class="muted">'+(s.kitUnlocked?'Комплект меняет только вид игроков в следующем матче.':'Два дополнительных комплекта откроются после истории Виктории в магазине.')+'</p>'+
 '<div class="row club-kits">'+Object.entries(F.kits).filter(([id])=>id==='classic'||s.kitUnlocked).map(([id,x])=>'<button data-action="equipKit:'+id+'" aria-pressed="'+(k===id)+'"><i aria-hidden="true" style="--kit:'+x.main+'"></i>'+x.name+'</button>').join('')+'</div></section>';
}
function tacticPair(){
 if(!s.campaign?.results?.city)return null;
 return PairDrill.tacticalPair(s,Squad.matchPlan(s,s.formation,true)?.slots,officialKickoff());
}
function planPanel(){
 const cur=Tactics.read(s.playStyle),pair=tacticPair();
 const progress=PairDrill.latestTraining(s,s.playStyle),pairNames=progress?[progress.id,progress.other].map(id=>Squad.known(s,id)?.name):[];
 const cue={wide:'точным навесом',possession:'коротким пасом',counter:'пасом на ход'};
 const progressNote=progress&&pairNames.every(Boolean)?'<p class="road-choice-receipt"><b>'+pairNames.map(reportEscape).join(' и ')+' · '+progress.hit+'/5</b> · '+(progress.match?'Связка сработала в лиге на '+progress.match.minute+'′.':'Попробуй связку в лиге '+cue[s.playStyle]+'.')+'</p>':'';
 return '<section class="panel club-tactics"><div class="row spread"><h2>План на матч</h2><span class="tag">По умолчанию: '+cur.name+'</span></div><p class="muted">Расстановка задаёт позиции, тактика меняет движение и вероятности. План можно поменять в перерыве, не меняя настройку клуба.</p><div class="plan-grid">'+Object.entries(Tactics.plans).map(([k,v])=>'<button data-action="tactic:'+k+'" aria-pressed="'+(v===cur)+'"><b>'+v.name+'</b><small>'+v.description+'</small></button>').join('')+'</div>'+(pair?'<div class="row spread"><p><b>'+pair.label+'</b><br>'+reportEscape(Squad.known(s,pair.id).name)+' и '+reportEscape(Squad.known(s,pair.other).name)+'</p>'+btn('tacticPair','На парную тренировку','quiet')+'</div>':'')+progressNote+'</section>';
}
function skillRow(p,k,v,forecast){
 if(k==='composure'){
  return '<div class="skill"><span>Самообладание</span><strong>'+fmt(v)+'</strong><small>Помогает при пенальти. Растёт после зачёта пенальти.</small></div>';
 }
 if(k==='endurance'){
  const saving=Math.round((1-F.effortFactor(p))*1000)/10;
  return '<div class="skill-record"><div><b>Выносливость</b><small>Снижает расход энергии за ход</small></div><div><span>'+fmt(v)+'</span><small>'+saving.toString().replace('.',',')+'% экономии</small></div></div>';
 }
 const t=F.skillTrend(p,k,s.day),d=Math.round(t.delta*100)/100;
 const label=t.rest?'Восстановление':t.days===0?'Без перерыва':t.days+' дн. без нагрузки';
 const sign=d>0?'+':d<0?'−':'';
 return '<div class="skill-record"><div><b>'+sn[k]+'</b><small>'+label+'</small></div><div><span>'+fmt(v)+' / <b>'+fmt(F.skill(p,k,forecast))+'</b></span><small class="'+(d<0?'skill-down':d>0?'skill-up':'')+'">'+(d?sign+Math.abs(d).toFixed(2).replace('.',','):'0,00')+' за день</small></div></div>';
}
function playerStatePanel(p,forecast){
 const badges=F.playingStates(p,forecast);
 if(!badges.length)return '';
 const need=F.recoveryNeed(p);
 return '<section class="player-state-panel"><h3>Состояние футболиста</h3><ul>'+badges.map(x=>'<li><b>'+x.label+'</b><small>'+x.reason+'</small></li>').join('')+'</ul>'+
  '<p class="muted">Это игровое состояние, не диагноз. Оно объясняет показатели, а не добавляет штраф.</p>'+
  (need?btn('clubRecovery:'+p.id,need.place==='psych'?'Маршрут к психологу':'Маршрут домой','quiet'):'')+'</section>';
}
function formReasons(p,weather){
 const k={FW:'shot',MF:'pass',DF:'tackle',GK:'save'}[p.role],x=F.skillFactors(p,k,weather);
 const factors=[['Форма в последние дни',x.form],['Настроение, мотивация, уверенность и стресс',x.psych],['Энергия',x.energy],['Реакция на погоду',x.weather],['Концентрация',x.focus],['Игровое повреждение',x.strain]];
 return '<details class="form-details"><summary>Почему меняется '+sn[k].toLowerCase()+'?</summary><p>Базовый навык <b>'+fmt(x.base)+'</b>, в прогнозе «'+weather+'» <b>'+fmt(x.value)+'</b>. Эффекты перемножаются, а не складываются.</p><dl>'+factors.filter(([,v])=>Math.abs(v-1)>=.005).map(([name,v])=>{
  const delta=Math.round((v-1)*100);return '<div><dt>'+name+'</dt><dd class="'+(delta<0?'skill-down':'skill-up')+'">'+(delta>0?'+':'')+delta+'%</dd></div>';
 }).join('')+'</dl><p class="muted">Усталость на поле дополнительно снижает навык. Здесь показан прогноз до матча.</p></details>';
}
function playerRating(p,forecast){
 const now=F.profileRating(p),effective=F.profileRating(p,forecast),initial=fmt(p.ovr);
 return '<section class="divider player-rating"><h3>Рейтинг и потенциал</h3><dl><div><dt>Рейтинг базовых навыков</dt><dd>'+fmt(now)+'</dd></div><div><dt>Эффективный рейтинг</dt><dd>'+fmt(effective)+'</dd></div><div><dt>Стартовый рейтинг</dt><dd>'+initial+'</dd></div><div><dt>Предел роста навыка</dt><dd>'+fmt(F.potential(p))+'</dd></div></dl><p class="muted">Учитываются три навыка позиции. Эффективный рейтинг рассчитан перед матчем при прогнозе «'+reportEscape(forecast)+'» и может меняться от формы, усталости и настроения.</p></section>';
}
function playerProgress(p){
 const x=PlayerStats.progress(p),label=x.max?'Максимальный уровень':x.toward+' / 100 опыта до следующего уровня';
 return '<section class="divider career-progress"><div class="row spread"><b>Уровень '+x.level+'</b><small>'+label+'</small></div>'+
  (x.max?'':'<progress max="100" value="'+x.toward+'" aria-label="Опыт до следующего уровня">'+x.toward+' из 100</progress>')+
  '<p class="muted">+30 опыта за выход на поле в завершённом матче лиги, кубка или мирового финала. За первый зачёт от 80% за день: ещё до 10 опыта. Уровень не заменяет навыки и зачёты приёмов.</p></section>';
}
function playerSeason(p){
 const a=PlayerStats.current(s,p.id);
 return '<section class="divider player-season"><h3>Личная статистика сезона</h3>'+(a.tracked?'<dl>'+[[a.goals,'Голы'],[a.shots,'Удары'],[a.completed+' / '+a.passes,'Точные пасы'],[a.tackles,'Отборы'],[a.saves,'Сейвы']].map(([n,k])=>'<div><dt>'+k+'</dt><dd>'+n+'</dd></div>').join('')+'</dl><p class="muted">Учтено официальных матчей: '+a.tracked+'. Серии пенальти и товарищеские встречи не учитываются.</p>':'<p class="muted">Данные появятся после завершённого официального матча. Старые игры без записи действий не пересчитываются.</p>')+'</section>';
}
function mindForecast(p){
 const {delta,base}=F.overnightMind(p),names={happy:'Настроение',mot:'Мотивация',conf:'Уверенность',stress:'Стресс',focus:'Концентрация'};
 const change=n=>{const x=Math.round(n*10)/10;return x===0?'0':(x>0?'+':'−')+Math.abs(x).toLocaleString('ru-RU');};
 return '<details class="form-details"><summary>Как изменится состояние к утру?</summary><p>Если ничего больше не произойдёт: состояние постепенно возвращается к личной норме. Высокий стресс может замедлить восстановление концентрации и мотивации. Отдых и спортивный психолог доступны в городе.</p><dl>'+Object.entries(names).map(([k,name])=>'<div><dt>'+name+'</dt><dd><b>'+change(delta[k])+'</b> · норма '+base[k]+'</dd></div>').join('')+'</dl></details>';
}
function benchMind(p,isStarter){
 if(isStarter)return '';
 const q=Squad.benchMoraleStatus(s,p);
 const text={
  recovery:'На восстановлении. Если не войдёт на поле, мотивация не снизится.',
  suspended:'За пропуск по дисквалификации мотивация не снижается.',
  cooldown:'Ранее потерял мотивацию из-за отсутствия на поле. Повторный штраф возможен с дня '+q.day+'.',
  eligible:q.loss>0?'Если не выйдет на поле в официальном матче, потеряет до '+Math.round(q.loss*10)/10+' мотивации. Выход на замену защищает от штрафа.':'Мотивация сейчас на нуле: штраф ничего не изменит.'
 }[q.reason];
 return text?'<p class="muted bench-mind"><b>Мотивация запасного.</b> '+text+'</p>':'';
}
let benchRole='all',benchReady=false,comparisonId=null;
function availability(p){
 if(F.inRehab(p,s.day))return 'Восстановление до дня '+p.injuryUntil;
 if(Squad.suspension(s,p.id))return 'Пропустит следующий официальный матч';
 return null;
}
function compareBench(sub,options,forecast){
 const p=sub.p,q=options.find(x=>x.id===comparisonId);
 if(!options.length)return '<p class="muted">На этой позиции нет запасных.</p>';
 const c=q?'<div class="bench-comparison"><div class="compare-head"><span>Показатель</span><strong>'+reportEscape(p.name)+'</strong><strong>'+reportEscape(q.name)+'</strong></div>'+
 [['Энергия',p.energy,q.energy],['Рейтинг на эту погоду',F.profileRating(p,forecast),F.profileRating(q,forecast)],['Форма, %',p.form*100,q.form*100],...(marketSkills[sub.role]||[]).map(k=>[sn[k],F.skill(p,k,forecast),F.skill(q,k,forecast)])].map(([label,a,b])=>'<div class="compare-row"><span>'+label+'</span><b>'+fmt(a)+'</b><b>'+fmt(b)+'</b></div>').join('')+
 '<p class="muted">Навыки рассчитаны для прогноза «'+forecast+'».</p>'+
 (availability(q)?'<p role="status">'+availability(q)+'</p>':btn('startswap:'+lineSlot+':'+q.id,'Поставить в стартовый состав','primary'))+'</div>':'';
 return '<div class="row" role="group" aria-label="Сравнить с запасным">'+options.map(x=>'<button data-action="compareBench:'+x.id+'" aria-pressed="'+(x.id===comparisonId)+'">'+reportEscape(x.name)+'</button>').join('')+'</div>'+c;
}
function recoveryPanel(){
 const rows=Squad.pool(s).flatMap(p=>{const need=F.recoveryNeed(p);return need?[{p,need}]:[];})
 .sort((a,b)=>Number(b.need.sustained)-Number(a.need.sustained)||b.p.stress-a.p.stress||a.p.mot-b.p.mot);
 if(!rows.length)return '';
 return '<section class="panel club-recovery"><div class="row spread"><h2>Кому нужен отдых</h2><span class="tag">Игроков: '+rows.length+'</span></div><p class="muted">Показано игровое состояние. Подбор маршрута не запускает занятие и не тратит время.</p><ul>'+rows.map(({p,need})=>'<li><div><b>'+reportEscape(p.name)+'</b><small>'+[need.stress?'Стресс '+fmt(p.stress):'',need.mot?'Мотивация '+fmt(p.mot):'',need.energy?'Энергия '+fmt(p.energy):'',need.sustained?'Состояние держится несколько игровых дней':''].filter(Boolean).join(' · ')+'</small></div>'+btn('clubRecovery:'+p.id,need.place==='psych'?'К психологу':'Маршрут домой','quiet')+'</li>').join('')+'</ul></section>';
}
let benchOpen=false,teamCityTrial=false,teamLineupContext=null;
function teamWeatherContext(state,context){
 const league=League.next(state),kind=context?.kind;
 const fixture=kind==='cup'?Cup.next(state):kind==='league'?league:null;
 if(context?.key&&fixture?.key===context.key&&Object.hasOwn(F.weather,fixture.weather)){
  return {weather:fixture.weather,label:kind==='cup'?'Кубок':'Лига',back:kind};
 }
 return {weather:league?.weather||state.weather,label:'',back:null};
}
function careerBootsCard(weather){
 if(psel().id!=='P09'||!Story.careerProgression(s)?.cityAccess)return '';
 const active=F.chosenCareerBoots(s),blocked=!!MatchSave.read(s);
 return '<section class="panel" aria-labelledby="career-boots-heading"><h2 id="career-boots-heading" tabindex="-1">Бутсы героя</h2><p>Работают в матчах лиги. Сравни длину шага при прогнозе на этот тур. Зимняя пара помогает на снегу, но мешает на сухом и мокром поле.</p><div class="city-arrival-stops">'+
  Object.entries(F.careerBoots).map(([id,q])=>{
   const owns=F.ownCareerBoots(s,id),d=Math.round((F.careerBootsGrip(id,weather)-1)*100);
   const locked=!owns&&!F.careerBootsUnlocked(s,id);
   const action=owns?'careerBootsEquip':'careerBootsBuy',loss=blocked||id===active||locked||!owns&&s.coins<q.cost;
   return '<div><b>'+q.label+'</b><small>По прогнозу: '+(d>0?'+':'')+d+'% к длине шага</small>'+(locked?'<small>Откроется после результата 80% в спринте героя.</small>':'')+
    '<button type="button" class="quiet" data-action="'+action+':'+id+'"'+(loss?' disabled':'')+'>'+(id===active?'Надеты':owns?'Надеть':locked?'Пока недоступны':'Купить · '+q.cost+' ◈')+'</button></div>';
  }).join('')+'</div></section>';
}
function team(){
 const benchDisclosure=root.querySelector('.team-bench');if(benchDisclosure)benchOpen=benchDisclosure.open;
 const wx=teamWeatherContext(s,teamLineupContext);
 const p=psel(),forecast=wx.weather,cn=F.condition(p,forecast),slots=Squad.shape(s),form=Squad.form[s.formation],sub=Number.isInteger(lineSlot)?slots[lineSlot]:null,starterSet=new Set(slots.map(p=>p.id));
 const captain=Squad.clubCaptain(s),injured=Squad.pool(s).filter(x=>F.inRehab(x,s.day)),suspended=Squad.pool(s).filter(x=>Squad.suspension(s,x.id)),bench=Squad.pool(s).filter(z=>!starterSet.has(z.id));const shownBench=bench.filter(x=>(benchRole==='all'||x.role===benchRole)&&(!benchReady||!availability(x)));const weatherEffect=p.like===forecast?'Любимая погода':p.dislike===forecast?'Не любит эту погоду':'Нейтральная погода';
 root.innerHTML='<div class="row spread subhead"><div><div class="eyebrow">Атлетик Рэй · Раздевалка</div><h1>Состав клуба</h1></div><span class="tag">'+form.name+(wx.label?' · '+wx.label:'')+' · прогноз: '+cap(forecast)+'</span>'+btn('openAbilities','Приёмы','quiet')+(teamCityTrial?btn('backFromCityLineup','К зачёту Алекса','quiet'):
  wx.back?btn('backFromLineupFixture',wx.back==='cup'?'К матчу Кубка':'К туру лиги','quiet'):'')+'</div>'+'<div class="grid team-grid"><section class="panel lineup-card"><div class="row spread"><h2>Расстановка</h2><span class="tag">Капитан: '+captain.name+'</span></div><div class="row formations">'+Object.entries(Squad.form).map(([k,v])=>'<button data-action="shape:'+k+'" aria-pressed="'+(s.formation===k)+'">'+v.name+'</button>').join('')+'</div><div class="lineup-selection"><div><strong>'+reportEscape(p.name)+'</strong><small>'+rk[p.role]+' · энергия '+fmt(p.energy)+'</small></div>'+btn('playerCard','Карточка','quiet')+'</div><div class="lineup-visual"><svg viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lineupGrass" x2=".9" y2="1"><stop stop-color="#285f4b"/><stop offset="1" stop-color="#153b37"/></linearGradient></defs><path fill="url(#lineupGrass)" d="M0 0h600v350H0z"/><g fill="none" stroke="#b8e0cd8c" stroke-width="2"><path d="M17 14h566v322H17zM17 144h566M17 14h566m-190 0v57H208V14m120 0v21h-57V14m-62 322v-52h185v52m-123 0v-22h57v22"/><circle cx="300" cy="144" r="40"/></g></svg>'+slots.map((v,i)=>'<button type="button" class="line-pin '+(v.id===p.id?'selected':'')+'" data-action="slot:'+i+'" style="--x:'+(10+(v.y-5)*80/58)+';--y:'+(90-(v.x-6)*1.78)+'" aria-label="'+v.p.name+' · '+rk[v.role]+'"><b>'+Squad.shirt(v.id,i+1)+'</b><span>'+v.p.name.split(' ').at(-1)+(Squad.suspension(s,v.id)?' ▪':'')+'</span></button>').join('')+'</div>'+
 (sub?'<div class="line-replace"><h3>Позиция '+rk[sub.role]+' · '+reportEscape(sub.p.name)+'</h3><p class="muted">Сравнение не меняет состав. Если игрок подходит, отдельно поставь его в старт.</p>'+compareBench(sub,bench.filter(q=>q.role===sub.role),forecast)+'</div>':'')+
 '<details class="team-bench"'+(benchOpen?' open':'')+'><summary>Запасные · '+shownBench.length+' из '+bench.length+'</summary><div class="row spread"><button data-action="benchReady" aria-pressed="'+benchReady+'">Только готовые</button></div><div class="row pen-lanes" role="group" aria-label="Позиция запасных">'+Object.entries(positionNames).map(([v,n])=>'<button data-action="benchRole:'+v+'" aria-pressed="'+(benchRole===v)+'">'+n+'</button>').join('')+'</div><div class="bench-list">'+shownBench.map(q=>btn('pick:'+q.id,'<b>'+reportEscape(q.name)+'</b><small>'+rk[q.role]+' · энергия '+fmt(q.energy)+(availability(q)?' · '+availability(q):'')+'</small>','quiet')).join('')+(shownBench.length?'':'<p class="muted">По этим фильтрам никого нет.</p>')+'</div></div></section>'+
 '<section class="panel player-card" id="player-card" tabindex="-1" aria-label="Карточка игрока"><div class="row">'+portrait(p)+'<div><div class="eyebrow">'+rk[p.role]+' · '+(F.inRehab(p,s.day)?'Восстановление':Squad.suspension(s,p.id)?'Дисквалифицирован':starterSet.has(p.id)?'Старт':'Запас')+'</div><h2>'+p.name+'</h2><p class="muted">'+p.age+' лет · '+cap(p.trait)+'</p><small>'+weatherEffect+': '+forecast+'</small>'+(p.academyEntry?'<p class="muted">Из академии: '+p.academyEntry.score+' из 3 · просмотр в день '+p.academyEntry.trialDay+' · в составе с дня '+p.academyEntry.joinedDay+' · бесплатно.</p>':'')+'<p class="signature">✦ '+signatures[p.role]+'</p>'+(captain.id===p.id?'<span class="tag">Капитан</span>':starterSet.has(p.id)?btn('appointCaptain:'+p.id,'Назначить капитаном','quiet'):'')+'</div></div><div class="divider"><div class="row spread"><b>Текущая форма</b><span>'+fmt(p.form*100)+'%</span></div>'+bar('Энергия',p.energy)+bar('Счастье',cn.happy)+bar('Мотивация',p.mot)+bar('Уверенность',p.conf)+bar('Концентрация',cn.focus)+bar('Стресс',cn.stress,true)+'</div><div class="divider"><div class="row spread"><b>Навык</b><small>Базовый / при прогнозе</small></div>'+Object.entries({...p.skills,endurance:F.endurance(p),composure:F.composure(p)}).map(([k,v])=>skillRow(p,k,v,forecast)).join('')+'</div>'+playerStatePanel(p,forecast)+formReasons(p,forecast)+mindForecast(p)+benchMind(p,starterSet.has(p.id))+playerRating(p,forecast)+playerProgress(p)+playerSeason(p)+(learnPass(p)+learnSprintMove(p)+learnKeeperWings(p)+learnComet(p)+learnGranite(p))+(p.low>=2?'<p class="divider">У игрока держится высокая нагрузка. В городе доступны отдых и спортивный психолог.</p>':'')+'</section></div>'+cityRoleControls()+(suspended.length?'<p class="panel ban-status" role="status"><b>Пропустят следующий официальный матч:</b> '+suspended.map(x=>x.name).join(', ')+'. Игра подберёт замену из доступных. Товарищеский матч не снимает пропуск.</p>':'')+(injured.length?'<p class="panel ban-status"><b>Восстановление:</b> '+injured.map(x=>x.name+' · вернётся в день '+x.injuryUntil).join('; ')+'. Срок можно сократить в клинике.</p>':'')+recoveryPanel()+planPanel()+clubKits()
 root.innerHTML+=careerBootsCard(forecast);
}
let abilityFrom='team',abilityAll=false,abilityMode='any',abilityBackAction='openAbilities';
const abilityModes=Object.freeze({any:'Все типы',active:'Активные',passive:'Пассивные',locked:'Закрытые'});
const hardAbilityDrills=new Set(['thunder','phoenix','shield','keeperdome','keeperguard']);
function abilityPracticeActions(q,p){
 if(!q.training||q.status==='other')return '';
 const practice=btn('abilityDrill:'+q.key,'Бесплатная проба','quiet');
 if(q.status!=='locked')return practice;
 const block=MatchSave.read(s)?'Сначала закончи или отмени сохранённый матч.':trainingBlock(p.id,q.training);
 return '<div class="row">'+practice+(block?'':btn('abilityRated:'+q.key,hardAbilityDrills.has(q.key)?'К сложному зачёту':'К зачёту','primary'))+'</div>'+
 '<small class="muted ability-trial-note">'+(block?'Зачёт недоступен: '+block:'Проба не засчитывается. Энергия тратится только при принятии результата зачёта.')+'</small>';
}
function abilitiesPage(){
 const p=psel(),status={basic:'Базовый',learned:'Изучен',locked:'Пока закрыт',other:'Другая позиция',pair:'Парный'};
 const base=Abilities.list(F,s,p,abilityAll);
 const selects={any:()=>true,active:q=>!q.passive,passive:q=>q.passive===true,locked:q=>q.status==='locked'};
 const rows=base.filter(selects[abilityMode]);
 const chips='<div class="ability-filters" role="group" aria-label="Тип приёма">'+Object.entries(abilityModes).map(([k,label])=>
  '<button class="quiet" data-action="abilityMode:'+k+'" aria-pressed="'+(k===abilityMode)+'">'+label+' <small>'+base.filter(selects[k]).length+'</small></button>').join('')+'</div>';
 root.innerHTML='<div class="row spread subhead"><div><div class="eyebrow">Атлетик Рэй</div><h1>Приёмы</h1></div>'+btn('closeAbilities',abilityFrom==='academy'?'В академию':'К составу','quiet')+'</div>'+
 '<section class="panel"><div class="row spread"><label>Игрок <select id="ability-hero">'+Squad.pool(s).map(q=>'<option value="'+q.id+'"'+(q.id===p.id?' selected':'')+'>'+reportEscape(q.name)+'</option>').join('')+'</select></label><div class="row" role="group" aria-label="Какие приёмы показать"><button data-action="abilityFilter:own" aria-pressed="'+(!abilityAll)+'">Для игрока</button><button data-action="abilityFilter:all" aria-pressed="'+abilityAll+'">Все '+Abilities.count+'</button></div></div>'+
 chips+'<p class="muted">Показано '+rows.length+' из '+base.length+' доступных в этой версии. Один активный фирменный приём на игрока за матч. Пассивные включаются по условиям и не тратят этот лимит. Погода и выносливость меняют расход активного приёма.</p>'+
 '<div class="ability-catalogue">'+rows.map(q=>{const v=Cinema.moves[q.key];return '<article class="ability-entry" tabindex="-1" data-ability-card="'+q.key+'"><div class="row spread"><h2>'+v.label+'</h2><span class="tag">'+(q.passive&&q.status==='learned'?'Пассивный':status[q.status])+'</span></div><p><b>'+q.roles.map(x=>positionNames[x]).join(' / ')+'</b> · '+q.cost+(q.partner?' на игрока':'')+' баз. энергии</p><p>'+q.when+'</p>'+
 (q.status==='locked'?'<p class="muted"><b>Как открыть:</b> '+q.unlock+'</p>':'')+
 (q.progress.length?'<ul class="ability-milestones" aria-label="Прогресс приёма">'+q.progress.map(x=>'<li><span>'+x.label+'</span><b>'+x.have+x.unit+' / '+x.need+x.unit+'</b><small>'+ (x.have>=x.need?'Выполнено':'Ещё '+(x.need-x.have)+x.unit)+'</small></li>').join('')+'</ul>':'')+
 abilityPracticeActions(q,p)+'</article>';}).join('')+(rows.length?'':'<p role="status">Для этого игрока здесь пока нет приёмов. Выбери другой тип или другого игрока.</p>')+'</div></section>';
}
const positionNames={all:'Все',GK:'Вратарь',DF:'Защита',MF:'Полузащита',FW:'Нападение'};
const marketSkills={GK:['save','hold','pace'],DF:['tackle','hold','pace'],MF:['pass','hold','dribble'],FW:['shot','dribble','pace']};
function market(){
 Squad.ensure(s);
 const wx=League.next(s)?.weather??s.weather;
 const filter='<div class="market-control"><label for="market-position">Позиция</label><select id="market-position">'+Object.entries(positionNames).map(([k,v])=>'<option value="'+k+'"'+(marketRole===k?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
 const list=Market.roster.filter(x=>marketRole==='all'||x.row[3]===marketRole).map(x=>{
  const p=F.profile(x.row),mine=Market.signed(s,x.id);
  const price=x.fee-Market.cityTrialBuyCredit(s,x.id);
  return '<article class="market-card"><div class="market-avatar">'+portrait(p)+'</div><div><span class="market-kicker">'+positionNames[p.role]+' · Возраст: '+p.age+'</span><h2>'+p.name+'</h2><div class="market-kicker">Рейтинг '+p.ovr+' · потенциал '+x.potential+'</div><span class="market-price">'+(s.campaign?.cityTrialLoan?.id===x.id&&!s.campaign.cityTrialLoan.receipt?'Пробная аренда':mine?'В составе':price+' ◈')+'</span></div>'+btn('offer:'+x.id,mine?'Условия продажи':'Отчёт скаута','quiet')+'</article>';
 }).join('');
 const loan=s.campaign?.cityTrialLoan,loanProof=loan?.receipt?Market.cityTrialLoanReport(s,MatchReport.find(s,loan.receipt.matchId)):null;
 const credit=loan?.id?Market.cityTrialBuyCredit(s,loan.id):0;
 const trialReceipt=loan?'<p class="road-choice-receipt" data-city-trial-loan><b>'+reportEscape(loan.name)+'</b> · пробный тур '+loan.round+' · '+loan.fee+' ◈. '+
  (loan.receipt?(loan.receipt.played?'Сыграл и вернулся в свой клуб.':'Не вышел на поле и вернулся в свой клуб.'):'Можно поставить в состав на этот тур.')+
  (credit?' До конца сезона при выкупе зачтутся '+credit+' ◈.':'')+
  (loanProof?btn('cityTrialReport:'+reportEscape(loan.receipt.matchId),'Протокол пробного тура','quiet'):'')+'</p>':'';
 const history=(s.marketHistory??[]).slice(0,6);
 root.innerHTML='<div class="row spread subhead"><div><div class="eyebrow">Офис клуба · Атлетик Рэй</div><h1>Трансферы</h1></div><div class="market-balance"><span class="tag">Бюджет <b>'+s.coins+' ◈</b></span><span class="tag">Состав '+Squad.pool(s).length+' / '+Market.limit+'</span></div></div>'+trialReceipt+filter+'<div class="market-grid market-players">'+list+'</div>'+(history.length?'<section class="panel market-history"><h2>Журнал клуба</h2><ul>'+history.map(e=>'<li><span>День '+e.day+' · '+(e.type==='in'?'Подписан ':'Продан ')+e.name+'</span><strong>'+(e.type==='in'?'−':'+')+e.fee+' ◈</strong></li>').join('')+'</ul></section>':'');
 if(!offerId)return;
 const o=Market.find(offerId);if(!o){offerId=null;return}
 const mine=Market.signed(s,o.id), q=mine?Market.exitQuote(s,o.id):Market.quote(s,o.id),p=mine?Squad.known(s,o.id):F.profile(o.row);
 const candidates=Squad.shape(s).filter(z=>z.role===p.role&&z.id!==p.id).map(z=>z.p), compare=candidates.sort((a,b)=>a.ovr-b.ovr)[0];
 const details='<p class="muted">'+reportEscape(o.note)+'</p><dl class="market-values"><dt>Любит</dt><dd>'+cap(p.like)+'</dd><dt>Не любит</dt><dd>'+cap(p.dislike)+'</dd><dt>Потенциал</dt><dd>'+o.potential+'</dd></dl>'+
  '<p>Матчевый прогноз: <b>'+cap(wx)+'</b>. '+(compare?'Сравнение с '+compare.name+' (стартовый состав).':'')+'</p><ul class="market-compare">'+marketSkills[p.role].map(k=>'<li><span>'+sn[k]+'</span><b>'+fmt(F.skill(p,k,wx))+(compare?' / '+fmt(F.skill(compare,k,wx)):'')+'</b></li>').join('')+'</ul>';
 const trial=Market.cityTrialLoanOffer(s,o.id,League.next(s));
 const trialControl=trial?'<p><b>Пробная аренда · '+trial.fee+' ◈.</b> В заявке на тур '+trial.round+'; затем вернётся в свой клуб. Покупки нет.</p>'+
  (trial.ok?btn('offertrial:'+o.id,'Взять на один тур','quiet'):'<p>Для аренды не хватает '+(trial.fee-s.coins)+' ◈.</p>'):'';
 const total=q.fee??Math.floor(o.fee*.65);
 const contractPath=WorldFinal.path(s)?.selected;
 const budgetNote=!mine&&q.ok&&contractPath?.role==='manager'&&!contractPath.done&&!s.reserve?.some(x=>x.id===contractPath.recruit?.id)?
   '<p>Задача руководителя: '+(s.coins-total>=450?'контракт подойдёт, остаток не меньше 450 ◈.':'контракт не зачтётся, остаток меньше 450 ◈.')+'</p>':'';
 const terms='<footer class="market-final"><div>'+budgetNote+(q.credit?'<small>Цена '+q.original+' ◈, уже оплаченная аренда −'+q.credit+' ◈.</small>':'')+'<p class="market-terms">'+(mine?'Продажа':'Подписание')+' · <b>'+total+' ◈</b></p>'+(q.ok?'<small>Остаток после операции: <b>'+(s.coins+(mine?q.fee:-q.fee)).toLocaleString('ru-RU')+' ◈</b></small>':'<p role="status">'+q.reason+'</p>')+'</div>'+
 (q.ok?btn((mine?'offersell:':'offersign:')+o.id,(mine?'Подтвердить продажу':'Подписать контракт'),'primary'):'')+'</footer>';
 root.insertAdjacentHTML('beforeend','<dialog id="market-contract" aria-labelledby="offer-title"><div class="market-sheet"><header class="market-sheet-head"><div><span class="eyebrow">'+(mine?'Контракт клуба':'Отчёт скаута')+'</span><h2 id="offer-title">'+p.name+'</h2></div><button type="button" class="quiet" data-action="offercancel" autofocus>Закрыть</button></header><div class="market-sheet-detail" tabindex="0" role="region" aria-label="Отчёт и сравнение">'+details+trialControl+'</div>'+terms+'</div></dialog>');
 const dialog=$('#market-contract');dialog.addEventListener('cancel',()=>{offerId=null;dialog.remove();root.querySelector('[data-action="offer:'+o.id+'"]')?.focus()});dialog.showModal();
}
const academyIcons={
 training:'<path d="M4 13h16M6 9v8m12-8v8M3 11v4m18-4v4"/>',
 scout:'<circle cx="10" cy="10" r="5"/><path d="m14 14 6 6M8 10h4m-2-2v4"/>',
 agenda:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16m-11 5h2"/>',
 plan:'<rect x="6" y="4" width="13" height="17" rx="2"/><path d="M9 8h7m-7 4h7m-7 4h4"/>',
 skills:'<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>',
 base:'<path d="M3 20h18M5 20V10l7-5 7 5v10M10 20v-6h4v6"/>'
};
const academyIcon=k=>'<svg class="academy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+academyIcons[k]+'</svg>';
function academy(){
 if(candidate&&academyTab==='scout'){trial(candidate);return}
 if(academyTab==='training')academyTraining();
 else {
  const labels={team:'Уже в составе',ready:'Прошёл просмотр',full:'Прошёл · состав заполнен',retry:'Повтор доступен завтра',active:'Просмотр начат',open:'Готов к просмотру'};
  const joins={team:'Открыть состав',ready:'Посмотреть результат',full:'Посмотреть результат',retry:'Посмотреть результат',active:'Продолжить просмотр',open:'Начать просмотр'};
  root.innerHTML='<section class="panel academy-intro"><h2>Просмотр новичков</h2><p>Выбери кандидата и разыграй за него три эпизода. Два удачных решения дают право бесплатно зачислить игрока в резерв. Таймера нет.</p><span class="tag">Состав '+Squad.pool(s).length+' / '+Squad.limit+'</span></section><div class="market-grid academy-grid">'+Academy.candidates(s).map(x=>{
   const p=F.profile(x.row),status=Academy.status(s,p.id);
   return '<article class="market-card"><div class="market-avatar">'+portrait(p)+'</div><div><span class="market-kicker">'+positionNames[p.role]+' · Возраст: '+p.age+'</span><h2>'+p.name+'</h2><p>Рейтинг '+p.ovr+' · потенциал '+x.potential+'</p><strong>'+labels[status]+'</strong></div>'+btn((status==='team'?'goteam':'scoutstart:'+p.id),joins[status],'quiet')+'</article>'
  }).join('')+'</div>';
 }
 root.insertAdjacentHTML('afterbegin','<div class="academy-header"><h1>Академия</h1><div class="academy-switch" role="group" aria-label="Разделы академии"><button data-action="academyview:training" aria-pressed="'+(academyTab==='training')+'">'+academyIcon('training')+'Тренировки</button><button data-action="academyview:scout" aria-pressed="'+(academyTab==='scout')+'">'+academyIcon('scout')+'Новички</button></div></div>');
}
function board(lane){
 const x=lane==='left'?64:lane==='right'?236:150;
 return '<svg class="trial-field" viewBox="0 0 300 158" aria-hidden="true"><rect x="6" y="7" width="288" height="144" rx="8" fill="#235d43"/><path d="M16 17H284V141H16Z M100 17V71H200V17 M126 17V37H174V17 M130 17V9H170V17 M150 126V141" stroke="#e0edce" fill="none"/><circle cx="150" cy="119" r="6" fill="#fff3cb"/><path d="M150 111Q150 82 '+x+' 55" stroke="#f6d17c" stroke-width="3" stroke-dasharray="4 5" fill="none"/><circle cx="'+x+'" cy="49" r="12" fill="none" stroke="#ffd476" stroke-width="2"/><text x="'+x+'" y="74" text-anchor="middle" fill="#fef0c1" font-size="11">Зона эпизода</text></svg>';
}
function trial(id){
 const o=Academy.find(id),a=Academy.attempt(s,id),p=F.profile(o.row);
 const index=trialReview>=0?trialReview:a.answers.length,done=index>=3, cnt=Academy.points(a);
 const top='<div class="row spread">'+btn('scoutback','К кандидатам','quiet')+'<span class="tag">'+positionNames[p.role]+'</span></div><h1>'+p.name+'</h1>';
 if(done){
  const st=Academy.status(s,id);
  const result=st==='ready'?'Можно зачислить бесплатно.':st==='full'?'Состав заполнен. Результат сохранён; сначала освободи место.':st==='team'?'Игрок уже в резерве.':'Порог не пройден. Повторить можно на следующий игровой день.';
  root.innerHTML='<section class="panel trial-page">'+top+'<h2>Результат: '+cnt+' из 3</h2><p role="status">'+result+'</p><ol class="trial-receipt">'+a.answers.map((z,i)=>'<li><b>'+o.rounds[i][0]+': '+(z.correct?'удачно':'неудачно')+'</b><small>'+o.rounds[i][z.correct?6:7]+'</small></li>').join('')+'</ol>'+(st==='ready'?btn('scoutenroll:'+id,'Зачислить в резерв','primary'):'')+(st==='full'||st==='team'?btn('goteam','В состав','quiet'):'')+'</section>';return;
 }
 const r=o.rounds[index],answer=a.answers[index];
 root.innerHTML='<section class="panel trial-page">'+top+'<div class="row spread"><strong>Эпизод '+(index+1)+' из 3</strong><span class="tag">Цель: 2 из 3</span></div><div class="trial-grid">'+board(r[8])+'<div class="trial-instructions"><h2>'+r[0]+'</h2><p>'+r[1]+'</p>'+(answer?'<p class="trial-answer '+(answer.correct?'good':'bad')+'" role="status"><b>'+(answer.correct?'Удачно':'Неудачно')+'</b> · '+r[answer.correct?6:7]+'</p>'+btn('scoutnext',index===2?'Посмотреть результат':'Следующий эпизод','primary'):'<div class="trial-choices">'+Academy.options(o,a,index).map(v=>btn('scoutchoose:'+index+':'+v.id,v.label,'quiet')).join('')+'</div>')+'</div></div></section>';
}
let teamDay=null,teamPlanMode=null,teamPlanResult='';
function teamPlanPanel(today){
 const pick=teamDay!=null&&teamDay>=today&&teamDay<7?teamDay:today;
 const q=TrainingPlan.teamPlan(s,pick,teamPlanMode),last=s.teamTrainingLast,day=TrainingPlan.week(s)*7+pick+1;
 return '<section class="team-plan-batch"><h3>План на день для всей команды</h3><p class="muted">Разовое назначение для основы и запаса. Другие дни и недельный шаблон не меняются.</p><div class="row"><label>Игровой день <select id="team-plan-day">'+Array.from({length:7-today},(_,i)=>i+today).map(v=>'<option value="'+v+'"'+(v===pick?' selected':'')+'>'+(TrainingPlan.week(s)*7+v+1)+(v===today?' · сегодня':'')+'</option>').join('')+'</select></label>'+btn('previewTeamPlan:'+pick+':rest','Назначить отдых','quiet')+btn('previewTeamPlan:'+pick+':roles','Тренировки по позициям','quiet')+'</div>'+
 '<div class="row"><button class="quiet" data-action="toggleTeamAuto" aria-pressed="'+(s.teamAutoTraining===true)+'">Автоплан: '+(s.teamAutoTraining===true?'включён':'выключен')+'</button><small>В конце дня остальные игроки выполняют свой план. В день матча автоплан пропускается.</small></div>'+
 (last?'<details><summary>Итоги автоплана · день '+last.day+'</summary>'+(last.matchDay?'<p>День матча: автоматических занятий не было.</p>':'<p class="muted">Выбранный игрок тренируется вручную.</p><ul class="team-recap">'+last.results.map(x=>'<li>'+reportEscape(x.name)+' · '+(x.skip?({done:'уже выполнено',injured:'восстанавливается',tired:'не хватает энергии',worked:'уже тренировался',limit:'достигнут лимит'}[x.skip]||'без изменений'):TrainingPlan.names[x.k]+(x.mode==='rest'?' · энергия +'+fmt(x.energy):' · навык +'+x.gain.toFixed(2)+' · энергия −12'))+'</li>').join('')+'</ul>')+'</details>':'')+
 (q?'<p role="status">'+(teamPlanMode==='rest'?'Отдых':'Тренировки по позициям')+' · день '+day+'. Изменятся '+q.changes.length+'; уже выполнено '+q.done+'; без изменений '+q.same+'.</p><div class="row">'+(q.changes.length?btn('applyTeamPlan:'+pick+':'+teamPlanMode,'Применить для '+q.changes.length+' игроков','primary'):'')+btn('cancelTeamPlan','Закрыть','quiet')+'</div>':teamPlanResult?'<p role="status">'+teamPlanResult+'</p>':'')+'</section>';
}
function trainingPlan(p){
 const slots=TrainingPlan.options(s,p.id),today=TrainingPlan.today(s),st=TrainingPlan.status(s,p.id),r=TrainingPlan.receipt(s,p.id),rest=slots[today]==='rest', signs=n=>(n>0?'+':'')+n;
 const messages={worked:'Сегодня уже была тренировка. Перенеси восстановление на другой день.',injured:'Игрок восстанавливается. Можно назначить отдых или посетить клинику.',tired:'Для занятия нужно 12 энергии.',limit:'На сегодня исчерпан лимит этого упражнения.'};
 const msg=r?(r.mode==='rest'?'Восстановление: энергия '+signs(r.energy)+', стресс снизился.':(r.mode==='manual'?'Упражнение выполнено вручную':'Автотренировка: 55% (без рекорда)')+' · навык +'+r.gain.toFixed(2)+' · энергия −12.'):(messages[st]||(rest?'Энергия +16 до максимума, стресс −12. После отдыха сегодня не тренируемся.':'Сыграй мини-игру ниже или проведи автотренировку: 55% результата, −12 энергии, без рекорда.'));
 return '<section class="panel training-plan"><div class="row spread"><h2>План на неделю</h2><span class="tag">Неделя '+(TrainingPlan.week(s)+1)+'</span></div><p class="muted">У каждого игрока свой план. Он повторяется каждую неделю. Изменения сохраняются сразу.</p>'+teamPlanPanel(today)+'<ol class="plan-days">'+slots.map((k,i)=>{const done=TrainingPlan.receipt(s,p.id,i);return '<li'+(i===today?' class="plan-today" aria-current="date"':'')+'><label><b>День '+(TrainingPlan.week(s)*7+i+1)+(i===today?' · сегодня':'')+'</b>'+((i<today||done)?'<span>'+TrainingPlan.names[k]+(done?' · выполнено':' · пропущено')+'</span>':'<select data-plan-slot="'+i+'" aria-label="План на игровой день '+(TrainingPlan.week(s)*7+i+1)+'">'+Object.entries(TrainingPlan.names).map(([v,n])=>'<option value="'+v+'"'+(v===k?' selected':'')+'>'+n+'</option>').join('')+'</select>'+(TrainingPlan.override(s,p.id,i)?'<small>Разовое командное назначение</small>':''))+'</label></li>'}).join('')+'</ol><div class="plan-now"><p role="status" tabindex="-1">'+msg+'</p>'+(st==='ready'?btn('runTrainingPlan',rest?'Восстановиться':'Провести автотренировку','primary'):'')+'</div></section>';
}
let baseArrival=false;
function baseIllustration(level,motion){
 const color=['#ad917c','#4c8296','#5aaca1','#d3ac68'][level],wing=level>=2?'<path d="M196 84h75v43h-75z" fill="#668277"/><path d="M197 91h68m-56 2v30m19-30v30m20-30v30" fill="none" stroke="#bfd6bd" stroke-width="2"/>':'';
 const flood=level===3?'<path d="M40 131V49m240 82V46" stroke="#586b70" stroke-width="4"/><path d="M28 48h24m216-2h24" stroke="#f6dfac" stroke-width="7"/>':'';
 return '<svg viewBox="0 0 320 147" class="base-illustration'+(motion?' base-opening':'')+'" aria-hidden="true"><rect width="320" height="147" rx="9" fill="#36596a"/><circle cx="249" cy="37" r="18" fill="#d9be8a"/><path d="M0 82Q85 43 153 88Q246 54 320 81v66H0z" fill="#3e7268"/><path d="M0 111h320v36H0z" fill="#285248"/>'+flood+
  '<g class="base-build">'+wing+'<path d="M83 78h129v48H83z" fill="'+color+'"/><path d="M73 80l31-21h94l25 21Z" fill="#1e3c49"/><path d="M95 88h28v16H95zm41 0h30v16h-30zm45 0h21v16h-21z" fill="#c1d9cd"/><path d="M144 109h16v16h-16z" fill="#253d49"/><path d="M0 135h320" stroke="#b9ccb3" stroke-opacity=".6"/><path d="M48 115v-20h22v20m185 0v-20h22v20" fill="none" stroke="#d1dfcc" stroke-width="2"/></g></svg>';
}
function facilitiesPanel(){
 const level=F.baseLevel(s),cur=F.facilities[level],next=F.facilities[level+1],enough=next&&s.coins>=next.price,confirming=enough&&baseQuote===level;
 const r=s.baseReceipt,receipt=level>0&&r?.level===level&&r.price===cur.price&&Number.isSafeInteger(r.day)&&r.day<=s.day&&Number.isSafeInteger(r.balance)&&r.balance>=0;
 const scene=baseIllustration(level,baseArrival&&!Presentation.read(s).reduce);baseArrival=false;
 return '<section class="panel club-base"><div class="row spread"><h2>Клубная база</h2><span class="tag">Уровень '+(level+1)+' из '+F.facilities.length+'</span></div>'+scene+'<p><b>'+cur.name+'</b> · бонус к приросту навыка +'+cur.boost+'%</p>'+
 '<p class="muted">Бонус действует на ручные и автоматические тренировки всех игроков. Энергозатраты и рекорды не меняются.</p>'+(receipt?'<p class="road-choice-receipt">Открыта в день '+r.day+' · оплачено '+r.price+' ◈ · остаток после покупки '+r.balance+' ◈.</p>':'')+
 (next?'<div class="base-offer"><div><b>'+next.name+'</b><small>Бонус станет +'+next.boost+'% · цена '+next.price+' ◈</small></div>'+
 (confirming?'<div><p role="status">После покупки останется '+(s.coins-next.price)+' ◈.</p><div class="row">'+btn('confirmBase:'+level,'Улучшить за '+next.price+' ◈','primary')+btn('cancelBase','Отмена','quiet')+'</div></div>':enough?btn('previewBase:'+level,'Улучшить базу','quiet'):'<span class="tag">Не хватает '+(next.price-s.coins)+' ◈</span>')+'</div>':'<p class="tag">Максимальный уровень</p>')+'</section>';
}
function learnComet(p){
 if(p.role!=='FW')return '';
 const best=Math.max(s.records[p.id+':powerlab:normal']??0,s.records[p.id+':powerlab:hard']??0);
 return '<div class="ability-badge"><b>'+F.cometName+'</b><span>'+(F.canComet(s,p)?'Изучен. С мячом, без защитника на линии и до 24 м от ворот. Базовый расход 9 энергии.':'Откроется после зачёта «Сила удара» от 80% на обычном или сложном уровне. Лучший результат: '+best+'%.')+'</span>'+btn('cometTrain','Перейти к тренировке удара','quiet')+'</div>';
}
function learnGranite(p){
 if(p.role!=='DF')return '';
 const best=s.records[p.id+':tackle']??0;
 return '<div class="ability-badge"><b>'+F.graniteName+'</b><span>'+(F.canGranite(s,p)?'Изучен. Чистый отбор с позиции между мячом и своими воротами, свободная линия 3–7 м. Базовый расход 9 энергии.':'Откроется после зачёта «Отбор без фола» от 80%. Текущий рекорд: '+best+'%.')+'</span>'+btn('graniteTrain','Перейти к тренировке отбора','quiet')+'</div>';
}
function learnKeeperWings(p){
 return p.role==='GK'?'<div class="ability-badge"><b>'+F.keeperWingsName+'</b><span>'+(F.canKeeperWings(s,p)?'Изучен. Выход на мяч в своей штрафной с 8–13 м, если путь свободен. Базовый расход 13 энергии.':'Откроется после зачёта «Ловля мяча» от 80% на обычном или сложном уровне.')+'</span></div>':'';
}
function learnSprintMove(p){
 if(!['FW','MF'].includes(p.role))return '';
 return '<div class="ability-badge"><b>'+F.sprintMoveName+'</b><span>'+(F.canSprintMove(s,p)?'Изучен. С мячом и без защитника на дорожке даёт до 6 дополнительных метров; расход 15 энергии.':'Откроется после зачёта «Спринт со старта» от 80%.')+'</span></div>';
}
function learnPass(p){return p.role==='MF'?'<div class="ability-badge"><b>'+F.spacePassName+'</b><span>'+(F.canSpacePass(s,p)?'Изучен. Выбери точного партнёра впереди в открытой игре. Нужно минимум 28 энергии; расход 20.':'Откроется после результата от 80% в «Чтении игры» или «Передачах в движении».')+'</span></div>':''}
function duoEntry(p){
 const mates=Squad.pool(s).filter(q=>PairDrill.available(s,p.id,q.id));
 return '<section class="panel club-tactics"><h2>Пас по сигналу</h2><p class="muted">Выбери партнёра. Результат 4/5 повышает сыгранность этой пары, а не всей команды. Зачёт стоит по 8 энергии.</p>'+
 (mates.length?'<div class="row"><label>Партнёр <select id="duo-partner">'+mates.map(q=>'<option value="'+q.id+'">'+reportEscape(q.name)+'</option>').join('')+'</select></label>'+btn('duoOpen','Пробная комбинация','quiet')+'</div>':'<p>Для тренировки нужны два доступных полевых игрока с энергией. Зачёт для каждого игрока возможен один раз в день.</p>')+'</section>';
}
function officialCityFixture(){return WorldFinal.available(s)??League.available(s)??Cup.available(s);}
function officialKickoff(){return Stadium.kickoffMinute(officialCityFixture());}
const cityMatchNames={league:'Матч лиги',cup:'Матч кубка',world:'Мировой финал'};

function trainingSlot(id){return F.timedTrainingOffer(s,id,officialKickoff());}
function trainingAgendaPanel(p){
 const q=trainingSlot(p.id),e=F.exhibitStatus(s,p.id),fixture=officialCityFixture(),kind=fixture?.neutral?'world':fixture?.key?.startsWith('C')?'cup':'league';
 const rows=F.cityAgenda(s,p.id,fixture?{key:fixture.key,kickoff:q.kickoff,label:cityMatchNames[kind]+' · '+fixture.opponent.name}:null);
 const note=q.reason==='exhibit'?'Ближайший час пересекается с выставкой.':q.reason==='travel'?'Чтобы успеть на выставку, нужно выйти к '+clockCity(q.leaveBy)+'.':q.reason==='match'?'До матча не поместится часовой зачёт и дорога на стадион.':q.reason==='closed'?'До конца дня не осталось часа.':'Следующий зачёт: '+clockCity(q.start)+'–'+clockCity(q.end)+'.';
 const state={planned:'В планах',done:'Выполнено',missed:'Пропущено'};
 return '<section class="panel training-agenda"><div class="row spread"><h2>Сегодня у игрока</h2><span class="tag">Сейчас '+clockCity(F.cityMinute(s,p.id))+'</span></div><p class="muted">'+note+'</p>'+
 (rows.length?'<ol class="city-timeline">'+rows.map(r=>'<li><div><b>'+clockCity(r.start)+(r.end!=null?'–'+clockCity(r.end):'')+'</b> · '+reportEscape(r.label)+' <small>'+state[r.status]+'</small></div>'+
  (r.kind==='match'&&r.status==='planned'?'<p class="muted">'+reportEscape(fixture.venue)+(q.matchTravel?' · дорога '+q.matchTravel+' мин, выйти к '+clockCity(q.matchLeave):' · ты уже на стадионе')+'</p>'+btn(kind==='cup'?'openCup':'openLeague','К матчу','quiet'):
   r.kind==='exhibit'&&e.state==='travel'&&F.travelOffer(s,p.id,'cinema',officialKickoff())?.allowed&&routeTo!=='cinema'?btn('exhibitRoute','Маршрут к выставке','quiet'):'')+'</li>').join('')+'</ol>':'<p>Записей в расписании ещё нет.</p>')+'</section>';
}
let selectedExercise='pass';
const academyDetails=new Set();
function academyDetail(id,title,content){return '<details class="academy-details" data-academy-detail="'+id+'"'+(academyDetails.has(id)?' open':'')+'><summary>'+academyIcon(id)+'<span>'+title+'</span></summary><div>'+content+'</div></details>';}
function exerciseInfo(p,key){
 const [,stat]=F.drills[key],record=s.records[p.id+':'+key],reason=trainingBlock(p.id,key);
 if(MatchSave.read(s))return '<span class="academy-attempt-note">Сначала закончи сохранённый матч.</span>';
 return '<b>'+sn[stat]+'</b>'+(record==null?'':' · Рекорд '+fmt(record)+'%')+'<span class="academy-attempt-note">'+(reason?'Проба бесплатна. Зачёт недоступен: '+reportEscape(reason):'Проба бесплатна')+'</span>';
}
function recentTrainingAbilityKeys(p){
 const x=p.lastTrainingUnlock;
 if(!Array.isArray(x?.unlocked)||!Number.isSafeInteger(x.day)||x.day<1||x.day>s.day||!Object.hasOwn(F.drills,x.drill))return [];
 const learned=new Set(Abilities.list(F,s,p).filter(q=>q.status==='learned').map(q=>q.key));
 return [...new Set(x.unlocked)].filter(k=>learned.has(k)&&Object.hasOwn(Cinema.moves,k));
}
function academyTraining(){
 const p=psel(),waiting=MatchSave.read(s);
 const groups=[['Работа с мячом',['pass','aim','penlab','dribble','rhythm','powerlab']],['Защита и вратарь',['tackle','keeper','catchlab']],['Тактика и реакция',['readplay','signal']],['Физподготовка',['sprintlab','pacelab','strengthlab']]];
 const listed=new Set(groups.flatMap(([,ids])=>ids));
 const more=Object.keys(F.drills).filter(k=>!listed.has(k));if(more.length)groups.push(['Другие упражнения',more]);
 const option=k=>'<option value="'+k+'"'+(k===selectedExercise?' selected':'')+'>'+F.drills[k][0]+'</option>';
 const options=groups.map(([group,ids])=>'<optgroup label="'+group+'">'+ids.filter(k=>Object.hasOwn(F.drills,k)).map(option).join('')+'</optgroup>').join('');

 const players=Squad.pool(s).map(x=>'<option value="'+x.id+'"'+(x.id===p.id?' selected':'')+'>'+x.name+'</option>').join('');
 const latest=p.lastTrainingUnlock,keys=recentTrainingAbilityKeys(p);
 const unlockNote=keys.length?'<div class="academy-unlock-note"><b>Открыто на тренировке:</b> '+keys.map(k=>btn('trainingUnlock:'+k,Cinema.moves[k].label,'quiet')).join('')+'<span>День '+latest.day+'</span></div>':'';
 const skills=learnPass(p)+learnSprintMove(p)+learnKeeperWings(p)+learnComet(p)+learnGranite(p);
 root.innerHTML='<section class="panel academy-start" aria-labelledby="academy-workout-title"><div class="row spread academy-workout-heading"><h2 id="academy-workout-title">'+academyIcon('training')+'Подготовка игрока</h2><span class="tag">Энергия '+fmt(p.energy)+'</span></div><div class="academy-fields"><label>Игрок<select id="trainee">'+players+'</select></label><label>Упражнение<select id="exercise">'+options+'</select></label></div><div class="academy-start-actions">'+(waiting?btn('resumeMatch','Продолжить матч','primary'):btn('drill:'+selectedExercise,'К упражнению','primary'))+'<p class="muted" id="exercise-info" aria-live="polite">'+exerciseInfo(p,selectedExercise)+'</p></div>'+unlockNote+'</section><div class="academy-secondary">'+
 academyDetail('agenda','Расписание игрока',trainingAgendaPanel(p))+
 academyDetail('plan','План на неделю',trainingPlan(p))+
 academyDetail('skills','Приёмы и парная тренировка',btn('openAbilities','Все приёмы','quiet')+skills+duoEntry(p))+
 academyDetail('base','База клуба',facilitiesPanel())+'</div>';
}
root.addEventListener('toggle',e=>{
 const id=e.target.dataset?.academyDetail;if(!id||!e.target.isConnected)return;
 if(e.target.open)academyDetails.add(id);else academyDetails.delete(id);
},true);
function pickExercise(value){
 if(tab!=='academy'||d||!Object.hasOwn(F.drills,value))return;
 selectedExercise=value;
 if(!MatchSave.read(s))root.querySelector('.academy-start-actions button').dataset.action='drill:'+selectedExercise;
 $('#exercise-info').innerHTML=exerciseInfo(psel(),selectedExercise);
}

const pins={stad:[19,27,'Стадион'],academy:[43,19,'Академия'],team:[69,18,'Клуб'],home:[58,48,'Дом'],date:[83,53,'Кафе'],gift:[90,27,'Магазин'],psych:[73,79,'Психолог'],park:[25,80,'Парк'],clinic:[23,51,'Клиника'],cinema:[44,60,'Кино'],agent:[65,34,'Агентство'],dealer:[52,87,'Автосалон']};
const clockCity=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
let routeTo=null,cityStoriesOpen=false;
const storyOutings={
 emilia:{name:'Фотопрогулка',pin:'park'},
 luna:{name:'Репетиция',pin:'park'},
 sofia:{name:'Прогулка после матча',pin:'stad'},
 akira:{name:'Кофе после работы',pin:'date'},victoria:{name:'Выставка формы',pin:'cinema'},mia:{name:'Совместная тренировка',pin:'team'}
};
function cityStoryOuting(p,id,kickoff=officialKickoff()){
 const outing=Object.hasOwn(storyOutings,id)?storyOutings[id]:null;if(!outing)return '';
 const q=F.outingOffer(s,p.id,id,kickoff);
 if(q.reason==='locked')return '';
 const at=F.cityPlace(s,p.id)===outing.pin;
 const status={done:'Сыграно · день '+q.day,ready:q.route?'После дороги':'Можно сейчас',tomorrow:'Со следующего дня',closed:'На сегодня поздно',injury:'После восстановления',rest:'Сегодня день отдыха',energy:'Нужно 20 энергии',match:'Пересекается с матчем',exhibit:'Пересекается с выставкой','after-match':'После выхода на поле в зачётном матче'};
 const when=q.reason==='ready'?' · '+clockCity(q.start)+'–'+clockCity(q.end)+(q.route?' · дорога '+q.route.minutes+' мин':''):'';
 return '<div class="city-story-event"><b>'+outing.name+'</b><small>'+pins[outing.pin][2]+' · '+status[q.reason]+when+'</small>'+
 (q.reason==='ready'?btn('cityStoryEvent:'+id,at?'К событию':'К маршруту','quiet'):'')+'</div>';
}
function cityStories(p){
 const labels={finished:'История прочитана',used:'Сегодня уже поговорили',closed:'Сегодня уже не успеть',match:'Не успеть на матч',exhibit:'Не успеть на выставку'};
 return '<section class="panel city-stories"><button class="city-stories-toggle" aria-expanded="'+cityStoriesOpen+'" aria-controls="city-story-contacts" data-action="cityStories">Истории города <span>'+ (cityStoriesOpen?'Свернуть':'Показать')+'</span></button>'+
 '<div id="city-story-contacts" '+(cityStoriesOpen?'':'hidden')+'><p class="muted">Прогресс '+reportEscape(p.name)+'. Маршрут не тратит время до подтверждения.</p><div class="city-contact-grid">'+Object.entries(F.social).map(([id,n])=>{
  const q=F.meetingPlan(s,p.id,id,officialKickoff()),open=['ready','early'].includes(q.reason),direct=q.at&&['ready','finished','used'].includes(q.reason);
  const when=open?'Ближайшее время: '+clockCity(q.start)+'–'+clockCity(q.end):labels[q.reason];
  return '<article class="city-contact card"><h3>'+n.name+'</h3><p>'+pins[n.pin][2]+' · '+q.chapter+'/'+q.total+' эпизода</p><p class="muted">'+when+'</p>'+
   (direct?btn('cityContact:'+id,q.reason==='ready'?'Поговорить':'Перечитать','quiet'):
    q.at&&q.reason==='early'?btn('cityContact:'+id,'Подождать до '+clockCity(q.start),'quiet'):
    !q.at&&q.route?.allowed&&(open||q.reason==='finished'||q.reason==='used')?btn('cityContact:'+id,'Маршрут · '+q.route.minutes+' мин','quiet'):'')+
   (F.dialogueHistory(p,id).length?btn('cityArchive:'+id,'Журнал','quiet'):'')+cityStoryOuting(p,id)+'</article>';
 }).join('')+'</div></div></section>';
}
function city(){
 const p=psel();movePin=F.cityPlace(s,p.id);const pin=pins[movePin],ride=F.equippedVehicle(s);
 if(routeTo===movePin)routeTo=null;
 const people=Squad.pool(s).map(x=>'<option value="'+x.id+'"'+(x.id===p.id?' selected':'')+'>'+x.name+'</option>').join('');
 const places=Object.entries(pins).map(([k,[,,name]])=>'<option value="'+k+'"'+(k===(routeTo||movePin)?' selected':'')+'>'+name+'</option>').join('');
 const map='<section class="citymap" aria-label="Карта района">'+Manga.map()+'<div class="walker" id="walker" style="--x:'+pin[0]+';--y:'+pin[1]+'" aria-hidden="true">'+(ride?'<span class="walker-car" style="--car:'+ride.mark+'">▰</span>':'<span>◆</span>')+'</div>'+Object.entries(pins).map(([k,[x,y,name]])=>'<button class="map-pin '+(k===movePin?'here':k===routeTo?'planned':'')+'" aria-pressed="'+(k===(routeTo||movePin))+'" style="--x:'+x+';--y:'+y+'" data-action="map:'+k+'">'+name+'</button>').join('')+(routeTo?'<i class="map-destination" aria-hidden="true" style="--x:'+pins[routeTo][0]+';--y:'+pins[routeTo][1]+'"></i>':'')+'</section>';
 root.innerHTML='<div class="city-heading"><h1>Город</h1><span class="tag">День '+s.day+' · '+clockCity(F.cityMinute(s,p.id))+'</span></div><div class="city-layout"><section class="city-bottom panel"><div class="city-context"><span class="eyebrow">Сейчас · '+pin[2]+'</span><span class="muted">Энергия '+fmt(p.energy)+' · Счастье '+fmt(p.happy)+' · Стресс '+fmt(p.stress)+(ride?' · Транспорт: '+ride.name:'')+'</span></div><div class="city-fields"><label>Герой<select id="trainee">'+people+'</select></label><label>Место<select id="city-destination">'+places+'</select></label></div><div id="city-actions"></div></section>'+map+'</div>'+cityStories(p)+trainingAgendaPanel(p);cityActions();
}

function fanGreetingCard(p){
 if(movePin!=='stad')return '';
 const q=F.fanGreeting(s,p.id,officialKickoff());
 if(q.reason==='locked')return '';
 const notes={closed:'После матча уже не осталось 30 минут до конца дня.',match:'Пересекается со следующим матчем.',exhibit:'Пересекается с выставкой.'};
 return '<section class="world-final"><h3>Встреча с болельщиками</h3>'+(q.reason==='done'
 ?'<p role="status">Болельщики поблагодарили игрока. Мотивация +'+fmt(q.motivation)+'. Встреча записана.</p>'
 :q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+' · мотивация +'+fmt(q.motivation)+' · бесплатно.</p>'+btn('greetFans','Поблагодарить трибуны','quiet'):'<p>'+notes[q.reason]+'</p>')+'</section>';
}
function stadiumDrainageCard(){
 if(!Story.careerProgression(s)?.cityAccess)return '';
 const q=s.homeDrainage,ready=q?.installed===true,on=ready&&q.active===true,blocked=!!MatchSave.read(s);
 return '<div class="base-offer" aria-label="Газон Авроры"><div><b>Газон с дренажом</b>'+
  '<p>На домашних матчах лиги: примерно +6% к длине шага в дождь и грозу, −2% в остальных условиях. Действует на обе команды.</p>'+
  '<small>'+(!ready?'Разовая покупка за '+Stadium.drainagePrice+' ◈.':on?'Выбран газон с дренажом.':'Выбран обычный газон.')+'</small></div>'+
  (ready?'<button data-action="homeDrainageSelect:'+(on?'normal':'drain')+'"'+(blocked?' disabled':'')+'>'+(on?'Вернуть обычный газон':'Выбрать газон с дренажом')+'</button>':
    '<button data-action="homeDrainageBuy"'+(blocked||s.coins<Stadium.drainagePrice?' disabled':'')+'>Купить за '+Stadium.drainagePrice+' ◈</button>')+'</div>';
}
let stadiumQuote=null;
function stadiumPanel(){
 const level=Stadium.level(s),cur=Stadium.levels[level],next=Stadium.levels[level+1],last=s.gateHistory?.at(-1),league=League.ensure(s);
 const remaining=Array.from({length:League.rounds(league).length-league.results.length},(_,i)=>League.fixture(league,league.results.length+i));
 const quote=Stadium.upgradeQuote(s,remaining);
 return '<section class="panel club-base"><div class="row spread"><h2>Стадион «Аврора»</h2><span class="tag">Уровень '+(level+1)+' из 4</span></div><p><b>'+cur.name+'</b> · '+cur.seats+' мест · +'+cur.gates+' ◈ за домашний матч</p><p class="muted">Доход идёт в бюджет клуба после завершения домашнего матча лиги или кубка. Трибуны сейчас дают +'+(level+1)+' к пасу, удару и сейву в домашнем матче. Базовые навыки не меняются.</p>'+
 (last?'<p>Последняя выручка: +'+last.coins+' ◈</p>':'')+
 (next?'<div class="base-offer"><div><b>'+next.name+'</b><small>'+next.seats+' мест · +'+next.gates+' ◈ за матч · улучшение '+next.price+' ◈</small><p>Разница: +'+quote.delta+' ◈ за домашний матч. В этом сезоне осталось '+quote.homes+' домашних матчей лиги: до +'+quote.extraThisSeason+' ◈ сверху без учёта кубка.</p><small>Чтобы покрыть расходы за счёт разницы, нужно '+quote.homeGamesToCover+' домашних матчей. Поддержка после расширения: +'+quote.support+'.</small></div>'+
 (s.coins<next.price?'<span class="tag">Не хватает '+(next.price-s.coins)+' ◈</span>':stadiumQuote===level?'<div><p role="status">После покупки останется '+(s.coins-next.price)+' ◈.</p><div class="row">'+btn('confirmStadium:'+level,'Улучшить за '+next.price+' ◈','primary')+btn('cancelStadium','Отмена','quiet')+'</div></div>':btn('previewStadium:'+level,'Расширить трибуны','quiet'))+'</div>':'<p class="tag">Максимальный уровень</p>')+stadiumDrainageCard()+'</section>';
}
let carQuote=null;
function carShop(p){
 const h=F.cityStatus(s,p.id,'dealer',officialKickoff());
 return '<section class="panel club-base"><div class="row spread"><h2>Автосалон</h2><span class="tag">10:00–19:00</span></div><p class="muted">Только внешний вид на карте. Переезды не ускоряются, на матч и навыки покупка не влияет.</p>'+
 (h.reason==='early'?btn('waitCity:dealer','Подождать до 10:00','quiet'):h.reason==='closed'?'<p>На оформление покупки нужно 30 минут. Сегодня уже не успеть.</p>':'')+
 Object.entries(F.vehicles).map(([id,v])=>{
  const q=F.vehicleOffer(s,p.id,id,officialKickoff()),owned=F.ownVehicle(s,id);
  const control=owned?btn('equipVehicle:'+id,s.cityRide===id?'Выбрано · снова пешком':'Выбрать для карты','quiet'):
   q.reason==='ready'?(carQuote===id?'<div><p role="status">Останется '+(s.coins-v.price)+' ◈ · оформление 30 мин.</p><div class="row">'+btn('buyVehicle:'+id,'Купить за '+v.price+' ◈','primary')+btn('cancelVehicle','Отмена','quiet')+'</div></div>':btn('quoteVehicle:'+id,'Посмотреть покупку','quiet')):
   '<span class="tag">'+(q.reason==='budget'?'Не хватает '+(v.price-s.coins)+' ◈':'Продажа закрыта')+'</span>';
  return '<div class="base-offer"><div><b style="color:'+v.mark+'">'+v.name+'</b><small>'+v.price+' игровых монет</small></div>'+control+'</div>';
 }).join('')+'</section>';
}
function exhibitPrint(caption){
 const crowd=caption==='Подпись от Эмилии',blank=caption==='Снимок без подписи';
 const tint=crowd?'#db835b':blank?'#5989a2':'#ebb17e';
 return '<figure class="exhibit-print"><svg viewBox="0 0 360 128" role="img" aria-label="'+(crowd?'Болельщики на трибуне':'Поле вечером после матча')+'"><path fill="#29243e" d="M0 0h360v128H0z"/><circle fill="'+tint+'" cx="287" cy="31" r="20"/><path fill="#3c354c" d="M0 82L78 62l35 11 49-18 86 20 85-33 27 3v83H0z"/><path fill="#233e3b" d="M0 107l125-29h118l117 22v28H0z"/><path d="M70 115l74-32m72 0 78 35m-189-12h149" stroke="#a9baa1" fill="none" stroke-width="2"/>'+
 (crowd?'<path fill="#171c2a" d="M20 128v-29l10-17h11l12 15v31zm35 0V99l13-16h11l12 13v32zm41 0V93l9-13h12l11 15v33zm45 0v-31l10-18h12l12 16v33zm44 0V98l14-18h12l11 17v31z"/><path stroke="'+tint+'" stroke-width="5" d="M35 88l9 23m29-23-5 25m44-27 4 22m40-20-4 22m52-22-4 22"/>':'<path d="M20 111h82m-76-9h80m150-10h74m-79 9h80" stroke="#ac8e89" stroke-width="2" opacity=".55"/>')+
 '</svg><figcaption>'+reportEscape(caption)+'</figcaption></figure>';
}
function exhibitionCard(p){
 const x=F.exhibitStatus(s,p.id);
 if(x.state==='locked')return '';
 if(x.state==='seen')return ['cinema','park'].includes(movePin)?'<section class="world-final"><h3>Выставка Эмилии</h3>'+exhibitPrint(x.print)+'<p>Настроение +'+x.mood+'</p><p class="muted">Посещение записано · день '+x.day+'.</p></section>':'';
 if(x.state==='bookable'&&!['cinema','park'].includes(movePin))return '';
 const kickoff=officialKickoff(),conflict=x.day===s.day&&Number.isInteger(kickoff)&&x.to+30>kickoff;
 const controls=x.state==='bookable'?btn('reserveExhibit','Записаться на завтра','primary'):
  (conflict?'<p>Выставка пересекается с официальным матчем. Сначала сыграй матч.</p>':x.state==='ready'?btn('attendExhibit','Посетить выставку · бесплатно','primary'):'')+btn('cancelExhibit','Отменить запись','quiet');
 return '<section class="world-final"><h3>Выставка Эмилии</h3><p>День '+x.day+' · 19:00–20:00 · фойе кинотеатра. '+(x.state==='travel'?'Чтобы успеть, проложи маршрут до кинотеатра.':x.state==='ready'?'Можно подождать начала и остаться на выставке.':x.state==='booked'?'Время занесено в расписание героя.':'Можно записаться бесплатно.')+'</p><div class="row">'+controls+'</div></section>';
}
let giftQuote=null;
function emiliaShop(p){
 if(F.bond(p,'emilia').chapter<1)return '<section class="world-final"><h3>Подарки</h3><p>Сначала познакомься с Эмилией в парке.</p></section>';
 const offers=Object.entries(F.gifts).map(([id,g])=>[id,g,F.giftOffer(s,p.id,id,officialKickoff())]),any=offers[0][2],last=s.cityGifts?.[p.id];
 const head='<section class="world-final"><h3>Подарок Эмилии</h3><p>Только игровые монеты. Один подарок в день; дружба и сюжет не покупаются.</p>';
 if(any.reason==='used')return head+'<p role="status">'+(last?.day===s.day&&Object.hasOwn(F.gifts,last.item)?F.gifts[last.item].reply+' · симпатия +'+last.interest+' · −'+last.price+' ◈.':'Сегодня подарок уже отправлен.')+'</p></section>';
 const hints={closed:'Магазин уже закрыт.',match:'После оформления не успеть на матч.',exhibit:'После оформления не успеть на выставку.'};
 if(hints[any.reason])return head+'<p>'+hints[any.reason]+'</p></section>';
 return head+offers.map(([id,g,q])=>'<div class="base-offer"><div><b>'+g.name+'</b><small>'+g.price+' ◈ · симпатия +'+(q.interest??0)+'</small></div>'+
  (q.reason==='ready'?(giftQuote?.item===id&&giftQuote.player===p.id?'<div><p role="status">'+clockCity(q.start)+'–'+clockCity(q.end)+' · останется '+(s.coins-q.price)+' ◈.</p><div class="row">'+btn('confirmGift:'+id,'Подарить за '+q.price+' ◈','primary')+btn('cancelGift','Отмена','quiet')+'</div></div>':btn('previewGift:'+id,'Выбрать','quiet')):'<span class="tag">Не хватает монет</span>')+'</div>').join('')+'</section>';
}
function emiliaWalkCard(p){
 if(movePin!=='park')return '';
 const q=F.emiliaWalk(s,p.id,officialKickoff());if(q.reason==='locked')return '';
 const note={closed:'Сегодня на час прогулки не успеть. Попробуй завтра.',match:'После прогулки не успеть на матч.',exhibit:'После прогулки не успеть на выставку.'};
 const signs={happy:'настроение',focus:'концентрация',stress:'стресс',trust:'доверие'};
 const changes=effects=>Object.entries(effects).filter(([k,n])=>signs[k]&&n).map(([k,n])=>signs[k]+' '+(n>0?'+':'−')+fmt(Math.abs(n))).join(' · ');
 const o=Object.hasOwn(F.photoWalks,q.choice)?F.photoWalks[q.choice]:null;
 const base={happy:p.happy,focus:p.focus,stress:p.stress,trust:F.bond(p,'emilia').trust};
 const forecast=x=>changes(Object.fromEntries(Object.keys(base).map(k=>[k,F.clamp(base[k]+x[k])-base[k]])))||'Показатели не изменятся';
 return '<section class="world-final"><h3>Прогулка с Эмилией</h3>'+(q.reason==='done'
  ?'<p role="status">'+(o?o.reply+' ':'')+'День '+q.day+' · '+clockCity(q.start)+'–'+clockCity(q.end)+'. '+(changes(q.effects)||'Показатели не изменились')+'.</p>'
  :q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+' · бесплатно. Выбор начнёт прогулку; её можно пропустить.</p><div class="cards">'+
    Object.entries(F.photoWalks).map(([id,x])=>'<div class="card"><p class="muted">'+forecast(x)+'</p>'+btn('emiliaWalk:'+id,x.name,'quiet')+'</div>').join('')+'</div>'
   :'<p>'+note[q.reason]+'</p>')+'</section>';
}
function lunaRehearsalCard(p){
 if(!['park','cinema'].includes(movePin))return '';
 const q=F.lunaRehearsal(s,p.id,officialKickoff());
 if(q.reason==='locked')return '';
 const notes={tomorrow:'Приходи с завтрашнего дня.',location:'Луна ждёт в парке.',closed:'Сегодня на час репетиции уже не успеть. Попробуй завтра.',match:'После репетиции не успеть на матч.',exhibit:'После репетиции не успеть на выставку.'};
 const effects=[q.focus?'концентрация +'+fmt(q.focus):'',q.stress?'стресс −'+fmt(-q.stress):''].filter(Boolean).join(' · ');
 return '<section class="world-final"><h3>Репетиция Луны</h3>'+(q.reason==='done'
  ?'<p role="status">Луна оставила тихое вступление. Посещение записано · день '+q.day+' · '+clockCity(q.start)+'–'+clockCity(q.end)+(effects?' · '+effects:'')+'.</p>'
  :'<p>Парк · 12:00–17:00 · бесплатно. Луна пробует тихое вступление перед концертом.</p>'+
    (q.reason==='ready'?'<p>Репетиция: '+clockCity(q.start)+'–'+clockCity(q.end)+'. До начала можно подождать в парке.</p>'+btn('lunaRehearsal','Посетить репетицию','primary'):q.reason==='location'?btn('map:park','Проложить маршрут в парк','quiet'):'<p>'+notes[q.reason]+'</p>'))+'</section>';
}
function lunaConcertCard(p){
 if(!['park','cinema'].includes(movePin))return '';
 const q=F.lunaConcert(s,p.id,officialKickoff());
 if(q.reason==='locked')return '';
 const notes={tomorrow:'После репетиции приходи с завтрашнего дня.',closed:'На сегодня концерт закончен. Приходи завтра.',
  match:'После концерта не успеть на матч.',exhibit:'Концерт пересекается с твоей записью на выставку.'};
 const choices=Object.entries(F.lunaFinales).map(([id,o])=>btn('lunaConcert:'+id,o.name,'quiet')).join('');
 const names={happy:'настроение',focus:'концентрация',stress:'стресс'};
 const effects=q.effects?Object.entries(q.effects).filter(([,n])=>n).map(([k,n])=>names[k]+' '+(n>0?'+':'−')+fmt(Math.abs(n))).join(' · '):'';
 return '<section class="world-final"><h3>Концерт Луны</h3>'+(q.reason==='done'
  ?'<p role="status">'+(Object.hasOwn(F.lunaFinales,q.choice)?F.lunaFinales[q.choice].line:'Концерт уже записан в календарь.')+'</p><p>День '+q.day+' · '+clockCity(q.start)+'–'+clockCity(q.end)+(effects?' · '+effects:'')+'</p>'
  :'<p>Фойе кинотеатра · 17:00–20:30 · бесплатно. Выбери, как провести финал.</p>'+
    (q.reason==='ready'?'<p>В календаре займёт '+clockCity(q.start)+'–'+clockCity(q.end)+'.</p><div class="row">'+choices+'</div>':
    q.reason==='location'?btn('map:cinema','Маршрут к концерту','quiet'):'<p>'+notes[q.reason]+'</p>'))+'</section>';
}
function sofiaWalkCard(p){
 if(movePin!=='stad')return '';
 const q=F.sofiaWalk(s,p.id,officialKickoff());if(q.reason==='locked')return '';
 const notes={'after-match':'Доступно после зачётного матча, в котором этот футболист вышел на поле.',location:'Сначала доберись до стадиона.',closed:'Сегодня уже поздно. Можно после другого матча.',match:'Прогулка пересекается со следующим матчем.',exhibit:'Прогулка пересекается с выставкой.'};
 const chosen=Object.hasOwn(F.sofiaWalkChoices,q.choice??'')?F.sofiaWalkChoices[q.choice]:null;
 const options='<div class="actions" role="group" aria-label="Разговор с Софией">'+Object.entries(F.sofiaWalkChoices).map(([id,o])=>
  btn('sofiaWalk:'+id,o.label,'quiet')+'<small>Стресс −'+fmt(Math.min(p.stress,-o.stress))+(o.focus?' · концентрация +'+fmt(Math.min(100-p.focus,o.focus)):'')+'</small>').join('')+'</div>';
 return '<section class="world-final"><h3>Прогулка с Софией после матча</h3>'+(q.reason==='done'
  ?'<p role="status">День '+q.day+' · после матча с «'+reportEscape(q.opponent)+'» · стресс −'+fmt(-q.stress)+
    (q.focus?' · концентрация +'+fmt(q.focus):'')+'. '+(chosen?'София: '+chosen.reply+'.':'София оставила разговор вне интервью.')+'</p>'
  :q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+' · бесплатно. София вышла на стадион. Редакция ждёт материал о дворовых полях, но она готова отложить работу.</p>'+options:'<p>'+notes[q.reason]+'</p>')+'</section>';
}
function akiraCoffeeCard(p){
 if(movePin!=='date')return '';
 const q=F.akiraCoffee(s,p.id,officialKickoff());if(q.reason==='locked')return '';
 const notes={tomorrow:'Доступно с завтрашнего дня.',location:'Встреча в кафе.',closed:'Сегодня уже поздно. Можно завтра.',match:'Встреча пересекается с матчем.',exhibit:'Встреча пересекается с выставкой.'};
 const delta=(focus,stress)=>'Концентрация +'+fmt(focus)+' · стресс −'+fmt(-stress)+'.';
 return '<section class="world-final"><h3>Кофе с Акирой после работы</h3>'+(q.reason==='done'
 ?'<p role="status">'+F.akiraCoffeeChoices[q.topic]?.reply+' День '+q.day+' · '+delta(q.focus,q.stress)+'</p>'
 :'<p>Кафе · 16:00–19:00 · бесплатно. Это отдых, а не лечение травмы.</p>'+
 (q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+'. О чём хочешь поговорить?</p><div class="cards">'+
 Object.entries(F.akiraCoffeeChoices).map(([id,x])=>'<div class="card"><small>'+delta(Math.min(x.focus,100-p.focus),-Math.min(-x.stress,p.stress))+'</small>'+btn('akiraCoffee:'+id,x.label,'quiet')+'</div>').join('')+'</div>':'<p>'+notes[q.reason]+'</p>'))+'</section>';
}
function victoriaShowCard(p){
 if(movePin!=='cinema')return '';
 const q=F.victoriaShow(s,p.id,officialKickoff());if(q.reason==='locked')return '';
 const notes={tomorrow:'Доступно с завтрашнего дня.',closed:'Сегодня уже поздно. Можно завтра.',match:'После выставки не успеть к матчу.',exhibit:'Пересекается с выставкой Эмилии.'};
 const shirts=Object.keys(F.victoriaCollection).map(k=>{
  const x=F.kits[k];
  return '<div class="card victoria-kit"><svg viewBox="0 0 96 86" width="72" height="64" aria-hidden="true"><path d="M31 9l8-4q9 11 18 0l8 4 25 15-12 19-9-5v42H27V38l-9 5L6 24Z" fill="'+x.main+'" stroke="'+x.light+'" stroke-width="2"/><path d="M35 14v65m26-65v65" stroke="'+x.dark+'" stroke-width="6"/><path d="M39 6q9 17 18 0" fill="none" stroke="'+x.light+'" stroke-width="3"/><text x="48" y="51" text-anchor="middle" fill="'+x.dark+'" font-size="17" font-weight="800">11</text></svg><b>'+x.name+'</b>'+btn('victoriaShow:'+k,'Обсудить этот комплект','quiet')+'</div>';
 }).join('');
 const done=q.reason==='done'&&Object.hasOwn(F.victoriaCollection,q.kit);
 return '<section class="world-final"><h3>Выставка формы Виктории</h3>'+(done
 ?'<p role="status">День '+q.day+' · '+F.kits[q.kit].name+'. '+F.victoriaCollection[q.kit]+'</p>'
 :'<p>Фойе кинотеатра · бесплатно. Встреча не меняет форму клуба.</p>'+
 (q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+'</p><div class="cards">'+shirts+'</div>':'<p>'+notes[q.reason]+'</p>'))+'</section>';
}
function miaPracticeCard(p){
 if(movePin!=='team')return '';
 const q=F.miaPractice(s,p.id,officialKickoff());if(q.reason==='locked')return '';
 const notes={tomorrow:'Доступно с завтрашнего дня.',injury:'Сначала восстановись после травмы.',rest:'В плане на сегодня отдых.',energy:'Для старта нужно не меньше 20 энергии.',closed:'Сегодня уже поздно. Можно завтра.',match:'После тренировки не успеть к матчу.',exhibit:'Пересекается с выставкой Эмилии.'};
 const numbers=(o,gain,focus,conf)=>sn[o.stat]+' +'+gain.toLocaleString('ru-RU',{maximumFractionDigits:2})+' · энергия −'+o.energy+(focus?' · концентрация +'+fmt(focus):'')+(conf?' · уверенность +'+fmt(conf):'');
 const cards=Object.entries(F.miaSessions).map(([k,o])=>'<div class="card"><small>'+numbers(o,Math.max(0,Math.min(.75,F.potential(p)-p.skills[o.stat])),Math.min(o.focus,100-p.focus),Math.min(o.confidence,100-p.conf))+'</small>'+btn('miaPractice:'+k,o.name,'quiet')+'</div>').join('');
 const done=q.reason==='done'&&Object.hasOwn(F.miaSessions,q.key);
 return '<section class="world-final"><h3>Тренировка с Мией</h3>'+(done
 ?'<p role="status">День '+q.day+' · '+F.miaSessions[q.key].name+'. '+numbers(F.miaSessions[q.key],q.gain,q.focus,q.confidence)+'.</p>'
 :'<p>Клуб · бесплатно. Выбери одно занятие на 45 минут.</p>'+
 (q.reason==='ready'?'<p>'+clockCity(q.start)+'–'+clockCity(q.end)+'</p><div class="cards">'+cards+'</div>':'<p>'+notes[q.reason]+'</p>'))+'</section>';
}
function communityCard(p){
 const a=s.communityCup,f=CommunityCup.next(s);
 if(!a&&F.bond(p,'mia').chapter<2)return '';
 if(!a)return '<section class="world-final"><h3>Открытый турнир Мии</h3><p>Два матча 11×11 на выбывание. Участие бесплатное, таблица лиги не меняется.</p>'+btn('communityEnter','Записать команду','primary')+'</section>';
 const last=a.results.at(-1),summary=last?'<p>'+last.title+': '+last.score.join(' : ')+' · '+reportEscape(last.rival)+(last.penalties?' · по пенальти '+last.penalties.join(' : '):'')+'</p>':'';
 return '<section class="world-final"><h3>Открытый турнир Мии</h3>'+summary+(f?'<p>'+f.title+' · '+f.opponent.name+' · не раньше дня '+f.day+'. При ничьей: дополнительное время и пенальти.</p>'+fixtureWeather(f)+(CommunityCup.available(s)?btn('communityPlay','Играть: '+f.title,'primary'):'<p class="muted">Матч откроется в день без официальных игр.</p>'):'<p role="status">'+(a.status==='won'?'Атлетик Рэй выиграл турнир.':'Турнир завершён: команда выбыла.')+'</p>')+'</section>';
}
function recoveryPreview(q){
 if(!q)return '';
 if(q.reason!=='ready'){
  const notes={used:'Сегодня игрок уже воспользовался этим восстановлением.',match:'Дорога возможна, но занятие пересекается с матчем.',exhibit:'Дорога возможна, но после занятия не успеть на выставку.',closed:'Дорога возможна, но до закрытия нет времени на занятие.',early:'По прибытии придётся подождать открытия.'};
  return notes[q.reason]?'<p class="muted">'+notes[q.reason]+'</p>':'';
 }
 const names={energy:'энергия',happy:'настроение',mot:'мотивация',stress:'стресс',focus:'концентрация'};
 const changes=Object.entries(q.effects).filter(([,n])=>n).map(([k,n])=>names[k]+' '+(n>0?'+':'−')+Math.abs(Math.round(n*10)/10).toLocaleString('ru-RU')).join(' · ');
 return '<p class="muted"><b>Прогноз восстановления:</b> '+clockCity(q.from)+'–'+clockCity(q.to)+' · бесплатно'+(changes?'<br>'+changes:' · показатели не изменятся')+'.</p>';
}
function homeRestCard(p){
 const receipt=s.homeRests?.[p.id];
 if(receipt?.day===s.day&&Object.hasOwn(F.homeRestModes,receipt.mode))return '<section class="world-final city-rest-card"><h3>Отдых дома</h3><p role="status">'+F.homeRestModes[receipt.mode].name+' · '+clockCity(receipt.start)+'–'+clockCity(receipt.end)+'. Отдых записан в календарь.</p></section>';
 if(s.visits[p.id+':home'])return '<section class="world-final city-rest-card"><h3>Отдых дома</h3><p>На сегодня отдых уже использован.</p></section>';
 return '<section class="world-final city-rest-card"><h3>Отдых дома</h3><p>Выбери длительность. Отдых бесплатный, один раз в игровой день.</p><div class="city-rest-options">'+Object.entries(F.homeRestModes).map(([id,x])=>{
  const q=F.homeRestOffer(s,p.id,id,officialKickoff());
  return '<div class="city-rest-option"><b>'+x.name+'</b>'+recoveryPreview(q)+(q.reason==='ready'?btn('homeRest:'+id,'Подтвердить · '+clockCity(q.to),'quiet'):'')+'</div>';
 }).join('')+'</div></section>';
}
function cityActions(){const target=$('#city-actions'),p=psel(),loc=F.locations[movePin];if(!target)return;
const trip=routeTo&&F.travelOffer(s,p.id,routeTo,officialKickoff());
if(trip?.minutes){
 const forecast=recoveryPreview(F.recoveryOffer(s,p.id,routeTo,officialKickoff()));
 target.innerHTML='<section class="city-route"><h3>Маршрут: '+pins[trip.from][2]+' → '+pins[trip.to][2]+'</h3><p role="status">'+trip.minutes+' мин · '+(trip.allowed?'прибытие в '+clockCity(trip.arrival):trip.reason==='exhibit'?'после этого маршрута не успеть на выставку к 19:00':trip.reason==='match'?'после этого маршрута не успеть на матч':'уже не успеть до 23:00')+'</p><div class="row">'+(trip.allowed?btn('travel:'+routeTo,'Перейти · '+trip.minutes+' мин','primary'):'')+btn('cancelTravel','Остаться здесь','quiet')+'</div>'+(forecast?'<details class="city-route-extra"><summary>Что даст восстановление</summary>'+forecast+'</details>':'')+'</section>'+exhibitionCard(p);
 return;
}
const t=F.cityStatus(s,p.id,movePin,officialKickoff());
const hints={match:'Не успеть на матч',used:'Сегодня уже выполнено',budget:'Не хватает монет',closed:'Сегодня уже поздно',exhibit:'Не успеть на выставку к 19:00',early:'Откроется в '+clockCity(t.opens??480)};
const visit=loc?(t.reason==='ready'?btn('visit:'+movePin,loc[1]+(loc[2]?' · '+loc[2]+' ◈':'')+' · '+t.duration+' мин','quiet'):'<span class="tag">'+hints[t.reason]+'</span>'+(t.reason==='early'?btn('waitCity:'+movePin,'Подождать до '+clockCity(t.opens),'quiet'):'')):'';
const meet=(id,name)=>{const a=F.meeting(s,p.id,id,officialKickoff()),n=F.social[id];
 return a.reason==='early'?btn('waitMeeting:'+id,'Подождать до '+clockCity(a.opens)+' · '+n.name,'quiet'):['closed','exhibit','match'].includes(a.reason)?'<span class="tag">'+(a.reason==='exhibit'?'После встречи не успеть на выставку':a.reason==='match'?'После встречи не успеть на матч':n.name+' уже ушла')+'</span>':btn('meet:'+id,a.reason==='finished'?'Перечитать: '+n.name:(a.reason==='used'?'Разговор: '+n.name:'Поговорить с '+name+' · 30 мин'),'primary')};
const recovery=movePin==='psych'?'<p><b>Спортивный психолог</b> · бесплатно, '+t.duration+' мин.</p>'+recoveryPreview(F.recoveryOffer(s,p.id,movePin,officialKickoff())):'';
const options=movePin==='stad'?btn('citymatch','На поле','primary')+meet('sofia','Софией'):movePin==='clinic'?meet('akira','Акирой')+visit:movePin==='gift'?meet('victoria','Викторией'):movePin==='cinema'?meet('luna','Луной')+visit:movePin==='home'?homeRestCard(p):movePin==='academy'?btn('goacademy','Начать тренировку','primary'):movePin==='park'?meet('emilia','Эмилией')+visit:movePin==='team'?meet('mia','Мией')+visit+btn('openBase','Улучшения клубной базы','quiet'):movePin==='agent'?(t.reason==='ready'?btn('gomarket','Открыть контракты и трансферы','primary'):t.reason==='early'?btn('waitCity:agent','Подождать до 09:00','quiet'):'<span class="tag">Агентство закрыто</span>'):visit;
target.innerHTML=(movePin==='clinic'&&F.inRehab(p,s.day)?'<p><b>Доступен с дня '+p.injuryUntil+'.</b> Процедура может приблизить возвращение на один день.</p>':'') +recovery+'<div class="actions">'+options+'</div>'+exhibitionCard(p)+emiliaWalkCard(p)+lunaRehearsalCard(p)+lunaConcertCard(p)+sofiaWalkCard(p)+akiraCoffeeCard(p)+victoriaShowCard(p)+miaPracticeCard(p)+fanGreetingCard(p)+(movePin==='gift'?emiliaShop(p):movePin==='stad'?stadiumPanel():movePin==='dealer'?carShop(p):movePin==='team'?communityCard(p):'')}
function dialogue(k,result=null,archive=false){
 const p=psel(),n=F.social[k],b=F.bond(p,k);if(!n)return;scene=archive?null:k;
 const history=F.dialogueHistory(p,k);
 const archiveHtml=history.length?'<details class="dialogue-history"'+(archive?' open':'')+'><summary>Журнал разговоров · '+history.length+'</summary><ol>'+
  history.map(x=>'<li><small>День '+x.day+' · эпизод '+x.chapter+'</small><b>'+reportEscape(x.picked)+'</b><p>'+reportEscape(x.text)+'</p></li>').join('')+'</ol></details>':'';
 const stage=n.stages?.[b.chapter],status=F.meeting(s,p.id,k,officialKickoff()),receipt=n.stages&&b.last&&(status.reason==='used'||status.reason==='finished');
 const labels={focus:'Концентрация',confidence:'Уверенность',stress:'Стресс',energy:'Энергия',happy:'Настроение'};
 const summary=receipt?'<p role="status"><b>'+b.last.picked+'</b><br>'+b.last.text+'</p><p>'+Object.entries(b.last.effects).filter(([,v])=>v).map(([z,v])=>labels[z]+' '+(v>0?'+':'')+Math.round(v)).join(' · ')+(b.last.until?' · Восстановление до конца дня '+b.last.until:'')+'</p>'+(b.last.kit?'<p>Новые комплекты доступны в «Составе».</p>':'')+(k==='luna'&&!stage?'<p>С завтрашнего дня загляни на бесплатную репетицию в парке между 12:00 и 17:00.</p>':''):'';
 const words=archive?'Здесь только твои прошлые решения. Чтение не тратит время.':receipt?(status.reason==='finished'?'История завершена.':'Продолжение доступно на следующий игровой день.'):stage?(stage.follow?.[b.last?.choice]||stage.line):'История завершена.';
 const buttons=!archive&&status.reason==='ready'?(stage?.options||[]).map(([o,,effect],i)=>effect.energy<0&&p.energy<-effect.energy?'<button disabled>'+o+' · нужно '+(-effect.energy)+' энергии</button>':btn('talk:'+k+':'+i,o+(effect.energy<0?' · −'+(-effect.energy)+' энергии':''),'quiet')).join(''):'';
 root.innerHTML='<section class="chapter dialogue"><div class="chapter-panels">'+Manga.face({id:n.art,name:n.name},'away')+'</div><div class="chapter-copy"><div class="eyebrow">'+n.role+' · '+n.age+' · '+pins[n.pin][2]+'</div><h1>'+n.name+'</h1><p>'+words+'</p>'+(archive?'':summary)+'<div class="row"><span class="tag">Доверие '+b.trust+'</span>'+(n.stages?'<span class="tag">Эпизоды '+b.chapter+' / '+n.stages.length+'</span>':'')+'<span class="tag">Симпатия '+b.interest+'</span>'+'</div>'+archiveHtml+'<div class="dialogue-actions">'+buttons+btn('backcity','Вернуться на карту','primary')+'</div></div></section>';
}
function matchBanner(p,onHome=false){
 const g=p.g,m=g.m,minute=Math.floor(Tactical.minutes(g)),owner=Tactical.own(g),active=Tactical.active(g);
 const phase={end:'Матч завершён',shoot:'Серия пенальти',half:'Перерыв',storm:'Пауза из-за грозы',extraStart:'Дополнительное время',show:'Незаконченный розыгрыш'};
 const label=phase[g.phase]??'Матч на паузе · '+minute+'′';
 const shots=g.phase==='shoot'?g.shoot?.goals:m.penalties;
 const candidate=owner?.team===0&&g.phase==='choose'&&g.target?F.get(m,g.target):null;
 const savedTarget=candidate?.team===0&&!candidate.sentOff?candidate:null;
 const restart=g.phase==='choose'?Tactical.restartInfo(g.restart):null;
 const nextKick=g.phase==='shoot'?Tactical.shooter(g):null;
 const restartText=restart?[restart.title,restart.owner,active?active.name:null].filter(Boolean).join(' · '):'';
 const interrupted=g.phase==='show'?g.fx:null;
 const action=typeof interrupted?.user?.label==='string'?interrupted.user.label:null;
 const next=restartText|| (g.phase==='choose'&&active?(owner?.team===0?'Ход нашей команды · ':'Оборона · ')+active.name:
  nextKick?'Следующий удар: '+nextKick.name:
  g.phase==='storm'?'Продолжение со свистка судьи':g.phase==='half'?(g.extra?'Перед вторым дополнительным таймом':'Перед вторым таймом'):
  g.phase==='show'?(action?'Сохранённый ход: '+action:'Сначала откроется сохранённый розыгрыш'):
  g.phase==='end'?(p.settled?'Итог сохранён':'Итог ещё не записан в таблицу'):'');
 const details=next?'<small>'+reportEscape(next)+(savedTarget?' · пас: '+reportEscape(savedTarget.name):'')+'</small>':'';
 const pre=interrupted?.before?.score,validBefore=Array.isArray(pre)&&pre.length===2&&pre.every(q=>Number.isSafeInteger(q)&&q>=0);
 const score=interrupted?(validBefore?pre.join(' : ')+' · до хода':'Счёт откроется после розыгрыша'):
  m.score.join(' : ')+(shots?' · пенальти '+shots.join(' : '):'');
 const headline=onHome?'h1':'h2';
 const kinds={league:'Лига',cup:'Кубок',world:'Мировой финал',community:'Общественный кубок',friendly:'Товарищеский матч',short:'Сюжетный матч',network:'Межклубный матч'};
 const competition=m.storyFixture==='yard-duo'?'Дворовой матч 2×2':m.storyDistrictKey||m.storyFixture==='street'?'Кубок районов':m.storyFixture==='yard'?'Дворовое дерби':Object.hasOwn(kinds,p.kind)?kinds[p.kind]:null;
 const venue=typeof m.venue==='string'&&m.venue.trim()?m.venue.trim():null;
 const ground=['солнце','дождь','снег','гроза','жара','туман','ветер'].includes(m.weather)?m.weather:null;
 const context=[competition,venue,ground].filter(Boolean).map(reportEscape).join(' · ');
 const meta=context?'<p class="match-resume-meta">'+context+'</p>':'';
 const yardGoal=m.storyFixture==='yard'&&!interrupted&&g.phase!=='end'?Story.yardRoleProgress(g):null;
 const openGoal=m.storyDistrictKey==='D-G1'&&!interrupted&&g.phase!=='end'?Story.openDistrictObjective(s,g):null;
 const objective=yardGoal?.known?'<p class="match-resume-objective"><b>Личная задача:</b> '+reportEscape(yardGoal.label)+
  (yardGoal.done?' · выполнена':' · ещё не выполнена')+'</p>':openGoal?'<p class="match-resume-objective">'+reportEscape(openGoal)+'</p>':'';
 return '<section class="panel match-resume'+(onHome?' home-resume':'')+'" aria-label="Сохранённый матч"><div class="match-resume-context"><div class="eyebrow">'+label+'</div><'+headline+'>'+reportEscape(m.homeName||'Атлетик Рэй')+' <span>против</span> '+reportEscape(m.opponentName||'Норд Юнайтед')+'</'+headline+'>'+meta+'<p class="match-resume-score">'+score+'</p></div><div class="match-resume-action">'+btn('resumeMatch',g.phase==='end'?(p.settled?'Открыть итог матча':'Завершить сохранение'):interrupted?'Досмотреть ход':'Продолжить матч','primary')+'</div>'+(details||objective?'<div class="match-resume-details">'+details+objective+'</div>':'')+'</section>';
}
function applyMatchResult(match,kind){
 if(kind==='network'){const r=ClubNetwork.recordMatch(s,match);return r?r.after-r.before:0;}
 if(kind==='short'){if(match.storyFixture)Story.recordRoad(s,match);return 0;}
 if(kind==='community'){const r=CommunityCup.record(s,match);return r?.award??0;}
 if(kind==='world'){
  const r=WorldFinal.record(s,match);if(!r)return 0;
  PlayerStats.settle(s,match);s.lastOfficialMatchDay=s.day;Squad.discipline(s,match,kind);match.injuryReport=Squad.settleInjuries(s,match);match.benchMorale=Squad.settleBenchMorale(s,match);return r.earned;
 }
 if(kind==='cup'){const f=Cup.available(s),r=Cup.record(s,match);if(r){PlayerStats.settle(s,match);s.lastOfficialMatchDay=s.day;Squad.discipline(s,match,kind);match.injuryReport=Squad.settleInjuries(s,match);match.benchMorale=Squad.settleBenchMorale(s,match);}return r?r.award+Stadium.settle(s,match,f):0;}
 const f=kind==='league'?League.available(s):null;let n=F.settle(s,match);
 if(n&&match.fixture&&League.record(s,match)){if(!Story.recordCity(s,match)){Story.recordCityFollowup(s,match);Market.recordCityRecruitDebut(s,match);}PlayerStats.settle(s,match);s.lastOfficialMatchDay=s.day;n+=Stadium.settle(s,match,f)+(match.intlSponsorPayout===100?100:0)+(Number.isSafeInteger(match.seasonDealPayout)?match.seasonDealPayout:0);Squad.discipline(s,match,kind);match.injuryReport=Squad.settleInjuries(s,match);match.benchMorale=Squad.settleBenchMorale(s,match);F.log(s,'Тур '+League.ensure(s).results.length+' записан · таблица обновлена.');}
 return n;
}
function matchWrite(showFailure=true){
 const ok=save(),recovery=$('#save-recovery'),notice=$('#save-recovery-text');
 if(recovery&&notice&&(ok||showFailure)){
  recovery.hidden=ok;
  const message=ok?'':'Прогресс матча не записан. Не закрывай страницу и повтори сохранение.';
  if(notice.textContent!==message)notice.textContent=message;
 }
 return ok;
}
$('#save-retry')?.addEventListener('click',()=>{
 if(matchWrite()){
  const action=$('#turn-match [data-turn="menu"]')||$('#root .match-resume button');
  action?.focus({preventScroll:true});
  toast('Прогресс матча сохранён в этом браузере.');
 }
});
function finalizeMatch(g){
 const pending=MatchSave.read(s);
 if(!pending||pending.g.m.matchId!==g.m.matchId||g.phase!=='end'||g.m.phase!=='FINISHED')return null;
 if(pending.settled)return pending.earned;
 if(pending.kind==='network'&&!ClubNetwork.canRecord(s,g.m))return null;
 const previous=s,next=structuredClone(s),terminal=structuredClone(g);
 if(!MatchSave.update(next,terminal))return null;
 let committed=false;
 try{
  if(terminal.m.storyFixture==='yard-duo'&&!Story.recordYardDuo(next,terminal))return null;
  s=next;
  const n=MatchSave.settle(next,terminal,(match,kind)=>{
   if(match.storyFixture==='yard-duo')return 0;
   const reward=applyMatchResult(match,kind);
   const report=MatchReport.record(next,terminal,kind);
   if(report?.kind==='yard'){Story.settleYardLink(next,report);Story.settleYardRoleReward(next,report);}
   if(report?.kind==='district'){Story.settleOpenDistrict(next,report);Story.settleAudition(next,report);}
   if(report?.kind==='league'){Academy.settleYardDebut(next,match,report);Story.settleCityAcademy(next,report,terminal);WorldFinal.settlePath(next,report);WorldFinal.settleManager(next,match,report);WorldFinal.settleCoach(next,match,report);WorldFinal.settleMentorTrack(next,report);}
   if(report&&match.official===true&&next.league?.results?.at(-1)?.matchId===report.id)PairDrill.followup(next,report);
   if(report?.kind==='league')Market.finishCityTrialLoan(next,match,report);
   return reward+(report?.kind==='league'?Story.settleCitySponsor(next,match,report):0);
  });
  if(!matchWrite(false))return null;
  Object.assign(g.m,terminal.m);
  next.pendingMatch.g=g;
  committed=true;
  return n;
 }finally{if(!committed)s=previous;}
}
function withMatchWrite(run){
 const guarded=()=>{
  try{if(staleCareer(careerStorage().getItem(key)??null))return false;}
  catch(_){toast('Не удалось проверить сохранение матча. Попробуй ещё раз.');return false;}
  return run();
 };
 const locks=typeof navigator==='undefined'?null:navigator.locks;
 if(!locks?.request)return guarded();
 return locks.request(key+':match-write',{mode:'exclusive'},guarded).catch(()=>{
  toast('Не удалось получить доступ к сохранению матча. Попробуй ещё раз.');return false;
 });
}
function retryReadPassMatch(p,g){
 if(!derbyReadPreview||!readPassStart||g?.readPassDemo!==true||g.round!==3||!['choose','half'].includes(g.phase)||
    readPassStart.m.matchId!==g.m.matchId||MatchSave.read(s)!==p||p.settled||p.g!==g)return false;
 const last=g.timeline?.at(-1),played=last?.our,owner=Tactical.own(g);
 if(!played||typeof played.label!=='string'||typeof played.result!=='string'||!owner)return false;
 const previous={label:played.label,result:played.result,owner:owner.team,matchId:g.m.matchId,score:[...g.m.score]};
 const next=structuredClone(readPassStart);
 if(!MatchSave.update(s,next))return false;
 if(!matchWrite()){p.g=g;return false;}
 if(readPassPrevious)readPassArchive=[...readPassArchive,readPassPrevious].slice(-2);
 readPassPrevious=previous;openMatch(p);$('#turn-canvas')?.focus({preventScroll:true});return true;
}
function retryOutletDemo(p,g){
 if(!derbyOutletPreview||!outletDemoStart||g?.phase!=='choose'||g.round!==1||
    outletDemoStart.m.matchId!==g.m.matchId||MatchSave.read(s)!==p||p.settled||p.g!==g)return false;
 const last=g.timeline?.at(-1)?.our,owner=Tactical.own(g);
 if(typeof last?.label!=='string'||typeof last.result!=='string'||!owner)return false;
 const receipt={label:last.label,result:last.result,owner:owner.team,ownerName:owner.name,score:[...g.m.score],matchId:g.m.matchId};
 if(!MatchSave.update(s,structuredClone(outletDemoStart)))return false;
 if(!matchWrite()){p.g=g;return false;}
 outletDemoPrevious=receipt;openMatch(p);$('#turn-canvas')?.focus({preventScroll:true});return true;
}
function retryCityAttack(p,g){
 if(!cityAttackPreview||!cityAttackStart||g?.phase!=='choose'||g.round!==1||
    cityAttackStart.m.matchId!==g.m.matchId||MatchSave.read(s)!==p||p.settled||p.g!==g)return false;
 const row=g.timeline?.at(-1);if(!row?.our)return false;
 const receipt=Tactical.cityApproachReceipt(row);
 if(!MatchSave.update(s,structuredClone(cityAttackStart)))return false;
 if(!matchWrite()){p.g=g;return false;}
 cityAttackPrevious={label:row.our.label,result:row.our.result,remaining:receipt?.afterReply??null,outcomeKnown:!!receipt};
 openMatch(p);$('#turn-canvas')?.focus({preventScroll:true});return true;
}
function stageCityAttack(kickoff){
 if(!kickoff?.m?.storyCity||!kickoff.m.official||kickoff.m.fixture!=='L1-R1')return false;
 const m=kickoff.m,hero=F.get(m,'P09'),partner=F.get(m,'P10');
 if(!hero||!partner)return false;
 kickoff.restart=null;
 Object.assign(hero,{x:40,y:34,spent:0,energy:100});Object.assign(partner,{x:55,y:31,spent:0,energy:100});
 for(const p of m.players.filter(x=>x.team===1))Object.assign(p,{x:p.role==='GK'?101:79,y:p.role==='GK'?34:8+p.number*2});
 m.owner=m.control=hero.id;m.ball={x:hero.x,y:hero.y,vx:0,vy:0};
 return !!Tactical.cityAttackApproach(kickoff)?.target;
}
function openMatch(p,locked=false){
 // A reload between the final whistle and the reward has the same gate.
 if(!locked&&p.g.phase==='end'&&!p.settled&&typeof navigator!=='undefined'&&navigator.locks?.request)
  return withMatchWrite(()=>openMatch(p,true));
 tab=p.kind==='network'?'club-network':p.kind==='community'?'city':p.kind==='cup'?'cup':(p.kind==='league'||p.kind==='world')?'league':'career';
 document.body.classList.add('in-turn');
 TurnView.shell(root,p.g.m,{restore:p.g,short:p.kind==='short',presentation:Presentation.read(s),
  cityAttackPrevious,
  retryCityAttack:cityAttackPreview&&cityAttackStart?.m.matchId===p.g.m.matchId?g=>retryCityAttack(p,g):null,
  previousReadPass:derbyReadPreview&&readPassPrevious?.matchId===p.g.m.matchId?readPassPrevious:null,
  readPassArchive:derbyReadPreview&&p.g.readPassDemo===true?readPassArchive.slice():[],
  retryReadPass:derbyReadPreview&&p.g.readPassDemo===true?g=>retryReadPassMatch(p,g):null,
  outletStartChance:derbyOutletPreview&&outletDemoStart?.m.matchId===p.g.m.matchId?Tactical.yardOutletPassChance(outletDemoStart):null,
  previousOutlet:derbyOutletPreview&&outletDemoPrevious?.matchId===p.g.m.matchId?outletDemoPrevious:null,
  retryOutlet:derbyOutletPreview&&outletDemoStart?.m.matchId===p.g.m.matchId?g=>retryOutletDemo(p,g):null,
  yardRoleProgress:p.kind==='short'?g=>Story.yardRoleProgress(g):null,
  districtObjective:p.kind==='short'?g=>MatchReport.districtScoutObjective(s,g)??Story.openDistrictObjective(s,g)??Story.auditionObjective(g,Tactical.auditionWindow(g))??districtLiveStake(s,g):null,
  networkObjective:p.kind==='network'?g=>networkLiveStake(s,g):null,
  districtPassPending:p.kind==='short'?g=>MatchReport.districtPassPending(s,g):null,
  districtOpenProgress:p.kind==='short'?g=>Story.openDistrictProgress(s,g):null,
  districtOpenMembers:p.kind==='short'?g=>Story.openDistrictMembers(s,g):null,
  heroAlias:Story.heroAlias(s),
  academyObjective:p.kind==='league'?g=>Story.cityAcademyProgress(g):null,
  citySponsorProgress:p.kind==='league'?Story.citySponsorProgress:null,
  nationalObjective:p.kind==='league'&&p.g.m.nationalTask?g=>{
   const q=MatchReport.nationalTaskProgress(g.timeline,g.m.nationalTask);return q?{...q,label:Story.nationalTasks[q.key].label}:null;
  }:null,
 cityObjective:p.kind==='league'?m=>Story.cityDebutObjective(s,m)??Story.cityMatchObjective(s,m):null,
  cityCredit:p.kind==='league'?m=>Story.cityMatchCredit(s,m.matchId):null,
  worldClub:p.kind==='world'?m=>ClubNetwork.worldClubOpportunity(s,m.matchId):null,
  exclusive:withMatchWrite,
  store:g=>{if(MatchSave.update(s,g))matchWrite();},
  storeDecision:g=>{const slot=MatchSave.read(s),previous=slot?.g;if(!slot||!MatchSave.update(s,g))return false;if(matchWrite(false))return true;slot.g=previous;return false;},
  setPresentation:(key,value)=>{const previous=s.presentation;if(!Presentation.setting(s,key,value))return null;if(!matchWrite()){s.presentation=previous;return null;}return Presentation.read(s);},
  pause:()=>{matchWrite();document.body.classList.remove('in-turn');render();},
  exit:(done,destination)=>{
   const coach=done&&destination==='city-credit'&&p.kind==='league'&&Story.cityMatchCredit(s,p.g.m.matchId);
   const club=done&&destination==='world-club'&&p.kind==='world'&&ClubNetwork.worldClubOpportunity(s,p.g.m.matchId);
   if(intlAwayTrial&&done&&p.kind==='league'){
    const l=League.ensure(s),row=l.results.at(-1),f=League.fixture(l,l.results.length-1);
    const foreign=f?.away==='ray'&&f.place&&League.rounds(l).slice(0,f.index).every((_,i)=>League.fixture(l,i).away!=='ray');
    if(foreign&&row?.matchId===p.g.m.matchId){
     const score=row.matches.find(x=>x.home===f.home&&x.away==='ray'),receipt=League.intlSponsorReceipt(l);
     if(score){
      const id=receipt?'open':'closed',plan=receipt?.response??officialRivalTactic(f.opponent);
      intlTrialResults.set(id,{score:[score.goalsAway,score.goalsHome],plan,earned:receipt?.earned??0});
     }
    }
   }
   MatchSave.clear(s,p.g.m.matchId);matchWrite();document.body.classList.remove('in-turn');
   if(coach){nav('career');$('#city-trial-heading')?.focus();}
   else if(club){networkOffer=networkLoanSelection=networkArchiveQuery=networkRecallSelection=null;nav('club-network');$('#club-network-title')?.focus();}
   else if(done&&p.kind==='network'&&ClubNetwork.state(s)?.results.length===1){nav('club-network');$('#club-debut-title')?.focus();}
   else if(worldFinalTrial&&done&&p.kind==='world'){nav('league');$('#final-trial-title')?.focus();}
   else if(intlAwayTrial&&done&&intlTrialResults.size){nav('league');$('#intl-trial-title')?.focus();}
   else if(nationalTrial&&done&&League.nationalDebut(s)?.matchId===p.g.m.matchId){
    nav('story');const chapter=$('#national-debut-chapter');if(chapter){chapter.open=true;chapter.querySelector('summary')?.focus();}
   }
   else render();
  },
  done:g=>{const n=finalizeMatch(g);if(n!==null)hud();return n;}
 });
 window.scrollTo?.(0,0);
 syncMusic();
}
function stageReadPassDemo(kickoff){
 if(kickoff?.m.storyFixture!=='yard'||kickoff.round!==0||kickoff.m.yardRole!=='FW')return null;
 for(let seed=1;seed<=32;seed++){
  const g=structuredClone(kickoff);g.m.seed=Math.imul(seed,2654435761)>>>0;
  for(const target of ['P10','P09']){
   if(!Tactical.target(g,target)||!Tactical.commit(g,g.serial,'pass',target)||
      g.timeline.at(-1)?.completedPass?.to!==target||!Tactical.complete(g))break;
  }
  if(g.phase!=='choose'||g.round!==2||g.m.score.some(Boolean)||!Tactical.target(g,'P10')||!Tactical.directPassLane(g)?.read)continue;
  const alternate=Tactical.receiverChoices(g,null,true,'chance').find(r=>r.id!=='P10'&&r.best&&!r.best.offside&&!r.best.returnFlag);
  if(alternate){g.readPassDemo=true;return g;}
 }
 return null;
}
function stageYardOutletDemo(kickoff){
 if(kickoff?.m.storyFixture!=='yard'||kickoff.round!==0||!['P10','P06'].includes(kickoff.yardOutlet)||kickoff.restart)return null;
 const partner=kickoff.yardOutlet;
 for(let seed=1;seed<=32;seed++){
  const g=structuredClone(kickoff);g.target=null;g.m.seed=Math.imul(seed,2654435761)>>>0;
  if(!Tactical.opts(g).some(x=>x.id==='hold'&&x.yardHoldOutlet===partner))continue;
  const receipt=Tactical.commit(structuredClone(g),g.serial,'hold');
  if(receipt?.yardOutletMove===partner)return g;
 }
 return null;
}
function startYardDuo(rematch){
 if(TurnView.active()||MatchSave.read(s))return false;
 const next=structuredClone(s),number=++next.nextMatch,seed=(Date.now()^Math.imul(number,2654435761))>>>0;
 const g=buildYardDuoKickoff(next,seed,rematch);if(!g)return false;
 const pending=MatchSave.begin(next,g,'short');if(!pending||!save(next)){toast('Не удалось сохранить начало матча. Попробуй ещё раз.');return false;}
 s=next;openMatch(pending);return true;
}
function start(first=false,fixture=null,cup=false,road=null){
 if(TurnView.active())return;const block=drillLeaveBlock(d);if(block){toast(block);return;}d=null;scene=null;const existing=MatchSave.read(s);if(existing){openMatch(existing);return;}
 const matchNumber=++s.nextMatch;
 const seed=worldFinalTrial&&fixture?.neutral?137827:intlAwayTrial&&!cup&&League.intlSponsorOffer(s,fixture)?148721:nationalTrial&&!cup&&fixture?.key==='L2-R1'?528191:cityAttackPreview&&fixture?.key==='L1-R1'&&!cup?91:awayTrial&&fixture?.key==='L3-R4'&&!cup?22998:(derbyPreview||yardDrawPreview)&&road?.id==='yard'?425217:(Date.now()^Math.imul(matchNumber,2654435761))>>>0;
 const opponent=road?League.club(road.club):fixture?.opponent,arena=road?.arena||fixture?.arena||(s.day%2?'aurora':'port');
 const m=F.match({...s,weather:road?roadWeather(s.day,road):fixture?.weather??F.forecastWeather(s.day,arena)},opponent?League.opponentRows(rows,opponent):rows,seed);
 if(!first)m.rivalPlan=officialRivalTactic(opponent);
 m.arena=arena;if(fixture){m.surface=fixture.surface??m.arena;if(fixture.place)m.fixturePlace=fixture.place;m.kickoffLight=Stadium.fixtureLight(fixture);}m.opponentName=opponent?.name||'Норд Юнайтед';if(fixture?.community)m.communityKey=fixture.key;else if(fixture?.neutral)m.worldKey=fixture.key;else if(cup)m.cupKey=fixture.key;else m.fixture=fixture?.key;m.stadium=Stadium.snapshot(s,fixture);if(m.stadium)m.homeSupport=Stadium.crowdSupport(m);
 if(!first){if(!Squad.dress(s,m,s.formation,!!fixture&&!fixture.community)){toast('Для официального матча не хватает доступных игроков.');return}m.starter=m.control}m.venue=fixture?.venue||(s.day%2?'Аврора':'Северный порт');
 if(m.fixture&&!first){const debut=WorldFinal.managerKickoff(s,m);if(debut)m.managerDebut=debut;const coaching=WorldFinal.coachKickoff(s,m);if(coaching)m.worldCoach=coaching;}
 if((m.fixture||m.cupKey||m.worldKey)&&!first)m.cityFixture={id:psel().id,day:s.day,key:fixture.key,kickoff:Stadium.kickoffMinute(fixture),participants:true};
 if(m.fixture&&Story.roadStage(s)==='city-debut'){m.storyCity=true;Story.applyCityDebutPlan(s,m);Story.applyCityAcademy(s,cityAcademySource(),m);}
 if(m.fixture&&!first){
  if(m.official===true)m.surface=Stadium.homeTurf(s,fixture)??m.surface;
  const boots=F.chosenCareerBoots(s);
  if(boots!=='basic'&&m.players.some(p=>p.team===0&&p.id==='P09'))m.careerBoots={id:boots,player:'P09'};
  const spons=Story.citySponsorOffer(s,fixture)?.plan;
  if(spons&&m.official===true)m.citySponsorPlan=spons;
  League.applyIntlSponsor(s,fixture,m);League.applyIntlCamp(s,fixture,m);Story.applyAwayPrep(s,m);Story.applyCityAfter(s,m);Story.applyCityFestivalLights(s,m);Story.applyNationalPlan(s,m);Story.applyNationalAfter(s,m);const task=Story.nationalTask(s,m);if(task)m.nationalTask=task;if(s.league?.level>=1&&!m.storyCity)m.shapeRules=1;}
 const practice=Story.matchCityTraining(s,m);if(practice)m.cityPractice=practice;
 if(first)s.chapterSeen=true;
 if(road){m.storyFixture=road.id;if(road.id==='yard'&&!yardPreview&&!derbyPreview)m.yardCaptainCallEnabled=true;if(road.districtKey){m.storyDistrictKey=road.districtKey;m.storyDistrictKnockout=road.knockout===true;}m.homeName='Двор Рэя';m.opponentName=road.rival;m.venue=road.place;m.surface=road.arena;if(road.id==='yard'&&road.kickoffLight==='night')m.kickoffLight='night';if(road.id==='yard'||road.districtKey)Story.applyYardSetup(s,m);if(road.id==='street'){if(road.districtKey==='D-TRY')m.auditionGuestRule=1;m.rivalPlan=roadRivalPlan(road);Tactics.applyDistrict(s,road,m);const pitch=Story.auditionChoice(s,road);if(pitch&&pitch!=='none')m.audition=pitch;}}
 if(road?.id==='yard')Story.applyYardMeet(s,m);
 if(road?.districtKey==='D-G1'){Story.applyDistrictYardBoost(s,road,m);Story.applyDistrictTimVisit(s,road,m);}
 if(road?.districtKey==='D-G2'){Story.applyDistrictReset(s,road,districtResetReport(s),m);MatchReport.applyDistrictCoachPrep(s,road,m);}
 if(road?.districtKey)Story.applyDistrictBudget(s,road,m);
 const kickoff=Tactical.create(m,{short:first,energyRules:2,weatherRules:1,groundRoll:1,weatherFair:1,windFlight:1,experienceCurve:1,experienceTwoRules:1,experienceThreeRules:1,focusCurve:1,willCurve:1,controlCurve:1,rhythmTwoRules:1,rhythmThreeRules:1,balanceTwoRules:1,afterPassRules:1,willThreeRules:1,defensiveHandoffRules:2,retreatRules:1,shadowRules:1,laneReadRules:1});
 if(m.storyCity===true&&m.official===true)kickoff.shotAimRules=2;
 if(road?.id==='yard'&&!yardPreview&&!derbyPreview)m.yardRoleReward=1;
 if(road?.id==='yard'){kickoff.yardPatternRules=3;kickoff.shotAimRules=1;const ball=Story.yardMatchBall(s);if(ball)kickoff.yardBall=ball;const outlet=Story.yardSupport(s);if(outlet)kickoff.yardOutlet=outlet.id;const finish=Story.yardFinishDrill(s);if(finish)kickoff.yardFinish=finish.id;}
 if(cityAttackPreview&&stageCityAttack(kickoff)){cityAttackStart=structuredClone(kickoff);cityAttackPrevious=null;}
 if(road?.id==='yard'&&Object.hasOwn(Story.invites,s.campaign.solo?.invite??'')){
  const partner=Story.invites[s.campaign.solo.invite].player;
  Tactical.stageYardPartner(kickoff,partner);
  Tactical.suggestYardPartner(kickoff,partner);
 }
 const staged=road?.id==='yard'?(derbyReadPreview?stageReadPassDemo(kickoff):derbyOutletPreview?stageYardOutletDemo(kickoff):null):null;
 const p=MatchSave.begin(s,staged??kickoff,first?'short':m.communityKey?'community':m.worldKey?'world':cup?'cup':fixture?'league':'friendly');
 if(p){
  if(staged&&derbyReadPreview){readPassStart=structuredClone(staged);readPassPrevious=null;readPassArchive=[];}
  if(staged&&derbyOutletPreview){outletDemoStart=structuredClone(staged);outletDemoPrevious=null;}
  const stored=matchWrite();openMatch(p);
  if(stored&&road?.id==='yard'&&!staged)Presentation.kickoffSound(Presentation.read(s).volume,()=>{
   const live=MatchSave.read(s);
   return !document.hidden&&TurnView.active()&&live?.g.m.matchId===p.g.m.matchId&&live.g.round===0&&live.g.phase==='choose';
  });
 }
}
const drillTexts={aim:'Тап по воротам или стрелки задают прицел. Удерживай удар примерно до двух третей шкалы. Голубая метка показывает, куда ветер снесёт мяч.',keeper:'Дождись удара и выбери зону: кнопкой, стрелкой или свайпом по полю. Свайп влево или вправо — прыжок в сторону, вертикальный — в центр. Ранний прыжок не исправить.',dribble:'Направляйте мяч в подсвеченные ворота: кнопки, ←/→, A/D или 1–3. Чистый проход +100, касание защитника −50.',pass:'Мяч летит 0,4 секунды. Чёрточка показывает, где партнёр будет к приёму; зелёное окно показывает, куда прилетит мяч. «Открыт» под кнопкой означает, что партнёр успеет принять пас.',tackle:'Нажмите «Отбор», когда мяч окажется в зелёной зоне. Ранний или поздний отбор считается ошибкой.'};
function beginReadPlay(practice,level='normal',seed){const p=psel();d={k:'readplay',id:p.id,game:ReadPlay.create(seed??((s.day*1709+Math.random()*1e8)>>>0),practice,level),done:false,reward:null};renderReadPlay()}
function renderReadPlay(){
 const g=d.game,q=ReadPlay.current(g),a=g.answers[g.round],p=psel();
 const best=s.records[d.id+':readplay:'+g.level];
 const top='<section class="training panel readplay"><div class="eyebrow">'+(g.practice?'Без расхода энергии':'Тактическая тренировка')+' · '+p.name+' · '+ReadPlay.levels[g.level]+(best!=null?' · Рекорд '+best+'%':'')+'</div><h1>Чтение игры</h1>';
 const levels=g.practice&&!a&&q?'<div class="row pen-lanes" role="group" aria-label="Сложность тактических эпизодов">'+Object.entries(ReadPlay.levels).map(([id,name])=>'<button data-action="readLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+name+'</button>').join('')+'</div>':'';

 if(!q){
  const action=g.practice?'readRated':d.claimed?'retryFreeTrial':'claimDrill';
  root.innerHTML=top+'<p role="status"><b>Результат: '+fmt(ReadPlay.score(g)*100)+'%</b></p><p>'+drillAward(d,g.practice,'Пас')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Перейти к зачёту':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  (root.querySelector('[data-action="'+action+'"]')??root.querySelector('[data-action="retryFreeTrial"]')??root.querySelector('[data-action="closeDrill"]'))?.focus({preventScroll:true});return;
 }
 const dot=([x,y],fill)=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+fill+'" stroke="#101c29" stroke-width="1.5"/>';
 const field='<svg class="trial-field" viewBox="0 0 160 140" aria-hidden="true"><rect width="160" height="140" rx="6" fill="#275f46"/><path d="M8 8H152V132H8Z M80 8V132 M8 42H29V98H8 M152 42H131V98H152" fill="none" stroke="#e0edce"/><circle cx="80" cy="70" r="13" fill="none" stroke="#e0edce"/>'+q.ours.map(x=>dot(x,'#9dddff')).join('')+q.theirs.map(x=>dot(x,'#fa916b')).join('')+'<circle cx="'+q.ball[0]+'" cy="'+q.ball[1]+'" r="5" fill="#fff3cb" stroke="#101c29"/></svg>';
 root.innerHTML=top+'<div class="row spread"><b>Эпизод '+(g.round+1)+' / '+g.rounds.length+'</b><span class="tag">● Мяч · свои синие · соперники оранжевые</span></div><div class="trial-grid">'+field+'<div><h2>'+q.title+'</h2><p>'+q.brief+'</p>'+(q.hint&&!a?'<p class="pass-route-hint">Подсказка: '+q.hint+'</p>':'')+(a?'<p role="status" tabindex="-1"><b>'+a.score+' из 100</b> · '+a.feedback+'</p>'+btn('readNext',g.round+1===g.rounds.length?'Посмотреть результат':'Следующий эпизод','primary'):'<div class="trial-choices">'+q.choices.map(([id,label])=>btn('readChoice:'+id,label,'quiet')).join('')+'</div>')+'</div></div><div class="row">'+btn('closeDrill','Выйти','quiet')+'</div>'+(levels?'<details class="drill-options"'+(g.level!=='normal'?' open':'')+'><summary>Сложность упражнения</summary>'+levels+'</details>':'')+'</section>';
 if(a)root.querySelector('[role="status"]')?.focus({preventScroll:true});
}
function finishReadPlay(){const g=d.game,x=ReadPlay.score(g);if(d.done||x===null)return;
 d.done=true;if(!g.practice)d.pendingScore=x;
}
function startDuo(other,practice,level='normal',seed,style=null,id=psel().id){
 const p=Squad.known(s,id),pair=p&&PairDrill.available(s,p.id,other);if(!pair)return;
 if(!practice&&PairDrill.offer(s,p.id,other,officialKickoff()).reason!=='ready')return;
 d={k:'duo',id:p.id,other,game:PairDrill.create(seed??((s.day*1709+Math.random()*1e8)>>>0),practice,level,style),done:false,receipt:null};renderDuo();
}
function duoField(g){
 const f=PairDrill.fieldFrame(g);if(!f)return '';
 const reduce=Presentation.read(s).reduce||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches), slide=(from,to,duration)=>reduce||from.x===to.x&&from.y===to.y?'':'<animateTransform attributeName="transform" type="translate" from="'+from.x+' '+from.y+'" to="'+to.x+' '+to.y+'" dur="'+duration+'s" fill="freeze"/>';
 const player=(q,fill,label,from=q,pose='idle',facing=1)=>'<g transform="translate('+q.x+' '+q.y+')">'+slide(from,q,.39)+'<g transform="scale('+(.70*facing)+' .70)">'+YardPrologue.pitchAthlete(fill,reduce?'idle':pose,label)+'</g></g>';
 const feet=q=>({x:q.x+(f.start.x<160?6:-6),y:q.y+12}),fromBall=feet(f.start),toBall=feet(f.ball);
 const ball='<g transform="translate('+toBall.x+' '+toBall.y+')">'+(f.shot===undefined?'':slide(fromBall,toBall,.46))+'<circle r="4" fill="#fff6da" stroke="#293e43" stroke-width="1.3"/><path d="m-1-2 3 1-1 3-2-1z" fill="#354a55"/></g>';
 const direction=f.start.x<160?1:-1;
 const tap=f.open&&f.shot===undefined?'<g class="duo-field-target" data-action="duoFieldPass"><circle cx="'+f.target.x+'" cy="'+f.target.y+'" r="25" fill="transparent"/><circle cx="'+f.target.x+'" cy="'+f.target.y+'" r="16" fill="none" stroke="#f9e5a3" stroke-width="2" pointer-events="none"/></g>':'';
 return '<svg class="duo-field" viewBox="0 0 320 174" aria-hidden="true"><rect width="320" height="174" rx="10" fill="#235744"/><path d="M40 0h40v174H40zM120 0h40v174h-40zM200 0h40v174h-40zM280 0h40v174h-40z" fill="#2b6551"/><path d="M10 9h300v155H10zM160 9v155" fill="none" stroke="#b8dac0" stroke-opacity=".65"/><circle cx="160" cy="86" r="23" stroke="#b8dac0" stroke-opacity=".65" fill="none"/>'+
 (f.open?'<path d="M'+f.start.x+' '+f.start.y+' L'+f.target.x+' '+f.target.y+'" stroke="#fbe8a1" stroke-width="1.7" stroke-dasharray="4 5"/>':'')+
 player(f.start,'#f8cf77','1',f.start,f.shot!==undefined?'kick':'idle',direction)+player(f.target,'#93efdb','2',f.shot===undefined?f.from:f.target,f.shot===1?'trap':f.open&&f.shot===undefined?'run':'idle',direction)+player(f.defender,'#f38d89','×',f.defender,f.shot===0&&!f.open?'trap':'idle',-direction)+ball+tap+'</svg>';
}
function renderDuo(focus=null){
 const g=d.game,q=PairDrill.current(g),one=Squad.known(s,d.id),two=Squad.known(s,d.other),r=d.receipt;
 const best=s.pairRecords?.[PairDrill.recordKey(one.id,two.id,g)];
 const title='<section class="training panel duo-training"><div class="eyebrow">'+(g.practice?'Без затрат':'Тренировка пары')+' · '+PairDrill.levels[g.level]+(best!=null?' · Рекорд '+best+'/5':'')+'</div><h1>'+(g.label??'Пас по сигналу')+'</h1><p>'+reportEscape(one.name)+' и '+reportEscape(two.name)+'</p>';
 const levels=q&&g.practice&&g.beat===0&&!g.score.length?'<div class="row pen-lanes" role="group" aria-label="Сложность парной тренировки">'+Object.entries(PairDrill.levels).map(([id,name])=>'<button data-action="duoLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+name+'</button>').join('')+'</div>':'';

 if(!q){
  const n=PairDrill.result(g),score=n+' / '+g.sequence.length,slot=PairDrill.offer(s,d.id,d.other,officialKickoff()),ready=slot.reason==='ready';
  const player=Squad.known(s,slot.player),blocked=player?reportEscape(player.name)+': '+({match:'не успеет на матч',exhibit:'час пересекается с выставкой',travel:'не успеет на выставку',closed:'не осталось свободного часа'}[slot.reason]??'нет свободного часа')+'.':'Один из игроков сейчас недоступен.';
  const detail=r?'Сыгранность: '+r.old+' → '+r.now+' · оба игрока: −8 энергии · '+clockCity(r.start)+'–'+clockCity(r.end)+'.':
   (g.practice?'Проба без начисления. ':'Результат ещё не применён. ')+(ready?'Зачёт для обоих: −8 энергии каждому, '+clockCity(slot.start)+'–'+clockCity(slot.end)+'.':blocked);
  const action=r?'closeDrill':ready?(g.practice?'duoRated':'duoClaim'):'closeDrill';
  root.innerHTML=title+'<p role="status"><b>'+score+'</b> · '+detail+'</p>'+(d.saveFailed?'<p role="alert">Не удалось сохранить зачёт. Энергия не списана; можно повторить.</p>':'')+'<div class="row">'+(action==='closeDrill'?'':btn(action,g.practice?'Перейти к зачёту':'Засчитать обоим','primary'))+btn('closeDrill',!g.practice&&!r?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  root.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});return;
 }
 const sender=q.swapped?two:one,target=q.swapped?one:two,response=g.score[g.index];
 root.innerHTML=title+levels+'<div class="row spread"><h2>'+q.name+'</h2><b>'+(g.index+1)+' / '+g.sequence.length+'</b></div><p>'+reportEscape(sender.name)+' отдаёт '+reportEscape(target.name)+' ('+q.lane+').</p><div class="duo-play-area">'+duoField(g)+'<div class="duo-controls">'+(g.level==='easy'&&g.beat===0?'<p class="pass-route-hint">Один раз подожди, затем отдай передачу.</p>':'')+
 '<p class="duo-cue '+(q.open?'open':'')+'" role="status">'+(response!==undefined?(response?'Точно по сигналу.':'Окно упущено или мяч ушёл не туда.'):q.open?'ПАС: партнёр открыт. Можно нажать на него.':q.past?'Окно закрыто: защитник вернулся':q.feint?'ЛОЖНЫЙ РЫВОК: защитник закрывает линию':'ЖДИ: партнёр ещё закрыт')+'</p>'+
 '<div class="row">'+(response!==undefined?btn('duoNext','Дальше','primary'):btn('duoPick:wait','Подождать','quiet')+btn('duoPick:pass','Пас → '+reportEscape(target.name),'primary')+btn('duoPick:wide','Пас в другую зону','quiet'))+btn('closeDrill','Отменить','quiet')+'</div></div></div></section>';
 if(focus)root.querySelector('button[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
const drillElapsed=(d,now)=>Presentation.practiceElapsed(s,(d.game??d.drill)?.practice,now-d.started);
function signalScreen(practice=true,level='normal',seed){
 d={k:'signal',id:psel().id,drill:SignalDrill.create(seed??((s.day*1739+Math.random()*1e8)>>>0),practice,level),started:null,done:false,index:-2};
 const g=d.drill,best=s.records[d.id+':signal:'+g.level];
 const choices=practice?'<div class="row pen-lanes" role="group" aria-label="Сложность реакции на сигнал">'+Object.entries(SignalDrill.levels).map(([id,x])=>'<button data-action="signalLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+x.name+'</button>').join('')+'</div>':'';
 root.innerHTML='<section class="training panel signal-lab"><div class="eyebrow">'+(practice?'Проба без затрат':'Зачёт · 20 сигналов')+' · '+SignalDrill.levels[g.level].name+(best!=null?' · Рекорд '+best+'%':'')+'</div><h1>Реакция на сигнал</h1><p>Нажимай кнопку или пробел только на <b>звезде ★</b>. Не реагируй на другие символы, даже на похожую искру ✦. Верные нажатия минус ложные дают результат.</p>'+choices+'<div class="row">'+btn('signalStart','Показать сигналы','primary')+btn('closeDrill','В академию','quiet')+'</div></section>';
}
function signalTick(now){
 if(d?.k!=='signal'||d.started===null||d.done)return;
 const elapsed=drillElapsed(d,now),g=d.drill,i=SignalDrill.position(g,elapsed);
 if(i<0)return;
 const cue=SignalDrill.cue(g,elapsed),mark=i+':'+cue;
 if(mark===d.index)return;d.index=mark;
 if(i<g.cards.length){
  const view=$('#signal-cue');if(!view)return;
  view.textContent=cue?({Звезда:'★',Круг:'●',Квадрат:'■',Ромб:'◆',Искра:'✦'}[cue])+' '+cue:'· Жди';
  $('#signal-count').textContent=(i+1)+' / '+g.cards.length;return;
 }
 const r=SignalDrill.result(g,elapsed);if(!r)return;
 d.done=true;d.result=r;if(!g.practice)d.pendingScore=r.score;
 renderSignalResult();
}
function renderSignalResult(){
 const g=d.drill,r=d.result,action=g.practice?'signalRated':d.claimed?'signalAgain':'claimDrill';
 root.innerHTML='<section class="training panel signal-lab"><h1>Реакция на сигнал</h1><p role="status"><b>'+Math.round(r.score*100)+'%</b> · верных '+r.hit+' · лишних '+r.falseHits+' · пропущено звёзд '+r.missed+'</p><p>'+drillAward(d,g.practice,'Концентрация')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Перейти к зачёту':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
 root.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
}
function runSignal(){
 if(d?.k!=='signal'||d.started!==null||d.done)return;
 const p=psel(),g=d.drill;
 const block=!g.practice&&trainingBlock(d.id,d.k);if(block){toast(block);return;}
 root.innerHTML='<section class="training panel signal-lab"><h1>Реакция на сигнал</h1><p>Нажимай только на звезду.</p><div class="signal-stage"><span id="signal-count">0 / '+g.cards.length+'</span><strong id="signal-cue" role="status" aria-atomic="true">Готовься</strong></div><div class="row">'+btn('signalHit','Реагировать','primary')+btn('closeDrill','Отменить без затрат','quiet')+'</div><span id="signal-feedback" aria-live="polite"></span></section>';
 d.started=performance.now()+900;root.querySelector('[data-action="signalHit"]')?.focus({preventScroll:true});
}
function rhythmScreen(practice=true,level='normal'){
 d={k:'rhythm',id:psel().id,drill:RhythmDrill.create((s.day*1891+Math.random()*1e8)>>>0,practice,level),started:null,done:false,lastCue:''};
 root.innerHTML='<section class="training panel signal-lab"><div class="eyebrow">'+(practice?'Проба без затрат':'Зачёт · 20 касаний')+'</div><h1>Чеканка в ритм</h1><p>Касайся мяча, когда появится «СЕЙЧАС». Интервалы разные. Точно: 100, чуть позже: 50, пропуск: 0.</p><div class="row pen-lanes" role="group" aria-label="Сложность чеканки">'+Object.entries(RhythmDrill.levels).map(([id,x])=>'<button aria-pressed="'+(d.drill.level===id)+'" data-action="rhythmLevel:'+id+'">'+x.name+'</button>').join('')+'</div><p class="muted">Рекорды: '+Object.entries(RhythmDrill.levels).map(([id,x])=>{const n=s.records[d.id+':rhythm:'+id];return x.name+' '+(n==null?'нет зачёта':n+'%');}).join(' · ')+'</p><div class="row">'+btn('rhythmStart','Начать чеканку','primary')+btn('closeDrill','В академию','quiet')+'</div></section>';
 root.querySelector('[data-action="rhythmStart"]')?.focus({preventScroll:true});
}
function runRhythm(){
 if(d?.k!=='rhythm'||d.started!==null)return;
 const p=psel(),g=d.drill;
 const block=!g.practice&&trainingBlock(d.id,d.k);if(block){toast(block);return;}
 root.innerHTML='<section class="training panel signal-lab"><h1>Чеканка в ритм</h1><div class="signal-stage"><span id="rhythm-count">1 / '+g.beats.length+'</span><span class="rhythm-ball" id="rhythm-ball" aria-hidden="true">⚽</span><strong id="rhythm-cue">Готовься</strong></div><div class="row">'+btn('rhythmHit','Коснуться мяча','primary')+btn('closeDrill','Отменить без затрат','quiet')+'</div><p id="rhythm-feedback" aria-live="polite"></p></section>';
 d.started=performance.now();root.querySelector('[data-action="rhythmHit"]')?.focus({preventScroll:true});
}
function trainingBlock(id,k){
 const p=Squad.known(s,id);if(!p)return 'Игрок не найден.';
 if(F.inRehab(p,s.day))return 'Игрок восстанавливается после травмы.';
 if(p.energy<12)return 'Для зачёта нужно 12 энергии.';
 if((s.trained[id+':'+k]??0)>=3)return 'Сегодня уже зачли это упражнение три раза.';
 if(TrainingPlan.receipt(s,id)?.mode==='rest')return 'Сегодня уже выбран день восстановления.';
 const q=trainingSlot(id);
 if(q.reason==='match')return 'До матча в '+clockCity(q.kickoff)+' не успеть завершить зачёт и добраться до стадиона.';
 if(q.reason==='exhibit')return 'Этот час пересекается с выставкой Эмилии.';
 if(q.reason==='travel')return 'Чтобы успеть на выставку, нужно выйти к '+clockCity(q.leaveBy)+'. На зачёт времени нет.';
 if(q.reason!=='ready')return 'Сегодня не осталось свободного часа для зачёта.';
 return null;
}
function drillAward(drill,practice,label){
 if(practice){const block=trainingBlock(drill.id,drill.k);return 'Проба без начисления.'+(block?' Зачёт пока недоступен: '+block:'');}
 if(!drill.claimed){
  const block=trainingBlock(drill.id,drill.k);if(block)return block+' Выйди без списания.';
  const q=trainingSlot(drill.id);
  const xp=PlayerStats.trainingAward(Squad.known(s,drill.id),s.day,drill.pendingScore);
  return (drill.saveFailed?'Не удалось сохранить. Энергия не списана. ':'')+'Результат ещё не применён. Если засчитать: −12 энергии, '+clockCity(q.start)+'–'+clockCity(q.end)+(xp?' · опыт +'+xp:'')+'.';
 }
 const labels=Cinema.unlockedLabels(drill);
 return drill.reward==null?'Зачёт не начислен.':label+' +'+drill.reward.toFixed(2).replace('.',',')+' · энергия −12 · '+clockCity(drill.rewardSlot.start)+'–'+clockCity(drill.rewardSlot.end)+(drill.xpGain?' · опыт +'+drill.xpGain:'')+'.'+(labels.length?' Открыто: '+labels.map(reportEscape).join(', ')+'.':'');
}
function awardButton(drill,practice,again,label){
 if(!drill.claimed&&trainingBlock(drill.id,drill.k))return practice?btn('retryFreeTrial','Повторить бесплатную пробу','quiet'):'';
 if(!practice&&!drill.claimed)return btn('claimDrill','Засчитать · −12 энергии','primary');
 return btn(again,label,practice?'primary':'quiet');
}
function claimRecentDrill(){
 if(!d?.done||d.claimed||!Number.isFinite(d.pendingScore)||!(['penlab','catchlab','rhythm','powerlab','sprintlab','pacelab','strengthlab','signal','readplay'].includes(d.k)||Object.hasOwn(drillTexts,d.k)))return;
 if(trainingBlock(d.id,d.k))return;
 const next=structuredClone(s),trainee=Squad.known(next,d.id),beforeComposure=d.k==='penlab'?F.composure(trainee):null;
 const slot=F.timedTrain(next,d.id,d.k,d.pendingScore,officialKickoff());
 if(slot){
  if(['powerlab','catchlab','sprintlab','tackle','dribble','pass','keeper','aim','rhythm','penlab','strengthlab','pacelab','signal','readplay'].includes(d.k)){
   const key=d.id+':'+d.k+':'+(d.game?.level??d.drill?.level??d.level); next.records[key]=Math.max(next.records[key]||0,Math.round(d.pendingScore*100));
  }
  const xp=PlayerStats.awardTrainingProgress(trainee,next.day,d.pendingScore);
  const unlocked=Abilities.unlockedByTraining(F,s,next,Squad.known(s,d.id),trainee);
  if(unlocked.length)trainee.lastTrainingUnlock={day:next.day,drill:d.k,unlocked};

  TrainingPlan.finish(next,d.id,d.k,slot.gain);
  const cityMilestone=!d.practice&&Story.recordCityTraining(next,d.id,d.k,d.pendingScore)?Story.cityRoleMilestones(next)?.drill:null;
  League.daily(next,'training');
  if(save(next)){
   s=next;d.claimed=true;d.rewardSlot=slot;d.reward=slot.gain;d.xpGain=xp;d.unlocked=unlocked;d.saveFailed=false;d.cityMilestone=cityMilestone;
   if(d.k==='penlab')d.composureGain=F.composure(trainee)-beforeComposure;
   hud();
  }else d.saveFailed=true;
 }
 if(d.k==='signal')renderSignalResult();else if(d.k==='readplay')renderReadPlay();else if(d.k==='penlab')renderPen();else if(d.k==='catchlab')renderCatch();else if(d.k==='powerlab')renderPower();else if(d.k==='sprintlab')renderSprint();else if(d.k==='pacelab')renderPace();else if(d.k==='strengthlab')renderStrength();else if(Object.hasOwn(drillTexts,d.k))renderDrillControls();else renderRhythmResult();
}
function rhythmTick(now){
 if(d?.k!=='rhythm'||d.started===null||d.done)return;
 const elapsed=drillElapsed(d,now),g=d.drill,i=RhythmDrill.position(g,elapsed);
 if(i>=0){
  const b=g.beats[i],hit=g.taps[i],text=hit?(hit===100?'✓ Точно':'✓ Поздно'):elapsed<b.at-b.ideal?'○ Мяч в воздухе':elapsed<=b.at+b.ideal?'● СЕЙЧАС':'◐ Поздно';
  const ball=$('#rhythm-ball');
  if(ball?.style&&!Presentation.read(s).reduce&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){
   const begin=i?g.beats[i-1].at+g.beats[i-1].late:0;
   const x=Math.sin(Math.PI*F.clamp((elapsed-begin)/Math.max(1,b.at-begin),0,1));
   ball.style.transform='translateY('+Math.round(-36*x)+'px)';
  }
  const label=i+':'+text;if(label===d.lastCue)return;d.lastCue=label;
  $('#rhythm-count').textContent=(i+1)+' / '+g.beats.length;$('#rhythm-cue').textContent=text;return;
 }
 const r=RhythmDrill.result(g,elapsed);if(!r)return;
 d.done=true;d.result=r;if(!g.practice)d.pendingScore=r.score;renderRhythmResult();
}
function renderRhythmResult(){
 const g=d.drill,r=d.result,action=g.practice?'rhythmRated':d.claimed?'rhythmAgain':'claimDrill';
 root.innerHTML='<section class="training panel signal-lab"><h1>Чеканка в ритм</h1><p role="status"><b>'+Math.round(r.score*100)+'%</b> · точно '+r.perfect+' · поздно '+r.late+' · пропущено '+r.missed+'</p><p>'+drillAward(d,g.practice,'Контроль')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: 20 касаний':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
 root.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
}
function beginStrength(practice=true,level="normal"){
 d={k:'strengthlab',id:psel().id,game:StrengthDrill.create((Math.random()*1e8+s.day*1699)>>>0,practice,level),started:null,done:false,pointer:null};
 renderStrength('strengthHold');
}
function strengthTempo(g){return Presentation.practiceElapsed(s,g.practice,1);}
function renderStrength(focus){
 const g=d.game,q=StrengthDrill.rep(g),r=g.log[g.i];
 const levels=g.practice&&g.start===null&&g.log.length===0?'<div class="row pen-lanes" role="group" aria-label="Сложность силовых повторений">'+Object.entries(StrengthDrill.levels).map(([id,x])=>'<button data-action="strengthLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+x.name+'</button>').join('')+'</div>':'';
 const best=s.records[d.id+':strengthlab:'+g.level];
 const head='<section class="training panel pen-lab strength-lab"><div class="eyebrow">'+(g.practice?'Без затрат':'12 зачётных повторений')+'</div><h1>Силовые повторения</h1><p class="muted">'+StrengthDrill.levels[g.level].name+(best!=null?' · Рекорд '+best+'%':'')+'</p>'+levels;
 if(!q){
  const action=g.practice?'strengthRated':d.claimed?'strengthAgain':'claimDrill';
  root.innerHTML=head+'<p role="status">Точных повторений: <b>'+g.log.filter(x=>x.ok).length+' из '+g.reps.length+'</b></p><p>'+drillAward(d,g.practice,'Контроль')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: 12 повторений':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  focus=action;
 }else{
  const max=1600,headway=(q.aim-q.window)/max*100,width=q.window*2/max*100;
  root.innerHTML=head+'<p>Удерживай кнопку или пробел, отпусти в зелёной зоне. Можно также нажать Enter дважды: начать и отпустить.</p><p>Повтор '+(g.i+1)+' / '+g.reps.length+'</p>'+
   '<div class="pen-meter" aria-hidden="true"><i style="left:'+headway+'%;width:'+width+'%;background:#83df7d"></i><b id="strength-marker" style="left:'+Math.min(100,(r?.used??0)/max*100)+'%"></b></div>'+
   (r?'<p role="status">'+(r.ok?'Точно':r.used<q.aim?'Слишком рано':'Слишком поздно')+'</p><div class="row">'+btn('strengthNext','Дальше','primary'):
    '<p id="strength-cue">Готовься</p><div class="row"><button class="primary strength-hold" data-action="strengthHold" data-strength>Удерживать</button>')+
   btn('closeDrill','Отменить','quiet')+'</div></section>';
 }
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
function strengthFrame(now){
 const g=d.game,q=StrengthDrill.rep(g),ms=StrengthDrill.elapsed(g,now,strengthTempo(g)),mark=$('#strength-marker'),cue=$('#strength-cue');
 if(!q||!mark||!cue)return;
 mark.style.left=Math.min(100,(ms??0)/16)+'%';
 const text=ms===null?'Готовься':Math.abs(ms-q.aim)<=q.window?'● ОТПУСКАЙ':ms<q.aim?'○ Держи':'◐ Поздно';
 if(cue.textContent!==text)cue.textContent=text;
}
function strengthEnd(){
 if(d?.k!=='strengthlab')return;
 d.pointer=null;if(StrengthDrill.release(d.game,performance.now(),strengthTempo(d.game)))renderStrength('strengthNext');
}
function beginPace(practice=true,level="normal"){
 d={k:'pacelab',id:psel().id,game:PaceDrill.create((Math.random()*1e8+s.day*1987)>>>0,practice,level),started:null,done:false,lastCue:''};
 renderPace('paceReady');
}
function renderPace(focus){
 const g=d.game, seconds=PaceDrill.duration(g)/1000, best=s.records[d.id+':pacelab:'+g.level];
 const head='<section class="training panel signal-lab"><div class="eyebrow">'+(g.practice?'Без затрат · '+seconds+' сек':'Зачёт · 60 секунд')+'</div><h1>Дистанция на выносливость</h1><p class="muted">'+PaceDrill.levels[g.level].name+(best!=null?' · Рекорд '+best+'%':'')+'</p>';
 const levels=g.practice?'<div class="row pen-lanes" role="group" aria-label="Сложность дистанции">'+Object.entries(PaceDrill.levels).map(([id,x])=>'<button data-action="paceLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+x.name+'</button>').join('')+'</div>':'';
 const tips='<p>Держи указанный темп как можно дольше. Быстрый расходует запас, лёгкий восстанавливает. Если запас иссякнет, игрок замедлится. Клавиши 1–3 переключают темп.</p>';
 if(d.done){
  const action=g.practice?'paceRated':d.claimed?'paceAgain':'claimDrill';
  root.innerHTML=head+'<p role="status"><b>'+Math.round(d.score*100)+'%</b> времени в нужном темпе</p><p>'+drillAward(d,g.practice,'Выносливость')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: 60 секунд':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  focus=action;
 }else if(d.started===null){
  root.innerHTML=head+tips+levels+'<div class="row">'+btn('paceReady','Начать дистанцию','primary')+btn('closeDrill','В академию','quiet')+'</div></section>';
 }else{
  root.innerHTML=head+tips+'<div class="signal-stage"><span id="pace-clock"></span><strong id="pace-target"></strong><p id="pace-reserve"></p></div><div class="row pen-lanes">'+PaceDrill.names.map((name,i)=>'<button data-action="pacePick:'+i+'" aria-pressed="'+(i===g.pace)+'">'+name+'</button>').join('')+btn('closeDrill','Отменить','quiet')+'</div></section>';
  paceFrame(performance.now());
 }
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
function paceFrame(now){
 if(d.started===null||d.done)return;
 const t=drillElapsed(d,now),v=PaceDrill.view(d.game,t);if(!v)return;
 if(v.remaining===0){
  d.score=PaceDrill.result(d.game,t);d.done=true;if(!d.game.practice)d.pendingScore=d.score;
  renderPace();return;
 }
 const [time,target,stock]=[Math.ceil(v.remaining/1000)+' сек',PaceDrill.names[v.target], 'Запас '+v.reserve+'% · сейчас '+PaceDrill.names[v.pace]];
 const key=[time,target,stock].join(':');if(d.lastCue===key)return;d.lastCue=key;
 $('#pace-clock').textContent=time;$('#pace-target').textContent='Нужный темп: '+target;$('#pace-reserve').textContent=stock;
}
function beginSprint(practice=true,level='normal'){
 d={k:'sprintlab',id:psel().id,game:SprintDrill.create((Math.random()*1e8+s.day*1627)>>>0,practice,level),started:null,done:false};
 renderSprint('sprintReady');
}
function renderSprint(focus){
 const g=d.game,q=SprintDrill.run(g),r=g.log[g.i],head='<section class="training panel signal-lab"><div class="eyebrow">'+(g.practice?'Без затрат':'Три зачётных спринта')+' · '+SprintDrill.levels[g.level].name+'</div><h1>Спринт со старта</h1>';
 const best=s.records[d.id+':sprintlab:'+g.level];
 const levels=q&&g.i===0&&d.started===null?'<div class="row pen-lanes" role="group" aria-label="Сложность спринта">'+Object.entries(SprintDrill.levels).map(([id,x])=>'<button data-action="sprintLevel:'+id+'" aria-pressed="'+(id===g.level)+'">'+x.name+'</button>').join('')+'</div><p class="muted">На сложном уровне шаги быстрее, окно старта короче, есть ложные сигналы. Рекорды отдельно'+(Number.isFinite(best)?' · рекорд '+best+'%':'')+'.</p>':'';
 const tips='<p>Стартуй только на «ЗЕЛЁНЫЙ». Затем чередуй левый и правый шаг в ровном ритме. Клавиши ← и → тоже работают.</p>';
 if(!q){
  const action=g.practice?'sprintRated':d.claimed?'sprintAgain':'claimDrill';
  root.innerHTML=head+'<p role="status"><b>'+Math.round(SprintDrill.score(g)*100)+'%</b></p><ol>'+g.log.map(x=>'<li>'+x.label+' · '+x.points+'%'+(x.millis?' · '+(x.millis/1000).toFixed(2).replace('.',',')+' с':'')+'</li>').join('')+'</ol><p>'+drillAward(d,g.practice,'Скорость')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: три спринта':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  focus=action;
 }else{
  const title='<p>Забег '+(g.i+1)+' / '+g.runs.length+'</p>';
  const content=r?'<p role="status">'+r.label+' · '+r.points+'%</p><div class="row">'+btn('sprintNext','Дальше','primary'):
   d.started===null?'<div class="row">'+btn('sprintReady','Приготовиться','primary'):
   g.launch===null?'<div class="signal-stage"><strong id="sprint-cue">ЖДИ</strong></div><div class="row">'+btn('sprintLaunch','Старт','primary'):
   '<div class="signal-stage"><strong id="sprint-cue">'+g.steps.length+' / 8 · '+(g.nextSide?'Правая':'Левая')+'</strong></div><div class="row">'+btn('sprintStep:0','Левый шаг',g.nextSide?'quiet':'primary')+btn('sprintStep:1','Правый шаг',g.nextSide?'primary':'quiet');
  root.innerHTML=head+levels+tips+title+content+btn('closeDrill','Отменить','quiet')+'</div></section>';
 }
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
function sprintFrame(now){
 if(d.started===null||d.done||d.game.log[d.game.i])return;
 const g=d.game,t=drillElapsed(d,now),sig=SprintDrill.signal(g,t);
 if(sig==='expired'){if(SprintDrill.expire(g,t))renderSprint('sprintNext');return;}
 if(g.launch!==null)return;
 const cue=$('#sprint-cue'),label=sig==='go'?'● ЗЕЛЁНЫЙ':sig==='false'?'◆ ЖЁЛТЫЙ — ЖДИ':'○ ЖДИ';if(cue&&cue.textContent!==label)cue.textContent=label;
}
function beginPower(practice=true,level='normal'){
 d={k:'powerlab',id:psel().id,game:PowerDrill.create((Math.random()*1e8+s.day*1501)>>>0,practice,level),started:null,done:false};
 renderPower('powerCharge');
}
function renderPower(focus){
 const g=d.game,q=PowerDrill.shot(g),r=g.log[g.i];
 const best=s.records[d.id+':powerlab:'+g.level];
 const head='<section class="training panel pen-lab"><div class="eyebrow">'+(g.practice?'Без затрат':'8 зачётных ударов')+' · '+PowerDrill.levels[g.level].name+'</div><h1>Сила удара</h1>';
 const levels=q&&g.i===0&&d.started===null?'<div class="row pen-lanes" role="group" aria-label="Сложность удара">'+Object.entries(PowerDrill.levels).map(([id,x])=>'<button data-action="powerLevel:'+id+'" aria-pressed="'+(g.level===id)+'">'+x.name+'</button>').join('')+'</div><p class="muted">Сложнее: уже окно удара, быстрее замах. Рекорды считаются отдельно'+(Number.isFinite(best)?' · рекорд '+best+'%':'')+'.</p>':'';
 if(!q){
  const action=g.practice?'powerRated':d.claimed?'powerAgain':'claimDrill';
  root.innerHTML=head+'<p role="status"><b>'+Math.round(PowerDrill.score(g)*100)+'%</b> · в зелёной зоне '+g.log.filter(x=>x.precise).length+' из '+g.shots.length+'</p><p>'+drillAward(d,g.practice,'Удар')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: 8 ударов':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  focus=action;
 }else{
  const meter='<div class="pen-meter" aria-hidden="true"><i style="left:'+((q.aim-q.span)*100)+'%;width:'+q.span*200+'%;background:#83df7d"></i><b id="power-marker" style="left:'+((r?.t??0)*100)+'%"></b></div>';
  root.innerHTML=head+levels+'<p>Нажми «Замах», затем «Удар» в зелёной зоне. На каждом мяче темп и цель меняются.</p><p>Удар '+(g.i+1)+' / '+g.shots.length+'</p>'+meter+
   (r?'<p role="status">Точность силы: '+r.percent+'%'+(r.precise?' · в зоне':' · вне зоны')+'</p>':'<p id="power-cue">Готовься</p>')+
   '<div class="row">'+(r?btn('powerNext','Дальше','primary'):d.started===null?btn('powerCharge','Замах','primary'):btn('powerStrike','Удар','primary'))+btn('closeDrill','Отменить','quiet')+'</div></section>';
 }
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
function powerFrame(now){
 const mark=$('#power-marker'),q=PowerDrill.shot(d.game),cue=$('#power-cue');if(d.started===null||!q||!mark||!cue)return;
 const t=PowerDrill.mark(d.game,drillElapsed(d,now));if(t===null)return;
 mark.style.left=(t*100)+'%';const msg=t<q.aim-q.span?'○ Замах':t>q.aim+q.span?'◐ Поздно':'● БЕЙ';if(cue.textContent!==msg)cue.textContent=msg;
}
function beginCatch(practice=true,level='normal'){
 d={k:'catchlab',id:psel().id,game:CatchDrill.create((Math.random()*1e8+s.day*1433)>>>0,practice,level),started:null,done:false,reward:null};
 renderCatch('catchLaunch');
}
function renderCatch(focus){
 const g=d.game,q=CatchDrill.shot(g),r=g.log[g.i];
 const head='<section class="training panel pen-lab catch-lab"><div class="eyebrow">'+(g.practice?'Без затрат':'10 зачётных мячей')+' · '+CatchDrill.levels[g.level].name+'</div><h1>Ловля мяча</h1>';
 const best=s.records[d.id+':catchlab:'+g.level];
 const levels=q&&g.i===0&&d.started===null?'<div class="row pen-lanes" role="group" aria-label="Сложность ловли">'+Object.entries(CatchDrill.levels).map(([id,x])=>'<button data-action="catchLevel:'+id+'" aria-pressed="'+(g.level===id)+'">'+x.name+'</button>').join('')+'</div><p class="muted">На сложном уровне направление видно позже и окно ловли уже'+(Number.isFinite(best)?' · рекорд '+best+'%':'')+'.</p>':'';
 const count=name=>g.log.filter(x=>x.label===name).length;
 if(!q){
  focus=g.practice?'catchRated':d.claimed?'catchPractice':'claimDrill';
  root.innerHTML=head+'<p role="status">Поймано: '+count('Поймал')+' · отбито: '+count('Отбил')+' · пропущено: '+count('Пропустил')+'</p><p>'+drillAward(d,g.practice,'Сейв')+'</p><div class="row">'+awardButton(d,g.practice,focus,g.practice?'Зачёт: 10 мячей':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
 }else if(d.started===null||r){
  root.innerHTML=head+levels+'<p>Выбери сторону и высоту, потом нажми «Ловить», когда мяч подлетит к линии. Точно: 100, отбивание: 50. Клавиши: 1–3 — сторона, ↑/↓ — высота.</p><p>Мяч '+(g.i+1)+' / '+g.shots.length+'</p>'+
   (r?'<p role="status">'+r.label+' · '+r.result+' очков</p>':'')+'<div class="row">'+(r?btn('catchNext','Дальше','primary'):btn('catchLaunch','Подать мяч','primary'))+btn('closeDrill','Отменить','quiet')+'</div></section>';
 }else{
  const pressed=(group,value,label,selected)=>'<button data-action="'+group+':'+value+'" aria-pressed="'+(value===selected)+'">'+label+'</button>';
  root.innerHTML=head+'<p><b>Мяч '+(g.i+1)+' / '+g.shots.length+'</b> · <span id="catch-direction" aria-live="polite">'+(CatchDrill.cue(g,drillElapsed(d,performance.now()))?.revealed?CatchDrill.lanes[q.lane]+' · '+CatchDrill.heights[q.height]:'Жди направления')+'</span></p><div class="pen-meter" aria-hidden="true"><i style="left:'+((1-g.window/q.arrival)*100)+'%;width:'+(g.window/q.arrival*100)+'%"></i><b id="catch-marker"></b></div><p id="catch-cue">Мяч летит</p>'+
   '<div class="row pen-lanes">'+CatchDrill.lanes.map((x,i)=>pressed('catchLane',i,x,g.lane)).join('')+'</div>'+
   '<div class="row pen-lanes">'+CatchDrill.heights.map((x,i)=>pressed('catchHeight',i,x,g.height)).join('')+'</div>'+
   '<div class="row"><button class="primary" data-action="catchHit"'+(g.lane===null||g.height===null?' disabled':'')+'>Ловить</button>'+btn('closeDrill','Отменить','quiet')+'</div></section>';
 }
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
function catchFrame(now){
 if(d.started===null||d.done||d.game.log[d.game.i])return;
 const t=drillElapsed(d,now),c=CatchDrill.cue(d.game,t);if(!c)return;
 if(c.expired){if(CatchDrill.catchBall(d.game,t,true))renderCatch('catchNext');return;}
 const dir=$('#catch-direction'),q=CatchDrill.shot(d.game);
 if(dir&&c.revealed&&q){const hint=CatchDrill.lanes[q.lane]+' · '+CatchDrill.heights[q.height];if(dir.textContent!==hint)dir.textContent=hint;}
 const mark=$('#catch-marker'),cue=$('#catch-cue');if(mark)mark.style.left=(c.progress*100)+'%';
 if(cue){const str=c.ready?'● ЛОВИ':'○ Мяч летит';if(cue.textContent!==str)cue.textContent=str;}
}
function beginPen(practice,level='normal'){
 const p=psel();
 d={k:'penlab',id:p.id,game:PenTrain.create((Math.random()*1e8+s.day*1901)>>>0,practice,level),started:performance.now(),done:false,reward:null};renderPen("penLane:0");
}
function renderPen(focusAction){
 const g=d.game,p=psel(),q=PenTrain.current(g),event=g.log[g.i];
 const head='<section class="training panel pen-lab"><div class="eyebrow">'+p.name+' · '+(g.practice?'Без затрат':'5 зачётных ударов')+'</div><h1>Пенальти</h1>';
 if(!q){
  const action=g.practice?'penRated':d.claimed?'penAgain':'claimDrill';
  root.innerHTML=head+'<p role="status"><b>'+g.log.filter(x=>x.type==='гол').length+' из '+g.rounds.length+'</b> · '+drillAward(d,g.practice,'Удар')+(d.composureGain>0?' · Самообладание +'+d.composureGain.toFixed(2).replace('.',','):'')+'</p><div class="row">'+awardButton(d,g.practice,action,g.practice?'Зачёт: пять ударов':'Повторить пробу')+btn('closeDrill',!g.practice&&!d.claimed?'Выйти без начисления':'В академию','quiet')+'</div></section>';
  root.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});return;
 }
 const setup=!event&&g.i===0&&g.lane===null?'<details class="drill-options"'+(focusAction?.startsWith('penLevel:')?' open':'')+'><summary>Сложность и рекорды</summary><div class="row pen-lanes" role="group" aria-label="Сложность пенальти">'+Object.entries(PenTrain.levels).map(([v,x])=>'<button data-action="penLevel:'+v+'" aria-pressed="'+(g.level===v)+'">'+x.name+'</button>').join('')+'</div><p class="muted">'+Object.entries(PenTrain.levels).map(([v,x])=>{const n=s.records[d.id+':penlab:'+v];return x.name+': '+(n==null?'нет зачёта':n+'%');}).join(' · ')+'</p></details>':'';
 root.innerHTML=head+'<p>Выбери угол и бей в светлой зоне.</p><div class="row spread"><b>Удар '+(g.i+1)+' / '+g.rounds.length+'</b><span>Голов: '+g.log.filter(x=>x.type==='гол').length+'</span></div>'+
 '<p id="pen-read" class="muted">'+(event?'Вратарь прыгнул '+['влево','в центр','вправо'][event.dive]:'Вратарь готовится…')+'</p>'+
 '<div class="pen-meter" aria-hidden="true"><i style="left:'+((q.goal-q.width)*100)+'%;width:'+q.width*200+'%"></i><b id="pen-marker"></b></div>'+
 (event?'<p role="status"><b>'+cap(event.type)+'</b> · направление: '+PenTrain.lanes[event.lane]+'</p><div class="row">'+btn('penNext','Дальше','primary'):
 '<div class="pen-lanes pen-targets" role="group" aria-label="Угол удара">'+PenTrain.lanes.map((x,i)=>'<button data-action="penLane:'+i+'" aria-pressed="'+(g.lane===i)+'">'+x+'</button>').join('')+'</div><div class="row"><button class="primary" data-action="penKick"'+(g.lane===null?' disabled':'')+'>Пробить</button>')+
 btn('closeDrill','Отменить','quiet')+'</div>'+setup+(!event?'<details class="drill-options"><summary>Управление</summary><p>Клавиши 1–3 выбирают угол, пробел на кнопке «Пробить» наносит удар. Если ждать, вратарь меняет направление.</p></details>':'')+'</section>';
 if(focusAction)root.querySelector('[data-action="'+focusAction+'"]')?.focus({preventScroll:true});
}
function penFrame(now){
 const mark=$('#pen-marker'),event=d.game.log[d.game.i],p=event?.t??PenTrain.marker(d.game,drillElapsed(d,now));
 if(mark&&p!==null)mark.style.left=(p*100)+'%';
 const label=$('#pen-read'),hint=!event&&PenTrain.keeper(d.game,drillElapsed(d,now));
 if(label&&hint){const text=(hint.late?'Вратарь меняет направление: ':'Вратарь готовится прыгнуть ')+['влево','в центр','вправо'][hint.lane];if(label.textContent!==text)label.textContent=text;}
}
function beginDrill(k){if(!Object.hasOwn(F.drills,k))return;if(k==='readplay'){beginReadPlay(true);return;}if(k==='signal'){signalScreen();return;}if(k==='penlab'){beginPen(true);return;}if(k==='rhythm'){rhythmScreen();return;}if(k==='catchlab'){beginCatch();return;}if(k==='powerlab'){beginPower();return;}if(k==='sprintlab'){beginSprint();return;}if(k==='pacelab'){beginPace();return;}if(k==='strengthlab'){beginStrength();return;}legacyScreen(k,true);}
function classicLevels(k){return k==='tackle'?TackleDrill.levels:k==='dribble'?Slalom.levels:k==='pass'?PassingDrill.levels:k==='keeper'?ReflexKeeper.levels:k==='aim'?TargetShot.levels:null;}
function tackleRecords(s,id){
 return Object.entries(TackleDrill.levels).map(([key,{name}])=>({name,score:s.records[id+':tackle:'+key]??null}));
}
function legacyScreen(k,practice,level='normal',cityCoach=false){
 const p=psel(),options=classicLevels(k);
 const chosenLevel=options&&Object.hasOwn(options,level)?level:'normal',source=tab==='reports'&&practice&&reportId?MatchReport.find(s,reportId):null;
 const key=MatchReport.matchLearning(source)?.exercise===k?MatchReport.practiceKey(source,p.id,chosenLevel,Presentation.read(s).practiceTempo):null;
 const plan=cityCoach?Story.cityTrialProgress(s):null;
 const brief=plan?.exercise===k&&p.id==='P09'?YardPrologue.cityCoachBrief(plan,Story.cityRoleObjective(s),Story.cityRoleMilestones(s)?.match,practice):'';
 if(brief&&k==='pass')prewarmCityPassingArt(Presentation.read(s));
 d={k,id:p.id,practice,cityCoach,reportKey:key,level:chosenLevel,total:k==='aim'?TargetShot.count(practice):k==='keeper'?ReflexKeeper.count(practice):k==='dribble'?Slalom.count(practice):k==='pass'?PassingDrill.count(practice):practice?2:k==='tackle'?8:5,seed:key?MatchReport.practiceSeed(key):(Math.random()*1e8+s.day*2851)>>>0,started:null,done:false};
 const modes=brief?'<div class="row coach-drill-modes" role="group" aria-label="Режим упражнения">'+
  [['rated','Зачёт'],['practice','Бесплатная проба']].map(([id,label])=>'<button type="button" class="quiet" data-action="coachMode:'+id+'" aria-pressed="'+((id==='practice')===practice)+'">'+label+'</button>').join('')+'</div>':'';
 const hint=k==='tackle'?'Жди сигнала «ЧИСТО». Отбор во время финта не засчитывается.':k==='dribble'?'На высокой сложности ворота подходят быстрее, а защитники начинают двигаться раньше.':k==='keeper'?'На высокой сложности мяч быстрее, направление видно позже, а замах иногда обманывает.':k==='aim'?'На высокой сложности мишень меньше и движется быстрее, а ветер появляется раньше.':'На высокой сложности партнёр быстрее, окно приёма уже, ветер и соперник появляются раньше.';
 const levels=options?'<div class="row pen-lanes" role="group" aria-label="'+(k==='tackle'?'Сложность отбора':'Сложность упражнения')+'">'+Object.entries(options).map(([id,x])=>'<button data-action="'+(k==='tackle'?'tackleLevel':'classicLevel')+':'+id+'" aria-pressed="'+(d.level===id)+'">'+x.name+'</button>').join('')+'</div><p class="muted">'+hint+'</p><div class="row" aria-label="Рекорды по сложности">'+Object.entries(options).map(([id,x])=>{const n=s.records[p.id+':'+k+':'+id];return '<span class="tag">'+x.name+': '+(n==null?'нет зачёта':n+'%')+'</span>';}).join('')+'</div>':'';
 root.innerHTML='<section class="training panel"><div class="eyebrow">'+p.name+' · '+(practice?'Бесплатная проба':'Зачёт')+'</div><h1>'+F.drills[k][0]+'</h1><p>'+drillTexts[k]+'</p>'+brief+modes+'<p class="muted">'+(practice?(k==='dribble'?'Трое ворот в пробе, без затрат.':k==='pass'?'Три передачи в пробе, без затрат.':k==='keeper'?'Три удара в пробе, без затрат.':'Две попытки без затрат.'):(k==='dribble'?'Двенадцать ворот.':k==='pass'?'Десять передач.':k==='keeper'?'Десять ударов.':k==='tackle'?'Восемь дуэлей.':'Пять попыток.')+' Результат можно принять или отменить.')+'</p><div class="row">'+btn('legacyStart','Начать','primary')+btn('closeDrill',d.cityCoach?'К зачёту Алекса':tab==='reports'?'К протоколу':'В академию','quiet')+'</div>'+(levels?'<details class="drill-options"'+(level!=='normal'?' open':'')+'><summary>Сложность и рекорды</summary>'+levels+'</details>':'')+'</section>';
 root.querySelector('[data-action="legacyStart"]')?.focus({preventScroll:true});
}
function legacyStart(){
 const {k,id,practice,total}=d,p=psel();
 const block=!practice&&(p.id!==id?'Выбран другой игрок.':trainingBlock(id,k));
 if(block){toast(block+' Проба остаётся бесплатной.');return;}
 Object.assign(d,{round:0,results:[],started:performance.now(),aim:300,lane:1,blocked:0,message:''});
 nextDrill(false);
 root.innerHTML='<section class="training panel"><div class="eyebrow">'+(practice?'Проба без затрат':'Зачёт')+' · '+p.name+(classicLevels(k)?' · '+classicLevels(k)[d.level].name:'')+'</div><h1>'+F.drills[k][0]+'</h1><p class="muted">'+drillTexts[k]+'</p><div class="row spread"><b id="drill-count"></b><span id="drill-message" class="muted" aria-live="polite"></span></div>'+(d.cityCoach&&!practice?'<div class="coach-run-receipt"><p class="coach-run-progress" id="coach-run-progress"></p>'+(k==='pass'?'<ol id="coach-pass-receipt" aria-label="Очки по попыткам"></ol>':'')+'</div>':'')+'<div class="drill-workspace"><canvas class="drillboard'+(k==='keeper'?' keeper-board':'')+'" id="drill" width="600" height="255" aria-label="Поле тренировочного упражнения"></canvas><div class="drill-actions"><div class="row drill-buttons" id="drill-buttons"></div>'+(d.cityCoach&&!practice?'<button id="coach-run-retry" class="quiet" data-action="restartCoachDrill" hidden>Начать заново без начисления</button>':'')+btn('closeDrill','Выйти без начисления','quiet')+'</div></div></section>';
 drawDrill(performance.now());renderDrillControls();root.querySelector('#drill-buttons button')?.focus({preventScroll:true});
}
function nextDrill(message=true){d.start=performance.now();if(d.k==='aim')d.aimShot=TargetShot.shot(d.seed,d.round,d.level);d.limit=d.k==='dribble'?1500:d.k==='keeper'?1850:d.k==='aim'?Infinity:3500;if(d.k==='keeper'){d.keeper=ReflexKeeper.shot(d.seed,d.round,d.level);d.limit=d.keeper.end;}if(d.k==='dribble'){d.gate=Slalom.gate(d.seed,d.round,d.level);d.limit=d.gate.duration;}if(d.k==='pass'){d.passReplay=null;d.pass=PassingDrill.drill(d.seed,d.round,d.level);d.limit=d.pass.limit;}if(d.k==='tackle'){d.duel=TackleDrill.duel(d.seed,d.level,d.round);d.limit=d.duel.end;}d.held=false;d.charge=0;if(!message)d.message=''}
function classicElapsed(d,now){return ['tackle','dribble','pass','keeper','aim'].includes(d.k)?Presentation.practiceElapsed(s,d.practice,now-d.start):now-d.start}
function drillNow(){return classicElapsed(d,performance.now())}
function addDrill(v,note){
 if(!d||d.done||d.lock||d.interrupted||d.started===null||!Array.isArray(d.results))return;
 d.results.push(F.clamp(v,d.k==='dribble'?-.5:0,1));d.message=note??('Результат попытки: '+fmt(v*100)+'%');d.round++;updateCoachPassMarks();
 if(d.round===d.total){
  d.done=true;d.score=F.clamp(d.results.reduce((a,b)=>a+b,0)/d.total,0,1);if(!d.practice)d.pendingScore=d.score;
  if(d.practice&&d.reportKey){
   const next=structuredClone(s), result=MatchReport.savePractice(next,d.reportKey,d.score);
   if(result){d.practiceReceipt=result;if(save(next))s=next;else d.practiceRecordUnsaved=true;}
  }
  renderDrillControls();root.querySelector('#drill-buttons button')?.focus({preventScroll:true});return;
 }
 d.lock=true;
 if(d.cityCoach&&d.practice&&d.k==='pass'){
  d.waitCoachPass=true;renderDrillControls();root.querySelector('[data-action="coachPassNext"]')?.focus({preventScroll:true});return;
 }
 const x=d;setTimeout(()=>{if(d===x&&!d.done&&!d.interrupted){d.lock=false;nextDrill()}},480);
}
function drillEllipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function drawPassRunner(c,x,y,colour,direction,t,still){
 const step=still?0:Math.sin(t*.022)*3;
 c.save();c.translate(Math.round(x),y);if(direction<0)c.scale(-1,1);
 drillEllipse(c,0,11,13,6,'#163b30');
 drillEllipse(c,-6,8+step,3,5,'#253043');
 drillEllipse(c,6,8-step,3,5,'#253043');
 drillEllipse(c,-9,1,3,5,'#d8a881');
 drillEllipse(c,9,1,3,5,'#d8a881');
 drillEllipse(c,0,1,9,8,colour);
 drillEllipse(c,2,-5,5,6,'#e3b28d');
 c.fillStyle='#353044';c.fillRect(0,-10,6,3);
 c.restore();
}
function coachRunProgress(d){
 if(!d.cityCoach||d.practice||!Array.isArray(d.results)||!(d.total>0))return '';
 const reached=d.results.reduce((sum,x)=>sum+Math.max(0,x),0),total=d.total;
 const current=Math.floor((reached/total)*100+1e-9),best=Math.floor(((reached+total-d.results.length)/total)*100+1e-9);
 return 'Зачёт: '+current+' / 100 · цель 80'+(best<80?' · цель уже недостижима':current>=80?' · цель достигнута':'');
}
function coachPassMarks(drill){
 if(!drill?.cityCoach||drill.practice||drill.k!=='pass'||!Array.isArray(drill.results)||!Number.isSafeInteger(drill.total)||drill.total<1||drill.total>12)return '';
 return Array.from({length:drill.total},(_,i)=>{
  const value=drill.results[i],score=Number.isFinite(value)?Math.round(Math.max(0,Math.min(1,value))*100):null;
  const status=score===null?'waiting':score>=100?'hit':score>0?'partial':'miss';
  return '<li data-outcome="'+status+'" aria-label="Попытка '+(i+1)+': '+(score===null?'предстоит':score+' из 100')+'">'+(score===null?'·':score)+'</li>';
 }).join('');
}
function updateCoachPassMarks(){
 const el=$('#coach-pass-receipt');
 if(!el||!el.dataset||!Array.isArray(d?.results))return;
 const key=String(d.results.length);
 if(el.dataset.done!==key){el.innerHTML=coachPassMarks(d);el.dataset.done=key;}
}
function coachCanRestart(d){
 return Boolean(d?.cityCoach&&!d.practice&&!d.done&&!d.interrupted&&Array.isArray(d.results)&&d.results.length>0&&
  d.results.reduce((sum,x)=>sum+Math.max(0,x),0)+d.total-d.results.length<.8*d.total-1e-9);
}
const cachedCityTrainingArt=new Map();
function cityTrainingImage(key,settings){
 if(settings?.lite||settings?.contrast||typeof window.Image!=='function')return null;
 const url=window.RisingYardArt?.[key];
 if(!url)return null;
 let img=cachedCityTrainingArt.get(url);
 if(!img){
  img=new window.Image();cachedCityTrainingArt.set(url,img);
  img.src=url;
 }
 return img.complete&&img.naturalWidth>0&&img.naturalHeight>0?img:null;
}
const cityPassingActors=['pass-run-blue-a','pass-run-blue-b','pass-run-amber-a','pass-run-amber-b'];
function prewarmCityPassingArt(settings){
 cityTrainingImage('city-passing-ground',settings);
 for(const key of cityPassingActors)cityTrainingImage(key,settings);
}
function cityPassingActor(c,x,y,direction,t,still,side,settings){
 const phase=still?0:Math.floor(Math.max(0,t)/140)%2;
 const key=cityPassingActors[(side==='blocker'?2:0)+phase];
 const img=cityTrainingImage(key,settings);
 if(!img)return false;
 const h=37,w=h*img.naturalWidth/img.naturalHeight;
 drillEllipse(c,x,y+10,11,3,side==='blocker'?'#ffad78':'#9bdfef');
 c.save();c.translate(Math.round(x),y+9);if(direction<0)c.scale(-1,1);
 c.drawImage(img,-w/2,-h,w,h);c.restore();
 return true;
}
function passDrillBackground(el,c,drill,settings){
 const art=drill?.cityCoach&&drill.k==='pass'?cityTrainingImage('city-passing-ground',settings):null;
 if(art){
  c.drawImage(art,0,0,600,255);
  c.fillStyle='#112a26a0';c.fillRect(0,0,600,255);
  if(el.dataset.trainingArtwork!=='city-passing-ground')el.dataset.trainingArtwork='city-passing-ground';
  return;
 }
 if(el.dataset?.trainingArtwork)delete el.dataset.trainingArtwork;
 c.fillStyle='#153c37';c.fillRect(0,0,600,255);
 for(let i=0;i<600;i+=50){c.fillStyle=i%100?'#215543':'#245d46';c.fillRect(i,0,50,255);}
}
function drawDrill(now){const el=$('#drill');if(!d||!el)return;const c=el.getContext('2d'),replay=d.k==='pass'?d.passReplay:null,age=replay?now-replay.at:Infinity,
 reduce=replay&&(Presentation.read(s).reduce||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches),
 frame=replay&&(age<480||d.waitCoachPass)?PassingDrill.travel(d.pass,replay.t,age,reduce):null,
 t=frame?frame.time:d.waitCoachPass?d.limit:d.lock?0:classicElapsed(d,now);passDrillBackground(el,c,d,d.cityCoach&&d.k==='pass'?Presentation.read(s):null);$('#drill-count').textContent=(d.done?'Готово':(d.k==='dribble'?'Ворота ':'Попытка ')+(d.round+(d.waitCoachPass?0:1))+' / '+d.total)+(d.k==='dribble'?' · '+Math.round(d.results.reduce((a,b)=>a+b,0)*100)+' очков':'');const feedback=$('#drill-message');if(d.cityCoach&&!d.practice){const line=$('#coach-run-progress'),label=coachRunProgress(d);if(line&&line.textContent!==label)line.textContent=label;const retry=$('#coach-run-retry');if(retry){const hidden=!coachCanRestart(d);if(retry.hidden!==hidden)retry.hidden=hidden;}}if((d.k!=='dribble'||d.done||d.lock)&&feedback.textContent!==d.message)feedback.textContent=d.message;if(d.done&&!frame){c.fillStyle='#11233b';c.fillRect(52,63,496,126);c.textAlign='center';c.font='bold 30px system-ui';c.fillStyle='#f6cb68';c.fillText(fmt(100*d.score)+'% · тренировка завершена',300,118);c.font='17px system-ui';c.fillStyle='#f3f6ff';c.fillText(d.practice?'Бесплатная проба':d.claimed?'Зачёт завершён':'Результат ожидает подтверждения',300,155);return}
if(d.k==='aim'){c.strokeStyle='#e6f4f3';c.lineWidth=4;c.strokeRect(40,25,520,126);for(let i=50;i<560;i+=23){c.strokeStyle='#e6f4f33a';c.beginPath();c.moveTo(i,25);c.lineTo(i,150);c.stroke()}const q=d.aimShot,tx=TargetShot.target(q,t);drillEllipse(c,tx,86,q.edge,q.edge,'#edc665');drillEllipse(c,tx,86,q.centre,q.centre,'#fff0ab');c.fillStyle='#9deafa';c.fillRect(d.aim+q.wind-2,103,4,39);drillEllipse(c,300,188,12,12,'#f5f5ee');if(d.held)d.charge=Math.min(1,Presentation.practiceElapsed(s,d.practice,now-d.charged)/1200);c.fillStyle='#102b2c';c.fillRect(65,223,470,11);c.fillStyle='#aaf283';c.fillRect(65,223,d.charge*470,11);c.fillStyle='#f4ecb2';c.fillRect(65+470*.67,220,3,17)}
if(d.k==='keeper'){
 for(let i=0;i<3;i++){const x=125+i*175;c.strokeStyle='#e6f4f386';c.strokeRect(x-78,20,156,207);}
 c.fillStyle='#f6cb68';c.fillRect(46,209,508,3);
 const q=d.keeper,x=ReflexKeeper.ball(q,t);
 drillEllipse(c,x.x,x.y,12,12,'#eff7ff');c.font='16px system-ui';c.textAlign='center';
 c.fillStyle='#d9e7f2';c.fillText(t<q.reveal?'Следи за замахом':'Мяч в полёте',300,243);
}
if(d.k==='dribble'){
 const gate=d.gate,amt=F.clamp(t/d.limit,0,1),y=29+163*amt,gx=Slalom.laneX(gate.lane);
 c.strokeStyle='#e6f4f380';for(let i=0;i<3;i++)c.strokeRect(Slalom.laneX(i)-76,20,152,214);
 c.fillStyle='#aaf283';c.fillRect(gx-55,y,8,22);c.fillRect(gx+47,y,8,22);c.fillRect(gx-55,y,110,5);
 drillEllipse(c,Slalom.defender(gate,t),y+9,14,14,'#f5b153');drillEllipse(c,Slalom.laneX(d.lane),215,12,12,'#ffffff');
 const labels=['слева','по центру','справа'],deck=$('#slalom-lanes');if(deck?.dataset&&deck.dataset.lane!==String(d.lane)){deck.dataset.lane=d.lane;[...deck.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===d.lane)));}
 if(!d.lock&&t<=d.limit){const msg=(d.message?d.message+' · ':'')+'Ворота '+labels[gate.lane];if(feedback.textContent!==msg)feedback.textContent=msg;}
}
if(d.k==='tackle'){
 const cue=d.lock?'between':TackleDrill.cue(d.duel,t),text=TackleDrill.label(cue),button=$('#tackle-strike');
 const hint=$('#tackle-cue');if(hint&&hint.textContent!==text)hint.textContent=text;
 if(button?.dataset&&button.dataset.cue!==cue)button.dataset.cue=cue;
 c.fillStyle=cue==='clean'?'#9dfbb5':'#e3eaed';c.fillRect(224,43,152,150);drillEllipse(c,TackleDrill.position(d.duel,t),117,15,15,'#39798b');
}
if(d.k==='pass'){
 const q=d.pass,k=PassingDrill.sample(q,frame?replay.t:t),player=PassingDrill.runner(q,t);
 const cue=frame?'between':d.lock?'between':PassingDrill.cue(q,t,k),state=$('#pass-window');
 const labels={between:'Следующая попытка',expired:'Время вышло',blocked:'Пас перекрыт',exact:'Открыт · +100',reach:'Успеет · +50',wait:'Жди'};
 if(state&&state.textContent!==labels[cue])state.textContent=labels[cue];
 if(state?.dataset&&state.dataset.cue!==cue)state.dataset.cue=cue;
 c.fillStyle=cue==='exact'?'#aaf2839c':cue==='blocked'?'#e5886280':'#aaf28350';c.fillRect(k.goal-q.exact,35,q.exact*2,51);c.strokeStyle='#d5f7df';c.strokeRect(k.goal-q.exact,35,q.exact*2,51);
 if(!frame){c.strokeStyle='#f6cb68';c.setLineDash([6,5]);c.beginPath();c.moveTo(300,207);c.lineTo(k.goal,61);c.stroke();c.setLineDash([]);}
 const visual=Presentation.read(s),still=visual.reduce||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const painted=el.dataset?.trainingArtwork==='city-passing-ground';
 const playerDir=PassingDrill.runner(q,t+16)-player;
 const receiver=painted&&cityPassingActor(c,player,61,playerDir,t,still,'receiver',visual);
 if(!receiver)drawPassRunner(c,player,61,'#83bee7',playerDir,t,still);
 c.fillStyle='#f4f6ff';c.fillRect(k.arrival-10,81,20,4);
 let defender=false;
 if(q.intercept){const x=PassingDrill.defender(q,t),direction=PassingDrill.defender(q,t+16)-x;defender=painted&&cityPassingActor(c,x,137,direction,t+70,still,'blocker',visual);if(!defender)drawPassRunner(c,x,137,'#df8558',direction,t+70,still);}
 if(el.dataset){
  if(receiver){const actors=defender?'receiver-and-defender':'receiver';if(el.dataset.trainingActors!==actors)el.dataset.trainingActors=actors;}
  else if(el.dataset.trainingActors)delete el.dataset.trainingActors;
 }

 drillEllipse(c,frame?.x??300,(frame?.y??207)+3,10,5,'#123a35');
 drillEllipse(c,frame?.x??300,frame?.y??207,8,8,'#e9f4ee');c.font='16px system-ui';c.textAlign='center';c.fillText(q.wind?'Ветер '+(q.wind>0?'→':'←'):'Без ветра',300,243);
 const note=$('#pass-conditions'),caption=(q.wind?'Ветер '+(q.wind>0?'вправо':'влево'):'Без ветра')+(q.intercept?' · возможен перехват':'');
 if(note&&note.textContent!==caption)note.textContent=caption;
}
if(!d.lock&&t>d.limit){if(d.k==='dribble'){const x=Slalom.resolve(d.gate,d.lane);addDrill(x.points/100,x.message);}else addDrill(0,d.k==='tackle'?'Не успел: окно отбора прошло.':d.k==='pass'?'Не успел отдать передачу.':undefined)}}
function renderDrillControls(){updateCoachPassMarks();const b=$('#drill-buttons');if(!b||!d)return;if(d.done){
 if(d.cityCoach){const back=root.querySelector('[data-action="closeDrill"]');if(back)back.textContent=d.practice||d.claimed?'К зачёту Алекса':'Назад без начисления';}
 const coachNote=d.cityCoach&&d.claimed?(d.cityMilestone?'Тренер принял зачёт: '+d.cityMilestone.score+' из 100.':'Тренировка сохранена, но для зачёта у тренера нужно 80 из 100.'):'';
 b.innerHTML='<p role="status">'+drillAward(d,d.practice,sn[F.drills[d.k][1]])+(coachNote?' <strong>'+coachNote+'</strong>':'')+'</p>'+reportPracticeResult(d.practiceReceipt)+(d.practiceRecordUnsaved?'<p role="status">Результат этой пробы не сохранился.</p>':'')+'<div class="row">'+(d.practice?(tab!=='reports'&&!trainingBlock(d.id,d.k)?btn('legacyRated','Перейти к зачёту','primary'):'')+btn('legacyAgain','Повторить пробу','quiet'):awardButton(d,false,'legacyAgain','Новая бесплатная проба'))+'</div>';return}
if(d.waitCoachPass){b.innerHTML=btn('coachPassNext','Следующая передача','primary');return;}
b.innerHTML=d.k==='aim'?'<button class="primary" data-charge>Удерживать для удара</button>':d.k==='dribble'?'<div id="slalom-lanes" class="row pen-lanes" role="group" aria-label="Дорожка слалома">'+['Слева','Центр','Справа'].map((x,i)=>'<button data-action="lane:'+i+'" aria-pressed="'+(d.lane===i)+'">'+x+'</button>').join('')+'</div>':d.k==='keeper'?['Слева','Центр','Справа'].map((x,i)=>btn('lane:'+i,x)).join(''):(d.k==='tackle'?'<button id="tackle-strike" type="button" class="primary" data-action="strike" data-cue="wait" aria-label="Отбор" aria-describedby="tackle-cue"><span>Отбор</span><strong id="tackle-cue">○ ЖДИ</strong></button>':(d.k==='pass'?'<div class="pass-controls"><button class="primary" data-action="strike" aria-describedby="pass-instruction">Отдать пас</button><span id="pass-window" class="pass-window" data-cue="wait">Жди</span><span id="pass-instruction" hidden>Отдай пас, когда партнёр окажется в окне приёма.</span><small id="pass-conditions"></small></div>':btn('strike','Отдать пас','primary')))}
function finishAim(){
 if(!d||d.k!=='aim'||!d.held)return;
 const now=performance.now(),elapsed=classicElapsed(d,now),held=Presentation.practiceElapsed(s,d.practice,now-d.charged);
 d.held=false;
 const q=TargetShot.score(d.aimShot,elapsed,d.aim,held);addDrill(q.points/100,q.message);
}
function act(a){const [k,v,j]=a.split(':');
if(k==='closeDrill'&&d?.cityCoach&&tab==='academy'){
 d=null;nav('career');$('#city-trial-heading')?.focus();return;
}
if(tab==='league'&&k==='seasonBook'&&/^[0-9]+$/.test(v)){
 seasonBookPage=League.archivePage(s,+v).page;seasonBookHighlight=null;render();
 $('#season-older-title')?.focus();return;
}
if(tab==='league'&&k==='seasonBookFind'){
 const n=Number($('#older-season-number')?.value),page=Number.isSafeInteger(n)&&n>0?League.archiveFind(s,n):null;
 if(page===null){toast('Этого номера нет в кратком архиве. Проверь восемь последних сезонов выше.');return;}
 seasonBookPage=page;seasonBookHighlight=n;render();$('#season-older-title')?.focus();return;
}
if(d?.interrupted){
 if(k==='closeDrill'){d=null;render();return;}
 if(k!=='restartInterrupted'||document.hidden)return;
 if(Object.hasOwn(drillTexts,d.k)){legacyScreen(d.k,d.practice,d.level,d.cityCoach);return;}
 if(d.k==='powerlab'){beginPower(d.game.practice,d.game.level);return;}
 if(d.k==='catchlab'){beginCatch(d.game.practice,d.game.level);return;}
 if(d.k==='sprintlab'){beginSprint(d.game.practice,d.game.level);return;}
 const practice=(d.game??d.drill).practice,restart={pacelab:()=>beginPace(practice,d.game.level),sprintlab:beginSprint,rhythm:()=>rhythmScreen(practice,d.drill.level),signal:()=>signalScreen(practice,d.drill.level),powerlab:beginPower,catchlab:beginCatch,penlab:()=>beginPen(practice,d.game.level)}[d.k];
 if(restart)restart(practice);
 return;
}

if(k==='replayOtherYardRole'&&derbyPreview&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard),review=Story.yardRoleReview(r);
 const role=s.campaign.yardSettings?.role==='midfield'?'forward':'midfield',fresh=freshCareer(role);
 fresh.presentation=Presentation.read(s);
 if(Story.roadStage(fresh)==='yard'&&save(fresh)){
  if(r?.partial===false&&['FW','MF'].includes(r.yardRole)&&review)
   trialDerbyScores.set(r.yardRole,{role:r.yardRole,score:[...r.score],label:review.label,done:review.done,minute:review.minute});
  s=fresh;reportId=null;yardNetMotion=null;render();$('[data-action="roadMatch:yard"]')?.focus({preventScroll:true});
 }return;
}
if(tab==='settings'&&!TurnView.active()&&['previewReset','cancelReset','confirmReset'].includes(k)){
 if(k==='previewReset'){resetIntent=true;resetMessage='';settingsPage();$('#career-reset-accept')?.focus?.();return;}
 if(k==='cancelReset'){resetIntent=false;resetMessage='';settingsPage();root.querySelector('[data-action="previewReset"]')?.focus();return;}
 if(!resetIntent||$('#career-reset-accept')?.checked!==true)return;
 const fresh=freshCareer();
 fresh.resetStamp=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 fresh.presentation=Presentation.read(s);
 if(!save(fresh)){resetMessage='Браузер не смог записать сброс. Прохождение не удалено.';settingsPage();$('#career-reset-accept')?.focus?.();return;}
 if(derbyPreview)trialDerbyScores.clear();
 s=fresh;worldCareerPage=0;seasonBookPage=0;seasonBookHighlight=null;roadAim=null;roadShotResult=null;resetIntent=false;resetMessage='';d=null;scene=null;movePin='home';routeTo=null;lineSlot=null;reportId=nationalDebutReportId=null;chapterId=null;candidate=null;trialReview=-1;carQuote=null;stadiumQuote=null;
 stopOpening();openingStep=0;openingNameDraft=null;nav('career');toast(yardDuoPreview?'Пробный матч 2×2 начат заново.':yardTrainingPreview?'Пробная тренировка начата заново.':derbyPreview?'Пробное дерби начато заново.':yardPreview?'Просмотр пролога начат заново.':'Новое прохождение начато.');return;
}
if(tab==='settings'&&k==='backupExport'){prepareCareerExport();return;}
if(tab==='settings'&&['backupPreview','backupCreate','backupSwap','backupCancel'].includes(k)){
 const exists=MatchSave.backupInfo(s);
 if(k==='backupPreview'&&exists&&['restore','replace'].includes(v)){backupIntent=v;backupMessage='';}
 else if(k==='backupCancel'){backupIntent=null;backupMessage='';}
 else if(k==='backupCreate'&&(!exists||backupIntent==='replace')||k==='backupSwap'&&exists&&backupIntent==='restore'){
  const swap=k==='backupSwap',next=swap?MatchSave.swapBackup(s):MatchSave.createBackup(s);
  if(next&&save(next)){s=next;backupIntent=null;backupMessage=swap?'Карьеры переключены. Предыдущая сохранена в копии.':'Контрольная копия сохранена.';hud();syncMusic();}
  else backupMessage='Браузер не смог сохранить. Обе версии остались без изменений.';
 }
 settingsPage();root.querySelector('[data-action="backup'+(backupIntent==='restore'?'Swap':backupIntent==='replace'?'Create':exists?'Preview:restore':'Create')+'"]')?.focus({preventScroll:true});return
}
if(tab==='settings'&&k==='settingsArchive'){const archive=$('#settings-archive-title');if(archive){archive.focus({preventScroll:true});archive.scrollIntoView({block:'start'});}return;}
if(tab==='settings'&&k==='installGame'){void installGame();return;}
if(tab==='settings'&&k==='installOfflineCopy'){void installOfflineCopy();return;}
if(tab==='settings'&&k==='checkGameRelease'){void checkGameRelease();return;}
if(tab==='settings'&&k==='soundPreview'){
 const v=Presentation.read(s).volume;const p=$('#sound-status');
 if(v&&p)p.textContent=Presentation.play('goal',v)?'Проверка: звук гола.':'Браузер не смог запустить звук.';return
}
if(tab==='settings'&&['reducePresentation','litePresentation','contrastPresentation','weatherPresentation'].includes(k)){
 const mode={litePresentation:'lite',contrastPresentation:'contrast',weatherPresentation:'weatherFX',reducePresentation:'reduce'}[k];
 const previous=s.presentation;
 Presentation.setting(s,mode,!Presentation.read(s)[mode]);
 if(!save()){s.presentation=previous;toast('Не удалось сохранить настройку.');}
 render();root.querySelector('[data-action="'+k+'"]')?.focus();return
}
if(k==='tactic'){
 if(MatchSave.read(s)){toast('Для текущего матча план можно поменять в перерыве.');return}
 if(tab==='team'&&Tactics.set(s,v)){save();render();root.querySelector('[data-action="tactic:'+v+'"]')?.focus({preventScroll:true});}return
}
if(k==='resumeMatch'){const p=MatchSave.read(s);if(p&&!TurnView.active())openMatch(p);return}
if(MatchSave.read(s)&&['advance','travel','buyVehicle','quoteVehicle','equipVehicle','rollSeason','leagueMatch','worldMatch','communityEnter','communityPlay','cupmatch','start','prologue','citymatch','roadMatch','roadChoice','drill','runTrainingPlan','duoOpen','toggleTeamAuto','previewTeamPlan','applyTeamPlan','waitMeeting','waitCity','reserveExhibit','attendExhibit','cancelExhibit','lunaRehearsal','lunaConcert','sofiaWalk','akiraCoffee','victoriaShow','miaPractice','greetFans','emiliaWalk','homeRest','cityContact','cityStoryEvent','previewGift','confirmGift','previewBase','confirmBase','previewStadium','confirmStadium','visit','talk','storyChoose','scoutenroll','offersign','offersell','startswap','shape','appointCaptain','equipKit','scoutchoose','scoutstart'].includes(k)){toast('Сначала закончи или отмени сохранённый матч.');return}
if(k==='playerCard'&&tab==='team'){const card=$('#player-card');if(card){card.focus({preventScroll:true});card.scrollIntoView({block:'start'});}return}
if(k==='worldHistoryPage'&&tab==='league'&&/^(0|[1-9][0-9]*)$/.test(v)&&Number(v)<Math.ceil(WorldFinal.history(s).length/6)){
 worldCareerPage=Number(v);render();const box=$('#world-career-archive');if(box){box.open=true;box.querySelector('summary')?.focus();}return;
}
if(k==='mentorMethod'&&tab==='league'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(WorldFinal.chooseMentorTrack(next,v)){if(save(next)){s=next;render();$('#world-path-title')?.focus({preventScroll:true});}else toast('Тренировка наставника не сохранилась.');}
 return;
}
if(k==='worldRecruit'&&tab==='league'&&WorldFinal.path(s)?.selected?.role==='manager'&&!MatchSave.read(s)&&['team','academy','market'].includes(v)){if(v==='academy')academyTab='scout';nav(v);return;}
if(k==='worldArmband'&&tab==='league'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(WorldFinal.chooseArmband(next,Squad,v)){if(save(next)){s=next;render();$('#world-armband-result')?.focus({preventScroll:true});}else toast('Повязка не сохранена. Текущий капитан не менялся.');}
 return;
}
if(k==='worldPath'&&tab==='league'&&!MatchSave.read(s)){
 const next=structuredClone(s);if(WorldFinal.choosePath(next,v,j)){
  if(save(next)){s=next;render();$('#world-path-title')?.focus({preventScroll:true});}
  else toast('Роль не сохранилась. Попробуй ещё раз.');
 }return;
}
if(k==='clubNetwork'&&(ClubNetwork.gate(s)||ClubNetwork.state(s))){networkOffer=networkLoanSelection=networkArchiveQuery=networkRecallSelection=null;nav('club-network');return;}
if(tab==='club-network'&&k==='networkArchiveFind'&&ClubNetwork.state(s)){
 const raw=$('#network-archive-number')?.value??'',n=/^[1-9][0-9]*$/.test(raw)?Number(raw):null;
 if(!Number.isSafeInteger(n)){toast('Введи положительный номер сезона.');return;}
 networkArchiveQuery=n;render();$('#network-archive-result')?.focus();return;
}
if(tab==='club-network'&&k==='networkKickoff'&&!TurnView.active()&&(!d||d.done)&&!MatchSave.read(s)){
 const next=structuredClone(s), seed=(Date.now()^Math.imul((next.nextMatch??0)+1,2654435761))>>>0;
 const m=ClubNetwork.createMatch(next,v,seed);
 if(m){
  next.nextMatch=(next.nextMatch??0)+1;
  const p=MatchSave.begin(next,Tactical.create(m,{energyRules:2,weatherRules:1,groundRoll:1,weatherFair:1,windFlight:1,defensiveHandoffRules:2,retreatRules:1,shadowRules:1,laneReadRules:1}),'network');
  if(p&&save(next)){s=next;d=null;openMatch(p);}else toast('Старт матча не сохранился.');
 }return;
}
if(tab==='club-network'&&k==='quoteSecond'&&ClubNetwork.quote(s,v)){networkOffer=v;render();return;}
if(tab==='club-network'&&k==='cancelSecond'&&networkOffer){
 const id=networkOffer;networkOffer=null;render();$('[data-action="quoteSecond:'+id+'"]')?.focus();return;
}

if(tab==='club-network'&&k==='networkLoanPreview'&&!MatchSave.read(s)&&ClubNetwork.loanPreview(s,v)){
 networkLoanSelection=v;render();$('[data-action="networkLoan:'+v+'"]')?.focus();return;
}
if(tab==='club-network'&&k==='networkLoanCancel'){
 const id=networkLoanSelection;networkLoanSelection=null;render();
 const summary=$('#network-loan-summary');if(summary?.parentElement)summary.parentElement.open=true;
 if(id)$('[data-action="networkLoanPreview:'+id+'"]')?.focus();return;
}
if(tab==='club-network'&&['networkRecallPreview','networkRecallCancel','networkRecallConfirm'].includes(k)&&!MatchSave.read(s)){
 if(k==='networkRecallPreview'){
  networkRecallSelection=ClubNetwork.recallPreview(s);if(networkRecallSelection){render();$('[data-action="networkRecallConfirm"]')?.focus();}return;
 }
 if(k==='networkRecallCancel'){networkRecallSelection=null;render();$('[data-action="networkRecallPreview"]')?.focus();return;}
 const q=networkRecallSelection,next=structuredClone(s);
 if(q&&ClubNetwork.recallLoan(next,q.id,q.day,q.starts)){
  if(!save(next)){toast('Возврат не сохранился. Игрок остался в аренде.');return;}
  s=next;networkRecallSelection=null;render();const h=$('#network-loan-summary');if(h?.parentElement)h.parentElement.open=true;h?.focus();
 }return;
}
if(tab==='club-network'&&k==='networkSuccession'&&/^[A-Za-z0-9_-]{1,90}$/.test(v)&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(ClubNetwork.pickSuccession(next,v)){if(save(next)){s=next;render();const panel=$('#network-succession');if(panel){panel.open=true;panel.querySelector('summary')?.focus({preventScroll:true});}}
 else toast('План перехода не сохранился.');}
 return;
}
if(tab==='club-network'&&k==='networkMentor'&&/^[a-zA-Z0-9_-]{1,90}$/.test(v)&&!MatchSave.read(s)){
 const next=structuredClone(s);if(ClubNetwork.selectMentor(next,v)){if(save(next)){s=next;render();$('[data-action="networkMentor:'+v+'"]')?.focus({preventScroll:true});}else toast('Назначение наставника не сохранилось.');}return;
}
if(tab==='club-network'&&k==='networkSupport'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(!ClubNetwork.supportWages(next,v,Number(j)))return;
 if(!save(next)){toast('Перевод не сохранился. Бюджеты не изменились.');return;}
 s=next;render();$('[data-action="networkKickoff:'+v+'"]')?.focus({preventScroll:true});return;
}
if(tab==='club-network'&&['networkSalePreview','networkSaleConfirm','networkSaleCancel'].includes(k)&&!MatchSave.read(s)&&!TurnView.active()){
 if(k==='networkSalePreview'){networkSaleSelection=ClubNetwork.saleQuote(s);render();$('[data-action="networkSaleConfirm"]')?.focus();return;}
 if(k==='networkSaleCancel'){networkSaleSelection=null;render();$('[data-action="networkSalePreview"]')?.focus();return;}
 if(!networkSaleSelection)return;
 const next=structuredClone(s),sold=ClubNetwork.sellClub(next,networkSaleSelection);
 if(!sold){networkSaleSelection=null;render();toast('Условия продажи изменились или аренда не может завершиться.');return;}
 if(!save(next)){toast('Продажа не сохранена. Бюджеты не изменились.');return;}
 s=next;networkSaleSelection=networkOffer=networkLoanSelection=networkArchiveQuery=null;render();
 $('#club-network-title')?.focus();return;
}
if(tab==='club-network'&&['buySecond','networkPlan','networkSwap','networkPlay','networkRoll','networkLoan','networkClinic'].includes(k)&&!MatchSave.read(s)){
 const next=structuredClone(s), ok=k==='buySecond'?(v===networkOffer&&ClubNetwork.acquire(next,v)):k==='networkPlan'?ClubNetwork.selectPlan(next,v):k==='networkSwap'?ClubNetwork.swap(next,v,j):k==='networkRoll'?ClubNetwork.roll(next,+v):k==='networkLoan'?(v===networkLoanSelection&&ClubNetwork.loanPlayer(next,v)):k==='networkClinic'?ClubNetwork.trainYoung(next,v,j):ClubNetwork.play(next,v);
 if(ok){if(save(next)){s=next;networkOffer=networkLoanSelection=null;render();if(k==='networkLoan')$('#network-loan-summary')?.focus();if(k==='buySecond')$('#club-debut-title')?.focus();}else toast('Настройка клуба не сохранилась.');}return;
}
if(k==='openNationalDebutReport'&&tab==='story'&&!chapterId&&!MatchSave.read(s)){
 const report=MatchReport.nationalDebutReport(s,League.nationalDebut(s));
 if(report){
  nationalDebutReportId=reportId=report.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});
 }
 return;
}
if(k==='backNationalDebutChapter'&&tab==='reports'&&nationalDebutReportId&&nationalDebutReportId===reportId){
 nationalDebutReportId=reportId=chapterId=null;nav('story');
 const card=$('#national-debut-chapter');if(card)card.open=true;
 $('[data-action="openNationalDebutReport"]')?.focus({preventScroll:false});return;
}
if(k==='openManagerDebut'&&tab==='league'&&!MatchSave.read(s)){
 const q=MatchReport.managerReport(s,WorldFinal.path(s)?.selected);if(q){reportId=q.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}return;
}
if(k==='backManagerDebut'&&tab==='reports'&&MatchReport.managerReport(s,WorldFinal.path(s)?.selected)?.id===reportId){
 reportId=null;nav('league');$('[data-action="openManagerDebut"]')?.focus();return;
}
if(k==='openCalendarReport'&&tab==='league'&&!MatchSave.read(s)){
 const league=League.ensure(s),row=/^(0|[1-9][0-9]*)$/.test(v)?league.results[+v]:null;
 const r=MatchReport.leagueReport(s,league,row);
 if(r){calendarReportId=reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='backCalendar'&&tab==='reports'&&calendarReportId&&calendarReportId===reportId){
 const league=League.ensure(s),index=league.results.findIndex(x=>x.matchId===reportId);
 reportId=null;nav('league');calendarReportId=null;
 if(index>=0)$('[data-action="openCalendarReport:'+index+'"]')?.focus({preventScroll:false});
 return;
}
if(k==='cityRecruitTeam'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const r=Market.cityRecruit(s);if(!r?.available)return;
 s.selected=r.id;lineSlot=null;comparisonId=null;nav('team');return;
}
if(k==='cityRecruitLineup'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const r=Market.cityRecruit(s);
 const offer=r?.available?Squad.approvedLineupTrial(s,r.id,r.role):null;
 if(offer?.kind!=='compare')return;
 lineSlot=offer.index;comparisonId=r.id;s.selected=Squad.shape(s)[lineSlot].id;
 nav('team');
 const target=root.querySelector('.line-replace [data-action="compareBench:'+r.id+'"]');
 target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
 return;
}
if(k==='cityScout'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 if(!['friend','academy','market'].includes(v))return;
 cityScoutExpanded=true;
 const q=cityShortlist()?.[v];if(!q)return;
 if(v==='friend'){lineSlot=null;comparisonId=null;s.selected=q.p.id;nav('team');}
 else if(v==='academy'){candidate=null;academyTab='scout';nav('academy');const b=root.querySelector('button[data-action="scoutstart:'+q.p.id+'"]');b?.focus({preventScroll:true});b?.scrollIntoView({block:'center'});}
 else{offerId=q.p.id;marketRole=q.p.role;nav('market');}
 return;
}
if(k==='cityTrialLineup'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const q=Story.cityTrialProgress(s);
 if(!q?.ready)return;
 const offer=Squad.approvedLineupTrial(s,'P09',q.role);
 lineSlot=offer?.index??null;comparisonId=offer?.kind==='compare'?'P09':null;
 if(lineSlot!==null)s.selected=Squad.shape(s)[lineSlot].id;
 else if(Squad.known(s,'P09'))s.selected='P09';
 teamCityTrial=true;nav('team');
 const target=comparisonId?root.querySelector('.line-replace [data-action="compareBench:P09"]'):root.querySelector('#player-card');
 target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
 return;
}
if(k==='backFromCityLineup'&&tab==='team'&&teamCityTrial){
 teamCityTrial=false;nav('career');$('#city-trial-heading')?.focus();return;
}
if(k==='showCityTrialProgress'&&tab==='career'){
 $('#city-trial-heading')?.focus();return;
}
if(k==='cityDebutTrain'&&tab==='career'&&!MatchSave.read(s)){
 const plan=Story.cityTrialProgress(s);
 if(!plan||plan.trained||!['pass','aim','tackle','keeper'].includes(plan.exercise)||!Squad.known(s,'P09'))return;
 s.selected='P09';selectedExercise=plan.exercise;
 const blocked=trainingBlock('P09',plan.exercise);
 nav('academy');legacyScreen(plan.exercise,!!blocked,'normal',true);
 if(blocked)toast(blocked+' Доступна бесплатная проба.');
 return;
}
if(k==='openCityRoleReport'&&tab==='career'&&!MatchSave.read(s)){
 const match=Story.cityRoleMilestones(s)?.match;
 const r=match&&MatchReport.leagueReport(s,s.league,s.league.results[match.index]);
 if(r){calendarReportId=null;cityRoleReportId=reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='backCityRole'&&tab==='reports'&&cityRoleReportId&&cityRoleReportId===reportId){
 cityRoleReportId=reportId=null;nav('career');$('[data-action="openCityRoleReport"]')?.focus({preventScroll:true});return;
}
if(k==='openCityReport'&&tab==='career'&&!MatchSave.read(s)){
 const r=MatchReport.cityReport(s,Story.cityDebrief(s,true));
 if(r){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='backCityStory'&&tab==='reports'&&MatchReport.cityReport(s,Story.cityDebrief(s,true))?.id===reportId){
 reportId=null;nav('career');const trigger=$('[data-action="openCityReport"]');const archive=trigger?.closest?.('details');if(archive)archive.open=true;trigger?.focus({preventScroll:true});return;
}
if(k==='openRecruitReport'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const proof=MatchReport.recruitReport(s,Market.cityRecruitDebut(s));
 if(proof){calendarReportId=null;reportId=proof.report.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if((k==='backRecruitStory'||k==='reportRecruitAction')&&tab==='reports'&&reportId){
 const proof=MatchReport.recruitReport(s,Market.cityRecruitDebut(s));
 if(proof?.report.id!==reportId)return;
 if(k==='backRecruitStory'){reportId=null;nav('career');$('[data-action="openRecruitReport"]')?.focus({preventScroll:true});}
 else if(proof.event!==null){const target=$('#report-recruit-turn');target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});}
 return;
}
if(k==='replayDistrictResetPass'&&tab==='reports'&&reportId&&districtResetOrigin===reportId&&!Presentation.read(s).reduce){
 const turn=$('[data-district-reset-turn]'),ball=turn?.querySelector('[data-prep-pass-ball]'),motion=ball?.querySelector('[data-prep-pass-motion]');
 if(typeof motion?.beginElement==='function'&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){
  ball.setAttribute('visibility','visible');motion.beginElement();
 }
 return;
}
if(k==='openDistrictResetPass'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)&&(!d||d.done)){
 const r=districtResetReport(s);
 if(!Story.districtReset(s,Story.roadFixture(s,'street'),r))return;
 scoutReportOrigin=null;districtResetOrigin=r.id;reportId=r.id;nav('reports');
 const turn=$('[data-district-reset-turn]');
 if(turn){turn.tabIndex=-1;turn.focus({preventScroll:true});turn.scrollIntoView({block:'center'});}
 return;
}
if((k==='openDistrictReport'||k==='openDistrictScout')&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)&&(!d||d.done)){
 const scout=k==='openDistrictScout'?currentDistrictScout():null;
 if(k==='openDistrictScout'&&(!scout||scout.event===null))return;
 const id=scout?.matchId??v,r=MatchReport.find(s,id);
 if(r?.kind==='district'){
  scoutReportOrigin=scout?id:null;districtResetOrigin=null;reportId=id;nav('reports');
  if(tab!=='reports')return;
  const target=scout?$('#report-district-pass'):null;
  (target??$('.report-overview h1'))?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
 }
 return;
}
if(k==='openDistrictOpenReport'&&tab==='career'&&!MatchSave.read(s)){
 const q=MatchReport.districtOpenArchive(s);if(q){reportId=q.report.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}return;
}
if(k==='jumpAcademy'&&tab==='reports'&&reportId&&/^[1-9][0-9]*$/.test(v)){
 const r=MatchReport.find(s,reportId);
 if(r&&Story.cityAcademyResult(s,r)?.evidence.some(x=>x.event===Number(v))){
  const row=$('[data-academy-turn="'+v+'"]');
  if(row){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
 }
 return;
}
if(k==='jumpOpenDistrict'&&tab==='reports'&&/^[1-9][0-9]*$/.test(v)){
 const proof=MatchReport.districtOpenArchive(s);
 if(proof?.report.id===reportId&&proof.targets.some(x=>x.event===Number(v))){const el=$('#report-open-district-'+v);el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'});}return;
}
if(k==='openAuditionArchive'&&tab==='career'&&!MatchSave.read(s)){
 const credit=s.campaign?.auditionCredit,q=Story.auditionArchive(s,MatchReport.find(s,credit?.matchId));
 if(q){reportId=q.matchId;nav('reports');const el=$('#report-audition-turn');el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'});}return;
}
if(k==='reportDistrictHalf'&&tab==='reports'&&MatchReport.districtHalfReceipt(s,MatchReport.find(s,reportId))){
 const el=$('#report-district-half');el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'});return;
}
if(k==='backDistrict'&&tab==='reports'&&MatchReport.find(s,reportId)?.kind==='district'){
 const id=reportId,fromScout=scoutReportOrigin===id,fromPrep=districtResetOrigin===id;reportId=null;scoutReportOrigin=districtResetOrigin=null;nav('career');
 const normal=/^[a-zA-Z0-9_-]+$/.test(id)?$('[data-action="openDistrictReport:'+id+'"]'):null;
 const button=(fromPrep?$('[data-action="openDistrictResetPass"]'):null)??(fromScout?$('[data-action="openDistrictScout"]'):null)??(Story.auditionArchive(s,MatchReport.find(s,id))?$('[data-action="openAuditionArchive"]'):null)??normal;
 let details=button?.closest('details');
 while(details){details.open=true;details=details.parentElement?.closest('details');}
 (button??$('.yard-district-more summary'))?.focus({preventScroll:false});
 return;
}
if(k==='openYardRoleMoment'&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard),review=Story.yardRoleReview(r);
 if(r&&review?.done){
  reportId=r.id;nav('reports');const turn=$('[data-yard-role-moment]');turn?.focus({preventScroll:true});turn?.scrollIntoView({block:'center'});
 }
 return;
}
if(k==='openYardOpening'&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard),moment=MatchReport.yardOpeningMoment(r);
 if(moment){reportId=r.id;nav('reports');act('reportYardOpening:'+moment.event);}
 return;
}
if(k==='reportCrowdHold'&&tab==='reports'&&reportId&&['1','2'].includes(v)){
 const r=MatchReport.find(s,reportId),turn=r?.turns.find(x=>String(x.event)===v);
 if(MatchReport.districtCrowdHold(r,turn)){
  const target=$('[data-crowd-hold-turn="'+v+'"]');
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
 }
 return;
}
if(k==='reportYardOpening'&&tab==='reports'&&reportId){
 const moment=MatchReport.yardOpeningMoment(MatchReport.find(s,reportId)),target=$('[data-yard-opening-turn]');
 if(moment&&String(moment.event)===v&&target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
 return;
}
if(k==='openYardBypass'&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard);
 if(r&&MatchReport.yardBypassMoment(r)){
  reportId=r.id;nav('reports');const pass=$('[data-yard-bypass-turn]');
  if(pass){pass.tabIndex=-1;pass.focus({preventScroll:true});pass.scrollIntoView({block:'center'});}
 }
 return;
}
if(k==='openYardRolePass'&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard);
 if(r&&MatchReport.yardRolePass(r)){
  reportId=r.id;nav('reports');const pass=$('[data-yard-role-pass]');pass?.focus({preventScroll:true});pass?.scrollIntoView({block:'center'});
 }
 return;
}
if(k==='openYardGoal'&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard);
 if(r&&MatchReport.yardFirstGoal(r)){
  reportId=r.id;nav('reports');const goal=$('[data-yard-first-goal]');goal?.focus({preventScroll:true});goal?.scrollIntoView({block:'center'});
 }
 return;
}
if((k==='openYardReport'||k==='openYardReview')&&tab==='career'&&Story.roadStage(s)==='decision'){
 const r=MatchReport.yardReport(s,s.campaign?.results?.yard),quick=k==='openYardReview';
 if(r&&(!quick||MatchReport.yardLearning(r))){reportId=r.id;nav('reports');
  const anchor=$(quick?'.yard-review':'.report-overview h1');
  anchor?.focus({preventScroll:true});if(quick)anchor?.scrollIntoView({block:'center'});
 }
 return;
}
if(k==='backYardStory'&&tab==='reports'&&Story.roadStage(s)==='decision'){
 reportId=null;nav('career');$('[data-action="openYardOpening"], [data-action="openYardBypass"], [data-action="openYardRolePass"], [data-action="openYardGoal"], [data-action="openYardReview"], [data-action="openYardReport"]')?.focus({preventScroll:true});return;
}
if(k==='openClubRoundReport'&&tab==='club-network'){
 const last=ClubNetwork.state(s)?.results.at(-1),r=last?.mode==='played'?MatchReport.find(s,last.matchId):null;
 if(r?.kind==='network'&&r.networkKey===last.key){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='backClubRound'&&tab==='reports'&&MatchReport.find(s,reportId)?.kind==='network'){
 reportId=null;nav('club-network');($('[data-action="openClubRoundReport"]')??$('#club-network-title'))?.focus({preventScroll:true});return;
}
if(k==='openReports'){
 scoutReportOrigin=districtResetOrigin=null;calendarReportId=cityRoleReportId=nationalDebutReportId=null;const back=tab==='reports'?reportId:null;reportId=null;nav('reports');
 if(back){const b=[...root.querySelectorAll('.report-entry')].find(x=>x.dataset.action==='matchReport:'+back);b?.focus();}
 return;
}
if(k==='matchReport'&&tab==='reports'&&MatchReport.find(s,v)){
 reportId=v;render();window.scrollTo?.(0,0);root.querySelector('.report-overview h1')?.focus({preventScroll:true});return;
}
if(k==='openCityLossReview'&&tab==='career'&&!MatchSave.read(s)){
 const row=s.league?.results?.at(-1),r=row&&MatchReport.leagueReport(s,s.league,row);
 if(r?.id===v&&MatchReport.matchLearning(r)){reportId=r.id;nav('reports');$('.yard-review')?.focus({preventScroll:true});}
 return;
}
if(k==='reportPractice'&&tab==='reports'&&reportId&&!TurnView.active()&&!d&&!MatchSave.read(s)){
 const lesson=MatchReport.matchLearning(MatchReport.find(s,reportId));
 if(lesson?.exercise===v&&['keeper','pass','aim'].includes(v))legacyScreen(v,true);
 return;
}
if(k==='reportYardBypass'&&tab==='reports'&&reportId){
 const moment=MatchReport.yardBypassMoment(MatchReport.find(s,reportId)),target=$('[data-yard-bypass-turn]');
 if(moment&&String(moment.event)===v&&target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
 return;
}
if(k==='reportLesson'&&tab==='reports'&&reportId){
 const lesson=MatchReport.matchLearning(MatchReport.find(s,reportId)),target=$('#report-lesson-turn');
 if(lesson&&String(lesson.event)===v&&target){target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
 return;
}
if(k==='reportJump'&&tab==='reports'&&reportId&&['turns','series'].includes(v)){
 const dest=$('#report-'+v+'-title');if(dest){dest.focus({preventScroll:true});dest.scrollIntoView({block:'start'});}return;
}
if(k==='slumpRoute'&&tab==='reports'&&/^(0|[1-9][0-9]*)$/.test(v)&&!TurnView.active()&&(!d||d.done)){
 const p=slumpPlayer(MatchReport.find(s,reportId)?.leagueSlump?.[+v]);if(!p)return;
 s.selected=p.id;lineSlot=null;routeTo='psych';carQuote=stadiumQuote=null;save();nav('city');
 (root.querySelector('[data-action="travel:psych"]')??root.querySelector('[data-action="visit:psych"]')??root.querySelector('[data-action="map:psych"]'))?.focus();return;
}
if(k==='replayDistrictWarmup'&&tab==='career'&&Story.roadStage(s)==='street'&&!MatchSave.read(s)){
 const demo=root.querySelector('.yard-district:not(.yard-short) [data-district-demo]');
 if(!demo||Presentation.read(s).reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 demo.replaceWith(demo.cloneNode(true));return;
}
if(k==='openingBallReturn'&&tab==='career'&&openingStep===1&&!openingPlaying&&!openingReturnFeedback&&!TurnView.active()&&!MatchSave.read(s)){
 if(root.querySelector('[data-opening-pass]')?.dataset.openingHandoff==='incoming')return;
 const next=structuredClone(s);
 if(Story.playOpeningBallReturn(next,v)){
  if(save(next)){
   const prefs=Presentation.read(next),still=prefs.lite||yardMotionReduced(prefs);
   s=next;animatedOpeningReturn=v;Presentation.unlockEffects();
   if(!still){
    const token={id:v,timer:undefined};
    openingReturnFeedback=token;
    token.timer=setTimeout(()=>{
     if(openingReturnFeedback!==token)return;
     YardPrologue.pauseOpeningPass?.(root.querySelector('[data-opening-pass]'));
     revealOpeningReturn(token);
    },1800);
   }
   showOpening(false,false);
   if(still)Presentation.play('touch',prefs.volume,()=>openingStep===1&&!document.hidden);
   (openingReturnFeedback?$('[data-opening-in-flight]'):Story.openingBallReturn(s)?.lines[v]?.received?$('[data-action="nextOpening"]'):$('[data-action="openingBallReturn:partner"]'))?.focus({preventScroll:true});
  }else toast('Не удалось сохранить пас.');
 }
 return;
}
if(k==='yardIntention'&&tab==='career'&&openingStep===1&&!openingPlaying&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYardIntention(next,v)){
  if(save(next)){s=next;showOpening(false,true);$('[data-action="yardIntention:'+v+'"]')?.focus({preventScroll:true});}
  else toast('Не удалось сохранить выбор.');
 }
 return;
}
if(k==='homeTouch'&&tab==='career'&&openingStep===0&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.playHomeTouch(next,v)){
  if(save(next)){
   stopOpening();s=next;showOpening(false,true,!yardMotionReduced(Presentation.read(s)));
   (Story.homeTouch(s)?.last?.hit?$('[data-action="nextOpening"]'):$('button[data-action="homeTouch:'+v+'"]'))?.focus({preventScroll:true});
  }else toast('Удар не сохранился. Попробуй ещё раз.');
 }
 return;
}
if(['replayYardIntro','stopOpeningAudio','pauseOpening','restartOpening','nextOpening','previousOpening','skipYardIntro','readOpening','replayOpeningPass'].includes(k)&&tab==='career'&&Story.roadStage(s)==='first-ball'&&!MatchSave.read(s)){
 if(k==='nextOpening'&&openingReturnFeedback)return;
 if(k==='replayOpeningPass'){
  if(openingStep===1&&!openingPlaying&&!yardMotionReduced(Presentation.read(s)))YardPrologue.replayOpeningPass(root.querySelector('[data-opening-pass]'));
  return;
 }
 if(k==='readOpening'){
  if(openingPlaying||!openingNarrator?.ready())return;
  if(openingNarrator.reading())openingNarrator.stop();
  else readOpeningScene(openingStep===0,true);
  return;
 }
 if(k==='stopOpeningAudio'){
  if(!openingPlaying||openingAudioState==='muted')return;
  openingAudioState='muted';openingMusic.sync(null,0);
  // Keep the decoded scene and live ball animation mounted. Muting doesn't replay the shot.
  const status=$('#story-audio-status');if(status)status.textContent=YardPrologue.openingAudioLabel(openingAudioState);
  root.querySelector('[data-action="pauseOpening"]')?.focus?.({preventScroll:true});
  root.querySelector('[data-action="stopOpeningAudio"]')?.remove();return;
 }
 const advanceWithSound=k==='nextOpening'&&openingStep===0&&openingPlaying;
 const keepMute=advanceWithSound&&openingAudioState==='muted';
 stopOpening();
 if(advanceWithSound)setOpeningStep(1);
 if(k==='replayYardIntro'||advanceWithSound){
  const fromDoorway=openingStep===0;
  if(openingStep>=2)return;
  openingPlaying=true;openingAudioState=keepMute?'muted':'pending';
  showOpening(true);
  const musicLevel=Presentation.read(s).music||25;
  const playCuts=()=>{
   if(fromDoorway)openingTimers.push(setTimeout(()=>{
    if(tab!=='career'||document.hidden||Story.roadStage(s)!=='first-ball')return;
    const node=document.activeElement;
    const action=node?.closest?.('[data-opening-frame]')?node.getAttribute('data-action'):null;
    setOpeningStep(1);showOpening();
    if(action==='stopOpeningAudio'||action==='pauseOpening'||action==='nextOpening'||action==='skipYardIntro'){
     const same=root.querySelector('[data-action="'+action+'"]');
     if(same)same.focus({preventScroll:true});else $('#opening-title')?.focus?.({preventScroll:true});
    }
   },GameMusic.opening.cutMs));
   openingTimers.push(setTimeout(()=>{
    if(tab!=='career'||document.hidden||Story.roadStage(s)!=='first-ball')return;
    if(openingStep!==1)return;
    stopOpening();showOpening(true,true);
   },GameMusic.opening.endMs-(fromDoorway?0:GameMusic.opening.cutMs)));
  };
  if(keepMute)playCuts();
  else openingMusic.sync('intro',musicLevel,{gesture:true,hidden:document.hidden===true,openingOffset:fromDoorway?0:GameMusic.opening.cutMs,onPlayback:state=>{
   if(!openingPlaying||openingAudioState!=='pending')return;
   openingAudioState=state;
   if(state==='unavailable'){
    openingPlaying=false;
    const inside=document.activeElement?.closest?.('[data-opening-frame]');
    showOpening(Boolean(inside));
    return;
   }
   const status=$('#story-audio-status');if(status)status.textContent=YardPrologue.openingAudioLabel(state);
   if(state==='playing')playCuts();
  }});
  return;
 }else if(k==='restartOpening')setOpeningStep(0);
 else if(k==='skipYardIntro')setOpeningStep(2);
 else if(k==='nextOpening')setOpeningStep(Math.min(2,openingStep+1));
 else if(k==='previousOpening')setOpeningStep(Math.max(0,openingStep-1));
 showOpening(true);return;
}
if(k==='firstShopOffer'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.acceptFirstShopOffer(next)&&save(next)){s=next;render();$('[data-action="leaveYardRoute"]')?.focus({preventScroll:true});}return;
}
if(k==='leaveYardRoute'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s),route=Story.yardBallReceipt(next);
 if(!route||!Story.dismissYardBallReceipt(next))return;
 if(save(next)){s=next;yardBallArrival=route==='borrow'?null:route;render();($('.yard-aim-pick')??$('.road-target'))?.focus({preventScroll:true});}
 else toast('Не удалось сохранить переход к тренировке. Попробуй ещё раз.');
 return;
}
if(k==='workshop'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.workshopAction(next,v)){
  const ready=Story.deferYardBallReceipt(next);
  if(!save(next)){toast('Не удалось сохранить проверку мяча.');return;}
  s=next;render();
  if(v==='bounce'){Presentation.unlockEffects();Presentation.play('touch',Presentation.read(s).volume,()=>tab==='career'&&s===next&&!document.hidden);}
  (ready?$('[data-action="leaveYardRoute"]'):$('[data-action="workshop:bounce"]'))?.focus({preventScroll:true});
 }return;
}
if(['pickFirstBall','pumpFirstBall'].includes(k)&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(k==='pickFirstBall'){
  const input=$('#hero-name-opening');
  if(typeof input?.value==='string'&&input.value.trim()&&!applyHeroNameInput(next,input))return;
 }
 const changed=k==='pickFirstBall'?Story.pickFirstBall(next,v,true):Story.pumpFirstBall(next);
 if(changed){
  Story.deferYardBallReceipt(next);
  if(save(next)){stopOpening();openingNameDraft=null;s=next;yardBallArrival=k==='pickFirstBall'&&v==='repair'?v:null;render();
   const route=k==='pumpFirstBall'?'repair':v;
   Presentation.firstBallSound(k,route,Presentation.read(s).volume,()=>tab==='career'&&s===next&&!document.hidden&&Story.yardBallReceipt(s)===route);
   $('[data-action="pumpFirstBall"], [data-action="workshop:pump"], [data-action="leaveYardRoute"], .yard-aim-pick, .road-target')?.focus({preventScroll:true});}
  else toast('Выбор не сохранился. Попробуй ещё раз.');
 }return;
}
if(k==='yardEffects'&&tab==='career'&&!MatchSave.read(s)){
 const stage=Story.roadStage(s),atChoice=stage==='first-ball'&&openingStep===2;
 if(!atChoice&&stage!=='solo'&&stage!=='yard')return;
 const next=structuredClone(s),old=Presentation.read(s).volume;
 Presentation.setting(next,'volume',old?0:50);
 if(save(next)){stopYardShot();s=next;
  if(atChoice){showOpening();root.querySelector('[data-action="yardEffects"]')?.focus({preventScroll:true});return;}
  const control=root.querySelector('[data-action="yardEffects"]');if(control){control.setAttribute('aria-pressed',String(!old));control.title=old?'Включить звуки игры':'Выключить звуки игры';const wave=control.querySelector('svg path:nth-child(2)');wave?.setAttribute('d',old?'m17 10 4 4m0-4-4 4':'M17 9q4 3 0 6m2-9q6 6 0 12');}}
 else toast('Громкость не сохранилась.');
 return;
}
if(k==='roadAim'&&tab==='career'&&!Story.yardBallReceipt(s)&&Story.roadStage(s)==='solo'&&!MatchSave.read(s)&&Object.hasOwn(Story.soloLabels,v)){
 stopYardShot();roadAim=v;roadShotResult=null;render();$('[data-action="roadKick:ground"], [data-action="roadKick"]')?.focus({preventScroll:true});return
}
if(k==='roadAimBack'&&tab==='career'&&Story.roadStage(s)==='solo'&&!MatchSave.read(s)&&roadAim){
 const previous=roadAim;roadAim=null;render();
 root.querySelector('.yard-aim-choices [data-action="roadAim:'+previous+'"]')?.focus({preventScroll:true});return;
}
if(k==='replayYardShot'&&tab==='career'&&Story.roadStage(s)==='solo'&&!MatchSave.read(s)){
 if(roadAim||yardMotionReduced(Presentation.read(s)))return;
 if(!roadShotResult){
  const saved=Story.savedSoloShot(s);
  if(!saved?.style)return;
  roadShotResult=saved;render();
  root.querySelector('[data-action="replayYardShot"]')?.focus({preventScroll:true});
  cueYardShot(saved);return;
 }
 const shot=root.querySelector('.yard-drill [data-shot]:not([data-shot="ready"]) .yard-art');
 if(shot){shot.replaceWith(shot.cloneNode(true));cueYardShot(roadShotResult);}
 return;
}
if(k==='roadKick'&&tab==='career'&&Story.roadStage(s)==='solo'&&!Story.yardBallReceipt(s)&&!MatchSave.read(s)&&roadAim){
 if(v&&!['ground','loft'].includes(v))return;
 const next=structuredClone(s),result=Story.soloShot(next,roadAim,v||'ground');
 if(result&&save(next)){
  s=next;roadAim=null;roadShotResult=result;render();($('.yard-aim-choices')??$('.road-target:not(:disabled), button[data-action^="roadInvite:"]'))?.focus({preventScroll:true});
  cueYardShot(result);
 }
 else toast('Удар не записался. Попробуй ещё раз.');
 return
}
if(k==='soloMastery'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.applySoloMastery(next,v)){if(save(next)){s=next;render();$('.solo-mastery [role="status"]')?.focus({preventScroll:true});}else toast('Результат тренировки не сохранился.');}
 return;
}
if(k==='earlyBall'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.chooseEarlyBallVisit(next,v)&&save(next)){
  s=next;render();$('[data-action^="roadInvite:"]')?.focus({preventScroll:true});
  if(v==='return'){Presentation.unlockEffects();Presentation.play('ballHandoff',Presentation.read(s).volume,()=>s===next&&!document.hidden);}
 }return;
}
if(k==='roadInvite'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(!Story.earlyBallVisit(next)&&Story.inviteRoad(next,v)){if(save(next)){s=next;roadShotResult=null;pairFeedback=false;pairMotion={friend:v,lesson:0,arrival:true};render();$('.yard-pair #yard-title')?.focus({preventScroll:true});}else toast('Не удалось сохранить приглашение.');}
 return
}
if(k==='giveBackYardBall'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.giveBackBall(next)){
  if(save(next)){s=next;const after=next.campaign.firstBall.returnedAfterMatch===true,kickoff=Story.roadStage(s)==='yard';pairMotion=after||kickoff?null:{returned:true};render();$(next.campaign.firstBall.returnedBeforeCup===true?'.yard-district [data-action="roadMatch:street"]':after?'.yard-aftermath [data-action^="roadChoice:"]':kickoff?'.yard-kickoff [data-action="roadMatch:yard"]':'.yard-lineup #yard-title')?.focus({preventScroll:true});}
  else toast('Возврат не сохранился. Попробуй ещё раз.');
 }
 return;
}
if(k==='reviseYardRecruit'&&tab==='career'&&!derbyReadPreview&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.reviseYardRecruit(next,v)){
  if(save(next)){s=next;pairMotion={recruit:v};render();$('.yard-lineup #yard-title, [data-action="roadMatch:yard"]')?.focus({preventScroll:true});}
  else toast('Состав не изменился: не удалось сохранить замену.');
 }
 return;
}
if(k==='reviseYardCaptain'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.reviseYardCaptain(next,v)){
  if(save(next)){s=next;pairMotion=null;render();$('.yard-revise-captain summary')?.focus({preventScroll:true});}
  else toast('Капитан не изменился: не удалось сохранить состав.');
 }
 return;
}
if(k==='reviseYardRole'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.reviseYardRole(next)){
  if(save(next)){s=next;pairMotion=null;render();$('.yard-lineup #yard-title')?.focus({preventScroll:true});}
  else toast('Не удалось открыть выбор позиции.');
 }
 return;
}
if(k==='yardSetup'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYard(next,v,j)){if(save(next)){s=next;pairMotion=v==='recruit'?{recruit:j}:v==='captain'?{captain:j}:null;render();$('.yard-lineup #yard-title, button[data-action="roadMatch:yard"], .home-hero-action button')?.focus({preventScroll:true});}else toast('Не удалось записать состав двора.');}
 return
}
if(k==='helpFriend'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.helpFriend(next,v)){
  if(save(next)){s=next;pairMotion={friend:s.campaign.solo.invite,lesson:0,help:v};render();$('.yard-pair #yard-title')?.focus({preventScroll:true});}
  else toast('Помощь не записалась. Попробуй ещё раз.');
 }return;
}
if(k==='replayYardFinish'&&tab==='career'&&!MatchSave.read(s)){
 if(Presentation.read(s).reduce||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const finish=Story.pairFinishReplay(s);
 if(finish){pairMotion={finish};render();$('[data-action="replayYardFinish"]')?.focus({preventScroll:true});}
 return;
}
if(k==='replayFriendHelp'&&tab==='career'&&Story.roadStage(s)==='pair'&&!MatchSave.read(s)){
 if(yardMotionReduced(Presentation.read(s))||s.campaign.solo.lesson!==0)return;
 const action=Story.friendPrep(s)?.action;
 if(action){
  pairMotion={friend:s.campaign.solo.invite,lesson:0,help:action};render();
  $('[data-action="replayFriendHelp"]')?.focus({preventScroll:true});
 }
 return;
}
if(k==='replayYardPair'&&tab==='career'&&Story.roadStage(s)==='pair'&&!MatchSave.read(s)){
 if(Presentation.read(s).reduce||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const scene=root.querySelector('.yard-pair:not(.yard-short) [data-pair-action="pass"] .yard-art');
 if(scene)scene.replaceWith(scene.cloneNode(true));
 return;
}
if(k==='roadPair'&&tab==='career'&&!MatchSave.read(s)){
 const previous=Story.pairScene(s),next=structuredClone(s),result=Story.pairChoice(next,v);
 if(result?.ok){if(save(next)){s=next;pairFeedback=false;pairMotion=result.done?{finish:{from:previous.ball,goal:previous.open,friend:previous.friend,layoff:v==='layoff'}}:{friend:s.campaign.solo.invite,lesson:s.campaign.solo.lesson,from:previous.ball,friendFrom:previous.friend,alexFrom:previous.our,style:v==='feet'||v==='lead'?v:'return'};render();$('.yard-pair #yard-title, .home-hero-action button')?.focus({preventScroll:true});}else toast('Не удалось сохранить упражнение.');}
 else if(result){pairFeedback=v;pairMotion=null;render();$('button[data-action="roadPair:'+v+'"]')?.focus({preventScroll:true});}
 return
}
if(k==='roadEnable'&&tab==='career'&&!s.campaign&&!MatchSave.read(s)){
 const next=Story.beginRoad(structuredClone(s));
 if(save(next)){s=next;render();$('.road-target')?.focus({preventScroll:true});}else toast('Не удалось сохранить начало истории.');
 return;
}
if(k==='roadView'&&tab==='career'){const panel=$('.road-map');panel?.scrollIntoView({block:'start'});panel?.querySelector('button')?.focus({preventScroll:true});return;}
if(k==='auditionPlan'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(!Story.pickAudition(next,Story.roadFixture(next,'street'),v))return;
 if(!save(next)){toast('Не удалось сохранить цель. Прежний выбор остался.');return;}
 s=next;renderDistrictChoice('[data-action="auditionPlan:'+v+'"]');return;
}
if(k==='districtPlan'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s),fixture=Story.roadFixture(next,'street');
 if(!Tactics.pickDistrict(next,fixture,v))return;
 if(!save(next)){toast('Не удалось сохранить тактику. План не изменился.');return;}
 s=next;renderDistrictChoice('[data-action="districtPlan:'+v+'"]');return;
}
if(k==='districtReset'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s),f=Story.roadFixture(next,'street');
 if(Story.pickDistrictReset(next,f,districtResetReport(next),v)){if(save(next)){s=next;renderDistrictChoice('[data-action="districtReset:'+v+'"]','.district-reset summary',true);}
 else toast('Решение перед матчем не сохранилось.');}
 return;
}
if(k==='yardDuoShape'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.chooseYardDuoShape(next,v)){
  if(save(next)){s=next;render();$('[data-action="yardDuoShape:'+v+'"]')?.focus({preventScroll:true});}
  else toast('Расстановка не сохранилась.');
 }
 return;
}
if(k==='yardDuoMatch'&&tab==='career'&&(!v||v==='rematch')){startYardDuo(v==='rematch');return;}
if(k==='yardMeet'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYardMeet(next,v)){
  if(save(next)){s=next;render();$('[data-action="yardMeet:'+v+'"]')?.focus({preventScroll:true});}
  else toast('Договорённость с новичком не сохранилась.');
 }
 return;
}
if(k==='yardLoanGear'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYardLoanGear(next,v)){
  if(save(next)){s=next;render();$('.yard-lineup #yard-title')?.focus({preventScroll:true});}
  else toast('Не удалось сохранить замену мяча.');
 }
 return;
}
if(k==='restartDrawPreview'&&yardDrawPreview&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=freshCareer();next.presentation=Presentation.read(s);
 if(Story.yardDuoResult(next)?.kind==='draw'&&save(next)){s=next;reportId=null;yardNetMotion=null;render();$('#yard-title')?.focus({preventScroll:true});}
 return;
}
if(k==='yardDuoPlan'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.chooseYardDuoPlan(next,v||null)){
  if(save(next)){s=next;render();$('#yard-title')?.focus({preventScroll:true});}
  else toast('Договорённость не сохранилась. Попробуй ещё раз.');
 }
 return;
}
if(k==='roadMatch'&&tab==='career'){
 const f=Story.roadFixture(s,v);if(f)start(true,null,false,f);return
}
if(k==='seasonDeal'&&tab==='league'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(!League.chooseSeasonDeal(next,v))return;
 if(save(next)){s=next;render();$('[data-action="seasonDeal:'+(v==='none'?'points':v)+'"]')?.focus({preventScroll:true});}
 else toast('Договор не сохранился.');
 return;
}
if(k==='awayPrep'&&(tab==='league'||tab==='career'&&Story.awayPrepContext(s,League.next(s)?.key)?.kind==='city-first')&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(!Story.pickAwayPrep(next,League.next(next)?.key,v))return;
 if(!save(next)){toast('Не удалось сохранить решение перед выездом.');return;}
 s=next;render();root.querySelector('[data-action="awayPrep:'+v+'"]')?.focus({preventScroll:true});return;
}
if(k==='cityAcademy'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.pickCityAcademy(next,cityAcademySource(),v)){
  if(save(next)){s=next;render();$('.city-academy-offer summary')?.focus({preventScroll:true});}
  else toast('Подготовка не сохранилась.');
 }
 return;
}
if(k==='cityAfter'&&['career','league'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(Story.pickCityAfter(next,League.next(next)?.key,v)&&save(next)){s=next;render();$('[data-action="cityAfter:'+v+'"]')?.focus({preventScroll:true});}return;
}
if(k==='nationalAfter'&&['career','league'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const key=League.next(s)?.key,next=structuredClone(s);
 if(Story.pickNationalAfter(next,key,v)&&save(next)){s=next;render();$('[data-action="nationalAfter:'+v+'"]')?.focus({preventScroll:true});}return;
}
if(k==='nationalPlan'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const key=League.next(s)?.key,next=structuredClone(s);
 if(Story.pickNationalPlan(next,key,v)&&save(next)){s=next;render();$('[data-action="nationalPlan:'+v+'"]')?.focus({preventScroll:true});}return;
}
if(k==='cityDebutPlan'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(!Story.pickCityDebutPlan(next,League.next(next)?.key,v))return;
 if(!save(next)){toast('Не удалось сохранить план. Остаётся прежний.');return;}
 s=next;render();const details=$('.city-kickoff-plans');
 if(details){details.open=true;details.querySelector('[data-action="cityDebutPlan:'+v+'"]')?.focus({preventScroll:true});}return;
}
if(k==='cityLineupRole'&&['career','team'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const choice=Squad.cityLineupOption(s);
 if(!choice||!['midfield','original'].includes(v)||v==='midfield'&&(!choice.available||choice.want)||v==='original'&&!choice.want)return;
 const next=structuredClone(s);
 if(v==='midfield')next.campaign.city.lineupRole='midfield';else delete next.campaign.city.lineupRole;
 if(!save(next)){toast('Не удалось сохранить позиции. Состав не изменился.');return;}
 s=next;render();$('[data-action^="cityLineupRole:"]')?.focus({preventScroll:true});return;
}
if(k==='roadCity'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.cityDecision(next,v)){if(save(next)){s=next;render();$('.yard-city .yard-places button')?.focus({preventScroll:true});}else toast('Не удалось сохранить решение клуба.');}
 return
}
if((k==='restartSponsorPreview'&&citySponsorPreview||k==='restartFestivalPreview'&&cityFestivalPreview)&&!MatchSave.read(s)&&!TurnView.active()){
 const next=freshCareer();next.presentation=Presentation.read(s);Squad.ensure(next);
 if(!save(next))return;
 s=next;d=null;scene=null;reportId=null;chapterId=null;lineSlot=null;nav('league');
 (citySponsorPreview?$('[data-action="citySponsor:team"]'):$('#city-festival-title'))?.focus();return;
}
if(k==='trialWorldClubs'&&worldFinalTrial&&tab==='league'&&!MatchSave.read(s)){
 if(s.worldFinals?.some(r=>ClubNetwork.worldClubOpportunity(s,r.id))){nav('club-network');$('#club-network-title')?.focus();}
 return;
}
if(k==='restartWorldTrial'&&worldFinalTrial&&tab==='league'&&!MatchSave.read(s)&&!TurnView.active()){
 if(!s.worldFinals?.some(x=>x.season===s.league.number))return;
 const next=freshCareer();next.presentation=Presentation.read(s);Squad.ensure(next);
 if(!save(next))return;
 s=next;d=scene=reportId=calendarReportId=chapterId=lineSlot=networkOffer=networkLoanSelection=networkArchiveQuery=null;
 nav('league');$('[data-action="worldMatch"]')?.focus();return;
}
if(k==='restartIntlTrial'&&intlAwayTrial&&tab==='league'&&intlTrialResults.size&&!MatchSave.read(s)&&!TurnView.active()){
 const next=freshCareer();next.presentation=Presentation.read(s);Squad.ensure(next);
 if(!save(next))return;
 s=next;d=null;scene=null;reportId=null;calendarReportId=null;chapterId=null;lineSlot=null;nav('league');
 const other=intlTrialResults.has('closed')?'open':'closed';
 $('[data-action="intlSponsor:'+other+'"]')?.focus();return;
}
if(k==='restartAwayTrial'&&awayTrial&&!MatchSave.read(s)&&!TurnView.active()){
 const next=freshCareer();next.presentation=Presentation.read(s);Squad.ensure(next);
 if(!save(next))return;
 s=next;d=null;scene=null;reportId=null;chapterId=null;lineSlot=null;nav('league');
 $('[data-action="awayPrep:normal"]')?.focus({preventScroll:true});return;
}
if(k==='restartRebuildPreview'&&rebuildPreview&&!MatchSave.read(s)&&!TurnView.active()){
 const next=freshCareer();next.presentation=Presentation.read(s);
 Squad.ensure(next);
 if(!save(next))return;
 s=next;d=null;scene=null;reportId=null;chapterId=null;lineSlot=null;nav('league');
 $('[data-action="leagueRebuild:yard"]')?.focus({preventScroll:true});return;
}
if(k==='intlCamp'&&tab==='league'&&!TurnView.active()&&!MatchSave.read(s)&&Object.hasOwn(League.intlCampPlans,v)){
 const next=structuredClone(s);
 if(!League.buyIntlCamp(next,League.next(next),v))return;
 if(!save(next)){toast('Сбор не сохранён, монеты не списаны.');return;}
 s=next;render();$('[data-action="leagueMatch"]')?.focus();return;
}
if(k==='intlSponsor'&&tab==='league'&&['closed','open'].includes(v)&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(!League.pickIntlSponsor(next,League.next(next),v==='open'))return;
 if(!save(next)){toast('Выбор разминки не сохранился.');return;}
 s=next;render();$('[data-action="intlSponsor:'+v+'"]')?.focus({preventScroll:true});return;
}
if(k==='worldYardLegacy'&&tab==='league'&&!TurnView.active()&&!MatchSave.read(s)){
 if(v==='fund'){
  const next=structuredClone(s);
  if(!Academy.fundYardProspect(next))return;
  if(!save(next)){toast('Приглашение не сохранилось. Монеты не списаны.');return;}
  s=next;render();$('[data-action="worldYardLegacy:trial"]')?.focus({preventScroll:true});
 }else if(v==='pass'){
  const d=Academy.yardDebut(s),r=d?.linked&&MatchReport.find(s,d.linked.id);
  if(r?.timLink?.event!==d?.linked?.event||!r?.turns?.some(x=>x.event===d.linked.event))return;
  reportId=r.id;nav('reports');const target=$('[data-tim-link-turn]');
  target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});
 }else if(v==='trial'){
  const q=Academy.yardProspectOffer(s);if(!q?.paid)return;
  academyTab='scout';candidate=null;nav('academy');
  const b=$('[data-action="scoutstart:'+q.candidate+'"]');b?.focus({preventScroll:true});b?.scrollIntoView({block:'center'});
 }
 return;
}
if(k==='leagueRebuild'&&tab==='league'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s),offer=League.rebuildOffer(next,next.league);
 if(!offer)return;
 if(v==='none'){if(!offer.selected)return;delete next.league.rebuild;}
 else if(!League.pickRebuild(next,v))return;
 if(!save(next)){toast('Не удалось сохранить подготовку к сезону.');return;}
 s=next;render();$('[data-action="leagueRebuild:'+v+'"]')?.focus({preventScroll:true});return;
}
if(k==='districtBudget'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(!Story.buyDistrictBudget(next,v))return;
 if(!save(next)){toast('Не удалось сохранить расход. Монеты не списаны.');return;}
 s=next;renderDistrictChoice('[data-district-budget-receipt]');return;
}
if(k==='districtTimVisit'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.acceptDistrictTimVisit(next)){
  if(save(next)){s=next;render();$('[data-district-tim][role="status"]')?.focus({preventScroll:true});}
  else toast('Не удалось сохранить разминку с Тимом.');
 }
 return;
}
if(k==='yardGround'&&tab==='career'&&!TurnView.active()&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYardGround(next,v)){
  if(save(next)){s=next;render();$('.yard-ground [role="status"]')?.focus({preventScroll:true});}
  else toast('Не удалось сохранить выбор площадки.');
 }
 return;
}
if(k==='tieYardNet'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.tieYardNet(next)){if(save(next)){s=next;yardNetMotion=s;render();$('[data-action^="roadChoice:"]')?.focus({preventScroll:true});}
 else toast('Не удалось сохранить помощь двору.');}
 return;
}
if(k==='yardDebrief'&&tab==='career'&&!MatchSave.read(s)){
 const next=structuredClone(s);
 if(Story.pickYardDebrief(next,v)){if(save(next)){s=next;render();$('[data-action^="roadChoice:"]')?.focus({preventScroll:true});}
 else toast('Разговор не сохранился. Попробуй ещё раз.');}
 return;
}
if(k==='roadChoice'&&tab==='career'){
 const next=structuredClone(s);
 if(Story.chooseRoad(next,v)){
  if(save(next)){
   s=next;render();
   const scene=$('.yard-district');
   scene?.scrollIntoView?.({block:'start',behavior:'instant'});
   (scene?.querySelector('button[data-action="roadMatch:street"]')??$('.road-map button'))?.focus({preventScroll:true});
  }else toast('Не удалось сохранить выбор команды.');
 }return
}
if(k==='openStory'){chapterId=null;nav('story');return}
if(k==='chapter'&&tab==='story'&&Story.status(s,v)!=='locked'){
 chapterId=v;render();$('#story-chapter-title')?.focus();return;
}
if(k==='cityGearHome'&&tab==='career'&&Story.careerProgression(s)?.cityAccess&&League.next(s)&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 s.selected='P09';lineSlot=null;comparisonId=null;nav('team');$('#career-boots-heading')?.focus({preventScroll:false});return;
}
if(['careerBootsBuy','careerBootsEquip'].includes(k)&&tab==='team'&&!TurnView.active()&&!MatchSave.read(s)&&psel().id==='P09'&&Story.careerProgression(s)?.cityAccess){
 const next=structuredClone(s);
 if((k==='careerBootsBuy'?F.buyCareerBoots:F.equipCareerBoots)(next,v)){
  if(save(next)){s=next;render();$('[data-action="careerBootsEquip:'+v+'"]')?.focus({preventScroll:true});}
  else toast('Экипировку не удалось сохранить. Монеты не списаны.');
 }
 return;
}
if(['cityFestivalEnter','cityFestivalClaim','cityFestivalLights'].includes(k)&&['career','league'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(({cityFestivalEnter:Story.enterCityFestival,cityFestivalClaim:Story.claimCityFestival,cityFestivalLights:Story.repairCityFestivalLights}[k])(next)){
  if(save(next)){s=next;render();$('#city-festival-title')?.focus();}
  else toast('Не удалось сохранить событие. Повтори после восстановления карьеры.');
 }
 return;
}
if(k==='citySeasonReport'&&['career','league'].includes(tab)&&!MatchSave.read(s)&&/^\d+$/.test(v)){
 const g=Story.citySeasonEvent(s)?.fixtures.find(f=>f.index===Number(v)&&f.state==='played');
 const r=g&&MatchReport.leagueReport(s,s.league,s.league.results[g.index]);
 if(r&&r.id===g.matchId){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}return;
}
if(['citySeasonEnter','citySeasonClaim'].includes(k)&&['career','league'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s),action=k==='citySeasonEnter'?Story.enterCitySeasonEvent:Story.claimCitySeasonEvent;
 if(action(next)&&save(next)){s=next;render();$('#city-season-event-title')?.focus({preventScroll:true});}return;
}
if(k==='cityYardReturn'&&['career','league'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s);
 if(!Story.returnToCityYard(next,v))return;
 if(!save(next)){toast('Разговор не сохранился.');return;}
 s=next;render();$('#city-festival-title')?.focus();return;
}
if(k==='openYardLightsReport'&&['career','league'].includes(tab)&&!MatchSave.read(s)){
 const r=MatchReport.find(s,v);
 if(MatchReport.yardLightsReceipt(s,r)){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='citySponsorReport'&&['league','career'].includes(tab)&&!MatchSave.read(s)){
 const r=MatchReport.find(s,v);
 if(Story.citySponsorReport(s,r)){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='citySponsor'&&['league','career'].includes(tab)&&!MatchSave.read(s)&&!TurnView.active()){
 if(tab==='career'&&!['city','city-debut','pro'].includes(Story.roadStage(s)))return;
 const next=structuredClone(s);
 if(!Story.selectCitySponsor(next,v))return;
 if(!save(next)){toast('Договор не сохранился.');return;}
 s=next;render();$('[data-action="citySponsor:'+(v==='none'?'team':v)+'"]')?.focus({preventScroll:true});
 return;
}
if(k==='cityArrivalRoute'&&tab==='career'&&!MatchSave.read(s)&&!TurnView.active()&&
   Object.hasOwn(cityFirstStops,v)&&Story.careerProgression(s)?.cityAccess){
 const p=psel();
 routeTo=F.cityPlace(s,p.id)===v?null:v;
 stadiumQuote=carQuote=giftQuote=null;nav('city');
 const target=routeTo?$('[data-action="travel:'+routeTo+'"]'):null;
 (target??$('#city-actions')??$('.city-heading h1'))?.focus({preventScroll:true});
 return;
}
if(k==='goStoryCareer'&&tab==='story'){nav('career');return;}
if(k==='storyTrailReport'&&tab==='story'&&!MatchSave.read(s)&&storyTrailFacts().some(x=>x.report===v)){
 reportId=v;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});return;
}
if(k==='storyList'&&tab==='story'){
 const last=chapterId;chapterId=null;render();
 ($('[data-action="chapter:'+last+'"]')??$('#story-list-title'))?.focus();return;
}
if(k==='storyChoose'&&tab==='story'&&chapterId===v){
 const next=structuredClone(s);
 if(!Story.choose(next,v,j))return;
 if(!save(next)){toast('Не удалось сохранить решение. Можно повторить выбор.');return;}
 s=next;render();$('#story-receipt-title')?.focus();return;
}
if(tab==='city'&&movePin==='team'&&!routeTo&&k==='communityEnter'){
 if(CommunityCup.enter(s,psel().id)){save();city();}return
}
if(tab==='city'&&movePin==='team'&&!routeTo&&k==='communityPlay'){
 const f=CommunityCup.available(s);if(f)start(false,f);return
}
if(k==='exhibitRoute'&&['academy','city'].includes(tab)){
 const p=psel();if(F.exhibitStatus(s,p.id).state!=='travel'||!F.travelOffer(s,p.id,'cinema',officialKickoff())?.allowed)return;
 routeTo='cinema';nav('city');root.querySelector('[data-action="travel:cinema"]')?.focus();return;
}
if(tab==='city'&&k==='cityStories'){
 cityStoriesOpen=!cityStoriesOpen;city();root.querySelector('[data-action="cityStories"]')?.focus({preventScroll:true});return
}
if(tab==='city'&&k==='cityStoryEvent'&&Object.hasOwn(storyOutings,v)){
 const p=psel(),kickoff=officialKickoff(),event=storyOutings[v],q=F.outingOffer(s,p.id,v,kickoff);
 if(F.cityPlace(s,p.id)===event.pin&&q.reason==='ready'){
  const actions=$('#city-actions');actions?.scrollIntoView?.({block:'start'});actions?.querySelector?.('[data-action^="'+({emilia:'emiliaWalk',luna:'lunaRehearsal',sofia:'sofiaWalk',akira:'akiraCoffee',victoria:'victoriaShow',mia:'miaPractice'}[v])+'"]')?.focus();return;
 }
 if(q.reason==='ready'&&q.route?.allowed){
  routeTo=event.pin;giftQuote=carQuote=stadiumQuote=null;city();
  root.querySelector('[data-action="travel:'+event.pin+'"]')?.focus();return;
 }
 return;
}
if(tab==='city'&&k==='cityArchive'&&Object.hasOwn(F.social,v)&&F.dialogueHistory(psel(),v).length){
 dialogue(v,null,true);root.querySelector('[data-action="backcity"]')?.focus({preventScroll:true});return
}
if(tab==='city'&&k==='cityContact'&&Object.hasOwn(F.social,v)){
 const p=psel(),kickoff=officialKickoff(),q=F.meetingPlan(s,p.id,v,kickoff);
 if(q.at&&['ready','used','finished'].includes(q.reason)){routeTo=null;dialogue(v);return}
 if(q.at&&q.reason==='early'){
  const next=structuredClone(s);
  if(F.waitCity(next,p.id,v,kickoff)){if(save(next)){s=next;routeTo=null;city();root.querySelector('[data-action="cityContact:'+v+'"]')?.focus({preventScroll:true});}else toast('Не удалось сохранить ожидание.');}
  return
 }
 if(!q.at&&q.route?.allowed){
  routeTo=q.pin;giftQuote=carQuote=stadiumQuote=null;city();
  root.querySelector('[data-action="travel:'+q.pin+'"]')?.focus();return
 }
 return
}
if(tab==='city'&&!routeTo&&movePin==='gift'&&['previewGift','confirmGift','cancelGift'].includes(k)){
 const p=psel();
 if(k==='cancelGift')giftQuote=null;
 else if(k==='previewGift'&&F.giftOffer(s,p.id,v,officialKickoff()).reason==='ready')giftQuote={player:p.id,item:v};
 else if(k==='confirmGift'&&giftQuote?.player===p.id&&giftQuote.item===v){
  const next=structuredClone(s),receipt=F.giveGift(next,p.id,v,officialKickoff());
  if(receipt){if(save(next)){s=next;giftQuote=null;render();return;}toast('Не удалось сохранить. Монеты не списаны.');}
 }
 cityActions();return
}
if(tab==='city'&&!routeTo&&k==='emiliaWalk'&&movePin==='park'){
 const next=structuredClone(s),receipt=F.attendEmiliaWalk(next,psel().id,v,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Прогулка записана.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return
}
if(tab==='city'&&!routeTo&&k==='akiraCoffee'&&movePin==='date'){
 const next=structuredClone(s),receipt=F.attendAkiraCoffee(next,psel().id,v,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Встреча с Акирой записана.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return
}
if(tab==='city'&&!routeTo&&k==='greetFans'&&movePin==='stad'){
 const next=structuredClone(s);
 if(F.greetFans(next,psel().id,officialKickoff())){
  if(save(next)){s=next;render();toast('Встреча с трибунами записана.');}
  else toast('Не удалось сохранить встречу. Время и мотивация не изменились.');
 }
 return
}
if(tab==='city'&&!routeTo&&k==='miaPractice'&&movePin==='team'){
 const next=structuredClone(s),receipt=F.attendMiaPractice(next,psel().id,v,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Тренировка записана.');}else toast('Не удалось сохранить тренировку. Энергия не списана.');}
 return
}
if(tab==='city'&&!routeTo&&k==='victoriaShow'&&movePin==='cinema'){
 const next=structuredClone(s),receipt=F.attendVictoriaShow(next,psel().id,v,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Выставка записана.');}else toast('Не удалось сохранить посещение. Время не изменилось.');}
 return
}
if(tab==='city'&&!routeTo&&k==='sofiaWalk'&&movePin==='stad'){
 const next=structuredClone(s),receipt=F.attendSofiaWalk(next,psel().id,officialKickoff(),v||null);
 if(receipt){if(save(next)){s=next;render();toast('Прогулка с Софией записана.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return
}
if(tab==='city'&&!routeTo&&k==='homeRest'&&movePin==='home'){
 const next=structuredClone(s),receipt=F.takeHomeRest(next,psel().id,v,officialKickoff());
 if(receipt){League.daily(next,'recovery');if(save(next)){s=next;render();toast('Отдых записан в календарь.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return;
}
if(tab==='city'&&!routeTo&&k==='lunaConcert'&&movePin==='cinema'){
 const next=structuredClone(s),receipt=F.attendLunaConcert(next,psel().id,v,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Концерт записан в календарь.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return;
}
if(tab==='city'&&!routeTo&&k==='lunaRehearsal'&&movePin==='park'){
 const next=structuredClone(s),receipt=F.attendLunaRehearsal(next,psel().id,officialKickoff());
 if(receipt){if(save(next)){s=next;render();toast('Репетиция записана.');}else toast('Не удалось сохранить. Время и показатели не изменились.');}
 return
}
if(tab==='city'&&['reserveExhibit','attendExhibit','cancelExhibit'].includes(k)){
 const p=psel(),r=k==='reserveExhibit'?F.reserveExhibit(s,p.id):k==='attendExhibit'?F.attendExhibit(s,p.id,officialKickoff()):F.cancelExhibit(s,p.id);
 if(r){routeTo=null;save();city();}return
}
if(tab==='city'&&movePin==='dealer'&&!routeTo&&['quoteVehicle','buyVehicle','cancelVehicle','equipVehicle'].includes(k)){
 if(k==='cancelVehicle')carQuote=null;
 if(k==='quoteVehicle'&&F.vehicleOffer(s,psel().id,v,officialKickoff())?.reason==='ready')carQuote=v;
 if(k==='buyVehicle'&&carQuote===v&&F.buyVehicle(s,psel().id,v,officialKickoff())){carQuote=null;save();hud();}
 if(k==='equipVehicle'&&F.equipVehicle(s,s.cityRide===v?'walk':v)){save();}
 city();return
}
if(tab==='city'&&movePin==='stad'&&Story.careerProgression(s)?.cityAccess&&!TurnView.active()&&!MatchSave.read(s)&&
 (k==='homeDrainageBuy'||k==='homeDrainageSelect'&&['drain','normal'].includes(v))){
 const next=structuredClone(s);
 if(k==='homeDrainageBuy'?Stadium.installDrainage(next):Stadium.selectDrainage(next,v==='drain')){
  if(save(next)){s=next;hud();cityActions();root.querySelector('[data-action^="homeDrainageSelect:"]')?.focus({preventScroll:true});}
  else toast('Газон не изменён: не удалось сохранить решение.');
 }
 return;
}
if(tab==='city'&&movePin==='stad'&&['previewStadium','confirmStadium','cancelStadium'].includes(k)){
 const l=Stadium.level(s);
 if(k==='previewStadium'&&+v===l&&Stadium.levels[l+1]?.price<=s.coins)stadiumQuote=l;
 if(k==='cancelStadium')stadiumQuote=null;
 if(k==='confirmStadium'&&stadiumQuote===l&&+v===l){
  const candidate=structuredClone(s),order=Stadium.improve(candidate,l);
  if(order&&save(candidate)){s=candidate;stadiumQuote=null;hud();toast(order.name+' открыт для болельщиков.');}
  else if(order)toast('Не удалось сохранить расширение. Монеты не списаны.');
 }
 cityActions();root.querySelector('[data-action="confirmStadium:'+l+'"],[data-action="previewStadium:'+Stadium.level(s)+'"]')?.focus({preventScroll:true});return
}
if(k==='openBase'&&tab==='city'){academyTab='training';nav('academy');const link=root.querySelector('.club-base');if(link){link.closest('details').open=true;link.scrollIntoView();}return}
if(k==='equipKit'&&tab==='team'){if(F.equipKit(s,v)){save();render();root.querySelector('[data-action="equipKit:'+v+'"]')?.focus({preventScroll:true});}return}
if(k==='appointCaptain'&&tab==='team'){if(Squad.appoint(s,v)){save();render();toast('Капитан: '+Squad.clubCaptain(s).name+'.')}return}
if(k==='previewBase'&&tab==='academy'){const l=F.baseLevel(s),n=F.facilities[l+1];if(+v===l&&n&&s.coins>=n.price){baseQuote=l;render();root.querySelector('[data-action="confirmBase:'+l+'"]')?.focus({preventScroll:true})}return}
if(k==='cancelBase'&&tab==='academy'){baseQuote=null;render();return}
if(k==='confirmBase'&&tab==='academy'&&baseQuote===+v&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const next=structuredClone(s),result=F.improveBase(next,+v);
 if(!result){baseQuote=null;render();return;}
 if(!save(next)){toast('Не удалось сохранить покупку. Монеты и уровень не изменились.');return;}
 s=next;baseQuote=null;baseArrival=true;render();toast('База улучшена: '+result.name+'.');return;
}
if((k==='openAbilities'||(k==='trainingUnlock'&&tab==='academy'&&recentTrainingAbilityKeys(psel()).includes(v)))&&['team','academy'].includes(tab)&&!TurnView.active()&&(!d||d.done)){
 abilityFrom=tab;abilityAll=false;abilityMode='any';d=null;
 abilityBackAction=k==='trainingUnlock'?k+':'+v:k;
 nav('abilities');
 if(k==='trainingUnlock')root.querySelector('[data-ability-card="'+v+'"]')?.focus();
 return;
}
if(k==='closeAbilities'&&tab==='abilities'){nav(abilityFrom);root.querySelector('[data-action="'+abilityBackAction+'"]')?.focus();return;}
if(k==='abilityMode'&&tab==='abilities'&&Object.hasOwn(abilityModes,v)){abilityMode=v;render();root.querySelector('[data-action="abilityMode:'+v+'"]')?.focus();return;}
if(k==='abilityFilter'&&tab==='abilities'&&['all','own'].includes(v)){abilityAll=v==='all';render();root.querySelector('[data-action="abilityFilter:'+v+'"]')?.focus();return;}
if(k==='abilityRated'&&tab==='abilities'&&!d&&!TurnView.active()){
 const p=psel(),q=Abilities.list(F,s,p).find(x=>x.key===v&&x.training&&x.status==='locked');
 if(!q)return;
 const block=MatchSave.read(s)?'Сначала закончи или отмени сохранённый матч.':trainingBlock(p.id,q.training);
 if(block){toast(block);return}
 const level=hardAbilityDrills.has(q.key)?'hard':'normal';
 tab='academy';academyTab='training';
 const start={powerlab:beginPower,catchlab:beginCatch,sprintlab:beginSprint};
 if(start[q.training])start[q.training](false,level);else legacyScreen(q.training,false,level);
 return;
}
if(k==='abilityDrill'&&tab==='abilities'&&!d&&!TurnView.active()){
 const q=Abilities.list(F,s,psel()).find(x=>x.key===v&&x.training);
 if(q){tab='academy';academyTab='training';beginDrill(q.training);}return;
}
if(k==='benchRole'&&tab==='team'&&Object.hasOwn(positionNames,v)){benchRole=v;render();root.querySelector('[data-action="benchRole:'+v+'"]')?.focus();return;}
if(k==='benchReady'&&tab==='team'){benchReady=!benchReady;render();root.querySelector('[data-action="benchReady"]')?.focus();return;}
if(k==='compareBench'&&tab==='team'&&Number.isInteger(lineSlot)){
 const slots=Squad.shape(s),q=Squad.known(s,v);
 if(q&&q.role===slots[lineSlot]?.role&&!slots.some(p=>p.id===v)){comparisonId=v;render();root.querySelector('[data-action="compareBench:'+v+'"]')?.focus();}
 return;
}
if(k==='clubRecovery'&&tab==='team'&&!TurnView.active()&&(!d||d.done)){
 const p=Squad.known(s,v),q=F.recoveryNeed(p);if(!p||!q)return;
 s.selected=p.id;d=null;lineSlot=null;routeTo=q.place;carQuote=stadiumQuote=null;save();nav('city');
 (root.querySelector('[data-action="travel:'+q.place+'"]')??root.querySelector('[data-action="visit:'+q.place+'"]')??root.querySelector('[data-action="map:'+q.place+'"]'))?.focus();return;
}
if(k==='cometTrain'&&!d&&['team','academy'].includes(tab)&&psel().role==='FW'){tab='academy';academyTab='training';beginPower(true);return;}
if(k==='graniteTrain'&&!d&&['team','academy'].includes(tab)&&psel().role==='DF'){tab='academy';academyTab='training';legacyScreen('tackle',true);return;}
if(k==='retryFreeTrial'&&d?.done){
 const k=d.k,level=d.game?.level??d.drill?.level??d.level;
 if(Object.hasOwn(drillTexts,k)){legacyScreen(k,true,level,d.cityCoach);return;}
 const start={readplay:beginReadPlay,rhythm:rhythmScreen,signal:signalScreen,penlab:beginPen,powerlab:beginPower,catchlab:beginCatch,sprintlab:beginSprint,pacelab:beginPace,strengthlab:beginStrength}[k];
 if(start)start(true,level);return;
}
if(k==='claimDrill'){claimRecentDrill();return}
if(d&&Object.hasOwn(drillTexts,d.k)){
 if(k==='restartCoachDrill'&&coachCanRestart(d)){legacyScreen(d.k,false,d.level,true);return;}
 if(k==='tackleLevel'&&d.k==='tackle'&&d.started===null&&Object.hasOwn(TackleDrill.levels,v)){legacyScreen(d.k,d.practice,v,d.cityCoach);root.querySelector('[data-action="tackleLevel:'+v+'"]')?.focus();return;}
 if(k==='classicLevel'&&['dribble','pass','keeper','aim'].includes(d.k)&&d.started===null&&Object.hasOwn(classicLevels(d.k),v)){legacyScreen(d.k,d.practice,v,d.cityCoach);root.querySelector('[data-action="classicLevel:'+v+'"]')?.focus();return;}
 if(k==='legacyStart'&&d.started===null){legacyStart();return;}
 if(k==='coachPassNext'&&tab==='academy'&&d?.cityCoach&&d.practice&&d.k==='pass'&&d.waitCoachPass&&d.lock&&!d.done&&!d.interrupted){
 d.waitCoachPass=false;d.lock=false;nextDrill();renderDrillControls();
 root.querySelector('#drill-buttons button')?.focus({preventScroll:true});return;
}
if(k==='coachMode'&&tab==='academy'&&d?.cityCoach&&d.started===null&&!d.done&&['practice','rated'].includes(v)){
 const plan=Story.cityTrialProgress(s),p=psel(),practice=v==='practice';
 if(!plan||plan.exercise!==d.k||plan.trained||p.id!=='P09'||p.id!==d.id||practice===d.practice)return;
 const blocked=!practice&&(MatchSave.read(s)?'Сначала закончи или отмени сохранённый матч.':trainingBlock(d.id,d.k));
 if(blocked){toast(blocked+' Проба остаётся бесплатной.');return;}
 legacyScreen(d.k,practice,d.level,true);
 root.querySelector('[data-action="coachMode:'+v+'"]')?.focus({preventScroll:true});return;
}
if(k==='legacyRated'&&tab!=='reports'&&d.done&&d.practice){const block=trainingBlock(d.id,d.k);if(block){toast(block);return;}legacyScreen(d.k,false,d.level,d.cityCoach);return;}
 if(k==='legacyAgain'&&d.done&&(d.practice||d.claimed)){legacyScreen(d.k,true,d.level,d.cityCoach);return;}
}
if(d?.k==='penlab'){
 if(k==='penLevel'&&d.game.i===0&&d.game.lane===null&&!d.game.log.length&&Object.hasOwn(PenTrain.levels,v)){
  d.game=PenTrain.create(d.game.seed,d.game.practice,v);d.started=performance.now();renderPen('penLevel:'+v);return;
 }
 if(k==='penLane'&&PenTrain.choose(d.game,+v)){renderPen('penKick');return}
 if(k==='penKick'&&PenTrain.kick(d.game,drillElapsed(d,performance.now()))){renderPen('penNext');return}
 if(k==='penRated'&&d.done&&d.game.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginPen(false,d.game.level);return
 }
 if(k==='penAgain'&&d.done&&d.claimed){beginPen(true,d.game.level);return}
 if(k==='penNext'&&PenTrain.next(d.game)){
  d.started=performance.now();const x=PenTrain.score(d.game);
  if(x!==null){d.done=true;if(!d.game.practice)d.pendingScore=x;}
  renderPen('penLane:0');return
 }
}
if(k==='tacticPair'&&tab==='team'&&!MatchSave.read(s)&&!TurnView.active()&&(!d||d.done)){
 const pair=tacticPair();
 if(pair){d=null;nav('academy');startDuo(pair.other,false,'normal',undefined,pair.style,pair.id);}
 return;
}
if(k==='duoOpen'&&tab==='academy'&&!d){startDuo($('#duo-partner')?.value,true);return}
if(k==='duoLevel'&&d?.k==='duo'&&d.game.practice&&!d.done&&d.game.beat===0&&!d.game.score.length&&Object.hasOwn(PairDrill.levels,v)){
 startDuo(d.other,true,v,d.game.seed);root.querySelector('[data-action="duoLevel:'+v+'"]')?.focus();return;
}
if(k==='duoRated'&&d?.k==='duo'&&d.done&&d.game.practice){startDuo(d.other,false,d.game.level);return}
if((k==='duoPick'||k==='duoFieldPass')&&d?.k==='duo'){
 const q=PairDrill.current(d.game);
 if(k==='duoFieldPass'&&q?.open!==true)return;
 const move=k==='duoFieldPass'?'pass':v;
 if(PairDrill.choose(d.game,move)){
  const next=PairDrill.current(d.game);
  renderDuo(d.game.score[d.game.index]!==undefined?'duoNext':next.open?'duoPick:pass':'duoPick:wait');
 }
 return;
}
if(k==='duoNext'&&d?.k==='duo'&&PairDrill.next(d.game)){
 if(PairDrill.result(d.game)!==null)d.done=true;
 renderDuo();return
}
if(k==='duoClaim'&&d?.k==='duo'&&d.done&&!d.receipt&&!d.game.practice){
 const next=structuredClone(s),receipt=PairDrill.settle(next,d.game,d.id,d.other,officialKickoff());
 if(receipt){if(save(next)){s=next;d.receipt=receipt;d.saveFailed=false;hud();}else d.saveFailed=true;}
 renderDuo();return
}
if(d?.k==='strengthlab'){
 const g=d.game;
 if(k==='strengthLevel'&&g.practice&&g.start===null&&g.log.length===0&&Object.hasOwn(StrengthDrill.levels,v)){
  d.game=StrengthDrill.create(g.seed,true,v);renderStrength('strengthLevel:'+v);return;
 }
 if(k==='strengthRated'&&d.done&&g.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginStrength(false,g.level);return
 }
 if(k==='strengthAgain'&&d.done&&d.claimed){beginStrength(true,g.level);return}
 if(k==='strengthHold'&&!d.done){
  if(g.start!==null)strengthEnd();else StrengthDrill.begin(g,performance.now());return;
 }
 if(k==='strengthNext'&&StrengthDrill.next(g)){
  const x=StrengthDrill.score(g);if(x!==null){d.done=true;if(!g.practice)d.pendingScore=x;}
  renderStrength('strengthHold');return;
 }
}
if(d?.k==='pacelab'){
 const g=d.game;
 if(k==='paceLevel'&&g.practice&&d.started===null&&!d.done&&Object.hasOwn(PaceDrill.levels,v)){
  d.game=PaceDrill.create(g.seed,true,v);renderPace('paceLevel:'+v);return;
 }
 if(k==='paceRated'&&d.done&&g.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginPace(false,g.level);return
 }
 if(k==='paceAgain'&&d.done&&d.claimed){beginPace(true,g.level);return}
 if(k==='paceReady'&&d.started===null){d.started=performance.now();renderPace('pacePick:0');return;}
 if(k==='pacePick'&&d.started!==null&&!d.done&&PaceDrill.choose(g,+v,drillElapsed(d,performance.now()))){d.lastCue='';renderPace('pacePick:'+v);return;}
}
if(d?.k==='sprintlab'){
 const g=d.game;
 if(k==='sprintLevel'&&!d.done&&d.started===null&&g.i===0&&Object.hasOwn(SprintDrill.levels,v)){d.game=SprintDrill.create(g.seed,g.practice,v);renderSprint('sprintLevel:'+v);return;}
 if(k==='sprintRated'&&d.done&&g.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginSprint(false,g.level);return
 }
 if(k==='sprintAgain'&&d.done&&d.claimed){beginSprint(true,g.level);return}
 if(k==='sprintReady'&&!d.done&&d.started===null){d.started=performance.now();renderSprint('sprintLaunch');return;}
 if(k==='sprintLaunch'&&d.started!==null&&SprintDrill.launch(g,drillElapsed(d,performance.now()))){renderSprint(g.log[g.i]?'sprintNext':'sprintStep:0');return;}
 if(k==='sprintStep'&&d.started!==null&&SprintDrill.step(g,drillElapsed(d,performance.now()),+v)){renderSprint(g.log[g.i]?'sprintNext':'sprintStep:'+g.nextSide);return;}
 if(k==='sprintNext'&&SprintDrill.next(g)){
  d.started=null;const x=SprintDrill.score(g);if(x!==null){d.done=true;if(!g.practice)d.pendingScore=x;}
  renderSprint('sprintReady');return;
 }
}
if(d?.k==='powerlab'){
 const g=d.game;
 if(k==='powerLevel'&&!d.done&&d.started===null&&g.i===0&&Object.hasOwn(PowerDrill.levels,v)){
  d.game=PowerDrill.create(g.seed,g.practice,v);renderPower('powerLevel:'+v);return;
 }
 if(k==='powerRated'&&d.done&&g.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginPower(false,g.level);return
 }
 if(k==='powerAgain'&&d.done&&d.claimed){beginPower(true,g.level);return}
 if(k==='powerCharge'&&!d.done&&d.started===null&&!g.log[g.i]){d.started=performance.now();renderPower('powerStrike');return;}
 if(k==='powerStrike'&&d.started!==null&&PowerDrill.strike(g,drillElapsed(d,performance.now()))){renderPower('powerNext');return;}
 if(k==='powerNext'&&PowerDrill.next(g)){
  d.started=null;const x=PowerDrill.score(g);
  if(x!==null){d.done=true;if(!g.practice)d.pendingScore=x;}
  renderPower('powerCharge');return;
 }
}
if(d?.k==='catchlab'){
 const g=d.game;
 if(k==='catchLevel'&&!d.done&&d.started===null&&g.i===0&&Object.hasOwn(CatchDrill.levels,v)){
  d.game=CatchDrill.create(g.seed,g.practice,v);renderCatch('catchLevel:'+v);return;
 }
 if(k==='catchRated'&&d.done&&g.practice){
  const block=trainingBlock(d.id,d.k);if(block){toast(block);return}beginCatch(false,g.level);return
 }
 if(k==='catchPractice'&&d.done&&d.claimed){beginCatch(true,g.level);return}
 if(k==='catchLaunch'&&!d.done&&d.started===null){d.started=performance.now();renderCatch('catchLane:0');return;}
 if((k==='catchLane'||k==='catchHeight')&&d.started!==null&&CatchDrill.choose(g,k==='catchLane'?'lane':'height',+v)){
  renderCatch(g.lane===null?'catchLane:0':g.height===null?'catchHeight:0':'catchHit');return;
 }
 if(k==='catchHit'&&d.started!==null&&CatchDrill.catchBall(g,drillElapsed(d,performance.now()))){renderCatch('catchNext');return;}
 if(k==='catchNext'&&CatchDrill.next(g)){
  d.started=null;const x=CatchDrill.score(g);
  if(x!==null){d.done=true;if(!g.practice)d.pendingScore=x;}
  renderCatch('catchLaunch');return;
 }
}
if(d?.k==='rhythm'){
 if(k==='rhythmLevel'&&d.started===null&&Object.hasOwn(RhythmDrill.levels,v)){rhythmScreen(d.drill.practice,v);root.querySelector('[data-action="rhythmLevel:'+v+'"]')?.focus();return;}
 if(k==='rhythmStart'){runRhythm();return}
 if(k==='rhythmRated'&&d.done&&d.drill.practice){const block=trainingBlock(d.id,d.k);if(block){toast(block);return;}rhythmScreen(false,d.drill.level);return}
 if(k==='rhythmAgain'&&d.done&&d.claimed){rhythmScreen(true,d.drill.level);return}
 if(k==='rhythmHit'&&d.started!==null&&!d.done){
  const mark=RhythmDrill.tap(d.drill,drillElapsed(d,performance.now()));
  if(mark!==null)$('#rhythm-feedback').textContent=mark===100?'Точное касание · 100':'Позднее касание · 50';
  return;
 }
}
if(k==='signalLevel'&&d?.k==='signal'&&d.drill.practice&&d.started===null&&!d.done&&Object.hasOwn(SignalDrill.levels,v)){
 signalScreen(true,v,d.drill.seed);root.querySelector('[data-action="signalLevel:'+v+'"]')?.focus();return;
}
if(k==='signalStart'){runSignal();return}
if(k==='signalRated'&&d?.k==='signal'&&d.done&&d.drill.practice){const block=trainingBlock(d.id,d.k);if(block){toast(block);return;}signalScreen(false,d.drill.level);return}
if(k==='signalAgain'&&d?.k==='signal'&&d.done&&d.claimed){signalScreen(true,d.drill.level);return}
if(k==='signalHit'&&d?.k==='signal'&&d.started!==null&&!d.done){
 if(SignalDrill.press(d.drill,drillElapsed(d,performance.now())))$('#signal-feedback').textContent=d.drill.marked[d.drill.last]?'Засчитано':'Лишнее нажатие';
 return
}
if(d?.k==='readplay'){
 if(k==='readLevel'&&d.game.practice&&!d.done&&!d.game.answers.length&&Object.hasOwn(ReadPlay.levels,v)){
  beginReadPlay(true,v,d.game.seed);root.querySelector('[data-action="readLevel:'+v+'"]')?.focus();return;
 }
 if(k==='readChoice'){if(ReadPlay.choose(d.game,v))renderReadPlay();return}
 if(k==='readNext'){if(ReadPlay.next(d.game)){finishReadPlay();renderReadPlay()}return}
 if(k==='readRated'&&d.game.practice&&d.done){const block=trainingBlock(d.id,d.k);if(block){toast(block);return;}beginReadPlay(false,d.game.level);return}
}
if(tab==='academy'&&!d&&['previewTeamPlan','applyTeamPlan','cancelTeamPlan'].includes(k)){
 if(k==='cancelTeamPlan'){teamPlanMode=null;teamPlanResult='';}
 else if(k==='previewTeamPlan'&&TrainingPlan.teamPlan(s,+v,j)){teamDay=+v;teamPlanMode=j;teamPlanResult='';}
 else if(k==='applyTeamPlan'&&teamDay===+v&&teamPlanMode===j){
  const q=TrainingPlan.assign(s,+v,j);
  teamPlanMode=null;
  if(q){teamPlanResult='Сохранено для '+q.changes.length+' игроков. Тренировки и отдых ещё не выполнены.';save();}
 }
 render();return
}
if(k==='toggleTeamAuto'&&tab==='academy'&&!d){s.teamAutoTraining=s.teamAutoTraining!==true;save();render();root.querySelector('[data-action="toggleTeamAuto"]')?.focus();return}
if(k==='runTrainingPlan'&&tab==='academy'&&!d){const r=TrainingPlan.apply(s,psel().id);if(r){League.daily(s,r.mode==='rest'?'recovery':'training');save();render();root.querySelector('.plan-now p')?.focus({preventScroll:true});}return}
if(k==='academyview'&&['training','scout'].includes(v)){academyTab=v;candidate=null;trialReview=-1;render();return}
if(k==='scoutstart'&&tab==='academy'&&academyTab==='scout'){
 const next=structuredClone(s),state=Academy.status(s,v);
 if(!state||(!Academy.start(next,v)&&!Academy.attempt(next,v)))return;
 if(state==='open'){if(!save(next)){toast('Не удалось начать просмотр. Попробуй ещё раз.');return} s=next;}
 candidate=v;trialReview=-1;render();return;
}
if(k==='scoutchoose'&&candidate){
 const next=structuredClone(s);
 if(Academy.choose(next,candidate,+v,+j)){
  if(!save(next)){toast('Ответ не записан. Можно повторить выбор.');return}
  s=next;trialReview=+v;render();
 }return;
}
if(k==='scoutnext'){trialReview=-1;render();return}
if(k==='scoutback'){candidate=null;trialReview=-1;render();return}
if(k==='scoutenroll'&&candidate===v){
 const next=structuredClone(s),p=Academy.enroll(next,v);
 if(p){next.selected=p.id;Market.recordCityRecruit(next,p,'academy');WorldFinal.managerRecruit(next,p,'academy');if(!save(next)){toast('Зачисление не сохранено. Результат просмотра сохранён, можно повторить.');return}
  s=next;render();toast(p.name+' зачислен бесплатно.');}return;
}
if(k==='marketrole'&&Object.hasOwn(positionNames,v)){marketRole=v;render();return}
if(k==='offer'&&Market.find(v)){offerId=v;render();return}
if(k==='offercancel'){const trigger=offerId;offerId=null;$('#market-contract')?.close();$('#market-contract')?.remove();root.querySelector('[data-action="offer:'+trigger+'"]')?.focus();return}
if(k==='cityTrialReport'&&tab==='market'&&!MatchSave.read(s)){
 const r=MatchReport.find(s,v);
 if(Market.cityTrialLoanReport(s,r)){reportId=r.id;nav('reports');$('.report-overview h1')?.focus({preventScroll:true});}
 return;
}
if(k==='offertrial'&&tab==='market'&&offerId===v&&!MatchSave.read(s)&&!TurnView.active()){
 const next=structuredClone(s),p=Market.takeCityTrialLoan(next,v,League.next(next));
 if(p&&save(next)){s=next;offerId=null;render();toast(p.name+' в запасе на один тур. Добавь его в старт или выпусти со скамейки.');}
 else toast('Пробная аренда не оформлена. Бюджет не изменился.');
 return;
}
if((k==='offersign'||k==='offersell')&&tab==='market'&&offerId===v){
 const next=structuredClone(s),entry=k==='offersign'?Market.sign(next,v):Market.sell(next,v);
 if(entry&&k==='offersign'){Market.recordCityRecruit(next,entry,'market');WorldFinal.managerRecruit(next,entry,'market');}
 if(entry&&!save(next)){toast('Трансфер не сохранён. Состав и бюджет не изменились. Можно повторить.');return}
 if(entry){s=next;offerId=null;render();toast(k==='offersign'?entry.name+' теперь в запасе. Добавь его в стартовый состав.':'Трансфер завершён · +'+entry+' ◈.')}else render();
 return
}
if(k==='gomarket'){nav('market');return}
if(k==='backFromLineupFixture'&&tab==='team'&&!MatchSave.read(s)){
 const destination=teamWeatherContext(s,teamLineupContext).back;
 if(!destination)return;
 nav(destination);
 if(tab===destination)root.querySelector(destination==='cup'?'[data-action="cupmatch"]':'[data-action="leagueMatch"]')?.focus({preventScroll:true});
 return;
}
if(k==='lineupRest'&&['league','cup'].includes(tab)&&!MatchSave.read(s)){
 const fixture=tab==='cup'?Cup.next(s):League.next(s),w=fixture?.weather??s.weather,q=Squad.recoveryReplacement(s,Number(v),w);
 if(q&&!TurnView.active()&&(!d||d.done)){
  teamLineupContext=fixture?.key?{kind:tab,key:fixture.key}:null;
  lineSlot=q.index;comparisonId=q.in.id;s.selected=q.out.id;nav('team');
  const target=root.querySelector('.line-replace [data-action="compareBench:'+q.in.id+'"]');target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});}
 return;
}
if(k==='pick'){s.selected=v;lineSlot=null;save();render();return}if(k==='shape'){if(Squad.select(s,v)){lineSlot=null;save();render()}return}if(k==='slot'){const q=Squad.shape(s)[+v];if(q){lineSlot=+v;comparisonId=null;s.selected=q.id;save();render();root.querySelector('[data-action="slot:'+v+'"]')?.focus({preventScroll:true})}return}if(k==='startswap'){const q=Squad.known(s,j);if(tab==='team'&&lineSlot===+v&&comparisonId===j&&q&&!availability(q)){const next=structuredClone(s);if(Squad.replace(next,+v,j)){next.selected=j;if(!save(next)){toast('Не удалось сохранить замену. Состав не изменился.');return;}s=next;comparisonId=null;render();toast('Состав сохранён.')}}return}if(k==='advance'){if(WorldFinal.available(s)){toast('Сегодня мировой финал. Сыграй его перед переходом к следующему дню.');return}if(League.available(s)&&!leagueRecoveryDay()){toast('Сегодня матч лиги: сыграй его, чтобы перейти к следующему дню.');return}if(s.teamAutoTraining===true)TrainingPlan.endDay(s,psel().id,{matchDay:s.lastOfficialMatchDay===s.day||League.ensure(s).results.at(-1)?.day===s.day||!!Cup.available(s)});F.advance(s);routeTo=null;save();render();return}if(k==='openLeague'){nav('league');return}if(k==='openCup'){nav('cup');return}if(k==='cupmatch'){const f=Cup.available(s);if(f)start(false,f,true);return}if(k==='leagueMatch'){const f=League.available(s);if(f)start(false,f);return}if(k==='worldMatch'){const f=WorldFinal.available(s);if(f)start(false,f);return}if(k==='rollSeason'){
 if(!WorldFinal.next(s)){
  const next=structuredClone(s);
  if(League.rollSeason(next)){if(save(next)){s=next;render();}else toast('Новый сезон не сохранился. Деньги не списаны.');}
  else if(League.rebuildOffer(s,s.league)?.selected)toast('Не хватает монет на выбранный сбор. Измени план.');
 }
 return;
}if(k==='start'||k==='prologue'||k==='citymatch'){start(k==='prologue');return}if(k==='goteam'){nav('team');return}if(k==='goacademy'){nav('academy');return}if(k==='map'&&tab==='city'&&Object.hasOwn(pins,v)){routeTo=v===movePin?null:v;stadiumQuote=null;carQuote=null;giftQuote=null;city();root.querySelector('[data-action="map:'+v+'"]')?.focus({preventScroll:true});return}if(k==='travel'&&tab==='city'&&v===routeTo){const next=structuredClone(s);if(F.travel(next,psel().id,v,officialKickoff())){if(!save(next)){toast('Не удалось сохранить дорогу. Время и место не изменились.');return;}s=next;routeTo=null;city();root.querySelector('[data-action="map:'+v+'"]')?.focus({preventScroll:true});}return}if(k==='cancelTravel'&&tab==='city'){routeTo=null;city();return}if(k==='meet'&&tab==='city'&&!routeTo&&F.social[v]?.pin===movePin){dialogue(v);return}if(k==='talk'&&tab==='city'&&scene===v&&F.social[v]?.pin===movePin){const next=structuredClone(s),result=F.talk(next,psel().id,v,+j,officialKickoff());if(result){if(save(next)){s=next;dialogue(v,result)}else toast('Не удалось сохранить разговор. Выбор можно повторить.');}return}if(k==='backcity'){scene=null;city();return}if(k==='drill'){beginDrill(v);window.scrollTo?.(0,0);return}if(k==='closeDrill'){d=null;render();return}if(k==='waitMeeting'&&tab==='city'&&F.social[v]?.pin===movePin){if(F.waitCity(s,psel().id,v,officialKickoff())){save();render()}return}if(k==='waitCity'&&tab==='city'&&movePin===v){if(F.waitCity(s,psel().id,v,officialKickoff())){save();render()}return}if(k==='visit'){if(tab==='city'&&!routeTo&&v===movePin&&F.visit(s,psel().id,v,officialKickoff())){if(['home','park','psych','clinic','cinema'].includes(v))League.daily(s,'recovery');save();render();toast('Событие сыграно, состояние обновлено.')}return}
if(k==='lane'&&d&&!d.done){if(d.k==='dribble'&&!d.lock&&/^[012]$/.test(v)&&d.started!==null)d.lane=+v;if(d.k==='keeper'&&d.started!==null&&!d.lock&&/^[012]$/.test(v)){const x=ReflexKeeper.save(d.keeper,drillNow(),+v);addDrill(x.points/100,x.message);}return}
if(k==='strike'&&d&&!d.done&&!d.lock&&!d.interrupted&&d.started!==null){const t=drillNow();if(d.k==='tackle'){const q=TackleDrill.attempt(d.duel,t);addDrill(q.points,q.feedback);return;}if(d.k==='pass'){if(d.lock)return;const x=PassingDrill.pass(d.pass,t);d.passReplay={t,at:performance.now()};addDrill(x.points/100,x.message);}return}
}
const moreTabs=$('#more-tabs');
function closeExtraTabs(){moreTabs?.setAttribute?.('aria-expanded','false');}
tabs.addEventListener('click',e=>{
 if(e.target.closest('#more-tabs')===moreTabs){moreTabs.setAttribute('aria-expanded',String(moreTabs.getAttribute('aria-expanded')!=='true'));return;}
 const b=e.target.closest('[data-tab]');if(!b)return;
 if(b.closest?.('#extra-tabs')&&moreTabs.getAttribute('aria-expanded')==='true')moreTabs.focus({preventScroll:true});
 closeExtraTabs();if(b.dataset.tab==='duel'){if(!yardPreview)window.location.assign('/field');return;}nav(b.dataset.tab);window.scrollTo?.(0,0);
});
tabs.addEventListener('keydown',e=>{if(e.key==='Escape'&&moreTabs.getAttribute('aria-expanded')==='true'){closeExtraTabs();moreTabs.focus();}});
document.addEventListener('click',e=>{if(!tabs.contains(e.target))closeExtraTabs();});
root.addEventListener('input',event=>{
 const input=event.target;
 if(input?.id!=='hero-name-opening'||tab!=='career'||openingStep!==2||Story.roadStage(s)!=='first-ball')return;
 const draft=input.value,alias=Story.heroAlias(s);
 openingNameDraft=draft===(alias??'')?null:draft;
 input.removeAttribute('aria-invalid');
 const note=$('#hero-name-opening-note');
 if(note)note.textContent=openingNameDraft!==null?'Черновик. Сохрани имя или выбери мяч.':alias?'В игре ты — '+alias+'.':'Можно представиться сейчас или сразу выбрать мяч.';
});
function applyHeroNameInput(next,input){
 if(Story.nameHero(next,input.value))return true;
 const note=$('#'+input.id+'-note');
 if(note)note.textContent='До 24 знаков: буквы, цифры, одиночные пробелы или дефис.';
 input.setAttribute('aria-invalid','true');input.focus();return false;
}
root.addEventListener('submit',e=>{
 const form=e.target.closest?.('[data-hero-name-form]');
 if(!form)return;
 e.preventDefault();
 const where=form.dataset.heroNameForm,atChoice=where==='opening'&&tab==='career'&&openingStep===2&&Story.roadStage(s)==='first-ball';
 if(MatchSave.read(s)||TurnView.active()||(!atChoice&&!(where==='settings'&&tab==='settings')))return;
 const input=form.querySelector('input[name="heroName"]'),next=structuredClone(s);
 if(!input||!applyHeroNameInput(next,input))return;
 if(!save(next)){toast('Не удалось сохранить имя. Можно повторить.');return;}
 s=next;openingNameDraft=null;input.value=Story.heroAlias(s);input.removeAttribute('aria-invalid');
 const note=$('#'+input.id+'-note');if(note)note.textContent='В игре ты — '+Story.heroAlias(s)+'.';
});
function forwardYardDestination(hit,root){
 const marker=hit?.closest?.('[data-yard-destination]');
 const id=marker?.dataset.yardDestination;
 if(!['borrow','repair','buy'].includes(id)||!marker.closest('.yard-first-touch'))return false;
 const button=root.querySelector('.yard-first-touch button[data-action="pickFirstBall:'+id+'"]');
 if(!button||button.disabled)return false;
 button.click();return true;
}
root.addEventListener('click',e=>{
 if(e.target.matches?.('.yard-destination-hit')){forwardYardDestination(e.target,root);return;}
 const b=e.target.closest('[data-action]');if(b&&(!b.matches?.('[data-strength]')||e.detail===0))act(b.dataset.action)
});
document.addEventListener('click',()=>syncMusic(true));
if(typeof window.addEventListener==='function')window.addEventListener('storage',e=>{
 if(e.key!==key&&e.key!==null)return;
 try{staleCareer(careerStorage().getItem(key)??null);}catch(_){}
});
$('#stale-career')?.addEventListener('cancel',e=>e.preventDefault());
$('#stale-career-reload')?.addEventListener('click',()=>window.location.reload());
async function prepareCareerExport(){
 const status=$('#backup-status'),link=$('#career-download'),button=root.querySelector('[data-action="backupExport"]');
 if(!status||!link)return;
 if(exportUrl){URL.revokeObjectURL(exportUrl);exportUrl=null;}
 link.hidden=true;
 const epoch=++backupExportEpoch;
 status.textContent='Подготавливаю файл на этом устройстве…';if(button)button.disabled=true;
 try{
  const release=($('#game-release')?.textContent??'').match(/0\.\d+$/)?.[0];
  const a=await MatchSave.sealPortable(s,release);
  if(epoch!==backupExportEpoch||tab!=='settings'||$('#career-download')!==link)return;
  if(!a)throw Error('could not seal file');
  exportUrl=URL.createObjectURL(new Blob([a.body],{type:'application/json'}));
  link.href=exportUrl;link.download=a.filename;link.hidden=false;
  status.textContent='Файл готов. Скачай его отдельной кнопкой.';
  link.focus?.({preventScroll:true});
 }catch(_){
  if(epoch===backupExportEpoch&&$('#backup-status')===status)status.textContent='Не удалось подготовить файл. Сохранение не изменилось.';
 }finally{if(button&&epoch===backupExportEpoch)button.disabled=false;}
}
async function inspectCareerFile(input){
 const epoch=++backupInspectEpoch,file=input.files?.[0],status=$('#career-inspect-status');
 if(!file||!status)return;
 status.textContent='Читаю файл на этом устройстве…';
 let info=null;
 try{
  if(file.size>0&&file.size<=MatchSave.portableMaxBytes){
   const body=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   info=await MatchSave.checkPortable(body);
  }
 }catch(_){}
 if(epoch!==backupInspectEpoch||tab!=='settings'||$('#career-inspect-status')!==status)return;
 status.textContent=info?'Формат читается: версия '+info.release+' · сезон '+info.season+' · день '+info.day+' · '+info.coins+' ◈'+
  (info.match?' · матч: '+info.match.phase+', '+info.match.score.join(' : '):' · без матча на паузе')+
  (info.integrity==='verified'?' · контрольная сумма совпала.':' · старый формат без контрольной суммы.')+' Карьера не заменена.':'Файл не прошёл проверку или не поддерживается. Карьера не заменена.';
 input.value='';
}
root.addEventListener('change',e=>{if(e.target.id==='city-scout-role'&&tab==='career'&&!MatchSave.read(s)&&['GK','DF','MF','FW'].includes(e.target.value)){cityScoutRole=e.target.value;cityScoutExpanded=true;render();$('#city-scout-role')?.focus({preventScroll:true});return;}if(e.target.id==='market-position'&&tab==='market'&&Object.hasOwn(positionNames,e.target.value)){marketRole=e.target.value;render();$('#market-position')?.focus({preventScroll:true});return;}if(e.target.id==='city-destination'&&tab==='city'&&Object.hasOwn(pins,e.target.value)){act('map:'+e.target.value);$('#city-destination')?.focus({preventScroll:true});return;}if(e.target.id==='report-filter'&&tab==='reports'&&(e.target.value==='all'||Object.hasOwn(reportKinds,e.target.value))){reportFilter=e.target.value;render();$('#report-filter')?.focus({preventScroll:true});return;}if(e.target.id==='exercise'){pickExercise(e.target.value);return;}if(e.target.id==='career-reset-accept'&&tab==='settings'&&resetIntent){const button=root.querySelector('[data-action="confirmReset"]');if(button)button.disabled=!e.target.checked;return;}if(e.target.id==='career-inspect-file'&&tab==='settings'){inspectCareerFile(e.target);return;}if(e.target.id==='ability-hero'&&tab==='abilities'){const q=Squad.known(s,e.target.value);if(q){s.selected=q.id;lineSlot=null;save();render();root.querySelector('#ability-hero')?.focus();}return}if(e.target.id==='game-music'&&tab==='settings'){if(Presentation.setting(s,'music',Number(e.target.value))){save();syncMusic(true);}return}if(e.target.id==='practice-tempo'&&tab==='settings'){if(Presentation.setting(s,'practiceTempo',Number(e.target.value)))save();return}if(e.target.id==='game-volume'&&tab==='settings'){if(Presentation.setting(s,'volume',Number(e.target.value))){save();const p=root.querySelector('[data-action="soundPreview"]');if(p)p.disabled=!Presentation.read(s).volume;}return}if(e.target.id==='trainee'){routeTo=null;s.selected=e.target.value;save();render()}else if(e.target.id==='team-plan-day'){teamDay=Number(e.target.value);teamPlanMode=null;teamPlanResult='';render();root.querySelector('#team-plan-day')?.focus();}else if(e.target.matches('[data-plan-slot]')){const slot=Number(e.target.dataset.planSlot);if(TrainingPlan.edit(s,psel().id,slot,e.target.value)){save();render();root.querySelector('[data-plan-slot="'+slot+'"]')?.focus({preventScroll:true})}}});
root.addEventListener('pointerdown',e=>{if(d?.k==='keeper'&&!d.done&&!d.lock&&e.target.matches?.('.keeper-board')){
 d.saveGesture={id:e.pointerId,x:e.clientX,y:e.clientY,width:e.target.getBoundingClientRect().width};
 try{e.target.setPointerCapture(e.pointerId)}catch{} return;
 }
 const strength=e.target.closest('[data-strength]');
 if(strength&&d?.k==='strengthlab'){
  if(StrengthDrill.begin(d.game,performance.now())){d.pointer=e.pointerId;try{strength.setPointerCapture(e.pointerId)}catch(_){}}
  e.preventDefault();return;
 }
 const b=e.target.closest('[data-charge]');if(b){try{b.setPointerCapture(e.pointerId)}catch(_){}if(d?.k==='aim'&&!d.done&&!d.lock){d.held=true;d.charged=performance.now();e.preventDefault()}return}
if(e.target.id==='drill'&&d?.k==='aim'&&!d.done){const r=e.target.getBoundingClientRect();d.aim=F.clamp((e.clientX-r.left)*600/r.width,42,558)}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
 if(d?.k==='keeper'&&d.saveGesture?.id===e.pointerId){
  const q=d.saveGesture;d.saveGesture=null;
  if(event==='pointerup'){
   const lane=ReflexKeeper.gesture(e.clientX-q.x,e.clientY-q.y,q.width);
   if(lane!==null)act('lane:'+lane);
  }
  return;
 }
 if(d?.k==='strengthlab'&&d.pointer===e.pointerId){
  if(event==='pointerup')strengthEnd();else{StrengthDrill.cancel(d.game);d.pointer=null;}
  return;
 }
 if(e.target.closest('[data-charge]')){if(event==='pointerup')finishAim();else if(d)d.held=false}});
function openingActionKey(e){
 if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||tab!=='career'||
    openingPlaying||openingReturnFeedback||MatchSave.read(s)||Story.roadStage(s)!=='first-ball'||
    !/^[123]$/.test(e.key)||!e.target.closest?.('.story-opening :is(#opening-title,.home-touch-actions button,.opening-return-controls button)'))return;
 const actions=openingStep===0?['homeTouch:left','homeTouch:middle','homeTouch:right']:
   openingStep===1?['openingBallReturn:partner','openingBallReturn:line']:[];
 const action=actions[Number(e.key)-1];
 const el=action&&root.querySelector('button[data-action="'+action+'"]');
 if(!el||el.disabled||openingStep===1&&root.querySelector('[data-opening-handoff="incoming"]'))return;
 e.preventDefault();act(action);
}
root.addEventListener('keydown',openingActionKey);
function yardDrillKey(e){
 if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||tab!=='career'||d||
    Story.roadStage(s)!=='solo'||Story.yardBallReceipt(s)||MatchSave.read(s)||
    !e.target.closest?.('.yard-drill:not(.yard-invitation) :is(.yard-drill-controls,.yard-goal-hotspots) button'))return;
 const lane=/^[123]$/.test(e.key)?['left','middle','right'][Number(e.key)-1]:null;
 if(!lane&&!(e.key==='Escape'&&roadAim))return;
 e.preventDefault();act(lane?'roadAim:'+lane:'roadAimBack');
}
root.addEventListener('keydown',yardDrillKey);
function yardPairKey(e){
 if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||tab!=='career'||d||
    Story.roadStage(s)!=='pair'||MatchSave.read(s)||!/^[123]$/.test(e.key)||
    !e.target.closest?.('.yard-pair :is(#yard-title,.yard-pair-options button)'))return;
 const control=root.querySelector('.yard-pair-options button[data-pair-cue="'+e.key+'"]');
 if(!control||control.disabled)return;
 e.preventDefault();control.focus({preventScroll:true});
}
root.addEventListener('keydown',yardPairKey);
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.target.matches('select,input,textarea,[contenteditable="true"]')||!d||d.done||d.interrupted||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
if(d.k==='penlab'){
 if(root.contains(e.target)&&!d.game.log[d.game.i]&&['1','2','3'].includes(k)){e.preventDefault();act('penLane:'+(+k-1));}
 return;
}
if(d.k==='catchlab'){
 if(root.contains(e.target)&&d.started!==null&&!d.game.log[d.game.i]&&['1','2','3','arrowdown','arrowup'].includes(k)){
  e.preventDefault();act(['1','2','3'].includes(k)?'catchLane:'+(+k-1):'catchHeight:'+(k==='arrowup'?1:0));
 }
 return;
}
if(d.k==='pacelab'&&d.started!==null&&/^[123]$/.test(k)){e.preventDefault();act('pacePick:'+(Number(k)-1));return;}
if(d.k==='strengthlab'){if(k===' '&&e.target.matches('[data-strength]')){e.preventDefault();StrengthDrill.begin(d.game,performance.now());}return;}
if(d.k==='sprintlab'){if(root.contains(e.target)&&d.game.launch!==null&&!d.game.log[d.game.i]&&['arrowleft','arrowright'].includes(k)){e.preventDefault();act('sprintStep:'+(k==='arrowright'?1:0));}return;}
if(Object.hasOwn(drillTexts,d.k)&&(d.started===null||!root.contains(e.target)))return;
if(d.k==='keeper'&&['arrowleft','arrowup','arrowdown','arrowright'].includes(k)){e.preventDefault();act('lane:'+(k==='arrowleft'?0:k==='arrowright'?2:1));return;}
if(d.k==='dribble'&&['arrowleft','arrowright','a','d','ф','в'].includes(k)){e.preventDefault();act('lane:'+F.clamp(d.lane+(['arrowleft','a','ф'].includes(k)?-1:1),0,2));return;}
if(d.k==='rhythm')return;if(d.game)return;if(d.k==='signal'){if(k===' '&&d.started!==null){e.preventDefault();act('signalHit')}return;}
if(k===' ')e.preventDefault();if(d.k==='aim'){if(k==='arrowleft'||k==='arrowright'){e.preventDefault();d.aim=F.clamp(d.aim+(k==='arrowleft'?-22:22),42,558)}if(k===' '&&!d.lock&&!d.held){d.held=true;d.charged=performance.now()}}else{if(k==='1'||k==='2'||k==='3')act('lane:'+(+k-1));if(k===' ')act('strike')}});
document.addEventListener('keyup',e=>{if(e.key===' '&&d?.k==='aim')finishAim();if(e.key===' '&&d?.k==='strengthlab'&&e.target.matches('[data-strength]')){e.preventDefault();strengthEnd();}});addEventListener('blur',()=>{if(d)d.held=false;if(d?.k==='strengthlab')interruptTraining(true);});
function interruptTraining(orientation=false){
 if(!d||d.done||d.interrupted)return;
 if(d.k==='strengthlab'){
  if(!StrengthDrill.cancel(d.game))return;
  d.pointer=null;renderStrength();const cue=$('#strength-cue');if(cue)cue.textContent='Удержание отменено. Повтори попытку.';
  return;
 }
 if(orientation||!(['pacelab','sprintlab','rhythm','signal','powerlab','catchlab','penlab'].includes(d.k)||Object.hasOwn(drillTexts,d.k))||d.started===null||d.game?.log?.[d.game.i])return;
 d.held=false;
 d.interrupted=true;
 root.innerHTML='<section class="training panel"><h1>Тренировка прервана</h1><p role="status">Страница была скрыта. Время упражнения больше не идёт, энергия не потрачена.</p><div class="row">'+btn('restartInterrupted','Начать попытку заново','primary')+btn('closeDrill',d.cityCoach?'К зачёту Алекса':'В академию','quiet')+'</div></section>';
 if(!document.hidden)root.querySelector('[data-action="restartInterrupted"]')?.focus({preventScroll:true});
}
document.addEventListener('visibilitychange',()=>{
 syncMusic();TurnView.syncAmbient();
 if(document.hidden){stopYardShot();YardPrologue.pauseOpeningPass?.(root.querySelector('[data-opening-pass]'));const wasOpening=openingPlaying;stopOpening();if(wasOpening&&tab==='career'&&Story.roadStage(s)==='first-ball')showOpening(false,true);Presentation.stopWeather();interruptTraining();}
 else if(d?.interrupted)root.querySelector('[data-action="restartInterrupted"]')?.focus({preventScroll:true});
 else if(tab==='career'&&openingStep===1&&root.querySelector('[data-opening-in-flight]')&&!openingReturnFeedback)showOpening(false,true);
});
addEventListener('orientationchange',()=>interruptTraining(true));
function frame(now){if(d?.interrupted){requestAnimationFrame(frame);return;}if(d?.k==='strengthlab')strengthFrame(now);else if(d?.k==='pacelab')paceFrame(now);else if(d?.k==='sprintlab')sprintFrame(now);else if(d?.k==='powerlab')powerFrame(now);else if(d?.k==='catchlab')catchFrame(now);else if(d?.k==='rhythm')rhythmTick(now);else if(d?.k==='signal')signalTick(now);else if(d?.k==='penlab')penFrame(now);else if(d)drawDrill(now);requestAnimationFrame(frame)}
if(typeof navigator!=='undefined')navigator.serviceWorker?.addEventListener('controllerchange',()=>refreshOfflineStatus());
Squad.ensure(s);League.ensure(s);save();render();
if(cityAttackPreview){const f=League.next(s);if(f?.key==='L1-R1')start(false,f);}
requestAnimationFrame(frame);
