(function(root,factory){const c=factory(typeof module==='undefined'?root.League:require('./season'),typeof module==='undefined'?root.Cup:require('./cup'),typeof module==='undefined'?root.WorldFinal:require('./worldfinal'),typeof module==='undefined'?root.Football:require('./core'));if(typeof module!=='undefined')module.exports=c;else root.CommunityCup=c})(globalThis,(League,Cup,WorldFinal,F)=>{
 const phases=['Полуфинал','Финал'],rivals=['nord','ember'];
 function enter(s,id){
  const p=[...s.p,...(s.reserve??[])].find(q=>q.id===id);
  if(!p||s.communityCup||F.bond(p,'mia').chapter<2||F.cityPlace(s,id)!=='team')return null;
  return s.communityCup={enteredFor:id,results:[],day:s.day+1,status:'entered'};
 }
 function next(s){
  const a=s.communityCup;if(a?.status!=='entered')return null;
  const i=a.results.length,opponent=League.club(rivals[i]);if(!opponent||i>1)return null;
  return {key:'MIA-R'+i,community:true,day:a.day,opponent,title:phases[i],arena:'garden',venue:'Парк фонарей',weather:F.forecastWeather(a.day,'garden')};
 }
 function available(s){
  const f=next(s);return f&&s.day>=f.day&&s.lastOfficialMatchDay!==s.day&&!League.available(s)&&!Cup.available(s)&&!WorldFinal.available(s)?f:null;
 }
 const valid=x=>Array.isArray(x)&&x.length===2&&x.every(y=>Number.isSafeInteger(y)&&y>=0);
 function record(s,m){
  const f=available(s),a=s.communityCup;if(!f||m.phase!=='FINISHED'||m.communityKey!==f.key||!m.matchId||!valid(m.score))return null;
  const tie=m.score[0]===m.score[1];
  if(tie&&(!valid(m.penalties)||m.penalties[0]===m.penalties[1]))return null;
  const win=tie?m.penalties[0]>m.penalties[1]:m.score[0]>m.score[1];
  const r={key:f.key,id:m.matchId,day:s.day,title:f.title,rival:f.opponent.name,win,score:[...m.score],penalties:tie?[...m.penalties]:null,award:win?(a.results.length?180:60):0};
  a.results.push(r);a.day=s.day+1;F.postCoins(s,r.award,'Турнир Мии · '+f.title,'match');
  if(!win)a.status='lost';else if(a.results.length===2)a.status='won';
  F.matchCondition(s,m,win?1:-1);F.log(s,'Турнир Мии · '+f.title+' · '+(win?'победа':'поражение'));
  return r;
 }
 return {enter,next,available,record};
});
