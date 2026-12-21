(function(root,factory){const x=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.Squad:require('./squad'));if(typeof module==='undefined')root.Academy=x;else module.exports=x})(globalThis,(F,Squad)=>{
const scenarios={
 GK:[
  ['Удар с близкой дистанции','Атакующий снизу пробил в левый угол. Мяч уже летит: прочитай его траекторию.','Прыжок влево','Прыжок вправо','Остаться в центре',0,'Вратарь успел закрыть левый угол.','Открытый левый угол остался без защиты.','left'],
  ['Выход один на один','Нападающий ещё контролирует мяч. Между вами восемь метров.','Прыгнуть заранее','Сократить угол, оставаясь на ногах','Отойти к штанге',1,'Сокращение угла оставило меньше места для удара.','Ранний прыжок или отход дали нападающему время.','center'],
  ['Отскок на мокром газоне','Мощный мяч летит в правую часть ворот. В центре набегает соперник.','Отбить в центр','Стоять на месте','Перевести за лицевую справа',2,'Мяч ушёл за линию без добивания.','Мяч остался в опасной зоне.','right'],
 ],
 DF:[
  ['Выход через фланг','Соперник идёт вдоль боковой, а свободный партнёр ждёт прострела в центре.','Перекрыть пас в центр','Пойти в подкат сзади','Бежать к своим воротам',0,'Передача на свободного игрока закрыта.','Центральная линия передачи осталась открыта.','left'],
  ['Один против двоих','Партнёр возвращается. Соперник с мячом ещё не дошёл до штрафной.','Броситься на мяч','Задержать атаку и держать дистанцию','Развернуться спиной',1,'Команда успела вернуться за линию мяча.','Соперники получили свободное пространство.','center'],
  ['Вынос на последних минутах','Вы ведёте в счёте. Два игрока давят, короткий пас перекрыт.','Горизонтальный пас через свою штрафную','Разворот к воротам','Выбить к боковой линии',2,'Мяч ушёл из опасной зоны.','Решение оставило мяч под давлением у ворот.','right'],
 ],
 MF:[
  ['Первый пас из-под прессинга','Центр закрыт. Слева партнёр без опеки, справа защитник на линии паса.','Отдать налево','Пробить издали','Отдать направо',0,'Партнёр принял мяч на свободном фланге.','Команда не использовала свободный фланг.','left'],
  ['Партнёр за линией защиты','Форвард справа уже в офсайде. В центре партнёр перед защитниками и без опеки.','Пас вправо за спины','Передача в ноги в центре','Пауза до подхода соперника',1,'Пас сохранил владение без офсайда.','Команда потеряла возможность сыграть в центр.','center'],
  ['Смена фланга','Слева двое защитников, центр занят. Справа партнёр под свободный приём.','Вести мяч влево','Пас через занятый центр','Перевести направо',2,'Смена фланга открыла продолжение атаки.','Мяч остался в перегруженной зоне.','right'],
 ],
 FW:[
  ['Удар в открытый угол','Вратарь закрыл правую сторону. Мяч у тебя в штрафной, защитник не успевает.','Удар влево','Удар вправо','Развернуться спиной к воротам',0,'Удар пошёл в открытый угол.','Вратарь сохранил преимущество в позиции.','left'],
  ['Пас вместо удара','Вратарь вышел навстречу. Партнёр в центре свободен и находится позади мяча.','Пробить во вратаря','Откатить партнёру под удар','Попробовать обойти по лицевой',1,'Партнёр получил удар по открытым воротам.','Команда упустила свободного партнёра.','center'],
  ['Забегание из глубины','Передачу ещё не отдали. Свободная зона справа; стой перед линией до паса.','Забежать за защитников сейчас','Остановиться и отвернуться','Дождаться паса и открыться вправо',2,'Ты остался в игре и атаковал свободную зону.','Возможность легального забегания потеряна.','right'],
 ],
};
const prospects=[
 [['P35','Хару Кога',18,'GK',70,'хладнокровный','дождь','снег'],93],
 [['P36','Артём Вейр',19,'DF',71,'дисциплинированный','снег','гроза'],91],
 [['P37','Рику Асаи',18,'MF',73,'трудолюбивый','солнце','снег'],96],
 [['P38','Леон Фальк',19,'FW',74,'командный','гроза','дождь'],94]
].map(([row,potential])=>({id:row[0],row,potential,rounds:scenarios[row[3]]}));
const yardProspect=Object.freeze({id:'P139',row:['P139','Тим Орлов',22,'MF',71,'спокойный','ветер','жара'],potential:91,rounds:scenarios.MF});
const yardCost=80,yardReserve=450;
const validScore=x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isSafeInteger(n)&&n>=0);
function yardProspectOffer(s){
 const duo=s.campaign?.yardDuo,played=duo?.version===1&&duo.games?.at(-1);
 if(typeof played?.id!=='string'||!played.id||!validScore(played.score))return null;
 const finals=Array.isArray(s.worldFinals)?s.worldFinals:[];
 const good=x=>typeof x?.id==='string'&&x.id&&Number.isSafeInteger(x.season)&&x.season>=1&&x.key==='W'+x.season+'-final'&&typeof x.won==='boolean'&&validScore(x.score);
 const fact=s.yardAcademyInvitation;
 if(fact){
  const final=finals.find(x=>good(x)&&x.id===fact.finalId);
  return final&&fact.duoId===played.id&&fact.cost===yardCost?{paid:true,score:[...played.score],cost:yardCost,candidate:yardProspect.id}:null;
 }
 const final=finals.find(good);
 return final?{paid:false,cost:yardCost,reserve:yardReserve,score:[...played.score],eligible:!s.pendingMatch&&Number.isSafeInteger(s.coins)&&s.coins-yardCost>=yardReserve,finalId:final.id,duoId:played.id,candidate:yardProspect.id}:null;
}
function fundYardProspect(s){
 const offer=yardProspectOffer(s);
 if(!offer?.eligible||offer.paid||F.postCoins(s,-offer.cost,'Дворовая академия · проезд Тима','academy')!==-offer.cost)return false;
 s.yardAcademyInvitation={finalId:offer.finalId,duoId:offer.duoId,cost:offer.cost};
 F.log(s,'Тим Орлов получил приглашение из двора на просмотр в академию.');
 return true;
}
function yardDebut(s){
 const q=yardProspectOffer(s),player=Squad.known(s,yardProspect.id);
 if(!q?.paid||!player?.academyEntry)return null;
 return {player,first:s.yardAcademyInvitation.debut??null,linked:s.yardAcademyInvitation.linked??null};
}
function settleYardDebut(s,m,r){
 const d=yardDebut(s),row=s.league?.results?.at(-1);
 if(!d||d.linked||m?.official!==true||m.phase!=='FINISHED'||r?.kind!=='league'||r.partial!==false||r.fixture!==m.fixture||
    r.id!==m.matchId||row?.matchId!==r.id||row.key!==r.fixture||row.day!==r.day||!validScore(r.score)||
    !validScore(m.score)||!m.score.every((n,i)=>n===r.score[i])||r.day<d.player.academyEntry.joinedDay)return false;
 const p=[...(m.players??[]),...(m.exited??[])].find(x=>x.team===0&&x.id===yardProspect.id&&Number.isSafeInteger(x.entered)&&x.entered>=0);
 if(!p)return false;
 const saved=s.yardAcademyInvitation,base={id:r.id,score:[...r.score],start:p.entered===0};
 if(!d.first){saved.debut=base;r.timDebut=base;}
 const pass=r.turns?.find(t=>Number.isSafeInteger(t.event)&&t.event>0&&Number.isSafeInteger(t.minute)&&t.minute>=0&&t.minute<=150&&
  ['pass','through','cross'].includes(t.completedPass?.move)&&(
  t.actorId==='P09'&&t.completedPass.to===p.id||t.actorId===p.id&&t.completedPass.to==='P09'));
 if(pass){
  const key=F.pairKey('P09',p.id);s.links??={};
  const before=Number.isSafeInteger(s.links[key])?Math.min(6,Math.max(0,s.links[key])):0;
  s.links[key]=Math.min(6,before+1);
  saved.linked={id:r.id,event:pass.event,minute:pass.minute,gain:s.links[key]-before};r.timLink=saved.linked;
 }
 return true;
}
function candidates(s){return yardProspectOffer(s)?.paid?[...prospects,yardProspect]:prospects;}
const find=id=>id===yardProspect.id?yardProspect:prospects.find(p=>p.id===id);
const attempt=(s,id)=>s.academyScouting?.[id]??null;
const points=a=>a?.answers.filter(x=>x.correct).length??0;
const passed=a=>a?.answers.length===3&&points(a)>=2;
function status(s,id){
 const p=find(id);if(!p||id===yardProspect.id&&!yardProspectOffer(s)?.paid)return '';
 if(Squad.known(s,id)||Squad.loaned(s,id))return 'team';
 const a=attempt(s,id);
 if(passed(a))return Squad.contractCount(s)>=Squad.limit?'full':'ready';
 if(a?.answers.length===3&&a.day===s.day)return 'retry';
 if(a&&a.day===s.day)return 'active';
 return 'open';
}
function start(s,id){
 const st=status(s,id);
 if(st==='active')return attempt(s,id);
 if(st!=='open')return null;
 s.academyScouting??={};return s.academyScouting[id]={day:s.day,answers:[]};
}
function options(p,a,round){
 const choices=[0,1,2],first=(a.day+round*2+Number(p.id.slice(1)))%3;
 return [first,(first+1)%3,(first+2)%3].map(i=>({id:choices[i],label:p.rounds[round][2+i]}))
}
function choose(s,id,round,option){
 const a=attempt(s,id), p=find(id);
 if(!p||!a||a.day!==s.day||a.answers.length!==round||!Number.isInteger(option)||option<0||option>2||!p.rounds[round]||status(s,id)!=='active')return null;
 const correct=p.rounds[round][5]===option;
 const decision={option,correct};
 a.answers.push(decision);return decision;
}
function enroll(s,id){
 if(status(s,id)!=='ready')return null;
 const p=find(id),a=attempt(s,id),q={...F.profile(p.row),potential:p.potential,last:s.day,energy:90,conf:points(a)===3?80:74,academy:true,academyEntry:{trialDay:a.day,joinedDay:s.day,score:points(a)}};
 Squad.ensure(s);s.reserve.push(q);F.log(s,q.name+' зачислен в резерв из академии · '+points(a)+' из 3');return q;
}
return {prospects,candidates,yardProspectOffer,fundYardProspect,yardDebut,settleYardDebut,find,attempt,points,passed,status,start,options,choose,enroll};
});
