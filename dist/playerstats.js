(function(root,factory){const c=factory(typeof module==='undefined'?root.Football:require('./core'),typeof module==='undefined'?root.Abilities:require('./abilities'));if(typeof module!=='undefined')module.exports=c;else root.PlayerStats=c})(globalThis,(F,Abilities)=>{
 const fields=['shots','goals','passes','completed','tackles','saves'];
 function mark(m,p,k){if(p?.team!==0||!fields.includes(k))return;m.playerStats??={};const q=m.playerStats[p.id]??={};q[k]=(q[k]??0)+1;}
 const xpCap=9900,progress=F.careerProgress;
 function trainingAward(p,day,score){
  if(!p||!Number.isSafeInteger(day)||day<1||!Number.isFinite(score)||score<.8||p.lastTrainingXpDay===day)return 0;
  return Math.min(10,xpCap-progress(p).xp);
 }
 function awardTrainingProgress(p,day,score){
  const n=trainingAward(p,day,score);
  if(n){p.matchXp=progress(p).xp+n;p.lastTrainingXpDay=day;}
  return n;
 }
 function awardMatchProgress(s,m){
  const played=new Set([...(m.players??[]),...(m.exited??[])].filter(x=>x?.team===0).map(x=>x.id));
  m.xpAwards=[];
  for(const p of [...s.p,...(s.reserve??[])])if(played.has(p.id)){
   const before=progress(p);p.matchXp=Math.min(xpCap,before.xp+30);
   const after=progress(p),gain=after.xp-before.xp;
   if(gain){
    const unlocked=after.level>before.level?Abilities.unlockedByLevel(F,s,p,before.xp):[];
    m.xpAwards.push({id:p.id,name:p.name,gain,before:before.level,after:after.level,...(unlocked.length?{unlocked}:{})});
   }
  }
 }
 function settle(s,m){
  const key=m.fixture??m.cupKey??m.worldKey;
  if(m.phase!=='FINISHED'||typeof key!=='string'||!m.playerStats)return false;
  const season=s.league?.number??1;s.playerStatSeasons??={};
  const b=s.playerStatSeasons[season]??={ids:[],players:{}};
  if(b.ids.includes(key))return false;
  b.ids.push(key);
  if(m.official===true)awardMatchProgress(s,m);
  for(const [id,x] of Object.entries(m.playerStats)){
   const q=b.players[id]??={};
   for(const k of fields){const n=x[k];if(Number.isSafeInteger(n)&&n>0)q[k]=(q[k]??0)+n;}
  }
  return true;
 }
 function current(s,id){
  const b=s.playerStatSeasons?.[s.league?.number??1];
  return {tracked:b?.ids.length??0,...Object.fromEntries(fields.map(k=>[k,b?.players?.[id]?.[k]??0]))};
 }
 return {mark,settle,current,progress,trainingAward,awardTrainingProgress};
});
