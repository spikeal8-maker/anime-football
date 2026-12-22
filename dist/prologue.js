'use strict';
window.YardPrologue=(()=>{
 const svg=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
 const icons={
  borrow:svg('<circle cx="12" cy="7" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>'),
  repair:svg('<path d="M8 21h8M12 21V8M8 8h8M12 8V3M7 3h10m-2 8h4v5h-3"/>'),
  buy:svg('<path d="m4 10 2-5h12l2 5M5 10v10h14V10M9 20v-6h6v6M3 10h18"/>'),
  feet:svg('<path d="M4 19h13q4 0 3-3l-5-2-4-6H8l-1 7zM3 19v2h17"/>'),
  lead:svg('<path d="M3 17c7 1 11-4 15-9m-6 0h6v6M3 8h4"/>'),
  right:svg('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
  left:svg('<path d="M20 12H5m6-6-6 6 6 6"/>'),
  centre:svg('<path d="M8 5h8v14H8zm-4 15h16"/>'),
  hold:svg('<path d="M12 3 5 6v5q0 7 7 10 7-3 7-10V6z"/>'),
  shot:svg('<circle cx="12" cy="12" r="8"/><path d="m12 8 4 3-1.5 4h-5L8 11l4-3Zm0 0V4m4 7 3-1m-4.5 5 2 3m-7-3-2 3M8 11l-3-1"/>'),
  skip:svg('<path d="m7 6 8 6-8 6zm11 0v12"/>'),
  replay:svg('<path d="M4 12a8 8 0 1 1 2.3 5.7M4 12V6m0 6h6"/>')
 };
 // Alex's near and support legs are drawn separately, with distinct shorts, socks and boots.
 const practiceSupport='<path d="M-8 8h7l-1 7-4 7-5-1 3-7Z" fill="#415b6a" stroke="#233540" stroke-width="1.1"/><path d="M-8 11h6l-1 3-5 1Z" fill="#778b91"/><path d="m-10 18 6 1-2 4-6-1Z" fill="#39565b"/><path d="m-12 21 6 1 .3 3-9.3 1-1-1.4 1.8-2Z" fill="#202e3b" stroke="#172832" stroke-width="1.05"/><path d="m-15 25 8.3-.7" stroke="#526969" stroke-width=".95"/>';
 const practiceStrike='<path d="M2 7l7-1 3 8-3 3-1 6-6-.8 1-7-3-4Z" fill="#567787" stroke="#263a45" stroke-width="1.15" stroke-linejoin="round"/><path d="m4 13 6-.7-.4 2.2-6 1.1Z" fill="#96a5a0"/><path d="m3 17 6-.3-1.5 6.2-5-.3Z" fill="#3e5861"/><path d="m3 21 6 .2 6 2.1.6 2.2-11 .5-2-1.6Z" fill="#273847" stroke="#182934" stroke-width="1.05"/><path d="m5 25 9-.25m-8-2 3 .1" stroke="#688783" stroke-width="1"/>';
 function player(x,y,kit,group,localLabel='',rightPose=false,illustration='',runReady='',bodySet=''){
  const practiceActor=group==='yard-shooter'||group==='yard-neighbor-offer';
  const poses=runReady&&practiceArtSource(runReady)&&practiceArtSource(illustration)?
   '<g class="district-stance">'+practiceImage(runReady,-23,-55,46,80)+'</g><g class="district-stride">'+practiceImage(illustration,-23,-55,46,80)+'</g>':'';
  const anime=bodySet?'<g class="yard-anime-sprite">'+bodySet+'</g>':practiceActor||illustration==='hero'?practiceSprites(group):illustration&&practiceArtSource(illustration)?'<g class="yard-anime-sprite">'+(poses||practiceImage(illustration,-23,-55,46,80))+'</g>':'';
  return '<g transform="translate('+x+' '+y+')" style="--yard-kit:'+kit+'"><g class="'+group+'">'+
   '<ellipse cx="0" cy="25" rx="14" ry="2.7" fill="#14292b" opacity=".58"/>'+
   (anime?'<g class="yard-practice-vector">':'')+'<g class="yard-leg-back">'+(practiceActor?practiceSupport:'<path d="M-4 6-6 15-9 21l5 2 5-7 1-8Z" fill="#4d5666" stroke="#222d3a" stroke-width="1.2"/><path d="m-8 20 5 2-1 3-10 1-1-2Z" fill="#202c39" stroke="#182934" stroke-width="1.1"/><path d="m-13 25 8-.4" stroke="#7c8b86" stroke-width="1"/>')+'</g>'+
   '<g class="yard-leg-front" data-yard-joint="hip">'+(practiceActor?practiceStrike:group==='yard-receiver'?
     '<path d="M2 6 5 11 1 17-3 22l-5-2 4-7 1-7Z" fill="#627783" stroke="#263440" stroke-width="1.2"/><path d="m-8 19 6 2-2 4-10-1-1-2Z" fill="#253449" stroke="#182934" stroke-width="1.15"/><path d="m-13 23 8 1" stroke="#97a28c" stroke-width="1"/>':
     '<path d="M3 6 9 7l1 8-2 8-5-.5 1-8-3-6Z" fill="#687d87" stroke="#263440" stroke-width="1.2"/><path d="m3 21 6 .2 6 2.1.6 2.2-11 .5-2-1.6Z" fill="#253449" stroke="#182934" stroke-width="1.15"/><path d="m5 25 9-.25m-8-2 3 .1" stroke="#97a28c" stroke-width="1"/>')+'</g>'+
   '<path d="M-7-8 4-9l6 5 0 9-3 4-6-1-7 1-4-5Z" fill="var(--yard-kit)" stroke="#26313b" stroke-width="1.3"/>'+
   '<path d="M-8 5 8 4l2 6-6 2-4-2-6 2-4-3Z" fill="#29384c" stroke="#26313b" stroke-width="1.15"/>'+
   (practiceActor?'<g class="yard-shooter-arms" aria-hidden="true">'+
    '<g class="yard-shooter-arm-left" data-yard-joint="shoulder"><path d="M-9-7q-3 2-3.8 6L-9 1l3.5-6Z" fill="#527d8e" stroke="#263844" stroke-width="1.1"/><path d="m-12.6-.4-1.5 4 1.1 4.4 2.4 1.1 1.4-1.3-1.6-2.7 1.4-4Z" fill="#b78060" stroke="#533f3a" stroke-width=".85" stroke-linejoin="round"/><path d="m-12.4 7.5 1.9.7" stroke="#d59c77" stroke-width=".8"/></g>'+
    '<g class="yard-shooter-arm-right" data-yard-joint="shoulder"><path d="M6.2-7.5q3.5.3 5.9 4.5L10.7.2 7.1-2Z" fill="#79abb4" stroke="#263844" stroke-width="1.1"/><path d="m11.9-2.6 2.1 3.8 1.1 4.7-.8 1.8-2.5.3-1.2-1.6.7-1.8-1.1-3.3-1.2-1.4Z" fill="#d29a75" stroke="#593f36" stroke-width=".9" stroke-linejoin="round"/><path d="m12.1 5.6 1.8-.3" stroke="#f2bd91" stroke-width=".85"/></g></g>':group==='yard-market-alex'?'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-8-5-11 1-12 7" stroke="#dfab84" stroke-width="3"/><g class="yard-market-catch" data-yard-joint="shoulder"><path d="M8-5 11-1 13 1" stroke="#26313b" stroke-width="4.8"/><path d="M8-5 11-1 13 1" stroke="#dfab84" stroke-width="3"/></g></g>':'<path class="yard-arm" d="'+(group==='yard-runner'||rightPose?'M-6-5l-9 6-3-2':'M-6-5l-9 6-3-2m24-4 8 2 3-4')+'" fill="none" stroke="#e0a87e" stroke-width="2.8" stroke-linecap="round"/>')+
   (group==='yard-runner'?'<g class="yard-welcome-arm" data-yard-joint="shoulder"><path d="M8-5 12-11 13-17m0 1 2-2" fill="none" stroke="#314051" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8-5 12-11 13-17m0 1 2-2" fill="none" stroke="#dba786" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></g>':'')+
   (group==='yard-shooter'?'<g class="yard-shooter-head" data-yard-joint="neck">':'')+'<circle cx="0" cy="-15" r="7" fill="#dda47b"/><path d="M-7-12q-5-7 1-10 3-2 11-2l-1 3 6 2-4 3-4 1-4-3-4 8Z" fill="#272737"/>'+
   '<path d="M3-15h2" stroke="#392e35" stroke-width="1.2"/>'+(group==='yard-shooter'?'</g>':'')+(group==='yard-shooter'?'<path d="M1-7l-4 3" stroke="#355863" stroke-opacity=".86" stroke-width="1.15"/>':'<path d="M-1-7l-5 3" stroke="#fff1cf" stroke-opacity=".65" stroke-width="1.4"/>')+
   (anime?'</g>'+anime:'')+localLabel+'</g></g>';
 }
 function reporter(notes){
  return '<g data-sofia-pose="'+(notes?'notes':'listen')+'"><ellipse cy="21" rx="13" ry="3" fill="#15272a" opacity=".58"/>'+
   '<path d="M-6 9-7 19-11 20m15-11 2 10 4 1" stroke="#242e40" stroke-width="5" stroke-linecap="round" fill="none"/>'+
   '<path d="M-9-11q6-4 16-1l6 25-21 2-5-8Z" fill="#ad849e" stroke="#283343" stroke-width="1.5"/>'+
   '<path d="M-6-10 2-5 7-10m-5 5v15" fill="none" stroke="#e7bead" stroke-width="1.8"/>'+
   '<path d="M-12-15q-5-11 6-15 12-5 16 6 2 6-3 14l-3-4-6 1-8 4Z" fill="#322a3e" stroke="#1f2937" stroke-width="1.3"/>'+
   '<path d="M-7-21q4 0 10-4l4 7-3 6q-7 4-11-2Z" fill="#efb690"/><path d="M-3-19h2m4 0h1" stroke="#463543" stroke-width="1.2"/>'+
   '<path d="m-10-7 6 10 8-2" stroke="#d9a486" stroke-width="3" stroke-linecap="round" fill="none"/>'+
   '<g class="yard-sofia-notebook" transform="translate(7 1) rotate(-13)"><path d="M-7-5H7V6H-7z" fill="#efd3a0" stroke="#3d3645" stroke-width="1.4"/><path d="M0-4v9m-5-7h3m-3 2h3m5-2h2m-2 2h2" stroke="#905f55" stroke-width=".75" fill="none"/></g>'+
   '<g class="yard-sofia-hand"><path d="'+(notes?'M11-6 8-1 5 1':'M11-6 14-2 10 3')+'" stroke="#e5ad8c" stroke-width="3" stroke-linecap="round" fill="none"/>'+
   (notes?'<path d="m9-5-4 7" stroke="#4a3c4c" stroke-width="1.1" stroke-linecap="round"/>':'')+'</g></g>';
 }
 function pitchAthlete(kit,pose,number){
  const group=pose==='run'?'duo-athlete-run':pose==='kick'?'duo-athlete-kick':pose==='trap'?'duo-athlete-trap':'duo-athlete-idle';
  return player(0,0,kit,group,'<text y="5" text-anchor="middle" fill="#142936" font-size="8" font-weight="850">'+number+'</text>');
 }
 const balls='<path d="M0-4 3.8-1.2 2.4 3.2h-4.8l-1.4-4.4Z" fill="#203133"/><path d="m0-4 1-4m2.8 6.8 3.6-.9m-5 5.3 2.1 3m-6.9-3-2.1 3m.7-7.4-3.6-.9" fill="none" stroke="#263b3b" stroke-width=".75"/>';
 const ownedBallIds=new Set(['borrow','repair','buy']);
 const ballLook=(id)=>ownedBallIds.has(id)?' data-first-ball="'+id+'"':'';
 const ballFace='<circle class="yard-owned-face" r="7.6" fill="#fff3cf" stroke="#3f4d45" stroke-width="1"/>'+balls+
  '<path class="yard-ball-seam" d="M-6 3q5 4 11 1" fill="none" stroke-width="1.5" stroke-linecap="round"/>';
 function practiceArtSource(key){
  const src=window.RisingYardArt?.[key];
  return typeof src==='string'&&(/^\/runtime\/yard-art-[a-f0-9]{24}\.webp$/.test(src)||/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src))?src:'';
 }
 function practiceImage(key,x,y,w,h){
  const src=practiceArtSource(key);
  return src?'<image class="yard-anime-'+key+'" href="'+src+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="'+(['court','district-port','district-garden','district-tram','harbor-final-touchline','harbor-cup-result','academy-touchline','academy-handoff','city-gear-owned','city-gear-loan','city-debrief','national-tunnel','first-ball-workshop','first-ball-market','first-ball-borrow'].includes(key)?'none':'xMidYMax meet')+'" data-yard-anime-image="'+key+'"/>':'';
 }
 function practiceSprites(kind){
  const neighbour=kind==='yard-neighbor-offer';
  const frames=neighbour?['neighbour','offer']:['ready','windup','contact','follow'];
  if(!frames.every(k=>practiceArtSource(k)))return '';
  return '<g class="yard-anime-sprite"'+(neighbour?' transform="scale(-1 1)"':'')+'>'+
   frames.map(k=>neighbour?practiceImage(k,-24,-52,53,78):practiceImage(k,-29,-40,52,66)).join('')+'</g>';
 }
 function firstPracticePitch(){
  return '<g class="yard-practice-pixels" aria-hidden="true" pointer-events="none">'+
   '<defs><linearGradient id="practice-dusk" x2="0" y2="1"><stop stop-color="#527259"/><stop offset=".62" stop-color="#426551"/><stop offset="1" stop-color="#294d43"/></linearGradient><pattern id="practice-turf" width="37" height="17" patternUnits="userSpaceOnUse"><path d="M2 3h4v1H2zm10 8h3v1h-3zm9-6h2v2h-2zm10 8h4v1h-4z" fill="#a4b385" opacity=".28"/><path d="M8 6h3v2H8zm10 7h5v1h-5zm9-11h4v2h-4z" fill="#183b34" opacity=".33"/></pattern><pattern id="practice-brick" width="22" height="12" patternUnits="userSpaceOnUse"><path d="M0 6h22M0 0h22M5 0v6m13 0v6" stroke="#282939" stroke-opacity=".46" fill="none" stroke-width="1"/><path d="M1 1h7m4 6h6" stroke="#ca9174" stroke-width=".8" opacity=".38"/></pattern></defs>'+
   '<path data-yard-grass="practice" d="M170 193h331l128 147H35Z" fill="url(#practice-dusk)"/>'+
   '<path d="M164 199h343l13 15H151Zm-27 31h396l18 21H117Zm-39 42h471l24 26H73Zm-43 46h555l18 22H35Z" fill="#859365" opacity=".18"/>'+
   '<path d="M170 193h331l128 147H35Z" fill="url(#practice-turf)" shape-rendering="crispEdges"/>'+
   '<path data-yard-practice-markings="goal-and-start" d="M170 193h331l128 147H35Zm14 0-18 22h323l-14-22M219 193l-11 10h234l-8-10M264 276q60 23 127 0" stroke="#ded3a1" stroke-opacity=".52" fill="none" stroke-width="1.4"/>'+
   '<ellipse cx="230" cy="319" rx="11" ry="2.5" fill="none" stroke="#d8c490" stroke-opacity=".44" stroke-width="1.05"/>'+
   '<path d="M68 338h34m412-2h27m-432-56h13m433 5h17m-448-38h9" stroke="#a6ae79" opacity=".42" stroke-width="1.1" stroke-dasharray="3 4 2"/>'+
   '</g>';
 }
 function art(drill,pair='',overlay='',dusk=false,atmosphere='',practice=false,paintKey='court'){
  const evening=dusk?'<g class="yard-final-night" aria-hidden="true"><path d="M0 0h640v185H0z" fill="#182540" opacity=".64"/><path d="M462 84a24 24 0 1 0 21 38 24 24 0 0 1-21-38Z" fill="#ffe1ac"/><path d="M399 73h4m-2-2v4m83-19h4m-2-2v4m-158 53h4m-2-2v4" stroke="#f2d5ac" stroke-width="1.1" stroke-linecap="round"/><path d="M0 86h129v99H0zM499 72h141v112H499z" fill="url(#yard-windows)" opacity=".72"/></g>':'';
  const lamps=dusk?'<g class="yard-final-lamps" aria-hidden="true"><ellipse cx="76" cy="269" rx="41" ry="11" fill="#f4b973" opacity=".19"/><path d="M75 185h13l30 79H41Z" fill="#ffe2a4" opacity=".14"/><path d="M72 181h18l-2 4H73zM556 206h47v40h-47z" fill="#ffd58d"/><path d="M555 205h49v42h-49zM580 205v42m-25-21h49" stroke="#76574d" stroke-width="1.6" fill="none"/></g>':'';
  return '<svg class="yard-art" viewBox="0 0 640 352" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
   '<defs><linearGradient id="yard-sky" x2="0" y2="1"><stop stop-color="#3a5470"/><stop offset=".58" stop-color="#e9a576"/><stop offset="1" stop-color="#ffdca0"/></linearGradient><linearGradient id="yard-ground" x2="0" y2="1"><stop stop-color="#506e62"/><stop offset="1" stop-color="#1b383b"/></linearGradient><linearGradient id="yard-window" x2="0" y2="1"><stop stop-color="#ffe5a1"/><stop offset="1" stop-color="#c88e63"/></linearGradient><pattern id="yard-windows" width="24" height="20" patternUnits="userSpaceOnUse"><path fill="#293e55" d="M5 5h10v8H5z"/><path fill="#eec68e" opacity=".52" d="M6 6h4v5H6z"/></pattern><pattern id="yard-fence" width="12" height="12" patternUnits="userSpaceOnUse"><path d="m0 6 6-6 6 6-6 6Z" stroke="#33585a" stroke-width=".75" fill="none"/></pattern></defs>'+
   '<path fill="url(#yard-sky)" d="M0 0h640v253H0z"/>'+(dusk?'':'<circle cx="468" cy="119" r="55" fill="#ffe5a0" opacity=".16"/><circle cx="468" cy="119" r="34" fill="#ffeac0"/>')+
   '<g class="yard-cloud" fill="#fff2ca" opacity=".36"><path d="M48 85q45-12 91-2 25-12 64-3l56 8H48Z"/><path d="M311 54q33-15 77-5l64 6Zm211 29q30-13 62-6l46 6Z"/></g>'+
   '<path d="M0 169h27v-39h16v-10h37v61h42v-27h35v-22h44v45h23v-20h29v-9h36v47h35v-22h17v-23h49v28h37v-34h25v-17h42v89H0Z" fill="#6b777e"/>'+
   '<path d="M0 86h129v117H0zM499 72h141v131H499z" fill="#48546a"/><path d="M0 86h129v99H0zM499 72h141v112H499z" fill="url(#yard-windows)"/><path d="M0 84h131m365-14h144" stroke="#293b50" stroke-width="5"/>'+
   evening+'<path d="M0 197Q320 177 640 195v157H0Z" fill="url(#yard-ground)"/><path d="M174 190h332l111 92H63Z" fill="#486c58"/><path d="M174 190h332l111 92H63zM343 190l-7 92" fill="none" stroke="#d3c494" stroke-opacity=".65" stroke-width="1.8"/>'+
   (!drill&&!pair?'<g class="yard-evening-ground"><path d="M169 195h344l30 25H142Zm-55 47h451l18 16H94Z" fill="#a0b77e" opacity=".13"/><path d="M303 190h20L213 282h-62Zm132 0h10l-22 92h-35Zm48 0h10l68 92h-27Z" fill="#162d3d" opacity=".18"/><path d="M155 226q160-12 375 3M127 253q217-19 441 2" fill="none" stroke="#edda9a" stroke-opacity=".14" stroke-width="2" stroke-dasharray="13 9 2 11"/><ellipse class="yard-evening-light" cx="385" cy="237" rx="151" ry="37" fill="#f7bc77" opacity=".09"/></g>':'')+
   '<path d="M0 287q285-22 640 2v63H0Z" fill="#273e44"/><path d="M0 323q278-23 640-8" fill="none" stroke="#a98f70" stroke-width="2" opacity=".45"/>'+
   '<path d="M133 146h394v62H133z" fill="url(#yard-fence)" opacity=".8"/><path d="M133 210v-64h394v61m-315-61v62m82-62v61m82-61v61m82-61v61" fill="none" stroke="#344c55" stroke-width="3"/>'+
   (practice?firstPracticePitch():'')+
   (drill?'<g class="yard-net-fabric"><path d="M184 177h288l17 16v41H184z" fill="url(#yard-fence)" stroke="#a8ad8b" stroke-width="1.05"/><path d="M195 184h275m-275 12h286m-286 12h284m-284 12h284" fill="none" stroke="#8c9779" stroke-opacity=".55" stroke-width=".75"/></g><path class="yard-goal-net" d="M184 232v-55h288v55m-192-55v55m96-55v55" fill="none" stroke="#e1d3ac" stroke-width="1.9"/>':'<path d="M467 202v-24h44l13 8v19m-57-27 13 8h44m-44 0v18m-10-7 41 4m-40-11 49 5" stroke="#d8e4cf" stroke-width="1.3" fill="url(#yard-fence)"/>')+
   '<path d="M141 209l105 4m-74 42 88 1m119-23 123 2m-171 19 94 1" stroke="#c0cb81" stroke-opacity=".22" stroke-width="1"/>'+
   '<path d="M537 179h103v104H537z" fill="#654c4e"/>'+(practice?'<path d="M537 200h103v82H537Z" fill="url(#practice-brick)" opacity=".74"/>':'')+'<path d="M534 182h106l-6 14h-107z" fill="#a15c57"/><path d="M555 204h49v44h-49z" fill="url(#yard-window)"/><path d="M555 204h49v44h-49zM580 205v43m-24-22h47" stroke="#695755" fill="none" stroke-width="2"/><path d="M618 213h22v61h-22z" fill="#35474b"/>'+
   '<path d="M104 280V188q-4-6-9-7H75" stroke="#213543" stroke-width="5" fill="none"/><path d="M72 181h18l-2 4H73z" fill="#ffe4a7"/><path d="M75 185h13l20 77H52z" fill="#ffdd94" opacity=".10"/>'+
   (practice?practiceImage(paintKey,0,0,640,352)+(paintKey==='court'&&practiceArtSource('court')?'<path class="yard-anime-ground-mark" d="M162 273q157 22 326 0M66 337q245-11 502 0" fill="none" stroke="#e0d0a8" stroke-opacity=".6" stroke-width="1.15"/>':''):'')+atmosphere+lamps+(pair|| (drill?'<g transform="translate(199 276) scale(1.8)">'+player(0,0,'#679fae','yard-shooter')+'</g><g class="yard-shot-shadow"><ellipse rx="9" ry="2.8" fill="#102329" opacity=".64"/></g><g class="yard-drill-ball"><g class="yard-drill-bounce">'+ballFace+'</g></g>':
   '<g transform="translate(242 234)"><ellipse rx="29" ry="4" fill="#1b3435" opacity=".53"/></g>'+
   '<g class="yard-scrimmage"><g transform="translate(318 192) scale(.74)">'+player(0,0,'#738eaa','yard-scrimmage-press')+'</g><g transform="translate(413 205) scale(.83)">'+player(0,0,'#8d9cbb','yard-scrimmage-cover')+'</g></g>'+
   player(249,215,'#db765d','yard-runner')+player(364,206,'#e0bb67','yard-receiver')+player(481,186,'#7699ab','yard-keeper')+
   '<g class="yard-receive-dust" transform="translate(343 233)"><path d="m-3 0-12 4m20-4 6 3m-11-8 7-5" fill="none" stroke="#b6a87e" stroke-width="1.15" stroke-linecap="round"/></g>'+
   '<g class="yard-lost-ball" aria-hidden="true"><path d="M338 237q-36 12-48 25" fill="none" stroke="#b6a87e" stroke-opacity=".52" stroke-width="1.1" stroke-linecap="round"/></g>'+
   '<g class="yard-flight"><ellipse class="yard-ball-shadow" rx="7" ry="2" fill="#192d2c" opacity=".6"/><g class="yard-ball-bounce"><g class="yard-ball-spin"><circle r="7.6" fill="#fff3cf" stroke="#3f4d45" stroke-width="1"/>'+balls+'</g></g></g>'+
   '<g transform="translate(165 296)"><g class="yard-alex"><ellipse cx="-2" cy="28" rx="40" ry="5" fill="#101f28" opacity=".52"/>'+
   '<g class="yard-alex-plant"><path d="M-20-3-17 8-22 19-28 22-30 18-24 6-27 0Z" fill="#344155" stroke="#192a36" stroke-width="2.2" stroke-linejoin="round"/><path d="m-29 17 7 3-1 7-16 1-1-3 4-4Z" fill="#202c3b" stroke="#182834" stroke-width="2"/><path d="m-38 26 13-1" stroke="#7d8d81" stroke-width="1.5"/></g>'+
   '<g class="yard-trap-foot"><path d="M6-4 18-5 22 6 24 18 17 21 13 12 7 7Z" fill="#566876" stroke="#202e3e" stroke-width="2.3" stroke-linejoin="round"/><path d="m17 18 7-2 11 6q3 2 1 5l-15 1-5-4Z" fill="#263448" stroke="#1e2837" stroke-width="2"/><path d="m21 26 12-1m-9-4 4 1" stroke="#81938a" stroke-width="1.5"/></g><g class="yard-alex-rise"><path d="M-25-40q19-12 35-4l14 23 3 22h-53l-9-19Z" fill="#274d67" stroke="#1b2e41" stroke-width="2"/><path d="M-23-38q13-6 22 0 9 12 11 39h-35q-8-16-10-28Z" fill="#5e5860" stroke="#293347" stroke-width="2"/><path d="M-27-3 25-4 25 4 11 8 1 4-16 8-27 4Z" fill="#28374a" stroke="#1e2e3c" stroke-width="1.8"/><path d="M-30-23q14-6 25 5m-17 8 9-1" fill="none" stroke="#c39473" stroke-width="2"/><path d="M8-37 19-17 29-8" fill="none" stroke="#81aeb2" stroke-width="3"/>'+
   '<path class="yard-alex-answer" d="M10-34 21-31 27-44 27-51m1 9 4-5" fill="none" stroke="#efba92" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/><g class="yard-look"><path d="M-6-47v13l15 2 4-17" fill="#c88770" stroke="#343442" stroke-width="1.7"/><path d="M-9-67q12-11 25 0l4 13 6 4-6 3q-2 10-13 11l-10-5q-9-6-11-15Z" fill="#efba92" stroke="#32333d" stroke-width="1.6"/><path d="M-14-50q-6-12 0-21l-5-5 12 1 9-8-1 6 12-3-2 4 15 7-7 2 2 6-9-3-5 8-5-6-9 12Z" fill="#2c2c41" stroke="#202a37" stroke-width="1.8"/><path d="m-10-69 9-3m5 0 9 3" stroke="#788297" stroke-width="1.3"/><path d="M13-53l5-1m-2 10h4" stroke="#593c42" stroke-width="1.2"/></g></g></g></g><g class="yard-trap-dust" transform="translate(206 321)"><path d="M-11 2l-12 3m21-3 10 2m-12-4 5-5m-12 4-5-4" fill="none" stroke="#a49573" stroke-width="1.1" stroke-linecap="round"/></g>'))+
   overlay+'<path d="M0 0h640v352H0z" fill="none" stroke="#161e2b" stroke-width="8" stroke-opacity=".4"/></svg>';
 }
 const label={borrow:['К соседу','Бесплатно · одолжить'],repair:['В мастерскую','Бесплатно · починить'],buy:['На рынок',null]};
 function scene(coins,choices,short){
  const porch='<g class="yard-porch" aria-hidden="true">'+
   '<path d="M0 0h640v28L0 72zM0 0h65v352H0z" fill="#19232e"/>'+
   '<path d="M59 0h21v352H59z" fill="#674e4b"/><path d="M64 0v352" stroke="#a17861" stroke-opacity=".42" stroke-width="3"/>'+
   '<path d="M0 307h84l23 45H0z" fill="#302a36"/><path d="M0 311h80m-80 14h89" stroke="#b27b60" stroke-opacity=".55" fill="none"/>'+
   '<path d="M70 194h10q8 4 0 8H70z" fill="#d9b27a"/>'+
   '<path d="M571 0h69v352h-17L615 48z" fill="#1a2532" fill-opacity=".86"/></g>';
  const hit=(id)=>choices[id].cost<=coins?'<rect class="yard-destination-hit" x="-36" y="-16" width="72" height="72" rx="8" fill="transparent"/>':'';
  const sign=(id,text,w)=>'<g class="yard-route-sign" data-route-sign="'+id+'" transform="translate(0 49)"><path d="M-4 0 0-5 4 0" fill="#1d3631"/><rect x="'+(-w/2)+'" width="'+w+'" height="18" rx="4" fill="#1d3631" stroke="#e4c58a" stroke-width="1"/><text y="12.5" fill="#fff0d0" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="750">'+text+'</text></g>';
  const destinations='<g class="yard-route-destinations" aria-hidden="true">'+
   '<g transform="translate(133 182)"><g data-yard-destination="borrow"><path class="yard-route-light" d="M-21 4h42l14 37h-74z" fill="#ffd9a4" opacity=".3"/><path d="M-16 1v41h25V1z" fill="#e5b27c" stroke="#313943" stroke-width="2"/><path d="M2 5v34h16V0z" fill="#416273" stroke="#273747" stroke-width="2"/><circle cx="5" cy="23" r="1.5" fill="#f5dc9b"/>'+sign('borrow','Сосед',46)+hit('borrow')+'</g></g>'+
   '<g transform="translate(458 138)"><g data-yard-destination="repair"><path class="yard-route-light" d="M-26 26h53l12 45h-78z" fill="#ffd99d" opacity=".26"/><path d="M-23 0h46v31h-46z" fill="#edbe88" stroke="#35434f" stroke-width="2"/><path d="M-11 23h22M0 23V9m-7 0H7m-4 6h8v7" stroke="#435261" stroke-width="2" fill="none"/>'+sign('repair','Мастерская',72)+hit('repair')+'</g></g>'+
   '<g transform="translate(541 150)"><g data-yard-destination="buy"><path class="yard-route-light" d="M-23 27h46l17 39h-78z" fill="#ffd99d" opacity=".29"/><path d="M-18 5h36v29h-36z" fill="#dcaf79" stroke="#35434f" stroke-width="2"/><path d="M-22 3h44l-4 8h-36z" fill="#d68368" stroke="#5b4d55" stroke-width="1.5"/><g transform="translate(0 22) scale(.82)">'+ballFace+'</g>'+sign('buy','Рынок',47)+hit('buy')+'</g></g></g>';
  return '<section class="yard-intro yard-first-touch'+(short?' yard-short yard-prefer-still':'')+'" aria-labelledby="yard-title"><div class="yard-window">'+art(false,'',porch+destinations)+
   '<div class="yard-scrim"></div><div class="yard-title"><span>Глава 01 · Двор</span><h2 id="yard-title">Первый мяч Алекса</h2></div>'+
   '<div class="yard-scene-tools"><button class="yard-replay" type="button" data-action="replayYardIntro" aria-label="Повторить вступительную сцену" title="Повторить сцену">'+icons.replay+'</button>'+
   '<button type="button" class="yard-skip" data-action="skipYardIntro" aria-label="Пропустить сцену и перейти к выбору" title="К выбору">'+icons.skip+'</button></div></div>'+
   '<p class="yard-story-caption" aria-hidden="true"><span class="yard-caption-play">— Сюда! Пас!</span><span class="yard-caption-welcome">— Хороший пас! Идёшь к нам?</span><span class="yard-caption-choice">Алекс: «А если и мне попробовать?»</span></p><p class="yard-reader">С порога дома Алекс видит, как ребята играют во дворе. Алекс останавливает укатившийся мяч ногой и пасует обратно ребятам. Ребята машут Алексу, зовут к себе. Алекс машет в ответ и выпрямляется. Теперь ему самому хочется сыграть. Где взять мяч?</p>'+
   '<div class="yard-actions"><p>Где возьмём мяч?</p><div class="yard-places">'+Object.entries(label).map(([id,place])=>
    '<button type="button" data-action="pickFirstBall:'+id+'" aria-label="'+place[0]+': '+choices[id].name+', '+(place[1]??choices[id].cost+' ◈')+'"'+(choices[id].cost>coins?' disabled':'')+'>'+icons[id]+'<span><b>'+place[0]+'</b><small>'+(place[1]??choices[id].cost+' ◈')+'</small></span></button>').join('')+'</div></div></section>';
 }
 const openingBeats=[
  ['01 · Заречье','Вечер во дворе','Ты живёшь в Заречье, небольшом городе у реки. Площадку за домом хотят закрыть. Соседи устраивают дерби, чтобы показать, что двор ещё играет. Пора собрать свою команду.'],
  ['02 · У поля','Чужая игра','Во дворе гаснет свет. Последний пас идёт к тебе: ты гасишь мяч. Верни его тому, кто пасовал. Дальше достань мяч, попробуй три удара и позови друга на тренировку.','Игрок у линии','Откройся справа! Я тебе отдам.'],
  ['03 · Первый выбор','Где взять мяч?','Выбери, как достать мяч для тренировки. Без трат: одолжить у соседа. Хочешь свой: подкачать старый или купить подержанный.']
 ];
 const escapeText=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 function openingBeatLine(index,name){
  const beat=openingBeats[index];
  if(index!==2||typeof name!=='string'||!name.trim())return beat[2];
  return name+', теперь дело за тобой. '+beat[2];
 }
 function openingNarration(step,name=null){
  const i=Math.max(0,Math.min(2,step|0)),beat=openingBeats[i];
  return openingBeatLine(i,name)+(beat[4]?' Игрок у линии кричит: «'+beat[4]+'»':'');
 }
 function openingAudioLabel(state){
  return {pending:'Запускаем музыку…',playing:'Музыка включена',unavailable:'Браузер не запустил музыку. Можно продолжить без звука.',muted:'Музыка выключена'}[state]??'';
 }
 function openingSource(src){
  return typeof src==='string'&&(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src)||/^\/runtime\/intro-shot-[a-f0-9]{24}\.webp$/.test(src));
 }
 function openingBack(i){
  return i>0?'<button type="button" class="story-opening-quiet" data-action="previousOpening" aria-label="К предыдущей сцене без музыки">Назад</button>':'';
 }
 function nameField(name=null,context='opening',draft=null){
  const atStart=context==='opening',id='hero-name-'+context;
  const current=atStart&&typeof draft==='string'?draft:name;
  const value=typeof current==='string'?current.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]):'';
  return '<form class="hero-name-form" data-hero-name-form="'+context+'" novalidate><label for="'+id+'">'+(atStart?'Как тебя зовут?':'Имя футболиста')+'</label><div><input id="'+id+'" name="heroName" maxlength="24" autocomplete="off" autocapitalize="words" placeholder="Имя или прозвище" aria-describedby="'+id+'-note" value="'+value+'"><button type="submit" class="story-opening-quiet hero-name-save">Сохранить имя</button></div><small id="'+id+'-note" role="status">'+(atStart&&typeof draft==='string'&&draft!==name?'Черновик. Сохрани имя или выбери мяч.':value?'В игре ты — '+value+'.':atStart?'Можно представиться сейчас или сразу выбрать мяч.':'Новое имя появится в истории и составе.')+'</small></form>';
 }
 // Position the painted cels by their planted shoe rather than the centre of the transparent atlas cell.
 const openingCelSoles=[[125,245],[123,243],[134,245],[129,244],[132,247],[134,247]];
 function openingCelLayout(pose,lean=0){
  const sole=openingCelSoles[pose],red=pose===0||pose===1||pose===4,scale=286/256;
  const footX=red?311:729,footY=red?409:417;
  return {x:footX-sole[0]*scale+lean,y:footY-sole[1]*scale,scale,footX:footX+lean,footY};
 }
 // Small continuous shifts around a planted foot bridge the painted poses.
 // Contact frames remain at their original coordinates, not extrapolated between drawings.
 function openingBodyMotion(sec,side,returned=false,caught=true){
  const t=Number.isFinite(sec)?sec:0,red=side==='red';
  const pulse=(from,to)=>t<=from||t>=to?0:Math.sin(Math.PI*(t-from)/(to-from))**2;
  const kicks=returned?!red:red,contact=returned ? .24 : .66,receive=returned?1.02:1.57;
  if(kicks){
   const wind=pulse(contact-.23,contact),release=pulse(contact,contact+.29);
   const facing=red?1:-1;
   return {shear:facing*(.048*wind-.039*release),height:1-.028*wind+.014*release};
  }
  if(!caught)return {shear:0,height:1};
  const brace=pulse(receive-.23,receive),settle=pulse(receive,receive+.28);
  return {shear:(red?1:-1)*(-.030*brace+.028*settle),height:1-.019*brace-.038*settle};
 }
 function drawOpeningCel(c,atlas,pose,lean,motion){
  const q=openingCelLayout(pose,lean);
  c.fillStyle='#25281952';c.beginPath();c.ellipse(q.footX+(pose===1?10:pose===3?-17:15),q.footY-2,41,7,-.12,0,Math.PI*2);c.fill();
  c.save();
  c.transform?.(1,0,motion.shear,motion.height,-motion.shear*q.footY,(1-motion.height)*q.footY);
  c.drawImage(atlas,pose*256,0,256,256,q.x,q.y,286,286);
  c.restore();
 }
 function openingPassFrame(sec){
  const t=Math.max(0,Math.min(2.2,Number(sec)||0)),shift=Math.max(0,Math.min(1,(t-.66)/.91));
  const travel=1-(1-shift)**1.55,settle=1-(1-Math.max(0,Math.min(1,(t-1.57)/.31)))**2;
  return {red:t>=.84?4:t>=.62?1:0,teal:t>=1.88?5:t>=1.47?3:2,trap:Math.max(0,1-(t-1.57)/.26)*(t>=1.57?1:0),
   ball:{x:411+(601-411)*travel+3*settle,y:377+9*travel+11*settle,angle:14.1*travel+.84*settle},done:t>=2.2};
 }
 function openingPassCue(previous,now){
  if(previous<1.57&&now>=1.57&&now<1.78)return 'trap';
  if(previous<.66&&now>=.66&&now<.86)return 'pass';
  return null;
 }
 const openingReturnContact=.24,openingReturnArrive=1.02;
 function openingReturnFrame(sec,end){
  const t=Math.max(0,Number(sec)||0),u=Math.max(0,Math.min(1,(t-openingReturnContact)/.78)),v=1-(1-u)**1.55;
  const windup=t<openingReturnContact,contact=!windup&&t<openingReturnContact+.14;
  const caught=end.received===true,settle=Math.max(0,Math.min(1,(t-openingReturnArrive)/.135)),ease=1-(1-settle)**2;
  // Meet the toe before a short cushioned roll. The painted supporting shoe stays planted.
  const touchX=end.x+(caught?8:0),touchY=end.y-(caught?3:0);
  const x=604+(touchX-604)*v+(end.x-touchX)*ease,y=397+(touchY-397)*v+(end.y-touchY)*ease;
  const lift=u>0&&u<1?Math.max(0,Math.sin(u*Math.PI*3))*5.2*(1-u)**1.8:0;
  const turn=-(Math.hypot((touchX-604)*v,(touchY-397)*v)+Math.hypot(end.x-touchX,end.y-touchY)*ease)/13.5;
  return {red:caught&&t>=.94?(t<1.17?1:0):4,teal:windup?2:contact?3:5,
   tealLean:windup?5*Math.sin(Math.PI*t/openingReturnContact):contact?0:-Math.max(0,4-12*(t-openingReturnContact-.14)),
   contact,done:t>=(caught?1.19:openingReturnArrive),dust:Math.max(0,1-(t-openingReturnContact)*4)*(windup?0:1),
   receiverDust:caught&&t>=openingReturnArrive?Math.max(0,1-(t-openingReturnArrive)/.17):0,
   ball:{x,y,angle:turn,lift}};
 }
 function openingReturnCue(last,now,end){
  if(last<openingReturnContact&&now>=openingReturnContact&&now-openingReturnContact<.18)return 'pass';
  return end?.received&&last<openingReturnArrive&&now>=openingReturnArrive&&now-openingReturnArrive<.16?'trap':null;
 }
 function openingLightFrame(sec,returned=false){
  const t=Number.isFinite(sec)?Math.max(0,sec):0;
  const u=returned?1:Math.max(0,Math.min(1,(t-.82)/.32));
  const lit=1-u*u*(3-2*u);
  return {lit,shade:.08+(1-lit)*.15};
 }
 function drawOpeningLight(c,state){
  c.save();
  c.fillStyle='rgba(12,21,34,'+state.shade+')';c.fillRect?.(0,0,960,540);
  if(state.lit>0){
   c.save();c.translate(338,351);c.scale(1.45,.42);c.translate(-338,-351);
   const gleam=c.createRadialGradient?.(338,351,7,338,351,142);
   if(gleam?.addColorStop){
    gleam.addColorStop(0,'rgba(255,215,140,'+(.34*state.lit)+')');
    gleam.addColorStop(.58,'rgba(255,211,132,'+(.20*state.lit)+')');gleam.addColorStop(1,'rgba(255,211,132,0)');
    c.fillStyle=gleam;c.fillRect?.(182,195,312,312);
   }
   c.restore();
  }
  c.strokeStyle='#343d37';c.lineWidth=5;c.beginPath();c.moveTo(267,274);c.lineTo(267,151);c.lineTo(288,151);c.stroke();
  c.fillStyle='#212c29';c.fillRect?.(283,146,25,10);
  c.fillStyle=state.lit>0?'rgba(255,223,159,'+(.22+state.lit*.78)+')':'#726c57';c.fillRect?.(286,154,19,3);
  c.restore();
 }
 const openingPassReplays=new WeakMap();
 function replayOpeningPass(canvas){
  if(canvas?.isConnected&&(['complete','paused'].includes(canvas.dataset.mounted)||canvas.dataset.openingFallback==='timeout'))return openingPassReplays.get(canvas)?.begin()===true;
  return false;
 }
 function pauseOpeningPass(canvas){
  if(!canvas?.isConnected)return false;
  if(canvas.dataset.mounted==='loading')canvas.dataset.openingPause='yes';
  return openingPassReplays.get(canvas)?.pause()===true;
 }
 function mountOpeningPass(canvas,reduce=false,onContact=null,returned=null,onSettled=null){
  if(!canvas||reduce||canvas.dataset.mounted||typeof window.Image!=='function'||typeof requestAnimationFrame!=='function')return;
  const plate=practiceArtSource('opening-pass-plate'),cels=practiceArtSource('opening-pass-cels');
  if(!plate||!cels||typeof canvas.getContext!=='function')return;
  const c=canvas.getContext('2d');if(!c)return;
  canvas.dataset.mounted='loading';
  const load=src=>new Promise((resolve,reject)=>{const img=new window.Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
  Promise.all([load(plate),load(cels)]).then(([back,atlas])=>{
   if(!canvas.isConnected)return;
   if(!back.naturalWidth||atlas.naturalWidth!==1536||atlas.naturalHeight!==256){canvas.dataset.mounted='fallback';canvas.dataset.openingFallback='dimensions';onSettled?.();return;}
   const replayControl=()=>canvas.parentElement?.querySelector('[data-action="replayOpeningPass"]');
   let start,last=0,epoch=0;
   const schedule=()=>{const own=epoch;requestAnimationFrame(ts=>{if(own===epoch)play(ts);});};
   const pause=()=>{
    if(!['loading','active'].includes(canvas.dataset.mounted))return false;
    epoch++;canvas.dataset.mounted='paused';
    const replay=replayControl();
    if(replay){replay.hidden=false;replay.setAttribute('aria-disabled','false');}
    return true;
   };
   const begin=()=>{
    if(!canvas.isConnected||document.hidden)return false;
    epoch++;start=undefined;last=0;delete canvas.dataset.openingFallback;canvas.dataset.mounted=canvas.dataset.openingDrawn==='yes'?'active':'loading';
    replayControl()?.setAttribute('aria-disabled','true');
    schedule();return true;
   };
   openingPassReplays.set(canvas,{begin,pause});
   function play(ts){
    if(!canvas.isConnected)return;
    if(document.hidden){pause();return;}
    start??=ts;
    const elapsed=(ts-start)/1000,f=returned?openingReturnFrame(elapsed,returned):openingPassFrame(elapsed),b=f.ball,
      cue=returned?openingReturnCue(last,elapsed,returned):openingPassCue(last,elapsed);
    last=elapsed;
    if(cue&&typeof onContact==='function')onContact(cue);
    c.drawImage(back,0,0,960,540);
    drawOpeningLight(c,openingLightFrame(elapsed,!!returned));
    const caught=!returned||returned.received===true;
    drawOpeningCel(c,atlas,f.red,0,openingBodyMotion(elapsed,'red',!!returned,caught));
    drawOpeningCel(c,atlas,f.teal,f.tealLean??0,openingBodyMotion(elapsed,'teal',!!returned,caught));
    if(returned&&f.dust>0){
     c.fillStyle='rgba(211,182,135,'+(.34*f.dust)+')';
     for(const [x,y,size] of [[607,403,4],[614,401,3],[599,406,2]]){
      c.beginPath();c.ellipse(x+(1-f.dust)*6,y,size,size*.53,0,0,Math.PI*2);c.fill();
     }
    }
    if(!returned&&f.trap>0){
     c.strokeStyle='rgba(239,217,154,'+(.65*f.trap)+')';c.lineWidth=2;
     c.beginPath();c.ellipse(b.x,b.y+11,16+12*(1-f.trap),4+3*(1-f.trap),0,0,Math.PI*2);c.stroke();
    }
    if(f.receiverDust>0){
     c.fillStyle='rgba(211,182,135,'+(.34*f.receiverDust)+')';
     for(const [x,y,r] of [[-16,9,3],[-7,12,2],[-21,12,2]]){
      c.beginPath();c.ellipse(b.x+x-(1-f.receiverDust)*4,b.y+y,r,r*.44,0,0,Math.PI*2);c.fill();
     }
    }
    const lift=b.lift??0;
    c.fillStyle='rgba(34,39,30,'+(.48-lift*.034)+')';c.beginPath();c.ellipse(b.x+3,b.y+9,13+lift*.36,4,0,0,Math.PI*2);c.fill();
    c.save();c.translate(b.x,b.y-lift);c.scale(1,.94);c.rotate(b.angle);
    c.beginPath();c.arc(0,0,13.5,0,Math.PI*2);c.fillStyle='#ded0a7';c.fill();c.lineWidth=1.35;c.strokeStyle='#534b3e';c.stroke();
    c.fillStyle='#534a40';
    for(let j=0;j<5;j++){c.save();c.rotate(j*Math.PI*2/5);c.beginPath();c.moveTo(0,-4);c.lineTo(-6,-12);c.lineTo(1,-13);c.lineTo(3,-7);c.fill();c.restore();}
    c.beginPath();for(let j=0;j<5;j++){const a=j*Math.PI*2/5-.6;c.lineTo(5*Math.cos(a),5*Math.sin(a));}c.fill();
    c.restore();canvas.dataset.openingDrawn='yes';canvas.dataset.mounted=f.done?'complete':'active';
    if(f.done){const replay=replayControl();if(replay){replay.hidden=false;replay.setAttribute('aria-disabled','false');}onSettled?.();onSettled=null;}
    if(!f.done)schedule();
   }
   if(canvas.dataset.openingFallback==='timeout'){
    const replay=replayControl();
    if(replay){replay.hidden=false;replay.setAttribute('aria-disabled','false');}
   }else if(document.hidden||canvas.dataset.openingPause==='yes')pause();else begin();
  }).catch(()=>{if(canvas.isConnected){canvas.dataset.mounted='fallback';canvas.dataset.openingFallback='asset';onSettled?.();}});
  return true;
 }
 // The map is a schematic of the fictional neighborhood, not a second set of controls.
 function firstBallMap(){
  const marks=[
   ['borrow',64,36,'Сосед','M-12 6v-11l12-9 12 9V6Z M-3 6V-2h6v8'],
   ['repair',174,28,'Мастерская','M-12 8V-7h24V8Z M-5 8v-9h10v9 M-8-7v-4h16v4'],
   ['buy',284,36,'Лавка','M-12 8V-4h24V8Z M-14-4l4-7h20l4 7 M-6 0h12v5H-6Z']
  ];
  return '<figure class="first-ball-map" aria-labelledby="first-ball-map-title"><figcaption id="first-ball-map-title"><b>Заречье</b><span>От двора до первого мяча</span></figcaption>'+
   '<svg viewBox="0 0 348 120" aria-hidden="true" focusable="false"><path class="ball-map-water" d="M0 120C49 80 75 119 119 104c52-18 83 16 136-2 37-12 63-28 93-20v38Z"/>'+
   '<path class="ball-map-road" d="M174 81v-13L64 53V38m110 30V28m0 40 110-15V38"/>'+
   marks.map(([id,x,y,title,mark])=>'<g class="ball-map-stop" data-ball-map-stop="'+id+'" transform="translate('+x+' '+y+')">'+
    '<circle r="19"/><path d="'+mark+'"/><text y="31">'+title+'</text></g>').join('')+
   '<g transform="translate(174 92)" class="ball-map-here"><circle r="10"/><text y="4">•</text><text x="17" y="4">Ты у двора</text></g></svg></figure>';
 }
 function openingBallOptions(coins,choices){
  const detail={borrow:'На один вечер. Мяч можно вернуть до дерби.',repair:'Сначала подкачать. Свой мяч без траты монет.',buy:'Свой мяч сразу. После покупки останется '};
  return '<div class="first-ball-neighborhood">'+firstBallMap()+'<div class="story-opening-places" aria-label="Первый мяч">'+Object.entries(label).map(([id,place])=>{
   const option=choices[id],funded=coins>=option.cost,price=option.cost?option.cost+' ◈':'Бесплатно';
   const note=id==='buy'?(funded?detail.buy+(coins-option.cost)+' ◈.':'Не хватает '+(option.cost-coins)+' ◈.'):detail[id];
   const delta=Number.isFinite(option.leadRoll)?Math.round((option.leadRoll-1)*100):null;
   const effect=delta===null?'':delta?' Пас на ход в дерби: '+(delta<0?'−':'+')+Math.abs(delta)+'% к расстоянию перед партнёром.':' В дерби обычная дальность паса на ход.';
   return '<button type="button" data-action="pickFirstBall:'+id+'" aria-label="'+place[0]+': '+option.name+', '+price+'" aria-describedby="first-ball-note-'+id+'"'+(funded?'':' disabled')+'>'+icons[id]+
    '<span class="story-ball-option"><span class="story-ball-price"><b>'+place[0]+'</b><small>'+price+'</small></span><span class="story-ball-detail" id="first-ball-note-'+id+'">'+(option.districtReferral?'По рекомендации: 25 вместо 35 ◈. ':'')+note+(funded?effect:'')+'</span></span></button>';
  }).join('')+'</div></div><p class="story-first-ball-hint">Любой мяч открывает одну и ту же тренировку.</p>';
 }
 function homeTouchBoard(home,animate){
  if(!home)return '';
  const {last,positions}=home,land=last?.x??120,dx=land-120;
  const res=!last?'Цель между тапками. Выбери, куда ударить.':last.hit?'Попал между тапками! Теперь можно выйти во двор.':(last.aim==='left'?'Носок ушёл левее.':'Носок ушёл правее.')+' Попробуй направить его между тапками.';
  const ball='<g transform="translate(120 70)"><circle class="home-touch-sock" cx="0" cy="0" r="6.7" style="--home-end-x:'+dx+'px;--home-end-y:'+(last?-47:0)+'px" fill="#fbdfad" stroke="#fff1d2" stroke-width="1.5"/></g>';
  const fieldTargets=last?.hit?'':Object.entries(positions).map(([id,x])=>
   '<rect data-action="homeTouch:'+id+'" class="home-touch-hit" x="'+(x-22)+'" y="6" width="44" height="43" rx="8"/>').join('');
  return '<section class="home-touch" aria-label="Первый удар дома"'+(last?' data-home-touch-result="'+(last.hit?'hit':last.aim)+'"':'')+(last&&animate?' data-home-touch-animate':'')+'>'+
   '<div class="home-touch-top"><b>Первый удар дома</b><span>Без монет и расхода сил</span></div>'+
   '<div class="home-touch-board"><svg class="home-touch-map" viewBox="0 0 240 86" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="2" width="236" height="82" rx="10" fill="#513e30" stroke="#9f8061"/>'+
   '<path d="M12 17h216M12 36h216M12 55h216M12 74h216M42 17v19m57 0v19m71-38v19m31 19v19" stroke="#cfaf81" opacity=".22"/>'+
   '<path d="M96 14q-10 3-10 12v6l14-2v-11zm48 0q10 3 10 12v6l-14-2v-11z" fill="#95b8a0" stroke="#def0c6"/>'+
   '<path d="M101 23h38" stroke="#fce2a6" stroke-width="2" stroke-dasharray="3 3"/>'+
   (last?'<path d="M120 70L'+land+' 23" stroke="'+(last.hit?'#bae0a1':'#eaa58e')+'" stroke-width="2" stroke-dasharray="4 4"/>':'')+ball+fieldTargets+'</svg>'+
   (last?.hit?'':'<div class="home-touch-actions" role="group" aria-label="Направление удара">'+Object.keys(positions).map(id=>{
    const title={left:'Влево',middle:'По центру',right:'Вправо'}[id],arrow={left:'↖',middle:'↑',right:'↗'}[id];
    return '<button type="button" data-action="homeTouch:'+id+'" aria-keyshortcuts="'+({left:1,middle:2,right:3}[id])+'"><span aria-hidden="true">'+arrow+'</span><span>'+title+'</span></button>';
   }).join('')+'</div>')+'</div><p class="home-touch-feedback" role="status">'+res+'</p></section>';
 }
 function revivedYardScene(){
  const src=practiceArtSource('opening-pass-plate');
  if(!src)return '';
  return '<figure class="revived-yard-scene"><div><img src="'+src+'" alt="Та же площадка, где началась история в Заречье" width="960" height="540" loading="lazy" decoding="async">'+
   '<svg viewBox="0 0 960 540" aria-hidden="true"><path d="M267 274V151H288" fill="none" stroke="#343d37" stroke-width="5"/><path d="M283 146h25v10h-25z" fill="#222c29"/><path d="M286 154h19v3h-19z" fill="#ffdeb4"/></svg></div>'+
   '<figcaption>Свет вернулся на площадку Заречья</figcaption></figure>';
 }
 function openingFieldTargets(returnPass){
  if(!returnPass?.lines||returnPass.lines[returnPass.selected]?.received)return '';
  const choices=[['partner','Игрок',-39],['line','Бровка',-35]];
  return '<svg class="opening-pass-targets" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+choices.map(([id,label,dy])=>{
   const line=returnPass.lines[id];if(!line||id===returnPass.selected)return '';
   const tone=id==='partner'?'partner':'sideline',x=line.x,y=line.y;
   return '<g data-action="openingBallReturn:'+id+'" class="opening-pass-target '+tone+'">'+
    '<path d="M604 397L'+x+' '+y+'" stroke-dasharray="7 8" stroke-width="2.5"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="20" stroke-width="3"/><circle cx="'+x+'" cy="'+y+'" r="8" stroke-width="2"/>'+
    '<text x="'+x+'" y="'+(y+dy)+'" text-anchor="middle">'+label+'</text>'+
    '<rect class="opening-target-hit" x="'+(x-60)+'" y="'+(y-60)+'" width="120" height="114" rx="20" fill="transparent"/></g>';
  }).join('')+'</svg>';
 }
 function opening(coins,choices,step,playing,audioState,volume=0,name=null,draft=null,home=null,homeMotion=false,intention=null,returnPass=null,returnInFlight=false){
  const selected=intention?.options&&Object.hasOwn(intention.options,intention.selected??'')?intention.options[intention.selected]:null;
  const reply=intention?.options?'<div class="opening-yard-answer" aria-label="Зачем тебе этот матч?"><p><b>Для чего ты хочешь сыграть?</b></p><div role="group" aria-label="Выбрать цель">'+Object.entries(intention.options).map(([id,x])=>
   '<button type="button" class="story-opening-sound" data-action="yardIntention:'+id+'" aria-pressed="'+(intention.selected===id)+'">'+escapeText(x.label)+'</button>').join('')+'</div>'+
   (selected?'<p role="status">«'+escapeText(selected.quote)+'» <small>'+escapeText(selected.benefit)+'</small></p>':'')+'</div>':'';
  const i=Math.max(0,Math.min(2,step|0)),beat=openingBeats[i],ready=i===2;
  const sideline=i>0&&openingSource(window.RisingOpeningSideline);
  const choice=ready&&openingSource(window.RisingOpeningChoice);
  const art=choice?window.RisingOpeningChoice:sideline?window.RisingOpeningSideline:window.RisingOpeningArt;
  const prior=choice&&sideline?window.RisingOpeningSideline:window.RisingOpeningArt;
  const picture=openingSource(art)?
   '<img class="story-opening-art" alt="" decoding="async" data-story-shot="'+(choice?'decision':sideline?'sideline':'doorway')+'" '+(choice?'width="896" height="504"':sideline?'width="960" height="540"':'width="960" height="540"')+' src="'+art+'">':'';
  const backdrop=(choice||sideline)&&art.startsWith('/runtime/')&&openingSource(prior)&&prior.startsWith('/runtime/')?
   '<img class="story-opening-backfill" alt="" width="960" height="540" src="'+prior+'">':'';
  const playable=i===1&&practiceArtSource('opening-pass-plate')&&practiceArtSource('opening-pass-cels');
  const motion=playable?'<canvas class="story-opening-pass" width="960" height="540" data-opening-pass aria-hidden="true"></canvas>':'';
  const unlit=i===1?'<svg class="opening-dark-lamp" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M267 274V151H288" fill="none" stroke="#343d37" stroke-width="5"/><path d="M283 146h25v10h-25z" fill="#212c29"/><path d="M286 154h19v3h-19z" fill="#726c57"/></svg>':'';
  const replay=playable&&!playing?'<button type="button" hidden class="story-opening-replay" data-action="replayOpeningPass" aria-label="Повторить передачу" title="Повторить передачу">'+icons.replay+'</button>':'';
  const play=returnPass?.selected&&returnPass?.lines?.[returnPass.selected];
  const inFlight=i===1&&!!play&&returnInFlight;
  const incomingLabel=i===1&&!play&&!playing?'<p class="opening-incoming-label" role="status">К тебе катится мяч…</p>':'';
  const returnControls=inFlight?'<p role="status" data-opening-in-flight tabindex="-1">Мяч катится…</p>':i===1&&!playing&&returnPass?'<div class="opening-return-controls" aria-label="Вернуть мяч">'+
   '<p role="status">'+(play?(play.received?'Игрок принял пас: «Спасибо! Скажи в лавке, что ты с нашего двора. Там отдадут мяч за 25 вместо 35».':'Мяч ушёл к бровке, не к игроку. Можно попробовать ещё раз или пойти за своим мячом.'):'Мяч у тебя. Нажми на игрока или выбери «Вернуть по низу». Это твой первый пас.')+'</p>'+
   (!play?.received?'<div class="story-opening-controls">'+Object.entries(returnPass.lines).filter(([id])=>id!==returnPass.selected).map(([id,line])=>
    '<button type="button" class="story-opening-sound" data-action="openingBallReturn:'+id+'" aria-keyshortcuts="'+(id==='partner'?'1':'2')+'">'+escapeText(line.label)+'</button>').join('')+'</div>':'')+'</div>':'';
  const fallback=i===1&&play&&!inFlight?'<svg class="opening-return-fallback" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M604 397 L'+play.x+' '+play.y+'" fill="none" stroke="#f8dfa1" stroke-width="4" stroke-dasharray="9 9"/><circle cx="'+play.x+'" cy="'+play.y+'" r="13" fill="#f3deb0" stroke="#3b372b" stroke-width="4"/></svg>':'';
  const poster=i===1?'<aside class="opening-yard-poster" aria-label="Объявление у поля"><b>Что будет с площадкой?</b><small>Расписание решим после дерби</small></aside>':'';
  return '<section class="story-opening" data-opening-frame data-opening-step="'+i+'" aria-labelledby="opening-title">'+
   '<div class="story-opening-frame">'+backdrop+picture+motion+unlit+'<div class="story-opening-scrim" aria-hidden="true"></div><div class="story-opening-kicker" aria-hidden="true"><span>RISING STARS</span><b>ГЛАВА 01 / ДВОР</b></div>'+fallback+(i===1&&!playing&&!inFlight?openingFieldTargets(returnPass):'')+replay+'</div>'+
   '<div class="story-opening-copy"><div class="story-opening-line"><span>'+beat[0]+'</span><span aria-label="Сцена '+(i+1)+' из 3">'+(i+1)+' / 3</span></div>'+
   '<h1 id="opening-title" tabindex="-1">'+beat[1]+'</h1><p>'+escapeText(openingBeatLine(i,name))+'</p>'+poster+(i===0&&!playing?homeTouchBoard(home,homeMotion):'')+(ready&&home?.last?.hit?'<p class="home-touch-bridge">Дома получилось. Теперь нужен настоящий мяч, чтобы сыграть с другом.</p>':'')+
   (beat[4]?'<p class="story-opening-dialogue"><strong>'+beat[3]+'</strong><span>«'+beat[4]+'»</span></p>':'')+
   incomingLabel+returnControls+(i===1&&!playing&&!inFlight?reply:'')+(ready?nameField(name,'opening',draft)+openingBallOptions(coins,choices)+'<div class="story-opening-controls"><button type="button" class="story-opening-sound" data-action="yardEffects" aria-pressed="'+(volume>0)+'">Звуки тренировки <span aria-hidden="true">· '+(volume>0?'вкл.':'выкл.')+'</span></button>'+openingBack(i)+'<button type="button" class="story-opening-quiet" data-action="restartOpening">Повторить вступление</button></div>':
     '<div class="story-opening-controls opening-cinematic-tools">'+
     (inFlight?'':'<button type="button" class="story-opening-next" data-action="nextOpening">'+(i===0?'Выйти во двор':play?.received?'Выбрать мяч':'Дальше без паса')+' '+icons.right+'</button>')+
     (playing?(audioState!=='muted'&&audioState!=='unavailable'?'<button type="button" class="story-opening-quiet" data-action="stopOpeningAudio">Выключить музыку</button>':'')+'<button type="button" class="story-opening-quiet" data-action="pauseOpening">Читать самому</button>':('<button type="button" class="story-opening-sound" data-action="replayYardIntro">'+icons.replay+(i===0?' Смотреть со звуком':' Продолжить со звуком')+'</button>'))+
     openingBack(i)+'</div>'+((playing||audioState==='unavailable')?'<p class="story-audio-status" id="story-audio-status" role="status">'+openingAudioLabel(audioState)+'</p>':'')+'<button type="button" class="story-opening-quiet" data-action="skipYardIntro">Сразу к выбору мяча</button>')+
   (!playing?'<button type="button" hidden class="story-opening-quiet story-opening-voice" data-action="readOpening" aria-pressed="false">'+(i===0?'Слушать вступление':'Озвучить сцену')+'</button><p class="story-audio-status" id="story-voice-status" role="status" hidden></p>':'')+
   '</div></section>';
 }
 function workshop(ready,short,entry=false,alias=null,check=null){
  const painted=practiceImage('first-ball-workshop',0,0,640,352);
  const arrival=entry&&!ready&&!short&&!painted;
  const headline='<div class="yard-title"><span>Глава 01 · Мастерская</span><h2 id="yard-title">Старый мяч ещё послужит</h2></div>';
  const scene='<g class="yard-workshop-picture"><rect width="640" height="352" fill="#1a303b"/><path d="M0 250h640v102H0Z" fill="#443c3e"/>'+
   '<path fill="#554e4c" d="M0 79h640v171H0z"/><rect x="350" y="92" width="177" height="118" rx="4" fill="#bd7768" stroke="#29373f" stroke-width="8"/>'+
   '<path fill="#f5c48a" d="M359 101h159v100H359z"/><path d="M438 100v102m-80-50h161" stroke="#754f54" stroke-width="6"/><path d="M359 192h159v9H359z" fill="#bc826e"/>'+
   '<path d="M0 239h172v20H0zM12 255h12v74H12zm132 0h12v74h-12z" fill="#272833"/><path d="M11 187h149v50H11z" fill="#344552"/>'+
   '<path d="M41 202v20m31-16 7 18m35-23v22" stroke="#bda98b" stroke-width="4" stroke-linecap="round"/>'+
   '<g class="yard-repair-walker"><g transform="translate(208 248) scale(3.1)">'+player(0,0,'#679fae','yard-mechanic-alex')+'</g>'+
   (arrival?'<g class="yard-repair-carry"><path d="M225 234q14 10 24 30" fill="none" stroke="#e0a87e" stroke-width="7" stroke-linecap="round"/><g transform="translate(250 266) scale(1.7 .8)">'+ballFace+'</g></g>':'')+'</g>'+
   '<path d="M258 288q35 26 57-1" fill="none" stroke="#151f2a" stroke-width="4"/><path d="M249 290h26m-13-1v-32" stroke="#c2cbd0" stroke-width="4" stroke-linecap="round"/>'+
   '<path class="yard-pump-handle" d="M262 266v-29m-13 0h26" stroke="#ec985d" stroke-width="6" stroke-linecap="round"/>'+
   '<g class="yard-pump-hands"><path d="M228 232q7-3 16 5" stroke="#dda47b" stroke-width="6" fill="none" stroke-linecap="round"/><g class="yard-pump-grip"><path d="m244 237 16 1" stroke="#e8b38d" stroke-width="6" stroke-linecap="round"/><circle cx="259" cy="237" r="4.1" fill="#f2c2a0"/></g></g>'+
   '<g class="yard-repair-ball-roll"><g transform="translate(327 286)"><g class="yard-pump-ball"><circle r="17" fill="#fef0ca" stroke="#313d40" stroke-width="2"/><g transform="scale(1.75)">'+balls+'</g></g></g></g>'+
   '<path d="M358 201 529 293 327 308 348 201Z" fill="#ffe7a5" opacity=".06"/></g>';
  const checkPanel=check?'<div class="workshop-check" data-workshop-pressure="'+check.air+'"><div class="workshop-gauge" role="img" aria-label="Давление: '+['мало','норма','много'][check.air]+'"><span></span><i></i><b></b></div>'+
   '<p role="status">'+(check.test==='soft'?'Мяч почти не отскочил. Добавь воздуха.':check.test==='hard'?'Мяч отлетел слишком высоко. Немного спусти воздух.':'Мастер: «Проверь отскок об пол. Нужно, чтобы мяч легко было принять».')+'</p>'+
   '<div class="yard-places"><button type="button" data-action="workshop:pump"'+(check.air===2?' disabled':'')+'>'+icons.repair+'<b>Подкачать</b></button>'+
   '<button type="button" data-action="workshop:vent"'+(check.air===0?' disabled':'')+'><b>Спустить</b></button>'+
   '<button type="button" data-action="workshop:bounce">'+icons.shot+'<b>Проверить отскок</b></button></div></div>':'';
  return '<section class="yard-intro yard-workshop'+(ready?' yard-pumped':'')+(short?' yard-short':'')+(arrival?' yard-repair-arrival':'')+(painted?' yard-painted-first-ball':'')+'" aria-labelledby="yard-title">'+(painted?headline:'')+'<div class="yard-window">'+
   '<svg class="yard-art" viewBox="0 0 640 352" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+scene+painted+(check?.test?'<g class="workshop-test-ball '+check.test+'" transform="translate(446 287)"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#121923a8"/><g class="workshop-bounce"><circle r="13" fill="#ece3b8" stroke="#313d40" stroke-width="2"/>'+balls+'</g></g>':'')+'</svg>'+
   (painted?'':'<div class="yard-scrim"></div>'+headline)+(arrival?'<p class="yard-reader">'+(alias?'Ты входишь со сдутым мячом и кладёшь его рядом с насосом.':'Алекс входит со сдутым мячом и кладёт его рядом с насосом.')+'</p>':'')+'</div>'+
   '<div class="yard-actions">'+(checkPanel||'<p role="status">'+(ready?'Мяч держит воздух. Можно играть.':'Мастер одолжил насос. Подкачай мяч.')+'</p>'+
   '<div class="yard-places"><button type="button" data-action="'+(ready?'leaveYardRoute':'pumpFirstBall')+'">'+(ready?icons.right:icons.repair)+'<b>'+(ready?'К воротам':'Подкачать мяч')+'</b></button></div>')+'</div></section>';
 }
 function borrowedBall(short){
  const painted=practiceImage('first-ball-borrow',0,0,640,352);
  return '<section class="yard-intro yard-workshop yard-painted-market yard-painted-first-ball yard-borrow-scene'+(short?' yard-short':'')+'" aria-labelledby="yard-title">'+
   '<div class="yard-title"><span>Глава 01 · У соседа</span><h2 id="yard-title">Мяч на один вечер</h2></div>'+
   (painted?'<div class="yard-window"><svg class="yard-art" viewBox="0 0 640 352" aria-hidden="true"><rect width="640" height="352" fill="#232d38"/>'+painted+'</svg></div>':'')+
   '<div class="yard-actions"><p><strong>Сосед:</strong> «Бери. Только верни после игры. Начни с левого угла».</p>'+
   '<div class="yard-places"><button type="button" data-action="leaveYardRoute">'+icons.right+'<b>К воротам</b></button></div></div></section>';
 }
 function earlyBallVisit(short){
  const painted=practiceImage('first-ball-borrow',0,0,640,352);
  return '<section class="yard-intro yard-workshop yard-painted-first-ball yard-borrow-scene'+(short?' yard-short':'')+'" aria-labelledby="yard-title">'+
   '<div class="yard-title"><span>Глава 01 · После тренировки</span><h2 id="yard-title">Сосед всё ещё у ворот</h2></div>'+
   (painted?'<div class="yard-window"><svg class="yard-art" viewBox="0 0 640 352" aria-hidden="true"><rect width="640" height="352" fill="#232d38"/>'+painted+'</svg></div>':'')+
   '<div class="yard-actions"><p><b>Сосед:</b> «Три попадания слышал даже из дома. Забрать мяч сейчас или он вам ещё нужен?»</p>'+
   '<div class="yard-places"><button type="button" data-action="earlyBall:return">'+icons.right+'<span><b>Вернуть сейчас</b><small>За обещание: до +3 уверенности в первой игре 2×2. Товарищ принесёт мяч.</small></span></button>'+
   '<button type="button" data-action="earlyBall:later">'+icons.borrow+'<span><b>Вернуть после игры</b><small>Мяч пока остаётся у тебя. Позже его всё равно можно вернуть.</small></span></button></div></div></section>';
 }
 function market(short,coins=0,paid=35,referred=false,offer=null){
  const balance=Number.isSafeInteger(coins)&&coins>=0?coins:0, price=Number.isSafeInteger(paid)&&paid>=0?paid:35;
  const painted=practiceImage('first-ball-market',0,0,640,352);
  const headline='<div class="yard-title"><span>Глава 01 · Лавка у двора</span><h2 id="yard-title">Теперь мяч свой</h2></div>';
  const stand='<g class="yard-market-picture"><rect width="640" height="352" fill="#263b52"/><circle cx="155" cy="103" r="36" fill="#ffdca6"/>'+
    '<path d="M0 183h94v-32h70v45h41v-58h61v53h196v-73h93v38h85v196H0Z" fill="#665a69"/>'+
    '<path d="M0 260h640v92H0Z" fill="#3b4552"/><path d="M0 302q306-6 640-30m-519 80 140-92m308 92-102-93" fill="none" stroke="#b3a38f" stroke-opacity=".27" stroke-width="2"/>'+
    '<path d="M286 119h238v159H286Z" fill="#4c3844"/><path d="M304 152h199v79H304Z" fill="#e3ab6a"/>'+
    '<path d="M275 137h263l-9 26H280Z" fill="#964c55"/><path d="M287 142h237m-218 5h201" stroke="#eeac80" stroke-width="2"/>'+
    '<path d="M322 169h54v58h-54z m91 0h54v58h-54z" fill="#a06863"/><path d="M299 229h205v29H299Z" fill="#633c43"/>'+
    player(430,227,'#bd9960','yard-market-vendor')+
    '<path d="M297 238h222v20H297Z" fill="#6f4148" stroke="#402b39" stroke-width="4"/>'+
    '<g transform="translate(231 266) scale(2.6)">'+player(0,0,'#679fae','yard-market-alex')+'</g>'+
    '<g class="yard-market-payment"><ellipse rx="11" ry="6" fill="#ebbb63" stroke="#744849" stroke-width="2"/><path d="M-4 0h8m-4-3v6" stroke="#fff1b8"/></g>'+
    '<g class="yard-market-ball"><circle r="12" fill="#e2c69e" stroke="#303844" stroke-width="2"/><g transform="scale(1.26)">'+balls+'</g></g></g>';
  return '<section class="yard-intro yard-workshop yard-market'+(short?' yard-short':'')+(painted?' yard-painted-market yard-painted-first-ball':'')+'" aria-labelledby="yard-title">'+(painted?headline:'')+'<div class="yard-window">'+
   '<svg class="yard-art" viewBox="0 0 640 352" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+stand+painted+'</svg>'+(painted?'':'<div class="yard-scrim"></div>'+headline)+'</div>'+
   '<div class="yard-actions"><p class="yard-buy-summary" role="status"><span>Цена: <strong>'+price+' ◈</strong><span class="yard-reader"> игровых монет</span></span><span>Осталось: <strong>'+balance+' ◈</strong></span></p>'+
   (referred&&price===25?'<p class="yard-buy-referral">В лавке узнали, с какого ты двора: скидка 10 ◈ за рекомендацию.</p>':'')+
   (offer?.offer?'<p><b>Лавочник:</b> «Верну '+offer.reward+' из цены, если в первой игре 2×2 ты точно отдашь пас товарищу. Победа не важна».</p>'+
    (offer.accepted?'<p role="status">Договорились. Учитывается только первый матч.</p>':'<button type="button" class="story-opening-sound" data-action="firstShopOffer">Принять предложение</button>'):'')+
   '<div class="yard-places"><button type="button" data-action="leaveYardRoute">'+icons.right+'<b>К воротам</b></button></div></div></section>';
 }
 const yardForecasts={
  'солнце':['sun','☀',''], 'жара':['heat','☀','<ellipse cx="470" cy="121" rx="88" ry="37" fill="#ffc45a" opacity=".15"/>'],
  'дождь':['rain','☂','<path d="M0 229q179-44 640-3v66H0z" fill="#567b83" opacity=".25"/>'],
  'гроза':['storm','ϟ','<rect width="640" height="352" fill="#2b4164" opacity=".28"/>'],
  'снег':['snow','❄','<path d="M0 273q132-28 312-8t328 5v82H0z" fill="#e8f0ef" opacity=".36"/>'],
  'туман':['fog','≋','<path d="M0 109q192 44 640 6v70q-287-35-640 1z" fill="#dae4e3" opacity=".31"/>'],
  'ветер':['wind','↝','<path d="M27 137h90m-25 13h84m234 17h97m-8-18h63" fill="none" stroke="#fff0ba" stroke-width="2" opacity=".42"/>']
 };
 function yardForecast(name,enabled){
  if(!Object.hasOwn(yardForecasts,name))return {overlay:'',backdrop:'',label:''};
  const [id,icon,back]=yardForecasts[name], wet=id==='rain'||id==='storm';
  const drops=wet?Array.from({length:26},(_,i)=>{const x=(i*73+19)%640,y=(i*41+15)%332;return 'M'+x+' '+y+'l-4 13'}).join(''):'';
  const snow=id==='snow'?Array.from({length:23},(_,i)=>'<circle cx="'+((i*61+12)%640)+'" cy="'+((i*37+8)%328)+'" r="'+(i%2?1.4:2)+'"/>').join(''):'';
  const overlay=enabled!==false?'<g data-yard-weather="'+id+'" pointer-events="none">'+(drops?'<path class="yard-sky-drops" d="'+drops+'" stroke="#b4ddef" stroke-width="1.6" opacity=".53"/>':'')+(snow?'<g class="yard-sky-flakes" fill="#f4f9ff" opacity=".68">'+snow+'</g>':'')+'</g>':'';
  return {overlay,backdrop:enabled!==false&&back?'<g class="yard-weather-backdrop">'+back+'</g>':'',label:'<p class="yard-weather-pin"><span aria-hidden="true">'+icon+'</span> '+name+'</p>'};
 }
 const yardKickoffSlots={forward:[313,232],midfield:[242,249]};
 function kickoff(fixture,captain,role,short,setup,weather,effects,friend,ballSource,mayRevise=false,trainingLink=null,captainChoices=null,alias=null,outlet=null,finish=null,personalGoal=null,readTrial=false,canReturnBall=false,roleStake=null,captainBrief=null,volume=null,recruitSwap=null,pathCard=''){
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const late=fixture.kickoffLight==='night';
  const chosen=setup?.recruit, midfield=setup?.role==='midfield', [alexX,alexY]=yardKickoffSlots[midfield?'midfield':'forward'];
  const [theoX,theoY]=yardKickoffSlots[midfield?'forward':'midfield'];
  const signals={
   ren:['M8-5 15-9 23-11','Рен показывает, куда открыться.'],
   kai:['M8-5 12-13 13-20','Кай поднимает руку: команда готова.'],
   dan:['M8-5 15-2 21-6','Дан собирает команду ближе.']
  };
  const motion=id=>['kai','dan'].includes(chosen)&&setup?.captain===id&&Object.hasOwn(signals,id)&&(id==='ren'||id===chosen);
  const signalArt=id=>motion(id)?'<g class="yard-captain-gesture" data-yard-captain-signal="'+id+'" data-yard-joint="shoulder" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+signals[id][0]+'" stroke="#273542" stroke-width="4.8"/><path d="'+signals[id][0]+'" stroke="#d79f7c" stroke-width="2.9"/></g>':'';
  const squad=(id,name,x,y,kit,position)=>'<g data-yard-kickoff-player="'+id+'" data-yard-position="'+position+'" data-yard-captain="'+(setup?.captain===id?'yes':'no')+'">'+
   player(x,y,kit,'yard-enter-'+id,(setup?.captain===id?'<path data-yard-captain-band="yes" d="m-10-3 3.6 1-1.4 3.2-3.6-1.1z" fill="#d4a558" stroke="#725537" stroke-width=".8"/>':'')+signalArt(id),motion(id),id==='alex'?'hero':id)+
   '<text x="'+x+'" y="'+(y+32)+'" fill="#fff1d0" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="750" paint-order="stroke" stroke="#23313b" stroke-width="3">'+name+'</text></g>';
  const ballOrigins={team:'Соседу вернули мяч. На матч команда принесла свой.',borrow:'На поле тот самый мяч, который одолжил сосед.',repair:alias?'На поле старый мяч из мастерской.':'На поле старый мяч, который Алекс подкачал в мастерской.',buy:alias?'На поле подержанный мяч с рынка.':'На поле подержанный мяч, который Алекс купил для двора.'};
  const matchBall=Object.hasOwn(ballOrigins,ballSource)?ballSource:null;
  const ballPlay={repair:'Мяч на ход катится ближе: проще не отдать его под дальнего защитника.',buy:'Мяч на ход катится дальше: можно забежать за ближнего защитника, но дальний может закрыть точку приёма.'};
  const teamTrim=matchBall==='team'?'<path d="M-6-2q6-4 12 0m-11 5q5 3 10 0" fill="none" stroke="#477d91" stroke-width="2"/>':'';
  const figures='<g class="yard-enter-team">'+squad('alex',esc(alias||'Алекс'),alexX,alexY,'#679fae',midfield?'midfield':'forward')+
   squad('theo','Тео',theoX,theoY,'#77b2b0',midfield?'forward':'midfield')+squad('ren','Рен',298,270,'#db765d','forward')+(friend==='leo'?squad('leo','Лео',341,226,'#b9a0dc','midfield'):'')+
   squad(chosen==='dan'?'nikita':'kai',chosen==='dan'?'Никита':'Кай',162,217,chosen==='dan'?'#a88cc3':'#e2ad65','keeper')+
   squad(chosen==='kai'?'sasha':'dan',chosen==='kai'?'Саша':'Дан',204,246,chosen==='kai'?'#b5a86e':'#81b882','defender')+'</g>'+
   '<g class="yard-enter-rivals"><g class="yard-rival-lane">'+player(431,234,'#e4836a','yard-enter-rival','',false,'rival-a')+'</g><g class="yard-rival-lane">'+player(480,223,'#be626b','yard-enter-rival','',false,'rival-b')+'</g></g>'+
   '<g transform="translate('+(alexX+13)+' '+(alexY+15)+')"><g class="yard-enter-ball"'+(matchBall?' data-yard-match-ball="'+matchBall+'"':'')+'>'+ballFace+teamTrim+'</g></g>'+
   '<path class="yard-enter-light" d="M105 175 282 258 135 314 75 180Z" fill="#f3c789" opacity=".10"/>';
  const sound=volume===null||readTrial?'':'<button class="yard-drill-audio" type="button" data-action="yardEffects" aria-label="Звуки игры" aria-pressed="'+(volume>0)+'" title="'+(volume>0?'Выключить звуки игры':'Включить звуки игры')+'">'+svg('<path d="M4 9v6h4l5 4V5L8 9z"/>'+(volume>0?'<path d="M17 9q4 3 0 6m2-9q6 6 0 12"/>':'<path d="m17 10 4 4m0-4-4 4"/>'))+'</button>';
  const sky=yardForecast(weather,effects);
  const paintedSofia=practiceArtSource('sofia')?'<g class="yard-practice-vector">'+reporter(true)+'</g><g class="yard-anime-sprite">'+practiceImage('sofia',-23,-52,46,77)+'</g>':reporter(true);
  const stakes='<g class="yard-kickoff-stakes" aria-hidden="true">'+
   '<g transform="translate(168 153) rotate(-4)" data-yard-story-prop="closure-notice"><path d="M0 0h88v35H0z" fill="#f6d69b" stroke="#694d3b" stroke-width="2"/><path d="M4 2h80v31H4z" fill="none" stroke="#b78a63" stroke-width="1"/><circle cx="5" cy="4" r="2" fill="#b66e61"/><circle cx="83" cy="4" r="2" fill="#b66e61"/><text x="44" y="14" fill="#633b35" text-anchor="middle" font-family="system-ui" font-size="8.5" font-weight="900">ПЛОЩАДКУ</text><text x="44" y="26" fill="#633b35" text-anchor="middle" font-family="system-ui" font-size="8.5" font-weight="900">ХОТЯТ ЗАКРЫТЬ</text></g>'+
   '<g transform="translate(520 275)" data-yard-kickoff-player="sofia"><g class="yard-kickoff-reporter">'+paintedSofia+'<text y="33" text-anchor="middle" fill="#fff1d0" font-size="12" font-weight="800" paint-order="stroke" stroke="#23313b" stroke-width="3">София</text></g></g></g>';
  return '<section class="yard-intro yard-kickoff'+(short?' yard-short':'')+'" aria-labelledby="yard-title"><div class="yard-window"'+(late?' data-yard-late':'')+ballLook(matchBall)+(Object.hasOwn(yardForecasts,weather)?' data-yard-painted-weather="'+yardForecasts[weather][0]+'"':'')+'>'+art(true,figures,stakes+sky.overlay,false,sky.backdrop,true)+'<div class="yard-scrim"></div>'+sky.label+
   '<div class="yard-title"><span>Глава 01 · '+esc(fixture.place)+(late?' · '+esc(fixture.kickoffLabel):'')+'</span><h2 id="yard-title">'+esc(fixture.title)+'</h2></div>'+sound+
   '<p class="yard-kickoff-sign">Двор Рэя <span>×</span> '+esc(fixture.rival)+'</p>'+(motion(setup?.captain)?'<p class="yard-reader">'+signals[setup.captain][1]+'</p>':'')+'</div>'+
   '<div class="yard-actions yard-derby-actions"><div class="yard-places"><button type="button" data-action="roadMatch:yard">'+icons.shot+'<b>'+(readTrial?'К третьему ходу':'Сыграть во дворе')+'</b></button></div>'+
   '<div class="yard-derby-context" role="region" aria-label="Подготовка к дерби" tabindex="0"><p>Площадку хотят закрыть. София пришла узнать, что команда сделает дальше.</p>'+
   (matchBall?'<p class="yard-kickoff-plan">'+ballOrigins[matchBall]+(ballPlay[matchBall]?' '+ballPlay[matchBall]:'')+'</p>':'')+pathCard+
   (canReturnBall&&!readTrial&&matchBall==='borrow'?'<div class="yard-kickoff-plan"><p>Если вернуть мяч сейчас, на дерби команда принесёт свой. Состав и твоя роль останутся прежними.</p><button class="quiet" type="button" data-action="giveBackYardBall">Вернуть мяч перед матчем</button></div>':'')+
   (captain&&role?'<p class="yard-kickoff-plan"><b>'+esc(captain)+'</b> капитан. '+esc(role)+(alias?'. Ты начнёшь с мячом.':'. Алекс начнёт с мячом.')+(captainBrief?' Первые четыре хода: '+esc(captainBrief)+'.':'')+'</p>':'')+
   (trainingLink&&trainingLink.id===friend&&Number.isInteger(trainingLink.level)&&trainingLink.level>=0&&trainingLink.level<=6&&['ren','leo'].includes(friend)?
    '<p class="yard-kickoff-plan"><b>'+esc(alias||'Алекс')+' и '+(friend==='ren'?'Рен':'Лео')+': '+trainingLink.level+'/6</b> · сыгранность после дворовой тренировки.</p>':'')+
   (personalGoal?'<p class="yard-kickoff-plan"><b>Задача дерби:</b> '+esc(personalGoal)+'. '+(roleStake?'За выполнение: '+esc(roleStake.label)+' '+(roleStake.after>roleStake.before?
    roleStake.before+' → '+roleStake.after:'уже 100')+'. ':'')+'Счёт не закрывает путь в Кубок.</p>':'')+
   (finish?.name?'<p class="yard-kickoff-plan"><b>'+esc(finish.name)+':</b> «Если примешь мой пас рядом с воротами, можешь сразу пробить, как на тренировке».</p>':'')+
   (outlet?.name?'<p class="yard-kickoff-plan"><b>'+esc(outlet.name)+':</b> «Если удержишь мяч, подойду ближе под короткий пас».</p>':'')+
   (mayRevise?'<button type="button" class="quiet yard-revise-role" data-action="reviseYardRole">Изменить '+(alias?'свою позицию':'позицию Алекса')+'</button>':'')+
   (mayRevise&&['kai','dan'].includes(recruitSwap?.id)?'<details class="yard-revise-captain yard-revise-recruit"><summary>Изменить состав</summary>'+
    '<p class="yard-recruit-line"><b>Сейчас:</b> '+esc(recruitSwap.current.keeperName)+' в воротах, '+esc(recruitSwap.current.defenderName)+' в защите.</p>'+
    '<p class="yard-recruit-line"><b>После замены:</b> '+esc(recruitSwap.stats.keeperName)+' в воротах, '+esc(recruitSwap.stats.defenderName)+' в защите.</p>'+
    '<p>Базовые навыки: сейв '+recruitSwap.current.save+' → '+recruitSwap.stats.save+' · отбор '+recruitSwap.current.tackle+' → '+recruitSwap.stats.tackle+'</p>'+
    (recruitSwap.current.adjusted&&recruitSwap.stats.adjusted?'<p class="yard-recruit-line" data-yard-weather-lineup>На эту погоду и форму: сейв '+recruitSwap.current.adjusted.save+' → '+recruitSwap.stats.adjusted.save+
     ' · отбор '+recruitSwap.current.adjusted.tackle+' → '+recruitSwap.stats.adjusted.tackle+'. Без подсказки капитана.</p>':'')+
    (recruitSwap.needsCaptain?'<p>После замены нужно выбрать капитана заново. Твоя позиция сохранится.</p>':'<p>Капитан и твоя позиция сохранятся.</p>')+
    '<div class="yard-places"><button type="button" data-action="reviseYardRecruit:'+recruitSwap.id+'">'+icons.borrow+'<b>'+esc(recruitSwap.name)+'</b></button></div></details>':'')+
   (mayRevise&&captainChoices?'<details class="yard-revise-captain"><summary>Сменить капитана</summary><div class="yard-places">'+
    Object.entries(captainChoices).filter(([id])=>['dan','kai','ren'].includes(id)&&id!==setup?.captain).map(([id,p])=>'<button type="button" data-action="reviseYardCaptain:'+id+'">'+icons.hold+'<b>'+esc(p.name)+'</b></button>').join('')+'</div></details>':'')+
   '</div></div></section>';
 }
 // A short illustrative warm-up, not a simulated turn or a prediction.
 const districtMoves={
  high:{runners:[[431,242,355,244],[468,222,391,223]],ball:[331,252,331,252]},
  possession:{runners:[[421,230,392,228],[460,252,441,246]],ball:[397,239,442,256]},
  wide:{runners:[[421,238,415,211],[451,247,469,267]],ball:[414,241,471,279]},
  block:{runners:[[408,221,463,229],[416,252,463,247]],ball:[331,252,331,252]},
  counter:{runners:[[459,235,361,227],[461,250,318,264]],ball:[440,249,322,274]},
  center:{runners:[[431,210,387,228],[447,259,404,239]],ball:[443,254,393,243]}
 };
 function districtDemo(key,rivals=[]){
  const demo=Object.hasOwn(districtMoves,key)?districtMoves[key]:null;
  if(!demo)return '';
  const ghost=(fromX,fromY,x,y)=>fromX===x&&fromY===y?'':'<path class="district-demo-trace" d="M'+fromX+' '+fromY+'L'+x+' '+y+'"/>';
  const stanceFor=run=>/^(bridge|lantern|tram|academy|south-park|harbor|metro)-[ab]$/.test(run)&&practiceArtSource(run)&&practiceArtSource(run+'-ready')?run+'-ready':'';
  const runner=([x,y,endX,endY],i)=>{
   const run=rivals[i]??'', ready=stanceFor(run),kit=i?'#bc6970':'#e38a6c';
   const facing=endX>x?'right':'left';
   const art=ready?'<g transform="translate('+endX+' '+endY+')"><g data-district-facing="'+facing+'"'+
    (facing==='right'?' transform="scale(-1 1)"':'')+'>'+player(0,0,kit,'district-demo-player','',false,run,ready)+'</g></g>':
    player(endX,endY,kit,'district-demo-player','',false,run);
   return (ready?'':ghost(x,y+18,endX,endY+18))+
    '<g class="district-demo-run"'+(ready?' data-district-footwork="painted"':'')+' style="--dx:'+(x-endX)+'px;--dy:'+(y-endY)+'px;--beat:'+i+'">'+art+'</g>';
  };
  const [x,y,endX,endY]=demo.ball;
  const drawn=rivals.length===2&&rivals.every(stanceFor);
  return '<g data-district-demo="'+key+'">'+demo.runners.map(runner).join('')+(drawn?'':ghost(x,y,endX,endY))+
   '<g class="district-demo-ball" style="--dx:'+(x-endX)+'px;--dy:'+(y-endY)+'px"><g transform="translate('+endX+' '+endY+')"><circle r="6" fill="#fff3cf" stroke="#3f4d45"/><g transform="scale(.7)">'+balls+'</g></g></g></g>';
 }
 function district(f,points,short,weather,effects,arrival,previous,report,tactical,progress=null,scout=null,role=null,heroAlias='',prep=''){
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const named=typeof heroAlias==='string'&&heroAlias.trim();
  const arena=['port','garden','aurora'].includes(f.arena)?f.arena:'garden';
  const overpass=f.districtKey==='D-G1'&&arena==='port'&&['district-port','ready','theo','rival-a','rival-b'].every(k=>practiceArtSource(k));
  const park=['D-G2','D-SF'].includes(f.districtKey)&&arena==='garden'&&['district-garden','ready','theo'].every(k=>practiceArtSource(k));
  const tram=f.districtKey==='D-G3'&&arena==='aurora'&&['district-tram','ready','theo','tram-a','tram-b'].every(k=>practiceArtSource(k));
  const academy=f.districtKey==='D-TRY'&&arena==='aurora'&&['academy-touchline','ready','theo'].every(k=>practiceArtSource(k));
  const final=f.districtKey==='D-F'&&arena==='port';
  const harbor=final&&['harbor-final-touchline','ready','theo'].every(k=>practiceArtSource(k));
  const painted=overpass||park||tram||academy||harbor,paintKey=harbor?'harbor-final-touchline':academy?'academy-touchline':tram?'district-tram':park?'district-garden':'district-port';
  const semifinal=f.districtKey==='D-SF';
  const rivals=harbor&&['harbor-a','harbor-b'].every(k=>practiceArtSource(k))?['harbor-a','harbor-b']:park&&semifinal&&['south-park-a','south-park-b'].every(k=>practiceArtSource(k))?['south-park-a','south-park-b']:academy&&['academy-a','academy-b'].every(k=>practiceArtSource(k))?['academy-a','academy-b']:tram?['tram-a','tram-b']:park&&!semifinal&&['lantern-a','lantern-b'].every(k=>practiceArtSource(k))?['lantern-a','lantern-b']:overpass&&['bridge-a','bridge-b'].every(k=>practiceArtSource(k))?['bridge-a','bridge-b']:overpass?['rival-a','rival-b']:[];
  const sets={
   harbor:'<g data-district-landmark="harbor"><path d="M0 157h640v72H0z" fill="#406474"/><path d="M66 194v-94h88v7h-81v87m411 0v-79h87v7h-80v72" fill="#b27b57" stroke="#644d50" stroke-width="3"/><path d="M98 185h53l-10 10h-35zm386 5h58l-9 10h-39z" fill="#d6d9cf"/><path d="M0 207h640v18H0z" fill="#414c51"/></g>',
   port:'<g data-district-landmark="overpass"><path d="M0 104h640v32H0zM74 133h18v87H74zM524 133h20v89h-20z" fill="#344752" stroke="#253945" stroke-width="4"/><path d="M0 109h640M0 128h640" stroke="#8d9c90" stroke-width="3"/><path d="M15 122h83m24 0h83m24 0h83m24 0h83m24 0h83m24 0h83" stroke="#d9c69d" stroke-width="1.8" stroke-dasharray="8 5"/><path d="M80 143v61m453-61v62" stroke="#73868b" stroke-width="3"/><path d="M13 208h48v18H13zm567-7h45v19h-45z" fill="#926852" stroke="#2e3d46" stroke-width="3"/><path d="M25 209v15m12-15v15m553-22v15m12-15v15" stroke="#dca575" stroke-width="2"/></g>',
   garden:'<g data-district-landmark="park"><path d="M0 203q60-33 144-34l-14 53H0zm530-20q48-41 110-48v77h-115z" fill="#385d4d"/><path d="M25 196v-52m59 45v-53m480 59v-57m51 72v-75" stroke="#554841" stroke-width="5"/><g fill="#4f755e" stroke="#365849" stroke-width="2"><path d="M1 153q7-25 22-23 12-13 24 3 12 18-1 27H8zM56 153q2-24 21-28 13-17 31 3 17 14 1 28zM541 154q-6-17 14-25 13-19 30-4 19 16-1 30zM587 154q-6-24 16-32 15-20 34-4v39z"/></g><path d="M113 202v-58m394 50v-56" stroke="#293945" stroke-width="5"/><path d="M107 144h13m381-7h14" stroke="#ffe9aa" stroke-width="5"/><circle cx="113" cy="145" r="15" fill="#fed887" opacity=".19"/><circle cx="507" cy="138" r="17" fill="#fed887" opacity=".2"/></g>',
   aurora:'<g data-district-landmark="terrace"><path d="M17 214v-30h19v-13h25v-13h101v56zM496 213v-44h39v-13h55v13h28v44z" fill="#827f83" stroke="#444e5a" stroke-width="3"/><path d="M26 207h127M41 192h113M64 178h90m352 27h104m-103-17h103m-71-15h65" stroke="#c2a88a" stroke-width="2"/><path d="M44 180v-26q52-37 107 0v26m371-10v-22q41-39 83 0v22" fill="none" stroke="#d2b998" stroke-width="3"/><path d="M47 173h102m378-9h74" stroke="#7b5662" stroke-width="5"/><circle cx="99" cy="146" r="3" fill="#f4d7a1"/><circle cx="562" cy="139" r="3" fill="#f4d7a1"/></g>'
  };
  const route=arrival?.id==='open'?'open':arrival?.id==='trial'?'trial':null;
  const helper=arrival?.friend==='leo'?'leo':arrival?.friend==='ren'?'ren':'team';
  const helperLabel=helper==='leo'?'Лео':helper==='ren'?'Рен':'Команда';
  const cone='<path d="M-5 0 0-11 5 0z" fill="#ed9e60" stroke="#594439"/><path d="M-3-3h6" stroke="#fff1bb" stroke-width="1.5"/>';
  const coachArt=painted&&practiceArtSource('district-coach');
  const helperArt=painted&&['ren','leo'].includes(helper)&&practiceArtSource(helper);
  const existingCoach=player(525,249,'#aa84ab','yard-coach-side')+'<rect x="525" y="248" width="12" height="12" rx="2" fill="#f0d190" stroke="#414b59"/>';
  const mentor=route==='trial'?'<g class="yard-district-arrival">'+
   (coachArt?'<g class="yard-practice-vector">'+existingCoach+'</g><g class="yard-anime-sprite" data-district-coach="painted">'+
    '<ellipse cx="539" cy="272" rx="19" ry="3.5" fill="#1b293365"/>'+practiceImage('district-coach',506,161,66,111)+'</g>':existingCoach)+'</g>':
   route==='open'?'<g data-district-helper="'+helper+'">'+
   (helperArt?'<g class="yard-anime-sprite" data-district-helper-cel="'+helper+'"><ellipse cx="130" cy="276" rx="19" ry="3.5" fill="#1b293365"/>'+
     practiceImage(helper,100,173,60,103)+'</g>':'')+
   '<g class="yard-district-cone-run'+(helperArt?' yard-practice-vector':'')+'">'+player(191,253,helper==='leo'?'#b9a0dc':'#db765d','yard-local-helper',
    '<g class="yard-cone-carried" transform="translate(12 6)">'+cone+'</g>')+'</g>'+
   '<g class="yard-cones-set"><g transform="translate('+(helperArt?153:209)+' 278)">'+cone+'</g><g transform="translate('+(helperArt?166:224)+' 282)">'+cone+'</g></g></g>':'';
  const supporters=route==='open'&&arrival?.supporters===true;
  const paintedSupport=supporters&&overpass&&practiceArtSource('district-yard-support');
  const flags='<g transform="translate(281 161) scale(.78)">'+player(0,0,'#c59c79','yard-support-left')+'</g><g transform="translate(364 161) scale(.78)">'+player(0,0,'#ad87ab','yard-support-right')+'</g>'+
   '<g class="yard-support-banner"><path d="M293 155q28 9 58 0v19q-30 7-58 0z" fill="#946440" stroke="#f6ce89" stroke-width="1.3"/><text x="322" y="170" text-anchor="middle" fill="#ffebaf" font-size="12" font-weight="800">ДВОР РЭЯ</text></g>';
  const banner=supporters?'<g class="yard-neighbor-support" data-yard-supporters="yes">'+(paintedSupport?
   '<g class="yard-practice-vector">'+flags+'</g><g class="yard-anime-sprite" data-district-support-art="sideline"><ellipse cx="85" cy="220" rx="24" ry="3" opacity=".5" fill="#25382d"/>'+practiceImage('district-yard-support',57,136,56,84)+'</g>':flags)+'</g>':'';
  const warmup=tactical?districtDemo(f.tactics,rivals):'';
  const scene='<g class="yard-district-silhouette">'+sets[final?'harbor':arena]+'</g>'+banner+mentor+
   '<g class="yard-enter-team">'+player(painted?253:229,251,'#679fae','yard-district-lead','',false,painted?'ready':'')+player(185,234,'#76a7ac','yard-district-player','',false,painted?'theo':'')+'</g>'+
   (warmup||
   '<g class="yard-enter-rivals">'+player(438,244,'#e38a6c','yard-district-away','',false,rivals[0]??'')+player(485,227,'#bc6970','yard-district-away','',false,rivals[1]??'')+'</g>'+
   '<g transform="translate(326 261)"><g class="yard-enter-ball"><circle r="7.6" fill="#fff3cf" stroke="#3f4d45"/>'+balls+'</g></g>');
  const trial=f.districtKey==='D-TRY',sky=yardForecast(weather,effects);
  const played=Number.isInteger(progress?.played)&&progress.played>=0&&progress.played<=3?progress.played:null;
  const place=played>0&&Number.isInteger(progress?.rank)&&progress.rank>=1&&progress.rank<=4?' · '+progress.rank+'-е место':'';
  const summary=trial?'Покажи свою игру городскому тренеру.':f.knockout?'При ничьей решит серия пенальти.':
   (played===null?'':played+'/3 сыграно · ')+points+' очк. в группе'+place+'. Две команды пройдут в полуфинал.';
  const firstTip=f.districtKey==='D-G1'&&route!=='trial'?(role==='forward'?'Как нападающий, продвинься до зоны удара. Если приём готов, рядом с обычным ударом появится «Дракон».':role==='midfield'?'Как полузащитник, ищи игрока впереди: «Кому пасовать» → «К воротам». Так до зоны удара можно добраться быстрее.':''):'';
  const scoutGoal=route==='trial'&&f.districtKey==='D-G1'?'<p class="district-scout-goal"><b>Задача тренера</b> Сделай героем хотя бы один точный пас партнёру. Итоговый счёт не важен. Когда мяч у №9, выбери «Кому пасовать», затем «Пас».</p>':'';
  const openGoal=route==='open'&&f.districtKey==='D-G1'?'<p class="district-open-goal" data-district-open-goal><b>Два партнёра, два точных паса.</b> Отдай их героем №9. Оба получат уверенность на второй тур.</p>':'';
  const text=route==='trial'?'Тренер смотрит первый районный матч. Результат просмотра не предрешён.':route==='open'?(helper==='team'?'Команда принесла':helperLabel+' принёс')+' конусы для открытой тренировки.':'';
  const meter=arrival?.echo?.meter,knownMeter=['уверенность','концентрация','стресс'].includes(meter?.label)&&Number.isSafeInteger(meter.value)&&meter.value>=0&&meter.value<=100;
  const echo=f.districtKey==='D-G1'&&route&&arrival?.echo?.speaker&&arrival.echo.line?
   '<p class="road-choice-receipt district-friend-echo"><b>'+esc(arrival.echo.speaker)+'</b> «'+esc(arrival.echo.line)+'»'+
   (knownMeter?'<br><small data-district-friend-meter>Перед матчем: '+meter.label+' '+meter.value+'/100'+
    (Number.isSafeInteger(meter.delta)&&meter.delta!==0&&Math.abs(meter.delta)<=5?' · после разговора было '+(meter.delta>0?'+':'')+meter.delta:'')+'</small>':'')+'</p>':'';
  const ball=f.districtKey==='D-G1'&&route&&arrival?.ball==='available'?
   '<button type="button" class="yard-give-back quiet" data-action="giveBackYardBall">'+icons.replay+'Вернуть мяч по дороге</button>':
   f.districtKey==='D-G1'&&route&&arrival?.ball==='returned'?'<p class="yard-net-receipt" role="status">Перед Кубком мяч возвращён соседу.</p>'+yardReturnReceipt(heroAlias,true):'';
  const tim=arrival?.tim;
  const visit=tim?.accepted?'<p class="road-choice-receipt" data-district-tim role="status" tabindex="-1"><b>Тим:</b> «Разогреемся у боковой. Тут нас не будут гонять». К старту: до +5 концентрации героя только на этот матч.</p>':
   tim?.available?'<div class="road-choice-receipt" data-district-tim><p><b>Тим Орлов</b>, соперник по 2×2 ('+tim.score.join(':')+'): «Мы здесь иногда играем. Если придёшь пораньше, покажу, где спокойно размяться».</p><button type="button" class="quiet" data-action="districtTimVisit">Размяться с Тимом · −3 силы</button> <small>До +5 концентрации на матч. Можно сразу выйти на поле.</small></div>':'';
  const storyScore=arrival?.groundVisit?.score;
  const sofiaVisit=f.districtKey==='D-G1'&&Array.isArray(storyScore)&&storyScore.length===2&&storyScore.every(x=>Number.isSafeInteger(x)&&x>=0)?
   '<p class="road-choice-receipt" data-yard-sofia-meeting><b>София</b> «Я показала соседям счёт '+storyScore.join(':')+'. Я ничего не приукрасила. Они увидели, что команда действительно играет. Расписание согласовали».'+(arrival.groundVisit.quote?' Передала твою фразу: «'+esc(arrival.groundVisit.quote)+'»':'')+'</p>':'';
  const changes=route&&arrival.changes.length?' · '+arrival.changes.map(([name,v])=>esc(name)+' '+(v>0?'+':'')+esc(Math.round(v*10)/10)).join(' · '):'';
  const replay=warmup&&!short?'<button class="yard-replay district-replay" type="button" data-action="replayDistrictWarmup" aria-label="Повторить разминку соперника" title="Повторить разминку соперника">'+icons.replay+'</button>':'';
  const review=previous?'<div class="district-last" data-result="'+esc(previous.outcome)+'"><span><b>Было: '+previous.score.join(':')+'</b> · '+esc(previous.opponent)+(previous.penalties?' · пен. '+previous.penalties.join(':'):'')+'</span>'+
   (report&&/^[a-zA-Z0-9_-]+$/.test(previous.matchId)?'<button type="button" class="quiet" data-action="openDistrictReport:'+previous.matchId+'">Протокол</button>':'')+
   (previous.next?'<small>'+esc(previous.next)+'</small>':'')+'</div>':'';
  return '<section class="yard-intro yard-kickoff yard-district'+(short?' yard-short':'')+'"'+(route?' data-yard-route="'+route+'"':'')+' aria-labelledby="yard-title"><div class="yard-window" data-arena="'+arena+'"'+(painted&&Object.hasOwn(yardForecasts,weather)?' data-yard-painted-weather="'+yardForecasts[weather][0]+'"':'')+(painted?' data-district-painted="yes"':'')+(warmup&&!short&&painted?' data-district-warmup-art="waiting"':'')+'>'+art(true,scene,sky.overlay,false,sky.backdrop,!!painted,paintKey)+'<div class="yard-scrim"></div>'+sky.label+
   '<div class="yard-title"><span>Кубок районов · '+esc(f.place)+'</span><h2 id="yard-title">'+esc(f.title)+'</h2></div>'+
   '<div class="yard-district-rail"><p class="yard-kickoff-sign">Двор Рэя <span>×</span> '+esc(f.rival)+'</p>'+replay+'</div></div>'+
   '<div class="yard-actions district-match-actions"><div class="district-match-core"><div class="yard-places"><button type="button" data-action="roadMatch:street">'+icons.shot+'<b>'+(trial?'Начать просмотр':'Играть матч')+'</b></button></div><p class="district-match-summary">'+summary+'</p>'+openGoal+scoutGoal+'</div>'+
   '<div class="district-match-prep" role="region" aria-label="Подготовка к матчу" tabindex="0">'+prep+(firstTip?'<p class="road-choice-receipt district-first-tip">'+firstTip+'</p>':'')+
   (text?'<p class="road-choice-receipt">'+text+changes+'</p>':'') +echo+ball+sofiaVisit+visit+(supporters?'<p class="yard-net-receipt">'+(named?'Ребята, с которыми ты натянул сетку,':'Ребята, с которыми Алекс натянул сетку,')+(paintedSupport?' пришли поддержать команду.':' пришли с флагом двора.')+(arrival.standControl===2?' Первые два хода: +2 к контролю мяча героя.':'')+'</p>':'')+review+
   (scout&&f.districtKey==='D-G2'?'<p class="road-choice-receipt"><b>Тренер после первого тура:</b> '+(Number.isSafeInteger(scout.minute)?(named?esc(named)+': точный пас на ':'Алекс отдал точный пас на ')+scout.minute+'′.'+(scout.receiver?' Адресат: '+esc(scout.receiver)+'.':'')+(scout.prep?' Разбор перед игрой: до +'+scout.prep+' концентрации герою на второй тур.':' Ищи такие открывания и во втором туре.'):'Во втором туре попробуй найти партнёра коротким пасом.')+(Number.isSafeInteger(scout.event)?' <button type="button" class="quiet" data-action="openDistrictScout">Показать пас · '+scout.minute+'′</button>':'')+'</p>':'')+
   (tactical?'<details class="form-details"><summary>Тактика: '+esc(tactical.name)+'</summary><p>'+esc(tactical.tip)+'</p></details>':'')+'</div></div></section>';
 }
 function districtCalendar(rows){
  if(!rows.length)return '';
  const name=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return '<section class="district-calendar" aria-label="Календарь группы"><h3>Календарь группы</h3><ol>'+
   rows.map(x=>'<li'+(x.next?' aria-current="step"':'')+'><b>Тур '+x.round+' · '+name(x.opponent)+'</b><span>'+name(x.place)+'</span><strong>'+
    (x.score?x.score.join(':'):x.next?'Следующий матч':'Предстоит')+'</strong>'+
    (x.parallel?'<small class="district-other-score">Другой матч: '+name(x.parallel.home)+' '+x.parallel.score.join(':')+' '+name(x.parallel.away)+'</small>':'')+
    '</li>').join('')+'</ol></section>';
 }
 function districtStandings(rows){
  const name=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return '<table class="standings district-standings"><thead><tr><th scope="col" aria-label="Место">#</th><th scope="col">Клуб</th><th scope="col">Игры</th><th scope="col" aria-label="Забито и пропущено">Голы</th><th scope="col" aria-label="Разница голов">±</th><th scope="col">Очки</th></tr></thead><tbody>'+
   rows.map(x=>{const diff=x.gf-x.ga;return '<tr'+(x.id==='ray'?' class="ours"':'')+'><td>'+(x.p?x.rank:'—')+'</td><th scope="row">'+name(x.name)+'</th><td>'+x.p+'</td><td>'+x.gf+':'+x.ga+'</td><td>'+(diff>0?'+':'')+diff+'</td><td>'+x.pts+'</td></tr>';}).join('')+'</tbody></table>'+
   '<p>При равных очках выше команда с лучшей разницей голов, затем с большим числом забитых голов.</p>';
 }
 function cityEntry(routes,coins,chosen,fixture,canPlay,finish,short,finalResult,report,effects,receipt,preview,readiness,roleAtKickoff,roleControls="",heroAlias='',opposition=null,guest=false){
  const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const named=typeof heroAlias==='string'&&heroAlias.trim();
  const accepted=(chosen==='repair'||chosen==='borrow')&&Object.hasOwn(routes,chosen),school=chosen==='borrow';
  const outcome={champion:'Победа в Кубке районов','runner-up':'Финал Кубка районов',trial:'Городской просмотр пройден'}[finish]??'Из двора в город';
  const hall='<path d="M79 206v-52l44-27 44 27v52z" fill="#4f6261" stroke="#95a191" stroke-width="2"/><path d="M112 205v-26h22v26m-41-44h12m33 0h13" stroke="#ebcf92" stroke-width="4"/><path d="M510 204v-47h61v47m-66-46 35-22 36 22" fill="#665a6a" stroke="#b28d91" stroke-width="3"/>';
  const result=finalResult?.kind===finish&&['champion','runner-up','trial'].includes(finish)?finalResult:null;
  const trialWelcome=!accepted&&result?.kind==='trial';
  const paintedTrial=trialWelcome&&!!practiceArtSource('academy-handoff');
  const harborFinish=!accepted&&result?.opponent==='Северная гавань'&&['champion','runner-up'].includes(result.kind);
  const paintedHarbor=harborFinish&&!!practiceArtSource('harbor-cup-result');
  const passCard=trialWelcome?'<g data-city-handoff="trial"><g class="yard-trial-coach-step">'+player(352,244,'#aa84ab','yard-trial-coach')+'</g><g class="yard-trial-arms"><path d="M291 242q11 8 28 2m28-6q-10 10-28 6" fill="none" stroke="#e0a87e" stroke-width="3.7" stroke-linecap="round"/></g></g>':'';
  const finale=!accepted&&result?'<g transform="translate(320 '+(trialWelcome?244:230)+')"><g class="city-final-token'+(trialWelcome?' city-trial-card':'')+'" data-city-finale="'+finish+'">'+
   (finish==='champion'?'<path d="M-9-11h18v5q0 8-9 10-9-2-9-10Zm0 2h-7q0 8 8 8m17-8h7q0 8-8 8M0 4v7m-7 3h14" fill="#e1a84d" stroke="#ffdf87" stroke-width="2"/>':
   finish==='runner-up'?'<path d="M-6-12-2-1m8-11L2-1" stroke="#d8867e" stroke-width="3"/><circle cy="4" r="6" fill="#c3d3d8" stroke="#f0eff2" stroke-width="2"/>':
   '<rect x="-8" y="-10" width="16" height="22" rx="3" fill="#f5d4a0" stroke="#635568" stroke-width="2"/><path d="m-5 1 3 4 7-9" fill="none" stroke="#4c765a" stroke-width="2"/>')+'</g></g>':'';
  const recap=result?'<div class="district-last"><span><b>'+result.score.join(':')+'</b> · '+esc(result.opponent)+(result.penalties?' · пен. '+result.penalties.join(':'):'')+'</span>'+
   (report&&/^[a-zA-Z0-9_-]+$/.test(result.matchId)?'<button type="button" class="quiet" data-action="openDistrictReport:'+result.matchId+'">Протокол</button>':'')+'</div>':'';
  const gear=school
   ?'<path d="M-15-7h30v14h-30zm5-4h20v4h-20z" fill="#a8794a" stroke="#382e3d" stroke-width="2"/><circle cy="-12" r="7" fill="#fff3cf" stroke="#3f4d45"/><g transform="translate(0 -12)">'+balls+'</g>'
   :'<path d="M-25 7v-26h50V7m-45-25v24m10-24v24m10-24v24m10-24v24m10-24v24m-44-17h48m-48 8h48" fill="none" stroke="#ddd5b2" stroke-width="1.6"/><circle cx="-29" cy="6" r="6" fill="#fff3cf" stroke="#3f4d45"/><circle cx="29" cy="6" r="6" fill="#fff3cf" stroke="#3f4d45"/>';
  const handoff=accepted?'<g data-city-gear="'+(school?'loan':'owned')+'"><g class="yard-city-helper">'+
   (school?player(365,249,'#aa84ab','yard-city-helper-pose'):player(356,252,'#c58367','yard-city-helper-pose')+player(391,248,'#76a7ac','yard-city-helper-pose'))+
   '</g><g transform="translate('+(school?'315 273':'341 273')+')"><g class="yard-city-kit">'+gear+'</g></g></g>':'';
  const legacyFigures=hall+player(285,253,'#679fae','yard-city-alex')+passCard+finale+
   (accepted?handoff:(!trialWelcome?player(135,215,'#aa84ab','yard-city-coach'):'')+'<g transform="translate(538 207)"><circle r="7" fill="#fff3cf" stroke="#3f4d45"/>'+balls+'</g>');
  const gearArt=school?'city-gear-loan':'city-gear-owned';
  const paintedGear=accepted&&receipt?.route===chosen&&receipt.cost===routes[chosen].cost&&!!practiceArtSource(gearArt);
  const paintedKey=paintedTrial?'academy-handoff':paintedHarbor?'harbor-cup-result':paintedGear?gearArt:null;
  const scene=paintedTrial?'trial-handoff':paintedHarbor?'harbor-'+finish:paintedGear?(school?'gear-loan':'gear-owned'):null;
  const warmup=accepted&&canPlay&&!readiness&&fixture?.round===1&&fixture.home==='ray'&&fixture.arena==='aurora'&&fixture.venue==='Аврора'&&
   fixture.opponent?.id==='metro'&&fixture.opponent.name==='Метро Старз'&&opposition?.key==='center'&&
   ['city-aurora-overhead','metro-a','metro-a-ready','metro-b','metro-b-ready'].every(practiceArtSource)?
   '<g class="city-warmup-layer" aria-hidden="true">'+practiceImage('city-aurora-overhead',0,0,640,352)+districtDemo(opposition.key,['metro-a','metro-b'])+'</g>':'';
  const figures=warmup?'<g class="city-warmup-fallback">'+legacyFigures+'</g>'+warmup:
   paintedKey?'<g class="academy-handoff-legacy">'+legacyFigures+'</g>'+practiceImage(paintedKey,0,0,640,352):legacyFigures;
  const budget=accepted&&receipt?.route===chosen&&Number.isSafeInteger(receipt.cost)&&receipt.cost>=0
   ?'<p class="city-gear-receipt">'+(receipt.cost?'Потрачено: '+receipt.cost+' ◈':'Без расходов')+' · В кассе: '+esc(coins)+' ◈</p>':'';
  const info=accepted?routes[chosen].text:guest?'Тренер не принял команду на общих условиях после просмотра. Город всё равно приглашает на гостевой сезон. Подбери инвентарь и выходи играть.':trialWelcome?(named?named+', тренер передал тебе заявку':'Тренер передал Алексу заявку')+': команда выходит в городскую лигу. Теперь нужны сетки и мячи.':harborFinish?(finish==='champion'?'Двор взял Кубок. Следующая проверка для команды — первый тур городской лиги.':'Кубок ушёл сопернику, но команда дошла до финала и получила место в городской лиге.'):'Город принял заявку. Осталось собрать сетки и мячи для первого тура.';
  const where=fixture?(fixture.place??fixture.venue):'';
  const needsRoster=accepted&&canPlay&&fixture&&!!readiness;
  const recovery=needsRoster&&Number.isSafeInteger(readiness.recovery)&&readiness.recovery>0?readiness.recovery:null;
  const kick=accepted&&canPlay&&fixture&&!needsRoster;
  const sky=accepted?yardForecast(fixture?.weather,effects):{overlay:"",label:""};
  const beforeMatch=accepted&&fixture&&!canPlay;
  const control=kick?['leagueMatch','Играть первый тур']:beforeMatch?['advance','Следующий день']:['openLeague','К календарю'];
  const effectLabels={focus:'Концентрация',energy:'Силы',mot:'Мотивация',bond:'Сыгранность'};
  const effectLine=(id,values)=>{
   if(!values)return '';
   const domain=routes[id].changes;
   const known=Object.keys(domain);
   if(!known.every(k=>Number.isFinite(values[k])&&Math.abs(values[k])<=Math.abs(domain[k])&&(!values[k]||Math.sign(values[k])===Math.sign(domain[k]))))return '';
   const rounded=k=>Math.round(values[k]*10)/10;
   return known.filter(k=>rounded(k)).map(k=>effectLabels[k]+' '+(rounded(k)>0?'+':'−')+Math.abs(rounded(k))).join(' · ')||'Характеристики не изменятся';
  };
  const impacts={borrow:preview?effectLine('borrow',preview.borrow):'Концентрация +5 · силы −5',repair:preview?effectLine('repair',preview.repair):'Мотивация +5 · сыгранность +5'};
  const actualEffects=budget&&effectLine(chosen,receipt.delta);
  const rosterControls='<button type="button" data-action="goteam">'+icons.borrow+'<b>Проверить состав</b></button>'+
   (recovery?'<button type="button" data-action="advance">'+icons.right+'<b>Следующий день</b></button>':'');
  const controls=needsRoster?rosterControls:accepted?'<button type="button" data-action="'+control[0]+'">'+(beforeMatch?icons.right:icons.shot)+'<b>'+control[1]+'</b></button>':
   [['borrow','К тренеру',icons.borrow],['repair','Купить инвентарь',icons.buy]].map(([id,label,icon])=>'<button type="button" data-action="roadCity:'+id+'" aria-describedby="city-impact-'+id+'"'+(coins<routes[id].cost?' disabled':'')+'>'+icon+'<span><b>'+label+' · '+(routes[id].cost?routes[id].cost+' ◈':'0 ◈')+'</b><small id="city-impact-'+id+'">'+impacts[id]+'</small></span></button>').join('');
  const roleNote=kick&&roleAtKickoff?'<p class="city-debut-role">'+(roleAtKickoff.city?(named?esc(named)+' · текущая позиция: ':'Роль Алекса по текущему составу: ')+'<b>'+esc(roleAtKickoff.city)+'</b>.'+(roleAtKickoff.yard&&roleAtKickoff.yard!==roleAtKickoff.city?' Во дворе: '+esc(roleAtKickoff.yard)+'.':''):(named?esc(named)+' не в стартовом составе на этот тур.':'Алекс не в стартовом составе на этот тур.'))+'</p>':'';
  const debutGoal=kick&&roleAtKickoff?.city&&roleAtKickoff.task?
   '<p class="district-scout-goal city-debut-goal"><b>Цель дебюта:</b> '+esc(roleAtKickoff.task)+'. Счёт матча не влияет на этот зачёт.</p>':'';
  const schedule=needsRoster?'<p class="city-gear-schedule" role="status">Нет 11 доступных игроков. '+(recovery?'Состав восстановится к дню '+recovery+'. Тур останется в календаре.':'Проверь состав или найди замену.')+'</p>':
   beforeMatch?'<p class="city-gear-schedule">Первый тур в игровой день '+esc(fixture.day)+'.</p>':'';
  return '<section class="yard-intro yard-kickoff yard-city'+(short?' yard-short':'')+'" aria-labelledby="yard-title"><div class="yard-window" data-city-entry="'+(accepted?chosen:'pending')+'"'+(warmup?' data-city-warmup="center" data-district-warmup-art="waiting"':scene?' data-city-illustration="'+scene+'"':'')+'>'+art(true,figures,sky.overlay,false,sky.backdrop)+'<div class="yard-scrim"></div>'+sky.label+
   '<div class="yard-title"><span>'+esc(guest?(accepted?'Гостевой сезон · тур '+(fixture?.round??1):'Приглашение на гостевой сезон'):accepted?'Городская лига · тур '+(fixture?.round??1):outcome)+'</span><h2 id="yard-title">'+(accepted?'Первый городской тур':'У ворот городской лиги')+'</h2></div>'+
   '<p class="yard-kickoff-sign">'+(accepted&&fixture?'Атлетик Рэй <span>×</span> '+esc(fixture.opponent.name)+(where?' · '+esc(where):''):'Бюджет клуба: '+esc(coins)+' ◈')+'</p></div>'+
   '<div class="yard-actions"><p>'+esc(info)+'</p>'+(guest?'<p class="road-choice-receipt" data-city-guest-season>В первом сезоне клуб получает половину выручки с домашних матчей лиги. Очки и матчевые премии без изменений. Повторять просмотр не надо.</p>':'')+budget+(actualEffects?'<p class="city-gear-effects">'+esc(actualEffects==='Характеристики не изменятся'?'Характеристики не изменились':actualEffects)+'</p>':'') +schedule+roleNote+debutGoal+(warmup?'<p class="city-warmup-note"><b>Разминка «Метро»:</b> '+esc(opposition.tip)+'</p>':'')+roleControls+'<div class="yard-places">'+controls+'</div>'+recap+'</div></section>';
 }
 function cityCoachBrief(plan,goal,match,practice){
  if(!plan||!goal||plan.role!==goal.role||!['pass','aim','tackle','keeper'].includes(plan.exercise))return '';
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const evidence=plan.useful&&Number.isSafeInteger(match?.round)&&match.round>0&&Number.isSafeInteger(match.count)&&match.count>0;
  const status=evidence?'Зачтено в туре '+match.round+' · '+esc(match.label)+': '+match.count:plan.useful?'Зачтено в официальном матче':'Ещё предстоит выполнить в официальном матче на этой позиции';
  const practiceNote=practice?'Бесплатная проба не идёт в зачёт.':'Подтверди результат, чтобы записать его в карьеру.';
  return '<aside class="city-coach-brief" aria-label="Задание тренера"><div><span>Задача в матче</span><b>'+esc(goal.label)+'</b><small>'+status+'</small></div>'+
   '<div><span>Цель тренера</span><b>80 из 100</b><small>'+practiceNote+'</small></div></aside>';
 }
 function cityResult(r,hasNext,canPlay,short,report,effects,heroAlias='',archive=false){
  const labels={win:['Победа в дебюте','Сыграли первым составом. Теперь надо держать темп.'],draw:['Ничья в первом туре','Первое очко в городе. На тренировке разберём, как вскрывать оборону.'],loss:['Дебют без очков','Счёт уже в таблице. Разберём матч и подготовимся к следующему туру.']};
  const [title,note]=labels[r.outcome];
  const plan=r.coachPlan;
  const captain=player(257,251,'#679fae','yard-city-captain');
  const team='<g class="yard-aftermath-team">'+captain+player(209,235,'#76a7ac','yard-city-mate')+'</g>';
  const coach='<g class="yard-aftermath-sofia">'+player(366,246,'#ac8fac','yard-city-trainer')+'<path d="M352 241h12v10h-12z" fill="#ffe2ac" stroke="#323457" stroke-width="1.1"/></g>';
  const result='<span class="yard-final-score">'+r.score.join(':')+'</span>';
  const alias=String(heroAlias||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const contribution=r.contributions?.length?'<p class="city-debut-contribution"><b>'+(alias?alias+' · вклад:':'Вклад Алекса:')+'</b> '+r.contributions.map(x=>x.label+' '+x.count).join(' · ')+'</p>':'';
  const sky=yardForecast(report?.weather,effects);
  const painted=report?.kind==='league'&&report.id===r.matchId&&Array.isArray(report.score)&&report.score.length===2&&report.score.every((v,i)=>v===r.score[i])&&!!practiceArtSource('city-debrief');
  const scene=painted?'<g class="city-debrief-legacy">'+team+coach+'</g>'+practiceImage('city-debrief',0,0,640,352):team+coach;
  return '<section class="yard-intro yard-kickoff yard-aftermath yard-city-result'+(short?' yard-short':'')+'" data-outcome="'+r.outcome+'" aria-labelledby="yard-title"><div class="yard-window"'+(painted?' data-city-debrief-painted':'')+'>'+
   art(true,scene,sky.overlay,false,sky.backdrop)+'<div class="yard-scrim"></div>'+sky.label+'<div class="yard-title"><span>Городская лига · тур '+r.round+'</span><h2 id="yard-title">'+title+' '+result+'</h2></div>'+
   '<p class="yard-aftermath-voice"><b>Тренер</b> «'+(plan?.praise??note)+'»</p></div><div class="yard-actions"><p>'+(archive?'Таблица после дебюта: ':'В таблице: ')+r.points+' очк. · '+r.rank+'-е место</p>'+contribution+'<div class="yard-places"><button type="button" data-action="openLeague">'+icons.hold+'<b>Таблица и сезон</b></button>'+
   (archive?'':hasNext&&!canPlay?'<button type="button" data-action="advance">'+icons.right+'<b>Следующий день</b></button>':canPlay?'<button type="button" data-action="leagueMatch">'+icons.shot+'<b>Играть следующий тур</b></button>':'')+(report?'<button type="button" data-action="openCityReport">'+icons.replay+'<b>Протокол дебюта</b></button>':'')+(Number.isSafeInteger(plan?.score)?'<button type="button" data-action="showCityTrialProgress">'+icons.hold+'<b>Зачтено · '+plan.score+' из 100</b></button>':plan?'<button type="button" data-action="cityDebutTrain">'+icons.right+'<b>'+plan.name+'</b></button>':'')+'</div></div></section>';
 }
 function nationalKickoff(entry,mode,short,heroAlias=''){
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const f=entry.fixture,ground=f.place??f.venue;
  const stand='<path d="M0 130h640v51H0Z" fill="#334557"/><path d="M0 141h640m0 12H0m0 12h640" stroke="#65788a" stroke-width="3"/><path d="M38 194v-86m564 86v-86" stroke="#3b4d5c" stroke-width="7"/><path d="M18 108h40m524 0h40" stroke="#ffe4a9" stroke-width="8"/>';
  const ours='<g class="yard-enter-team">'+player(215,243,'#679fae','yard-national-home')+player(175,225,'#76a7ac','yard-national-mate')+'</g>';
  const rivals='<g class="yard-enter-rivals">'+player(422,241,'#e38a6c','yard-national-rival')+player(464,223,'#c06978','yard-national-away')+'</g>';
  const ball='<g transform="translate(319 261)"><g class="yard-enter-ball"><circle r="7.6" fill="#fff3cf" stroke="#3f4d45"/>'+balls+'</g></g>';
  const [action,label]=mode==='play'?['leagueMatch','Играть первый тур']:mode==='roster'?['goteam','Проверить состав']:['advance','Следующий день'];
  const line=mode==='roster'?'Для матча нужен доступный стартовый состав.':mode==='play'?'Тот же состав выходит на поле чемпионата страны.':'Матч в день '+f.day+'. До него можно потренироваться или дать команде отдохнуть.';
  const painted=!!practiceArtSource('national-tunnel');
  const visuals=painted?'<g class="national-tunnel-legacy">'+stand+ours+rivals+ball+'</g>'+practiceImage('national-tunnel',0,0,640,352):stand+ours+rivals+ball;
  const playerIntro=heroAlias?esc(heroAlias)+' остановился у выхода на поле. ':'';
  const rank=Number.isSafeInteger(entry.promotion?.rank)?'Команда вышла из любительской лиги с '+entry.promotion.rank+'-го места. ':'';
  return '<section class="yard-intro yard-kickoff yard-national'+(short?' yard-short':'')+'" aria-labelledby="yard-title"><header class="national-heading"><span>Сезон '+entry.season+' · '+esc(ground)+'</span><h2 id="yard-title">Первый матч в чемпионате страны</h2></header>'+
   '<div class="yard-window"'+(painted?' data-national-tunnel':'')+'>'+art(true,visuals)+'</div><div class="yard-actions"><p class="national-fixture"><b>Атлетик Рэй</b> <span>×</span> <b>'+esc(f.opponent.name)+'</b></p>'+
   '<p>'+playerIntro+rank+line+'</p><div class="yard-places"><button type="button" data-action="'+action+'">'+icons[mode==='play'?'shot':mode==='roster'?'borrow':'right']+'<b>'+label+'</b></button></div></div></section>';
 }
 function secondClubArrival(club,c,short){
  if(c.season!==1||c.results.length||!['harbor','cedar'].includes(c.id))return '';
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const selected=c.lineup.slice(0,3).map(id=>c.players.find(p=>p.id===id));
  if(selected.length!==3||selected.some(p=>!p))return '';
  const harbor=c.id==='harbor';
  const background=harbor?'<path d="M493 186v-75h38m-26 7v68M514 117v25m22-25 21 22" stroke="#374e53" stroke-width="6" fill="none"/><path d="M119 268q76-16 128 0" stroke="#d9bb8f" stroke-width="4" opacity=".63"/>':
   '<path d="M106 205v-25l29-15 29 15v25m355-3v-22l26-15 26 15v22" stroke="#273f4e" stroke-width="7" fill="#879091"/><path d="M137 279h387" stroke="#bbd2b4" stroke-width="3" opacity=".58"/>';
  const coach=player(443,245,harbor?'#d6a67d':'#b38db1','yard-city-helper');
  const players=selected.map(({name},i)=>{const x=205+57*i,y=239+(i===1?-13:0);
    return player(x,y,harbor?'#5eacc1':'#9f91ca','network-arrival-person')+'<text x="'+x+'" y="'+(y+31)+'" text-anchor="middle" font-size="11" fill="#fff6db" paint-order="stroke" stroke="#243746" stroke-width="3">'+esc(name.split(' ')[0])+'</text>';}).join('');
  return '<section class="yard-intro network-arrival'+(short?' yard-short':'')+'" aria-label="Первый день второго клуба"><div class="yard-window" data-network-arrival="'+c.id+'">'+art(true,background+coach+'<g class="yard-enter-team">'+players+'</g>').replace('viewBox="0 0 640 352"','viewBox="0 102 640 244"')+
   '<div class="yard-scrim"></div><div class="yard-title"><span>'+esc(club.place)+'</span><h2>'+esc(club.name)+'</h2></div>'+
   '<p class="yard-kickoff-sign">Первая встреча · тренер '+esc(club.coach)+'</p></div></section>';
 }
 function seasonClose(number,movement,title,short){
  const flags='<path d="M109 246v-97m412 98V146" stroke="#364659" stroke-width="4"/><path d="M109 150l47 14-47 12m412-30 41 11-41 14" fill="#89b6ba" stroke="#435e62" stroke-width="1.5"/>';
  const team='<g class="yard-aftermath-team">'+player(233,248,'#679fae','yard-season-captain')+player(183,234,'#76a7ac','yard-season-mate')+'</g>';
  const coach='<g class="yard-aftermath-sofia">'+player(395,242,'#ac8fac','yard-season-coach')+'</g>';
  const medal=movement==='champion'?'<g transform="translate(323 223)"><g class="yard-season-medal"><path d="M-12-13h24l-3 15-9 5-9-5zM0 7v9m-8 0H8" fill="#ffcf69" stroke="#725436" stroke-width="2"/><path d="M-12-10h-6v6l8 5m22-11h6v6l-8 5" fill="none" stroke="#ffe4a4" stroke-width="2"/></g></g>':movement==='up'?'<g transform="translate(319 223)"><g class="yard-season-medal"><path d="m-22 17 21-24 11 9 16-18m-15 0h15v15" fill="none" stroke="#e8edb0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>':'';
  return '<div class="yard-intro yard-season-close'+(short?' yard-short':'')+'" data-season-verdict="'+movement+'"><div class="yard-window">'+art(true,flags+team+coach+medal)+'<div class="yard-scrim"></div><div class="yard-title"><span>Итог сезона '+number+'</span><h2>'+title+'</h2></div></div></div>';
 }
 function yardReturnArt(alias=null,after=false){
  const src=practiceArtSource('yard-return-ball');
  const player=escapeText(String(alias??'').trim()||'Герой');
  const caption=after?player+' вернул одолженный мяч после дерби.':player+' сдержал обещание. На дерби команда принесёт свой мяч.';
  return src?'<figure class="yard-return-art"><img src="'+src+'" alt="Герой возвращает старый футбольный мяч соседу у освещённого подъезда" width="1040" height="585" loading="lazy" decoding="async"><figcaption>'+caption+'</figcaption></figure>':'';
 }
 function yardReturnReceipt(alias=null,after=false){
  const art=yardReturnArt(alias,after);
  return art?'<details class="yard-return-memory"><summary>Сцена возврата мяча</summary>'+art+'</details>':'';
 }
 function aftermath(result,routes,short,debrief,report,friend,net,netMotion,lesson,weather,effects,routePreview,heroAlias,nextDistrict,loan=null,growth=null,firstGoal=null,rolePass=null,roleReview=null,bypass=null,roleReward=null,opening=null,ground=null,intention=null){
  const sky=yardForecast(weather,effects);
  const effectsLabel={bond:'Связь с командой',mot:'Мотивация',conf:'Уверенность',focus:'Концентрация',energy:'Силы'};
  const name=friend==='leo'?'Лео':friend==='ren'?'Рен':'Товарищ';
  const routeStory={
   open:friend==='leo'||friend==='ren'?name+' позовёт ребят на поле.':'Команда позовёт ребят на поле.',
   trial:'Тренер увидит первый матч Кубка.'
  };
  const route=(id,title,icon)=>{
   const items=Object.entries(routePreview?.[id]??{}).filter(([k,v])=>Object.hasOwn(effectsLabel,k)&&Number.isFinite(v)&&v!==0);
   const effects=items.map(([k,v])=>'<span>'+effectsLabel[k]+' '+(v>0?'+':'−')+Math.abs(v).toLocaleString('ru-RU',{maximumFractionDigits:1})+'</span>');
   const hint=routePreview&&routePreview[id]?(effects.length?effects.join(''):'<span>Показатели уже на пределе</span>'):'';
   const stands=id==='open'&&net?.done&&ground?.selected!=='move'?'<small class="yard-route-story yard-route-stands">Болельщики двора: +2 к контролю первые два хода.</small>':'';
   return '<button type="button" data-action="roadChoice:'+id+'" title="'+routes[id].title+'">'+icons[icon]+'<span><b>'+title+'</b><small class="yard-route-story">'+routeStory[id]+'</small>'+(routes[id].firstTask?'<small class="yard-route-story">'+escapeText(routes[id].firstTask)+'</small>':'')+stands+(hint?'<small class="yard-route-effects">'+hint+'</small>':'')+'</span></button>';
  };
  const score=result.score,win=score[0]>score[1],draw=score[0]===score[1],tone=win?'win':draw?'draw':'loss';

  const conceded=score[1]===1?'пропущенный мяч':'пропущенные мячи';
  const line=win?'Сыгрались! Где соберёмся в следующий раз?':draw?'До свистка никто не сдался. Где соберётесь снова?':'Разберите '+conceded+'. Одно поражение команду не отменяет.';
  const alias=String(heroAlias||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const callout=alias?(win?alias+', ты помог собрать настоящую команду. Где соберёмся в следующий раз?':draw?alias+', вы не бросили игру до свистка. Где соберётесь снова?':alias+', это был первый матч. Разберите '+conceded+' и решите, где встретитесь снова.'):line;

  const other=win?321:draw?320:306, mate=friend==='leo'?'#b9a0dc':'#db765d';
  const arms=win?'M279 243q9-15 17-20M315 235q-8-10-19-12':draw?'M279 244q11 7 16 4m19-12q-8 13-19 12':'M279 243l10 7m11-15q-5 3-17 7';
  const gesture='<g class="yard-result-gesture" data-contact="'+(win?'high-five':draw?'handshake':'shoulder')+'"><path d="'+arms+'" fill="none" stroke="#f0bd93" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>'+
   (win?'<path class="yard-result-sparks" d="M296 218v-8m-5 9-7-5m18 5 7-5" fill="none" stroke="#ffe3a4" stroke-width="1.7" stroke-linecap="round"/>':'')+'</g>';
  const knot=net?.done?'<g class="yard-net-repair-knot"'+(netMotion&&!short?' data-net-fresh="yes"':'')+' stroke="#fbdb93" fill="none" stroke-linecap="round"><path d="M276 182q19 7 31 14m-20-15-4 11m13-9-4 13" stroke-width="2.4"/><circle cx="289" cy="189" r="6" stroke-width="1.1"/></g>':'';
  const highlight=report&&firstGoal?'<button class="yard-episode quiet" type="button" data-action="openYardGoal">'+icons.shot+'<span><b>Первый гол двора</b><small>'+firstGoal.minute+'′ · '+escapeText(firstGoal.scorer)+'</small></span></button>':'';
  const bypassProof=report&&Number.isSafeInteger(bypass?.event)&&Number.isSafeInteger(bypass?.minute)?'<button class="yard-episode quiet" type="button" data-action="openYardBypass"><b>Пас мимо защитника</b><small>'+bypass.minute+'′ · посмотреть схему</small></button>':'';
  const openingProof=report&&Number.isSafeInteger(opening?.event)&&Number.isSafeInteger(opening?.minute)?
   '<button class="yard-episode quiet" type="button" data-action="openYardOpening">'+icons.replay+'<span><b>'+(Number.isSafeInteger(opening.passMinute)?'Открывание и точный пас':'Открывание без мяча')+'</b><small>'+opening.minute+'′ · '+escapeText(opening.name)+(Number.isSafeInteger(opening.passMinute)?' · получил пас на '+opening.passMinute+'′':'')+'</small></span></button>':'';
  const roleProof=bypassProof|| (report&&rolePass?'<button class="yard-episode quiet" type="button" data-action="openYardRolePass">'+icons.lead+'<span><b>Точный пас с игры</b><small>'+rolePass.minute+'′ · '+escapeText(rolePass.receiver)+'</small></span></button>':'');
  const review=report&&Number.isSafeInteger(lesson?.event)&&Number.isSafeInteger(lesson?.minute)
   ?'<button class="yard-episode quiet" type="button" data-action="openYardReview">'+icons.replay+'<span><b>Разобрать эпизод</b><small>'+lesson.minute+'′ · '+lesson.title+'</small></span></button>':'';
  const netAction=ground?.selected==='move'?'':net?.done?'<p class="yard-net-receipt" role="status">Сетка на месте.'+(net.bond?' Поддержка команды +'+net.bond+'.':'')+'</p>':net&&net.done===false?'<div class="yard-net-choice"><p>Если поможешь с сеткой и откроешь тренировку, ребята придут поддержать вас в первом туре.</p><button class="yard-give-back quiet" type="button" data-action="tieYardNet">'+icons.hold+'Натянуть сетку</button></div>':'';
  const ballReturn=loan==='available'?'<button class="yard-give-back quiet" type="button" data-action="giveBackYardBall">'+icons.replay+'Вернуть мяч соседу</button>':
   loan==='returned-after'?'<p class="yard-net-receipt" role="status">Мяч возвращён соседу после дерби.</p>'+yardReturnReceipt(heroAlias,true):'';
  const figures='<g class="yard-aftermath-team" data-yard-reaction="'+(win?'celebrate':draw?'shake':'support')+'">'+
   player(273,249,'#679fae','yard-aftermath-alex')+player(other,241,mate,'yard-aftermath-friend')+gesture+'</g>'+
   '<g class="yard-aftermath-sofia"><g transform="translate(398 220) scale(1.1)">'+reporter(false)+'</g></g>'+
   '<g transform="translate(308 271)"><circle r="7.6" fill="#fff3cf" stroke="#313c42"/>'+balls+'</g>';
  const artFriend=friend==='ren'||friend==='leo'?friend:null;
  const painted=artFriend&&['court','ready',artFriend,'sofia'].every(key=>practiceArtSource(key));
  const drawing=painted?'<g class="yard-after-legacy">'+figures+'</g>'+
   '<g class="yard-after-illustration yard-anime-sprite" data-yard-after-friend="'+artFriend+'">'+
   '<ellipse cx="226" cy="281" rx="29" ry="5" fill="#211f253e"/><ellipse cx="313" cy="277" rx="23" ry="4" fill="#211f253e"/>'+
   '<ellipse cx="415" cy="279" rx="26" ry="4.5" fill="#211f2549"/>'+
   '<g class="yard-after-hero">'+practiceImage('ready',188,140,76,141)+'</g>'+
   '<g class="yard-after-mate">'+practiceImage(artFriend,282,159,64,118)+'</g>'+
   '<g class="yard-after-interviewer"><g transform="translate(830 0) scale(-1 1)">'+practiceImage('sofia',373,138,84,141)+'</g></g>'+
   '<g transform="translate(267 279)"><ellipse cy="2" rx="8" ry="2.5" fill="#18292a" opacity=".65"/><circle r="7.6" fill="#fff3cf" stroke="#313c42"/>'+balls+'</g></g>':figures;
  const interview=artFriend&&['солнце','жара','ветер'].includes(weather)?practiceArtSource('yard-interview-'+artFriend):'';
  const interviewArt=interview?'<img class="yard-interview-art" data-yard-interview alt="" width="1100" height="619" decoding="async" src="'+interview+'">':'';
  const weatherClass=painted&&Object.hasOwn(yardForecasts,weather)?' data-yard-painted-weather="'+yardForecasts[weather][0]+'"':'';
  const duskArt=painted?'<rect class="yard-after-twilight" width="640" height="352" fill="#211931" opacity=".23"/>':'';
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const upNext=nextDistrict?.rival&&nextDistrict.place?'<p class="yard-district-next"><b>Кубок районов · тур 1</b><span>Против «'+esc(nextDistrict.rival)+'» · '+esc(nextDistrict.place)+'</span></p>':'<p>Перед первым матчем Кубка районов</p>';
  const groundCard=ground?'<section class="yard-ground"><b>Что будет с двором?</b>'+
   (ground.selected?'<p class="yard-net-receipt" role="status" tabindex="-1">'+escapeText(ground.options[ground.selected].note)+
    (ground.options[ground.selected].delta<0?' Силы −'+Math.abs(ground.options[ground.selected].delta)+'.':'')+'</p>':
    '<p><b>София:</b> «Я покажу соседям наш счёт, каким бы он ни был. Можно передать им твои слова? Если нет, договорись сам или сыграйте на другом поле».</p>'+
    (intention?.quote?'<p class="yard-intention-echo">Твои слова из начала истории: «'+escapeText(intention.quote)+'».</p>':'')+'<div class="yard-places">'+
    Object.entries(ground.options).map(([id,x])=>'<button type="button" data-action="yardGround:'+id+'"><span><b>'+escapeText(x.label)+'</b><small class="yard-route-story">'+escapeText(x.note)+(x.delta<0?' Силы −'+Math.abs(x.delta)+'.':' Без потери сил.')+'</small></span></button>').join('')+'</div>')+'</section>':'';
  const exchange=debrief?.exchange;
  const conversation=debrief?.receipt?'<div class="road-choice-receipt" role="status">'+
   (exchange?'<p><b>'+escapeText(exchange.speaker)+'</b> «'+escapeText(exchange.line)+'»</p>':'')+
   '<p>'+escapeText(debrief.receipt)+'</p></div>':
   debrief?.choices?'<details class="form-details yard-conversation"><summary>Поговорить после матча: '+escapeText(debrief.name)+'</summary>'+
   (debrief.opening?'<p>«'+escapeText(debrief.opening)+'»</p>':'')+'<div class="yard-debrief-choices">'+
   Object.entries(debrief.choices).map(([id,o])=>'<button type="button" class="quiet" data-action="yardDebrief:'+id+'"><b>'+escapeText(o.label)+'</b>'+
    (o.line?'<small>«'+escapeText(o.line)+'»</small>':'')+
    (Number.isInteger(o.delta)?'<small>'+o.statLabel+': '+(o.delta?o.before+' → '+o.after:'без изменения')+'</small>':'')+'</button>').join('')+'</div></details>':'';
  const roleResult=roleReview?'<p class="yard-match-chemistry" data-yard-role-result="'+(roleReview.done?'met':'missed')+'"><b>Личная задача: '+escapeText(roleReview.label)+'</b><br>'+
   (roleReview.done?'Выполнена на '+roleReview.minute+'′.':'Не выполнена в этом матче. Путь в Кубок открыт.')+'</p>'+
   (roleReview.done&&Number.isSafeInteger(roleReview.event)?'<button class="yard-episode quiet" type="button" data-action="openYardRoleMoment">'+icons.replay+'<b>Разобрать ход личной задачи</b></button>':''):'';
  const skillCredit=roleReward?'<p class="yard-match-chemistry" data-yard-role-reward><b>'+escapeText(roleReward.label)+
   '</b> · '+(roleReward.after>roleReward.before?roleReward.before+' → '+roleReward.after:'уже 100')+' · за личную задачу в дерби</p>':'';
  const resultTitle='<div class="yard-title"><span>Глава 01 · Финальный свисток</span><h2 id="yard-title">'+(win?'Победа двора':draw?'Ничья':'Двор уступил')+' <span class="yard-final-score">'+score.join(':')+'</span></h2></div>';
  const voice='<p class="yard-aftermath-voice"><b>София</b> «'+callout+'»</p>';
  const picture=art(true,drawing,knot+sky.overlay,true,sky.backdrop+duskArt,!!painted);
  return '<section class="yard-intro yard-aftermath'+(short?' yard-short':'')+'" data-outcome="'+tone+'"'+(interview?' data-interview-layout':'')+' aria-labelledby="yard-title">'+
   (interview?'<header class="yard-interview-result">'+resultTitle+sky.label+'</header>':'')+
   '<div class="yard-window"'+weatherClass+'>'+picture+interviewArt+
   (interview?'':'<div class="yard-scrim"></div>'+sky.label+resultTitle+voice)+
   '<p class="yard-reader">'+name+((painted||interview)?' остаётся рядом, пока София подводит итог.':win?(alias?' даёт пять игроку «'+alias+'».':' даёт Алексу пять.'):draw?(alias?' пожимает руку игроку «'+alias+'».':' пожимает Алексу руку.'):(alias?' кладёт руку на плечо игроку «'+alias+'».':' кладёт руку Алексу на плечо.'))+'</p></div>'+
   '<div class="yard-actions">'+(interview?voice:'')+conversation+roleResult+skillCredit+'<p class="yard-next-goal"><b>Зачем играть дальше?</b> Дерби показало, что двор ещё играет. Чтобы площадка не опустела, выбери, кто поможет собрать следующую встречу: ребята или тренер.</p>'+groundCard+(ground&&!ground.selected?'':upNext+netAction+'<div class="yard-places">'+
   route('open','Открыть тренировки','borrow')+route('trial','Позвать тренера','right')+'</div>')+
   (growth&&Number.isInteger(growth.minute)?'<p class="yard-match-chemistry"><b>Связка с '+escapeText(growth.friend)+' · '+growth.minute+'′</b><br>Точный пас в дерби: '+(growth.after===growth.before?'сыгранность уже '+growth.after+' из 6.':'сыгранность '+growth.before+' → '+growth.after+' из 6. Она сохранится к кубку.')+'</p>':'')+highlight+roleProof+openingProof+review+ballReturn+(report?'<button class="yard-give-back quiet" type="button" data-action="openYardReport">'+icons.hold+'Протокол матча</button>':'')+'</div></section>';
 }
 function handoff(){
  return '<g class="yard-ball-handoff"><g class="yard-neighbor" transform="translate(301 284) scale(-1.54 1.54)">'+player(0,0,'#bc855f','yard-neighbor-offer')+'</g>'+
   '<g class="yard-handoff-orb"><ellipse cy="2" rx="7.5" ry="2" fill="#172922" opacity=".6"/><g class="yard-handoff-spin"><circle r="7.6" fill="#fff3cf" stroke="#3f4d45" stroke-width="1"/>'+balls+'</g></g>'+
   '<g transform="translate(230 313)"><path class="yard-handoff-contact" d="M-9 1l-9 3M8 1l9 3M1-4l5-5" fill="none" stroke="#ffdda0" stroke-width="1.5" stroke-linecap="round"/></g></g>';
 }
 function drill(goals,aim,target,labels,last,invite,short,origin,arrival,ballId,steps,volume=0,friendPreviews=null,introduced=false,resumedShot=null,weather=null,weatherFX=true,alias=null,tactics=null,mastery=null,playedLayout=null,technique=null){
  const sky=yardForecast(weather,weatherFX);
  const borrowed=arrival==='borrow'&&!short&&!last&&!aim&&!invite;
  const ownArrival=(arrival==='repair'||arrival==='buy')&&ballId===arrival&&!short&&!last&&!aim&&!invite;
  const carry=ownArrival?'<g class="yard-owned-carry" transform="translate(224 284)"><g class="yard-owned-carry-beat"><path d="M-11-12q9 1 12 10" fill="none" stroke="#e0a87e" stroke-width="4.5" stroke-linecap="round"/>'+ballFace+'</g></g>':'';
  const pos={left:232,middle:328,right:424};
  const finished=!!invite,lastLane=last&&Object.hasOwn(pos,last.lane)?last.lane:null;
  const drift=[-1,1].includes(tactics?.drift)?tactics.drift:0;
  const predicted=drift&&Object.hasOwn(pos,aim)?Object.keys(pos)[Object.keys(pos).indexOf(aim)+drift]:null;
  const landing=last?.drift&&Object.hasOwn(pos,last.landed)?last.landed:lastLane;
  const hasAim=!finished&&Object.hasOwn(pos,aim);
  const wrongAim=!tactics&&hasAim&&aim!==target;
  const savedLane=!last&&!hasAim&&resumedShot&&Object.hasOwn(pos,resumedShot.lane)?resumedShot.lane:null;
  const savedNote=savedLane?'Последний удар: '+labels[savedLane]+(resumedShot.hit?' · попадание':' · мимо'):'';
  const outcomes={keeper:'Сосед поймал мяч.',barrier:'Мяч упёрся в барьер.',high:'Мяч прошёл над перекладиной.',wide:'Ветер снёс мяч мимо ворот.',goal:'Гол!'};
  const shot=last??resumedShot;
  const tacticalNote=outcomes[shot?.reason]??'';
  const adjustment=!hasAim&&tactics&&tacticalNote?(
   shot.reason==='high'&&tactics.read&&!shot.read?'Вратарь закрыл тот угол. Посмотри, куда он сместился.':
   shot.reason==='wide'?'Низовой удар не сносит ветром.':
   shot.reason==='barrier'?'Барьер можно перебросить верхом.':''):'';
  const laneCover=id=>id===tactics?.keeper?'там вратарь':id===tactics?.barrier?'там барьер':'угол открыт';
  const aimedCoverage=tactics&&hasAim?laneCover(aim):'';
  const windCoverage=tactics&&hasAim&&predicted&&predicted!==aim?' · '+laneCover(predicted):'';
  const routeCue=drift&&hasAim?'Низом: '+labels[aim]+' · Верхом: '+(predicted?labels[predicted]:'мимо ворот'):'';
  const instruction=tactics?(hasAim?'Теперь выбери тип удара':tacticalNote||(tactics.read?'Сосед сместился. Выбери другую линию.':'Прочитай ворота и выбери направление')):finished?'Тренировка завершена':wrongAim?'Это не отмеченная зона':hasAim?'Теперь нажми «Удар»':lastLane&&!last.hit?'Мимо. Попробуй ещё раз':'Нажми на отмеченную зону ворот';
  const cue=tactics?(hasAim?(routeCue?routeCue+windCoverage:'Прицел: '+labels[aim]+' · '+aimedCoverage):adjustment||(shot?.hit?'Следующий удар: вратарь — ':tactics.read?'Сосед переместился: ':'Сосед закрыл ')+labels[tactics.keeper]+' · барьер: '+labels[tactics.barrier]):finished?'Три попадания':hasAim?'Прицел: '+labels[aim]+(wrongAim?' · Цель: '+labels[target]:''):lastLane&&!last.hit?'Удар: '+labels[lastLane]+' · Цель: '+labels[target]:(lastLane?'Попадание! · Следующая цель: ':'Цель: ')+labels[target];
  const firstBallLabels={borrow:'Одолженный мяч',repair:'Починенный мяч',buy:'Купленный мяч'};
  const ballTag=goals===0&&!hasAim&&!lastLane&&!finished&&Object.hasOwn(firstBallLabels,ballId)?
   '<p class="yard-first-ball-tag">'+icons[ballId]+'<span>'+firstBallLabels[ballId]+'</span></p>':'';
  const completed=new Set(Array.isArray(steps)?steps.slice(0,goals).filter(id=>Object.hasOwn(pos,id)):[]);
  const zone=(id,name)=>{
   const coverage=tactics?(id===tactics.keeper?'keeper':id===tactics.barrier?'barrier':'open'):null;
   const mark=coverage?{keeper:['Вратарь','⊘'],barrier:['Барьер','▰'],open:['Свободный угол','◎']}[coverage]:null;
   const targetNow=!tactics&&id===target,done=!tactics&&completed.has(id);
   const desc=mark?', '+mark[0].toLowerCase():done?', цель пройдена':targetNow?', текущая цель':'';
   return '<button type="button" data-action="roadAim:'+id+'" style="--yard-zone:'+100*pos[id]/640+'%" class="yard-zone'+(targetNow?' road-target':'')+(done?' yard-zone-done':'')+'"'+
    (mark?' data-yard-coverage="'+coverage+'" title="'+mark[0]+'"':'')+' aria-label="Целиться: '+name+desc+'" aria-pressed="'+(aim===id)+'"><span aria-hidden="true">'+(mark?mark[1]:done?'✓':'◎')+'</span></button>';
  };
  const previous=last?.reason??null;
  const end=lastLane&&previous==='wide'?[last.drift<0?155:499,226]:lastLane&&previous==='keeper'?[pos[landing],230]:lastLane&&previous==='barrier'?[pos[landing],253]:lastLane&&previous==='high'?[pos[landing],173]:lastLane?(last.hit?[pos[landing],207]:[lastLane==='left'?170:lastLane==='right'?486:328,246]):[230,313];
  const [x,y]=end;
  const windBend=lastLane&&last?.style==='loft'&&[-1,1].includes(last.drift);
  const midX=windBend?Math.round((230+pos[lastLane])/2+(x-pos[lastLane])*.13):null;
  const shadowY=lastLane&&last?.style==='loft'?({high:216,keeper:244,wide:249,goal:220}[previous]??y+7):y+7;
  const netHit=lastLane&&last.hit?' data-yard-hit="'+landing+'"':'';
  const kickContact=lastLane&&!short?'<g transform="translate(230 313)" aria-hidden="true"><g class="yard-kick-contact"><path d="M-8 0q-13 1-21 5m22-2q-7 3-11 7m15-5-6 8" fill="none" stroke="#9e946c" stroke-opacity=".60" stroke-width="1.05" stroke-linecap="round"/><circle cx="-12" cy="4" r="1.5" fill="#a79c71"/><circle cx="-23" cy="7" r="1.1" fill="#a79c71"/></g></g>':'';
  const reaction=lastLane&&!finished&&!short?' data-yard-shot-reaction="'+(last.hit?'nod':'reset')+'"':'';
  const path=hasAim&&!lastLane?(tactics?
   '<path class="yard-aim-guide" aria-hidden="true" d="M230 313 L'+pos[aim]+' 220" stroke="#ffe1a4" stroke-width="2.4" data-yard-ground-preview="'+aim+'" fill="none"/>':
   '<path class="yard-aim-guide" aria-hidden="true" d="M230 306Q'+(Math.round((230+pos[aim])/2))+' 250 '+pos[aim]+' 210" stroke="#ffe1a4" stroke-width="1.6" stroke-dasharray="4 5" fill="none"/>'):'';
  const airLane=drift?predicted:aim;
  const endpoint=airLane?pos[airLane]:drift<0?155:499;
  const arcControl=Math.round((230+pos[aim])/2);
  const draftArc=tactics&&hasAim&&!lastLane?'<g aria-hidden="true" data-yard-loft-preview="'+(airLane??'wide')+'"'+(drift?' data-yard-wind-preview="'+(airLane??'wide')+'"':'')+
   '><path d="M230 313 Q'+arcControl+' 149 '+endpoint+' 220" fill="none" stroke="#b5e9ff" stroke-width="2.1" stroke-dasharray="6 4"/><circle cx="'+endpoint+'" cy="220" r="3" fill="#b5e9ff"/></g>':'';
  const inviteHints={ren:'Короткий пас в ноги',leo:'Пас в свободную зону'};
  const inviteActor=(id,x,y,scale,kit,name)=>'<g class="yard-invite-pick" data-action="roadInvite:'+id+'" transform="translate('+x+' '+y+') scale('+scale+')">'+player(0,0,kit,'yard-invite-'+id,
   '<ellipse class="yard-invite-halo" cx="0" cy="19" rx="16" ry="5" fill="none" stroke="#ffdc8e" stroke-width="1.9"/><text y="33" fill="#fff1d0" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" paint-order="stroke" stroke="#20363b" stroke-width="2">'+name+'</text><rect class="yard-invite-hit" x="-40" y="-38" width="80" height="83" fill="transparent"/>',false,id)+'</g>';
  const readyBall=finished&&lastLane&&last.hit&&!short;
  const choiceArt=invite?'<g class="yard-invite-figures"'+(readyBall?' data-yard-invite-beat="collect-and-run"':'')+'>'+
   inviteActor('ren',437,265,1.22,'#db765d','Рен')+inviteActor('leo',542,261,1.20,'#b9a0dc','Лео')+'</g>':'';
  const friendBenefit=(id,preview)=>!preview?'':'<small class="yard-friend-benefit" id="yard-friend-'+id+'">'+
   preview.changes.map(x=>x.label+(x.delta>0?' +'+x.delta:' · уже '+x.after)).join(', ')+'</small>';
  const choices=invite?'<div class="yard-drill-invites yard-places">'+Object.entries(invite).map(([id,p])=>{
   const plan=friendPreviews?.[id],icon=icons[id==='ren'?'feet':'lead'],portrait=practiceArtSource(id);
   const face=portrait?'<span class="yard-friend-portrait yard-friend-portrait-'+id+'" aria-hidden="true">'+icon+
    '<img src="'+portrait+'" alt="" decoding="async" data-friend-portrait="'+id+'"></span>':icon;
   return '<button type="button" data-action="roadInvite:'+id+'" aria-label="Позвать: '+p.name+'"'+(plan?' aria-describedby="yard-friend-'+id+'"':'')+'>'+face+'<span><b>'+p.name+'</b><small>'+inviteHints[id]+'</small>'+friendBenefit(id,plan)+'</span></button>';
  }).join('')+'</div>':'';
  const validLayout=q=>q&&Object.hasOwn(pos,q.keeper)&&Object.hasOwn(pos,q.barrier);
  const played=lastLane&&!short&&validLayout(playedLayout)?playedLayout:null;
  const current=validLayout(tactics)?tactics:played;
  const transition=(part,kind)=>{
   const before=played?.[part]??(part==='keeper'&&!short&&tactics?.read&&previous==='high'&&!last.read?tactics.open:null);
   const shift=Object.hasOwn(pos,before)?pos[before]-pos[current[part]]:0;
   return shift?' class="'+kind+'" style="--keeper-from:'+shift+'px"':'';
  };
  const blockers=current?'<g class="yard-shot-blockers'+(!tactics?' yard-blockers-finale':'')+'" aria-hidden="true"'+
   (played?' data-yard-shot-keeper="'+played.keeper+'" data-yard-shot-barrier="'+played.barrier+'"':'')+
   '><g data-yard-keeper-lane="'+current.keeper+'" transform="translate('+pos[current.keeper]+' 220)"><g'+transition('keeper','yard-keeper-slide')+'><g'+
   (played&&previous==='keeper'?' class="yard-keeper-catch"':'')+'>'+player(0,0,'#e0a448','yard-training-keeper','',false,'neighbour')+
   '</g></g></g><g data-yard-barrier-lane="'+current.barrier+'" transform="translate('+pos[current.barrier]+' 250)"><g'+transition('barrier','yard-barrier-slide')+
   '><rect x="-25" y="-19" width="50" height="17" rx="3" fill="#d79459" stroke="#332d26" stroke-width="2"/><path d="m-21 -3 11-14m4 14 11-14m4 14 11-14" stroke="#ffdeb0" stroke-width="3"/></g></g></g>':'';
  const aimPick=([lane,title],i)=>{
   const coverage=lane===tactics?.keeper?['keeper','вратарь','⊘']:lane===tactics?.barrier?['barrier','барьер','▰']:['open','свободный угол','◎'];
   return '<button type="button" class="yard-aim-pick" aria-keyshortcuts="'+(i+1)+'" data-action="roadAim:'+lane+
    '" data-yard-aim-cover="'+coverage[0]+'" aria-label="'+title+' · '+coverage[1]+'" title="'+coverage[1]+'"><span class="yard-aim-cover" aria-hidden="true">'+coverage[2]+'</span>'+
    title+' <kbd aria-hidden="true">'+(i+1)+'</kbd></button>';
  };
  const shotPlace=lane=>lane===null?'Мимо ворот':lane===tactics?.keeper?'К вратарю':lane===tactics?.barrier?'К барьеру':labels[lane];
  const aimPlace=hasAim?shotPlace(aim):'';
  const airPlace=hasAim?(!airLane?'Мимо ворот':airLane===tactics?.keeper?'К вратарю':labels[airLane]):'';
  const styleButton=(style,title,destination)=>{
   const loft=style==='loft',lane=loft?airLane:aim;
   return '<button type="button" class="yard-kick" data-action="roadKick:'+style+'"><span class="yard-trajectory-mark'+(loft?' yard-trajectory-loft':'')+'" aria-hidden="true"></span>'+
    '<span class="yard-shot-button-copy"><b>'+title+'</b><small data-shot-landing="'+(lane??'wide')+'">'+escapeText(destination)+'</small></span></button>';
  };
  const control=!tactics?'':hasAim?'<div class="yard-shot-types" role="group" aria-label="Тип удара">'+styleButton('ground','Низом',aimPlace)+styleButton('loft','Верхом',airPlace)+'<button type="button" class="yard-aim-back" aria-keyshortcuts="Escape" data-action="roadAimBack" aria-label="Выбрать другой угол" title="Выбрать другой угол">'+svg('<path d="M10 7 5 12l5 5M5 12h14"/>')+'</button></div>':'<div class="yard-aim-choices" role="group" aria-label="Куда бить" tabindex="-1" aria-describedby="yard-drill-feedback">'+[['left','Влево'],['middle','По центру'],['right','Вправо']].map(aimPick).join('')+'</div>';
  const skillChoice=mastery?.done?'<p class="solo-mastery"><span role="status" tabindex="-1">'+escapeText(mastery.done.label)+' '+mastery.done.before+' → '+mastery.done.after+'</span></p>':
   mastery?.choices?'<div class="solo-mastery"><p>Ты забил низом и верхом. Что закрепить?</p><div class="row">'+Object.entries(mastery.choices).map(([id,q])=>
     '<button type="button" class="quiet" data-action="soloMastery:'+id+'">'+escapeText(q.label)+' +'+(q.after-q.before)+'</button>').join('')+'</div></div>':'';
  const objective=finished?'Выбери друга: вместе отработаете передачи для дерби.':'Забей трижды, чтобы позвать друга.';
  const techniques=!finished&&tactics&&technique?.reachable?'<p class="yard-technique-progress"><b>Дополнительно: +1 к удару или контролю</b><span>'+
   [['ground','Гол низом'],['loft','Гол верхом']].map(([id,label])=>label+': '+(technique.styles.includes(id)?'есть':'ещё нет')).join(' · ')+'</span></p>':'';
  const rules=!finished&&tactics?'<details class="yard-drill-help"><summary>Как бить</summary><p>Низом бей в свободный угол, верхом перебрасывай барьер. Не бей во вратаря. Если забьёшь обоими способами, сможешь улучшить удар или контроль мяча.'+
   (drift?' Ветер сносит верховой удар '+(drift>0?'вправо':'влево')+'; низовой не сносит.':'')+'</p></details>':'';
  return '<section class="yard-intro yard-drill'+(borrowed?' yard-ball-arrived':'')+(ownArrival?' yard-own-ball-arrived':'')+(finished?' yard-invitation':'')+(!finished&&lastLane&&!short?' yard-reset-ball':'')+(finished&&lastLane&&last.hit?' yard-invitation-arrival':'')+(short?' yard-short':'')+'" aria-labelledby="yard-title"><div class="yard-window"'+ballLook(ballId)+' data-shot="'+(lastLane?(last.hit?'hit':'miss'):'ready')+'"'+(['ground','loft'].includes(last?.style)?' data-shot-style="'+last.style+'"':'')+' style="--yard-end-x:'+x+'px;--yard-end-y:'+y+'px;--yard-shadow-y:'+shadowY+'px'+(midX===null?'':';--yard-shot-mid-x:'+midX+'px')+'"'+reaction+netHit+'>'+art(true,'',sky.overlay+(borrowed?handoff():choiceArt+carry)+blockers+path+draftArc+kickContact,false,sky.backdrop,true)+'<div class="yard-scrim"></div>'+
   '<div class="yard-title"><span>Глава 01 · Тренировка во дворе</span><h2 id="yard-title">'+(finished?'Кого позвать?':'Три гола до темноты')+'</h2>'+ballTag+'</div>'+
   (finished?'':'<button class="yard-drill-audio" type="button" data-action="yardEffects" aria-label="Звуки игры" aria-pressed="'+(volume>0)+'" title="'+(volume>0?'Выключить звуки игры':'Включить звуки игры')+'">'+svg('<path d="M4 9v6h4l5 4V5L8 9z"/>'
    +(volume>0?'<path d="M17 9q4 3 0 6m2-9q6 6 0 12"/>':'<path d="m17 10 4 4m0-4-4 4"/>'))+'</button>')+
   (borrowed?'<p class="yard-handoff-line" aria-hidden="true"><b>Сосед:</b> «'+(alias?escapeText(alias)+', вот мяч.':introduced?'Алекс, вот мяч.':'Вот мяч.')+' Попробуй попасть в левый угол».</p>':'')+
   (finished?'':'<div class="yard-goal-hotspots"'+(tactics?' data-has-aim-dock':'')+' role="group" aria-label="Зоны ворот">'+Object.entries(labels).map(([id,name])=>zone(id,name)).join('')+'</div>')+'</div>'+
   '<div class="yard-drill-bar"><div class="yard-drill-progress"><p class="yard-training-goal" id="yard-training-goal">'+objective+'</p><b aria-label="Попадания: '+goals+' из 3">'+goals+'/3</b></div>'+
   '<div class="yard-drill-controls">'+control+(finished||tactics?'':'<button type="button" data-action="roadKick" class="yard-kick"'+(!aim?' disabled hidden':'')+'>'+icons.shot+'<span>Удар</span></button>')+'</div>'+
   '<div class="yard-drill-feedback"><p role="status" class="yard-drill-cue" id="yard-drill-feedback"><strong>'+instruction+'</strong><small>'+cue+(savedNote?' · '+savedNote:'')+'</small></p>'+
   (!short&&!finished&&!hasAim&&(lastLane||(tactics&&savedLane&&resumedShot?.style))?'<button class="yard-drill-replay" type="button" data-action="replayYardShot" aria-label="Повторить анимацию последнего удара" title="Повторить анимацию удара">'+icons.replay+'</button>':'')+'</div>'+techniques+rules+'</div>'+
   (finished?'<div class="yard-drill-next">'+skillChoice+choices+'</div>':'')+
   '<p class="yard-reader">'+origin+(borrowed?(alias?' Ты подходишь, сосед подкатывает тебе мяч.':' Алекс подбегает, сосед подкатывает ему мяч.'):ownArrival?(alias?' Ты ставишь мяч перед воротами.':' Алекс ставит свой мяч перед воротами.'):readyBall?' Рен подбирает откатившийся мяч, а Лео выбегает на свободное место.':'')+(finished?' Теперь выбери товарища.':tactics?' Сравни расположение вратаря и барьера, затем выбери направление и тип удара.':' Выбери зону цели и нажми «Удар».')+'</p></section>';
 }
 const pairXY=([x,y])=>[Math.round(133+x*3.95),Math.round(168+y*1.48)];
 const pairGroundXY=point=>{const [x,y]=pairXY(point);return [x,y+18];};
 function pairBodyAtlas(key){
  const src=practiceArtSource(key);if(!src)return '';
  return [0,1,2].map(i=>'<svg class="pair-athlete-cel" data-pair-cel="'+i+'" x="-37" y="-52" width="74" height="77" viewBox="'+(i*256)+' 0 256 260" overflow="hidden" preserveAspectRatio="xMidYMax meet">'+
   '<image href="'+src+'" data-yard-anime-image="'+key+'" x="0" y="0" width="768" height="260" preserveAspectRatio="none"/></svg>').join('');
 }
 function pair(q,lesson,friend,extra,motion,feedback,short,ballId,savedPass=null,weather=null,weatherFX=true,alias=null,routesOpen=false){
  const sky=yardForecast(weather,weatherFX);
  const [ax,ay]=pairXY(q.our),[fx,fy]=pairXY(q.friend),[ox,oy]=pairGroundXY(q.open),[bx,by]=pairGroundXY(q.ball);
  const [px,py]=motion?.from?pairGroundXY(motion.from):[bx,by],caption=friend.name.split(' ')[0];
  const style=motion?.from?(['feet','lead','return'].includes(motion.style)?motion.style:'return'):'';
  const [fx0,fy0]=motion?.friendFrom?pairXY(motion.friendFrom):[fx,fy];
  const [ax0,ay0]=motion?.alexFrom?pairXY(motion.alexFrom):[ax,ay];
  const check=style==='feet'?(ax>fx?-16:16):0;
  const help=lesson===0&&['friend','together'].includes(motion?.help)?motion.help:'';
  const aid=help==='together'?'gate':help?(friend.player==='P10'?'pump':'cones'):'';
  const oneCone='<path d="M-7 9 0-10 7 9Z" fill="#e99760" stroke="#674338" stroke-width="1.25"/><path d="M-4 3H4" stroke="#fff1d2" stroke-width="2"/>';
  const equipment=aid==='pump'?'<ellipse cx="22" cy="12" rx="8" ry="2.5" opacity=".42" fill="#16292a"/><path d="M-9 10H9M-4 9v-15h8V9m0-4q12-3 15 1" fill="none" stroke="#f3c28c" stroke-width="2.6" stroke-linecap="round"/>'+
   '<g class="yard-help-pump-handle"><path d="M0-6v-8m-7 0H7" stroke="#ffe0a6" stroke-width="2.4" stroke-linecap="round"/></g>'+
   '<g transform="translate(22 5)"><g class="yard-help-pump-ball">'+ballFace+'</g></g>':
   aid==='cones'?'<g transform="translate(-18 0)"><g class="yard-help-cone yard-help-cone-near">'+oneCone+'</g></g><g transform="translate(22 2)"><g class="yard-help-cone yard-help-cone-far">'+oneCone+'</g></g>':
   aid==='gate'?'<g class="yard-help-gate" fill="none" stroke="#e8d7a7" stroke-width="2.8" stroke-linecap="round"><path class="yard-help-post yard-help-post-near" d="M-25 12v-21"/><path class="yard-help-post yard-help-post-far" d="M25 12v-21"/><path class="yard-help-gate-bar" d="M-25-9h50m-45 5v16m40-16v16"/></g>':'';
  const aidArt=aid?'<g transform="translate('+Math.round((ax+fx)/2)+' '+(Math.max(ay,fy)+12)+')"><g class="yard-help-equipment">'+equipment+'</g></g>':'';

  const labelAtFeet=name=>'<text class="yard-pair-name" x="0" y="37" fill="#fff1d0" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="750" paint-order="stroke" stroke="#20363b" stroke-width="2.5">'+name+'</text>';
  const initialRun=friend.player==='P06'&&lesson===0&&q.answer==='lead';
  const leoAtlas=initialRun||friend.player==='P06'&&style==='lead'?pairBodyAtlas('leo-derby-atlas'):'';
  const faceLeft=initialRun?ox<fx:style==='lead'&&friend.player==='P06'?fx<fx0:false;
  const pose=(x,y,x0,y0,kit,cls,name,illustration,left=false,atlas='')=>'<g data-pair-face="'+(left?'left':'right')+'" style="--yard-run-x:'+(x0-x)+'px;--yard-run-y:'+(y0-y)+'px">'+player(x,y,kit,cls,labelAtFeet(name),false,illustration,'',atlas)+'</g>';
  const token='<g transform="translate('+bx+' '+by+')"><g class="yard-pair-ball" style="--yard-from-x:'+(px-bx)+'px;--yard-from-y:'+(py-by)+'px"><ellipse cy="6" rx="7" ry="2" fill="#172720" opacity=".5"/>'+ballFace+'</g></g>';
  const cone=[339,238],atFeet=[ax,ay+18];
  const map={feet:[fx,fy+18],lead:q.leadTarget?pairGroundXY(q.leadTarget):[ox,oy],left:[ax-73,ay+5],right:[ax+73,ay+5],centre:cone,shot:[ox,oy],layoff:[fx,fy+18],hold:[bx,by+21]};
  const points=q.choices.filter(([id])=>Object.hasOwn(map,id)).map(([id])=>({
   id,xy:['right','left'].includes(id)&&id===q.answer?[ox,oy]:map[id]
  }));
  const replay=style&&!short?'<button class="yard-pair-replay" type="button" data-action="replayYardPair" aria-label="Повторить анимацию передачи" title="Показать передачу ещё раз">'+icons.replay+'<span>Повтор</span></button>':'';
  const failed=typeof feedback==='string'&&q.choices.some(([id])=>id===feedback)?feedback:null;
  const failedPoint=failed&&points.find(p=>p.id===failed)?.xy;
  const missTravel=failed==='lead'&&q.leadTarget?1:.62;
  const failedPath=failedPoint&&!short&&(failed==='feet'||failed==='lead')?'<g transform="translate('+bx+' '+by+')" aria-hidden="true"><g class="yard-pair-error-ball" style="--yard-miss-x:'+(Math.round((failedPoint[0]-bx)*missTravel))+'px;--yard-miss-y:'+(Math.round((failedPoint[1]-by)*missTravel))+'px">'+ballFace+'</g></g>':'';
  const missHint=failed==='feet'?'Лео уже бежит: пас в ноги отстаёт. Попробуй отдать на ход.':
   failed==='lead'?'Товарищ ждёт мяч на месте. Попробуй короткий пас в ноги.':
   failed==='hold'?'Удержание не завершает связку. Пробей сам или отдай под удар.':
   failed==='centre'||failed==='left'||failed==='right'?'Конус закрывает путь к мячу. Откройся с другой стороны.':
   'Посмотри на поле и попробуй другой ход.';
  const receipt=style||savedPass;
  const result=feedback?'Не вышло. '+missHint:receipt==='feet'?caption+' остановил мяч.':receipt==='lead'?caption+' встретил мяч в свободной зоне.':receipt==='return'?'Обратный пас дошёл.':'';
  const feedbackBox=result?'<p role="status" class="yard-pair-result" data-pair-result="'+(feedback?'retry':'success')+'">'+result+'</p>':'';

  const guide=points.map(({id,xy:[x,y]},i)=>{
   const start=['right','left','centre'].includes(id)?[ax,ay+18]:[bx,by];
   const nearest=Math.min(...points.filter(p=>p.id!==id).map(p=>Math.hypot(p.xy[0]-x,p.xy[1]-y)));
   const hitRadius=Math.max(0,Math.min(41,Math.floor(nearest/2)-2));
   const hit=hitRadius>=12?'<circle class="yard-pair-hit" cx="'+x+'" cy="'+y+'" r="'+hitRadius+'" fill="transparent"/>':'';
   return '<g class="yard-pair-guide" data-pair-guide="'+(i+1)+'"'+(id===failed?' data-pair-missed="true"':'')+(hit?' data-action="roadPair:'+id+'"':'')+'><path d="M'+start.join(' ')+'L'+x+' '+y+'" fill="none" stroke="#ffecaf" stroke-width="2" stroke-dasharray="4 4"/><circle cx="'+x+'" cy="'+y+'" r="9" fill="#254b46" stroke="#e8ffc9" stroke-width="1.5"/><text x="'+x+'" y="'+(y+3)+'" text-anchor="middle" font-size="9" font-family="system-ui,sans-serif" font-weight="800" fill="#fff9dd">'+(i+1)+'</text>'+hit+'</g>';
  }).join('');
  const correctPreview=lesson<2?'<g class="yard-pair-answer" aria-hidden="true"><path d="M'+(lesson===1?ax:bx)+' '+(lesson===1?ay+18:by)+'L'+ox+' '+oy+'" stroke="#ffe6a2" stroke-width="1.5" stroke-dasharray="3 6" opacity=".74"/><circle class="yard-pair-target" cx="'+ox+'" cy="'+oy+'" r="11"/></g>':'';
  const blockedRun=lesson===1&&failed==='centre'&&!short;
  const stumble=blockedRun?' data-pair-blocked-run style="--blocked-run-x:'+Math.round((cone[0]-atFeet[0])*.78)+'px;--blocked-run-y:'+Math.round((cone[1]-atFeet[1])*.78)+'px"':'';
  const heroArt=pose(ax,ay,ax0,ay0,'#679fae','yard-partner-alex',escapeText(alias||'Алекс'),'hero',blockedRun?cone[0]<ax:fx<ax);
  const decor='<g class="yard-pair-overlay">'+correctPreview+'<path d="m'+(cone[0]-8)+' '+cone[1]+' 8-16 8 16Z" fill="#ef9d63" stroke="#594439"/>'+
   (stumble?'<g'+stumble+'>'+heroArt+'</g>':heroArt)+pose(fx,fy,fx0+check,fy0,friend.player==='P10'?'#db765d':'#b9a0dc','yard-partner-friend',caption,friend.player==='P10'?'ren':'leo',faceLeft,leoAtlas)+token+aidArt+guide+failedPath+'</g>';
  const prompt=lesson===0?(friend.player==='P10'?caption+' ждёт пас на месте.':'Лео разгоняется мимо конуса.'):
   lesson===1?'Мяч у товарища. Найди место для обратного паса.':'Мяч вернулся. Реши, кто пробьёт.';
  const compact={hold:'Удержать',shot:'Пробить самому',layoff:'Отдать под удар'};
  const effect={shot:'Твоя уверенность',layoff:'Доверие товарища'};
  const preview=lesson===2?q.finishForecast:null;
  const bonus=id=>{const meter=preview?.[id];return effect[id]+(meter?(meter.delta?' +'+meter.delta:' · максимум'):'');};
  const link=preview?'<p class="yard-pair-team-effect">Любое завершение: сыгранность '+(preview.to>preview.from?preview.from+' → '+preview.to+' из 6':'уже 6 из 6')+'.</p>':'';

  return '<section class="yard-intro yard-pair'+(short?' yard-short':'')+'" data-pair-scene="'+(['P10','P06'].includes(friend.player)?friend.player:'pair')+'-'+lesson+'" aria-labelledby="yard-title"><div class="yard-window"'+ballLook(ballId)+' data-pair-action="'+(motion?.arrival?'arrival':motion?.from?'pass':aid?'help':'ready')+'" data-pair-style="'+style+'"'+(lesson===0?' data-pair-intent="'+(initialRun?'run':'wait')+'"':'')+(aid?' data-pair-help="'+aid+'"':'')+(failedPath?' data-pair-miss-motion="1"':'')+'>'+art(true,decor,sky.overlay,false,sky.backdrop,true)+
   '<div class="yard-scrim"></div><div class="yard-title"><span>Двор · '+caption+' · '+(lesson+1)+'/3</span><h2 id="yard-title" tabindex="-1">'+q.title+'</h2></div></div>'+
   '<div class="yard-pair-controls"><p class="yard-pair-next"><strong>Связка для первого дерби · '+(lesson+1)+' из 3.</strong> '+prompt+'</p>'+
   '<div class="yard-places yard-pair-options" role="group" aria-label="Выбери ход" data-choice-count="'+q.choices.length+'">'+q.choices.map(([id,name],i)=>
    '<button type="button" data-action="roadPair:'+id+'" data-pair-cue="'+(i+1)+'" aria-keyshortcuts="'+(i+1)+'" title="Клавиша '+(i+1)+' — выделить, Enter — выполнить"><small class="yard-pair-cue" aria-hidden="true">'+(i+1)+'</small><span><b>'+((lesson===2&&compact[id])||name)+'</b>'+
    (lesson===2&&effect[id]?'<small class="yard-pair-effect">'+bonus(id)+'</small>':'')+'</span></button>').join('')+'</div>'+link+
   '<div class="yard-pair-feedback">'+feedbackBox+replay+'</div><div class="yard-pair-inspect">'+
   '<details class="yard-pair-routes"'+(routesOpen?' open':'')+'><summary>Линии на поле</summary><p>Номера у линий совпадают с номерами кнопок. Показ линий не выполняет ход.</p></details>'+
   '<details class="yard-pair-hint"><summary>Подсказка</summary><p>'+q.text+'</p></details></div>'+extra+'</div></section>';
 }
 function loanGear(gear,coins){
  if(!gear||gear.selected)return '';
  return '<section class="yard-intro yard-lineup" aria-labelledby="yard-title"><div class="yard-actions"><header><small>Поздний слот · после 2×2</small><h2 id="yard-title" tabindex="-1">Мяч нужно вернуть</h2></header>'+
   '<p>Сосед забирает свой мяч до начала дерби. Выбери замену. Кошелёк: '+coins+' монет.</p><div class="yard-places">'+
   Object.entries(gear.options).map(([id,x])=>'<button type="button" data-action="yardLoanGear:'+id+'"'+(x.available?'':' disabled')+
    '><span><b>'+escapeText(x.label)+' · '+(x.cost?x.cost+' монет':'бесплатно')+'</b><small class="yard-route-story">'+escapeText(x.note)+'</small></span></button>').join('')+'</div></div></section>';
 }
 function duo(friend,hero,result,plan,weather,effects,preview=false,intention=null,choices=[],shape=null,ball=null,energy=null,openingRead=null){
  const sky=yardForecast(weather,effects),title=result?'Кому досталось поле?':'Матч за время на поле';
  const our=escapeText(hero||'Алекс'),mate=escapeText(friend);
  const players=player(178,250,'#679fae','yard-duo-hero','',false,'ready')+player(252,257,'#db765d','yard-duo-mate','',false,friend.startsWith('Лео')?'leo':'ren')+
   player(402,247,'#e38a6c','yard-duo-rival','',false,'rival-a')+player(470,258,'#bc6970','yard-duo-rival','',false,'rival-b');
  const outcome=result?.kind==='win'?'Марк оставил вам удобное время. Кай и Дан готовы обсудить участие.':
   result?.kind==='draw'?'Марк предлагает разделить время. Можно сыграть на общей коробке с Каем или уступить раннюю смену и позвать Дана на запасную площадку.':
   'Марк забрал удобное время. Дан и Никита могут сыграть позже на запасной площадке.';
  const talk=!result&&intention?'<p class="yard-route-story" data-duo-intention><b>'+mate+':</b> '+escapeText(intention.line)+
   ' <small>'+escapeText(intention.name)+' · до +5: '+escapeText(intention.label)+' на старте.</small><br><b>Твоя цель:</b> '+escapeText(intention.objective)+' Не влияет на допуск к дерби.</p>':'';
  const position=shape?.options[shape.key];
  const pct=x=>Number.isSafeInteger(x)&&x>=0&&x<=100?x+'%':'нет линии';
  const firstMove=!result&&position&&openingRead?'<p class="duo-opening-read" role="status"><b>Если начинаешь с мячом:</b> Пас в ноги '+pct(openingRead.feet)+' · пас на ход '+pct(openingRead.lead)+'. <small>Шансы только для начальной позиции.</small></p>':'';
  const positions=!result&&position?'<section class="duo-shape" aria-label="Стартовая расстановка 2 на 2"><div><b>Где начнёт '+escapeText(mate.split(' ')[0])+'?</b>'+
   '<p role="status">'+escapeText(position.note)+'</p><div class="duo-shape-options">'+Object.entries(shape.options).map(([id,x])=>
    '<button type="button" class="quiet" data-action="yardDuoShape:'+id+'" aria-pressed="'+(id===shape.key)+'">'+escapeText(x.label)+'</button>').join('')+'</div></div>'+
   '<svg viewBox="0 0 105 68" role="img" aria-label="Позиции героя и товарища"><rect x="1" y="1" width="103" height="66" rx="3"/><path d="M52.5 2v64M3 19h12v30H3m99-30H90v30h12"/>'+
    '<circle cx="'+(Number.isFinite(openingRead?.hero?.x)?openingRead.hero.x:48)+'" cy="'+(Number.isFinite(openingRead?.hero?.y)?openingRead.hero.y:34)+'" r="4" class="duo-shape-hero"/><circle cx="'+position.x+'" cy="'+position.y+'" r="4" class="duo-shape-friend"/></svg></section>':'';
  const gear=!result&&ball?'<p class="yard-route-story" data-duo-ball><b>'+escapeText(ball.name)+'</b> · '+
   (ball.roll>1?'пас на ход катится дальше':ball.roll<1?'пас на ход останавливается раньше':'обычный накат мяча')+'. Пас в ноги не меняется.</p>':'';
  const work=result?.kind==='draw'?choices.find(x=>x.id==='restore'):null;
  const workButton=work?'<button data-action="yardDuoPlan:restore" type="button"'+(Number.isFinite(energy)&&energy>=work.energyCost?'':' disabled')+'><span><b>'+escapeText(work.label)+'</b><small class="yard-friend-benefit">−'+work.energyCost+' энергии героя · выбор: Кай или Дан'+(Number.isFinite(energy)&&energy<work.energyCost?' · не хватает энергии':'')+'</small></span></button>':'';
  const next=result?'<p role="status"><strong>'+result.score.join(' : ')+'</strong> · '+outcome+'</p><div class="yard-places"><button data-action="yardDuoPlan" type="button">'+escapeText(plan.label)+'</button>'+
   (result.kind==='draw'&&choices.some(x=>x.id==='late')?'<button data-action="yardDuoPlan:late" type="button">'+escapeText(choices.find(x=>x.id==='late').label)+'</button>':'')+
   workButton+(result.canRematch?'<button data-action="yardDuoMatch:rematch" type="button">Один реванш</button>':'')+'</div>':
   '<p><b>Шесть ходов за время на поле.</b> Победитель первым собирает команду. При ничьей делите время; при поражении играете позже или берёте один реванш.</p><div class="yard-places"><button data-action="yardDuoMatch" type="button">'+icons.shot+'<b>Играть 2×2</b></button></div>';
  return '<section class="yard-intro yard-kickoff yard-duo-brief" aria-labelledby="yard-title"><div class="yard-window">'+art(true,players,sky.overlay,false,sky.backdrop,true)+
   '<div class="yard-scrim"></div><div class="yard-title"><span>Глава 01 · '+our+' и '+mate+'</span><h2 id="yard-title" tabindex="-1">'+title+'</h2></div>'+sky.label+'</div>'+
   '<div class="yard-actions yard-derby-actions">'+(preview?'<p class="muted">Пробный матч. Результат изменит этот сценарий, но не твою карьеру.</p>':'')+talk+gear+positions+firstMove+next+'</div></section>';
 }
 function lineup(step,title,ask,list,friend,finish,note,short,chosen,arrival,loan,returned,captain,captainArrival,pairReceipt=null,recruitPreview=null,alias=null,roleStakes=null,canReplayFinish=false,meetCard='',courtWork=null){
  const [a,b]=pairXY(finish?.from??[48,68]),[f,g]=pairXY(finish?.friend??[66,60]);
  const [x,y]=finish?pairXY(finish.goal):[a+19,b+19];
  const label=friend?.name?.split(' ')[0]??'Товарищ';
  const recruit=chosen==='kai'?{x:325,y:207,kit:'#e9b655',label:'Кай',props:'<path d="M-21-1h7v7h-7zM14-1h7v7h-7z" fill="#f9edc8" stroke="#4f4230" stroke-width="1.4"/>'}
   :chosen==='dan'?{x:235,y:252,kit:'#81b882',label:'Дан',props:''}:null;
  const entering=!!(recruit&&chosen===arrival&&step==='captain');
  const normalCaptain=step==='role'&&(captain==='ren'||(recruit&&captain===chosen))?captain:'';
  const captainAnim=!!(normalCaptain&&normalCaptain===captainArrival&&!short&&!returned);
  const armband=id=>id===normalCaptain?'<g data-yard-captain="'+id+'" aria-hidden="true"><path class="yard-captain-band" d="m7-5 4 2-1.5 3-4-2Z" fill="#ffdf85" stroke="#6b492d" stroke-width="1"/></g>':'';
  const renHere=friend?.player==='P10';
  const renCaptain=normalCaptain==='ren'&&!renHere?
   player(476,251,'#db765d','yard-ren-captain',armband('ren')+'<text x="0" y="35" fill="#fff1d0" text-anchor="middle" font-size="13" font-weight="750" paint-order="stroke" stroke="#20363b" stroke-width="2.5">Рен</text>',false,'ren'):'';
  const captainNames={kai:'Кай Шторм',dan:'Дан Рок',ren:'Рен Солнце'};
  const recruitPitch=(id,x,y,kit,label)=>{
   if(step!=='recruit'||!Object.hasOwn(list,id))return '';
   const badge=id==='kai'?'<path d="M-12 2h5v6h-5zm19 0h5v6H7z" fill="#fff0ca" stroke="#343d39"/>':'<path d="M0-7l6 2v5c0 3-3 5-6 6-3-1-6-3-6-6v-5z" fill="#b5e6a8" stroke="#344751"/>';
   return '<g transform="translate('+x+' '+y+')" data-recruit-preview="'+id+'" data-action="yardSetup:recruit:'+id+'"><g class="yard-recruit-scout">'+player(0,0,kit,'yard-recruit-candidate','<g class="yard-legacy-role-art">'+badge+'</g>'+
    '<text y="33" text-anchor="middle" fill="#fff1cf" paint-order="stroke" stroke="#25393c" stroke-width="2.6" font-size="15" font-weight="800">'+label+'</text><rect class="yard-candidate-hit" x="-37" y="-34" width="74" height="76" rx="8" fill="transparent"/>',false,id)+'</g></g>';
  };
  const prospects=recruitPitch('dan',91,251,'#81b882','Дан')+recruitPitch('kai',555,242,'#e9b655','Кай');
  const shortRecruit=id=>id==='kai'?'Ворота: Кай · Защита: Саша':'Защита: Дан · Ворота: Никита';
  const ratings=id=>{const r=recruitPreview?.[id];return r&&[r.save,r.tackle].every(v=>Number.isFinite(v)&&v>=0&&v<=100)?
   '<small class="yard-recruit-ratings">Сейв '+r.save+' · отбор '+r.tackle+' <span>из 100</span></small>':'';};
  const recruitIcon=id=>{
   const data=window.RisingRosterPortraits?.[id],src=typeof data==='string'&&/^data:image\/webp;base64,[A-Za-z0-9+/=]{400,6000}$/.test(data)?data:practiceArtSource(id);
   return src?'<span class="yard-friend-portrait yard-recruit-portrait" aria-hidden="true">'+icons.borrow+'<img src="'+src+'" alt="" width="80" height="84" data-recruit-portrait="'+id+'"></span>':icons.borrow;
  };
  const captainHint={kai:'Вратарь',dan:'Защитник',ren:'Нападающий'};
  const who=escapeText(alias||'Алекс');
  const roleHint={forward:who+' впереди · Тео в центре',midfield:who+' в центре · Тео впереди'};
  const roleStakeText=id=>{
   const q=roleStakes?.[id];if(!q)return '';
   const task=id==='forward'?'Гол с игры':'Точный пас с игры';
   return '<small class="yard-role-stake">'+task+' · '+escapeText(q.label)+' '+(q.after>q.before?q.before+' → '+q.after:'уже 100')+'</small>';
  };
  const rolePanel=step==='role'?'<g class="yard-role-map">'+Object.entries(yardKickoffSlots).map(([id,[sx,sy]])=>
   Object.hasOwn(list,id)?'<g data-yard-role-target="'+id+'" data-action="yardSetup:role:'+id+'" transform="translate('+sx+' '+sy+')"><circle r="12"/><path d="M-3 0h6m-3-3v6"/><text y="-17" text-anchor="middle">'+(id==='forward'?'Атака':'Центр')+'</text><circle class="yard-candidate-hit" r="31" fill="transparent" stroke="none"/></g>':'').join('')+'</g>':'';

  const entrant=recruit?'<g transform="translate('+recruit.x+' '+recruit.y+')" data-yard-recruit="'+chosen+'" data-yard-recruit-entry="'+(entering?'arrive':'still')+'"><g class="yard-recruit-motion">'+player(0,0,recruit.kit,'yard-recruit-athlete',armband(chosen),false,chosen)+'<g class="yard-legacy-role-art">'+recruit.props+'</g>'+
   '<text y="'+(chosen==='kai'?-30:37)+'" fill="#fff1d0" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="750" font-size="13" paint-order="stroke" stroke="#20363b" stroke-width="2.5">'+recruit.label+'</text></g></g>':'';
  const returnedScene=loan==='returned'&&returned===true;
  const neighbor=returnedScene?'<g class="yard-return-neighbor">'+player(450,248,'#bc855f','yard-return-neighbor-body','',false,'neighbour')+'</g>':'';
  const bx=returnedScene?437:x,by=returnedScene?265:y;
  const goalFx=finish&&!returnedScene?'<g class="yard-lineup-goal-fx" transform="translate('+bx+' '+by+')" data-yard-finish-net="'+(bx<328?'left':'right')+'"><path d="M-14 1l-9 2m37-2 9 2M0-6v-9" fill="none" stroke="#ffd584" stroke-width="2" stroke-linecap="round"/><ellipse rx="13" ry="7" fill="none" stroke="#fff1b4" stroke-width="1.4"/></g>':'';
  const ground=finish&&!returnedScene?'<g transform="translate('+bx+' '+(by+8)+')"><ellipse class="yard-lineup-ground" rx="7" ry="2" fill="#10191c" opacity=".62" style="--yard-from-x:'+(a-bx)+'px;--yard-from-ground-y:'+(b+19-(by+8))+'px;--yard-friend-x:'+(f-bx)+'px;--yard-friend-ground-y:'+(g+19-(by+8))+'px"/></g>':'';
  const layoff=finish?.layoff===true&&!returnedScene;
  const replayFinish=step==='recruit'&&canReplayFinish&&!short?'<button type="button" class="yard-pair-replay" data-action="replayYardFinish">'+icons.replay+'<span>Повторить связку</span></button>':'';

  const figures=prospects+entrant+neighbor+renCaptain+player(a,b,'#679fae','yard-lineup-alex','',false,'hero')+player(f,g,renHere?'#db765d':'#b9a0dc','yard-lineup-friend',renHere?armband('ren'):'',false,renHere?'ren':'leo')+goalFx+ground+
   '<g transform="translate('+bx+' '+by+')"><g class="yard-lineup-ball" style="--yard-from-x:'+(a-bx)+'px;--yard-from-y:'+(b+19-by)+'px;--yard-friend-x:'+(f-bx)+'px;--yard-friend-y:'+(g+19-by)+'px"><circle r="7.6" fill="#fff3cf" stroke="#3f4d45"/>'+balls+'</g></g>'+
   '<g fill="#fff1d0" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="750" font-size="13" paint-order="stroke" stroke="#20363b" stroke-width="2.5"><text x="'+a+'" y="'+(b+37)+'">'+who+'</text><text x="'+f+'" y="'+(g+37)+'">'+label+'</text></g>';
  const icon=step==='recruit'?'borrow':step==='captain'?'hold':'shot',returnArt=returnedScene?yardReturnArt(alias):'';
  const workScene=step==='recruit'&&courtWork&&!returnedScene;
  const chalkArt=workScene?art(false,player(203,244,'#679fae','yard-chalk-left','',false,'ready')+
   player(402,238,'#e38a6c','yard-chalk-right','',false,'rival-a'),
   '<g class="yard-court-chalk" aria-hidden="true"><path pathLength="100" d="M206 264 399 255" stroke="#fff1cd" stroke-width="2.1" stroke-linecap="round" fill="none"/><circle cx="206" cy="264" r="2" fill="#bba57d"/><circle cx="399" cy="255" r="2" fill="#bba57d"/></g>',false,'',true):'';
  const titleBox='<span>Двор · Собираем команду</span><h2 id="yard-title" tabindex="-1">'+title+'</h2>';
  return '<section class="yard-intro yard-pair yard-lineup'+(short?' yard-short':'')+'" aria-labelledby="yard-title">'+
   (returnArt?'<header class="yard-return-heading">'+titleBox+'</header><div class="yard-window yard-return-painted" data-lineup-shot="return">'+returnArt+'</div>':
    '<div class="yard-window" data-lineup-shot="'+(workScene?'court-work':returnedScene?'return':layoff?'layoff':finish?'goal':'still')+'"'+(captainAnim?' data-captain-moment="confirmed"':'')+'>'+(chalkArt||art(true,figures,rolePanel,false,'',true))+
    '<div class="yard-scrim"></div><div class="yard-title">'+titleBox+'</div>'+
    (finish?'<p class="yard-lineup-goal" role="status">'+(layoff?label+' забивает с твоего паса.':'Гол! Связка получилась.')+'</p>':'')+'</div>')+
   '<div class="yard-pair-controls">'+(workScene?'<p class="road-choice-receipt" data-court-work-receipt><b>Марк:</b> «Линия ровная. Теперь здесь сыграют обе команды». −'+courtWork.energy+' энергии героя; Кай и Дан свободны.</p>':'')+(step==='captain'&&recruit?'<p class="yard-captain-receipt"><b>В команде: '+recruit.label+'</b></p>':'')+(normalCaptain?'<p class="yard-captain-receipt"><b>Капитан: '+captainNames[normalCaptain]+'</b></p>':'')+
   (step==='recruit'&&pairReceipt?'<p class="road-choice-receipt"><b>Связка с '+(pairReceipt.friend===friend?.name&&friend?.player==='P10'?'Реном':'Лео')+': сыгранность '+(pairReceipt.delta?pairReceipt.before+' → '+pairReceipt.after+' из 6':'уже 6 из 6')+'.</b> Этот показатель учитывается для их совместных приёмов в матче.</p>':'')+'<p>'+ask+'</p><div class="yard-places">'+Object.entries(list).map(([id,c])=>'<button type="button" data-action="yardSetup:'+step+':'+id+'" title="'+c.line.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+(step==='recruit'?recruitIcon(id):icons[icon])+(step==='recruit'?'<span><b>'+c.name+'</b><small>'+shortRecruit(id)+'</small>'+ratings(id)+'</span>':step==='captain'?'<span><b>'+c.name+'</b><small>'+escapeText(c.brief||captainHint[id])+'</small></span>':step==='role'?'<span><b>'+c.name+'</b><small>'+roleHint[id]+'</small>'+roleStakeText(id)+'</span>':'<b>'+c.name+'</b>')+'</button>').join('')+'</div>'+
   meetCard+'<details><summary>Что изменит выбор</summary>'+Object.values(list).map(c=>'<p><strong>'+c.name+'</strong> · '+c.line+'</p>').join('')+'</details>'+(note?'<p class="road-choice-receipt">'+note+'</p>':'')+replayFinish+
   (loan==='available'?'<button type="button" class="yard-give-back quiet" data-action="giveBackYardBall">'+icons.replay+'Вернуть мяч соседу</button>':
    loan==='returned'?'<p class="road-choice-receipt" role="status">Мяч вернулся соседу. На матч команда принесёт свой.</p>'+(returnArt?'':yardReturnReceipt(alias)):'')+'</div></section>';
 }
 return {duo,loanGear,pitchAthlete,scene,opening,revivedYardScene,openingPassFrame,openingCelLayout,openingBodyMotion,drawOpeningCel,openingPassCue,openingReturnFrame,openingReturnCue,openingLightFrame,drawOpeningLight,mountOpeningPass,replayOpeningPass,pauseOpeningPass,nameField,openingNarration,openingAudioLabel,workshop,market,borrowedBall,earlyBallVisit,kickoff,district,districtStandings,districtCalendar,cityEntry,cityCoachBrief,cityResult,nationalKickoff,secondClubArrival,seasonClose,aftermath,drill,pair,lineup};
})();
