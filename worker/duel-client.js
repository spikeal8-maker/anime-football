(()=>{
 const $=id=>document.getElementById(id),k='rising-duel-seat-v1', labels={left:'слева',center:'по центру',right:'справа'};
 let seat=null, v=null, timer=0, inFlight=false, locked=false, terminal=false;
 const notice=t=>{if($('status').textContent!==t)$('status').textContent=t;};
 const roomOk=x=>/^[a-f0-9]{24}$/.test(x?.id??'')&&/^[a-f0-9]{48}$/.test(x?.token??'');
 try{seat=JSON.parse(sessionStorage.getItem(k));}catch{}
 const fragment=new URLSearchParams(location.hash.slice(1)),inv={id:fragment.get('match'),token:fragment.get('invite'),guest:true};
 if(roomOk(inv)){seat=inv;keep();history.replaceState(null,'',location.pathname);}
 if(!roomOk(seat))seat=null;
 function keep(){try{sessionStorage.setItem(k,JSON.stringify(seat));}catch{}}
 function render(){
  $('home').hidden=!!seat;$('leave').hidden=!seat;
  $('match').hidden=!v;$('invite').hidden=!(seat?.guestToken&&(!v||!v.joined));
  if(!$('invite').hidden)$('link').value=location.origin+'/duel#match='+seat.id+'&invite='+seat.guestToken;
  if(!v)return;
  $('score').textContent='Хозяин '+v.score[0]+' : '+v.score[1]+' Гость';
  const self=v.side,shoot=v.turn%2===self;
  $('turn').textContent=v.done?(v.score[self]===v.score[1-self]?'Ничья':v.score[self]>v.score[1-self]?'Ты выиграл':'Друг выиграл'):!v.joined?'Ожидаем второго игрока.':'Удар '+(v.turn+1)+' · '+(shoot?'ты бьёшь':'ты в воротах');
  $('field').hidden=!v.joined||v.done;
  document.querySelectorAll('[data-lane]').forEach(b=>b.disabled=locked||!v.joined||v.done||v.ready[self]);
  const last=v.history.at(-1),summary=x=>(x.striker===0?'Хозяин':'Гость')+' бьёт '+labels[x.shot]+', вратарь '+labels[x.save]+'. '+(x.goal?'Гол!':'Сейв!');
  $('last').textContent=last?summary(last):'';
  if($('rounds').childElementCount!==v.history.length){
   $('rounds').replaceChildren(...v.history.map(x=>{const li=document.createElement('li');li.textContent=summary(x);return li;}));
  }
 }
 async function request(tail,method='GET',command){
  const res=await fetch(seat?'/api/duel/'+seat.id+tail:'/api/duel',{method,cache:'no-store',headers:seat?{Authorization:'Bearer '+seat.token,...(command?{'Content-Type':'application/json'}:{})}:{},body:command?JSON.stringify(command):undefined});
  const data=await res.json();return [res,data];
 }
 function schedule(){clearTimeout(timer);if(seat&&!v?.done&&!terminal)timer=setTimeout(refresh,1900);}
 async function refresh(){
  if(!seat||inFlight||terminal)return;
  const before=seat;inFlight=true;
  try{
   const joining=seat.guest&&!seat.joined;
   const [r,d]=await request(joining?'/join':'',joining?'POST':'GET');
   if(seat!==before)return;
   if(!r.ok){if(r.status===404){terminal=true;notice('Приглашение просрочено или недействительно.');}else notice('Связь с комнатой временно недоступна.');return;}
   if(joining){seat.joined=true;keep();}if(!v||d.revision>=v.revision){v=d;status();render();}
  }catch{notice('Нет связи. Матч сохранён на сервере; пробую восстановить соединение.');}
  finally{inFlight=false;schedule();}
 }
 function status(){notice(v?.done?'Матч завершён.':!v?.joined?'Поделись ссылкой с другом.':v.ready[v.side]?'Выбор сохранён. Ждём ход друга.':'Выбери направление.');}
 $('create').onclick=async()=>{
  if(inFlight||seat)return;inFlight=true;$('create').disabled=true;
  try{const [r,d]=await request('','POST');if(!r.ok)throw Error('create');seat={id:d.id,token:d.host,guestToken:d.guest};keep();render();}
  catch{notice('Не удалось создать комнату. Попробуй ещё раз.');}
  finally{inFlight=false;$('create').disabled=false;if(seat)void refresh();}
 };
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);notice('Ссылка скопирована. Отправь её другу.');}catch{$('link').select();notice('Скопируй выделенную ссылку.');}};
 $('leave').onclick=()=>{clearTimeout(timer);seat=null;v=null;terminal=false;try{sessionStorage.removeItem(k);}catch{}notice('');render();};
 document.querySelectorAll('[data-lane]').forEach(b=>b.onclick=async()=>{
  if(!seat||!v?.joined||v.done||locked||v.ready[v.side]||terminal)return;
  const before=seat,turn=v.turn;locked=true;render();
  try{const [r,d]=await request('/move','POST',{turn,lane:b.dataset.lane});if(seat!==before)return;
   if((r.ok||r.status===409)&&Array.isArray(d.score)&&d.revision>=v.revision){v=d;status();}
   else notice('Ход пока не подтверждён. Сверяю состояние комнаты.');}
  catch{notice('Ход пока не подтверждён. Сверяю состояние комнаты.');}
  finally{locked=false;render();if(seat===before)schedule();}
 });
 render();if(seat)void refresh();
})();
