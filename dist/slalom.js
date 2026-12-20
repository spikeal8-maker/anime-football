(function(root,factory){const c=factory();if(typeof module!=='undefined')module.exports=c;else root.Slalom=c})(globalThis,()=>{
const laneX=i=>125+175*i;
const count=practice=>practice?3:12;
const levels={easy:{name:'Легко',pace:1.28,after:7},normal:{name:'Обычно',pace:1,after:4},hard:{name:'Сложно',pace:.78,after:2}};
function gate(seed,round,level='normal'){
 const cfg=Object.hasOwn(levels,level)?levels[level]:levels.normal;
 const first=((seed>>>0)%3),n=(Math.imul((seed>>>0)^0x85ebca6b,31+round*2)>>>0);
 const lane=(first+round+(round>=4?Math.floor(round/4):0))%3;
 const blocker=(lane+1+n%2)%3;
 return {lane,blocker,duration:Math.round(Math.max(1080,1800-round*55)*cfg.pace),moving:round>=cfg.after,phase:(n%360)*Math.PI/180};
}
function defender(g,t){return laneX(g.blocker)+(g.moving?55*Math.sin(t/180+g.phase):0)}
function resolve(g,lane){
 if(!Number.isInteger(lane)||lane<0||lane>2)return {points:0,message:'Ворота пропущены.'};
 if(Math.abs(laneX(lane)-defender(g,g.duration))<65)return {points:-50,message:'Касание защитника · −50'};
 return lane===g.lane?{points:100,message:'Ворота пройдены · +100'}:{points:0,message:'Неверная дорожка · 0'};
}
return {levels,count,laneX,gate,defender,resolve};
});
