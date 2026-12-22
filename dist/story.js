(function(root,factory){const c=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.League:require('./season'));if(typeof module==='undefined')root.Story=c;else module.exports=c})(globalThis,(F,League)=>{
const chapters=[
 {id:'locker',title:'Тишина перед свистком',place:'Раздевалка «Авроры»',guest:{id:'P10',name:'Рен Солнце'},scene:'За дверью уже слышна трибуна. Алекс шнурует бутсы второй раз. Рен садится рядом и кладёт на скамейку схему первого розыгрыша.',
 opening:'«Если на тебя сразу выйдут двое, я откроюсь чуть раньше. Но сперва скажи: что тебе сейчас нужно?»',
 unlock:()=>true, gate:'Доступна с первого дня', options:[
  {id:'breathe',label:'Сказать честно: «Мне нужно выдохнуть»',effects:{stress:-12,focus:8},reply:'Рен убрал схему. Они посидели молча, пока Алекс снова не услышал собственное дыхание.'},
  {id:'play',label:'Разобрать с Реном первую атаку',effects:{conf:10,bond:8,energy:-5},reply:'Рен отметил фланг на схеме. Алекс дважды проговорил комбинацию вслух и уже не боялся первого касания.'}
 ]},
 {id:'photos',title:'Кадр после матча',place:'Аллея у стадиона',guest:{id:'N02',name:'Эмилия'},scene:'Эмилия снимает пустеющие трибуны. Она показывает Алексу кадр, на котором он смотрит не на мяч, а на товарища по команде.',
 opening:'«Счёт на этом снимке не виден. Зато видно, что ты думал. Хочешь рассказать, о чём?»',
 unlock:s=>leaguePlayed(s)>=1,gate:'Сыграй один матч чемпионата и пройди предыдущую главу',options:[
  {id:'honest',label:'Рассказать о моменте, который выбил из игры',effects:{stress:-9,happy:6,conf:3},trust:4,reply:'Эмилия не стала разбирать ошибки. Алекс впервые за вечер смог назвать свой страх и отпустить его.'},
  {id:'listen',label:'Попросить её рассказать о своей выставке',effects:{happy:11,mot:6,energy:-4},trust:6,reply:'Разговор ушёл от счёта к её проекту. Алекс ушёл позже, но с желанием завтра снова выйти на поле.'}
 ]},
 {id:'rain',title:'Дождь не выбирает',place:'Тренировочное поле',guest:{id:'P20',name:'Крис Винд'},scene:'Крис бросает мокрую куртку на скамейку. Мяч остался у его бутсы. Пока дождь стучит по крыше, они решают, стоит ли возвращаться на поле.',
 opening:'«Сухое поле мы сегодня не закажем. Зато можем выбрать, с чего начнём»',
 unlock:s=>leaguePlayed(s)>=3,gate:'Сыграй три матча чемпионата и пройди предыдущую главу', options:[
  {id:'drill',label:'Доиграть несколько атак под дождём',effects:{focus:11,mot:7,energy:-12},reply:'Крис уходил в сторону при каждом рывке. К концу серии Алекс перестал смотреть на лужи и начал видеть линию передачи.'},
  {id:'recover',label:'Остановиться и сохранить силы к туру',effects:{energy:14,stress:-10},reply:'Алекс отдал последний мяч Крису и ушёл греться. На этот раз он не стал путать усталость с недостатком старания.'}
 ]},
 {id:'station',title:'Билет в другую лигу',place:'Перрон перед первым выездом',guest:{id:'P10',name:'Рен Солнце'},scene:'На табло новый город. Рен протягивает Алексу билет, а под ним лежит лист с именами незнакомой команды. В национальном чемпионате никто не знает их старых побед.',
 opening:'«Что скажем остальным перед первым выездом? Можно говорить про результат. А можно про то, как будем держаться вместе».',
 unlock:s=>League.ensure(s).level>=1,gate:'Выйди в национальный чемпионат и пройди предыдущую главу',options:[
  {id:'huddle',label:'Собрать команду и поговорить перед дорогой',effects:{bond:14,conf:7,energy:-5},reply:'На перроне они встали в круг. Рен заговорил первым, потом разговор продолжили остальные.'},
  {id:'journal',label:'Остаться наедине и записать свой план на матч',effects:{focus:12,stress:-8},reply:'Алекс записал три простых действия для первого тайма. Когда объявили посадку, незнакомое название уже не казалось угрозой.'}
 ]}
];
const labels={stress:'Стресс',focus:'Концентрация',conf:'Уверенность',bond:'Связь с командой',energy:'Энергия',happy:'Счастье',mot:'Мотивация'};
function leaguePlayed(s){const l=League.ensure(s),previous=s.leagueHistory?.length??0;return previous||l.number>1?14+l.results.length:l.results.length}
const find=id=>chapters.find(x=>x.id===id);
const entry=(s,id)=>s.storyHistory?.[id]??null;
const hero=s=>s.p.find(x=>x.id==='P09');
function normalizeHeroName(value){
 if(typeof value!=='string'||value.length>96)return null;
 const name=value.normalize('NFC').trim().replace(/ +/g,' ');
 return [...name].length<=24&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[ -][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*$/u.test(name)?name:null;
}
function heroAlias(s){return normalizeHeroName(s?.heroAlias);}
function nameHero(s,value){
 const name=normalizeHeroName(value),player=hero(s);
 if(!player||!name||s.pendingMatch)return false;
 s.heroAlias=name;player.name=name;return true;
}
function heroCopy(s,text){
 const name=heroAlias(s);if(!name)return text;
 const forms={
  'алекс':'','алекс рэй':'','алекса':'игрока','алекса рэя':'игрока','алексу':'игроку','алексу рэю':'игроку',
  'алексом':'игроком','алексом рэем':'игроком','алексе':'игроке','алексе рэе':'игроке'
 };
 return text.replace(/(?<![\p{L}\p{M}\p{N}])Алекс(?:а Рэя|у Рэю|ом Рэем|е Рэе| Рэй|ом|а|у|е)?(?![\p{L}\p{M}\p{N}])/giu,m=>{
  const f=forms[m.toLowerCase()];
  return f?f+' «'+name+'»':m==='АЛЕКС РЭЙ'?name.toLocaleUpperCase('ru-RU'):name;
 });
}
function status(s,id){
 const i=chapters.findIndex(x=>x.id===id);if(i<0||!hero(s))return 'locked';
 if(entry(s,id))return 'seen';
 if(i>0&&!entry(s,chapters[i-1].id))return 'locked';
 return chapters[i].unlock(s)?'ready':'locked';
}
function chapterProgress(s,id){
 const i=chapters.findIndex(x=>x.id===id);if(i<0||status(s,id)!=='locked'||!hero(s))return [];
 const out=[],prev=chapters[i-1];
 if(prev&&!entry(s,prev.id))out.push({kind:'story',label:'Пройди главу «'+prev.title+'».'});
 const required=id==='photos'?1:id==='rain'?3:null;
 if(required){
  const done=Math.min(required,leaguePlayed(s));
  if(done<required)out.push({kind:'league',label:'Матчи чемпионата: '+done+' из '+required+'.'});
 }else if(id==='station'&&League.ensure(s).level<1)out.push({kind:'league',label:'Нужно выйти в чемпионат страны.'});
 return out;
}
function next(s){return chapters.find(c=>status(s,c.id)!=='seen')??null}
function effects(p,option){
 const result=Object.entries(option.effects).map(([k,delta])=>({k,label:labels[k],from:p[k],to:F.clamp(p[k]+delta)}));
 if(option.trust){const from=F.bond(p,'emilia').trust;result.push({k:'emilia',label:'Доверие Эмилии',from,to:F.clamp(from+option.trust)})}
 return result
}
function choicePreview(p,option,weather){
 const delta=effects(p,option),shadow={...p};
 for(const d of delta)if(d.k!=='emilia')shadow[d.k]=d.to;
 return {delta,skills:[['pass','Пас'],['shot','Удар'],['tackle','Отбор']].map(([id,label])=>({
  id,label,before:F.skill(p,id,weather),after:F.skill(shadow,id,weather)
 }))};
}
function choose(s,id,optionId){
 if(status(s,id)!=='ready')return null;
 const c=find(id),o=c.options.find(x=>x.id===optionId);if(!o)return null;
 const p=hero(s),delta=effects(p,o);
 for(const d of delta){
  if(d.k==='emilia'){p.social??={};p.social.emilia={...F.bond(p,'emilia'),trust:d.to}}
  else p[d.k]=d.to;
 }
 const e={id:c.id,option:o.id,day:s.day,delta};
 s.storyHistory??={};s.storyHistory[id]=e;
 F.log(s,'Глава «'+c.title+'» · '+o.label);return e;
}
function callback(s,c){
 if(c.id==='photos')return entry(s,'locker')?.option==='breathe'?'Алекс вспоминает, что смог сказать Рену о волнении, и не пытается отшутиться.':'После разговора с Реном Алекс сначала ищет на снимке схему атаки, а потом замечает взгляд.';
 if(c.id==='station')return entry(s,'rain')?.option==='recover'?'На выезд Алекс берёт ту же привычку: отличать полезное усилие от усталости.':'На прошлом занятии Алекс научился искать передачу сквозь дождь. Теперь пытается так же спокойно прочитать новый календарь.';
 return '';
}
const road=[
 {id:'yard',title:'Двор без сетки',place:'Площадка за домами',rival:'Северный двор',arena:'garden',club:'nord',
  brief:'Старую площадку собираются закрыть. Рен собирает соседей на последний матч. София обещает рассказать о команде, если у неё будет план, что делать дальше.'},
 {id:'street',title:'Кубок районов',place:'Коробка под эстакадой',rival:'Мостовая',arena:'port',club:'ember',
  brief:'Районная лига даёт команде первую заявку. Соперник встречает у своих ворот и быстро уходит в контратаку. На трибуне ждёт городской тренер.'},
 {id:'city',title:'Городской клуб',brief:'Город предлагает место в чемпионате. Придётся собрать костяк, найти поле и решить, ради чего строить клуб.'},
 {id:'pro',title:'Путь в профессиональные лиги',brief:'Контракты, выезды и борьба за повышение. Победы помогают, но без состава и бюджета команда не удержится.'},
 {id:'national',title:'Национальный чемпионат',brief:'Первое повышение открывает чемпионат страны. Место ещё нужно удержать: при вылете команда вернётся в любители, но история первого повышения сохранится.'},
 {id:'world',title:'Мировой кубок',brief:'История команды становится известна далеко за пределами города. Трофей открывает двери, а не заканчивает карьеру.'},
 {id:'owner',title:'Два клуба, одна идея',brief:'Первый клуб остаётся дома. Второй приходится выкупать и поднимать: свой состав, бюджет и тренер. Дальше — сеть клубов и выпускники общей академии.'}
];
const routes={
 open:{title:'Открыть тренировки для двора',firstTask:'В первом туре ищи двух разных партнёров под пас. Оба получат уверенность к следующей игре.',effect:{bond:8,mot:5},result:'Команда открыла тренировку для двора и готовится к первой районной игре.'},
 trial:{title:'Договориться о просмотре',firstTask:'В первом туре тренер смотрит, заметишь ли ты хотя бы одного открывшегося партнёра. Тогда подсказка тренера добавит концентрации во втором туре, независимо от счёта.',effect:{conf:8,focus:5,energy:-5},result:'Алекс договорился, чтобы тренер посмотрел первую районную игру. Подготовка придала ему уверенности, но отняла силы.'}
};
const soloTargets=['left','right','middle'], soloLabels={left:'левый угол',middle:'центр',right:'правый угол'};
const invites={
 ren:{player:'P10',name:'Рен Солнце',line:'Рен приходит с насосом и звонит ребятам из соседнего дома. «Я позову ребят. Вместе решим, кто где сыграет».',effect:{bond:4}},
 leo:{player:'P06',name:'Лео Вега',line:'Лео берёт запасной мяч и зовёт ребят с тренировки. «Если защитник выйдет к тебе, я откроюсь сбоку».',effect:{conf:4}}
};
function prepareRoadIntro(s){
 const c=s.campaign;
 if(c?.version===1&&c.results&&!c.results.yard&&!c.results.street&&!s.pendingMatch){
  c.solo??={goals:0,attempts:0,invite:null};
  if(!Object.hasOwn(c.solo,'lesson'))c.solo.lesson=0;
  if(!Object.hasOwn(c,'yardSettings'))c.yardSettings={recruitRules:1};
  else if(!c.yardSettings.captain&&!c.yardSettings.role&&!Object.hasOwn(c.yardSettings,'recruitRules'))c.yardSettings.recruitRules=1;
 }
 if(c?.version===1&&c.results&&!c.results.street&&!s.pendingMatch&&!Object.hasOwn(c,'district'))
  c.district={version:1,group:[],knockout:[],state:'group'};
 return s;
}
const firstBalls={
 borrow:{name:'Одолжить мяч',cost:0,leadRoll:F.yardBallRoll('borrow'),text:'Сосед даёт мяч до темноты. Алекс обещает вернуть его после тренировки.'},
 repair:{name:'Починить свой мяч',cost:0,leadRoll:F.yardBallRoll('repair'),text:'Старый мяч остался у Алекса. В мастерской разрешили подкачать его бесплатно.'},
 buy:{name:'Купить подержанный мяч',cost:35,leadRoll:F.yardBallRoll('buy'),text:'На рынке Алекс замечает подержанный мяч. Теперь у него есть свой, но в кошельке на 35 монет меньше.'}
};
function beginRoad(s,duo=false){s.campaign={version:1,results:{},route:null,firstBall:{version:1},...(duo?{yardDuo:{version:1,games:[]}}:{})};return prepareRoadIntro(s);}
const yardIntentions=Object.freeze({
 team:Object.freeze({label:'Собрать своих',quote:'Двор нужен тем, кому больше негде играть.',benefit:'В первом матче 2×2 товарищ начнёт с большей уверенностью.'}),
 chance:Object.freeze({label:'Заслужить место на поле',quote:'Хочу, чтобы следующему новичку тоже было куда прийти.',benefit:'В первом матче 2×2 ты начнёшь с большей концентрацией.'})
});
function yardIntention(s){
 const id=s.campaign?.yardIntention;
 return Object.hasOwn(yardIntentions,id??'')?yardIntentions[id]:null;
}
function pickYardIntention(s,id){
 if(roadStage(s)!=='first-ball'||s.pendingMatch||!Object.hasOwn(yardIntentions,id))return false;
 if(s.campaign.yardIntention===id)return false;
 s.campaign.yardIntention=id;return true;
}
const yardReturnLines=Object.freeze({
 partner:Object.freeze({label:'Вернуть по низу',x:411,y:377,received:true}),
 line:Object.freeze({label:'Пас к бровке',x:300,y:460,received:false})
});
function openingBallReturn(s){
 if(roadStage(s)!=='first-ball'||s.pendingMatch)return null;
 const id=s.campaign.openingBallReturn;
 return {lines:yardReturnLines,selected:Object.hasOwn(yardReturnLines,id??'')?id:null};
}
function playOpeningBallReturn(s,id){
 const q=openingBallReturn(s);
 if(!q||!Object.hasOwn(q.lines,id)||q.selected===id||q.lines[q.selected]?.received)return false;
 s.campaign.openingBallReturn=id;return true;
}
const homeTouchTargets=Object.freeze({left:67,middle:120,right:173});
function homeTouch(s){
 if(roadStage(s)!=='first-ball'||s.pendingMatch)return null;
 const a=s.campaign.homeTouch,id=a?.aim;
 const last=a?.version===1&&Object.hasOwn(homeTouchTargets,id)?{aim:id,x:homeTouchTargets[id],hit:id==='middle'}:null;
 return {last,positions:homeTouchTargets};
}
function playHomeTouch(s,id){
 const q=homeTouch(s);
 if(!q||q.last?.hit||!Object.hasOwn(q.positions,id))return false;
 s.campaign.homeTouch={version:1,aim:id};return true;
}
function firstBallOffers(s){
 if(roadStage(s)!=='first-ball'||s.campaign.openingBallReturn!=='partner')return firstBalls;
 return {...firstBalls,buy:{...firstBalls.buy,cost:25,districtReferral:true,
  text:'По совету игрока со двора в лавке отложили подержанный мяч. Теперь у Алекса есть свой мяч за 25 монет вместо 35.'}};
}
function firstBallReferralPaid(s){
 const b=s.campaign?.firstBall;
 return b?.id==='buy'&&b.cost===25&&b.districtReferral===true&&s.campaign.openingBallReturn==='partner';
}
function pickFirstBall(s,id,interactive=false){
 const offers=firstBallOffers(s);
 const opt=Object.hasOwn(offers,id)?offers[id]:null;
 if(!opt||roadStage(s)!=='first-ball'||s.pendingMatch||!Number.isSafeInteger(s.coins)||s.coins<opt.cost)return false;
 if(opt.cost&&F.postCoins(s,-opt.cost,opt.districtReferral?'Пролог · мяч по рекомендации двора':'Пролог · первый мяч','career')!==-opt.cost)return false;
 s.campaign.firstBall={version:1,id,cost:opt.cost,day:s.day,ready:id!=='repair',...(id==='repair'&&interactive===true?{workshop:{air:0,test:null}}:{}),...(id==='borrow'&&interactive===true?{returnVisit:true}:{}),...(id==='buy'&&interactive===true?{shopOffer:true}:{}),...(opt.districtReferral?{districtReferral:true}:{})};F.log(s,heroCopy(s,opt.text));return true;
}
function workshopState(s){
 const q=s.campaign?.firstBall?.workshop;
 return roadStage(s)==='pump-ball'&&!s.pendingMatch&&q&&[0,1,2].includes(q.air)?{air:q.air,test:['soft','hard'].includes(q.test)?q.test:null}:null;
}
function workshopAction(s,action){
 const q=workshopState(s);
 if(!q||!['pump','vent','bounce'].includes(action))return false;
 const pump=s.campaign.firstBall.workshop;
 if(action==='pump'&&q.air<2){pump.air++;pump.test=null;return true;}
 if(action==='vent'&&q.air>0){pump.air--;pump.test=null;return true;}
 if(action!=='bounce')return false;
 if(q.air===1){
  s.campaign.firstBall.ready=true;
  pump.test='ready';
  F.log(s,'Проверка в мастерской: мяч упруго отскочил и держит воздух.');
 }else pump.test=q.air===0?'soft':'hard';
 return true;
}
function pumpFirstBall(s){
 if(roadStage(s)!=='pump-ball'||s.pendingMatch||workshopState(s))return false;
 s.campaign.firstBall.ready=true;F.log(s,'Старый мяч снова держит воздух. Можно идти к воротам.');return true;
}
function yardBallReceipt(s){
 const b=s.campaign?.firstBall;
 return roadStage(s)==='solo'&&!s.pendingMatch&&s.campaign.solo.attempts===0&&b?.version===1&&b.ready===true&&
  b.showReceipt===true&&Object.hasOwn(firstBalls,b.id)?b.id:null;
}
function deferYardBallReceipt(s){
 const b=s.campaign?.firstBall;
 if(roadStage(s)!=='solo'||s.pendingMatch||s.campaign.solo.attempts!==0||b?.version!==1||b.ready!==true||
  !Object.hasOwn(firstBalls,b.id))return false;
 b.showReceipt=true;return true;
}
function dismissYardBallReceipt(s){
 if(!yardBallReceipt(s))return false;
 delete s.campaign.firstBall.showReceipt;return true;
}
const firstShopReward=20;
function firstShopOffer(s){
 const b=s.campaign?.firstBall,d=s.campaign?.yardDuo;
 if(b?.id!=='buy'||b.shopOffer!==true||d?.version!==1||!Array.isArray(d.games)||!Number.isSafeInteger(b.cost)||![25,35].includes(b.cost))return null;
 const offer=yardBallReceipt(s)==='buy'&&!s.pendingMatch;
 return {offer,accepted:b.shopPledge===true,reward:firstShopReward,receipt:d.games[0]?.shop??null};
}
function acceptFirstShopOffer(s){
 const q=firstShopOffer(s);
 if(!q?.offer||q.accepted)return false;
 s.campaign.firstBall.shopPledge=true;return true;
}
function earlyBallVisit(s){
 const b=s.campaign?.firstBall;
 return b?.id==='borrow'&&b.returnVisit===true&&b.ready===true&&b.returned!==true&&b.returnLater!==true&&
    roadStage(s)==='invite'&&s.campaign.solo.goals===3&&!s.pendingMatch?{can:true}:null;
}
function chooseEarlyBallVisit(s,choice){
 if(!earlyBallVisit(s)||!['return','later'].includes(choice))return false;
 const b=s.campaign.firstBall;
 if(choice==='later'){b.returnLater=true;return true;}
 b.returned=true;b.keptYardPromise=true;
 F.log(s,'Мяч вернулся к соседу до вечерней игры. Он разрешил собрать ребят у ворот.');
 return true;
}
function borrowedBallReturn(s){
 const c=s.campaign,b=c?.firstBall;
 if(b?.version!==1||b.id!=='borrow'||b.ready!==true||c.solo?.lesson!==3)return null;
 if(b.returned===true)return 'returned';
 if(s.pendingMatch)return null;
 const stage=roadStage(s),score=c.results?.yard?.score;
 if((stage==='decision'||stage==='street'&&districtNext(s)?.districtKey==='D-G1')&&districtScore(score))return 'available';
 return ['yard-recruit','yard-captain','yard-role','yard'].includes(stage)?'available':null;
}
function yardMatchBall(s){
 const b=s.campaign?.firstBall;
 if(b?.version!==1||b.ready!==true||!Object.hasOwn(firstBalls,b.id))return null;
 return yardLoanGear(s)?.selected??(b.id==='borrow'?(b.returned===true&&b.returnedAfterMatch!==true?'team':'borrow'):b.id);
}
function giveBackBall(s){
 if(borrowedBallReturn(s)!=='available')return false;
 const stage=roadStage(s),after=stage==='decision'||stage==='street',b=s.campaign.firstBall;
 b.returned=true;if(after)b.returnedAfterMatch=true;if(stage==='street')b.returnedBeforeCup=true;
 F.log(s,heroCopy(s,stage==='street'?'По дороге на Кубок Алекс вернул соседу одолженный мяч.':after?'Алекс вернул соседу одолженный мяч после дворового дерби.':'Алекс вернул соседу мяч, как обещал. На матч команда принесёт свой.'));
 return true;
}
const soloLayouts=[{open:'left',keeper:'middle',barrier:'right'},{open:'right',keeper:'left',barrier:'middle'},{open:'middle',keeper:'right',barrier:'left'}];
function soloChallenge(goals){const q=soloLayouts[goals];return q?{...q}:null}
function soloReading(s){
 const solo=s.campaign?.solo,q=soloChallenge(solo?.goals);
 if(!q)return null;
 const read=solo.keeperRead;
 return read===solo.goals?{open:q.keeper,keeper:q.open,barrier:q.barrier,read:true}:q;
}
const soloLaneOrder=['left','middle','right'];
function soloWind(s){
 return s.campaign?.solo&&F.forecastWeather(s.day)==='ветер'?((s.day+s.campaign.solo.goals)%2===0?1:-1):0;
}
function soloArc(lane,drift){return soloLaneOrder[soloLaneOrder.indexOf(lane)+drift]??null;}
function soloShotOutcome(layout,lane,style){
 if(!lane)return 'wide';
 if(lane===layout.keeper)return 'keeper';
 if(lane===layout.barrier)return style==='loft'?'goal':'barrier';
 return style==='ground'?'goal':'high';
}
function soloGoalLanes(s){
 const q=s.campaign?.solo,count=q?.goals;
 if(!Number.isSafeInteger(count)||count<0||count>3)return [];
 return Array.isArray(q.goalLanes)&&q.goalLanes.length===count&&q.goalLanes.every(x=>Object.hasOwn(soloLabels,x))?
  [...q.goalLanes]:soloTargets.slice(0,count);
}
function soloShot(s,lane,style=null){
 if(roadStage(s)!=='solo'||yardBallReceipt(s)||!Object.hasOwn(soloLabels,lane)||![null,'ground','loft'].includes(style))return null;
 const x=s.campaign.solo,layout=style?soloReading(s):soloChallenge(x.goals);
 if(!layout)return null;
 const drift=style==='loft'?soloWind(s):0,landed=drift?soloArc(lane,drift):lane;
 const reason=style?soloShotOutcome(layout,landed,style):null;
 const hit=style?reason==='goal':lane===soloTargets[x.goals];
 x.attempts++;if(hit){x.goalLanes=[...soloGoalLanes(s),landed];x.goals++;delete x.keeperRead;
  if(style){x.technique??={};x.technique[style]??={attempt:x.attempts,lane:landed};}}else if(reason==='high'&&landed===layout.open&&!layout.read)x.keeperRead=x.goals;
 x.lastShot={lane,hit,goals:x.goals,attempt:x.attempts,...(style?{style,reason}:{}),...(drift?{drift,landed}:{}),...(layout.read?{read:true}:{})};
 return {hit,goals:x.goals,lane,...(style?{style,reason}:{}),...(drift?{drift,landed}:{}),...(layout.read?{read:true}:{})};
}
const soloMasterySkills={shot:'Удар',hold:'Контроль мяча'};
function soloTechniques(x){
 const clean=q=>Object.hasOwn(soloLabels,q?.lane??'')&&Number.isSafeInteger(q.attempt)&&q.attempt>0&&q.attempt<=x.attempts;
 const ground=clean(x.technique?.ground),loft=clean(x.technique?.loft);
 return ground&&loft&&x.technique.ground.attempt===x.technique.loft.attempt?[]:[...(ground?['ground']:[]),...(loft?['loft']:[])];
}
function soloTechniqueGoal(s){
 const x=s.campaign?.solo,p=hero(s);
 if(!x||!p||roadStage(s)!=='solo'||!Number.isSafeInteger(x.goals)||x.goals<0||x.goals>=3||
  !Object.keys(soloMasterySkills).some(id=>Number.isFinite(p.skills[id])&&p.skills[id]>=0&&p.skills[id]<100))return null;
 const styles=soloTechniques(x);
 return {styles,reachable:3-x.goals>=2-styles.length};
}
function soloMastery(s){
 const x=s.campaign?.solo,p=hero(s);
 if(!x||!p||x.goals!==3)return null;
 const done=x.mastery;
 if(done&&Object.hasOwn(soloMasterySkills,done.skill)&&Number.isFinite(done.before)&&Number.isFinite(done.after)&&
  done.before>=0&&done.after>=done.before&&done.after<=100)return {done:{...done,label:soloMasterySkills[done.skill]}};
 if(roadStage(s)!=='invite'||s.pendingMatch)return null;
 if(soloTechniques(x).length!==2)return null;
 const choices=Object.fromEntries(Object.entries(soloMasterySkills).flatMap(([id,label])=>{
  const before=p.skills?.[id];return Number.isFinite(before)&&before>=0&&before<100?[[id,{label,before,after:Math.min(100,before+1)}]]:[];
 }));
 return Object.keys(choices).length?{choices}:null;
}
function applySoloMastery(s,skill){
 const x=s.campaign?.solo,p=hero(s),preview=soloMastery(s);
 if(!x||!p||!preview?.choices||!Object.hasOwn(preview.choices,skill))return false;
 const {before,after}=preview.choices[skill];
 p.skills[skill]=after;x.mastery={skill,before,after};
 F.log(s,'Дворовая тренировка: '+soloMasterySkills[skill]+' +'+(after-before)+'.');
 return true;
}
function savedSoloShot(s){
 if(!['solo','invite'].includes(roadStage(s))||yardBallReceipt(s))return null;
 const solo=s.campaign.solo,shot=solo.lastShot;
 if(!shot||shot.attempt!==solo.attempts||shot.goals!==solo.goals||!Number.isSafeInteger(shot.attempt)||
  shot.attempt<Math.max(1,shot.goals)||typeof shot.hit!=='boolean'||!Object.hasOwn(soloLabels,shot.lane))return null;
 const round=solo.goals-(shot.hit?1:0),base=soloChallenge(round);
 const layout=base&&shot.read===true?{open:base.keeper,keeper:base.open,barrier:base.barrier,read:true}:base;
 if(!layout)return null;
 if(shot.style!==undefined){
  const drift=shot.drift??0;
  if(![-1,0,1].includes(drift)||drift&&shot.style!=='loft')return null;
  const landed=drift?soloArc(shot.lane,drift):shot.lane;
  if(!['ground','loft'].includes(shot.style)||drift&&landed!==shot.landed||soloShotOutcome(layout,landed,shot.style)!==shot.reason||shot.hit!==(shot.reason==='goal'))return null;
  return {lane:shot.lane,hit:shot.hit,goals:shot.goals,style:shot.style,reason:shot.reason,...(drift?{drift,landed}:{}),...(layout.read?{read:true}:{})};
 }
 if(shot.hit!==(shot.lane===layout.open))return null;
 return {lane:shot.lane,hit:shot.hit,goals:shot.goals};
}
function soloShotLayout(s){
 const shot=savedSoloShot(s);
 if(!shot?.style)return null;
 const q=soloChallenge(shot.goals-Number(shot.hit));
 return shot.read?{keeper:q.open,barrier:q.barrier}:{keeper:q.keeper,barrier:q.barrier};
}
function invitePreview(s,id){
 const p=hero(s),inv=Object.hasOwn(invites,id)?invites[id]:null;
 if(!p||!inv||roadStage(s)!=='invite'||!s.p.some(x=>x.id===inv.player))return null;
 const key=F.pairKey(p.id,inv.player),before=s.links?.[key]??0,toLink=Math.min(6,before+1);
 const changes=Object.entries(inv.effect).map(([k,value])=>{
  const before=p[k],after=F.clamp(before+value);
  return {key:k,label:labels[k],before,after,delta:after-before};
 });
 return {key,toLink,linkDelta:toLink-before,changes,training:lessons[id][0].title};
}
function inviteRoad(s,id){
 const plan=invitePreview(s,id);
 if(!plan)return false;
 const p=hero(s);
 for(const row of plan.changes)p[row.key]=row.after;
 s.links??={};s.links[plan.key]=plan.toLink;
 s.campaign.solo.invite=id;F.log(s,invites[id].line);return true;
}
function roadStage(s){
 const c=s.campaign;if(c?.version!==1||!c.results)return null;
 if(!c.results.yard&&c.solo){
  if(c.firstBall?.version===1&&c.solo.goals===0){
   if(!Object.hasOwn(firstBalls,c.firstBall.id??''))return 'first-ball';
   if(c.firstBall.id==='repair'&&c.firstBall.ready!==true)return 'pump-ball';
  }
  if(c.solo.goals<soloTargets.length)return 'solo';
  if(!Object.hasOwn(invites,c.solo.invite??''))return 'invite';
  if(Number.isInteger(c.solo.lesson)&&c.solo.lesson<3)return 'pair';
 }
 if(!c.results.yard){
  if(c.yardDuo?.version===1&&!yardDuoPlan(s))return 'yard-duo';
  const gear=yardLoanGear(s);if(gear&&!gear.selected)return 'yard-loan-gear';
  if(c.yardSettings?.recruitRules===1&&!Object.hasOwn(yardRecruits,c.yardSettings.recruit??''))return 'yard-recruit';
  if(c.yardSettings&&!Object.hasOwn(yardCaptains,c.yardSettings.captain??''))return 'yard-captain';
  if(c.yardSettings&&!Object.hasOwn(yardRoles,c.yardSettings.role??''))return 'yard-role';
  return 'yard';
 }
 if(!Object.hasOwn(routes,c.route??''))return 'decision';
 if(!c.results.street)return 'street';
 if(!Object.hasOwn(cityRoutes,c.city?.route??''))return 'city';
 return !c.results.city?'city-debut':League.nationalPromotion(s)?'national':'pro';
}
const progressionStages=Object.freeze(['Дом и двор','Первый мяч','Три удара','Первый товарищ','Игра в паре','Матч 2×2','Сбор команды','Первое дерби','Кубок районов','Город']);
function careerProgression(s){
 const stage=roadStage(s),c=s.campaign;
 if(!stage)return null;
 const mapping={'pump-ball':2,solo:3,invite:4,pair:5,'yard-duo':6,'yard-loan-gear':7,'yard-recruit':7,'yard-captain':7,'yard-role':7,yard:8,decision:9,street:9};
 const qualification=districtFinish(s);
 const cityAccess=['city','city-debut','pro','national'].includes(stage)&&qualification?
  c.results.street.guestSeason===1&&qualification.kind==='trial'?'guest':'admitted':null;
 const level=stage==='first-ball'?(c.firstBall?.introScene===2?2:1):cityAccess?10:mapping[stage]??9;
 return {level,name:progressionStages[level-1],cityAccess,commonWorld:false,stages:progressionStages};
}
const cityFestivalReward=90;
function cityFestival(s){
 if(!careerProgression(s)?.cityAccess)return null;
 const l=s.league,q=s.campaign.cityFestival;
 if(!q){
  const next=l?.number===1?League.fixture(l,l.results.length):null;
  const last=l?.number===1?League.fixture(l,l.results.length+1):null;
  return next&&last&&last.day<=s.day+6?{status:'offered',reward:cityFestivalReward}:null;
 }
 if(q.claimed===true)return {status:'claimed',count:2,reward:cityFestivalReward,deadline:q.deadline};
 const count=l?.number===q.season?new Set(l.results.slice(q.startIndex).filter(r=>
  typeof r.matchId==='string'&&r.matchId&&Number.isSafeInteger(r.day)&&r.day>=q.startDay&&r.day<=q.deadline).map(r=>r.matchId)).size:0;
 const completed=count>=2;
 return {status:completed?'ready':l?.number!==q.season||s.day>q.deadline?'missed':'active',
  count:Math.min(count,2),reward:cityFestivalReward,deadline:q.deadline};
}
function enterCityFestival(s){
 if(s.pendingMatch||cityFestival(s)?.status!=='offered')return false;
 s.campaign.cityFestival={season:s.league.number,startIndex:s.league.results.length,startDay:s.day,deadline:s.day+6};
 return true;
}
function claimCityFestival(s){
 if(s.pendingMatch||cityFestival(s)?.status!=='ready')return false;
 if(F.postCoins(s,cityFestivalReward,'Неделя дворов · премия города','event')!==cityFestivalReward)return false;
 s.campaign.cityFestival.claimed=true;
 return true;
}
const citySeasonEvents=Object.freeze({
 points:Object.freeze({label:'Рывок Заречья',rule:'Набери 4 очка за три тура',need:4,reward:120}),
 defence:Object.freeze({label:'Крепкий двор',rule:'Сыграй два матча на ноль за три тура',need:2,reward:120})
});
function citySeasonEvent(s){
 const l=s.league;
 if(!careerProgression(s)?.cityAccess||l?.level!==0||!Number.isSafeInteger(l.number)||l.number<2)return null;
 const id=l.number%2===0?'points':'defence',plan=citySeasonEvents[id],a=s.campaign.citySeasonEvent;
 const saved=a?.season===l.number,from=saved?a.from:l.results.length;
 if(!Number.isSafeInteger(from)||from<0||saved&&(a.id!==id||!Number.isSafeInteger(a.start)||a.deadline!==a.start+9))return null;
 const fixtures=[0,1,2].map(n=>League.fixture(l,from+n));
 if(fixtures.some(f=>!f))return null;
 const board=f=>({index:f.index,key:f.key,day:f.day,round:f.round,opponent:f.opponent.name,home:f.home==='ray'});
 if(!saved)return fixtures[2].day<=s.day+9?{id,plan,status:'offered',deadline:s.day+9,fixtures:fixtures.map(board)}:null;
 if(a.keys&&(!Array.isArray(a.keys)||a.keys.length!==3||!fixtures.every((f,i)=>f.key===a.keys[i])))return null;
 const stamp=f=>[f.opponent,f.day,f.home].join('|');
 if(a.schedule&&(!Array.isArray(a.schedule)||a.schedule.length!==3||!fixtures.every((f,i)=>stamp(board(f))===a.schedule[i])))return null;
 const used=new Set();let value=0;
 const schedule=fixtures.map(f=>{
  const r=l.results[f.index],base=board(f);
  if(!r)return {...base,state:s.day>a.deadline?'missed':'waiting'};
  if(r.key!==f.key||typeof r.matchId!=='string'||!r.matchId||used.has(r.matchId)||!Number.isSafeInteger(r.day)||r.day<a.start||r.day>a.deadline)return {...base,state:'missed'};
  const g=r.matches?.find(x=>x.home===f.home&&x.away===f.away);
  if(!g||![g.goalsHome,g.goalsAway].every(n=>Number.isSafeInteger(n)&&n>=0))return {...base,state:'missed'};
  used.add(r.matchId);
  const own=base.home?g.goalsHome:g.goalsAway,other=base.home?g.goalsAway:g.goalsHome;
  const earned=id==='points'?(own>other?3:own===other?1:0):Number(other===0);
  value+=earned;return {...base,state:'played',matchId:r.matchId,score:[own,other],earned,playedDay:r.day};
 });
 const status=a.claimed===true?'claimed':value>=plan.need?'ready':l.results.length>=from+3||s.day>a.deadline?'missed':'active';
 return {id,plan,status,value,played:used.size,deadline:a.deadline,fixtures:schedule};
}
function enterCitySeasonEvent(s){
 const q=citySeasonEvent(s);
 if(s.pendingMatch||q?.status!=='offered')return false;
 s.campaign.citySeasonEvent={season:s.league.number,id:q.id,from:s.league.results.length,start:s.day,deadline:q.deadline,keys:q.fixtures.map(f=>f.key),schedule:q.fixtures.map(f=>[f.opponent,f.day,f.home].join('|'))};return true;
}
function claimCitySeasonEvent(s){
 const q=citySeasonEvent(s);
 if(s.pendingMatch||q?.status!=='ready'||F.postCoins(s,q.plan.reward,q.plan.label+' · премия города','event')!==q.plan.reward)return false;
 s.campaign.citySeasonEvent.claimed=true;return true;
}
const yardLightsPrice=60;
function cityFestivalLights(s){
 if(cityFestival(s)?.status!=='claimed')return null;
 const l=s.league,q=s.campaign.cityFestival.lights;
 if(q)return {...q,installed:true};
 const f=l&&League.rounds(l).slice(l.results.length).map((_,i)=>League.fixture(l,l.results.length+i)).find(f=>f?.home==='ray');
 return f?{installed:false,price:yardLightsPrice,season:l.number,fixture:f.key,round:f.round,available:Number.isSafeInteger(s.coins)&&s.coins>=yardLightsPrice}:null;
}
function repairCityFestivalLights(s){
 const q=cityFestivalLights(s);
 if(s.pendingMatch||!q?.available||q.installed||F.postCoins(s,-q.price,'Неделя дворов · фонари площадки','event')!==-q.price)return false;
 s.campaign.cityFestival.lights={season:q.season,fixture:q.fixture,round:q.round};
 F.log(s,'Во дворе снова горят фонари. Перед домашним туром команда может спокойно провести вечернюю разминку.');
 return true;
}
function applyCityFestivalLights(s,m){
 const q=s.campaign?.cityFestival?.lights,l=s.league,f=q&&League.available(s);
 if(!q||!f||q.season!==l.number||q.fixture!==f.key||f.home!=='ray'||m?.official!==true||m.fixture!==f.key||m.gameDay!==s.day||m.yardLights)return false;
 const p=m.players?.find(x=>x.team===0&&x.id==='P09'&&x.entered===0);
 if(!p||!Number.isFinite(p.focus))return false;
 const focus=F.clamp(p.focus+6);
 m.yardLights={focus:focus-p.focus};p.focus=focus;
 return true;
}
const yardReturnChoices=Object.freeze({
 promise:{label:'Пообещать держать площадку открытой',stat:'mot',amount:3,metric:'Мотивация'},
 thanks:{label:'Поблагодарить первого товарища',stat:'conf',amount:3,metric:'Уверенность'}
});
function cityFestivalReturn(s){
 const q=cityFestivalLights(s);
 if(!q?.installed)return null;
 const event=s.campaign.cityFestival,receipt=event.reunion;
 const id=s.campaign.solo?.invite,first=Object.hasOwn(invites,id??'')?invites[id]:null;
 const friend=first&&Squad.known(s,first.player),p=hero(s);
 if(receipt&&Object.hasOwn(yardReturnChoices,receipt.choice)&&Number.isFinite(receipt.gain)&&receipt.gain>=0&&receipt.gain<=3)
  return {friend:first?.name??null,receipt:{...receipt,metric:yardReturnChoices[receipt.choice].metric}};
 const options=Object.entries(yardReturnChoices).flatMap(([choice,x])=>{
  const player=choice==='promise'?p:friend,v=player?.[x.stat];
  if(!Number.isFinite(v)||v<0||v>100)return [];
  return [{choice,label:x.label,metric:x.metric,player:choice==='thanks'?first.name:'Герой',gain:F.clamp(v+x.amount)-v}];
 });
 return {friend:first?.name??null,options};
}
function returnToCityYard(s,choice){
 const event=cityFestivalReturn(s),offer=event?.options?.find(q=>q.choice===choice);
 if(!offer||s.pendingMatch)return false;
 const def=yardReturnChoices[choice],p=choice==='promise'?hero(s):Squad.known(s,invites[s.campaign.solo.invite].player);
 p[def.stat]=F.clamp(p[def.stat]+offer.gain);
 s.campaign.cityFestival.reunion={choice,player:offer.player,gain:offer.gain};
 F.log(s,choice==='promise'?'Снова загорелись фонари, и теперь двор будет открыт для ребят.':'Первый товарищ услышал, что без его первого паса ничего бы не началось.');
 return true;
}
const citySponsorPlans=Object.freeze({
 team:{label:'Два адресата',rule:'Доведи точные передачи с игры до двух разных товарищей.',coins:75},
 win:{label:'Домашняя победа',rule:'Выиграй домашний матч.',coins:120}
});
function citySponsorOffer(s,f=League.next(s)){
 if(!careerProgression(s)?.cityAccess)return null;
 const l=s.league,q=s.campaign.citySponsor;
 if(q?.result)return {receipt:q.result,plan:q.plan};
 if(!f||l.number!==1||f.home!=='ray'||q&&q.fixture!==f.key)return null;
 return {fixture:f.key,plan:q?.plan??null};
}
function selectCitySponsor(s,id){
 const q=citySponsorOffer(s);
 if(!q||q.receipt||s.pendingMatch||id!=='none'&&!Object.hasOwn(citySponsorPlans,id))return false;
 if(id==='none'){if(!q.plan)return false;delete s.campaign.citySponsor;return true;}
 if(q.plan===id)return false;
 s.campaign.citySponsor={fixture:q.fixture,plan:id};return true;
}
function citySponsorReceivers(m,turns){
 const roster=new Set([...(m?.players??[]),...(m?.exited??[])].filter(p=>p.team===0).map(p=>p.id));
 return new Set((turns??[]).filter(t=>roster.has(t.actorId)&&roster.has(t.completedPass?.to)&&t.actorId!==t.completedPass.to&&
  ['pass','cross','through'].includes(t.completedPass.move)).map(t=>t.completedPass.to));
}
function citySponsorProgress(g){
 const m=g?.m,plan=m?.citySponsorPlan;
 if(!m?.official||!m.fixture||!Object.hasOwn(citySponsorPlans,plan))return '';
 if(plan==='team'){
  const turns=g.phase==='show'?(g.timeline??[]).filter(t=>t.event<g.serial-1):g.timeline;
  return 'Спонсор · адресаты '+Math.min(citySponsorReceivers(m,turns).size,2)+'/2';
 }
 const score=g.phase==='show'?g.fx?.before?.score:m.score;
 if(!Array.isArray(score)||score.length!==2)return '';
 return 'Спонсор · '+(score[0]>score[1]?'ведём':score[0]===score[1]?'ничья':'уступаем');
}
function citySponsorReport(s,r){
 const q=s.campaign?.citySponsor,record=q?.result;
 if(!record||record.match!==r?.id||record.fixture!==r.fixture||r.kind!=='league'||r.partial!==false||
    !Object.hasOwn(citySponsorPlans,q.plan)||!Array.isArray(r.score)||r.score.length!==2||
    !r.score.every((n,i)=>n===record.score?.[i])||!Number.isSafeInteger(record.count)||record.count<0||
    ![0,citySponsorPlans[q.plan].coins].includes(record.earned))return null;
 return {...record,plan:q.plan};
}
function settleCitySponsor(s,m,r){
 const q=s.campaign?.citySponsor,row=s.league?.results?.at(-1);
 const deal=q&&Object.hasOwn(citySponsorPlans,q.plan)?citySponsorPlans[q.plan]:null;
 if(!deal||q.result||m?.official!==true||m.phase!=='FINISHED'||m.fixture!==q.fixture||
    r?.kind!=='league'||r.partial!==false||row?.key!==q.fixture||row.matchId!==m.matchId||r.id!==m.matchId)return 0;
 const ours=row.matches?.find(x=>x.home==='ray');
 if(!ours||ours.goalsHome!==m.score[0]||ours.goalsAway!==m.score[1])return 0;
 const count=citySponsorReceivers(m,r.turns).size,won=ours.goalsHome>ours.goalsAway;
 const earned=(q.plan==='team'?count>=2:won)?F.postCoins(s,deal.coins,'Лавка у двора · спонсор','sponsor'):0;
 q.result={match:m.matchId,fixture:q.fixture,count,score:[...m.score],earned};
 return earned;
}
const cityRoutes={
 repair:{name:'Купить сетки и мячи',cost:90,changes:{mot:5,bond:5},text:'Ты вложил 90 монет в сетки и мячи для общего поля. Ребята помогли с установкой и пришли на тренировку всей командой.'},
 borrow:{name:'Договориться со школьным тренером',cost:0,changes:{focus:5,energy:-5},text:'Тренер одолжил инвентарь. Алекс сам развёз его по дворам: команда сберегла деньги, но Алекс немного устал.'}
};
function cityGearPreview(s,id){
 const x=Object.hasOwn(cityRoutes,id)?cityRoutes[id]:null,p=hero(s);
 if(!x||!p||roadStage(s)!=='city')return null;
 if(Object.keys(x.changes).some(k=>!Number.isFinite(p[k])||p[k]<0||p[k]>100))return null;
 return Object.fromEntries(Object.entries(x.changes).map(([k,v])=>[k,F.clamp(p[k]+v)-p[k]]));
}
function cityDecision(s,id){
 const x=Object.hasOwn(cityRoutes,id)?cityRoutes[id]:null,p=hero(s),delta=cityGearPreview(s,id);
 if(!delta||!Number.isSafeInteger(s.coins)||s.coins<x.cost)return false;
 if(x.cost&&F.postCoins(s,-x.cost,'Клуб · сетки и мячи','career')!==-x.cost)return false;
 for(const [k,v] of Object.entries(x.changes))p[k]=F.clamp(p[k]+v);
 s.campaign.city={route:id,day:s.day,cost:x.cost,delta};
 F.log(s,x.text);return true;
}
// A contract milestone starts with observed actions, not a scripted player reward.
const cityContributions={goals:'Голы',completed:'Точные передачи',tackles:'Отборы',saves:'Сейвы'};
function cityContribution(stats){
 return Object.fromEntries(Object.keys(cityContributions).flatMap(k=>Number.isSafeInteger(stats?.[k])&&stats[k]>0?[[k,stats[k]]]:[]));
}
const cityRolePlans={
 FW:{exercise:'aim',name:'Точность удара',stat:'goals',praise:'Алекс, ты нашёл момент для гола. На тренировке закрепим точность.'},
 MF:{exercise:'pass',name:'Точная передача',stat:'completed',praise:'Алекс, ты сохранял мяч передачами. Продолжим работу над пасом.'},
 DF:{exercise:'tackle',name:'Отбор без фола',stat:'tackles',praise:'Алекс, твой отбор помог команде. Отработаем этот приём.'},
 GK:{exercise:'keeper',name:'Реакция вратаря',stat:'saves',praise:'Алекс, ты выручил команду. Продолжим работу над реакцией.'}
};
const cityRoleLabels=Object.freeze({FW:'Забить гол',MF:'Сделать точную передачу',DF:'Выполнить отбор',GK:'Сделать сейв'});
function cityDebutTask(role){
 return Object.hasOwn(cityRolePlans,role)?{role,label:cityRoleLabels[role]}:null;
}
function cityDebutObjective(s,m){
 const league=s.league;
 if(roadStage(s)!=='city-debut'||m?.storyCity!==true||m.official!==true||!Array.isArray(league?.results)||typeof m.fixture!=='string'||!m.fixture||
    m.fixture!==League.fixture(league,league.results.length)?.key)return null;
 const current=m.players?.find(p=>p.team===0&&p.id==='P09');
 const p=current??m.exited?.find(p=>p.team===0&&p.id==='P09'),task=cityDebutTask(p?.role);
 if(!task)return null;
 return {...task,done:!!cityContribution(m.playerStats?.P09)[cityRolePlans[p.role].stat],off:!current||current.sentOff===true};
}
const cityDebutPlans=Object.freeze({
 team:Object.freeze(['Оставить как есть','Твой обычный командный план.']),
 block:Object.freeze(['Закрыть центр','Защита плотнее, свои пасы вперёд рискованнее. Один раз можно усилить перекрытие точной линии в центре.']),
 wide:Object.freeze(['Растянуть по флангам','Навесы точнее, короткий пас в центре сложнее. Если №9 удержит мяч, партнёр может один раз открыться на свободном краю.'])
});
function cityDebutFixture(s){
 const l=s.league;
 if(roadStage(s)!=='city-debut'||!Array.isArray(l?.results))return null;
 const f=League.fixture(l,l.results.length);
 return f?.round===1&&f.home==='ray'&&f.arena==='aurora'&&f.venue==='Аврора'&&f.opponent?.id==='metro'?f:null;
}
function cityDebutPlan(s,key){
 const f=cityDebutFixture(s),q=s.campaign?.city?.debutPlan;
 if(!f||f.key!==key)return null;
 return q?.fixture===key&&q.season===s.league.number&&Object.hasOwn(cityDebutPlans,q.plan)?q.plan:'team';
}
function pickCityDebutPlan(s,key,plan){
 const current=cityDebutPlan(s,key);
 if(s.pendingMatch||!current||!Object.hasOwn(cityDebutPlans,plan)||current===plan)return false;
 s.campaign.city.debutPlan={fixture:key,season:s.league.number,plan};return true;
}
function applyCityDebutPlan(s,m){
 if(m?.official!==true||m.storyCity!==true||m.rivalPlan!=='center')return false;
 const plan=cityDebutPlan(s,m.fixture);
 if(!plan||plan==='team')return false;
 m.playStyle=plan;m.cityOpeningPlan=plan;return true;
}
const cityAcademyGoals=Object.freeze({
 link:Object.freeze({label:'Два точных паса двум разным партнёрам',skill:'pass',skillLabel:'Пас'}),
 finish:Object.freeze({label:'Гол с игры от №9',skill:'shot',skillLabel:'Удар'})
});
function cityAcademyOffer(s,report){
 const f=cityDebutFixture(s),proof=auditionArchive(s,report),h=hero(s);
 if(!f||!proof||!Object.hasOwn(cityAcademyGoals,proof.key)||!Number.isFinite(h?.energy))return null;
 const x=s.campaign.city?.academyTrack,chosen=x?.fixture===f.key&&x.source===proof.matchId&&x.key===proof.key&&['academy','club'].includes(x.id)?x.id:null;
 return {fixture:f.key,source:proof.matchId,key:proof.key,chosen,energy:F.clamp(h.energy-4)-h.energy,...cityAcademyGoals[proof.key]};
}
function pickCityAcademy(s,report,id){
 const q=cityAcademyOffer(s,report);
 if(!q||q.chosen===id||s.pendingMatch||!['academy','club'].includes(id))return false;
 s.campaign.city.academyTrack={fixture:q.fixture,source:q.source,key:q.key,id};
 return true;
}
function applyCityAcademy(s,report,m){
 const q=cityAcademyOffer(s,report);
 if(q?.chosen!=='academy'||m?.storyCity!==true||m.official!==true||m.time!==0||m.fixture!==q.fixture||m.cityAcademy)return false;
 const p=m.players?.find(p=>p.team===0&&p.id==='P09'&&p.entered===0);
 if(!p||!Number.isFinite(p.energy))return false;
 const after=F.clamp(p.energy-4);
 m.cityAcademy={source:q.source,key:q.key,energy:after-p.energy};p.energy=after;
 return true;
}
function cityAcademyProgress(g){
 const key=g?.m?.cityAcademy?.key,goal=Object.hasOwn(cityAcademyGoals,key??'')?cityAcademyGoals[key]:null;
 if(!goal||g.timelinePartial===true||!Array.isArray(g.timeline))return null;
 const events=new Set(),recipients=new Set(),rows=[];
 for(const t of g.timeline){
  if(t?.actorId!=='P09'||!Number.isSafeInteger(t.event)||t.event<1||events.has(t.event)||!Number.isSafeInteger(t.minute)||t.minute<0||t.minute>150)continue;
  const p=t.completedPass;
  if(key==='link'){
   if(typeof p?.to!=='string'||p.to==='P09'||recipients.has(p.to)||!['pass','through','cross'].includes(p.move)||
      !g.m.players?.some(x=>x.team===0&&x.id===p.to)&&!g.m.exited?.some(x=>x.team===0&&x.id===p.to))continue;
   recipients.add(p.to);
  }else if(t.goal!=='our'||t.academyGoal!==true)continue;
  events.add(t.event);rows.push({event:t.event,minute:t.minute});
  if(rows.length===(key==='link'?2:1))break;
 }
 const needed=key==='link'?2:1;
 return {label:goal.label,done:rows.length===needed,count:rows.length,needed,rows};
}
function settleCityAcademy(s,report,g){
 const m=g?.m,r=s.campaign?.results?.city,city=s.campaign?.city,track=city?.academyTrack,proof=m?.cityAcademy;
 if(!proof||city?.academyResult||track?.id!=='academy'||track.source!==proof.source||track.key!==proof.key||m.fixture!==track.fixture||
    m.storyCity!==true||m.official!==true||m.phase!=='FINISHED'||r?.matchId!==m.matchId||report?.kind!=='league'||report.partial!==false||
    report.id!==r.matchId||report.fixture!==r.fixture||!districtScore(report.score)||!r.score.every((x,i)=>x===report.score[i]))return null;
 const q=cityAcademyProgress({...g,timeline:report.turns}),h=hero(s),goal=cityAcademyGoals[proof.key],before=h?.skills?.[goal?.skill];
 if(!q||!Number.isFinite(before)||before<0||before>100)return null;
 const after=q.done?Math.min(100,before+2):before;
 if(q.done)h.skills[goal.skill]=after;
 return city.academyResult={matchId:report.id,key:proof.key,before,after,done:q.done,count:q.count,needed:q.needed,proof:q.rows};
}
function cityAcademyResult(s,report){
 const r=s.campaign?.city?.academyResult,c=s.campaign?.results?.city,goal=Object.hasOwn(cityAcademyGoals,r?.key??'')?cityAcademyGoals[r.key]:null;
 if(!goal||r.matchId!==c?.matchId||report&&(report.kind!=='league'||report.id!==r.matchId||report.fixture!==c.fixture)||
    !Number.isFinite(r.before)||!Number.isFinite(r.after)||r.before<0||r.after>100||
    r.needed!==(r.key==='link'?2:1)||!Number.isSafeInteger(r.count)||r.count<0||r.count>r.needed||r.done!==(r.count===r.needed)||
    r.after!==(r.done?Math.min(100,r.before+2):r.before))return null;
 const rows=report?.partial===false&&Array.isArray(report.turns)&&Array.isArray(r.proof)&&r.proof.length===r.count?r.proof:[];
 const evidence=rows.filter((x,i)=>Number.isSafeInteger(x?.event)&&x.event>0&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=150&&
  rows.findIndex(y=>y?.event===x.event)===i&&report.turns.filter(t=>t?.event===x.event).length===1&&
  report.turns.some(t=>t.event===x.event&&t.minute===x.minute&&t.actorId==='P09'&&
   (r.key==='link'?['pass','through','cross'].includes(t.completedPass?.move)&&typeof t.completedPass.to==='string'&&t.completedPass.to!=='P09':t.academyGoal===true&&t.goal==='our')));
 const distinct=r.key!=='link'||new Set(evidence.map(x=>report.turns.find(t=>t.event===x.event).completedPass.to)).size===evidence.length;
 return {...r,label:goal.label,skillLabel:goal.skillLabel,evidence:distinct&&evidence.length===rows.length?evidence:[]};
}
function recordCity(s,m){
 if(roadStage(s)!=='city-debut'||m.storyCity!==true||m.phase!=='FINISHED')return false;
 const l=League.ensure(s),row=l.results.at(-1),game=row?.matches?.find(x=>x.home==='ray'||x.away==='ray');
 if(!game||row.matchId!==m.matchId||row.key!==m.fixture)return false;
 const [a,b]=game.home==='ray'?[game.goalsHome,game.goalsAway]:[game.goalsAway,game.goalsHome];
 const played=[...(m.players??[]),...(m.exited??[])].find(p=>p.team===0&&p.id==='P09');
 const role=played&&Object.hasOwn(cityRolePlans,played.role)?played.role:null;
 const contribution=played?cityContribution(m.playerStats?.P09):null;
 s.campaign.results.city={matchId:m.matchId,fixture:m.fixture,season:l.number,day:row.day,score:[a,b],outcome:a>b?'win':a===b?'draw':'loss',...(contribution&&Object.keys(contribution).length?{contribution}:{}),...(role?{role}:{})};
 F.log(s,'Первый городской тур сыгран. Дальше — работа на весь сезон.');return true;
}
function cityTrialProgress(s){
 const c=s.campaign?.results?.city,l=s.league;
 if(!c||c.season!==l?.number||!Object.hasOwn(cityRolePlans,c.role))return null;
 const row=l.results?.find(r=>r.key===c.fixture&&r.matchId===c.matchId&&r.day===c.day),g=row?.matches?.find(x=>x.home==='ray'||x.away==='ray');
 if(!g)return null;
 const actual=g.home==='ray'?[g.goalsHome,g.goalsAway]:[g.goalsAway,g.goalsHome];
 if(!actual.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&c.score?.[i]===n))return null;
 const plan=cityRolePlans[c.role],lesson=c.roleTraining;
 const trained=lesson?.exercise===plan.exercise&&Number.isSafeInteger(lesson.day)&&lesson.day>=c.day&&lesson.day<=s.day&&Number.isSafeInteger(lesson.score)&&lesson.score>=80&&lesson.score<=100;
 const later=c.roleContribution;
 const laterRow=later&&l.results.find(r=>r.key===later.fixture&&r.matchId===later.matchId&&r.day===later.day&&r.day>=c.day&&r.key!==c.fixture);
 const useful=Object.hasOwn(cityContribution(c.contribution),plan.stat)||Boolean(laterRow&&cityContribution(later.stats)[plan.stat]);
 return {role:c.role,exercise:plan.exercise,name:plan.name,played:true,useful,trained,ready:useful&&trained};
}
function cityRoleObjective(s){
 const q=cityTrialProgress(s);if(!q)return null;
 return cityDebutTask(q.role);
}
function cityMatchObjective(s,m){
 const q=cityTrialProgress(s),l=s.league;
 if(!q||q.useful||m?.official!==true||m.storyCity||m.fixture!==League.fixture(l,l.results.length)?.key)return null;
 const rightRole=[...(m.players??[]),...(m.exited??[])].some(p=>p.team===0&&p.id==='P09'&&p.role===q.role);
 if(!rightRole)return null;
 const stat=cityRolePlans[q.role].stat,goal=cityRoleObjective(s);
 return {label:goal.label,done:!!cityContribution(m.playerStats?.P09)[stat]};
}
function cityRoleMilestones(s){
 const q=cityTrialProgress(s);
 if(!q)return null;
 const c=s.campaign.results.city,l=s.league,stat=cityRolePlans[q.role].stat;
 const initial=cityContribution(c.contribution)[stat];
 const linked=!initial&&c.roleContribution?.stats?.[stat]?c.roleContribution:null;
 const src=initial?c:linked;
 const index=src&&q.useful?l.results.findIndex(x=>x.key===src.fixture&&x.matchId===src.matchId&&x.day===src.day):-1;
 const result=index>=0?l.results[index]:null;
 return {match:result?{round:result.round??index+1,index,label:cityContributions[stat],count:initial??cityContribution(src.stats)[stat]}:null,
  drill:q.trained?{day:c.roleTraining.day,score:c.roleTraining.score}:null};
}
function cityMatchCredit(s,matchId){
 const evidence=cityRoleMilestones(s)?.match;
 if(!evidence||typeof matchId!=='string'||!matchId||s.league.results[evidence.index]?.matchId!==matchId)return null;
 return {label:evidence.label,count:evidence.count};
}
function recordCityFollowup(s,m){
 const q=cityTrialProgress(s),c=s.campaign?.results?.city,row=s.league?.results?.at(-1);
 if(!q||q.useful||m.phase!=='FINISHED'||m.official!==true||!row||row.key===c.fixture||row.key!==m.fixture||row.matchId!==m.matchId||row.day!==s.day)return false;
 const p=[...(m.players??[]),...(m.exited??[])].find(p=>p.team===0&&p.id==='P09'&&p.role===c.role);
 const stats=p&&cityContribution(m.playerStats?.P09);
 if(!stats?.[cityRolePlans[c.role].stat])return false;
 c.roleContribution={fixture:row.key,matchId:row.matchId,day:row.day,stats};
 return true;
}
function recordCityTraining(s,id,exercise,score){
 const q=cityTrialProgress(s);
 if(!q||q.trained||id!=='P09'||q.exercise!==exercise||!Number.isFinite(score)||score<.8||score>1)return false;
 const league=s.league,fixture=League.fixture(league,league.results.length);
 s.campaign.results.city.roleTraining={exercise,day:s.day,score:Math.round(score*100),...(fixture?{target:{key:fixture.key,season:league.number}}:{})};
 return true;
}
const cityPracticeSkills=Object.freeze({FW:'shot',MF:'pass',DF:'tackle',GK:'save'});
function cityTrainingBoost(s,key){
 const q=cityTrialProgress(s),league=s.league,target=s.campaign?.results?.city?.roleTraining?.target;
 if(!q?.trained||typeof key!=='string'||!key||target?.key!==key||target.season!==league.number||
    League.fixture(league,league.results.length)?.key!==key)return null;
 return {fixture:key,role:q.role,skill:cityPracticeSkills[q.role],bonus:3};
}
function matchCityTraining(s,m){
 const q=m?.official===true&&!m.storyCity?cityTrainingBoost(s,m.fixture):null;
 return q&&m.players?.some(p=>p.team===0&&p.id==='P09'&&p.role===q.role&&p.entered===0)?q:null;
}
const awayPrepPlans=Object.freeze({
 normal:Object.freeze({label:'Обычная дорога',note:'Без изменений.',energy:0,focus:0}),
 rest:Object.freeze({label:'Выспаться в дороге',note:'До +8 сил, −5 концентрации: больше запаса на рывки, но хуже точность.',energy:8,focus:-5}),
 scout:Object.freeze({label:'Разобрать игру соперника',note:'До +10 концентрации, −7 сил: точнее действия с мячом, но меньше запаса на рывки.',energy:-7,focus:10})
});
function firstNationalAway(s){
 const l=s.league,promotion=League.nationalPromotion(s);
 if(l?.level!==1||promotion?.number!==l.number-1)return null;
 const away=League.rounds(l).map((_,i)=>League.fixture(l,i)).find(f=>f.away==='ray');
 return away&&away.index>=l.results.length?away:null;
}
function stationFixture(s){
 const f=firstNationalAway(s);return f&&status(s,'station')!=='locked'?f:null;
}
function awayPrepContext(s,key){
 const l=s.league,f=l&&League.fixture(l,l.results.length);
 if(!f||f.key!==key||!s.campaign)return null;
 if(firstNationalAway(s)?.key===key)return {kind:'debut',fixture:f};
 // Preparation for the city's first trip follows a played home debut, never an exhibition or a seeded table.
 if(l.number===1&&l.level===0&&f.index===1&&f.away==='ray'&&League.fixture(l,0)?.home==='ray'&&cityDebrief(s,true)?.round===1)
  return {kind:'city-first',fixture:f};
 // The first away result opens preparation for later trips in the same calendar.
 if(![1,2].includes(l.calendarPattern)||f.away!=='ray')return null;
 const previous=League.fixture(l,f.index-1)?.away==='ray'?League.fixture(l,f.index-1):League.fixture(l,f.index-2);
 const result=previous&&l.results[previous.index];
 if(previous?.away!=='ray'||result?.key!==previous.key||
    !result.matches?.some(x=>x.home===previous.home&&x.away==='ray'))return null;
 return {kind:'double',fixture:f,previous};
}
function awayPrep(s,key){
 if(!awayPrepContext(s,key))return null;
 const l=s.league,r=s.campaign.awayPrep;
 return r?.fixture===key&&r?.season===l.number&&Object.hasOwn(awayPrepPlans,r.plan)?r.plan:'normal';
}
function pickAwayPrep(s,key,plan){
 const current=awayPrep(s,key);
 if(s.pendingMatch||!current||current===plan||!Object.hasOwn(awayPrepPlans,plan))return false;
 s.campaign.awayPrep={fixture:key,season:s.league.number,plan};return true;
}
function awayPrepImpact(player,plan){
 if(!Object.hasOwn(awayPrepPlans,plan)||!Number.isFinite(player?.energy)||!Number.isFinite(player?.focus))return null;
 const q=awayPrepPlans[plan],energy=F.clamp(player.energy+q.energy),focus=F.clamp(player.focus+q.focus);
 return {label:q.label,energy,focus,energyDelta:energy-player.energy,focusDelta:focus-player.focus};
}
function applyAwayPrep(s,m){
 if(m?.official!==true||m.awayPrep||m.fixture!==League.available(s)?.key||m.gameDay!==s.day)return false;
 const plan=awayPrep(s,m.fixture),p=m.players?.find(p=>p.team===0&&p.id==='P09'&&p.entered===0);
 if(!plan||plan==='normal'||!p||!Number.isFinite(p.energy)||!Number.isFinite(p.focus))return false;
 const q=awayPrepImpact(p,plan);if(!q)return false;
 m.awayPrep={plan,label:q.label,energy:q.energyDelta,focus:q.focusDelta};
 p.energy=q.energy;p.focus=q.focus;return true;
}
function nationalEntry(s,fixture){
 const l=s.league,first=League.nationalPromotion(s);
 if(!l||l.level!==1||l.results.length!==0||first?.number!==l.number-1)return null;
 const match=fixture??League.fixture(l,0);
 if(!match||match.index!==0||match.key!==League.fixture(l,0)?.key)return null;
 return {fixture:match,promotion:first,season:l.number};
}
const nationalPlans=Object.freeze({
 regular:Object.freeze(['План клуба','Сохраняет настроенную командную тактику.']),
 block:Object.freeze(['Удержать центр','Плотнее защита, рискованнее передачи вперёд.']),
 wide:Object.freeze(['Играть через края','Точнее навесы, сложнее короткие пасы в центре.'])
});
function nationalPlan(s,key){
 const entry=nationalEntry(s);
 if(!entry||entry.fixture.key!==key)return null;
 const q=s.campaign?.nationalPlan;
 return q?.fixture===key&&q.season===entry.season&&Object.hasOwn(nationalPlans,q.plan)?q.plan:'regular';
}
function pickNationalPlan(s,key,plan){
 const current=nationalPlan(s,key);
 if(!s.campaign||s.pendingMatch||!current||current===plan||!Object.hasOwn(nationalPlans,plan))return false;
 s.campaign.nationalPlan={fixture:key,season:s.league.number,plan};return true;
}
function applyNationalPlan(s,m){
 if(m?.official!==true||m.storyCity||m.nationalOpeningPlan||m.fixture!==League.available(s)?.key||m.gameDay!==s.day)return false;
 const plan=nationalPlan(s,m.fixture);
 if(!plan||plan==='regular')return false;
 m.playStyle=plan;m.nationalOpeningPlan=plan;return true;
}
const nationalTasks=Object.freeze({
 regular:Object.freeze({label:'Отдать точные пасы двум разным партнёрам',needed:2}),
 block:Object.freeze({label:'Чисто отобрать мяч в центральной полосе',needed:1}),
 wide:Object.freeze({label:'Довести пас до партнёра на фланге',needed:1})
});
function nationalTask(s,m){
 if(m?.official!==true||m.storyCity||m.fixture!==League.available(s)?.key||m.gameDay!==s.day)return null;
 return nationalPlan(s,m.fixture);
}
const nationalAfterOptions=Object.freeze({
 yard:Object.freeze({label:'Позвонить во двор',stat:'conf',amount:5}),
 team:Object.freeze({label:'Остаться на разбор',stat:'focus',amount:6})
});
function nationalAfterMoment(s,key){
 const l=s.league,result=League.nationalDebut(s),from=l?.results?.[0],next=League.next(s);
 if(!l||l.level!==1||l.results.length!==1||!result?.matchId||from?.matchId!==result.matchId||l.number!==result.season||
    !next||next.index!==1||key!==next.key)return null;
 const drafted=s.campaign?.nationalAfter,pick=drafted?.source===result.matchId&&drafted.fixture===next.key&&Object.hasOwn(nationalAfterOptions,drafted.pick)?drafted.pick:null;
 const won=result.score[0]>result.score[1],draw=result.score[0]===result.score[1];
 return {source:result.matchId,fixture:next,result,pick,line:won?'В раздевалке шумно. Из Заречья пришло сообщение: «Смотрели до свистка. Площадка светится».':draw?'После ничьей никто не спешит уходить. Из двора звонят: «Ну что, на новом поле мяч такой же?»':'В раздевалке тихо. Из Заречья пришло сообщение: «Один матч ничего не решает. Свет во дворе горит».',options:nationalAfterOptions};
}
function pickNationalAfter(s,key,pick){
 const moment=nationalAfterMoment(s,key);
 if(!moment||s.pendingMatch||moment.pick===pick||!Object.hasOwn(nationalAfterOptions,pick))return false;
 s.campaign.nationalAfter={source:moment.source,fixture:key,pick};return true;
}
function applyNationalAfter(s,m){
 if(m?.official!==true||m.storyCity||m.nationalAfter||m.fixture!==League.available(s)?.key||m.gameDay!==s.day)return false;
 const moment=nationalAfterMoment(s,m.fixture),option=nationalAfterOptions[moment?.pick];
 const p=m.players?.find(p=>p.team===0&&p.id==='P09'&&p.entered===0);
 if(!option||!p||!Number.isFinite(p[option.stat]))return false;
 const old=p[option.stat];p[option.stat]=F.clamp(old+option.amount);
 m.nationalAfter={pick:moment.pick,fixture:m.fixture,stat:option.stat,amount:p[option.stat]-old};return true;
}
// The scene reads the settled league receipt, never the provisional pitch score.
function cityDebrief(s,archive=false){
 const c=s.campaign?.results?.city,l=s.league;
 if(!c||!Array.isArray(l?.results)||c.season!==l.number||!archive&&c.day!==s.day)return null;
 const index=archive?l.results.findIndex(r=>c.day===r.day&&c.fixture===r.key&&c.matchId===r.matchId):l.results.length-1;
 const row=l.results[index];
 if(!row||c.day!==row.day||c.fixture!==row.key||c.matchId!==row.matchId)return null;
 const game=row.matches?.find(g=>g.home==='ray'||g.away==='ray');
 if(!game)return null;
 const score=game.home==='ray'?[game.goalsHome,game.goalsAway]:[game.goalsAway,game.goalsHome];
 if(!score.every(g=>Number.isSafeInteger(g)&&g>=0)||c.score?.[0]!==score[0]||c.score?.[1]!==score[1])return null;
 const standing=League.standings(archive?{...l,results:l.results.slice(0,index+1)}:l).find(x=>x.id==='ray');
 if(!standing)return null;
 const role=Object.hasOwn(cityRolePlans,c.role)?cityRolePlans[c.role]:null;
 const coachPlan=role?{exercise:role.exercise,name:role.name,score:cityRoleMilestones(s)?.drill?.score??null,praise:Number.isSafeInteger(c.contribution?.[role.stat])&&c.contribution[role.stat]>0?role.praise:null}:null;
 return {matchId:c.matchId,coachPlan,score,round:row.round??index+1,points:standing.pts,rank:standing.rank,outcome:score[0]>score[1]?'win':score[0]===score[1]?'draw':'loss',
  contributions:Object.entries(cityContribution(c.contribution)).map(([k,count])=>({label:cityContributions[k],count}))};
}
const cityAfterOptions=Object.freeze({
 partner:Object.freeze({label:'Разобрать матч с товарищем',amount:6,cost:4}),
 rest:Object.freeze({label:'Отдохнуть перед выездом',amount:6,cost:0})
});
function cityAfterMoment(s,key){
 const l=s.league,f=League.next(s),r=cityDebrief(s,true),friend=invites[s.campaign?.solo?.invite]?.player??'P10';
 if(!r||r.round!==1||l.level!==0||l.results.length!==1||!f||f.key!==key||f.index!==1||!s.p?.some(p=>p.id===friend))return null;
 const choice=s.campaign.cityAfter;
 const pick=choice?.source===r.matchId&&choice.fixture===key&&choice.friend===friend&&Object.hasOwn(cityAfterOptions,choice.pick)?choice.pick:null;
 const lines={win:'«Хорошо начали. На выезде нам так легко не дадут развернуться».',draw:'«Первое очко наше. Давай разберём, где могли выиграть».',loss:'«Счёт уже не изменить. На выезде попробуем не терять друг друга из виду».'};
 return {source:r.matchId,fixture:key,friend,name:s.p.find(p=>p.id===friend).name,pick,options:cityAfterOptions,line:lines[r.outcome]};
}
function pickCityAfter(s,key,pick){
 const q=cityAfterMoment(s,key);
 if(!q||s.pendingMatch||q.pick===pick||!Object.hasOwn(q.options,pick))return false;
 s.campaign.cityAfter={source:q.source,fixture:key,friend:q.friend,pick};return true;
}
function applyCityAfter(s,m){
 if(m?.official!==true||m.cityAfter||m.fixture!==League.available(s)?.key||m.gameDay!==s.day)return false;
 const q=cityAfterMoment(s,m.fixture),opt=q?.options[q.pick];
 const h=m.players?.find(p=>p.team===0&&p.id==='P09'&&p.entered===0),p=m.players?.find(p=>p.team===0&&p.id===q?.friend&&p.entered===0);
 if(!opt||!h||!Number.isFinite(h.energy)||q.pick==='partner'&&(!p||!Number.isFinite(p.focus)||h.energy<opt.cost))return false;
 const energy=F.clamp(h.energy+(q.pick==='rest'?opt.amount:-opt.cost));
 const focus=q.pick==='partner'?F.clamp(p.focus+opt.amount):null;
 m.cityAfter={pick:q.pick,friend:q.friend,energy:energy-h.energy,focus:focus===null?0:focus-p.focus};
 h.energy=energy;if(focus!==null)p.focus=focus;
 return true;
}
const lessons={
 ren:[
  {title:'Пас в ноги',text:'Рен остался ниже мяча. Отдай ему короткий пас, чтобы не потерять владение.',answer:'feet',choices:[['feet','Пас в ноги'],['lead','Пас ему за спину']],leadTarget:[9,44],our:[55,56],friend:[25,66],open:[25,66],ball:[55,56]},
  {title:'Откройся справа',text:'Рен принял. Выбеги справа от конуса: там он сможет вернуть мяч.',answer:'right',choices:[['right','Открыться справа'],['centre','Остаться за конусом']],our:[55,56],friend:[25,66],open:[77,31],ball:[25,66]},
  {title:'Бей после обратного паса',text:'Рен вернул мяч. Теперь порази свободный угол ворот.',answer:'shot',choices:[['hold','Удержать мяч'],['shot','Пробить в угол']],our:[77,31],friend:[25,66],open:[77,12],ball:[77,31]}
 ],
 leo:[
  {title:'Пас на ход',text:'Лео побежал в свободный коридор. Направь мяч туда, куда он добежит, а не туда, где был.',answer:'lead',choices:[['feet','Пас в ноги'],['lead','Пас на ход']],our:[45,71],friend:[73,51],open:[82,32],ball:[45,71]},
  {title:'Откройся слева',text:'Лео получил мяч. Уйди влево от конуса, там он найдёт тебя обратным пасом.',answer:'left',choices:[['centre','Остаться за конусом'],['left','Открыться слева']],our:[45,71],friend:[82,32],open:[24,30],ball:[82,32]},
  {title:'Бей после обратного паса',text:'Лео вернул мяч. Ворота открыты, пробей в свободный угол.',answer:'shot',choices:[['hold','Удержать мяч'],['shot','Пробить в угол']],our:[24,30],friend:[82,32],open:[24,12],ball:[24,30]}
 ]
};
const friendHelp={
 ren:{task:'Подкачать мяч Рену',joint:'Устроить открытую тренировку вместе',
  thanks:'Рен: «Спасибо, что заметил. Если меня накроют, скажу, куда отдать пас».',
  shared:'Рен: «Расставим ворота вместе. Пусть и ребята со двора попробуют пробить».',
  later:'Рен приводит ребят: «Если Алекс обещает помочь, он приходит первым».'},
 leo:{task:'Помочь Лео разложить конусы',joint:'Устроить открытую тренировку вместе',
  thanks:'Лео: «Спасибо! Я покажу, где открываться, а ты говори, когда готов пасовать».',
  shared:'Лео: «Давай оставим коридор пошире, чтобы ребята тоже выучили этот пас».',
  later:'Лео берёт на себя разминку: «Алекс помог мне с тренировкой. Теперь моя очередь».'}
};
function friendPrep(s){
 const x=s.campaign?.solo;
 if(!x||!Object.hasOwn(friendHelp,x.invite??''))return null;
 const plan=friendHelp[x.invite],saved=x.help,p=hero(s),inv=invites[x.invite];
 const can=!!(p&&s.p.some(q=>q.id===inv.player)&&roadStage(s)==='pair'&&x.lesson===0&&!saved&&!s.pendingMatch);
 const key=can?F.pairKey(p.id,inv.player):null,trust=can?F.bond(p,inv.player).trust:0,link=can?s.links?.[key]??0:0;
 const delta=can?Object.fromEntries(['friend','together'].map(kind=>[kind,{
  trust:F.clamp(trust+(kind==='friend'?8:4))-trust,link:Math.min(6,link+(kind==='together'?2:1))-link
 }])):null;
 const recorded=saved?.delta;
 const applied=recorded&&Number.isFinite(recorded.trust)&&recorded.trust>=0&&recorded.trust<=8&&[0,1,...(saved.kind==='together'?[2]:[])].includes(recorded.link)?
  {trust:recorded.trust,link:recorded.link}:null;
 const action=['friend','together'].includes(saved?.kind)?saved.kind:null;
 return {plan,action,receipt:action==='friend'?plan.thanks:action==='together'?plan.shared:null,can,delta,applied};
}
function helpFriend(s,kind){
 const info=friendPrep(s),x=s.campaign?.solo,inv=x&&invites[x.invite],p=hero(s);
 if(!info?.can||!Object.hasOwn(info.delta,kind))return false;
 const delta=info.delta[kind],k=F.pairKey(p.id,inv.player);
 p.social??={};const old=F.bond(p,inv.player);
 p.social[inv.player]={...old,trust:old.trust+delta.trust};
 s.links??={};s.links[k]=(s.links[k]??0)+delta.link;
 x.help={kind,day:s.day,delta};F.log(s,kind==='friend'?info.plan.thanks:info.plan.shared);
 return true;
}
function pairFinishForecast(s){
 const x=s.campaign?.solo,inv=x&&invites[x.invite],p=hero(s);
 if(!inv)return null;
 const key=F.pairKey('P09',inv.player),n=s.links?.[key],from=Number.isInteger(n)&&n>=0&&n<=6?n:0;
 const trust=p?F.bond(p,inv.player).trust:null;
 const meter=(before,points)=>Number.isFinite(before)?{before,after:F.clamp(before+points),delta:F.clamp(before+points)-before}:null;
 return {key,from,to:Math.min(6,from+1),shot:meter(p?.conf,4),layoff:meter(trust,6)};
}
function pairScene(s){
 if(roadStage(s)!=='pair')return null;
 const x=s.campaign.solo;
 const q=lessons[x.invite]?.[x.lesson]??null;
 return q&&x.lesson===2?{...q,title:'Кто завершит связку?',text:'Мяч вернулся. Можно пробить самому или отдать под удар товарищу.',finishForecast:pairFinishForecast(s),
  choices:[['hold','Удержать мяч'],['shot','Пробить самому · уверенность героя'],['layoff','Отдать под удар · доверие друга']]}:q;
}
function savedPairPass(s){
 if(!pairScene(s))return null;
 const x=s.campaign.solo;
 if(!Number.isInteger(x.lesson)||x.lesson<1||x.lesson>2||!Object.hasOwn(lessons,x.invite??''))return null;
 const move=lessons[x.invite][x.lesson-1]?.answer;
 return move==='feet'||move==='lead'?move:move==='right'||move==='left'?'return':null;
}
function pairChoice(s,id){
 const q=pairScene(s);
 if(!q||!q.choices.some(([key])=>key===id))return null;
 if(q.answer!==id&&!(q.answer==='shot'&&id==='layoff'))return {ok:false,done:false};
 const x=s.campaign.solo; x.lesson++;
 const done=x.lesson===3;
 if(done){const inv=invites[x.invite],{key,from:before,to:after,shot,layoff}=q.finishForecast;
  s.links??={};
  s.links[key]=after;x.pairReceipt={friend:x.invite,before,after};
  const p=hero(s);
  if(p&&id==='shot'&&shot){
   p.conf=shot.after;x.pairFinish={id,delta:shot.delta};
  }else if(p&&id==='layoff'&&layoff){
   p.social??={};const old=F.bond(p,inv.player);
   p.social[inv.player]={...old,trust:layoff.after};x.pairFinish={id,delta:layoff.delta};
  }
  F.log(s,'Первая связка выучена · '+(heroAlias(s)??'Алекс')+' и '+inv.name);
 }
 return {ok:true,done};
}
function pairFinishNote(s){
 const x=s.campaign?.solo,q=x?.pairFinish,r=invites[x?.invite];
 if(x?.lesson!==3||!r||!q||!Number.isFinite(q.delta)||q.delta<0)return '';
 return q.id==='shot'&&q.delta<=4?'Ты пробил сам. Уверенность '+(q.delta?'+'+q.delta:'уже на максимуме')+'.':
  q.id==='layoff'&&q.delta<=6?'Ты отдал под удар. '+r.name+': доверие '+(q.delta?'+'+q.delta:'уже на максимуме')+'.':'';
}
function pairFinishReplay(s){
 if(roadStage(s)!=='yard-recruit'||s.pendingMatch||!pairFinishNote(s)||!pairReceipt(s))return null;
 const x=s.campaign.solo,q=lessons[x.invite]?.[2];
 return q?{from:[...q.ball],friend:[...q.friend],goal:[...q.open],layoff:x.pairFinish.id==='layoff'}:null;
}
function pairReceipt(s){
 const x=s.campaign?.solo,r=x?.pairReceipt;
 if(!r||x.lesson!==3||!Object.hasOwn(invites,x.invite??'')||r.friend!==x.invite||
  !Number.isInteger(r.before)||r.before<0||r.before>6||r.after!==Math.min(6,r.before+1))return null;
 return {friend:invites[r.friend].name,before:r.before,after:r.after,delta:r.after-r.before};
}
function yardSupport(s){
 const x=s.campaign?.solo,id=x?.invite;
 if(x?.lesson!==3||x.pairFinish?.id!=='layoff'||!Object.hasOwn(invites,id??''))return null;
 const inv=invites[id],p=hero(s);
 return p&&s.p.some(q=>q.id===inv.player)&&F.bond(p,inv.player).trust>=6?{id:inv.player,name:inv.name}:null;
}
function yardFinishDrill(s){
 const x=s.campaign?.solo,f=x?.pairFinish;
 if(x?.lesson!==3||f?.id!=='shot'||!Number.isFinite(f.delta)||f.delta<0||f.delta>4||!Object.hasOwn(invites,x.invite??''))return null;
 const mate=invites[x.invite];
 return hero(s)&&s.p.some(p=>p.id===mate.player)?{id:mate.player,name:mate.name}:null;
}
function yardTrainingLink(s){
 const x=s.campaign?.solo,id=x?.invite;
 if(x?.lesson!==3||!Object.hasOwn(invites,id??'')||!hero(s)||!s.p.some(p=>p.id===invites[id].player))return null;
 const level=s.links?.[F.pairKey('P09',invites[id].player)];
 return Number.isSafeInteger(level)&&level>=0&&level<=6?{id,level}:null;
}
function settleYardLink(s,report){
 const c=s.campaign,r=c?.results?.yard,link=yardTrainingLink(s);
 if(!link||c.yardLinkGrowth||report?.kind!=='yard'||report.id!==r?.matchId||report.partial===true||
  !Array.isArray(r?.score)||r.score.length!==2||!Array.isArray(report.turns)||!Array.isArray(report.score)||report.score.length!==2||report.score.some((n,i)=>n!==r.score[i]))return null;
 const mate=invites[link.id],pass=report.turns.find(turn=>turn?.actorId==='P09'&&turn.completedPass?.to===mate.player&&
  ['pass','through','cross'].includes(turn.completedPass.move)&&Number.isSafeInteger(turn.event)&&turn.event>0&&Number.isSafeInteger(turn.minute)&&turn.minute>=0&&turn.minute<=120);
 if(!pass)return null;
 const after=Math.min(6,link.level+1);
 s.links[F.pairKey('P09',mate.player)]=after;
 c.yardLinkGrowth={matchId:report.id,friend:link.id,before:link.level,after,event:pass.event,minute:pass.minute};
 return yardLinkGrowth(s);
}
function yardLinkGrowth(s){
 const c=s.campaign,q=c?.yardLinkGrowth;
 if(!q||q.matchId!==c.results?.yard?.matchId||!Object.hasOwn(invites,q.friend)||q.friend!==c.solo?.invite||
  !Number.isSafeInteger(q.before)||q.before<0||q.before>6||q.after!==Math.min(6,q.before+1)||
  !Number.isSafeInteger(q.minute)||q.minute<0||q.minute>120||!Number.isSafeInteger(q.event)||q.event<1)return null;
 return {friend:invites[q.friend].name,minute:q.minute,before:q.before,after:q.after};
}
const yardRecruits={
 dan:{player:'P02',name:'Позвать Дана Рока',line:'Дан усилит линию защиты. В ворота встанет Никита, запасной с соседнего двора.',standInFor:'P01',local:['Y101','Никита Белов',24,'GK',65,'спокойный','солнце','дождь']},
 kai:{player:'P01',name:'Позвать Кая Шторма',line:'Кай хорошо ловит мяч и уверен под дождём. Защиту подстрахует Саша из соседней команды.',standInFor:'P02',local:['Y102','Саша Волин',23,'DF',67,'спокойный','солнце','гроза']}
};
const yardCaptains={
 kai:{player:'P01',name:'Кай Шторм',brief:'Вратари: спасение +3',skill:'save',roles:['GK'],line:'Первые четыре хода: +3 к спасению у нашего вратаря. Шанс сейва не гарантируется.'},
 dan:{player:'P02',name:'Дан Рок',brief:'Защитники: отбор +3',skill:'tackle',roles:['DF'],line:'Первые четыре хода: +3 к отбору у наших защитников. Защищаться всё равно нужно вручную.'},
 ren:{player:'P10',name:'Рен Солнце',brief:'Полузащита и атака: пас +3',skill:'pass',roles:['MF','FW'],line:'Первые четыре хода: +3 к пасу у полузащитников и нападающих. Кому пасовать, решаешь ты.'}
};
const yardRoles={
 forward:{role:'FW',style:'counter',name:'Алекс завершает атаки',line:'Алекс идёт ближе к воротам. Команда рано открывается под пас на ход, но ей сложнее удерживать мяч.'},
 midfield:{role:'MF',style:'possession',name:'Алекс ведёт розыгрыш',line:'Алекс опускается в полузащиту, Тео идёт вперёд. Команда чаще поддерживает короткий пас; передачи на ход рискованнее.'}
};
const yardRoleGoals={forward:'Забей героем с игры',midfield:'Отдай героем точный пас с игры'};
function yardRoleGoal(role){return Object.hasOwn(yardRoleGoals,role??'')?yardRoleGoals[role]:null;}
function yardRoleProgress(g){
 const m=g?.m,role=m?.yardRole==='FW'?'forward':m?.yardRole==='MF'?'midfield':null,label=yardRoleGoal(role);
 if(m?.storyFixture!=='yard'||m.yardRoleGoalRule!==1||!label)return null;
 const rows=Array.isArray(g.timeline)?g.timeline:[];
 const marked=rows.find(x=>x.actorId==='P09'&&Number.isSafeInteger(x.event)&&x.event>=0&&
  (role==='midfield'?['pass','through','cross'].includes(x.completedPass?.move)&&x.completedPass?.to&&x.completedPass.to!=='P09':
    x.goal==='our'&&x.yardRoleGoal==='forward'));
 return {label,done:!!marked,event:marked?.event??null,known:!!marked||g.timelinePartial!==true};
}
function yardRoleReview(report){
 if(report?.kind!=='yard'||!Array.isArray(report.turns)||!['FW','MF'].includes(report.yardRole))return null;
 const progress=yardRoleProgress({m:{storyFixture:'yard',yardRoleGoalRule:1,yardRole:report.yardRole},
  timeline:report.turns,timelinePartial:report.partial!==false});
 if(!progress.done)return progress.known?{label:progress.label,done:false}:null;
 const rows=report.turns.filter(x=>x.event===progress.event),minute=rows[0]?.minute;
 return rows.length===1&&Number.isSafeInteger(minute)&&minute>=0&&minute<=150?{label:progress.label,done:true,minute,event:progress.event}:null;
}
function yardRoleStake(s,role){
 const skill=role==='forward'?'shot':role==='midfield'?'pass':null,before=skill?hero(s)?.skills?.[skill]:null;
 if(!Number.isFinite(before)||before<0||before>100)return null;
 return {skill,label:skill==='shot'?'Удар':'Пас',before,after:Math.min(100,before+1)};
}
function settleYardRoleReward(s,report){
 const c=s.campaign,r=c?.results?.yard,review=yardRoleReview(report),p=hero(s);
 if(!p||!r||c.yardRoleReward||report?.yardRoleReward!==1||report.id!==r.matchId||report.day!==r.day||
  report.partial!==false||!districtScore(report.score)||!districtScore(r.score)||report.score.some((n,i)=>n!==r.score[i])||!review?.done)return null;
 const stake=yardRoleStake(s,report.yardRole==='FW'?'forward':'midfield');
 if(!stake)return null;
 const {skill,before,after}=stake;
 p.skills[skill]=after;
 c.yardRoleReward={matchId:report.id,minute:review.minute,event:review.event,skill,before,after};
 if(after>before)F.log(s,'Личная задача дерби: '+(skill==='shot'?'удар':'пас')+' +'+(after-before)+'.');
 return yardRoleReward(s,report);
}
function yardRoleReward(s,report){
 const c=s.campaign,q=c?.yardRoleReward,r=c?.results?.yard,review=yardRoleReview(report);
 if(!q||!r||report?.yardRoleReward!==1||report.id!==q.matchId||r.matchId!==q.matchId||
  !review?.done||q.minute!==review.minute||q.event!==review.event||q.skill!==(report.yardRole==='FW'?'shot':'pass')||
  !Number.isFinite(q.before)||q.before<0||q.before>100||q.after!==Math.min(100,q.before+1))return null;
 return {label:q.skill==='shot'?'Удар':'Пас',before:q.before,after:q.after,minute:q.minute};
}
function yardRecruitPreview(s,id,weather=null){
 if((roadStage(s)!=='yard-recruit'&&!canReviseYardRole(s))||s.campaign.yardSettings?.recruitRules!==1||!Object.hasOwn(yardRecruits,id))return null;
 const choice=yardRecruits[id],p=s.p.find(x=>x.id===choice.player);
 if(!p)return null;
 const local=F.profile(choice.local);
 const keeper=p.role==='GK'?p:local,defender=p.role==='DF'?p:local;
 const save=keeper.skills?.save,tackle=defender.skills?.tackle;
 if(![keeper.ovr,defender.ovr,save,tackle].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return null;
 const adjusted=typeof weather==='string'&&Object.hasOwn(F.weather,weather)?
  {save:Math.round(F.skill(keeper,'save',weather,0)),tackle:Math.round(F.skill(defender,'tackle',weather,0))}:null;
 return {keeper:keeper.ovr,defender:defender.ovr,keeperName:keeper.name,defenderName:defender.name,save,tackle,
  ...(adjusted&&Number.isFinite(adjusted.save)&&Number.isFinite(adjusted.tackle)?{adjusted}:{})};
}
function yardRecruitSwap(s,weather=null){
 if(!canReviseYardRole(s))return null;
 const z=s.campaign.yardSettings;
 if(z.recruitRules!==1||Object.keys(yardDuoRecruitList(s)).length<2||!Object.hasOwn(yardRecruits,z.recruit??''))return null;
 const id=z.recruit==='kai'?'dan':'kai',stats=yardRecruitPreview(s,id,weather),current=yardRecruitPreview(s,z.recruit,weather);
 return stats&&current?{id,name:yardRecruits[id].name,stats,current,needsCaptain:z.captain===z.recruit}:null;
}
function reviseYardRecruit(s,id){
 const offer=yardRecruitSwap(s);
 if(!offer||offer.id!==id)return false;
 const z=s.campaign.yardSettings;
 z.recruit=id;if(offer.needsCaptain)delete z.captain;
 return true;
}
function yardCaptainChoices(s){
 const recruit=s.campaign?.yardSettings?.recruit;
 return recruit==='kai'?{kai:yardCaptains.kai,ren:yardCaptains.ren}:{dan:yardCaptains.dan,ren:yardCaptains.ren};
}
function pickYard(s,slot,id){
 const roster=slot==='recruit'?yardDuoRecruitList(s):slot==='captain'?yardCaptainChoices(s):slot==='role'?yardRoles:null;
 if(!roster||!Object.hasOwn(roster,id)||roadStage(s)!=='yard-'+slot)return false;
 const choice=roster[id];
 if(choice.player&&!s.p.some(p=>p.id===choice.player))return false;
 s.campaign.yardSettings[slot]=id;
 return true;
}
function reviseYardCaptain(s,id){
 if(!canReviseYardRole(s))return false;
 const z=s.campaign.yardSettings,choices=yardCaptainChoices(s);
 if(id===z.captain||!Object.hasOwn(choices,id)||!s.p.some(p=>p.id===choices[id].player))return false;
 z.captain=id;return true;
}
function canReviseYardRole(s){
 return !s.pendingMatch&&roadStage(s)==='yard'&&Object.hasOwn(yardRoles,s.campaign?.yardSettings?.role??'');
}
function reviseYardRole(s){
 if(!canReviseYardRole(s))return false;
 delete s.campaign.yardSettings.role;
 return true;
}
function applyYardSetup(s,m){
 const z=s.campaign?.yardSettings;
 if(!(roadStage(s)==='yard'||roadStage(s)==='street'&&m.storyDistrictKey)||!z||!Object.hasOwn(yardRoles,z.role??'')||!Object.hasOwn(yardCaptains,z.captain??''))return false;
 const choice=yardRoles[z.role],captain=yardCaptains[z.captain],a=F.get(m,'P09'),theo=F.get(m,'P08');
 const localKickoff=roadStage(s)==='yard'&&m.time===0&&m.owner&&m.ball&&Number.isFinite(m.ball.x)&&Number.isFinite(m.ball.y);
 const kickoffPoint=localKickoff?{x:m.ball.x,y:m.ball.y}:null,openingOwner=localKickoff?F.get(m,m.owner):null;
 if(!a||!theo||!F.get(m,captain.player))return false;
 if(choice.role==='MF'){
  for(const key of ['role','slot','x','y','hx','hy'])[a[key],theo[key]]=[theo[key],a[key]];
  m.owner=a.id;m.control=a.id;
  m.ball={x:a.x,y:a.y,vx:0,vy:0};
 }
 const recruit=z.recruitRules===1?yardRecruits[z.recruit]:null;
 if(recruit){
  const local=m.players.findIndex(q=>q.id===recruit.standInFor&&q.team===0);
  if(local<0||m.players[local].id===captain.player||!F.get(m,recruit.player))return false;
  const slot=m.players[local],p=F.profile(recruit.local);
  m.players[local]={...p,team:0,slot:slot.slot,number:slot.number,x:slot.x,y:slot.y,hx:slot.hx,hy:slot.hy,spent:0};
  m.yardRecruit=recruit.player;
 }
 if(kickoffPoint){
  if(openingOwner&&openingOwner!==a){openingOwner.x=openingOwner.hx;openingOwner.y=openingOwner.hy;}
  Object.assign(a,kickoffPoint);m.owner=a.id;m.control=a.id;m.starter=a.id;m.ball={...kickoffPoint,vx:0,vy:0};
 }
 m.captain=captain.player;m.playStyle=choice.style;m.yardRole=choice.role;
 if(m.storyFixture==='yard'){
  m.yardRoleGoalRule=1;
  if(m.yardCaptainCallEnabled===true)m.yardCaptainCall={captain:captain.player,skill:captain.skill,roles:[...captain.roles]};
 }
 return true;
}
const districtClubs={
 ray:'Двор Рэя',bridge:'Мостовая',park:'Фонари',tram:'Трамвайщики',
 lantern:'Южный парк',port:'Северная гавань',academy:'Городская академия'
};
const districtRounds=[
 {id:'street',districtKey:'D-G1',title:'Группа · тур 1',place:'Коробка под эстакадой',opponent:'bridge',club:'ember',arena:'port',tactics:'high',other:['park','tram',1,1]},
 {id:'street',districtKey:'D-G2',title:'Группа · тур 2',place:'Сад фонарей',opponent:'park',club:'sora',arena:'garden',tactics:'possession',other:['bridge','tram',2,1]},
 {id:'street',districtKey:'D-G3',title:'Группа · тур 3',place:'Трамвайный двор',opponent:'tram',club:'river',arena:'aurora',tactics:'wide',other:['bridge','park',1,2]},
 {id:'street',districtKey:'D-SF',title:'Полуфинал',place:'Сад фонарей',opponent:'lantern',club:'tide',arena:'garden',tactics:'block',knockout:true},
 {id:'street',districtKey:'D-F',title:'Финал',place:'Северный порт',opponent:'port',club:'nord',arena:'port',tactics:'counter',knockout:true},
 {id:'street',districtKey:'D-TRY',title:'Открытый городской просмотр',place:'Площадка академии',opponent:'academy',club:'metro',arena:'aurora',tactics:'center'}
];
const districtScore=score=>Array.isArray(score)&&score.length===2&&score.every(n=>Number.isSafeInteger(n)&&n>=0);
function districtSaveValid(s){
 const a=s.campaign?.district;
 if(a?.version!==1||!Array.isArray(a.group)||a.group.length>3||!Array.isArray(a.knockout))return false;
 for(let i=0;i<a.group.length;i++){
  const row=a.group[i];
  if(row?.key!==districtRounds[i].districtKey||!districtScore(row?.score))return false;
 }
 return Array.from(a.knockout).every(row=>row&&districtScore(row.score)&&(row.penalties==null||districtScore(row.penalties)));
}
function districtStandings(rounds){
 const table=Object.fromEntries(['ray','bridge','park','tram'].map((id,i)=>[id,{id,name:districtClubs[id],i,p:0,gf:0,ga:0,pts:0}]));
 const line=(home,away,forHome,forAway)=>{const a=table[home],b=table[away];a.p++;b.p++;a.gf+=forHome;a.ga+=forAway;b.gf+=forAway;b.ga+=forHome;
  a.pts+=forHome>forAway?3:forHome===forAway?1:0;b.pts+=forAway>forHome?3:forHome===forAway?1:0;};
 for(let i=0;i<Math.min(3,rounds.length);i++){
  const q=districtRounds[i],r=rounds[i];line('ray',q.opponent,...r.score);line(...q.other);
 }
 return Object.values(table).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.i-b.i)
  .map((x,i)=>({...x,rank:i+1}));
}
function districtTable(s){
 return districtStandings(districtSaveValid(s)?s.campaign.district.group:[]);
}
function districtQualification(s,fixture,score){
 const next=districtNext(s);
 if(next?.districtKey!=='D-G3'||fixture?.id!==next.id||fixture.districtKey!==next.districtKey||
   !districtScore(score)||score.some(n=>n>99))return null;
 const table=districtStandings([...s.campaign.district.group,{score}]),team=table.find(x=>x.id==='ray');
 const [home,away,h,v]=next.other;
 return {rank:team.rank,points:team.pts,qualifies:team.rank<=2,parallel:{home:districtClubs[home],away:districtClubs[away],score:[h,v]}};
}
function districtCalendar(s){
 const a=s.campaign?.district;
 if(!districtSaveValid(s)||!['group','semi','final','trial','done'].includes(a.state))return [];
 const next=districtNext(s)?.districtKey;
 return districtRounds.slice(0,3).map((base,i)=>{
  const round=districtYardVenue(s,base);
  const saved=a.group[i],score=saved?.score;
  if(i<a.group.length){
   const [home,away,h,v]=round.other;
   return {round:i+1,opponent:districtClubs[round.opponent],place:round.place,score:[...score],next:false,
    parallel:{home:districtClubs[home],away:districtClubs[away],score:[h,v]}};
  }
  return {round:i+1,opponent:districtClubs[round.opponent],place:round.place,score:null,next:round.districtKey===next};
 });
}
function districtPrevious(s,fixture){
 const d=s.campaign?.district;
 if(d?.version!==1||!fixture?.districtKey||districtNext(s)?.districtKey!==fixture.districtKey)return null;
 const last=d.knockout?.at(-1)??d.group?.at(-1),score=last?.score;
 const valid=pair=>Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isSafeInteger(x)&&x>=0);
 if(!valid(score)||typeof last.matchId!=='string'||typeof last.opponent!=='string'||last.key===fixture.districtKey)return null;
 const round=districtRounds.find(r=>r.districtKey===last.key);
 if(!round||districtClubs[round.opponent]!==last.opponent)return null;
 const penalties=valid(last.penalties)&&last.penalties[0]!==last.penalties[1]?last.penalties:null;
 const [a,b]=penalties??score, outcome=a>b?'win':a===b?'draw':'loss';
 const next=fixture.districtKey==='D-SF'?'Двор вышел из группы в полуфинал.':
  fixture.districtKey==='D-F'?'Двор выиграл полуфинал. Впереди финал.':
  fixture.districtKey==='D-TRY'?'Кубок для двора завершён. В город ещё можно попасть через просмотр.':'';
 return {matchId:last.matchId,opponent:last.opponent,score:[...score],penalties:penalties?[...penalties]:null,outcome,next};
}
function districtFinish(s){
 const a=s.campaign?.district,r=s.campaign?.results?.street;
 if(a?.version!==1||a.state!=='done'||!r||r.qualification!==a.finish)return null;
 const expected={champion:['D-F','win'],'runner-up':['D-F','loss'],trial:['D-TRY',null]};
 if(!Object.hasOwn(expected,a.finish))return null;
 const [key,outcome]=expected[a.finish],last=a.knockout?.at(-1),pair=x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isSafeInteger(n)&&n>=0);
 const q=districtRounds.find(x=>x.districtKey===key);
 if(!last||last.key!==key||last.matchId!==r.matchId||typeof last.matchId!=='string'||last.opponent!==districtClubs[q.opponent]||!pair(last.score))return null;
 if(last.penalties!=null&&(!q.knockout||last.score[0]!==last.score[1]||!pair(last.penalties)||last.penalties[0]===last.penalties[1]))return null;
 const [h,v]=last.penalties??last.score,actual=h>v?'win':h<v?'loss':'draw';
 if(actual!==last.outcome||(outcome&&actual!==outcome))return null;
 return {kind:a.finish,matchId:last.matchId,opponent:last.opponent,score:[...last.score],penalties:last.penalties?[...last.penalties]:null};
}
const districtBudgetPlans=Object.freeze({
 warmup:Object.freeze({title:'Арендовать площадку для разминки',cost:25,key:'D-G1',energy:6,ledger:'Кубок районов · площадка для разминки',note:'Первый тур: до +6 сил героя и первого друга, если они в старте.'}),
 ride:Object.freeze({title:'Оплатить дорогу в Сад фонарей',cost:40,key:'D-G2',energy:10,ledger:'Кубок районов · дорога в Сад фонарей',note:'Второй тур: до +10 сил героя и первого друга, если они в старте.'})
});
function districtBudget(s,fixture){
 const c=s.campaign,derby=c?.results?.yard?.matchId,next=districtNext(s);
 if(typeof derby!=='string'||!derby||!yardDuoPlan(s)||!['D-G1','D-G2'].includes(next?.districtKey)||fixture?.districtKey!==next.districtKey)return null;
 const fact=c.districtBudget,plan=Object.hasOwn(districtBudgetPlans,fact?.id??'')?districtBudgetPlans[fact.id]:null;
 if(fact)return fact.derby===derby&&fact.cost===plan?.cost&&plan?{selected:fact.id,plan}:null;
 return next.districtKey==='D-G1'&&!s.pendingMatch&&Number.isSafeInteger(s.coins)?{coins:s.coins,options:districtBudgetPlans}:null;
}
function buyDistrictBudget(s,id){
 const options=districtBudget(s,districtNext(s))?.options;
 if(!options||!Object.hasOwn(options,id))return false;
 const p=options[id];
 if(F.postCoins(s,-p.cost,p.ledger,'district')!==-p.cost)return false;
 s.campaign.districtBudget={derby:s.campaign.results.yard.matchId,id,cost:p.cost};
 F.log(s,p.ledger+' · −'+p.cost+' монет.');
 return true;
}
function applyDistrictBudget(s,fixture,m){
 const q=districtBudget(s,fixture);
 if(!q?.selected||q.plan.key!==fixture.districtKey||m?.storyFixture!=='street'||m.storyDistrictKey!==fixture.districtKey||
    m.time!==0||m.districtBudget||!Array.isArray(m.players))return false;
 const friend=s.campaign.solo?.invite;
 const ids=new Set([hero(s)?.id,Object.hasOwn(invites,friend??'')?invites[friend].player:null].filter(Boolean));
 const changes=[];
 for(const p of m.players){
  if(p.team!==0||p.sentOff||!ids.has(p.id)||!Number.isFinite(p.energy)||p.energy<0||p.energy>100)continue;
  const next=F.clamp(p.energy+q.plan.energy);
  changes.push({id:p.id,energy:next-p.energy});p.energy=next;ids.delete(p.id);
 }
 m.districtBudget={id:q.selected,changes};return true;
}
function districtTimVisit(s,fixture){
 const c=s.campaign,ground=yardGround(s),duo=yardDuoResult(s),hero0=hero(s),match=districtNext(s);
 if(!duo||ground?.selected!=='move'||fixture?.districtKey!=='D-G1'||fixture.arena!=='aurora'||match?.districtKey!==fixture.districtKey)return null;
 const receipt=c.districtTimVisit;
 const accepted=receipt?.duo===duo.id&&receipt.derby===ground.matchId&&receipt.energy===3;
 if(receipt&&!accepted)return null;
 return {accepted,score:duo.score,available:!accepted&&!s.pendingMatch&&Number.isFinite(hero0?.energy)&&hero0.energy>=3};
}
function acceptDistrictTimVisit(s){
 const fixture=districtNext(s),visit=districtTimVisit(s,fixture);
 if(!visit?.available)return false;
 hero(s).energy-=3;
 s.campaign.districtTimVisit={duo:yardDuoResult(s).id,derby:yardGround(s).matchId,energy:3};
 F.log(s,'Тим Орлов показал, где разминаться на «Авроре» перед первым туром.');
 return true;
}
function applyDistrictTimVisit(s,fixture,m){
 if(m?.storyFixture!=='street'||m.storyDistrictKey!=='D-G1'||m.arena!=='aurora'||m.time!==0||m.districtTimWarmup||
   !districtTimVisit(s,fixture)?.accepted)return false;
 const p=m.players?.find(x=>x.id===hero(s)?.id&&x.team===0&&!x.sentOff);
 if(!Number.isFinite(p?.focus)||p.focus<0||p.focus>100)return false;
 const before=p.focus;
 p.focus=F.clamp(p.focus+5);
 m.districtTimWarmup={player:p.id,focus:p.focus-before};
 return true;
}
function districtArrival(s,fixture){
 const c=s.campaign;
 if(fixture?.districtKey!=='D-G1'||!Object.hasOwn(routes,c?.route??''))return null;
 const labels={bond:'связь с командой',mot:'мотивация',conf:'уверенность',focus:'концентрация',energy:'силы'};
 const recorded=c.routeReceipt?.id===c.route?c.routeReceipt.delta:null;
 const changes=Object.keys(routes[c.route].effect).flatMap(k=>{
  const v=recorded?.[k];
  return Number.isFinite(v)&&v!==0&&Math.abs(v)<=Math.abs(routes[c.route].effect[k])&&Math.sign(v)===Math.sign(routes[c.route].effect[k])?[[labels[k],v]]:[];
 });
 const friend=Object.hasOwn(invites,c.solo?.invite??'')?c.solo.invite:null;
 const site=yardGround(s)?.selected;
 const groundVisit=site==='sofia'?{score:[...c.results.yard.score],quote:yardIntention(s)?.quote}:null;
 const supporters=c.route==='open'&&site!=='move'&&!!yardNetFact(c);
 const echo=yardDebriefEcho(s),loan=borrowedBallReturn(s),tim=districtTimVisit(s,fixture);
 const ball=loan==='available'?'available':loan==='returned'&&c.firstBall.returnedBeforeCup===true?'returned':null;
 return {id:c.route,changes,friend:c.route==='open'?friend:null,supporters,...(groundVisit?{groundVisit}:{}),...(supporters?{standControl:2}:{}),...(echo?{echo}:{}),...(ball?{ball}:{}),...(tim?{tim}:{})};
}
function applyDistrictYardBoost(s,fixture,m){
 if(m?.storyFixture!=='street'||m.storyDistrictKey!=='D-G1'||m.time!==0||
    districtNext(s)?.districtKey!==fixture?.districtKey||districtArrival(s,fixture)?.standControl!==2||
    !m.players?.some(p=>p.id==='P09'&&p.team===0&&!p.sentOff))return false;
 m.districtYardBoost=2;return true;
}
const districtResetPlans=Object.freeze({
 film:Object.freeze({label:'Разобрать передачу вместе',focus:8,energy:-6}),
 walk:Object.freeze({label:'Пройтись и выдохнуть',focus:-4,energy:8})
});
function districtReset(s,fixture,report){
 const c=s.campaign,first=c?.district?.group?.[0],friend=c?.solo&&Object.hasOwn(invites,c.solo.invite??'')?invites[c.solo.invite]:null;
 if(fixture?.id!=='street'||fixture?.districtKey!=='D-G2'||districtNext(s)?.districtKey!==fixture.districtKey||
  !friend||first?.key!=='D-G1'||first.outcome!=='loss'||report?.kind!=='district'||report.districtKey!=='D-G1'||report.partial!==false||
  report.id!==first.matchId||report.day!==first.day||report.opponent!==first.opponent||!districtScore(first.score)||!districtScore(report.score)||
  !report.score.every((n,i)=>n===first.score[i])||!Array.isArray(report.turns))return null;
 const hero0=hero(s),p=s.p.find(x=>x.id===friend.player);
 if(!hero0||!p)return null;
 const t=report.turns?.find(x=>Number.isSafeInteger(x?.event)&&x.event>0&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=90&&
  ['pass','through','cross'].includes(x.completedPass?.move)&&
  (x.actorId===hero0.id&&x.completedPass.to===p.id||x.actorId===p.id&&x.completedPass.to===hero0.id));
 if(!t)return null;
 const saved=c.districtReset;
 const selected=saved?.source===report.id&&saved.event===t.event&&saved.friend===p.id&&Object.hasOwn(districtResetPlans,saved.id)?saved.id:null;
 return {minute:t.minute,event:t.event,friend:p.id,name:friend.name,source:report.id,selected};
}
function pickDistrictReset(s,fixture,report,id){
 const x=districtReset(s,fixture,report);
 if(s.pendingMatch||!x||x.selected===id||id!=='none'&&!Object.hasOwn(districtResetPlans,id))return false;
 if(id==='none'){if(!x.selected)return false;delete s.campaign.districtReset;return true;}
 s.campaign.districtReset={id,source:x.source,event:x.event,friend:x.friend};return true;
}
function districtResetImpact(p,id){
 if(!Object.hasOwn(districtResetPlans,id)||!Number.isFinite(p?.energy)||!Number.isFinite(p?.focus))return null;
 const plan=districtResetPlans[id],energy=F.clamp(p.energy+plan.energy),focus=F.clamp(p.focus+plan.focus);
 return {label:plan.label,energy,focus,energyDelta:energy-p.energy,focusDelta:focus-p.focus};
}
function applyDistrictReset(s,fixture,report,m){
 const q=districtReset(s,fixture,report);
 if(!q?.selected||m?.storyFixture!=='street'||m.storyDistrictKey!=='D-G2'||m.districtReset)return false;
 const p=m.players?.find(x=>x.team===0&&x.id===q.friend);
 const impact=districtResetImpact(p,q.selected);
 if(!impact)return false;
 m.districtReset={friend:p.id,name:q.name,plan:q.selected,label:impact.label,energy:impact.energyDelta,focus:impact.focusDelta};
 p.energy=impact.energy;p.focus=impact.focus;return true;
}
function districtOpeningPreview(s){
 const stage=roadStage(s);
 const a=s.campaign?.district;
 if(stage!=='decision'||s.pendingMatch||!districtSaveValid(s)||a.state!=='group'||a.group.length||a.knockout.length)return null;
 const q=districtYardVenue(s,districtRounds[0]);
 return {key:q.districtKey,rival:districtClubs[q.opponent],place:q.place};
}
function districtNext(s){
 const a=s.campaign?.district;
 if(!districtSaveValid(s)||roadStage(s)!=='street')return null;
 const n=a.state==='group'?a.group.length:a.state==='semi'?3:a.state==='final'?4:a.state==='trial'?5:-1;
 if(n<0||a.state==='group'&&n>=3||!districtRounds[n])return null;
 const q=districtYardVenue(s,districtRounds[n]);
 return {...q,rival:districtClubs[q.opponent],brief:q.title+' · '+q.place+(q.knockout?' · при ничьей серия пенальти':'')};
}
function recordDistrict(s,m){
 const q=districtNext(s),a=s.campaign.district;
 if(!q||q.districtKey!==m.storyDistrictKey||[...a.group,...a.knockout].some(x=>x.matchId===m.matchId))return false;
 const [h,v]=m.score;let penalties=null;
 if(q.knockout&&h===v){
  if(!Array.isArray(m.penalties)||m.penalties.length!==2||!m.penalties.every(x=>Number.isSafeInteger(x)&&x>=0)||m.penalties[0]===m.penalties[1])return false;
  penalties=[...m.penalties];
 }
 const won=penalties?penalties[0]>penalties[1]:h>v;
 const row={key:q.districtKey,matchId:m.matchId,opponent:q.rival,title:q.title,day:s.day,score:[h,v],penalties,outcome:won?'win':h===v&&!penalties?'draw':'loss'};
 if(a.state==='group'){
  a.group.push(row);
  if(a.group.length===3)a.state=districtTable(s).find(x=>x.id==='ray').rank<=2?'semi':'trial';
 }else{
  a.knockout.push(row);
  if(a.state==='semi')a.state=won?'final':'trial';
  else{
   a.finish=a.state==='trial'?'trial':won?'champion':'runner-up';a.state='done';
   const guest=a.finish==='trial'&&row.outcome==='loss'&&m.auditionGuestRule===1&&s.league?.number===1&&s.league?.level===0&&Array.isArray(s.league.results)&&s.league.results.length===0;
   s.campaign.results.street={...row,qualification:a.finish,...(guest?{guestSeason:1}:{})};
   F.log(s,guest?'Просмотр проигран. Команду пригласили в городскую лигу на гостевой сезон.':a.finish==='trial'?'Городской просмотр завершён. Команду принимают в любительскую лигу.':a.finish==='champion'?'Двор Рэя выиграл Кубок районов. Впереди городская лига.':'Двор Рэя дошёл до финала. Город принимает заявку команды.');
  }
 }
 return true;
}
const duoPlans=Object.freeze({
 win:Object.freeze({id:'regular',label:'Взять удобное время',place:'Двор у школы',allowed:['kai','dan']}),
 draw:Object.freeze({id:'shared',label:'Разделить время с соседями',place:'Общая школьная коробка',allowed:['kai']}),
 loss:Object.freeze({id:'late',label:'Принять позднее время',place:'Запасная площадка у трамвая',allowed:['dan']})
});
function yardDuoResult(s){
 const d=s.campaign?.yardDuo;
 if(d?.version!==1||!Array.isArray(d.games)||d.games.length>2)return null;
 const game=d.games.at(-1);
 if(typeof game?.id!=='string'||!districtScore(game.score))return null;
 const [a,b]=game.score,kind=a>b?'win':a<b?'loss':'draw';
 return {kind,score:[a,b],id:game.id,canRematch:kind==='loss'&&d.games.length===1};
}
const duoDrawLate=Object.freeze({id:'late',label:'Отдать раннюю смену соседям и позвать Дана',place:'Запасная площадка у трамвая',allowed:['dan']});
const duoDrawWork=Object.freeze({id:'restore',label:'Вместе восстановить разметку',place:'Общая школьная коробка',allowed:['kai','dan'],energyCost:8});
function yardDuoChoices(r){
 if(!r||!Object.hasOwn(duoPlans,r.kind))return [];
 return r.kind==='draw'?[duoPlans.draw,duoDrawLate,duoDrawWork]:[duoPlans[r.kind]];
}
function yardDuoPlan(s){
 const result=yardDuoResult(s),pick=s.campaign?.yardDuo?.choice;
 if(!result||pick?.matchId!==result.id)return null;
 return yardDuoChoices(result).find(q=>q.id===pick.id)??null;
}
function yardCourtWork(s){
 const plan=yardDuoPlan(s),fact=s.campaign?.yardDuo?.choice;
 return plan?.id==='restore'&&fact.energySpent===duoDrawWork.energyCost?{energy:fact.energySpent}:null;
}
function yardDuoRecruitList(s){
 const p=yardDuoPlan(s);
 return p?Object.fromEntries(p.allowed.map(id=>[id,yardRecruits[id]])):yardRecruits;
}
function chooseYardDuoPlan(s,choice=null){
 const r=yardDuoResult(s);
 if(!r||s.pendingMatch||roadStage(s)!=='yard-duo'||yardDuoPlan(s))return false;
 const options=yardDuoChoices(r),p=choice==null?options[0]:options.find(q=>q.id===choice);
 if(!p)return false;
 const b=s.campaign.firstBall,h=hero(s),cost=p.energyCost??0;
 if(cost&&(!Number.isFinite(h?.energy)||h.energy<cost))return false;
 if(cost)h.energy-=cost;
 s.campaign.yardDuo.choice={matchId:r.id,id:p.id,...(cost?{energySpent:cost}:{}),...(p.id==='late'&&b?.id==='borrow'&&b.ready===true&&b.returned!==true?{returnLoan:true}:{})};
 return true;
}
const yardLoanOptions=Object.freeze({
 team:Object.freeze({label:'Попросить командный мяч',cost:0,note:'Дан принесёт мяч к дерби. Обычная длина паса на ход.'}),
 buy:Object.freeze({label:'Купить подержанный мяч',cost:25,note:'Пас на ход катится дальше. Удобнее забегать за ближнего защитника, но дальний может перехватить.'})
});
function yardLoanGear(s){
 const c=s.campaign,b=c?.firstBall,r=yardDuoResult(s),choice=c?.yardDuo?.choice;
 if(!r||yardDuoPlan(s)?.id!=='late'||choice.returnLoan!==true||b?.id!=='borrow'||b.ready!==true)return null;
 const a=c.yardDuo.loanGear,selected=a?.matchId===r.id&&Object.hasOwn(yardLoanOptions,a.id)&&a.cost===yardLoanOptions[a.id].cost&&b.returned===true&&b.returnedAfterMatch!==true?a.id:null;
 return {matchId:r.id,selected,options:Object.fromEntries(Object.entries(yardLoanOptions).map(([id,p])=>[id,{...p,available:Number.isSafeInteger(s.coins)&&s.coins>=p.cost}]))};
}
function pickYardLoanGear(s,id){
 const q=yardLoanGear(s);
 if(!q||q.selected||s.pendingMatch||roadStage(s)!=='yard-loan-gear'||!Object.hasOwn(q.options,id)||!q.options[id].available)return false;
 const p=q.options[id];
 if(p.cost&&F.postCoins(s,-p.cost,'Дерби · мяч на замену','career')!==-p.cost)return false;
 s.campaign.firstBall.returned=true;
 s.campaign.yardDuo.loanGear={matchId:q.matchId,id,cost:p.cost};
 F.log(s,heroCopy(s,'Алекс вернул соседу одолженный мяч. '+p.note));return true;
}
const yardMeetOptions=Object.freeze({
 meet:Object.freeze({label:'Прийти вместе и показать поле',energy:-5,focus:6}),
 rest:Object.freeze({label:'Договориться на месте и отдохнуть',energy:5,focus:0})
});
function yardMeet(s){
 const plan=yardDuoPlan(s),r=yardDuoResult(s),key=s.campaign?.yardSettings?.recruit,h=hero(s);
 if(!plan?.allowed.includes(key)||!h||s.campaign.results?.yard)return null;
 const q=yardRecruits[key],p=s.p.find(x=>x.id===q.player);
 if(!p||!Number.isFinite(h.energy)||!Number.isFinite(p.focus))return null;
 const saved=s.campaign.yardDuo.meet,choice=saved?.matchId===r.id&&saved.recruit===key&&Object.hasOwn(yardMeetOptions,saved.action)?saved.action:null;
 return {choice,key,matchId:r.id,hero:h.id,player:p.id,name:p.name,options:Object.fromEntries(Object.entries(yardMeetOptions).map(([id,option])=>[id,{
  label:option.label,energy:F.clamp(h.energy+option.energy)-h.energy,focus:F.clamp(p.focus+option.focus)-p.focus
 }]))};
}
function pickYardMeet(s,id){
 const q=yardMeet(s);
 if(!q||s.pendingMatch||roadStage(s)!=='yard-captain'||!Object.hasOwn(q.options,id)||id===q.choice)return false;
 s.campaign.yardDuo.meet={matchId:q.matchId,recruit:q.key,action:id};
 return true;
}
function applyYardMeet(s,m){
 const q=yardMeet(s),x=q?.options[q.choice];
 if(!x||m?.storyFixture!=='yard'||m.time!==0||m.yardRecruit!==q.player||m.yardMeet)return false;
 const h=F.get(m,q.hero),p=F.get(m,q.player);
 if(!h||!p||h.team!==0||p.team!==0||!Number.isFinite(h.energy)||!Number.isFinite(p.focus))return false;
 const plan=yardMeetOptions[q.choice],energy=F.clamp(h.energy+plan.energy),focus=F.clamp(p.focus+plan.focus);
 m.yardMeet={name:p.name,action:q.choice,energy:energy-h.energy,focus:focus-p.focus};
 h.energy=energy;p.focus=focus;return true;
}
function yardDuoIntention(s){
 const id=s.campaign?.yardIntention,friend=s.campaign?.solo?.invite,d=s.campaign?.yardDuo;
 if(roadStage(s)!=='yard-duo'||d?.version!==1||d.games?.length!==0||!Object.hasOwn(invites,friend??'')||!Object.hasOwn(yardIntentions,id??''))return null;
 const team=id==='team';
 return {id,player:team?invites[friend].player:'P09',stat:team?'conf':'focus',
  target:team?invites[friend].player:'P09',objective:team?'Отдай точный пас товарищу.':'Забей сам в матче 2×2.',
  label:team?'уверенность':'концентрация',name:team?invites[friend].name:heroAlias(s)||'Ты',
  line:team?'«Ты позвал меня не просто на тренировку. Давай покажем, что можем сыграть вместе».':'«Главное не доказывать всем сразу. Сначала увидь свободное место, потом делай ход».'};
}
const duoShapeOptions=Object.freeze({
 basic:Object.freeze({label:'Как на тренировке',note:'Товарищ немного позади и сбоку.',x:38,y:24}),
 near:Object.freeze({label:'Ближний пас',note:'Товарищ ближе к мячу, но в том же коридоре, что и герой.',x:43,y:29}),
 wide:Object.freeze({label:'Шире у бровки',note:'Товарищ растягивает игру, но передача до него длиннее.',x:44,y:12})
});
function yardDuoShape(s){
 const d=s.campaign?.yardDuo,friend=s.campaign?.solo?.invite;
 if(roadStage(s)!=='yard-duo'||d?.version!==1||d.games?.length!==0||!Object.hasOwn(invites,friend??''))return null;
 const key=Object.hasOwn(duoShapeOptions,d.shape??'')?d.shape:'basic';
 return {key,options:duoShapeOptions,friend:invites[friend].name};
}
function chooseYardDuoShape(s,id){
 const q=yardDuoShape(s);
 if(!q||s.pendingMatch||q.key===id||!Object.hasOwn(q.options,id??''))return false;
 s.campaign.yardDuo.shape=id;return true;
}
function yardDuoBall(s){
 const b=s.campaign?.firstBall,key=yardMatchBall(s);
 if(!b||!(b.workshop?.test==='ready'||b.returnVisit===true||b.shopOffer===true))return null;
 const names={borrow:'Одолженный мяч',team:'Мяч товарища',repair:'Мяч из мастерской',buy:'Подержанный мяч из лавки'};
 return Object.hasOwn(names,key??'')?{key,name:names[key],roll:F.yardBallRoll(key)}:null;
}
function yardDuoMatch(s,rows,seed,rematch=false){
 const d=s.campaign?.yardDuo,previous=yardDuoResult(s),friend=s.campaign?.solo?.invite;
 if(roadStage(s)!=='yard-duo'||!Array.isArray(d?.games)||s.pendingMatch||(!d.games.length?rematch:!rematch||!previous?.canRematch)||
    !Object.hasOwn(invites,friend??'')||!Number.isSafeInteger(seed))return null;
 const weather=F.forecastWeather(s.day,'garden'),m=F.match({...s,weather},rows,seed);
 const hero0=F.get(m,'P09'),mate=F.get(m,invites[friend].player);
 if(!hero0||!mate)return null;
 const rival=(row,slot)=>({...F.profile(row),team:1,slot,number:slot===8?9:7,spent:0});
 const r1=rival(['YD01','Марк Громов',20,'FW',66,'напористый','солнце','снег'],8);
 const r2=rival(['YD02','Тим Орлов',19,'MF',60,'спокойный','ветер','жара'],6);
 const shape=yardDuoShape(s),mateStart=shape?.options[shape.key]??duoShapeOptions.basic;
 for(const [p,x,y,role] of [[hero0,48,34,'FW'],[mate,mateStart.x,mateStart.y,'MF'],[r1,57,34,'FW'],[r2,66,44,'MF']])Object.assign(p,{x,y,hx:x,hy:y,role});
 m.players=[hero0,mate,r1,r2];
 const intention=yardDuoIntention(s),receiver=intention&&F.get(m,intention.player);
 if(receiver&&Number.isFinite(receiver[intention.stat])){
  const before=receiver[intention.stat],after=F.clamp(before+5);
  receiver[intention.stat]=after;
  m.yardDuoIntention={id:intention.id,target:intention.target,player:receiver.id,stat:intention.stat,delta:after-before};
 }
 if(!d.games.length&&s.campaign.firstBall?.id==='borrow'&&s.campaign.firstBall.returned===true&&s.campaign.firstBall.keptYardPromise===true&&Number.isFinite(hero0.conf)){
  const before=hero0.conf;hero0.conf=F.clamp(before+3);m.neighbourPromise={amount:hero0.conf-before};
 }
 if(!d.games.length&&firstShopOffer(s)?.accepted)m.firstShopPledge={to:mate.id,reward:firstShopReward};
 const first=seed%2===0?hero0:r1;Object.assign(first,{x:52.5+(first.team===0?-.6:.6),y:34});
 m.owner=first.id;m.control=hero0.id;m.starter=hero0.id;m.ball={x:first.x,y:first.y,vx:0,vy:0};
 const ball=yardDuoBall(s);if(ball)m.yardDuoBall=ball.key;
 Object.assign(m,{storyFixture:'yard-duo',yardDuoAttempt:d.games.length+1,homeName:'Пара со двора',opponentName:'Марк и Тим',venue:'Коробка за домами',arena:'garden',surface:'garden',rivalPlan:'direct'});
 return m;
}
function recordYardDuo(s,g){
 const m=g?.m,d=s.campaign?.yardDuo,prior=yardDuoResult(s),p=s.pendingMatch;
 if(d?.version!==1||!Array.isArray(d.games)||d.games.length>=2||d.choice||d.games.length===1&&!prior?.canRematch||roadStage(s)!=='yard-duo'||
    p?.kind!=='short'||p.g?.m.matchId!==m?.matchId||m?.storyFixture!=='yard-duo'||m.yardDuoAttempt!==d.games.length+1||
    m.phase!=='FINISHED'||g.phase!=='end'||g.round!==6||!districtScore(m.score)||!Array.isArray(g.timeline)||g.timeline.length!==6||
    g.timeline.at(-1)?.score?.some((n,i)=>n!==m.score[i])!==false||d.games.some(x=>x.id===m.matchId))return false;
 let shop=null;
 const pledge=m.firstShopPledge,allowed=firstShopOffer(s);
 if(d.games.length===0&&allowed?.accepted&&pledge?.reward===firstShopReward&&pledge.to===invites[s.campaign.solo.invite]?.player){
  const turn=g.timeline.find(x=>x.actorId==='P09'&&x.firstShopPass===true&&x.completedPass?.to===pledge.to&&Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=90);
  const earned=turn?F.postCoins(s,firstShopReward,'Лавка: точная передача в первой игре 2×2','career'):0;
  shop={earned,minute:turn?.minute??null};
 }
 const wish=d.games.length===0?yardDuoIntention(s):null;
 const objective=m.yardDuoIntention;
 const proved=wish&&objective?.id===wish.id&&objective.target===wish.target;
 const turn=proved?g.timeline.find(t=>t.actorId==='P09'&&t.duoIntentionProof===wish.id&&Number.isSafeInteger(t.minute)&&t.minute>=0&&t.minute<=90):null;
 let growth=null;
 if(turn&&wish.id==='team'){
  const key=F.pairKey('P09',wish.target),before=s.links?.[key];
  if(Number.isInteger(before)&&before>=0&&before<=6){
   const after=Math.min(6,before+1);
   s.links[key]=after;growth={kind:'link',before,after};
  }
 }else if(turn&&wish.id==='chance'){
  const p=hero(s),before=p?.conf;
  if(Number.isFinite(before)&&before>=0&&before<=100){
   const after=F.clamp(before+3);p.conf=after;growth={kind:'confidence',before,after};
  }
 }
 const intention=proved?{id:wish.id,target:wish.target,minute:turn?.minute??null,...(growth?{growth}:{})}:null;
 d.games.push({id:m.matchId,score:[...m.score],...(shop?{shop}:{}),...(intention?{intention}:{})});return true;
}
function yardDuoGoal(s){
 const game=s.campaign?.yardDuo?.games?.[0],q=game?.intention,id=s.campaign?.yardIntention;
 const mate=invites[s.campaign?.solo?.invite];
 if(!Object.hasOwn(yardIntentions,id??'')||!mate||id!==q?.id||q.target!==(id==='team'?mate.player:'P09')||
  (q.minute!==null&&(!Number.isSafeInteger(q.minute)||q.minute<0||q.minute>90)))return null;
 const x=q.growth,link=id==='team';
 const range=link?6:100,max=link?1:3;
 const growth=q.minute!==null&&x?.kind===(link?'link':'confidence')&&Number.isFinite(x.before)&&x.before>=0&&x.before<=range&&
  (!link||Number.isInteger(x.before))&&x.after===Math.min(range,x.before+max)?{kind:x.kind,delta:x.after-x.before,before:x.before,after:x.after}:null;
 return {id,label:yardIntentions[id].label,minute:q.minute,done:q.minute!==null,growth,friend:mate.name};
}
function yardPath(s,report=null){
 const c=s.campaign,q=yardDuoResult(s),plan=yardDuoPlan(s),result=c?.results?.yard;
 if(!q||!plan)return null;
 const base=c.firstBall,gear=yardLoanGear(s),gearId=gear?.selected;
 if(!Object.hasOwn(firstBalls,base?.id??'')||base?.version!==1||base.ready!==true)return null;
 const recruit=c.yardSettings?.recruit,player=Object.hasOwn(yardRecruits,recruit??'')?yardRecruits[recruit]:null;
 const frozen=result?.path,ball=result?frozen?.ball:yardMatchBall(s);
 if(!player||!plan.allowed.includes(recruit)||!['borrow','repair','team','buy'].includes(ball))return null;
 if(result&&(!frozen||frozen.duo!==q.id||frozen.recruit!==player.player||frozen.venue!==plan.place||
    (report&&(report.kind!=='yard'||report.id!==result.matchId||report.venue!==frozen.venue||!districtScore(report.score)||!report.score.every((v,i)=>v===result.score[i])))))return null;
 if(!result&&report)return null;
 const initialCost=base.cost,extraCost=gearId?c.yardDuo.loanGear.cost:0;
 if(!Number.isSafeInteger(initialCost)||initialCost<0||initialCost>1000||result&&(!Number.isSafeInteger(frozen.spent)||frozen.spent<0||frozen.spent>1025))return null;
 return {score:q.score,outcome:q.kind,plan:plan.id,recruit:yardCaptains[recruit].name,venue:plan.place,night:plan.id==='late',ball,
  spent:result?frozen.spent:initialCost+extraCost,returned:base.id==='borrow'&&(result?frozen.returned===true:base.returned===true)};
}
function roadFixture(s,id){
 if(roadStage(s)!==id||!['yard','street'].includes(id))return null;
 const f=id==='street'&&s.campaign.district?.version===1?districtNext(s):road.find(x=>x.id===id),plan=id==='yard'?yardDuoPlan(s):null;
 return plan&&f?{...f,place:plan.place,...(plan.id==='late'?{arena:'aurora',kickoffLight:'night',kickoffLabel:'20:00 · при фонарях'}:{})}:f;
}
const yardDebriefChoices={
 support:{label:'Поддержать',stat:'conf',amount:5,line:'Один счёт не решает, кто мы как команда.',reply:{leo:'Тогда завтра снова приду. На этот раз потренирую приём.',ren:'Значит, собираемся снова. Я позову ребят.'}},
 reflect:{label:'Разобрать эпизод',stat:'focus',amount:5,line:'Давай вспомним момент, когда перестали замечать друг друга.',reply:{leo:'Покажи, где мне открываться. Хочу попробовать ещё раз.',ren:'В следующей игре подниму голову раньше. Скажи, когда откроешься.'}},
 rest:{label:'Дать отдохнуть',stat:'stress',amount:-5,line:'Пойдём домой. Счёт разберём завтра.',reply:{leo:'Спасибо. Сегодня мне нужно выдохнуть, а завтра я вернусь.',ren:'Хорошо. Завтра зайду за тобой, как договаривались.'}}
};
const yardDebriefLabels={conf:'уверенность',focus:'концентрация',stress:'стресс'};
const yardArrivalLines={
 leo:{support:'Я пришёл, как обещал. Дай мне пас, если я откроюсь.',reflect:'Смотри, я попробую открываться раньше. А пас отдашь, если будет линия.',rest:'Хорошо, что вчера ушли домой. Сегодня я снова хочу играть.'},
 ren:{support:'Я позвал тех же ребят. Теперь покажем, зачем собрались.',reflect:'Я помню наш разговор. Перед приёмом сперва посмотрю, где ты.',rest:'Я зашёл за тобой, как договаривались. Пойдём вместе.'}
};
function yardDebriefFact(s){
 const c=s.campaign,result=c?.results?.yard,score=result?.score,friend=c?.solo?.invite,fact=c?.yardDebrief;
 if(!Array.isArray(score)||score.length!==2||!score.every(n=>Number.isSafeInteger(n)&&n>=0)||score[0]>=score[1]||
   !Object.hasOwn(invites,friend??'')||!Object.hasOwn(yardDebriefChoices,fact?.id??'')||
   typeof result.matchId!=='string'||!result.matchId||fact.matchId!==result.matchId||fact.player!==invites[friend].player||
   !s.p?.some(p=>p.id===fact.player))return null;
 const selected=yardDebriefChoices[fact.id];
 if(!Number.isSafeInteger(fact.delta)||Math.abs(fact.delta)>Math.abs(selected.amount)||
   fact.delta!==0&&Math.sign(fact.delta)!==Math.sign(selected.amount))return null;
 return {id:fact.id,friend,selected,delta:fact.delta};
}
function yardDebriefEcho(s){
 const f=yardDebriefFact(s);
 if(!f)return null;
 const mate=invites[f.friend],value=s.p.find(x=>x.id===mate.player)?.[f.selected.stat];
 const meter=Number.isSafeInteger(value)&&value>=0&&value<=100?{label:yardDebriefLabels[f.selected.stat],value,delta:f.delta}:null;
 return {speaker:mate.name,line:yardArrivalLines[f.friend][f.id],...(meter?{meter}:{})};
}
function yardDebrief(s){
 const c=s.campaign,r=c?.results?.yard,score=r?.score;
 if(!Array.isArray(score)||score.length!==2||!score.every(x=>Number.isSafeInteger(x)&&x>=0)||score[0]>=score[1])return null;
 const friend=c.solo?.invite, mate=Object.hasOwn(invites,friend??'')?invites[friend]:null;
 const p=mate&&s.p.find(p=>p.id===mate.player);
 if(!p)return null;
 const fact=yardDebriefFact(s);
 if(fact){
  const selected=fact.selected;
  const speaker=heroAlias(s)??'Ты';
  return {receipt:mate.name+': «'+selected.reply[friend]+'» '+yardDebriefLabels[selected.stat]+' '+(fact.delta>0?'+':'')+fact.delta+'.',
   exchange:{speaker,line:selected.line,friend:mate.name,reply:selected.reply[friend]}};
 }
 if(s.pendingMatch||roadStage(s)!=='decision')return null;
 const choices=Object.fromEntries(Object.entries(yardDebriefChoices).flatMap(([id,q])=>{
  const before=p[q.stat];
  if(!Number.isSafeInteger(before)||before<0||before>100)return [];
  const after=F.clamp(before+q.amount);
  return [[id,{...q,before,after,delta:after-before,statLabel:yardDebriefLabels[q.stat]}]];
 }));
 return Object.keys(choices).length?{name:mate.name,choices,opening:friend==='leo'?'Я всё прокручиваю матч. Может, мне просто не место в команде?':'Я позвал всех, а теперь не знаю, что им сказать после такого счёта.'}:null;
}
function pickYardDebrief(s,id){
 const choices=yardDebrief(s)?.choices;
 if(!choices||!Object.hasOwn(choices,id))return false;
 const c=s.campaign,p=s.p.find(p=>p.id===invites[c.solo.invite].player),f=choices[id];
 p[f.stat]=f.after;
 c.yardDebrief={id,matchId:c.results.yard.matchId,player:p.id,delta:f.delta};
 F.log(s,mateDebriefLog(s,f));
 return true;
}
function mateDebriefLog(s,choice){
 const mate=invites[s.campaign.solo.invite];
 return (heroAlias(s)??'Ты')+': «'+choice.line+'» '+mate.name+': «'+choice.reply[s.campaign.solo.invite]+'»';
}
function yardNetFact(c){
 const played=c?.yardNet,matchId=c?.results?.yard?.matchId;
 return typeof matchId==='string'&&matchId&&played?.matchId===matchId&&Number.isSafeInteger(played.bond)&&played.bond>=0&&played.bond<=3?played:null;
}
function yardNet(s){
 const c=s.campaign, matchId=c?.results?.yard?.matchId;
 if(!matchId||typeof matchId!=='string'||s.pendingMatch||roadStage(s)!=='decision'||yardGround(s)?.selected==='move')return null;
 const fact=yardNetFact(c);
 return fact?{done:true,bond:fact.bond}:c.yardNet?null:{done:false};
}
function tieYardNet(s){
 if(yardNet(s)?.done!==false)return false;
 const p=hero(s);
 if(!p||!Number.isSafeInteger(p.bond)||p.bond<0||p.bond>100)return false;
 const before=p.bond;
 p.bond=F.clamp(before+3);
 s.campaign.yardNet={matchId:s.campaign.results.yard.matchId,bond:p.bond-before};
 F.log(s,heroCopy(s,'Алекс вместе с ребятами снова натянул сетку на дворовые ворота.'));
 return true;
}
const yardGroundPlans=Object.freeze({
 stay:Object.freeze({label:'Договориться с соседями лично',place:'Двор у школы',arena:'garden',energy:-6,note:'Двор остаётся открытым по общему расписанию. Первый тур дома.'}),
 sofia:Object.freeze({label:'Дать Софии цитату для встречи',place:'Двор у школы',arena:'garden',energy:-2,note:'София сама поговорит с соседями и назовёт настоящий счёт. Твои слова пригодятся на встрече. Первый тур дома.'}),
 move:Object.freeze({label:'Перенести матч на «Аврору»',place:'Муниципальное поле «Аврора»',arena:'aurora',energy:0,note:'Старый двор закрывается. Сохраняем силы; первый тур на «Авроре».'})
});
function yardGround(s){
 const c=s.campaign,matchId=c?.results?.yard?.matchId,h=hero(s);
 if(!yardDuoPlan(s)||typeof matchId!=='string'||!matchId||!districtScore(c.results.yard.score)||!Number.isFinite(h?.energy))return null;
 const x=c.yardGround,selected=x?.matchId===matchId&&Object.hasOwn(yardGroundPlans,x.id)&&Number.isFinite(x.delta)&&x.delta>=yardGroundPlans[x.id].energy&&x.delta<=0?x.id:null;
 return {matchId,selected,options:Object.fromEntries(Object.entries(yardGroundPlans).map(([id,p])=>[id,{...p,delta:selected===id?x.delta:F.clamp(h.energy+p.energy)-h.energy}]))};
}
function pickYardGround(s,id){
 const q=yardGround(s);
 if(!q||q.selected||s.pendingMatch||roadStage(s)!=='decision'||!Object.hasOwn(q.options,id))return false;
 const p=q.options[id],h=hero(s);
 h.energy+=p.delta;
 s.campaign.yardGround={matchId:q.matchId,id,delta:p.delta};
 F.log(s,p.note);return true;
}
function districtYardVenue(s,q){
 const plan=yardGround(s)?.selected;
 return q.districtKey==='D-G1'&&plan?{...q,place:yardGroundPlans[plan].place,arena:yardGroundPlans[plan].arena}:q;
}
function roadRoutePreview(s,id){
 const p=hero(s);
 if(!p||roadStage(s)!=='decision'||!Object.hasOwn(routes,id))return null;
 const site=yardGround(s);if(site&&!site.selected)return null;
 const values=Object.entries(routes[id].effect);
 if(values.some(([key])=>!Number.isFinite(p[key])))return null;
 return Object.fromEntries(values.map(([key,n])=>[key,F.clamp(p[key]+n)-p[key]]));
}
function roadRouteText(s,id){
 if(!Object.hasOwn(routes,id))return '';
 if(id!=='open')return routes[id].result;
 if(s.campaign?.solo?.invite==='leo')return 'Лео расставляет конусы и зовёт ребят на открытую тренировку перед первой районной игрой.';
 if(s.campaign?.solo?.invite==='ren')return 'Рен зовёт соседей на открытую тренировку перед первой районной игрой.';
 return routes.open.result;
}
function chooseRoad(s,id){
 const delta=roadRoutePreview(s,id);
 if(!delta)return false;
 const p=hero(s);
 for(const [k,v] of Object.entries(routes[id].effect))p[k]=F.clamp(p[k]+v);
 s.campaign.route=id;s.campaign.routeReceipt={id,delta};F.log(s,roadRouteText(s,id));return true;
}
function openDistrictRoster(s){
 return new Map((Array.isArray(s.p)?s.p:[]).filter(p=>p.id!=='P09').map(p=>[p.id,p]));
}
function openDistrictContext(s,g){
 return s.campaign?.route==='open'&&g?.m?.storyFixture==='street'&&g.m.storyDistrictKey==='D-G1'&&g.phase!=='show';
}
function openDistrictMembers(s,g){
 return openDistrictContext(s,g)?new Set(openDistrictRoster(s).keys()):null;
}
function openDistrictPasses(s,turns){
 const found=new Map(),events=new Set(),team=openDistrictRoster(s);
 for(const x of Array.isArray(turns)?turns:[]){
  const t=x?.completedPass,receiver=team.get(t?.to);
  if(x?.actorId!=='P09'||!receiver||found.has(receiver.id)||!['pass','through','cross'].includes(t.move)||
     !Number.isSafeInteger(x.minute)||x.minute<0||x.minute>120||!Number.isSafeInteger(x.event)||x.event<1||events.has(x.event))continue;
  events.add(x.event);found.set(receiver.id,{id:receiver.id,name:receiver.name,minute:x.minute,event:x.event});
  if(found.size===2)break;
 }
 return [...found.values()];
}
function openDistrictProgress(s,g){
 if(!openDistrictContext(s,g))return null;
 return openDistrictPasses(s,g.timeline);
}
function openDistrictObjective(s,g){
 const touched=openDistrictProgress(s,g);
 if(!touched)return null;
 if(touched.length===2)return 'Два разных партнёра получили пас от №9: '+touched.map(x=>x.name).join(' и ')+' · 2/2';
 if(touched.length===1)return 'Пас от №9 получил '+touched[0].name+'. Найди другого адресата · 1/2';
 return 'Точный пас от №9 двум разным партнёрам · 0/2';
}
function openDistrictMiss(s,fixture,report){
 const first=districtPrevious(s,fixture),record=s.campaign?.district?.group?.[0];
 if(s.campaign?.route!=='open'||fixture?.districtKey!=='D-G2'||record?.key!=='D-G1'||record.matchId!==first?.matchId||
   !first.matchId||report?.id!==first.matchId||report.kind!=='district'||report.districtKey!=='D-G1'||
   report.partial!==false||report.opponent!==first.opponent||report.day!==record.day||!Array.isArray(report.turns)||!report.turns.length||
   !Array.isArray(report.score)||report.score.length!==2||!first.score.every((v,i)=>v===report.score[i]))return null;
 const touched=openDistrictPasses(s,report.turns);
 return touched.length<2?{count:touched.length,receiver:touched[0]?.name??null}:null;
}
function settleOpenDistrict(s,report){
 const c=s.campaign,first=c?.district?.group?.[0];
 if(c?.route!=='open'||c.openDistrict||first?.key!=='D-G1'||report?.kind!=='district'||report.districtKey!=='D-G1'||report.partial===true||
    first.matchId!==report.id||!Array.isArray(report.score)||report.score.length!==2||first.score?.length!==2||!first.score.every((n,i)=>n===report.score[i]))return null;
 const touched=openDistrictPasses(s,report.turns);
 if(touched.length!==2)return null;
 const edits=touched.map(q=>{const player=s.p.find(p=>p.id===q.id);return {...q,player,before:player.conf,after:F.clamp(player.conf+3)};});
 if(edits.some(x=>!Number.isFinite(x.before)||x.before<0||x.before>100))return null;
 for(const x of edits)x.player.conf=x.after;
 c.openDistrict={matchId:report.id,targets:edits.map(({player,...x})=>x)};
 return c.openDistrict;
}
const auditionPlans=Object.freeze({
 none:['Без задания','Играй как хочешь. Итог просмотра всё равно открывает путь в город.'],
 link:['Пас под давлением','№9 должен отдать точный пас с игры, когда соперник ближе 5 м. Концентрация +4.'],
 finish:['Забить самому','Забей с игры героем №9. Уверенность +4.']
});
function auditionChoice(s,f){
 const previous=f?.districtKey==='D-TRY'?districtPrevious(s,f):null;
 if(!previous)return null;
 const saved=s.campaign.auditionPlan;
 return saved?.previous===previous.matchId&&Object.hasOwn(auditionPlans,saved.key)?saved.key:'none';
}
function pickAudition(s,f,key){
 if(s.pendingMatch||!Object.hasOwn(auditionPlans,key))return false;
 const current=auditionChoice(s,f);
 if(current===null||current===key)return false;
 s.campaign.auditionPlan={previous:districtPrevious(s,f).matchId,key};return true;
}
function auditionEvent(key,turns){
 if(!['link','finish'].includes(key)||!Array.isArray(turns))return null;
 return turns.find(x=>x?.actorId==='P09'&&x.audition===key&&Number.isSafeInteger(x.event)&&x.event>0&&
   Number.isSafeInteger(x.minute)&&x.minute>=0&&x.minute<=90&&turns.filter(y=>y?.event===x.event).length===1&&
   (key==='finish'?x.goal==='our':typeof x.completedPass?.to==='string'&&x.completedPass.to!=='P09'))??null;
}
function auditionObjective(g,window=null){
 const m=g?.m,key=m?.audition;
 if(m?.storyFixture!=='street'||m.storyDistrictKey!=='D-TRY'||!['link','finish'].includes(key))return null;
 const hit=auditionEvent(key,g.timeline);
 if(hit)return 'Тренер отметил твой эпизод · '+hit.minute+'′';
 if(key==='finish')return 'Твоя цель: гол с игры за №9';
 if(window?.state==='press')return '№9 под опекой: точный пас сейчас засчитается';
 if(window?.state==='recover')return 'Верни мяч команде, затем найди №9';
 if(window?.state==='teammate')return 'Дай мяч №9: засчитывается его точный пас под опекой';
 if(window?.state==='restart')return 'Сначала разыграй остановку. Засчитывается пас с игры.';
 return 'Твоя цель: точный пас №9 под опекой';
}
function settleAudition(s,report){
 const c=s.campaign,r=districtFinish(s),last=c?.district?.knockout?.at(-1),key=c?.auditionPlan?.key;
 const prev=c?.district?.knockout?.at(-2)??c?.district?.group?.at(-1);
 if(c?.auditionCredit||r?.kind!=='trial'||c.auditionPlan?.previous!==prev?.matchId||r.matchId!==report?.id||last.day!==report.day||
    last.opponent!==report.opponent||report.kind!=='district'||report.districtKey!=='D-TRY'||report.partial!==false||
    report.audition!==key||!districtScore(report.score)||r.score.some((n,i)=>n!==report.score[i]))return null;
 const e=auditionEvent(key,report.turns),p=hero(s);
 const stat=key==='link'?'focus':'conf',before=p?.[stat];
 if(!e||!Number.isFinite(before)||before<0||before>100)return null;
 const after=F.clamp(before+4);
 p[stat]=after;c.auditionCredit={matchId:r.matchId,key,event:e.event,minute:e.minute,gain:after-before};
 return c.auditionCredit;
}
function auditionArchive(s,report){
 const c=s.campaign,q=c?.auditionCredit,current=districtFinish(s),last=c?.district?.knockout?.at(-1);
 if(!q||current?.kind!=='trial'||q.matchId!==current.matchId||report?.id!==q.matchId||report.kind!=='district'||report.districtKey!=='D-TRY'||
   report.audition!==q.key||report.partial!==false||report.day!==last.day||report.opponent!==last.opponent||
   !districtScore(report.score)||report.score.some((n,i)=>n!==current.score[i])||!Number.isFinite(q.gain)||q.gain<0||q.gain>4)return null;
 const exact=auditionEvent(q.key,report.turns);
 return exact&&exact.minute===q.minute&&exact.event===q.event?{matchId:report.id,key:q.key,event:exact.event,minute:exact.minute}:null;
}
function recordRoad(s,m){
 const id=m.storyFixture;
 if(!roadFixture(s,id)||m.phase!=='FINISHED'||typeof m.matchId!=='string'||!m.matchId
   ||!Array.isArray(m.score)||m.score.length!==2||!m.score.every(x=>Number.isSafeInteger(x)&&x>=0)
   ||Object.values(s.campaign.results).some(x=>x.matchId===m.matchId))return false;
 if(id==='street'&&s.campaign.district?.version===1)return recordDistrict(s,m);
 const [a,b]=m.score;
 const path=id==='yard'?yardPath(s):null;
 const proof=path&&m.venue===path.venue&&m.yardRecruit===yardRecruits[s.campaign.yardSettings.recruit].player&&(m.kickoffLight==='night')===path.night?
  {duo:yardDuoResult(s).id,recruit:m.yardRecruit,venue:m.venue,ball:path.ball,returned:path.returned,spent:path.spent}:null;
 s.campaign.results[id]={matchId:m.matchId,score:[a,b],day:s.day,outcome:a>b?'win':a===b?'draw':'loss',...(proof?{path:proof}:{})};
 F.log(s,id==='yard'?'Дворовой матч сыгран. Пора выбрать, что делать с командой.':'Кубок районов сыгран. Начинается путь городского клуба.');
 return true;
}
return {chapters,find,entry,hero,normalizeHeroName,heroAlias,nameHero,heroCopy,status,next,chapterProgress,effects,choicePreview,choose,callback,road,routes,beginRoad,prepareRoadIntro,firstBalls,firstBallOffers,firstBallReferralPaid,openingBallReturn,playOpeningBallReturn,yardIntentions,yardIntention,pickYardIntention,homeTouch,playHomeTouch,pickFirstBall,pumpFirstBall,workshopState,workshopAction,yardBallReceipt,deferYardBallReceipt,dismissYardBallReceipt,firstShopOffer,acceptFirstShopOffer,earlyBallVisit,chooseEarlyBallVisit,borrowedBallReturn,yardMatchBall,giveBackBall,roadStage,careerProgression,cityFestival,enterCityFestival,claimCityFestival,citySeasonEvent,enterCitySeasonEvent,claimCitySeasonEvent,cityFestivalLights,repairCityFestivalLights,applyCityFestivalLights,cityFestivalReturn,returnToCityYard,citySponsorPlans,citySponsorOffer,selectCitySponsor,settleCitySponsor,citySponsorProgress,citySponsorReport,roadFixture,chooseRoad,roadRouteText,roadRoutePreview,openDistrictProgress,openDistrictMembers,openDistrictObjective,openDistrictMiss,settleOpenDistrict,auditionPlans,auditionChoice,pickAudition,auditionObjective,settleAudition,auditionArchive,recordRoad,soloTargets,soloLabels,soloChallenge,soloReading,soloWind,soloGoalLanes,soloShot,soloMastery,soloTechniqueGoal,applySoloMastery,savedSoloShot,soloShotLayout,invites,invitePreview,inviteRoad,cityRoutes,cityGearPreview,cityDecision,cityDebutTask,cityDebutObjective,cityDebutPlans,cityDebutPlan,pickCityDebutPlan,applyCityDebutPlan,cityAcademyOffer,pickCityAcademy,applyCityAcademy,cityAcademyProgress,settleCityAcademy,cityAcademyResult,recordCity,cityDebrief,cityAfterMoment,pickCityAfter,applyCityAfter,cityTrialProgress,cityRoleObjective,cityMatchObjective,cityRoleMilestones,cityMatchCredit,recordCityTraining,recordCityFollowup,cityTrainingBoost,matchCityTraining,stationFixture,awayPrepPlans,awayPrepContext,awayPrep,pickAwayPrep,awayPrepImpact,applyAwayPrep,nationalEntry,nationalPlans,nationalPlan,pickNationalPlan,applyNationalPlan,nationalTasks,nationalTask,nationalAfterMoment,pickNationalAfter,applyNationalAfter,friendPrep,helpFriend,pairScene,savedPairPass,pairChoice,pairFinishNote,pairFinishReplay,pairReceipt,yardTrainingLink,yardSupport,yardFinishDrill,settleYardLink,yardLinkGrowth,yardCaptains,yardRoles,yardRoleGoal,yardRoleProgress,yardRoleReview,yardRoleStake,settleYardRoleReward,yardRoleReward,yardRecruits,yardRecruitPreview,yardRecruitSwap,reviseYardRecruit,yardCaptainChoices,pickYard,canReviseYardRole,reviseYardRole,reviseYardCaptain,yardDebrief,pickYardDebrief,yardDuoResult,yardDuoPlan,yardCourtWork,yardDuoRecruitList,chooseYardDuoPlan,yardMeet,pickYardMeet,applyYardMeet,yardDuoIntention,yardDuoGoal,yardDuoShape,chooseYardDuoShape,yardDuoBall,yardDuoMatch,recordYardDuo,yardPath,duoPlans,yardDuoChoices,yardLoanGear,pickYardLoanGear,yardGround,pickYardGround,yardNet,tieYardNet,applyYardSetup,districtSaveValid,districtTable,districtQualification,districtCalendar,districtArrival,districtBudget,buyDistrictBudget,applyDistrictBudget,acceptDistrictTimVisit,applyDistrictTimVisit,applyDistrictYardBoost,districtResetPlans,districtReset,districtResetImpact,pickDistrictReset,applyDistrictReset,districtOpeningPreview,districtPrevious,districtNext,districtFinish};
});
