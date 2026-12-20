(function(root,factory){const c=factory(typeof module==='undefined'?root.League:require('./season'),typeof module==='undefined'?root.Football:require('./core'));if(typeof module==='undefined')root.Cup=c;else module.exports=c})(globalThis,(League,F)=>{
const names=['Четвертьфинал','Полуфинал','Финал'],days=[4,12,22], bonuses=[80,120,240];
function ensure(s){
 const l=League.ensure(s),d=League.division(l.level);
 if(!s.cup||s.cup.season!==l.number||s.cup.level!==l.level){
  let rivals=d.clubs.filter(x=>x.id!=='ray').map(x=>x.id),k=(l.number-1)%rivals.length;
  rivals=[...rivals.slice(k),...rivals.slice(0,k)];const sides=['ray',...rivals],pairs=[];
  for(let i=0;i<8;i+=2)pairs.push({home:sides[i],away:sides[i+1]});
  s.cup={season:l.number,level:l.level,rounds:[pairs],finished:false,winner:null,eliminated:false,cupCash:0};
 }
 return s.cup
}
function next(s){
 const l=League.ensure(s),c=ensure(s);if(c.finished)return null;
 const index=c.rounds.length-1,match=c.rounds[index].find(x=>[x.home,x.away].includes('ray')&&!x.winner);if(!match)return null;
 const opponent=League.club(match.home==='ray'?match.away:match.home);
 const day=l.startDay+days[index],arena=League.club(match.home).arena;
 return {key:'C'+c.season+'-D'+c.level+'-R'+index,index,title:names[index],opponent,day,arena,venue:League.club(match.home).stadium,...match,weather:F.forecastWeather(day,arena)};
}
function available(s){const f=next(s);return f&&s.day>=f.day&&!League.available(s)?f:null;}
const valid=nums=>Array.isArray(nums)&&nums.length===2&&nums.every(x=>Number.isSafeInteger(x)&&x>=0);
function fill(c,index){
 const l={number:c.season+303};
 c.rounds[index].forEach((m,i)=>{
  if(m.winner)return;
  m.score=League.scoreSim(l,index*10+i,m.home,m.away);
  const tie=m.score[0]===m.score[1];
  if(tie)m.penalties=(c.season+index+i)%2?[5,4]:[4,5];
  m.winner=(tie?m.penalties[0]>m.penalties[1]:m.score[0]>m.score[1])?m.home:m.away;
 });
 if(index===2){c.finished=true;c.winner=c.rounds[2][0].winner;return;}
 const sides=c.rounds[index].map(x=>x.winner),pairs=[];
 for(let i=0;i<sides.length;i+=2)pairs.push({home:sides[i],away:sides[i+1]});
 c.rounds.push(pairs);
}
function record(s,m){
 const f=available(s),c=ensure(s);
 if(!f||m.phase!=='FINISHED'||m.cupKey!==f.key||!valid(m.score))return false;
 const tie=m.score[0]===m.score[1];
 if(tie&&(!valid(m.penalties)||m.penalties[0]===m.penalties[1]))return false;
 const win=tie?m.penalties[0]>m.penalties[1]:m.score[0]>m.score[1],home=f.home==='ray';
 const pair=c.rounds[f.index].find(x=>x.home===f.home&&x.away===f.away);
 pair.winner=win?'ray':f.opponent.id;pair.score=home?[...m.score]:[...m.score].reverse();pair.extra=!!m.extraTime;
 if(tie)pair.penalties=home?[...m.penalties]:[...m.penalties].reverse();
 const award=win?bonuses[f.index]:0;c.cupCash+=award;F.postCoins(s,award,'Кубок · '+names[f.index],'match');
 F.matchCondition(s,m,win?1:-1,{finalVictory:win&&f.index===2});F.leagueCityFinish(s,m);F.log(s,names[f.index]+': '+(win?'Клуб прошёл дальше':'Атлетик Рэй выбыл')+(award?' · +'+award+' ◈':''));
 fill(c,f.index);if(!win){c.eliminated=true;while(!c.finished)fill(c,c.rounds.length-1);}
 if(c.winner==='ray'){s.cupTitles=(s.cupTitles??0)+1;F.log(s,'Атлетик Рэй выиграл кубок · сезон '+c.season);}
 return {win,award,finished:c.finished};
}
return {names,ensure,next,available,record};
});
