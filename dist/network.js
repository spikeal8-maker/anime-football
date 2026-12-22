(function(root,factory){const c=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.Squad:require('./squad'));if(typeof module!=='undefined')module.exports=c;else root.ClubNetwork=c})(globalThis,(F,Squad)=>{
 const offers=Object.freeze({
  harbor:Object.freeze({name:'Луз Норте',place:'Португалия · Сетубал',pitch:'Неровный натуральный газон',coach:'Томаш Феррейра',price:2400,budget:460,wage:78,level:'Региональная лига',rating:67}),
  cedar:Object.freeze({name:'Сидар Киото',place:'Япония · Киото',pitch:'Искусственное поле академии',coach:'Наоки Сато',price:3200,budget:620,wage:102,level:'Региональная лига',rating:72})
 });
 const startingAge=[29,24,34,25,22,32,23,26,21,30,19,23,25];
 function age(x,i){return Number.isSafeInteger(x?.age)&&x.age>=16&&x.age<=42?x.age:(startingAge[i]??24);}
 const roles=['ВР','ЗЩ','ЗЩ','ЗЩ','ЗЩ','ПЗ','ПЗ','ПЗ','НП','НП','НП','ЗЩ','НП'];
 const names=[
  ['Мигел Нето','Руй Силва','Жозе Лима','Педру Валь','Васку Риу','Элдер Мело','Тиагу Серра','Мариу Форте','Жил Лоуро','Бруну Вила','Дуарте Нову','Фабиу Пена','Жорже Оливейра'],
  ['Кэн Сибата','Такэ Ито','Юто Хаякава','Рэн Усами','Сора Ясуда','Рё Кидо','Таро Имаи','Рику Хонда','Сэй Като','Рёта Киду','Хару Симидзу','Тома Уэда','Ю Хара']
 ];
 const opponents=[['Садо','Монтедор','Кошта Лима'],['Нара','Кобэ Восток','Удзи']];
 const upper=[
  [['Эштрела Юг','Рибейра','Вила Верде'],['Лузитания','Порт Синеш','Торреш']],
  [['Сига','Хиго','Нанива'],['Сакура Токио','Рю Нагоя','Хоккайдо Старс']]
 ];
 const levels=['Региональная лига','Межрегиональная лига','Национальная лига'];
 const leagueIndex=id=>id==='harbor'?0:1;
 const listFor=(id,lvl)=>lvl===0?opponents[leagueIndex(id)]:upper[leagueIndex(id)][lvl-1];
 const level=c=>Number.isInteger(c.level)&&levels[c.level]?c.level:0;
 const season=c=>Number.isSafeInteger(c.season)&&c.season>0?c.season:1;
 const wages=c=>offers[c.id].wage+8*level(c);
 function calendar(id,n,lvl,day){
  const list=listFor(id,lvl);
  return [...list,...list].map((_,i)=>({key:id+'-'+n+'-'+(i+1),round:i+1,op:list[(i+n-1)%3],home:(i+n)%2===1,day:day+1+i*3}));
 }
 const plans=Object.freeze({balanced:'Сбалансированно',attack:'Играть на атаку',caution:'Беречь преимущество'});
 const number=n=>Number.isSafeInteger(n)&&n>=0;
 function isTitle(r){return r?.won===true&&number(r.season)&&r.season>=2&&r.key==='W'+r.season+'-final'&&typeof r.id==='string'&&r.id.length>0&&
  Array.isArray(r.score)&&r.score.length===2&&r.score.every(number)&&
  (r.score[0]>r.score[1]||r.score[0]===r.score[1]&&Array.isArray(r.penalties)&&r.penalties.length===2&&r.penalties.every(number)&&r.penalties[0]>r.penalties[1]);}
 function gate(s){return Array.isArray(s.worldFinals)&&s.worldFinals.some(isTitle);}
 function openingRoster(id){
  const x=offers[id];
  return names[leagueIndex(id)].map((name,i)=>({id:id+'-'+(i+1),name,role:roles[i],age:startingAge[i],rating:x.rating+(i*3%7)-i%2}));
 }
 const primaryReserve=450;
 function purchasePath(s){
  const minimum=Math.min(...Object.values(offers).map(x=>x.price))+primaryReserve;
  return {owned:!!state(s),qualified:gate(s),minimum,reserve:primaryReserve,
          shortfall:number(s.coins)?Math.max(0,minimum-s.coins):null};
 }
 function worldClubOpportunity(s,id){
  if(typeof id!=='string'||!id||!Array.isArray(s.worldFinals)||!s.worldFinals.some(r=>r.id===id&&isTitle(r)))return null;
  const path=purchasePath(s);return path.owned?null:path;
 }
 function quote(s,id){
  if(s.clubNetwork||!gate(s)||!Object.hasOwn(offers,id))return null;
  const x=offers[id],reserve=primaryReserve,valid=number(s.coins),after=valid?s.coins-x.price:null,players=openingRoster(id);
  const roster=['ВР','ЗЩ','ПЗ','НП'].map(role=>{const group=players.filter(p=>p.role===role);
   return {role,count:group.length,rating:Math.round(group.reduce((sum,p)=>sum+p.rating,0)/group.length)};});
  const rosterRating=Math.round(players.reduce((sum,p)=>sum+p.rating,0)/players.length);
  const first=Number.isSafeInteger(s.day)&&s.day>=1?calendar(id,1,0,s.day)[0]:null;
  return {...x,id,reserve,roster,rosterRating,first,after:after!==null&&after>=0?after:null,
   shortfall:valid?Math.max(0,x.price+reserve-s.coins):null,openingRounds:Math.floor(x.budget/x.wage),
   available:valid&&after>=reserve};
 }
 function acquire(s,id){
  const q=quote(s,id);if(!q?.available||!number(s.day)||s.day<1||s.pendingMatch)return false;
  const players=openingRoster(id);
  const purchase={day:s.day,before:s.coins,after:q.after,price:q.price,openingBudget:q.budget};
  const next={version:1,id,season:1,level:0,budget:q.budget,players,lineup:players.slice(0,11).map(x=>x.id),schedule:calendar(id,1,0,s.day),results:[],plan:'balanced',purchase};
  if(F.postCoins(s,-q.price,'Покупка клуба «'+q.name+'»','career')!==-q.price)return false;
  s.clubNetwork=next;F.log(s,'Клуб «'+q.name+'» теперь под твоим управлением.');return true;
 }
 function state(s){const c=s.clubNetwork;return c?.version===1&&Object.hasOwn(offers,c.id)?c:null;}
 function saleQuote(s){
  const c=state(s),r=verdict(s);
  if(!c||!r||s.pendingMatch||!number(s.day)||!number(c.budget)||!number(s.coins)||s.day<c.results.at(-1).day)return null;
  const price=Math.floor(offers[c.id].price*.70),after=s.coins+price;
  if(!number(after))return null;
  return {id:c.id,name:offers[c.id].name,season:r.season,division:levels[r.from],rank:r.rank,points:r.pts,price,
   from:s.coins,after,clubBudget:c.budget,loan:c.loan?.profile?.name??null};
 }
 function sellClub(s,expected){
  const c=state(s),q=saleQuote(s);
  if(!q||!expected||['id','season','price','from','clubBudget'].some(k=>q[k]!==expected[k]))return false;
  const rounds=roundEntries(c),summary=seasonBudget(c);
  if(!rounds||!summary||!returnLoan(s,c))return false;
  if(F.postCoins(s,q.price,'Продажа клуба «'+q.name+'»','career')!==q.price)return false;
  const entry={...q,day:s.day,rounds,finance:summary};
  s.soldClubs=[entry,...(Array.isArray(s.soldClubs)?s.soldClubs:[])].slice(0,12);
  delete s.clubNetwork;return entry;
 }
 function soldClubs(s){
  return (Array.isArray(s.soldClubs)?s.soldClubs:[]).filter(x=>Object.hasOwn(offers,x?.id??'')&&
   number(x.season)&&x.season>0&&number(x.day)&&number(x.price)&&x.price===Math.floor(offers[x.id].price*.70)&&
   number(x.from)&&number(x.after)&&x.from+x.price===x.after&&number(x.rank)&&x.rank>=1&&x.rank<=4&&number(x.points)&&number(x.clubBudget));
 }
 function purchaseReceipt(s){
  const c=state(s);if(!c)return null;
  const offer=offers[c.id],valid=r=>r&&[r.day,r.before,r.after,r.price,r.openingBudget].every(number)&&
   r.day>=1&&r.day<=s.day&&r.before-r.after===r.price&&r.price===offer.price&&r.after>=primaryReserve&&r.openingBudget===offer.budget;
  if(c.purchase!==undefined)return valid(c.purchase)?{...c.purchase}:null;
  const ledger=F.coinLedger(s).filter(x=>x?.kind==='career'&&x.label==='Покупка клуба «'+offer.name+'»'&&x.delta===-offer.price);
  if(ledger.length!==1)return null;
  const {day,before,after}=ledger[0],row={day,before,after,price:offer.price,openingBudget:offer.budget};
  return valid(row)?row:null;
 }
 function selectPlan(s,p){const c=state(s);if(!c||s.pendingMatch||!Object.hasOwn(plans,p))return false;c.plan=p;return true;}
 function swap(s,from,to){
  const c=state(s);if(!c||s.pendingMatch)return false;
  const i=c.lineup.indexOf(from),a=c.players.find(x=>x.id===from),b=c.players.find(x=>x.id===to);
  if(i<0||!a||!b||b.loan&&s.day<c.loan?.availableFrom||a.role!==b.role||c.lineup.includes(to))return false;c.lineup[i]=to;return true;
 }
 function next(s){const c=state(s);return c?.schedule?.[c.results.length]??null;}
 function prng(key){
  let seed=2166136261;for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 }
 function standings(s){
  const c=state(s);if(!c)return [];
  const labels=[offers[c.id].name,...listFor(c.id,level(c))],table=labels.map((name,i)=>({name,own:i===0,played:0,pts:0,gf:0,ga:0}));
  function score(a,b,x,y){
   for(const [t,h,k] of [[a,x,y],[b,y,x]]){t.played++;t.gf+=h;t.ga+=k;t.pts+=h>k?3:h===k?1:0;}
  }
  for(const [i,r] of c.results.entries()){
   const f=c.schedule[i];if(!f||r.key!==f.key)continue;
   const o=table.find(x=>x.name===f.op);if(!o||!Array.isArray(r.score)||r.score.length!==2||!r.score.every(number))continue;
   score(table[0],o,...r.score);
   const other=table.filter(t=>!t.own&&t!==o),rand=prng(f.key+':other');
   score(...other,Math.floor(rand()*4),Math.floor(rand()*4));
  }
  return table.sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name,'ru'));
 }
 function seasonObjective(s){
  const c=state(s);if(!c)return null;
  const rows=standings(s),index=rows.findIndex(x=>x.own);if(index<0)return null;
  const own=rows[index],current=level(c),max=levels.length-1;
  return {played:own.played,rank:own.played?index+1:null,points:own.pts,
   remaining:Math.max(0,c.schedule.length-own.played),
   top:current<max?levels[current+1]:null,bottom:current>0?levels[current-1]:null};
 }
 function verdict(s){
  const c=state(s);if(!c||c.schedule?.length!==6||c.results?.length!==6)return null;
  const t=standings(s),rank=t.findIndex(x=>x.own)+1,a=t[rank-1];if(!a||t.some(x=>x.played!==6))return null;
  const from=level(c),to=rank===1?Math.min(from+1,levels.length-1):rank===4?Math.max(0,from-1):from;
  return {season:season(c),rank,pts:a.pts,from,to,budget:c.budget};
 }
 function finalRoundProjection(s,key,score){
  const c=state(s),f=next(s);
  if(!c||c.schedule.length!==6||c.results.length!==5||f?.round!==6||f.key!==key||
     !Array.isArray(score)||score.length!==2||!score.every(n=>number(n)&&n<=99))return null;
  const candidate={...s,clubNetwork:{...c,results:[...c.results,{key,score}]}},r=verdict(candidate);
  if(!r)return null;
  const outcome=r.to>r.from?'promotion':r.to<r.from?'relegation':r.rank===1?'title':'stay';
  return {score:[...score],rank:r.rank,points:r.pts,outcome,league:levels[r.to]};
 }
 const rolesRu={GK:'ВР',DF:'ЗЩ',MF:'ПЗ',FW:'НП'};
 function loanOptions(s){
  const c=state(s);if(!c||c.loan||s.pendingMatch||!next(s))return [];
  Squad.ensure(s);const slots=Squad.sheet(s),pool=Squad.pool(s);
  const recalled=c.loanRecalls?.season===season(c)&&Array.isArray(c.loanRecalls.ids)?c.loanRecalls.ids:[];
  return s.reserve.filter(p=>!p.cityTrialLoan&&!recalled.includes(p.id)&&Object.hasOwn(rolesRu,p.role)&&!slots.includes(p.id)&&!F.inRehab(p,s.day)&&!Squad.suspension(s,p.id)&&
   p.networkPlayedDay!==s.day&&pool.filter(x=>x.role===p.role).length>Math.max(...Object.values(Squad.form).map(f=>f.slots.filter(y=>y.role===p.role).length))&&
   !c.players.some(x=>x.id===p.id));
 }
 const loanGrowthStarts=3,loanSkill={GK:'save',DF:'tackle',MF:'pass',FW:'shot'};
 const loanCanGrow=p=>{const value=p?.skills?.[loanSkill[p.role]];return Number.isFinite(value)&&value>=0&&value<100;};
 function loanGrowthWindow(c,starts){
  const remaining=c.schedule.length-c.results.length,needed=Math.max(0,loanGrowthStarts-starts);
  return {starts,remaining,needed,possible:remaining>=needed};
 }
 function loanProgress(s){
  const c=state(s),id=c?.loan?.profile?.id;
  if(!id||!Array.isArray(c.schedule)||!Array.isArray(c.results))return null;
  const starts=c.results.filter(r=>r.starters?.includes(id)).length;
  return {...loanGrowthWindow(c,starts),inLineup:c.lineup.includes(id),...(!loanCanGrow(c.loan.profile)?{atCap:true}:{})};
 }
 function loanPreview(s,id){
  const c=state(s),p=loanOptions(s).find(x=>x.id===id);
  if(!c||!p||!number(s.day)||!number(s.day+1))return null;
  const role=rolesRu[p.role],alternatives=c.lineup.map(id=>c.players.find(x=>x.id===id)).filter(x=>x?.role===role)
   .map(({id,name,rating})=>({id,name,rating}));
  return {id:p.id,name:p.name,role,rating:Math.round(F.profileRating(p)),availableFrom:s.day+1,season:season(c),alternatives,...loanGrowthWindow(c,0),...(!loanCanGrow(p)?{atCap:true}:{})};
 }
 function loanPlayer(s,id){
  const c=state(s),p=loanOptions(s).find(x=>x.id===id);
  if(!c||!p||!number(s.day)||!number(s.day+1))return false;
  const guest={id:p.id,name:p.name,role:rolesRu[p.role],age:p.age,rating:Math.round(F.profileRating(p)),loan:true};
  c.loan={profile:structuredClone(p),availableFrom:s.day+1,season:season(c)};
  c.players.push(guest);s.reserve=s.reserve.filter(x=>x.id!==id);
  for(const key of Object.keys(Squad.form))Squad.sheet(s,key);
  if(s.selected===id)s.selected=s.p[8].id;
  F.log(s,p.name+' в аренде до конца сезона второго клуба.');return true;
 }
 function returnLoan(s,c,early=false){
  const contract=c.loan;if(!contract)return true;
  const p=contract.profile;if(!p?.id||Squad.known(s,p.id)||Squad.pool(s).length>=Squad.limit)return false;
  const guest=c.players.find(x=>x.id===p.id);if(!guest)return false;
  const played=c.results.filter(r=>r.starters?.includes(p.id)),lastAppearance=c.results.filter(r=>r.starters?.includes(p.id)||r.changes?.some(x=>x.inId===p.id)).at(-1),slot=c.lineup.indexOf(p.id);
  if(slot>=0){
   const replacement=c.players.find(x=>x.id!==p.id&&x.role===guest.role&&!c.lineup.includes(x.id));
   if(!replacement)return false;
   c.lineup[slot]=replacement.id;
  }
  const stat=played.length>=loanGrowthStarts&&loanCanGrow(p)?loanSkill[p.role]:null;
  if(stat)p.skills[stat]=F.clamp(p.skills[stat]+1);
  if(lastAppearance)p.networkPlayedDay=lastAppearance.day;
  c.lastLoan={name:p.name,starts:played.length,growth:stat,season:season(c),...(early?{early:true}:{} )};
  s.reserve.push(p);c.players=c.players.filter(x=>x.id!==p.id);delete c.loan;
  return true;
 }
 function recallPreview(s){
  const c=state(s),p=c?.loan?.profile,guest=c?.players?.find(x=>x.id===p?.id);
  if(!c||!p?.id||!guest||s.pendingMatch||!next(s)||!number(s.day)||!number(c.loan.availableFrom)||
     s.day<c.loan.availableFrom||Squad.known(s,p.id)||Squad.pool(s).length>=Squad.limit)return null;
  const replacement=c.lineup.includes(p.id)?c.players.find(x=>x.id!==p.id&&x.role===guest.role&&!c.lineup.includes(x.id)):null;
  if(c.lineup.includes(p.id)&&!replacement)return null;
  const played=c.results.filter(r=>r.starters?.includes(p.id)),last=c.results.filter(r=>r.starters?.includes(p.id)||r.changes?.some(x=>x.inId===p.id)).at(-1);
  return {id:p.id,name:p.name,day:s.day,starts:played.length,growth:played.length>=loanGrowthStarts&&loanCanGrow(p),...(!loanCanGrow(p)?{atCap:true}:{}),
   eligibleDay:last?.day===s.day?s.day+1:s.day,replacement:replacement?.name??null};
 }
 function recallLoan(s,id,day,starts){
  const c=state(s),q=recallPreview(s);
  if(!q||q.id!==id||q.day!==day||q.starts!==starts||!returnLoan(s,c,true))return false;
  const ids=c.loanRecalls?.season===season(c)&&Array.isArray(c.loanRecalls.ids)?c.loanRecalls.ids:[];
  c.loanRecalls={season:season(c),ids:[...new Set([...ids,id])].slice(0,Squad.limit)};
  F.log(s,q.name+' досрочно возвращён в Атлетик Рэй.');
  return true;
 }
 function lineupStatus(s,c){
  if(!Array.isArray(c?.lineup)||!Array.isArray(c.players)||c.lineup.length!==11||new Set(c.lineup).size!==11)return 'invalid';
  const counts={ВР:0,ЗЩ:0,ПЗ:0,НП:0};
  for(const id of c.lineup){
   const p=c.players.find(x=>x.id===id);
   if(!p||!Object.hasOwn(counts,p.role))return 'invalid';
   counts[p.role]++;
  }
  if(counts.ВР!==1||counts.ЗЩ!==4||counts.ПЗ!==3||counts.НП!==3)return 'invalid';
  return c.loan&&c.lineup.includes(c.loan.profile?.id)&&s.day<c.loan.availableFrom?'loan':'ready';
 }
 const lineupReady=(s,c)=>lineupStatus(s,c)==='ready';
 function growthPlan(c,p,i){
  const years=age(p,i)+1,apps=c.results.reduce((sum,r)=>sum+Number(r.starters?.includes(p.id)===true),0);
  const retire=years>=(p.role==='ВР'?37:35);
  const coached=!retire&&c.mentor?.role===p.role&&age(p,i)<=22&&apps>=3;
  const raw=years>=32?-(years>=34?2:1):age(p,i)<=24&&apps>=3?1+Number(coached):0;
  const nextRating=Math.max(50,Math.min(90,p.rating+raw));
  return {id:p.id,name:p.name,years,apps,retire,coached,delta:retire?0:nextRating-p.rating,nextRating};
 }
 function growthPreview(s){
  const c=state(s);if(!c||!verdict(s))return [];
  return c.players.flatMap((p,i)=>p.loan?[]:[growthPlan(c,p,i)]).filter(p=>p.retire||p.delta!==0);
 }
 function mentorOptions(s){
  const c=state(s);if(!c||!rollPlan(s))return [];
  const eligible=new Map();
  for(const p of growthPreview(s).filter(x=>x.retire)){
   const info=c.players.find(x=>x.id===p.id);if(info)eligible.set(p.id,{id:p.id,name:p.name,role:info.role,leaving:true});
  }
  for(const p of (Array.isArray(c.retired)?c.retired:[]).slice(0,16))
   if(typeof p?.id==='string'&&typeof p.name==='string'&&['ВР','ЗЩ','ПЗ','НП'].includes(p.role)&&!eligible.has(p.id))
    eligible.set(p.id,{id:p.id,name:p.name,role:p.role,leaving:false});
  return [...eligible.values()];
 }
 function mentorProjection(s){
  const plan=rollPlan(s),c=state(s);
  if(!plan||!c)return null;
  const succession=successionOptions(s);
  if(c.nextSuccession?.season===plan.r.season&&(!succession?.selected||!succession.affordable))return null;
  const copy=structuredClone({...s,clubNetwork:{...c,archive:[],financeArchive:[]}}),club=copy.clubNetwork;
  if(!returnLoan(copy,club))return null;
  renew(club,plan.nextSeason,succession?.selected);
  const eligible=club.players.filter((p,i)=>age(p,i)<=22&&p.rating<=88).map(p=>({
   id:p.id,name:p.name,role:p.role,starter:club.lineup.includes(p.id)
  }));
  return {season:plan.nextSeason,eligible};
 }
 function selectMentor(s,id){
  const c=state(s),options=mentorOptions(s);
  if(!c||!options.some(x=>x.id===id)||c.nextMentor?.season===season(c)&&c.nextMentor.id===id)return false;
  c.nextMentor={id,season:season(c)};
  return true;
 }
 const successionFee=120;
 const academyRating=(c,n,i)=>Math.min(78,Math.max(58,offers[c.id].rating-4+(n+i)%6));
 function successionOptions(s){
  const c=state(s),plan=rollPlan(s);if(!c||!plan)return null;
  const picks=c.players.flatMap((p,i)=>{
   if(p.loan||!growthPlan(c,p,i).retire)return [];
   const rating=academyRating(c,plan.nextSeason,i);
   return [{id:p.id,name:p.name,role:p.role,youth:rating,senior:rating+4}];
  });
  if(!picks.length)return null;
  const saved=c.nextSuccession,selected=saved?.season===plan.r.season?picks.find(x=>x.id===saved.id)??null:null;
  return {picks,selected,fee:successionFee,after:c.budget-successionFee,reserve:plan.wage,
   affordable:c.budget-successionFee>=plan.wage};
 }
 function pickSuccession(s,id){
  const c=state(s),q=successionOptions(s);if(!c||!q)return false;
  if(id==='academy'){if(!c.nextSuccession)return false;delete c.nextSuccession;return true;}
  if(!q.affordable||q.selected?.id===id||!q.picks.some(x=>x.id===id))return false;
  c.nextSuccession={id,season:season(c)};return true;
 }
 function renew(c,n,successor=null){
  const oldPlayers=c.players,founders=names[leagueIndex(c.id)],selected=new Set(c.lineup),next=[],records=[];
  const now=new Set(oldPlayers.map(x=>x.name)),rosterIds=new Map();
  let mentor=c.mentor??null,receipt=null;
  for(const [i,p] of oldPlayers.entries()){
   const {years,retire,nextRating}=growthPlan(c,p,i);
   if(retire){
    const first=(n*5+i*3)%founders.length,last=(n*7+i)%founders.length;
    let full='';
    for(let k=0;k<founders.length;k++){
     const proposal=founders[(first+k)%founders.length].split(' ')[0]+' '+founders[last].split(' ').at(-1);
     if(!now.has(proposal)){full=proposal;break;}
    }
    full||=founders[first].split(' ')[0]+' Дзюн';
    now.add(full);const id=c.id+'-y'+n+'-'+i;
    const experienced=successor?.id===p.id;
    const entrant={id,name:full,age:experienced?28:18+(i+n)%2,role:p.role,rating:academyRating(c,n,i)+(experienced?4:0),...(experienced?{source:'market'}:{})};
    if(experienced)receipt={season:n,from:p.name,to:full,id,role:p.role,rating:entrant.rating,fee:successionFee};
    const retired={id:p.id,name:p.name,role:p.role,age:years,season:n-1,youth:full,...(experienced?{market:true}:{})};
    records.push(retired);rosterIds.set(p.id,id);next.push(entrant);
    if(!mentor)mentor={name:p.name,role:p.role,since:n};
   }else{
    next.push({...p,age:years,rating:nextRating});
   }
  }
  c.players=next;c.lineup=c.lineup.map(id=>selected.has(id)&&rosterIds.has(id)?rosterIds.get(id):id);
  c.mentor=mentor;
  c.retired=[...records,...(Array.isArray(c.retired)?c.retired:[])].slice(0,32);return receipt;
 }
 function rollPlan(s){
  const c=state(s),r=verdict(s);
  if(!c||!r||s.pendingMatch||!number(s.day)||s.day<c.results.at(-1).day||!number(r.season+1)||!number(s.day+17))return null;
  const nextSeason=r.season+1,schedule=calendar(c.id,nextSeason,r.to,s.day+1);
  return {r,nextSeason,schedule,wage:wages({...c,level:r.to})};
 }
 function rollPreview(s){
  const plan=rollPlan(s);if(!plan)return null;
  const {r,nextSeason,schedule,wage}=plan;
  return {nextSeason,league:levels[r.to],first:schedule[0],budget:r.budget,wage,shortfall:Math.max(0,wage-r.budget)};
 }
 function roundEntries(c){
  const teams=listFor(c.id,level(c)),rounds=c.schedule.map((f,i)=>{
   const r=c.results[i],op=teams.indexOf(f.op);
   if(!r||r.key!==f.key||r.round!==i+1||!number(r.day)||op<0||typeof f.home!=='boolean'||
      !Array.isArray(r.score)||r.score.length!==2||!r.score.every(number)||
      !['simulated','played'].includes(r.mode)||!Object.hasOwn(plans,r.plan))return null;
   return [r.day,op,Number(f.home),...r.score,Number(r.mode==='played'),Object.keys(plans).indexOf(r.plan)];
  });
  return rounds.length===6&&rounds.every(Boolean)?rounds:null;
 }
 function archivedRounds(c,row){
  if(!c||!row||!levels[row.from]||!Array.isArray(row.rounds)||row.rounds.length!==6)return null;
  const teams=listFor(c.id,row.from),tactics=Object.keys(plans);
  const entries=row.rounds.map((r,i)=>{
   if(!Array.isArray(r)||r.length!==7||!r.every(number))return null;
   const [day,op,home,gf,ga,played,plan]=r;
   if(!teams[op]||home>1||played>1||!tactics[plan]||(i>0&&(!Array.isArray(row.rounds[i-1])||day<=row.rounds[i-1][0])))return null;
   return {day,round:i+1,op:teams[op],home:!!home,score:[gf,ga],mode:played?'played':'simulated',plan:tactics[plan]};
  });
  if(!entries.every(Boolean))return null;
  return entries.reduce((pts,{score:[a,b]})=>pts+(a>b?3:a===b?1:0),0)===row.pts?entries:null;
 }
 function roll(s,n){
  const c=state(s),plan=rollPlan(s);if(!plan||n!==plan.r.season)return false;
  const {r,nextSeason,schedule}=plan;
  const candidate=c.nextMentor?.season===n?mentorOptions(s).find(x=>x.id===c.nextMentor.id):null;
  const succession=c.nextSuccession?.season===n?successionOptions(s):null;
  if(c.nextSuccession?.season===n&&(!succession?.selected||!succession.affordable))return false;
  if(!returnLoan(s,c))return false;
  const finances=seasonBudget(c);
  if(finances)c.financeArchive=[{season:n,...finances},...(Array.isArray(c.financeArchive)?c.financeArchive:[]).filter(x=>x.season!==n)].slice(0,12);
  const recruit=renew(c,nextSeason,succession?.selected);
  if(recruit){const before=c.budget;c.budget-=recruit.fee;c.lastSuccession={...recruit,before,after:c.budget};}
  delete c.nextSuccession;
  if(candidate)c.mentor={id:candidate.id,name:candidate.name,role:candidate.role,since:nextSeason};
  delete c.nextMentor;
  const summary=finances?{...r,cash:[finances.before,finances.income,finances.wage,finances.training,...(finances.support?[finances.support]:[])]}:r;
  const rounds=roundEntries(c);
  c.archive=[rounds?{...summary,rounds}:summary,...(Array.isArray(c.archive)?c.archive:[])].slice(0,4096);
  if(Array.isArray(c.archive[8]?.rounds)){const {rounds:expired,...old}=c.archive[8];c.archive[8]=old;}
  if(Array.isArray(c.archive[128]?.cash)){const {cash,...old}=c.archive[128];c.archive[128]=old;}
  c.season=nextSeason;c.level=r.to;
  c.schedule=schedule;c.results=[];delete c.loanRecalls;return true;
 }
 function archiveLookup(c,n){
  if(!Number.isSafeInteger(n)||n<1||n>=season(c)||!Array.isArray(c.archive))return null;
  const row=c.archive.find(x=>x?.season===n);
  if(!row||!Number.isInteger(row.from)||!Number.isInteger(row.to)||!levels[row.from]||!levels[row.to]||
     !Number.isSafeInteger(row.rank)||row.rank<1||row.rank>4||!number(row.pts))return null;
  return row;
 }
 function honours(s){
  const c=state(s);if(!c)return null;
  const closed=verdict(s),rows=new Map(),current=season(c);
  if(closed)rows.set(current,closed);
  for(const row of (Array.isArray(c.archive)?c.archive:[])){
   if(!row||!number(row.season)||row.season<1||row.season>=current||rows.has(row.season)||
      !number(row.from)||!number(row.to)||!levels[row.from]||!levels[row.to]||
      !number(row.rank)||row.rank<1||row.rank>4||!number(row.pts)||row.pts>18)continue;
   const expected=row.rank===1?Math.min(row.from+1,levels.length-1):row.rank===4?Math.max(0,row.from-1):row.from;
   if(row.to!==expected)continue;
   rows.set(row.season,row);
  }
  const played=[...rows.values()];
  const titles=played.filter(x=>x.rank===1&&x.from===levels.length-1);
  const promotions=played.filter(x=>x.to>x.from);
  const latest=xs=>xs.reduce((last,x)=>Math.max(last??0,x.season),null);
  return {seasons:played.length,titles:titles.length,promotions:promotions.length,lastTitle:latest(titles),lastPromotion:latest(promotions),
   partial:played.length!==current-1+(closed?1:0)};
 }
 function archiveBudget(c,row){
  if(!row)return null;
  const old=Array.isArray(c.financeArchive)?c.financeArchive.find(x=>x?.season===row.season):null;
  const cash=Array.isArray(row.cash)&&[4,5].includes(row.cash.length)?row.cash:old?[old.before,old.income,old.wage,old.training??0,old.support??0]:null;
  if(!cash||!cash.every(number)||!number(row.budget))return null;
  const [before,income,wage,training,support=0]=cash,after=before+income+support-wage-training;
  if(!number(after)||after!==row.budget||old&&old.after!==after)return null;
  return {before,income,wage,training,after,...(support?{support}:{})};
 }
 function playerTemperament(c,p){
  if(!c||!p||typeof p.id!=='string')return null;
  if(p.loan&&c.loan?.profile?.id===p.id){const guest=c.loan.profile;return {trait:guest.trait,like:guest.like,dislike:guest.dislike};}
  const pots=c.id==='harbor'?['дождь','солнце','ветер','туман','жара','снег']:['солнце','дождь','туман','снег','ветер','жара'];
  const mark=Array.from(p.id).reduce((n,x)=>(n*33+x.charCodeAt(0))>>>0,0);
  const i=mark%pots.length;
  return {trait:['собранный','выносливый','азартный','спокойный'][mark%4],like:pots[i],dislike:pots[(i+2+(mark%2))%pots.length]};
 }
 const coachWeather=(t,w)=>t?.like===w?2:t?.dislike===w?-2:0;
 function lineupWeatherEffect(s,id){
  const c=state(s),f=fixtureConditions(s),p=c?.players?.find(x=>x.id===id),t=playerTemperament(c,p);
  if(!f||!t)return null;
  const modifier=coachWeather(t,f.weather);
  return {...t,disposition:modifier>0?'preferred':modifier<0?'disliked':'neutral',weather:f.weather,modifier};
 }
 function lineupPreview(s){
  const c=state(s),f=next(s);
  if(!c||c.lineup.length!==11||new Set(c.lineup).size!==11)return [];
  return c.lineup.flatMap((id,i)=>{
   const p=c.players.find(x=>x.id===id),spot=F.startingSpot(i);
   if(!p||!spot)return [];
   const [x,y]=spot;return [{id,number:i+1,x,y,name:p.name,role:p.role,rating:p.rating,loan:!!p.loan,trained:!!(f&&c.training?.fixture===f.key&&c.training.player===id)}];
  });
 }
 const clinicPrice=45;
 function clinicOptions(s){
  const c=state(s),f=next(s);
  if(!c||!f||s.pendingMatch||!number(s.day)||s.day>=f.day||c.training?.fixture===f.key||
     !number(c.budget)||c.budget<clinicPrice+wages(c))return [];
  return c.players.filter((p,i)=>!p.loan&&c.lineup.includes(p.id)&&age(p,i)<=24&&number(p.rating)&&p.rating<90);
 }
 function trainYoung(s,playerId,fixtureKey){
  const c=state(s),f=next(s),player=clinicOptions(s).find(p=>p.id===playerId);
  if(!player||f.key!==fixtureKey)return false;
  player.rating++;c.budget-=clinicPrice;
  c.training={fixture:f.key,player:player.id,name:player.name,rating:player.rating,cost:clinicPrice};
  return true;
 }
 function eligible(s,c,f,key){
  return !!(c&&f&&key===f.key&&s.day>=f.day&&lineupReady(s,c)&&c.results.at(-1)?.day!==s.day&&number(c.budget)&&c.budget>=wages(c));
 }
 function fixtureIncome(c,f,own,theirs){
  return (f.home?150:120)+(own>theirs?90:own===theirs?45:20)+level(c)*15;
 }
 function fixtureBudgetPreview(s){
  const c=state(s),f=next(s);
  if(!c||!f||!number(c.budget)||s.pendingMatch)return null;
  const wage=wages(c),before=c.budget,shortfall=Math.max(0,wage-before);
  const trained=c.training?.fixture===f.key&&c.training.cost===clinicPrice?clinicPrice:0;
  const outcomes=shortfall?[]:[[0,1,'loss'],[0,0,'draw'],[1,0,'win']].map(([own,theirs,id])=>{
   const ingress=fixtureIncome(c,f,own,theirs),after=before+ingress-wage;
   return {id,income:ingress,after};
  });
  return outcomes.some(x=>!number(x.after))?null:{fixture:f.key,before,wage,trained,shortfall,outcomes};
 }
 function planningRunway(s){
  const current=fixtureBudgetPreview(s),c=state(s);
  if(!current||!c)return null;
  const fixtures=c.schedule.slice(c.results.length,c.results.length+3);
  const variant=(cost,scenario)=>{
   let after=current.before-cost,blocked=null;
   const rows=fixtures.map(f=>{
    const before=after;
    if(blocked)return {key:f.key,before:null,after:null};
    if(before<current.wage){blocked=f.key;return {key:f.key,before,after:null,shortfall:current.wage-before};}
    const income=fixtureIncome(c,f,0,scenario==='draw'?0:1);
    after=before+income-current.wage;
    return {key:f.key,before,after,income};
   });
   return {cost,scenario,rows,after:blocked?null:after};
  };
  return {fixtures:fixtures.map(({key,round,day,home,op})=>({key,round,day,home,op})),wage:current.wage,
   base:variant(0,'loss'),draw:variant(0,'draw'),
   clinic:clinicOptions(s).length?variant(clinicPrice,'loss'):null};
 }
 function wageSupportQuote(s){
  const q=fixtureBudgetPreview(s),c=state(s);
  if(!q?.shortfall||!number(s.coins)||c.wageSupport?.fixture===q.fixture)return null;
  return {fixture:q.fixture,amount:q.shortfall,from:s.coins,reserve:primaryReserve,available:s.coins-q.shortfall>=primaryReserve};
 }
 function supportWages(s,key,expected){
  const q=wageSupportQuote(s),c=state(s);
  if(!q?.available||key!==q.fixture||expected!==q.amount)return false;
  if(F.postCoins(s,-q.amount,'Поддержка клуба «'+offers[c.id].name+'» · '+key,'career')!==-q.amount)return false;
  c.budget+=q.amount;c.wageSupport={fixture:key,amount:q.amount};
  return true;
 }
 function settleRound(s,c,f,score,extra={}){
  const [own,theirs]=score,wage=wages(c),income=fixtureIncome(c,f,own,theirs);
  const rem=c.budget+income-wage;if(!number(rem))return null;
  const result={key:f.key,round:f.round,day:s.day,score:[...score],plan:c.plan,starters:[...c.lineup],before:c.budget,income,wage,after:rem,...extra};
  const t=c.training;
  if(t?.fixture===f.key&&t.cost===clinicPrice&&number(t.rating)&&typeof t.name==='string'&&typeof t.player==='string')
   result.clinic={player:t.player,name:t.name,cost:t.cost,rating:t.rating};
  if(c.wageSupport?.fixture===f.key){result.support=c.wageSupport.amount;delete c.wageSupport;}
  c.budget=rem;c.results.push(result);return result;
 }
 function roundBudget(row){
  if(!row||!['before','after','wage','income'].every(k=>number(row[k]))||row.before+row.income-row.wage!==row.after)return null;
  const training=row.clinic?.cost===clinicPrice?clinicPrice:0;
  const support=row.support??0,before=row.before+training-support;
  if(!number(support)||support>row.wage||!number(before))return null;
  return {before,training,income:row.income,wage:row.wage,after:row.after,net:row.after-before,...(support?{support}:{})};
 }
 function seasonBudget(c){
  if(!c?.results?.length)return null;
  const rows=c.results.map(roundBudget);
  if(rows.some((r,i)=>!r||i>0&&r.before!==rows[i-1]?.after))return null;
  const b={before:rows[0].before,training:0,income:0,wage:0,after:rows.at(-1).after};
  for(const r of rows)for(const k of ['training','income','wage'])b[k]+=r[k];
  const support=rows.reduce((sum,x)=>sum+(x.support??0),0);
  return Object.values(b).every(number)&&number(support)?{...b,net:b.after-b.before,...(support?{support}:{})}:null;
 }
 const travelGrounds=Object.freeze({
  harbor:[['port','coastal','atlantic','У берега'],['garden','deep','garden','В низине'],['aurora','ember','mediterranean','Открытая арена']],
  cedar:[['garden','garden','humid','У парка'],['port','port','port','У залива'],['aurora','deep','continental','Высокая площадка']]
 });
 const rivalStyles=Object.freeze({
  harbor:['counter','block','wide'],cedar:['possession','high','center']
 });
 function opponentRead(c,f,base){
  if(!c||f?.round<4||f.round>6)return null;
  const i=f.round-4,previous=c.schedule[i],row=c.results[i];
  if(previous?.op!==f.op||previous.home===f.home||row?.key!==previous.key||row.mode!=='played'||!Array.isArray(row.starters))return null;
  const r=c.reports?.find(x=>x?.id===row.matchId),roster=new Set([...row.starters,...(row.changes??[]).map(x=>x.inId)]);
  if(r?.kind!=='network'||r.networkKey!==row.key||r.opponent!==f.op||r.day!==row.day||r.season!==season(c)||
     r.partial!==false||!Array.isArray(r.turns)||!Array.isArray(r.score)||r.score.length!==2||r.score.some((n,j)=>n!==row.score?.[j]))return null;
  const passes=r.turns.filter(x=>number(x?.event)&&x.event>0&&roster.has(x.actorId)&&roster.has(x.completedPass?.to)&&
   x.actorId!==x.completedPass.to&&['pass','through','cross'].includes(x.completedPass.move));
  const total=passes.length;
  if(total<5||new Set(passes.map(x=>x.event)).size!==total)return null;
  const short=passes.filter(x=>x.completedPass.move==='pass').length,forward=total-short;
  const useShort=short*3>=total*2,useForward=forward*3>=total*2;
  const plan=useShort?'high':useForward?'block':null;
  return plan&&plan!==base?{from:base,plan,kind:useShort?'short':'forward',count:useShort?short:forward,total,matchId:r.id}:null;
 }
 function fixtureConditions(s){
  const c=state(s),f=next(s);
  if(!c||!f)return null;
  const index=listFor(c.id,level(c)).indexOf(f.op),away=travelGrounds[c.id][index]??travelGrounds[c.id][0];
  const base=rivalStyles[c.id][index]??'balance',adjustment=opponentRead(c,f,base);
  const rivalPlan=adjustment?.plan??base;
  const [arena,surface,climate,place]=f.home?(c.id==='harbor'?['garden','garden','garden','Сетубал']:['port','port','port','Киото']):away;
  const venue=f.home?(c.id==='harbor'?'Поле «Луз Норте»':'Поле «Сидар Киото»'):'Поле «'+f.op+'»';
  const weather=F.forecastWeather(f.day,climate);
  return {arena,surface,place,venue,weather,rivalPlan,tip:F.weather[weather].tip,...(adjustment?{adjustment}:{})};
 }
 const matchRoles={'ВР':'GK','ЗЩ':'DF','ПЗ':'MF','НП':'FW'};
 function createMatch(s,key,seed){
  const c=state(s), f=next(s);
  if(s.pendingMatch||!eligible(s,c,f,key)||!number(seed))return null;
  const lineup=c.lineup.map(id=>c.players.find(x=>x.id===id));
  if(lineup.length!==11||lineup.some(x=>!x||!Object.hasOwn(matchRoles,x.role)))return null;
  const ours=lineup.map(x=>[x.id,x.name,age(x,c.players.indexOf(x)),matchRoles[x.role],x.rating,...Object.values(playerTemperament(c,x))]);
  const them=ours.map((x,i)=>['rival-'+c.id+'-'+i,names[1-leagueIndex(c.id)][i],22,x[3],64+level(c)*5+(f.round+i*3)%8,'тактик','ветер','жара']);
  const {arena,surface,place,venue,weather,rivalPlan}=fixtureConditions(s),temp=F.newCareer(ours);
  if(c.loan){const at=temp.p.findIndex(x=>x.id===c.loan.profile.id);
   if(at>=0)temp.p[at]=structuredClone(c.loan.profile);}
  temp.weather=weather;
  temp.nextMatch=(s.nextMatch??0)+1;
  temp.playStyle=c.plan==='attack'?'counter':c.plan==='caution'?'possession':'balanced';
  const m=F.match(temp,[...ours,...them],seed);
  m.homeName=offers[c.id].name;m.opponentName=f.op;m.networkKey=f.key;m.networkClub=c.id;m.networkDay=s.day;
  m.arena=arena;m.surface=surface;m.venue=venue;m.fixturePlace=place;
  m.bench=c.players.filter(p=>!c.lineup.includes(p.id)&&(!p.loan||s.day>=c.loan?.availableFrom)).map(p=>
   p.loan?structuredClone(c.loan.profile):F.profile([p.id,p.name,age(p,c.players.indexOf(p)),matchRoles[p.role],p.rating,...Object.values(playerTemperament(c,p))])
  );
  m.subs=[];m.exited=[];
  m.official=true;m.networkKickoffPlan=m.playStyle;m.formation='433';m.rivalPlan=rivalPlan;
  return m;
 }
 function canRecord(s,m){
  const c=state(s),f=next(s), p=s.pendingMatch;
  return !!(eligible(s,c,f,m?.networkKey)&&p?.kind==='network'&&p.g?.m?.matchId===m.matchId&&
   m.networkClub===c.id&&m.networkDay===s.day&&m.phase==='FINISHED'&&Array.isArray(m.score)&&m.score.length===2&&m.score.every(number));
 }
 function recordMatch(s,m){
  if(!canRecord(s,m))return null;
  const c=state(s),f=next(s),names=['balanced','press','counter','possession','wide','block'],half=m.networkHalf;
  const changed=half&&half.from===m.networkKickoffPlan&&half.to===m.playStyle&&half.from!==half.to&&m.half===2&&
   [half.from,half.to].every(x=>names.includes(x))&&Array.isArray(half.score)&&half.score.length===2&&half.score.every((n,i)=>number(n)&&n<=m.score[i]);
  const changes=(Array.isArray(m.subs)?m.subs:[]).slice(0,3).flatMap(q=>{
   const out=c.players.find(p=>p.id===q.outId&&c.lineup.includes(p.id)),incoming=c.players.find(p=>p.id===q.inId&&!c.lineup.includes(p.id));
   if(!out||!incoming||out.role!==incoming.role||!m.exited?.some(p=>p.id===out.id&&p.team===0)||
      !m.players?.some(p=>p.id===incoming.id&&p.team===0&&p.entered>0))return [];
   return [{outId:out.id,inId:incoming.id,out:out.name,in:incoming.name}];
  });
  return settleRound(s,c,f,m.score,{mode:'played',matchId:m.matchId,...(changed?{halftime:structuredClone(half)}:{}),...(changes.length?{changes}:{})});
 }
 function simulationChances(s,plan){
  const c=state(s),f=next(s);
  if(!c||!f||!Object.hasOwn(plans,plan)||!lineupReady(s,c))return null;
  const players=c.lineup.map(id=>c.players.find(x=>x.id===id));if(players.some(x=>!number(x.rating)))return null;
  const weather=fixtureConditions(s).weather;
  const avg=xs=>xs.reduce((a,x)=>a+x.rating+coachWeather(playerTemperament(c,x),weather),0)/xs.length;
  const attack=plan==='attack',caution=plan==='caution',lvl=level(c);
  const atk=avg(players.filter(x=>x.role==='НП'||x.role==='ПЗ')),def=avg(players.filter(x=>x.role==='ЗЩ'||x.role==='ВР'));
  return {attackChance:Math.max(.08,Math.min(.83,.23+(atk-65)*.012+(f.home?.08:0)-lvl*.055+(attack?.12:caution?-.06:0))),
          defenceChance:1-Math.max(.08,Math.min(.83,.26+(f.round-2)*.018+lvl*.055-(def-65)*.011+(attack?.09:caution?-.085:0)))};
 }
 function play(s,key){
  const c=state(s),f=next(s);
  if(s.pendingMatch||!eligible(s,c,f,key))return null;
  const preview=simulationChances(s,c.plan);if(!preview)return null;
  const {attackChance,defenceChance}=preview,roll=prng(key);
  let own=0,theirs=0;for(let i=0;i<5;i++){if(roll()<attackChance)own++;if(roll()<1-defenceChance)theirs++;}
  return settleRound(s,c,f,[own,theirs],{mode:'simulated',...preview});
 }

 return {offers,plans,gate,purchasePath,worldClubOpportunity,quote,acquire,state,saleQuote,sellClub,soldClubs,purchaseReceipt,age,selectPlan,swap,next,play,simulationChances,seasonObjective,loanOptions,loanPreview,loanProgress,loanPlayer,recallPreview,recallLoan,lineupReady,lineupStatus,lineupPreview,clinicPrice,clinicOptions,lineupWeatherEffect,trainYoung,roundBudget,seasonBudget,fixtureBudgetPreview,planningRunway,wageSupportQuote,supportWages,fixtureConditions,createMatch,canRecord,recordMatch,standings,verdict,finalRoundProjection,growthPreview,mentorOptions,mentorProjection,selectMentor,rollPreview,successionOptions,pickSuccession,roll,archiveLookup,archiveBudget,archivedRounds,honours,season,level,levels,wages};
});
