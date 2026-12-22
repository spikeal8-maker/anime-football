const fs=require('node:fs');const path=require('node:path');const {createHash}=require('node:crypto');
const {gzipSync}=require('node:zlib');
const shell=fs.readFileSync('shell.html','utf8');
const version=/<small id="game-release" data-release="([0-9]{4,6})">ANIME FOOTBALL · (0\.[0-9]{3,5})<\/small>/.exec(shell);
if(!version)throw Error('Missing game release in shell');
const release=version[1];
if(version[2]!=='0.'+release.slice(1))throw Error('Visible game release differs from shell marker');
const offlineRelease=/^const release = '([0-9]{4,6})';$/m.exec(fs.readFileSync('dist/offline-worker.js','utf8'))?.[1];
if(offlineRelease!==release)throw Error('Offline worker release differs from shell marker');
// Keep the visible boot screen free of blocking game scripts. Art URL maps run
// first; the same ordered modules used by the standalone page run deferred.
const cachedScripts=[...shell.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)]
 .map(x=>x[1]).filter(name=>!['opening-art.js','yard-art.js'].includes(name));
if(cachedScripts.at(-1)!=='app.js'||new Set(cachedScripts).size!==cachedScripts.length)
 throw Error('Invalid online engine order');
const packScripts=names=>Buffer.concat(names.map(name=>Buffer.concat([fs.readFileSync(path.join('dist',name)),Buffer.from('\n;\n')])));
const engine=packScripts(cachedScripts.slice(0,-1)),app=packScripts(cachedScripts.slice(-1));
const versioned=(prefix,bytes)=>'/runtime/'+prefix+'-'+createHash('sha256').update(bytes).digest('hex').slice(0,24)+'.js';
const runtimeUrl=versioned('game',engine),appUrl=versioned('game-ui',app);
const onlineScripts=[runtimeUrl,appUrl];
const preload=onlineScripts.map(url=>'<link rel="preload" as="script" href="'+url+'">').join('');
const styled=html=>html.replace(/<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">/g,(_,s)=>'<style>\n'+fs.readFileSync(path.join('dist',s),'utf8')+'\n</style>');
const imageSource=fs.readFileSync('dist/opening-art.js','utf8');
const openingImages=Object.create(null);
let imageCount=0;
const onlineArt=imageSource.replace(/'data:image\/webp;base64,([A-Za-z0-9+/=]+)'/g,(_,encoded)=>{
 const data=Buffer.from(encoded,'base64'),hash=createHash('sha256').update(data).digest('hex').slice(0,24);
 if(data.length<1024||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid opening art');
 const url='/runtime/intro-shot-'+hash+'.webp';openingImages[url]=[encoded,'image/webp'];imageCount++;
 return JSON.stringify(url);
});
if(imageCount!==3||Object.keys(openingImages).length!==3)throw Error('Opening needs three distinct images');
const yardAssetNames=['court','derby-stance-atlas','ready','hero-yard-ready','hero-run-a','hero-run-b','hero-pass-atlas','hero-shot-atlas','ren-derby-atlas','leo-derby-atlas','theo-derby-atlas','dan-derby-atlas','north-derby-atlas','kai-keeper-atlas','north-keeper-atlas','nikita-keeper-atlas','hero-receive-atlas','windup','contact','follow','neighbour','offer','ren','leo','dan','kai','theo','sofia','sasha','nikita','rival-a','rival-b','surround','yard-turf','keeper-home','keeper-away','dive-home','dive-away','district-port','district-coach','district-port-overhead','max-flint','district-home-ren','district-garden-overhead','district-garden-snow','district-garden','lantern-a','lantern-b','lantern-a-ready','lantern-b-ready','district-tram-overhead','district-tram','tram-a','tram-b','tram-a-ready','tram-b-ready','academy-touchline','academy-overhead','academy-a','academy-b','academy-a-ready','academy-b-ready','academy-handoff','city-gear-owned','city-gear-loan','city-aurora-overhead','north-port-overhead','metro-a','metro-b','metro-a-ready','metro-b-ready','city-rio','city-debrief','national-tunnel','chapter-locker','chapter-photo','chapter-rain','chapter-station','city-passing-ground','pass-run-blue-a','pass-run-blue-b','pass-run-amber-a','pass-run-amber-b','south-park-a','south-park-b','south-park-a-ready','south-park-b-ready','harbor-final-overhead','harbor-final-touchline','harbor-a','harbor-b','harbor-a-ready','harbor-b-ready','harbor-cup-result','harbor-penalty-end','harbor-keeper-ray-ready','harbor-keeper-ray-dive','harbor-keeper-nord-ready','harbor-keeper-nord-dive','first-ball-workshop','first-ball-market','first-ball-borrow','yard-interview-ren','yard-interview-leo','opening-pass-plate','opening-pass-cels','bridge-a','bridge-b','bridge-a-ready','bridge-b-ready','bridge-keeper-atlas','district-yard-support','district-ren-run','district-ren-step','sora-league-atlas','sora-keeper-atlas','sora-match-briefing','sora-league-step','lisbon-harbor-overhead','lisbon-outfield-atlas','lisbon-keeper-atlas','yard-return-ball'];
const yardAssetDir=path.join('art','yard-anime');
const yardAssets=Object.create(null),yardInline=Object.create(null),yardOnline=Object.create(null);
if(fs.existsSync(yardAssetDir)){
 for(const key of yardAssetNames){
  const data=fs.readFileSync(path.join(yardAssetDir,key+'.webp'));
  if(data.length<1024||data.length>(['court','surround','district-port','district-port-overhead','district-garden-overhead','district-garden-snow','district-garden','district-tram-overhead','district-tram','academy-touchline','academy-overhead','academy-handoff','city-gear-owned','city-gear-loan','city-aurora-overhead','north-port-overhead','lisbon-harbor-overhead','city-debrief','national-tunnel','chapter-locker','chapter-photo','chapter-rain','chapter-station','sora-match-briefing','city-passing-ground','harbor-final-overhead','harbor-final-touchline','harbor-cup-result','harbor-penalty-end','first-ball-workshop','first-ball-market','first-ball-borrow','yard-return-ball','yard-interview-ren','yard-interview-leo','opening-pass-plate'].includes(key)?250000:65000)||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid practice art: '+key);
  if(key==='opening-pass-plate'&&data.length>125000)throw Error('Opening animation plate out of budget');
  if(key==='derby-stance-atlas'&&data.length>20000)throw Error('Derby stance atlas out of budget');
  const digest=createHash('sha256').update(data).digest('hex').slice(0,24),url='/runtime/yard-art-'+digest+'.webp',encoded=data.toString('base64');
  if(Object.hasOwn(yardAssets,url))throw Error('Duplicate practice art: '+key);
  yardAssets[url]=[encoded,'image/webp'];yardOnline[key]=url;yardInline[key]='data:image/webp;base64,'+encoded;
 }
}
const rosterPortraits=Object.fromEntries(['dan','kai'].map(id=>{
 const data=fs.readFileSync(path.join(yardAssetDir,'portraits',id+'.webp'));
 if(data.length<400||data.length>4000||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid recruit thumbnail: '+id);
 return [id,'data:image/webp;base64,'+data.toString('base64')];
}));
// A small local copy of the first-match backdrop is enough to avoid an empty field.
const compactYard=fs.readFileSync(path.join(yardAssetDir,'surround-compact.webp'));
if(compactYard.length<1024||compactYard.length>44000||compactYard.toString('ascii',0,4)!=='RIFF'||compactYard.toString('ascii',8,12)!=='WEBP')throw Error('Compact yard backdrop out of budget');
const compactTurf=fs.readFileSync(path.join(yardAssetDir,'yard-turf-compact.webp'));
if(compactTurf.length<1024||compactTurf.length>3100||compactTurf.toString('ascii',8,12)!=='WEBP')throw Error('Compact yard turf out of budget');
const derbyOpeningArt={surround:'data:image/webp;base64,'+compactYard.toString('base64'),'yard-turf-compact':'data:image/webp;base64,'+compactTurf.toString('base64')};
const openingMotionKeys=['opening-pass-plate','opening-pass-cels'];
const recoveryArt={...yardOnline,...Object.fromEntries(openingMotionKeys.map(k=>[k,yardInline[k]]))};
const yardArtScript=(online,recovery)=>'window.RisingYardArt='+JSON.stringify(recovery?recoveryArt:online?yardOnline:yardInline)+';\nwindow.RisingRosterPortraits='+JSON.stringify(rosterPortraits)+';'+(online?'\nwindow.RisingDerbyOpeningArt='+JSON.stringify(derbyOpeningArt)+';':'');

const withScripts=(html,online,detachArt=online,recovery=false)=>html.replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g,(_,s)=>online&&cachedScripts.includes(s)?
 (s==='app.js'?onlineScripts.map(url=>'<script defer data-rising-online-runtime src="'+url+'"></script>').join(''):''):
 '<script>\n'+(s==='yard-art.js'?yardArtScript(detachArt,recovery):detachArt&&s==='opening-art.js'?onlineArt:fs.readFileSync(path.join('dist',s),'utf8')).replace(/<\/script/gi,'<\\/script')+'\n</script>');
const html=withScripts(styled(shell),false);
const direct=withScripts(styled(shell),false,true,true);
// Both standalone pages keep their exact inline scripts on the wire, but
// the worker stores those bytes once in the immutable runtime.
const directRanges={};
let offset=0,directTemplate=direct,offlineScriptTemplate=html;
for(const [id,name] of cachedScripts.entries()){
 const source=fs.readFileSync(path.join('dist',name),'utf8'),size=Buffer.byteLength(source);
 const script='<script>\n'+source.replace(/<\/script/gi,'<\\/script')+'\n</script>';
 if(!directTemplate.includes(script)||!offlineScriptTemplate.includes(script))throw Error('Recovery runtime section missing: '+name);
 directRanges[id]=[offset,offset+size];
 const placeholder='<script>\n__RISING_DIRECT_'+id+'__\n</script>';
 directTemplate=directTemplate.replace(script,()=>placeholder);
 offlineScriptTemplate=offlineScriptTemplate.replace(script,()=>placeholder);
 offset+=size+Buffer.byteLength('\n;\n');
}
if(offset!==engine.length+app.length)throw Error('Recovery source offsets differ from runtime');
fs.writeFileSync('dist/index.html',html);
const online=withScripts(styled(shell.replace('</title>','</title>'+preload)
 .replace('<p class="game-boot-retry" hidden>','<p class="game-boot-retry">')
 .replace(/<a href="" aria-label="Загрузить игру заново"/,'<a href="/play-current" data-standalone-retry aria-label="Открыть резервную версию игры"')
 .replace(/(data-standalone-retry [^>]+>)Повторить загрузку/,'$1Открыть резервную версию')
 .replace(' let failed=false;', " const link=document.querySelector('[data-standalone-retry]');if(link)link.href='/play-current'+location.search;\n let failed=false;")),true);

// Keep the fully inline offline document without storing the same WebP bytes twice in the worker.
const offlineAssets=new Map(Object.entries({...openingImages,...yardAssets}).map(([url,[b64]])=>[b64,url.slice('/runtime/'.length)]));
const offlineTemplate=offlineScriptTemplate.replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,(image,b64)=>{
 const id=offlineAssets.get(b64);return id?'__RISING_OFFLINE_WEBP_'+id+'__':image;
});
if(offlineTemplate===offlineScriptTemplate)throw Error('Offline image references missing');
for(const key of openingMotionKeys){
 if(!yardInline[key]||!directTemplate.includes(yardInline[key]))throw Error('Recovery motion art missing: '+key);
 directTemplate=directTemplate.replace(yardInline[key],'__RISING_OFFLINE_WEBP_'+yardOnline[key].slice('/runtime/'.length)+'__');
}
const files={'/field':['worker/field.html','text/html; charset=utf-8'],'/field-client.js':['worker/field-client.js','text/javascript; charset=utf-8'],'/duel':['worker/duel.html','text/html; charset=utf-8'],'/duel-client.js':['worker/duel-client.js','text/javascript; charset=utf-8'],
 '/offline-worker.js':['dist/offline-worker.js','text/javascript; charset=utf-8']};
for(const name of fs.readdirSync('dist'))if(/\.(png|webmanifest|svg|ico|webp)$/.test(name)){
 const ext=name.split('.').at(-1);files['/'+name]=['dist/'+name,{png:'image/png',webmanifest:'application/manifest+json',svg:'image/svg+xml',ico:'image/x-icon',webp:'image/webp'}[ext]];
}
const networkPitch=fs.readFileSync(path.join(yardAssetDir,'network-park-overhead.webp'));
if(networkPitch.length<1024||networkPitch.length>65000||networkPitch.toString('ascii',0,4)!=='RIFF'||networkPitch.toString('ascii',8,12)!=='WEBP')throw Error('Invalid network pitch art');
const networkPitchUrl='/runtime/network-park-'+createHash('sha256').update(networkPitch).digest('hex').slice(0,24)+'.webp';
const packed=Object.fromEntries(Object.entries(files).map(([url,[name,mime]])=>{
 let content=fs.readFileSync(name);
 if(url==='/field'||url==='/duel'){
  const asset=url==='\/field'?'field-client.js':'duel-client.js';
  const client=fs.readFileSync('worker/'+asset,'utf8').replace(/<\/script/gi,'<\\/script');
  content=Buffer.from(content.toString().replace('<script src="/'+asset+'" defer></script>',()=>'<script>'+client+'</script>'));
 }
 if(url==='/field'){
  const page=content.toString();if(!page.includes('__NETWORK_PITCH_ART__'))throw Error('Missing network pitch art layer');
  const cels=[['academy-a-ready','academy-b-ready'],['harbor-a-ready','harbor-b-ready'],['academy-a','academy-b'],['harbor-a','harbor-b']].flat().map(k=>yardOnline[k]);
  if(cels.some(url=>!url)||!page.includes('__NETWORK_PLAYER_ART__'))throw Error('Missing network player cels');
  const prefetch=cels.slice(4).map(href=>'<link rel="prefetch" as="image" href="'+href+'">').join('');
  content=Buffer.from(page.replace('__NETWORK_PITCH_ART__',networkPitchUrl).replace('__NETWORK_PLAYER_ART__',cels.join(',')).replace('</head>',prefetch+'</head>'));
 }
 return [url,[content.toString('base64'),mime]];
}));
packed[runtimeUrl]=[null,'text/javascript; charset=utf-8'];
packed[appUrl]=[null,'text/javascript; charset=utf-8'];
packed['/index.html']=[Buffer.from(offlineTemplate).toString('base64'),'text/html; charset=utf-8'];
packed['/']=[null,'text/html; charset=utf-8'];
packed['/play-current']=[Buffer.from(directTemplate).toString('base64'),'text/html; charset=utf-8'];
const startupGzip=Object.fromEntries([['/',Buffer.from(online)],[runtimeUrl,engine],[appUrl,app]].map(([url,body])=>{
 const packed=gzipSync(body,{level:9});
 if(packed.length>=body.length*.5)throw Error('Startup gzip outside budget: '+url);
 return [url,packed.toString('base64')];
}));
const lighterScenes=['yard-duo','yard-draw','training','derby','city-world','city-attack','city-challenge','city-sponsor','city-festival','national-debut','international-away','world-final','away-prep','rebuild','club-budget'];
const lightRecovery=openingMotionKeys.reduce((body,key)=>body.replace(yardInline[key],yardOnline[key]),direct);
const recoveryGzip=gzipSync(Buffer.from(direct),{level:9});
const lightRecoveryGzip=gzipSync(Buffer.from(lightRecovery),{level:9});
if(recoveryGzip.length-lightRecoveryGzip.length<150000)throw Error('Light recovery unexpectedly contains opening art');
if(recoveryGzip.length>Buffer.byteLength(direct)*.48)throw Error('Recovery gzip exceeds budget');
packed['/game-release.txt']=[Buffer.from(release+'\n').toString('base64'),'text/plain; charset=utf-8'];
Object.assign(packed,openingImages,yardAssets);
packed[networkPitchUrl]=[networkPitch.toString('base64'),'image/webp'];
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js',fs.readFileSync('worker/field.mjs','utf8')+'\n'+fs.readFileSync('worker/duel.mjs','utf8')+'\nconst assets='+JSON.stringify(packed)+';\n'+`
const directRanges=${JSON.stringify(directRanges)};
const recoveryGzip='${recoveryGzip.toString('base64')}';
const startupGzip=${JSON.stringify(startupGzip)};
const lightRecoveryGzip='${lightRecoveryGzip.toString('base64')}';
const lighterScenes=new Set(${JSON.stringify(lighterScenes)});
function base64Bytes(value){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(value);
 const raw=atob(value),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
function acceptsGzip(header){
 if(!header)return false;
 let gzip=null,star=null;
 for(const part of header.toLowerCase().split(',')){
  const [name,...params]=part.trim().split(';').map(x=>x.trim());
  if(name!=='gzip'&&name!=='*')continue;
  const raw=params.find(x=>x.startsWith('q=')),q=raw?Number(raw.slice(2)):1;
  const enabled=Number.isFinite(q)&&q>0&&q<=1;
  if(name==='gzip')gzip=gzip===null?enabled:gzip&&enabled;
  else star=star===null?enabled:star&&enabled;
 }
 return gzip??star??false;
}

function inflateStartup(encoded){
 return new Response(base64Bytes(encoded)).body.pipeThrough(new DecompressionStream('gzip'));
}
async function directPage(bytes){
 const [code,app]=await Promise.all(['${runtimeUrl}','${appUrl}'].map(async url=>
  new Uint8Array(await new Response(inflateStartup(startupGzip[url])).arrayBuffer())));
 const decoder=new TextDecoder();
 return decoder.decode(bytes).replace(/__RISING_DIRECT_([0-9]+)__/g,(_,id)=>{
  const [from,to]=directRanges[id];
  return decoder.decode(from>=code.length?app.subarray(from-code.length,to-code.length):code.subarray(from,to)).replace(/<\\/script/gi,'<\\\\/script');
 });
}
export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname;
 if(path==='/api/duel'||path.startsWith('/api/duel/')||path==='/api/field'||path.startsWith('/api/field/')){try{return await duel(req,env);}catch{return error('temporary',503);}}
 // This ordinary same-origin route is deliberately outside the offline worker's navigation fallback.
 const f=Object.hasOwn(assets,path)?assets[path]:null;if(!f)return new Response('Не найдено',{status:404});
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
 const intro=url.searchParams.getAll('intro'),scene=url.searchParams.getAll('scene'),boot=url.searchParams.getAll('boot');
 const careerInline=path==='/'&&!url.search;
 const openingInline=path==='/'&&boot.length===0&&intro.length===1&&intro[0]==='1'&&scene.length===1&&scene[0]==='opening';
 const rootInline=careerInline||openingInline;
 const recovery=path==='/play-current'||rootInline;
 const light=rootInline||recovery&&intro.length===1&&intro[0]==='1'&&scene.length===1&&lighterScenes.has(scene[0]);
 const headers={'Content-Type':f[1],'Cache-Control':path.startsWith('/runtime/')?'public, max-age=31536000, immutable':(recovery&&!careerInline||path==='/game-release.txt')?'no-store':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
 const startup=!rootInline&&Object.hasOwn(startupGzip,path)?startupGzip[path]:null;
 if(recovery||startup)headers.Vary='Accept-Encoding';
 const gzip=(recovery||startup)&&acceptsGzip(req.headers.get('Accept-Encoding'));
 if(careerInline){
  const etag='"rising-${release}-'+(gzip?'gzip':'identity')+'"';
  headers.ETag=etag;
  if(req.headers.get('If-None-Match')?.split(',').some(t=>t.trim()==='*'||t.trim()===etag||t.trim()==='W/'+etag))
   return new Response(null,{status:304,headers});
 }
 if(gzip){
  headers['Content-Encoding']='gzip';
  const encoded=startup??(light?lightRecoveryGzip:recoveryGzip);
  return new Response(req.method==='HEAD'?null:base64Bytes(encoded),{headers,encodeBody:'manual'});
 }
 let body=null;
 if(req.method!=='HEAD'){
  if(startup)return new Response(inflateStartup(startup),{headers});
  const bytes=base64Bytes(rootInline?assets['/play-current'][0]:f[0]);
  body=path==='/index.html'||recovery?(await directPage(bytes)).replace(/__RISING_OFFLINE_WEBP_((?:yard-art|intro-shot)-[a-f0-9]{24}\.webp)__/g,(_,id)=>
   light?'/runtime/'+id:'data:image/webp;base64,'+assets['/runtime/'+id][0]):bytes;
 }
 return new Response(body,{headers});
}};
`);
