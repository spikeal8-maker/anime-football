(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.Abilities=c})(globalThis,()=>{
const entries=[
 {key:'dragon',roles:['FW'],cost:16,when:'С мячом, до 42 м от ворот. Возможны блок и сейв.'},
 {key:'comet',roles:['FW'],cost:9,when:'С мячом, до 24 м от ворот, без защитника поблизости и на линии удара.',learn:'canComet',unlock:'«Сила удара»: 80% на обычном или сложном уровне.',training:'powerlab'},
 {key:'thunder',roles:['FW'],cost:10,when:'С мячом, больше 24 и до 34 м от ворот, без защитника поблизости и на линии.',learn:'canThunder',unlock:'7-й уровень и 80% на сложном зачёте «Сила удара».',training:'powerlab'},
 {key:'phoenix',roles:['FW'],cost:11,when:'Вратарь смещён от центра. Удар в противоположный угол с 16–29 м, если линия свободна и рядом нет защитника.',learn:'canPhoenix',unlock:'8-й уровень и 80% на сложном зачёте «Сила удара».',training:'powerlab'},
 {key:'ghost',roles:['FW'],cost:16,when:'С мячом, когда защитник рядом с игроком или точкой движения.'},
 {key:'vortex',roles:['FW'],cost:9,when:'Когда давит один защитник, выбери диагональ вперёд и свободную точку по другую сторону от него. Второй защитник закрывает приём.',learn:'canVortex',unlock:'6-й уровень и 80% в обычном или сложном «Дриблинге».',training:'dribble'},
 {key:'split',roles:['MF'],cost:16,when:'Выбери партнёра впереди и свободное место для рывка.'},
 {key:'spacepass',roles:['MF'],cost:20,when:'Точный адресат впереди, минимум 28 энергии и место для забегания.',learn:'canSpacePass',unlock:'80% в «Чтении игры» или «Передачах в движении».',training:'pass'},
 {key:'orbit',roles:['MF'],cost:9,when:'Явно выбранный свободный партнёр на 26–48 м, разница поперёк поля от 24 м. Нужна открытая линия без офсайда.',learn:'canOrbit',unlock:'6-й уровень и 80% на зачёте «Передачи в движении».',training:'pass'},
 {key:'wall',roles:['DF'],cost:16,when:'Мяч у соперника, дистанция до 8 м.'},
 {key:'granite',roles:['DF'],cost:9,when:'Свободная линия отбора 3–7 м, защитник между соперником и своими воротами.',learn:'canGranite',unlock:'80% на зачёте «Отбор без фола».',training:'tackle'},
 {key:'anchor',roles:['DF'],cost:11,when:'Займи свободную позицию между соперником и своими воротами в центре. До +6 п. п. на отбор, если соперник пойдёт в обводку. Пас и удар обходят приём.',learn:'canAnchor',unlock:'8-й уровень.'},
 {key:'shield',roles:['DF'],cost:10,when:'В своей трети, у боковой, свободная линия 5–10 м. Успех даёт свой аут, а не мгновенное владение.',learn:'canShield',unlock:'7-й уровень и 80% в сложном «Отборе без фола».',training:'tackle'},
 {key:'hands',roles:['GK'],cost:16,when:'Мяч у соперника, вратарь не дальше 8 м.'},
 {key:'keeperwings',roles:['GK'],cost:13,when:'Оба в своей штрафной, свободная линия 8–13 м, мяч у соперника.',learn:'canKeeperWings',unlock:'«Ловля мяча»: 80% на обычном или сложном уровне.',training:'catchlab'},
 {key:'keeperdome',roles:['GK'],cost:10,when:'Свободная линия прямого удара до 18 м; не даёт гарантированного сейва.',learn:'canKeeperDome',unlock:'«Сейвы вратаря»: 80% на сложном уровне.',training:'keeper'},
 {key:'keeperguard',roles:['GK'],cost:11,when:'В своей штрафной на 3–8 м от соперника. Отрази мяч к свободному защитнику сбоку, если линия свободна.',learn:'canKeeperGuard',unlock:'8-й уровень и 80% на сложном зачёте «Ловля мяча».',training:'catchlab'},
 {key:'rocket',roles:['FW','MF'],cost:8,when:'С мячом, открытая дорожка вперёд. До 3 дополнительных метров. Более короткий и экономный вариант, чем «Рывок I».',learn:'canRocket',unlock:'5-й уровень.'},
 {key:'sprintburst',roles:['FW','MF'],cost:15,when:'С мячом и свободной дорожкой вперёд. До 6 дополнительных метров.',learn:'canSprintMove',unlock:'80% на зачёте «Спринт со старта».',training:'sprintlab'},
 {key:'pressurebalance',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +9 к расчёту обычной обводки, если в начале соперник ближе 5 м, но дорожка и конечная точка свободны. Не действует на фирменные обводки.',learn:'canBalanceTwo',unlock:'14-й уровень.'},
 {key:'steadybalance',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Бонус к обычной обводке (+7 к расчёту в новых матчах), если защитник может сблизиться, но не закрывает траекторию. В начале и конце пути нет опеки в радиусе 5 м. Фирменные обводки не усиливает.',learn:'canBalanceMove',unlock:'9-й уровень.'},
 {key:'linkexperience',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +10 к расчёту обычного паса на ход сразу после приёма мяча. Нужны свободная линия и точка приёма, без офсайда. Вместо «Опыта I/II».',learn:'canExperienceThree',unlock:'18-й уровень.'},
 {key:'pressureexperience',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +8 к расчёту паса на ход под опекой ближе 5 м. Нужны свободные коридор, адресат и точка приёма, без офсайда. Только обычный пас на ход.',learn:'canExperienceTwo',unlock:'13-й уровень.'},
 {key:'steadyexperience',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Улучшает обычный пас на ход без офсайда и опеки, при свободном коридоре и точке приёма. В новом матче добавляет +6 к расчёту передачи до перевода в проценты; фактический прирост виден в прогнозе. Не усиливает фирменные передачи.',learn:'canExperienceMove',unlock:'8-й уровень.'},
 {key:'linkrhythm',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +9 к расчёту удержания на следующем ходу после приёма обычного паса, если сохранил мяч. Вместо «Ритма I/II».',learn:'canRhythmThree',unlock:'17-й уровень.'},
 {key:'pressurerhythm',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +7 к расчёту удержания, если после двух точных коротких пасов команда сохранила мяч, а соперник ближе 5 м. Не складывается с «Ритмом I».',learn:'canRhythmTwo',unlock:'12-й уровень.'},
 {key:'steadyrhythm',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Два коротких паса подряд с сохранением мяча после ответов соперника. Затем бонус на удержание без опеки (+5 к расчёту в новых матчах). Потеря, свисток или другое действие сбивают серию.',learn:'canRhythmMove',unlock:'7-й уровень.'},
 {key:'linkwill',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +8 к расчёту попадания в створ сразу после приёма обычного паса, если сохранил мяч. Только обычный удар. Не складывается с «Волей I/II» и не отменяет блок или сейв.',learn:'canWillThree',unlock:'16-й уровень.'},
 {key:'pressurewill',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Бонус к обычному удару (+6 к расчёту попадания в створ в новых матчах) под опекой ближе 5 м. Нужны мотивация от 80 и 20–45 энергии. Не отменяет блок или сейв, не действует на пенальти и суперудары.',learn:'canWillTwo',unlock:'11-й уровень.'},
 {key:'steadywill',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'При мотивации от 80 и остатке 20–45 энергии: бонус к обычному удару без опеки и блока (+4 к расчёту попадания в створ в новых матчах). Не действует на пенальти и суперудары.',learn:'canWillMove',unlock:'6-й уровень.'},
 {key:'linkfocus',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'В новых матчах: +7 к расчёту паса в ноги сразу после приёма обычной передачи и сохранения мяча. Нужны концентрация от 75, чистая линия и свободный адресат, без офсайда. Вместо бонусов «Фокус I/II», а не вместе с ними.',learn:'canFocusThree',unlock:'15-й уровень.'},
 {key:'pressurefocus',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Бонус к пасу в ноги (+5 к расчёту в новых матчах), если защитник ближе 5 м к пасующему, а линия и адресат свободны. Нужна концентрация от 75. Не действует на фирменные передачи или стандарты.',learn:'canFocusTwo',unlock:'10-й уровень.'},
 {key:'steadyfocus',roles:['GK','DF','MF','FW'],cost:0,passive:true,when:'Бонус к короткому пасу (+3 к расчёту в новых матчах) без офсайда, перекрытия и опеки, при концентрации от 75. Не расходует лимит фирменных приёмов.',learn:'canFocusMove',unlock:'5-й уровень.'},
 {key:'resonance',roles:['FW','MF','DF'],cost:16,partner:16,when:'Выбранный партнёр в 4–20 м, два точных паса у пары и связь с командой от 57 у обоих. Нужно 24 энергии у каждого.'}
];
const milestones={
 anchor:{level:8},linkwill:{level:16},pressurewill:{level:11},linkfocus:{level:15},pressurefocus:{level:10},steadyfocus:{level:5},steadywill:{level:6},linkrhythm:{level:17},pressurerhythm:{level:12},steadyrhythm:{level:7},linkexperience:{level:18},pressureexperience:{level:13},steadyexperience:{level:8},pressurebalance:{level:14},steadybalance:{level:9},rocket:{level:5},
 vortex:{level:6,records:['dribble:normal','dribble:hard'],label:'Обычный или сложный зачёт «Дриблинг»'},
 phoenix:{level:8,records:['powerlab:hard'],label:'Сложный зачёт «Сила удара»'},
 thunder:{level:7,records:['powerlab:hard'],label:'Сложный зачёт «Сила удара»'},
 orbit:{level:6,records:['pass'],label:'Зачёт «Передачи в движении»'},
 shield:{level:7,records:['tackle:hard'],label:'Сложный зачёт «Отбор без фола»'},
 keeperguard:{level:8,records:['catchlab:hard'],label:'Сложный зачёт «Ловля мяча»'},
 keeperdome:{records:['keeper:hard'],label:'Сложный зачёт «Сейвы вратаря»'},
 comet:{records:['powerlab:normal','powerlab:hard'],label:'Обычный или сложный зачёт «Сила удара»'},
 granite:{records:['tackle'],label:'Зачёт «Отбор без фола»'},
 sprintburst:{records:['sprintlab'],label:'Зачёт «Спринт со старта»'},
 spacepass:{records:['pass','readplay'],label:'Зачёт «Передачи в движении» или «Чтение игры»'}
};
function progress(f,s,p,key){
 const target=milestones[key];if(!target)return [];
 const rows=target.level?[{label:'Уровень',have:f.careerProgress(p).level,need:target.level,unit:''}]:[];
 if(!target.records)return rows;
 const scores=target.records.map(r=>s.records?.[p.id+':'+r]??0).filter(Number.isFinite);
 rows.push({label:target.label,have:Math.max(0,...scores),need:80,unit:'%'});
 return rows;
}
function list(f,s,p,all=false){
 return entries.filter(x=>all||x.roles.includes(p.role)).map(x=>{
  const eligible=x.roles.includes(p.role);
  return {...x,progress:eligible?progress(f,s,p,x.key):[],status:!eligible?'other':x.learn?(f[x.learn](s,p)?'learned':'locked'):x.partner?'pair':'basic'};
 });
}
function unlockedByLevel(f,s,p,beforeXp){
 const before={...p,matchXp:beforeXp};
 return entries.filter(x=>x.learn&&milestones[x.key]?.level&&x.roles.includes(p.role)&&f[x.learn](s,p)&&!f[x.learn](s,before)).map(x=>x.key);
}
function unlockedByTraining(f,beforeState,afterState,before,after){
 if(!before||!after||before.id!==after.id||before.role!==after.role)return [];
 return entries.filter(x=>x.learn&&x.roles.includes(after.role)&&
  f[x.learn](afterState,after)&&!f[x.learn](beforeState,before)).map(x=>x.key);
}
return {list,unlockedByLevel,unlockedByTraining,count:entries.length};
});
