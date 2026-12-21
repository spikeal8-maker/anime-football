(function(root,factory){const v=factory();if(typeof module==='undefined')root.Tactics=v;else module.exports=v})(globalThis,()=>{
const plans={
 balanced:{name:'Баланс',description:'Базовое движение и расход энергии. Без специальных бонусов.',tackle:0,defence:0,drain:0,support:0,pass:0,long:0,lead:0,hold:0},
 press:{name:'Высокий прессинг',description:'Команда быстрее сжимает пространство вокруг мяча, отбор эффективнее. Каждый ход в защите стоит на 2 энергии больше, сопернику легче ударить при прорыве.',tackle:9,defence:-4,drain:2,support:.15,pass:0,long:0,lead:0,hold:0},
 counter:{name:'Контратака',description:'Нападающие раньше открываются вперёд. Дальние пасы и передачи на ход легче, удерживать мяч сложнее.',tackle:0,defence:1,drain:0,support:.04,pass:0,long:6,lead:11,hold:-8},
 possession:{name:'Владение',description:'Полузащитники поддерживают короткий розыгрыш. Короткий пас и удержание легче, дальние передачи и пасы на ход рискованнее.',tackle:0,defence:0,drain:0,support:.12,pass:10,long:-6,lead:-6,hold:9},
 wide:{name:'Атака по флангам',description:'Владение растягивает полузащиту и атаку. Навесы с фланга точнее, короткий пас в центре сложнее.',tackle:0,defence:0,drain:0,support:.04,pass:-5,long:2,lead:0,hold:0,cross:8},
 block:{name:'Низкий блок',description:'Защита садится глубже и уже, сопернику сложнее забить. Твои передачи вперёд становятся рискованнее.',tackle:0,defence:11,drain:0,support:-.055,pass:0,long:-7,lead:-10,hold:0}
};
const valid=k=>Object.hasOwn(plans,k);
const read=k=>valid(k)?plans[k]:plans.balanced;
function set(s,k){if(!valid(k))return false;s.playStyle=k;return true;}
function districtBreak(g){
 const fact=g.districtFirstPlan,m=g.m,options=districtOptionsFor(m?.storyDistrictKey);
 return g.phase==='half'&&g.short&&!g.extra&&m?.half===1&&m.phase==='HALF_TIME'&&m.storyFixture==='street'&&options&&
   (fact?.key??'D-G2')===m.storyDistrictKey&&valid(fact?.original)&&valid(fact?.kickoff)?
   [...new Set([fact.original,...Object.keys(options).filter(valid)])]:null;
}
function networkBreak(g){
 const m=g?.m;
 return g?.phase==='half'&&!g.short&&!g.extra&&m?.phase==='HALF_TIME'&&m.half===1&&m.official===true&&
  typeof m.networkKey==='string'&&!!m.networkClub&&valid(m.networkKickoffPlan)?Object.keys(plans):null;
}
function swap(g,k){
 if(g.phase!=='half'||g.extra||!valid(k))return false;
 if(g.short){
  if(!districtBreak(g)?.includes(k)||k===g.m.playStyle)return false;
  const original=g.districtFirstPlan.original;
  if(original===k)delete g.m.districtTactic;else g.m.districtTactic={original,plan:k};
 }
 g.m.playStyle=k;return true;
}
const districtOptions=Object.freeze({
 team:Object.freeze(['Как обычно','Остаётся обычный план твоей команды.']),
 possession:Object.freeze(['Короткий пас','Поддержка и контроль лучше; дальние передачи рискованнее.']),
 wide:Object.freeze(['Через края','Лучше навесы; короткие пасы в центре сложнее.']),
 counter:Object.freeze(['Контратака','Легче передачи на ход; удерживать мяч сложнее.'])
});
const decidingOptions=Object.freeze({
 team:districtOptions.team,
 block:Object.freeze(['Закрыть центр','Защита глубже и плотнее; пасы вперёд рискованнее.']),
 press:Object.freeze(['Отобрать выше','Отбор легче, но силы уходят быстрее; после прорыва сопернику проще ударить.']),
 counter:districtOptions.counter
});
function districtOptionsFor(key){return key==='D-G2'?districtOptions:key==='D-G3'?decidingOptions:null;}
function districtOrigin(s,f){
 const cup=s.campaign?.district,n=f?.districtKey==='D-G2'?1:f?.districtKey==='D-G3'?2:0;
 const prev=n?cup?.group?.[n-1]:null;
 return n&&f.id==='street'&&cup?.version===1&&cup.state==='group'&&cup.group?.length===n&&
  prev?.key===(n===1?'D-G1':'D-G2')&&typeof prev.matchId==='string'&&prev.matchId?prev.matchId:null;
}
function districtChoice(s,f){
 const origin=districtOrigin(s,f),saved=s.campaign?.districtTactic;
 return !origin?null:(saved?.round??'D-G2')===f.districtKey&&saved?.previous===origin&&Object.hasOwn(districtOptionsFor(f.districtKey),saved.plan)?saved.plan:'team';
}
function pickDistrict(s,f,plan){
 const origin=districtOrigin(s,f);
 if(!origin||s.pendingMatch||!Object.hasOwn(districtOptionsFor(f.districtKey),plan)||districtChoice(s,f)===plan)return false;
 s.campaign.districtTactic={round:f.districtKey,previous:origin,plan};return true;
}
function applyDistrict(s,f,m){
 const plan=districtChoice(s,f);
 if(!valid(plan)||m?.storyFixture!=='street'||m.storyDistrictKey!==f.districtKey)return false;
 const original=valid(m.playStyle)?m.playStyle:'balanced';
 if(original!==plan)m.districtTactic={original,plan};
 m.playStyle=plan;return true;
}
const rivals=Object.freeze({
 balance:Object.freeze({name:'Сбалансированная игра',tip:'Диагональных перекосов нет. Смотри на открытые линии передач.',press:0,depth:0,width:1,burst:0,shoot:0,pass:0,passRange:0}),
 high:Object.freeze({name:'Высокий прессинг',tip:'Соперник раньше сближается с игроком с мячом. Переводи мяч на свободный край.',press:7,depth:5,width:1.04,burst:0,shoot:0,pass:0,passRange:0}),
 counter:Object.freeze({name:'Контратаки',tip:'Соперник быстрее уходит вперёд после потери мяча. Оставляй защитника за мячом.',press:-2,depth:-3,width:1.02,burst:5,shoot:4,pass:-2,passRange:1}),
 wide:Object.freeze({name:'Широкая игра',tip:'Соперник ищет край поля. Прикрывай фланги, а не только центр.',press:0,depth:0,width:1.32,burst:0,shoot:0,pass:0,passRange:1}),
 possession:Object.freeze({name:'Владение мячом',tip:'Соперник чаще отдаёт короткие передачи. Закрывай адресатов, не бросайся сразу в отбор.',press:0,depth:0,width:.92,burst:-2,shoot:-3,pass:8,passRange:5}),
 block:Object.freeze({name:'Плотная оборона',tip:'Соперник держит узкую линию ближе к воротам. Попробуй растянуть защиту пасом на край.',press:-4,depth:-10,width:.76,burst:-2,shoot:-2,pass:0,passRange:0}),
 direct:Object.freeze({name:'Прямые атаки',tip:'Соперник раньше рискует с ударом. Не оставляй ему свободный путь к штрафной.',press:1,depth:2,width:1,burst:4,shoot:7,pass:-5,passRange:-2}),
 center:Object.freeze({name:'Игра через центр',tip:'Соперник сужает атаки к оси поля. Закрой центр и освободи край для своих передач.',press:2,depth:1,width:.78,burst:1,shoot:1,pass:4,passRange:3})
});
function rivalKey(name){return Object.keys(rivals).find(k=>rivals[k].name===name)??'balance'}
function rival(m){return Object.hasOwn(rivals,m.rivalPlan)?rivals[m.rivalPlan]:rivals.balance}
function response(m,minute){
 const p=rival(m);if(!Object.hasOwn(rivals,m.rivalPlan)||minute<75||m.score[0]===m.score[1])return p;
 return m.score[1]>m.score[0]?{...p,depth:p.depth-5,press:p.press-2,burst:p.burst-2}:{...p,depth:p.depth+4,press:p.press+3,shoot:p.shoot+2};
}
function shape(m,p,owner,dir,minute=0){
 const plan=p.team===0?read(m.playStyle):plans.balanced,ours=p.team===owner.team;
 let x=p.hx+(owner.x-52)*(.28+plan.support)+dir*(ours?6:0),y=p.hy+(owner.y-34)*.25;
 if(p.team===0&&plan===plans.block&&!ours){x-=dir*(p.role==='DF'?9:5);y=34+(y-34)*.76;}
 if(p.team===0&&plan===plans.counter&&ours&&(p.role==='FW'||p.role==='MF'))x+=dir*(p.role==='FW'?9:4);
 if(p.team===0&&plan===plans.possession&&ours&&p.role==='MF')y+=(owner.y-p.hy)*.19;
 if(p.team===0&&plan===plans.wide&&ours&&(p.role==='FW'||p.role==='MF'))y=34+(y-34)*1.22;
 if(p.team===1){const op=response(m,minute);x+=dir*(ours?op.burst*.5:op.depth);y=34+(y-34)*op.width;}
 return {x,y};
}
return {rivals,rivalKey,rival,response,plans,valid,read,set,swap,shape,districtOptionsFor,districtChoice,pickDistrict,applyDistrict,districtBreak,networkBreak};
});
