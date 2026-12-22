(function(root,factory){const s=factory(typeof module==='undefined'?root.Football:require('./core'),()=>typeof module==='undefined'?root.Squad:require('./squad'));if(typeof module!=='undefined')module.exports=s;else root.League=s})(globalThis,(F,squad)=>{
const clubs=[
 ['ray','Атлетик Рэй','Аврора','Сбалансированная игра',0,'aurora'],
 ['nord','Норд Юнайтед','Северный порт','Контратаки',1,'port'],
 ['sora','Сора Сити','Сад фонарей','Высокий прессинг',-2,'garden'],
 ['ember','Эмбер Роверс','Алая трибуна','Широкая игра',2,'ember'],
 ['river','Ривер Клаб','Речная арена','Владение мячом',-1,'port'],
 ['tide','Тайд Кобальт','Кобальтовый берег','Плотная оборона',0,'garden'],
 ['zenit','Зенит Осака','Парк гроз','Прямые атаки',3,'ember'],
 ['metro','Метро Старз','Городские огни','Игра через центр',1,'aurora']
].map(([id,name,stadium,style,strength,arena])=>({id,name,stadium,style,strength,arena}));
const circuits=[
 ['Любительская лига',[]],
 ['Национальный чемпионат',[
  ['Волна 04','Арена прилива'],['Искра Казань','Купол Искры'],['Балтика Сити','Северная бухта'],['Урал Атлетик','Медная арена'],['Орбита','Кольцо'],['Динамо Восток','Утренняя арена'],['Столица 11','Олимп']]],
 ['Международная лига',[
  ['Осака Блюз','Синий сад'],['Порт Лиссабон','Маяк'],['Кёльн Спектр','Стеклянная арена'],['Сеул Феникс','Огненный купол'],['Нью-Лион','Арена двух рек'],['Милан Полярис','Северная звезда'],['Коста Луна','Лунный берег']]],
 ['Мировая лига',[
  ['Гелиос','Солнечный свод'],['Империал','Дворец футбола'],['Токио Нова','Арена будущего'],['Атлас 1901','Стадион легенд'],['Вега Элит','Орбита Веги'],['Орион','Зал созвездий'],['Астера','Звёздный стадион']]]
];
// Game-world venue profiles, not live local forecasts.
const internationalPlaces=[
 ['Япония · Осака','humid','garden'],
 ['Португалия · Лиссабон','atlantic','coastal'],
 ['Германия · Кёльн','continental','ember'],
 ['Южная Корея · Сеул','humid','deep'],
 ['Франция · Лион','continental','aurora'],
 ['Италия · Милан','mediterranean','ember'],
 ['Коста Луна · побережье','mediterranean','coastal']
].map(([place,climate,surface])=>Object.freeze({place,climate,surface}));
const arenas=['port','ember','garden','aurora','port','garden','ember'];
const ladder=circuits.map(([name,teams],level)=>({level,name,clubs:level===0?clubs:[clubs[0],...teams.map(([name,stadium],i)=>({id:'division-'+level+'-'+i,name,stadium,style:clubs[i+1].style,strength:level*5+clubs[i+1].strength,arena:arenas[i],level,index:i}))]}));
function division(level){return ladder[level]??ladder[0]}
const allClubs=[...clubs,...ladder.slice(1).flatMap(d=>d.clubs.slice(1))];
const club=id=>allClubs.find(x=>x.id===id);

function schedule(members){const ids=members.map(c=>c.id),out=[];for(let r=0;r<7;r++){const games=[];for(let j=0;j<4;j++){let home=ids[j],away=ids[7-j];if((r+j)%2)[home,away]=[away,home];games.push({home,away})}out.push(games);ids.splice(1,0,ids.pop())}return [...out,...out.map(g=>g.map(({home,away})=>({home:away,away:home})))];}
const leagueGames=ladder.map(d=>schedule(d.clubs));
const games=leagueGames[0];
const reverseVenue=round=>round.map(({home,away})=>({home:away,away:home}));
// Keep the premiere exactly as written. Alternate two schedules stocked with balanced journeys.
const calendarPatterns=Object.freeze({
 1:{ids:[0,2,4,6,1,3,5],switches:90},
 2:{ids:[0,5,3,1,6,4,2],switches:36}
});
const alternateGames=leagueGames.map(base=>Object.fromEntries(Object.entries(calendarPatterns).map(([id,q])=>{
 const first=q.ids.map((original,i)=>q.switches&(1<<i)?reverseVenue(base[original]):base[original]);
 return [id,[...first,...first.map(reverseVenue)]];
})));
const rounds=l=>{
 const level=division(l.level).level;
 return [1,2].includes(l.calendarPattern)?alternateGames[level][l.calendarPattern]:leagueGames[level];
};
const newSeason=(number,day,level=0)=>({version:1,number,level,startDay:day,results:[],award:0,mission:{},
 ...(number>=3?{calendarPattern:1+(number-3)%2}:{})});
function worldRoad(l,history=[],chronicle=[]){
 if(l?.version!==1||!Number.isInteger(l.level)||!ladder[l.level]||!Array.isArray(l.results))return null;
 const played=[...(Array.isArray(history)?history:[]),...(Array.isArray(chronicle)?chronicle.map(compactSeason).filter(Boolean):[])];
 const stages=ladder.map(q=>({level:q.level,title:q.level===0?'Заречье · городская лига':q.name,
  status:q.level===l.level?'current':played.some(x=>x?.level===q.level)?'played':'locked',
  destinations:q.level===2?internationalPlaces.map(x=>x.place):q.clubs.slice(1).map(x=>x.stadium)}));
 const next=fixture(l,l.results.length),settled=next?null:outcome(l);
 return {stages,level:l.level,played:l.results.length,total:rounds(l).length,next,
  nextLevel:settled?.to??null,movement:settled?.movement??null};
}
function ensure(s){if(!s.league||s.league.version!==1)s.league=newSeason(1,s.day);if(!Number.isInteger(s.league.level)||!ladder[s.league.level])s.league.level=0;return s.league}
function fixture(l,i){const seasonRounds=rounds(l);if(i<0||i>=seasonRounds.length)return null;const rows=seasonRounds[i],g=rows.find(x=>x.home==='ray'||x.away==='ray'),opponent=club(g.home==='ray'?g.away:g.home);
const day=l.startDay+i*2+1,host=club(g.home),arena=host.arena,local=host.level===2?internationalPlaces[host.index]:null;
return {...g,round:i+1,index:i,key:'L'+l.number+(l.level?'-D'+l.level:'')+'-R'+(i+1),day,opponent,venue:host.stadium,arena,...local,weather:F.forecastWeather(day,local?.climate??arena),other:rows.filter(x=>x!==g)}}
function next(s){const l=ensure(s);return fixture(l,l.results.length)}
function scoreSim(l,i,h,a){const base=(l.number+1)*911+(i+1)*439;let v=(base+allClubs.indexOf(club(h))*1019+allClubs.indexOf(club(a))*2333)>>>0;function r(){v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296}function score(str,home){let n=0;for(let j=0;j<6;j++)if(r()<Math.min(.6,(home?.27:.22)+str*.015))n++;return n}return [score(club(h).strength,true),score(club(a).strength,false)]}
function standings(l){const all=division(l.level).clubs.map(c=>({id:c.id,name:c.name,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}));const find=id=>all.find(t=>t.id===id);
for(const rd of l.results)for(const x of rd.matches){const a=find(x.home),b=find(x.away);if(!a||!b)continue;if(!Number.isInteger(x.goalsHome)||!Number.isInteger(x.goalsAway)||x.goalsHome<0||x.goalsAway<0)continue;
a.p++;b.p++;a.gf+=x.goalsHome;a.ga+=x.goalsAway;b.gf+=x.goalsAway;b.ga+=x.goalsHome;
if(x.goalsHome>x.goalsAway){a.w++;a.pts+=3;b.l++}else if(x.goalsHome<x.goalsAway){b.w++;b.pts+=3;a.l++}else{a.d++;b.d++;a.pts++;b.pts++}}
const head=(a,b)=>{let diff=0;for(const rd of l.results)for(const x of rd.matches){if(x.home===a.id&&x.away===b.id)diff+=x.goalsHome>x.goalsAway?3:x.goalsHome===x.goalsAway?1:0;if(x.home===b.id&&x.away===a.id)diff+=x.goalsAway>x.goalsHome?3:x.goalsHome===x.goalsAway?1:0}return diff};
const order=(a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf;
all.sort(order);
for(let start=0;start<all.length;){let end=start+1;while(end<all.length&&order(all[start],all[end])===0)end++;
const tied=all.slice(start,end),mini=new Map(tied.map(a=>[a.id,tied.reduce((n,b)=>n+head(a,b),0)]));tied.sort((a,b)=>mini.get(b.id)-mini.get(a.id)||a.id.localeCompare(b.id));all.splice(start,tied.length,...tied);start=end}
return all.map((x,i)=>({...x,rank:i+1,gd:x.gf-x.ga}));}
function available(s){const f=next(s);return f&&s.day>=f.day?f:null}
function lossStreak(l){
 let run=0;
 for(let i=l.results.length-1;i>=0;i--){
  const game=l.results[i].matches?.find(x=>x.home==='ray'||x.away==='ray');
  if(!game)break;
  const lost=game.home==='ray'?game.goalsHome<game.goalsAway:game.goalsAway<game.goalsHome;
  if(!lost)break;
  run++;
 }
 return run;
}
function recordSlump(s,l,m){
 if(lossStreak(l)!==3)return;
 const played=new Set([...(m.players??[]),...(m.exited??[])].filter(q=>q.team===0).map(q=>q.id));
 m.leagueSlump=[];
 for(const p of [...s.p,...(s.reserve??[])]){
  if(!played.has(p.id)||!Number.isFinite(p.mot))continue;
  const loss=Math.min(20,Math.max(0,p.mot));
  if(loss>0){p.mot-=loss;m.leagueSlump.push({id:p.id,name:p.name,loss});}
 }
 if(m.leagueSlump.length)F.log(s,'Три поражения подряд · мотивация снизилась. Помогут отдых и спортивный психолог.');
}
const intlSponsorCoins=100;
function firstForeignFixture(l){
 if(l?.level!==2)return null;
 return rounds(l).map((_,i)=>fixture(l,i)).find(q=>q.away==='ray'&&q.place)??null;
}
function intlSponsorOffer(s,f){
 const l=s.league,first=firstForeignFixture(l);
 if(!first||!f||f.key!==first.key||l.results.length!==first.index||l.results.some(x=>x.key===first.key))return null;
 const raw=l.intlSponsor;
 return {key:first.key,place:first.place,coins:intlSponsorCoins,public:raw?.key===first.key&&raw.open===true};
}
function pickIntlSponsor(s,f,open){
 const q=intlSponsorOffer(s,f);
 if(!q||s.pendingMatch||typeof open!=='boolean'||q.public===open)return false;
 if(open)s.league.intlSponsor={key:q.key,open:true};else delete s.league.intlSponsor;
 return true;
}
function applyIntlSponsor(s,f,m){
 const q=intlSponsorOffer(s,f);
 if(!q?.public||m?.fixture!==q.key||m.official!==true||m.time!==0||m.intlSponsor)return false;
 const original=m.rivalPlan;
 if(!['balance','high','counter','wide','possession','block','direct','center'].includes(original))return false;
 const response=original==='high'?'block':'high';
 m.intlSponsor={key:q.key,original,response};
 m.rivalPlan=response;return true;
}
function settleIntlSponsor(s,f,m){
 const q=intlSponsorOffer(s,f),a=m.intlSponsor;
 if(!q?.public||a?.key!==q.key||m.official!==true||!['balance','high','counter','wide','possession','block','direct','center'].includes(a.original)||
    a.response!==(a.original==='high'?'block':'high')||m.rivalPlan!==a.response)return null;
 const earned=m.score[0]>=m.score[1]?F.postCoins(s,intlSponsorCoins,'Международный выезд · спонсор','sponsor'):0;
 return {key:q.key,response:a.response,earned};
}
function intlSponsorReceipt(l){
 const first=firstForeignFixture(l);
 if(!first)return null;
 const row=l.results[first.index],deal=row?.intlSponsor;
 if(row?.key!==first.key||deal?.key!==first.key||![0,intlSponsorCoins].includes(deal.earned)||!['high','block'].includes(deal.response))return null;
 const match=row.matches?.find(q=>q.home===first.home&&q.away==='ray');
 if(!Number.isSafeInteger(match?.goalsAway)||!Number.isSafeInteger(match?.goalsHome)||
    deal.earned!==((match.goalsAway>=match.goalsHome)?intlSponsorCoins:0))return null;
 return {...deal,place:first.place,score:[match.goalsAway,match.goalsHome],matchId:row.matchId,index:first.index};
}
const intlCampCost=45;
const intlCampPlans=Object.freeze({
 defence:Object.freeze({title:'Сбор защитников',roles:Object.freeze(['DF']),stat:'focus',amount:6}),
 attack:Object.freeze({title:'Сбор нападающих',roles:Object.freeze(['FW']),stat:'conf',amount:6})
});
function intlCampContext(l){
 const first=firstForeignFixture(l);
 if(!first)return null;
 const row=l.results[first.index];
 if(row?.key!==first.key||row.foreignOfficial!==true||typeof row.matchId!=='string'||!row.matchId)return null;
 const target=rounds(l).slice(first.index+1).map((_,i)=>fixture(l,first.index+1+i)).find(f=>f.away==='ray'&&f.place);
 return target?{first,row,target}:null;
}
function intlCampOffer(s,f){
 const c=intlCampContext(s.league);
 if(!c||!f||f.key!==c.target.key||s.league.results.length!==c.target.index)return null;
 const d=s.league.intlCamp;
 const selected=d?.key===f.key&&d.source===c.row.matchId&&Object.hasOwn(intlCampPlans,d.plan)?d.plan:null;
 return {key:f.key,source:c.row.matchId,from:c.first.place,to:c.target.place,selected,cost:intlCampCost};
}
function buyIntlCamp(s,f,plan){
 const q=intlCampOffer(s,f);
 if(!q||q.selected||s.pendingMatch||!Object.hasOwn(intlCampPlans,plan))return false;
 if(F.postCoins(s,-q.cost,'Выездной сбор · '+intlCampPlans[plan].title,'travel')!==-q.cost)return false;
 s.league.intlCamp={key:q.key,source:q.source,plan};
 return true;
}
function applyIntlCamp(s,f,m){
 const q=intlCampOffer(s,f),p=q?.selected&&intlCampPlans[q.selected];
 if(!p||m?.fixture!==q.key||m.official!==true||m.time!==0||m.intlCamp||!Array.isArray(m.players))return false;
 const players=[];
 for(const a of m.players){
  if(a.team!==0||!p.roles.includes(a.role)||!Number.isFinite(a[p.stat]))continue;
  const gain=Math.max(0,Math.min(p.amount,100-a[p.stat]));
  a[p.stat]+=gain;
  players.push({id:a.id,gain});
 }
 m.intlCamp={key:q.key,plan:q.selected,source:q.source,players};
 return true;
}
function settledIntlCamp(s,f,m){
 const q=intlCampOffer(s,f),effect=m.intlCamp;
 if(!q?.selected||m.official!==true||effect?.key!==q.key||effect.source!==q.source||effect.plan!==q.selected||!Array.isArray(effect.players))return null;
 const ids=new Set(),plan=intlCampPlans[q.selected];
 if(effect.players.length>5||!effect.players.every(x=>typeof x.id==='string'&&!ids.has(x.id)&&ids.add(x.id)&&Number.isFinite(x.gain)&&x.gain>=0&&x.gain<=plan.amount))return null;
 return {plan:q.selected,players:effect.players.map(x=>({...x})),cost:q.cost};
}
function intlCampReceipt(l){
 const context=intlCampContext(l),row=context&&l.results[context.target.index];
 if(!row||row.key!==context.target.key||!row.intlCamp||!Object.hasOwn(intlCampPlans,row.intlCamp.plan)||
  !Array.isArray(row.intlCamp.players)||row.intlCamp.cost!==intlCampCost)return null;
 return {...row.intlCamp,index:context.target.index,place:context.target.place};
}
const seasonDeals=Object.freeze({
 points:Object.freeze({name:'Четыре очка',target:4,reward:165,unit:'очка'}),
 goals:Object.freeze({name:'Три мяча',target:3,reward:140,unit:'гола'})
});
function seasonDealProgress(l){
 const d=l?.seasonDeal,plan=d&&Object.hasOwn(seasonDeals,d.id)?seasonDeals[d.id]:null;
 if(!plan||d.season!==l.number)return null;
 const played=[],seen=new Set();
 for(const [i,row] of l.results.slice(0,2).entries()){
  const f=fixture(l,i),r=row.matches?.find(x=>x.home===f.home&&x.away===f.away);
  if(!r||row.key!==f.key||row.sponsorOfficial!==true||typeof row.matchId!=='string'||seen.has(row.matchId)||
     ![r.goalsHome,r.goalsAway].every(x=>Number.isSafeInteger(x)&&x>=0))continue;
  const [ours,theirs]=f.home==='ray'?[r.goalsHome,r.goalsAway]:[r.goalsAway,r.goalsHome];
  seen.add(row.matchId);played.push({ours,theirs,matchId:row.matchId});
 }
 const value=played.reduce((n,x)=>n+(d.id==='goals'?x.ours:x.ours>x.theirs?3:x.ours===x.theirs?1:0),0);
 return {id:d.id,...plan,value,played:played.length,closed:l.results.length>=2,earned:d.receipt?.earned??null};
}
function seasonDealOffer(s){
 const l=s.league;
 if(!l||l.number<3||!s.campaign?.results?.city||!Array.isArray(l.results))return null;
 const q=seasonDealProgress(l);
 return q||l.results.length===0?{options:seasonDeals,progress:q,locked:l.results.length>0||!!s.pendingMatch}:null;
}
function chooseSeasonDeal(s,id){
 const q=seasonDealOffer(s);
 if(!q||q.locked||id!=='none'&&!Object.hasOwn(q.options,id)||q.progress?.id===id||!q.progress&&id==='none')return false;
 if(id==='none')delete s.league.seasonDeal;
 else s.league.seasonDeal={id,season:s.league.number};
 return true;
}
function settleSeasonDeal(s,l,m){
 const q=seasonDealProgress(l);
 if(!q||l.results.length!==2||l.seasonDeal.receipt)return;
 const earned=q.played===2&&q.value>=q.target?F.postCoins(s,q.reward,'Спонсор сезона · '+q.name,'sponsor'):0;
 l.seasonDeal.receipt={earned,value:q.value,played:q.played};
 m.seasonDealPayout=earned;
}
function record(s,m){const l=ensure(s),f=available(s);if(!f||m.phase!=='FINISHED'||m.fixture!==f.key||!Array.isArray(m.score)||m.score.length!==2||m.score.some(n=>!Number.isInteger(n)||n<0)||l.results.some(x=>x.matchId===m.matchId))return false;
const isHome=f.home==='ray',goalsHome=m.score[isHome?0:1],goalsAway=m.score[isHome?1:0];
const matches=[{home:f.home,away:f.away,goalsHome,goalsAway}];for(const g of f.other){const [x,y]=scoreSim(l,f.index,g.home,g.away);matches.push({...g,goalsHome:x,goalsAway:y})}const intlSponsor=settleIntlSponsor(s,f,m),intlCamp=settledIntlCamp(s,f,m);if(intlSponsor)m.intlSponsorPayout=intlSponsor.earned;l.results.push({key:f.key,matchId:m.matchId,matches,day:s.day,weather:m.weather,...(m.official===true&&l.level===2&&f.away==='ray'&&f.place?{foreignOfficial:true}:{}),...(intlCamp?{intlCamp}:{}),...(intlSponsor?{intlSponsor}:{}),...(l.seasonDeal&&f.index<2&&m.official===true?{sponsorOfficial:true}:{})});settleSeasonDeal(s,l,m);pinNationalDebut(s,l,f,l.results.at(-1));recordSlump(s,l,m);F.leagueCityFinish(s,m);if(l.results.length===rounds(l).length){const rank=standings(l).find(t=>t.id==='ray').rank;l.award=[450,330,240,160,130,110,90,70][rank-1]+l.level*100;F.postCoins(s,l.award,'Итог сезона '+l.number,'match')}
return true}
function journal(s,text){s.logs.unshift(text);s.logs.length=Math.min(18,s.logs.length)}
function outcome(l){
 if(l.results.length!==rounds(l).length)return null;
 const from=division(l.level).level,rank=standings(l).find(t=>t.id==='ray').rank,top=ladder.length-1;
 const to=rank<=2&&from<top?from+1:rank>=7&&from>0?from-1:from;
 const movement=to>from?'up':to<from?'down':rank===1&&from===top?'champion':'stay';
 return {from,to,rank,movement};
}
function seasonSnapshot(l){
 if(!outcome(l))return null;
 return {table:standings(l).map(x=>({...x})),fixtures:l.results.flatMap((r,i)=>{
  const m=r.matches.find(x=>x.home==='ray'||x.away==='ray');if(!m)return [];
  const home=m.home==='ray';
  return [{round:i+1,day:r.day,home,opponent:club(home?m.away:m.home).name,score:home?[m.goalsHome,m.goalsAway]:[m.goalsAway,m.goalsHome]}];
 })};
}
const chronicleLimit=4096, archivePageSize=12;
function compactSeason(x){
 if(!Number.isSafeInteger(x?.number)||x.number<1||!Number.isInteger(x.level)||!ladder[x.level]||
   !Number.isInteger(x.rank)||x.rank<1||x.rank>8||!Number.isSafeInteger(x.award)||x.award<0||
   !['up','down','stay','champion'].includes(x.movement))return null;
 const me=x.table?.find(t=>t.id==='ray')??x;
 const stats={};
 for(const k of ['pts','w','d','l','gf','ga'])if(Number.isSafeInteger(me[k])&&me[k]>=0)stats[k]=me[k];
 return {number:x.number,level:x.level,rank:x.rank,award:x.award,movement:x.movement,...stats};
}
function writeChronicle(s,record){
 const cap=new Map();
 for(const x of [record,...(Array.isArray(s.leagueHistory)?s.leagueHistory:[]),...(Array.isArray(s.leagueChronicle)?s.leagueChronicle:[])]){
  const q=compactSeason(x);
  if(q&&!cap.has(q.number))cap.set(q.number,q);
 }
 s.leagueChronicle=[...cap.values()].sort((a,b)=>b.number-a.number).slice(0,chronicleLimit);
}
function olderSeasons(s){
 const detailed=new Set((s.leagueHistory??[]).map(x=>x.number));
 return (s.leagueChronicle??[]).map(compactSeason).filter(x=>x&&!detailed.has(x.number));
}
function archivePage(s,wanted=0){
 const rows=olderSeasons(s),total=Math.max(1,Math.ceil(rows.length/archivePageSize)),
   page=Math.max(0,Math.min(total-1,Number.isSafeInteger(wanted)?wanted:0));
 return {page,total,rows:rows.slice(page*archivePageSize,(page+1)*archivePageSize),count:rows.length};
}
function archiveFind(s,n){
 const index=olderSeasons(s).findIndex(x=>x.number===n);
 return index<0?null:Math.floor(index/archivePageSize);
}
function nationalPromotion(s){
 const city=s.campaign?.results?.city?.season, now=s.league?.number;
 if(!Number.isSafeInteger(city)||city<1||!Number.isSafeInteger(now))return null;
 const valid=x=>Number.isSafeInteger(x?.number)&&x.number>=city&&x.number<now&&
   x.level===0&&x.movement==='up'&&(x.rank===1||x.rank===2)&&(x.nextLevel===undefined||x.nextLevel===1);
 const pinned=s.campaign.nationalPromotion;
 if(valid(pinned))return {number:pinned.number,level:0,rank:pinned.rank,movement:'up'};
 let first=null;
 for(const rows of [s.leagueHistory,s.leagueChronicle]){
  if(!Array.isArray(rows))continue;
  for(const x of rows)if(valid(x)&&(!first||x.number<first.number))first=x;
 }
 return first?{number:first.number,level:0,rank:first.rank,movement:'up'}:null;
}
// A career milestone must outlive the rotating detailed fixture and report archives.
function nationalDebutRow(l,f,row){
 if(l.level!==1||f?.index!==0||row?.key!==f.key||typeof row.matchId!=='string'||!row.matchId||
  !Number.isSafeInteger(row.day)||row.day<f.day)return null;
 const played=row.matches?.find(x=>x.home===f.home&&x.away===f.away);
 const home=f.home==='ray',score=played?(home?[played.goalsHome,played.goalsAway]:[played.goalsAway,played.goalsHome]):null;
 if(!score||score.some(v=>!Number.isSafeInteger(v)||v<0))return null;
 return {season:l.number,fixture:f.key,matchId:row.matchId,day:row.day,opponent:f.opponent.id,home,score};
}
function pinNationalDebut(s,l,f,row){
 if(l.level!==1||f.index!==0||l.results.length!==1||s.campaign?.nationalDebut||
   nationalPromotion(s)?.number!==l.number-1)return;
 const result=nationalDebutRow(l,f,row);
 if(result)s.campaign.nationalDebut=result;
}
function nationalDebut(s){
 const first=nationalPromotion(s);if(!first)return null;
 const season=first.number+1,l=s.league,x=s.campaign?.nationalDebut;
 const f=fixture({number:season,level:1,startDay:1},0);
 if(x?.season===season&&x.fixture===f.key&&x.opponent===f.opponent.id&&x.home===(f.home==='ray')&&
  typeof x.matchId==='string'&&!!x.matchId&&Number.isSafeInteger(x.day)&&x.day>1&&Array.isArray(x.score)&&
  x.score.length===2&&x.score.every(v=>Number.isSafeInteger(v)&&v>=0))
  return {...x,score:x.score.slice(),venue:f.venue,name:f.opponent.name,rank:first.rank};
 const row=l.number===season?nationalDebutRow(l,fixture(l,0),l.results[0]):null;
 if(row)return {...row,venue:f.venue,name:f.opponent.name,rank:first.rank};
 const old=s.leagueHistory?.find(q=>q.number===season&&q.level===1)?.fixtures?.find(q=>q.round===1);
 if(!old||old.opponent!==f.opponent.name||old.home!==(f.home==='ray')||!Number.isSafeInteger(old.day)||old.day<2||
  !Array.isArray(old.score)||old.score.length!==2||old.score.some(v=>!Number.isSafeInteger(v)||v<0))return null;
 return {season,fixture:f.key,day:old.day,score:old.score.slice(),name:old.opponent,venue:f.venue,rank:first.rank};
}
const rebuildPlans=Object.freeze({
 yard:Object.freeze({title:'Собрать команду во дворе',cost:0,stat:'bond',amount:5,note:'До +5 связи с командой каждому игроку основного состава.'}),
 camp:Object.freeze({title:'Оплатить короткий сбор',cost:140,stat:'mot',amount:10,note:'До +10 мотивации каждому игроку основного состава.'})
});
function rebuildOffer(s,l){
 if(!l||s.pendingMatch||!Number.isSafeInteger(s.coins)||s.coins<0)return null;
 const r=outcome(l),first=l.results[0],debut=s.campaign?.results?.city;
 const city=l.number===1&&r?.from===0&&r.to===0&&r.rank>=7&&debut?.season===1&&typeof debut.matchId==='string'&&debut.matchId===first?.matchId&&debut.fixture===first.key;
 const reason=r?.movement==='down'?'down':city?'city':null;
 if(!reason)return null;
 const selected=Object.hasOwn(rebuildPlans,l.rebuild??'')?l.rebuild:null;
 return {selected,options:rebuildPlans,balance:s.coins,reason};
}
function pickRebuild(s,id){
 const l=s.league,q=rebuildOffer(s,l);
 if(!q||!Object.hasOwn(q.options,id)||q.balance<q.options[id].cost||q.selected===id)return false;
 l.rebuild=id;return true;
}
function settleRebuild(s,l){
 const q=rebuildOffer(s,l),id=q?.selected,p=id&&q.options[id];
 if(!p||q.balance<p.cost)return null;
 const city=q.reason==='city',lineup=city?squad().shape(s).map(slot=>slot.p):s.p??[];
 if(p.cost&&F.postCoins(s,-p.cost,city?'Подготовка после городского сезона · сбор':'Подготовка после вылета · сбор','rebuild')!==-p.cost)return null;
 const seen=new Set(),changes=[];
 for(const x of lineup){
  if(typeof x?.id!=='string'||seen.has(x.id)||!Number.isFinite(x[p.stat])||x[p.stat]<0||x[p.stat]>100)continue;
  seen.add(x.id);
  const value=F.clamp(x[p.stat]+p.amount);
  if(value>x[p.stat])changes.push({player:x.id,delta:value-x[p.stat]});
  x[p.stat]=value;
 }
 journal(s,p.title+(city?' · после городского сезона':' · после вылета')+(p.cost?' · −'+p.cost+' монет':''));
 return {season:l.number,id,cost:p.cost,changes,...(city?{reason:q.reason}:{})};
}
function rebuildReceipt(s,l){
 const q=l?.rebuildReceipt,p=Object.hasOwn(rebuildPlans,q?.id??'')?rebuildPlans[q.id]:null;
 const city=q?.reason==='city',last=s.leagueHistory?.find(x=>x.number===l?.number-1&&x.nextLevel===l?.level&&
  (city?x.number===1&&x.level===0&&x.nextLevel===0&&x.rank>=7&&x.movement==='stay':x.movement==='down'));
 return last&&p&&q.season===last.number&&q.cost===p.cost&&Array.isArray(q.changes)&&
  q.changes.length<=11&&new Set(q.changes.map(x=>x.player)).size===q.changes.length&&
  q.changes.every(x=>typeof x.player==='string'&&Number.isFinite(x.delta)&&x.delta>0&&x.delta<=p.amount)?{...q,plan:p}:null;
}
function rollSeason(s){
 const l=ensure(s),r=outcome(l);if(!r)return false;
 const q=rebuildOffer(s,l);if(q?.selected&&q.balance<q.options[q.selected].cost)return false;
 const rebuild=settleRebuild(s,l);
 s.leagueHistory??=[];
 const deal=seasonDealProgress(l);
 const finished={...(deal?.closed?{seasonDeal:{id:deal.id,value:deal.value,earned:deal.earned}}:{}),number:l.number,rank:r.rank,award:l.award,level:r.from,nextLevel:r.to,movement:r.movement,...seasonSnapshot(l)};
 writeChronicle(s,finished);
 s.leagueHistory.unshift(finished);
 s.leagueHistory=s.leagueHistory.slice(0,8);
 if(r.movement==='champion'){s.worldTitles=(s.worldTitles??0)+1;}
 s.league=newSeason(l.number+1,s.day,r.to);
 if(rebuild)s.league.rebuildReceipt=rebuild;
 const milestone=nationalPromotion(s);if(milestone)s.campaign.nationalPromotion=milestone;
 journal(s,'Новый сезон: '+s.league.number+' · '+division(r.to).name);return true
}
function daily(s,type){const l=ensure(s);if(!['training','recovery'].includes(type)||l.mission.day===s.day)return 0;
const f=next(s);if(f&&f.day<=s.day)return 0;
const objective=s.day%2===0?'recovery':'training';if(type!==objective)return 0;l.mission={day:s.day,type};F.postCoins(s,50,'Выполнен план дня','daily');journal(s,'План дня выполнен · +50 монет');return 50}
const lastnames=[['Морита','Хаяси','Нисимура','Сато','Танака','Ито','Фукуда','Кондо','Окада','Оно','Кобаяси'],['Рид','Янг','Миллс','Уорд','Пэйдж','Шоу','Кинг','Росс','Дейл','Райт','Ридли'],['Сантос','Вега','Рейес','Крус','Риос','Ортис','Диас','Коста','Мора','Луна','Рохас'],['Новак','Хорват','Волк','Ковач','Гавел','Брант','Рото','Левек','Боров','Седлак','Мирек'],['Аоки','Хино','Исии','Кудо','Уэда','Мори','Мацуда','Фукай','Ариа','Сома','Уно'],['Рэймонд','Пауэлл','Бернс','Тёрнер','Хилл','Кларк','Коул','Скотт','Джеймс','Мерсер','Кук']];
const names=[['Юто','Кэн','Таки','Рику','Сюн','Хару','Сота','Таку','Рей','Син','Аой'],['Льюис','Майло','Харви','Эллиот','Шон','Логан','Дилан','Оливер','Калеб','Итан','Натан'],['Матео','Хуан','Рико','Диего','Икер','Лукас','Марко','Леон','Рауль','Эмиль','Алан']];
function opponentRows(rows,c){
 if(!c||c.id==='nord')return rows;
 const n=allClubs.findIndex(x=>x.id===c.id);if(n<2)return rows;
 const y=rows.slice(11).map((r,i)=>{
  const v=[...r];v[0]='P'+(n*100+i+1);
  v[1]=n<8?names[(n-2)%3][i]+' '+lastnames[n-2][i]:names[n%3][(i+c.level+1)%11]+' '+lastnames[(c.level+c.index)%6][(i+c.index*2)%11];
  v[2]=21+(n*7+i*2)%9;v[4]=Math.max(63,Math.min(96,v[4]+c.strength+((i*3+n)%7)-3));return v
 });return [...rows.slice(0,11),...y]
}
return {clubs,club,ladder,division,worldRoad,rounds,games,ensure,fixture,next,available,standings,lossStreak,intlSponsorOffer,pickIntlSponsor,applyIntlSponsor,intlSponsorReceipt,intlCampPlans,intlCampOffer,buyIntlCamp,applyIntlCamp,intlCampReceipt,seasonDeals,seasonDealOffer,chooseSeasonDeal,record,outcome,rollSeason,rebuildOffer,pickRebuild,rebuildReceipt,nationalPromotion,nationalDebut,archivePage,archiveFind,daily,opponentRows,scoreSim};
});
