(function(root,factory){const x=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.Squad:require('./squad'));if(typeof module==='undefined')root.Market=x;else module.exports=x})(globalThis,(F,Squad)=>{
const {limit}=Squad;
const roster=[
 [['P29','Мирай Касаи',19,'GK',78,'спокойный','дождь','гроза'],1000,92,1,'Хорошо читает дальние удары. Дождь помогает ему сосредоточиться.'],
 [['P30','Лев Арден',22,'DF',79,'выносливый','снег','дождь'],1000,89,1,'Сильный отбор и надёжный контроль под давлением. Полезен для защиты счёта.'],
 [['P31','Кэнто Араи',19,'MF',81,'командный','солнце','снег'],1250,94,1,'Ищет передачи между линиями. Подходит под 3–5–2, если нужна ещё одна связка в центре.'],
 [['P32','Эмиль Неро',21,'FW',83,'азартный','гроза','снег'],1500,93,1,'Быстрый форвард для пасов на ход. Тяжелее играет по снегу.'],
 [['P33','Лукас Сэй',24,'DF',84,'хладнокровный','солнце','гроза'],1800,91,2,'Хорошо держит позицию и умеет начать атаку первым пасом.'],
 [['P34','Тома Берг',20,'MF',79,'дисциплинированный','снег','солнце'],1150,92,2,'Отрабатывает назад и любит зимние матчи.']
].map(([row,fee,potential,day,note])=>({row,id:row[0],fee,potential,day,note}));
const find=id=>roster.find(x=>x.id===id);
const signed=(s,id)=>!!Squad.known(s,id)||Squad.loaned(s,id);
const salePrice=o=>Math.floor(o.fee*.65);
function cityTrialBuyCredit(s,id){
 const q=s.campaign?.cityTrialLoan,r=q?.receipt,o=find(id),l=s.league;
 const row=Array.isArray(l?.results)?l.results.find(x=>x.key===q?.fixture&&x.matchId===r?.matchId):null;
 if(q?.id!==id||r?.played!==true||r.creditUsed||!o||l?.number!==1||!row||
    q.fee!==Math.ceil(o.fee*.12))return 0;
 return q.fee;
}
function cityTrialLoanReport(s,r){
 const q=s.campaign?.cityTrialLoan,z=q?.receipt,o=find(q?.id);
 if(!z||!o||r?.id!==z.matchId||r.kind!=='league'||r.fixture!==q.fixture||r.partial!==false||
    typeof z.played!=='boolean'||q.fee!==Math.ceil(o.fee*.12))return null;
 return {id:q.id,name:o.row[1],fee:q.fee,round:q.round,played:z.played,
  contributions:z.played?Object.entries(debutStats(z.stats)).map(([k,count])=>({label:debutFields[k],count})):[]};
}
function quote(s,id){
 const o=find(id);if(!o)return null;
 if(signed(s,id))return {ok:false,reason:Squad.loaned(s,id)?'Игрок в аренде':'Уже в клубе',fee:o.fee};
 if(s.day<o.day)return {ok:false,reason:'Доступен с '+o.day+'-го дня',fee:o.fee};
 if(Squad.contractCount(s)>=limit)return {ok:false,reason:'Нет свободного места в составе',fee:o.fee};
 const credit=cityTrialBuyCredit(s,id),fee=o.fee-credit;
 const terms={fee,...(credit?{credit,original:o.fee}:{})};
 if(!Number.isSafeInteger(s.coins)||s.coins<fee)return {ok:false,reason:'Не хватает '+Math.max(0,fee-s.coins)+' ◈',...terms};
 return {ok:true,...terms};
}
function cityShortlist(s,academy,friendId,requestedRole){
 if(!s.campaign?.results?.city)return null;
 const friend=Squad.known(s,friendId),alex=Squad.known(s,'P09'),role=['GK','DF','MF','FW'].includes(requestedRole)?requestedRole:friend?.role??alex?.role,room=Math.max(0,limit-Squad.contractCount(s));
 if(!role)return null;
 const t=roster.filter(p=>p.row[3]===role&&!signed(s,p.id)).sort((a,b)=>a.fee-b.fee||b.potential-a.potential)[0];
 const a=academy.prospects.find(p=>p.row[3]===role&&academy.status(s,p.id)!=='team');
 const terms=t?quote(s,t.id):null;
 return {room,role,friend:friend?.role===role?{p:friend}:null,
  academy:a?{p:F.profile(a.row),potential:a.potential,status:academy.status(s,a.id)}:null,
  market:t?{p:F.profile(t.row),potential:t.potential,quote:terms,walletAfter:terms.ok?s.coins-terms.fee:null}:null};
}
function recordCityRecruit(s,p,source){
 const chapter=s.campaign,debut=chapter?.results?.city;
 if(!debut||chapter.cityRecruit||!p||Squad.known(s,p.id)!==p||!Number.isSafeInteger(s.day)||s.day<debut.day)return false;
 const deal=s.marketHistory?.[0],trial=p.academyEntry;
 const academy=source==='academy'&&p.academy===true&&trial?.joinedDay===s.day&&[2,3].includes(trial.score);
 const market=source==='market'&&deal?.type==='in'&&deal.id===p.id&&deal.day===s.day&&Number.isSafeInteger(deal.fee)&&deal.fee>0;
 if(!academy&&!market)return false;
 chapter.cityRecruit={id:p.id,name:p.name,role:p.role,source,day:s.day,fee:market?deal.fee:0};
 return true;
}
function cityRecruit(s){
 const r=s.campaign?.cityRecruit,d=s.campaign?.results?.city;
 if(!d||!r||typeof r.id!=='string'||typeof r.name!=='string'||!['GK','DF','MF','FW'].includes(r.role)||
  !Number.isSafeInteger(r.day)||r.day<d.day||r.day>s.day||!Number.isSafeInteger(r.fee)||!(r.source==='academy'&&r.fee===0||r.source==='market'&&r.fee>0))return null;
 return {...r,available:!!Squad.known(s,r.id)};
}
const debutFields={goals:'Голы',completed:'Точные передачи',tackles:'Отборы',saves:'Сейвы'};
function debutStats(stats){
 return Object.fromEntries(Object.keys(debutFields).filter(k=>Number.isSafeInteger(stats?.[k])&&stats[k]>0).map(k=>[k,stats[k]]));
}
function recordCityRecruitDebut(s,m){
 const r=cityRecruit(s),c=s.campaign,l=s.league,row=l?.results?.at(-1);
 if(!r?.available||c.cityRecruitDebut||m?.official!==true||m.phase!=='FINISHED'||m.storyCity===true||
  typeof m.matchId!=='string'||!m.matchId||!row||row.matchId!==m.matchId||row.key!==m.fixture||row.day!==s.day||
  c.results.city.matchId===m.matchId||!Number.isSafeInteger(l.number)||l.number<1)return false;
 const p=[...(m.players??[]),...(m.exited??[])].find(x=>x.team===0&&x.id===r.id);
 const game=row.matches?.find(x=>x.home==='ray'||x.away==='ray');
 if(!p||!game)return false;
 const score=game.home==='ray'?[game.goalsHome,game.goalsAway]:[game.goalsAway,game.goalsHome];
 if(score.some(n=>!Number.isSafeInteger(n)||n<0))return false;
 c.cityRecruitDebut={id:r.id,matchId:m.matchId,day:row.day,season:l.number,round:l.results.length,score,stats:debutStats(m.playerStats?.[r.id])};
 return true;
}
function cityRecruitDebut(s,r=cityRecruit(s)){
 const d=s.campaign?.cityRecruitDebut;
 if(!r||!d||d.id!==r.id||typeof d.matchId!=='string'||!d.matchId||
  !Number.isSafeInteger(d.day)||d.day<r.day||d.day>s.day||!Number.isSafeInteger(d.season)||d.season<1||
  !Number.isSafeInteger(d.round)||d.round<1||!Array.isArray(d.score)||d.score.length!==2||d.score.some(n=>!Number.isSafeInteger(n)||n<0))return null;
 return {...d,contributions:Object.entries(debutStats(d.stats)).map(([k,count])=>({label:debutFields[k],count}))};
}
function sign(s,id){
 const q=quote(s,id);if(!q?.ok)return null;
 const o=find(id),p={...F.profile(o.row),last:s.day,potential:o.potential};
 Squad.ensure(s);
 if(F.postCoins(s,-q.fee,'Контракт · '+p.name,'market')!==-q.fee)return null;
 if(q.credit)s.campaign.cityTrialLoan.receipt.creditUsed=true;
 s.reserve.push(p);
 record(s,o,'in',q.fee);return p;
}
function cityTrialLoanOffer(s,id,fixture){
 const o=find(id),l=s.league;
 if(!o||!s.campaign?.results?.city||s.campaign.cityTrialLoan||s.pendingMatch||l?.number!==1||signed(s,id)||
    s.day<o.day||!fixture||fixture.key!=='L1-R'+(l.results.length+1)||fixture.round!==l.results.length+1||
    Squad.contractCount(s)>=limit||!Number.isSafeInteger(s.coins))return null;
 const fee=Math.ceil(o.fee*.12);
 return {fee,fixture:fixture.key,round:fixture.round,ok:s.coins>=fee,name:o.row[1]};
}
function takeCityTrialLoan(s,id,fixture){
 const q=cityTrialLoanOffer(s,id,fixture);if(!q?.ok)return null;
 const o=find(id),p={...F.profile(o.row),last:s.day,potential:o.potential,cityTrialLoan:q.fixture};
 Squad.ensure(s);
 if(F.postCoins(s,-q.fee,'Пробная аренда · '+p.name,'market')!==-q.fee)return null;
 s.reserve.push(p);
 s.campaign.cityTrialLoan={id:p.id,name:p.name,fixture:q.fixture,round:q.round,fee:q.fee};
 F.log(s,p.name+' в заявке до финального свистка тура '+q.round+'.');
 return p;
}
function finishCityTrialLoan(s,m,r){
 const q=s.campaign?.cityTrialLoan,row=s.league?.results?.at(-1),p=q&&Squad.known(s,q.id);
 if(!q||q.receipt||p?.cityTrialLoan!==q.fixture||m?.phase!=='FINISHED'||m.official!==true||m.fixture!==q.fixture||
    r?.id!==m.matchId||r.kind!=='league'||row?.key!==q.fixture||row.matchId!==m.matchId)return null;
 const played=[...m.players,...(m.exited??[])].some(x=>x.team===0&&x.id===p.id);
 s.reserve=s.reserve.filter(x=>x.id!==p.id);
 if(s.selected===p.id)s.selected='P09';
 if(s.captain===p.id)delete s.captain;
 if(s.suspensions)delete s.suspensions[p.id];
 for(const form of Object.keys(Squad.form))Squad.sheet(s,form);
 q.receipt={matchId:m.matchId,played,stats:played?debutStats(m.playerStats?.[p.id]):{}};
 F.log(s,p.name+' вернулся в свой клуб после пробного матча.');return q.receipt;
}
function exitQuote(s,id){
 const o=find(id);if(!o||!signed(s,id))return null;
 if(Squad.known(s,id)?.cityTrialLoan)return {ok:false,reason:'Игрок на пробной аренде, его нельзя продать'};
 if(Squad.loaned(s,id))return {ok:false,reason:'Дождись завершения аренды'};
 if(Squad.sheet(s).includes(id))return {ok:false,reason:'Сначала убери игрока из действующего стартового состава'};
 return {ok:true,fee:salePrice(o)};
}
function sell(s,id){
 const q=exitQuote(s,id);if(!q?.ok)return null;
 const o=find(id);s.reserve=s.reserve.filter(p=>p.id!==id);F.postCoins(s,q.fee,'Продажа · '+o.row[1],'market');
 for(const key of Object.keys(Squad.form))Squad.sheet(s,key);
 if(s.selected===id)s.selected=s.p[8].id;
 record(s,o,'out',q.fee);return q.fee;
}
function record(s,o,type,fee){
 s.marketHistory??=[];
 s.marketHistory.unshift({id:o.id,name:o.row[1],type,fee,day:s.day});
 s.marketHistory=s.marketHistory.slice(0,30);
 F.log(s,(type==='in'?'Подписан ':'Продан ')+o.row[1]+' · '+fee+' ◈');
}
return {limit,roster,find,signed,quote,cityShortlist,cityRecruit,recordCityRecruit,cityRecruitDebut,recordCityRecruitDebut,cityTrialLoanOffer,takeCityTrialLoan,finishCityTrialLoan,cityTrialLoanReport,cityTrialBuyCredit,sign,exitQuote,sell};
});
