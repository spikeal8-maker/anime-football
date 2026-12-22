(function(root,factory){const c=factory(typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.Stadium=c})(globalThis,F=>{
 const levels=[
  {name:'Городская трибуна',seats:800,price:0,gates:25},
  {name:'Северный сектор',seats:1600,price:850,gates:60},
  {name:'Семейная трибуна',seats:2800,price:2250,gates:110},
  {name:'Большая Аврора',seats:4600,price:4400,gates:180}
 ];
 const level=s=>Number.isInteger(s.stadiumLevel)&&levels[s.stadiumLevel]?s.stadiumLevel:0;
 function guestAdmission(s){
  const c=s.campaign,r=c?.results?.street,k=c?.district?.knockout?.at(-1);
  const loss=score=>Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0)&&score[0]<score[1];
  return c?.district?.state==='done'&&c.district.finish==='trial'&&
   r?.key==='D-TRY'&&r.guestSeason===1&&r.qualification==='trial'&&r.outcome==='loss'&&typeof r.matchId==='string'&&r.matchId.length>0&&
   k?.key===r.key&&k.matchId===r.matchId&&k.outcome==='loss'&&k.penalties==null&&r.penalties==null&&loss(k.score)&&loss(r.score)&&r.score.every((v,i)=>v===k.score[i]);
 }
 const guestSeason=s=>s.league?.version===1&&s.league.number===1&&s.league.level===0&&guestAdmission(s);
 const guestKey=k=>typeof k==='string'&&/^L1-R(?:[1-9]|1[0-4])$/.test(k);
 const secondKey=k=>typeof k==='string'&&/^L2(?:-D1)?-R(?:[1-9]|1[0-4])$/.test(k);
 const guestFixture=(s,f)=>guestSeason(s)&&f?.home==='ray'&&guestKey(f.key);
 function guestGateForecast(s,f){
  const gross=levels[level(s)].gates;
  return guestFixture(s,f)?{gross,coins:Math.floor(gross/2)}:null;
 }
 // The first completed guest season is historical; the following season
 // earns normal home gates, even if the club has not won promotion.
 function afterGuest(s){
  const first=s.leagueHistory?.find?.(q=>q?.number===1&&q.level===0);
  return guestAdmission(s)&&s.league?.version===1&&s.league.number===2&&
   first?.nextLevel===s.league.level&&['up','stay'].includes(first?.movement)&&
   Array.isArray(first.fixtures)&&first.fixtures.length===14&&first.fixtures.every((r,i)=>r?.round===i+1)
   ?{rank:first.rank,coins:levels[level(s)].gates}:null;
 }
 function fullGateForecast(s,f){
  const q=afterGuest(s);
  return q&&f?.home==='ray'&&secondKey(f.key)?q:null;
 }
 function fullGateReceipt(s,report){
  if(report?.kind!=='league'||report.season!==2||!guestAdmission(s)||!secondKey(report.fixture)||typeof report.id!=='string'||!report.id)return null;
  const rows=s.gateHistory?.filter?.(x=>x?.key===report.fixture&&x.matchId===report.id&&x.afterGuest===true)??[];
  const x=rows[0];
  return rows.length===1&&levels.some(p=>p.seats===x.seats&&p.gates===x.coins)?{coins:x.coins}:null;
 }
 function guestGateRows(s){
  if(!guestAdmission(s)||!Array.isArray(s.gateHistory))return [];
  const known=new Map(),duplicates=new Set();
  for(const x of s.gateHistory){
   if(!guestKey(x?.key)||x.guestShare!==50)continue;
   if(known.has(x.key)){duplicates.add(x.key);continue;}
   known.set(x.key,x);
  }
  return [...known.values()].filter(x=>!duplicates.has(x.key)&&typeof x.matchId==='string'&&x.matchId.length>0&&
   Number.isSafeInteger(x.gross)&&x.gross>0&&x.gross<=100000&&x.coins===Math.floor(x.gross/2));
 }
 function guestGateReceipt(s,report){
  if(report?.kind!=='league'||report.season!==1)return null;
  return guestGateRows(s).find(x=>x.matchId===report.id&&x.key===report.fixture)??null;
 }
 function guestGateTotal(s){
  const rows=guestGateRows(s);
  return rows.length?{count:rows.length,coins:rows.reduce((n,x)=>n+x.coins,0),gross:rows.reduce((n,x)=>n+x.gross,0)}:null;
 }
 function upgradeQuote(s,fixtures){
  const current=level(s),next=levels[current+1];
  if(!next)return null;
  const homes=new Set(fixtures.filter(f=>f?.home==='ray'&&typeof f.key==='string').map(f=>f.key)).size;
  const rate=n=>guestSeason(s)?Math.floor(n/2):n;
  const delta=rate(next.gates)-rate(levels[current].gates);
  return {current,level:current+1,price:next.price,balance:s.coins-next.price,delta,homes,
   extraThisSeason:delta*homes,homeGamesToCover:Math.ceil(next.price/delta),support:current+2};
 }
 function improve(s,expected){
  const n=levels[expected+1];
  if(level(s)!==expected||!n||!Number.isSafeInteger(s.coins)||s.coins<n.price)return null;
  F.postCoins(s,-n.price,n.name,'base');s.stadiumLevel=expected+1;return n;
 }
 const drainagePrice=180;
 function installDrainage(s){
  if(s.pendingMatch||s.homeDrainage?.installed===true||!Number.isSafeInteger(s.coins)||
     F.postCoins(s,-drainagePrice,'Аврора · дренажный газон','base')!==-drainagePrice)return false;
  s.homeDrainage={installed:true,active:false};return true;
 }
 function selectDrainage(s,active){
  if(s.pendingMatch||s.homeDrainage?.installed!==true||typeof active!=='boolean'||s.homeDrainage.active===active)return false;
  s.homeDrainage.active=active;return true;
 }
 function homeTurf(s,f){
  const base=f?.surface??f?.arena;
  return f?.home==='ray'&&base==='aurora'&&/^L[1-9]\d*(?:-D[1-3])?-R(?:[1-9]|1[0-4])$/.test(f.key??'')&&
    s.homeDrainage?.installed===true&&s.homeDrainage.active===true?'aurora-drain':base;
 }
 function snapshot(s,f){
  return f?.home==='ray'?{fixture:f.key,level:level(s),...(guestFixture(s,f)?{guestShare:50}:{})}:null;
 }
 const lights=Object.freeze({
  day:Object.freeze({label:'15:00',sky:['#273d58','#152b3c'],shine:'#e0f6ff26',edge:'#10212b36'}),
  dusk:Object.freeze({label:'18:00',sky:['#52344f','#222845'],shine:'#ffe1b349',edge:'#18203658'}),
  night:Object.freeze({label:'20:00',sky:['#101e31','#08101d'],shine:'#d7f0ff64',edge:'#08152263'})
 });
 function fixtureLight(f){
  if(!f)return null;if(f.neutral)return 'night';if(f.community)return 'day';
  return ['day','dusk','night'][(Math.max(1,f.day??1)-1)%3]||'day';
 }
 function kickoffMinute(f){const k=fixtureLight(f);return k?{day:900,dusk:1080,night:1200}[k]:null;}
 function lightProfile(m){return Object.hasOwn(lights,m?.kickoffLight)?lights[m.kickoffLight]:null;}
 function crowdSupport(match){
  const level=match?.stadium?.level;
  return Number.isInteger(level)&&levels[level]?[1,2,3,4][level]:0;
 }
 function standProfile(match){
  const index=match?.stadium?.level,n=Number.isInteger(index)?levels[index]:null;
  const tier=n?index:0;
  return {tier,seats:n?.seats??null,name:n?.name??null,rows:3+tier,
   endCrowd:[510,575,650,730][tier],sideCrowd:[280,335,390,445][tier],
   trim:['#8291a178','#639fc3','#f1be7a','#ffd976'][tier]};
 }
 function settle(s,m,f){
  const t=m.stadium,k=f?.key,n=levels[t?.level];
  if(!k||f.home!=='ray'||t?.fixture!==k||!n||m.phase!=='FINISHED'||(m.fixture??m.cupKey)!==k||(s.gateHistory||[]).some(x=>x.key===k))return 0;
  const guest=guestFixture(s,f)&&m.fixture===k,coins=guest?Math.floor(n.gates/2):n.gates;
  const resumed=!guest&&m.fixture===k&&fullGateForecast(s,f)&&typeof m.matchId==='string'&&m.matchId.length>0;
  if(F.postCoins(s,coins,guest?'Выручка трибун · гостевой сезон':'Выручка трибун','match')!==coins)return 0;
  s.gateHistory??=[];s.gateHistory.push({key:k,coins,seats:n.seats,...(guest?{guestShare:50,gross:n.gates,matchId:m.matchId}:resumed?{afterGuest:true,matchId:m.matchId}:{})});
  m.gateIncome=coins;return coins;
 }
 return {levels,level,guestSeason,afterGuest,fullGateForecast,fullGateReceipt,guestGateForecast,guestGateReceipt,guestGateTotal,upgradeQuote,improve,drainagePrice,installDrainage,selectDrainage,homeTurf,snapshot,fixtureLight,kickoffMinute,lightProfile,crowdSupport,standProfile,settle};
});
