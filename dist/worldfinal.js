(function(root,factory){const c=factory(typeof module==='undefined'?root.League:require('./season'),typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.WorldFinal=c})(globalThis,(League,F)=>{
 function next(s){
  const l=League.ensure(s),r=League.outcome(l);
  if(r?.movement!=='champion'||s.worldFinals?.some(x=>x.season===l.number))return null;
  const rival=League.standings(l).find(t=>t.rank===2),played=l.results.at(-1),key='W'+l.number+'-final';
  if(!rival||!played)return null;
  return {key,day:played.day+2,season:l.number,opponent:League.club(rival.id),arena:'aurora',venue:'Стадион «Меридиан»',weather:F.forecastWeather(played.day+2,'aurora'),neutral:true};
 }
 function available(s){const q=next(s);return q&&s.day>=q.day?q:null;}
 const score=x=>Array.isArray(x)&&x.length===2&&x.every(y=>Number.isSafeInteger(y)&&y>=0);
 function record(s,m){
  const q=available(s);if(!q||m.phase!=='FINISHED'||m.worldKey!==q.key||!m.matchId||!score(m.score))return null;
  const tie=m.score[0]===m.score[1];
  if(tie&&(!score(m.penalties)||m.penalties[0]===m.penalties[1]))return null;
  const won=tie?m.penalties[0]>m.penalties[1]:m.score[0]>m.score[1],earned=won?650:150;
  const receipt={key:q.key,season:q.season,day:s.day,id:m.matchId,rival:q.opponent.name,won,score:[...m.score],penalties:tie?[...m.penalties]:null,earned};
  s.worldFinals??=[];s.worldFinals.unshift(receipt);F.postCoins(s,earned,'Мировой финал','match');
  if(won)s.worldFinalTitles=(s.worldFinalTitles??0)+1;
  F.matchCondition(s,m,won?1:-1,{finalVictory:won});F.leagueCityFinish(s,m);F.log(s,'Мировой финал · '+(won?'победа':'поражение')+' · +'+earned+' ◈');
  return receipt;
 }
 return {next,available,record};
});
