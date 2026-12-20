(function(root,factory){const c=factory(typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.PairDrill=c})(globalThis,F=>{
 const scenes=[
  {name:'Стенка у бровки',lane:'назад под стенку',cue:1},
  {name:'Выход из-под прессинга',lane:'в свободную зону справа',cue:2},
  {name:'Пас на ход',lane:'за спину защитнику',cue:1},
  {name:'Смена направления',lane:'на противоположный фланг',cue:2},
  {name:'Связка перед штрафной',lane:'между защитниками',cue:1}
 ];
 const tactical=Object.freeze({
  possession:{label:'Короткий выход из-под прессинга',roles:['MF','MF'],scenes:[
   {name:'Опора под мячом',lane:'в ноги ближнему',cue:1},{name:'Сброс в одно касание',lane:'под обратный пас',cue:2},
   {name:'Треугольник в центре',lane:'через короткую линию',cue:1},{name:'Возврат под давлением',lane:'в шаг партнёру',cue:2},
   {name:'Выход через опорного',lane:'в открытый коридор в центре',cue:1}]},
  wide:{label:'Рывок и подача с фланга',roles:['MF','FW'],scenes:[
   {name:'Разгон у бровки',lane:'на открытый фланг',cue:1},{name:'Подача на ближнюю',lane:'к ближней штанге',cue:2},
   {name:'Закрыт низ, открыт верх',lane:'над защитником',cue:1},{name:'Дальний угол',lane:'в зону дальней штанги',cue:2},
   {name:'Смена фланга',lane:'под рывок к дальней бровке',cue:1}]},
  counter:{label:'Первый пас на контратаке',roles:['MF','FW'],scenes:[
   {name:'Выход сразу после отбора',lane:'на ход форварду',cue:1},{name:'Рывок за защитником',lane:'за спину крайнему',cue:2},
   {name:'Пас между линиями',lane:'в разрез',cue:1},{name:'Свободный дальний край',lane:'на противоположный фланг',cue:2},
   {name:'Второй темп',lane:'в штрафную на ускорение',cue:1}]}
 });
 function tacticalPair(s,slots,kickoff=null){
  const style=s.playStyle,plan=Object.hasOwn(tactical,style)?tactical[style]:null;
  if(!plan||!Array.isArray(slots))return null;
  const ordered=slots.filter(x=>x?.p);
  for(const a of ordered)if(a.role===plan.roles[0]&&a.p.role===a.role)
   for(const b of ordered)if(b.id!==a.id&&b.role===plan.roles[1]&&b.p.role===b.role&&offer(s,a.id,b.id,kickoff).reason==='ready')
    return {style,label:plan.label,id:a.id,other:b.id};
  return null;
 }
 const levels=Object.freeze({easy:'Легко',normal:'Обычно',hard:'Сложно'});
 function create(seed,practice=false,level='normal',style=null){
  if(!Object.hasOwn(levels,level))level='normal';
  seed=seed>>>0;
  const drill=Object.hasOwn(tactical,style)?tactical[style]:null,rows=drill?.scenes??scenes,n=seed%rows.length;return {seed,level,practice,index:0,beat:0,score:[],...(drill?{style,label:drill.label}:{}),sequence:rows.slice(n).concat(rows.slice(0,n)).slice(0,practice?1:5)};
 }
 function current(g){
  const q=g.sequence[g.index];
  if(!q)return;
  const cue=g.level==='hard'?q.cue+1:g.level==='easy'?1:q.cue;
  return {...q,cue,open:g.beat===cue,past:g.beat>cue,feint:g.level==='hard'&&g.beat===cue-1,
   swapped:g.level==='hard'?(g.index+g.seed)%2===1:g.index%2===1};
 }
 function fieldFrame(g){
  const q=current(g);if(!q)return null;
  const direction=q.swapped?-1:1,mirror=x=>direction>0?x:320-x;
  const long=g.style==='counter',wide=g.style==='wide',lane=g.index%2===0?34:143;
  const start={x:mirror(47),y:wide?(lane===34?143:34):94},closed={x:mirror(long?142:127),y:95};
  const target=q.open?{x:mirror(long?260:205),y:lane}:q.past?{x:mirror(long?265:213),y:lane}:{x:mirror(long?182:156),y:q.feint?lane:89};
  const from=q.open||q.past?closed:target,defender={x:mirror(q.open?(long?157:124):Math.round((47+(direction<0?320-target.x:target.x))/2)),y:q.open||q.past?91:92};
  const shot=g.score[g.index];
  const ball=shot===1?target:shot===0?q.open?{x:mirror(279),y:151}:defender:start;
  return {start,target,from,defender,ball,shot,open:q.open};
 }
 function choose(g,choice){
  const q=current(g);if(!q||g.score[g.index]!==undefined||!['wait','pass','wide'].includes(choice))return false;
  if(choice==='wait'&&!q.past){g.beat++;return true;}
  g.score[g.index]=choice==='pass'&&q.open?1:0;return true;
 }
 function next(g){if(g.score[g.index]===undefined)return false;g.index++;g.beat=0;return true;}
 function result(g){return g.index===g.sequence.length?g.score.reduce((a,b)=>a+b,0):null;}
 const roster=s=>[...s.p,...(s.reserve??[])];
 function available(s,id,other){
  const a=roster(s).find(p=>p.id===id),b=roster(s).find(p=>p.id===other);
  const spent=s.pairPractice?.day===s.day?s.pairPractice.ids:[];
  return a&&b&&a!==b&&[a,b].every(p=>p.role!=='GK'&&p.energy>=8&&!F.inRehab(p,s.day)&&!spent.includes(p.id)&&!(s.trainingPlan?.[p.id]?.week===Math.floor((s.day-1)/7)&&s.trainingPlan[p.id].days[(s.day-1)%7]?.mode==='rest'))?{a,b}:null;
 }
 function offer(s,id,other,kickoff=null){
  if(!available(s,id,other))return {reason:'unavailable'};
  const start=Math.max(F.cityMinute(s,id),F.cityMinute(s,other));
  for(const player of [id,other]){
   const slot=F.timedTrainingOffer(s,player,kickoff,start);
   if(slot.reason!=='ready')return {reason:slot.reason,player};
  }
  return {reason:'ready',start,end:start+60};
 }
 const tacticalMove={wide:'cross',possession:'pass',counter:'through'};
 function followup(s,report){
  if(report?.kind!=='league'||!Array.isArray(report.turns))return 0;
  let found=0;
  for(const [style,move] of Object.entries(tacticalMove)){
   const r=s.tacticalPairTraining?.[style];
   if(!r||r.match||report.day<r.day||r.afterMatch===report.id)continue;
   const action=report.turns.find(x=>x.completedPass?.style===style&&x.completedPass?.move===move&&
    ((x.actorId===r.id&&x.completedPass.to===r.other)||(x.actorId===r.other&&x.completedPass.to===r.id))&&
    Number.isSafeInteger(x.minute)&&x.minute>=0);
   if(action){r.match={id:report.id,minute:action.minute,day:report.day};found++;}
  }
  return found;
 }
 function latestTraining(s,style){
  const r=Object.hasOwn(tactical,style)?s.tacticalPairTraining?.[style]:null;
  return r&&Number.isSafeInteger(r.day)&&r.day<=s.day&&[4,5].includes(r.hit)&&typeof r.id==='string'&&typeof r.other==='string'&&r.id!==r.other?r:null;
 }
 const recordKey=(id,other,g)=>F.pairKey(id,other)+':'+g.level+(Object.hasOwn(tactical,g.style)?':'+g.style:'');
 function settle(s,g,id,other,kickoff=null){
  const hit=result(g),slot=offer(s,id,other,kickoff),pair=available(s,id,other);
  if(g.practice||hit===null||!pair||slot.reason!=='ready')return null;
  const {a,b}=pair,key=F.pairKey(id,other);
  s.pairPractice=s.pairPractice?.day===s.day?s.pairPractice:{day:s.day,ids:[]};
  s.pairPractice.ids.push(id,other);a.energy-=8;b.energy-=8;
  s.pairRecords??={};const rk=recordKey(id,other,g); s.pairRecords[rk]=Math.max(s.pairRecords[rk]??0,hit);
  s.links??={};const old=s.links[key]??0,now=Math.min(6,old+(hit>=4?1:0));s.links[key]=now;
  if(hit>=4&&Object.hasOwn(tactical,g.style)&&s.playStyle===g.style){
   s.tacticalPairTraining??={};
   if(!s.tacticalPairTraining[g.style]?.match)s.tacticalPairTraining[g.style]={id,other,day:s.day,hit,afterMatch:s.league?.results?.at(-1)?.matchId??null};
  }
  F.log(s,'Сыгранность пары · '+a.name+' и '+b.name+' · '+hit+'/5');
  const {start,end}=slot;
  for(const player of [id,other])F.recordTrainingSlot(s,player,{key:'duo',gain:now-old,start,end});
  return {hit,old,now,start,end};
 }
 return {levels,tacticalPair,latestTraining,followup,recordKey,create,current,fieldFrame,choose,next,result,available,offer,settle};
});
