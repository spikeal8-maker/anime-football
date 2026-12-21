const lanes=['left','center','right'];
const ttl=86400;
const roomPattern=/^[a-f0-9]{24}$/;
const tokenPattern=/^[a-f0-9]{48}$/;
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const initial=()=>({turn:0,join:false,score:[0,0],moves:[null,null],history:[],done:false});
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(value,status)=>json({error:value},status);
const now=()=>Math.floor(Date.now()/1000);
function projection(z,side,expires,revision){
 const field=z.mode==='field'?fieldView(z):null;
 const extra=field?{...field,accounts:!!z.accountHost,movement:fieldMovement(z,side,field.sideToAct),shotPreview:fieldShotPreview(z,side,field.sideToAct),takePreview:fieldTakePreview(z,side,field.sideToAct),passPreview:fieldPassPreview(z,side,field.sideToAct),carryPreview:fieldCarryPreview(z,side,field.sideToAct)}:{mode:'duel',ready:z.moves.map(Boolean),history:z.history};
 return {side,turn:z.turn,joined:z.join,score:z.score,done:z.done,expires,revision,...extra};
}
function submit(z,side,turn,lane){
 if(!z.join||z.done||z.turn!==turn||z.moves[side]!==null||!lanes.includes(lane))return false;
 z.moves[side]=lane;if(z.moves.includes(null))return true;
 const striker=z.turn%2,goal=z.moves[0]!==z.moves[1];
 if(goal)z.score[striker]++;
 z.history.push({striker,shot:z.moves[striker],save:z.moves[1-striker],goal});
 z.moves=[null,null];z.turn++;
 z.done=z.turn%2===0&&z.turn>=10&&(z.score[0]!==z.score[1]||z.turn===20);
 return true;
}
async function smallJSON(req){
 if(!req.body)throw Error('body');
 const r=req.body.getReader();const dec=new TextDecoder('utf-8',{fatal:true});let s='',n=0;
 try{while(true){const {done,value}=await r.read();if(done)break;n+=value.byteLength;if(n>256){await r.cancel();throw Error('size');}s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}
 finally{r.releaseLock();}
}
async function accountKey(req){
 // This metadata is set by Sites' native authentication dispatch, not an app session cookie.
 const id=req.headers.get('oai-authenticated-user-id'), email=req.headers.get('oai-authenticated-user-email');
 return id&&id.length<=180&&email?hash('football-account-v1:'+id):null;
}
async function accountRooms(req,db){
 const account=await accountKey(req);if(!account)return json({signedIn:false,rooms:[]});
 const t=now();
 const out=await db.prepare("SELECT id,expires,state FROM football_duels WHERE expires>? AND (json_extract(state, '$.accountHost')=? OR json_extract(state, '$.accountGuest')=?) ORDER BY expires DESC LIMIT 20").bind(t,account,account).all();
 const rooms=(out.results??[]).map(row=>{const z=JSON.parse(row.state),side=z.accountHost===account?0:1;
  const yourTurn=z.join===true&&z.done!==true&&fieldView(z).sideToAct===side;
  return {id:row.id,expires:row.expires,score:z.score,turn:z.turn,done:z.done,joined:z.join,coop:z.coop===true,side,yourTurn};});
 rooms.sort((a,b)=>Number(b.yourTurn)-Number(a.yourTurn));
 return json({signedIn:true,rooms});
}
async function duel(req,env){
 const u=new URL(req.url),path=u.pathname;
 if(!env.DB)return error('not_ready',503);
 if(req.method==='POST'&&req.headers.get('Origin')!==u.origin)return error('origin',403);
 const db=env.DB.withSession?.('first-primary')??env.DB;
 if(path==='/api/field/account'&&req.method==='GET')return accountRooms(req,db);
 if(['/api/duel','/api/field','/api/field/account'].includes(path)&&req.method==='POST'){
  const accounts=path.endsWith('/account'),account=accounts?await accountKey(req):null;
  if(accounts&&!account)return error('sign_in',401);
  const field=!path.endsWith('/duel');let settings=null;
  if(field&&req.body){try{settings=await smallJSON(req);}catch{return error('invalid_mode',400);}}
  const state=field?fieldInitial(settings?.coop===true):initial();if(accounts)state.accountHost=account;
  const id=random(12), host=random(24),guest=random(24), t=now();
  await db.prepare('DELETE FROM football_duels WHERE id IN (SELECT id FROM football_duels WHERE expires <= ? LIMIT 60)').bind(t).run();
  const inserted=await db.prepare('INSERT INTO football_duels (id, host_hash, guest_hash, expires, rev, state) SELECT ?, ?, ?, ?, 0, ? WHERE (SELECT COUNT(*) FROM football_duels WHERE expires > ?) < 1000').bind(id,await hash(host),await hash(guest),t+ttl,JSON.stringify(state),t).run();
  return inserted.meta?.changes===1?json({id,...(accounts?{accounts:true}:{host}),guest,expires:t+ttl},201):error('busy',429);
 }
 const route=path.match(/^\/api\/(duel|field)\/([a-f0-9]{24})(?:\/(join|move|hint|reinvite))?$/);
 if(!route||!roomPattern.test(route[2]))return error('not_found',404);
 const [,mode,id,action]=route;
 if(!(req.method==='GET'&&!action||req.method==='POST'&&action))return error('method',405);
 const h=req.headers.get('Authorization')??'';
 const uv=h.startsWith('Bearer ')&&tokenPattern.test(h.slice(7))?await hash(h.slice(7)):null;
 const account=mode==='field'?await accountKey(req):null;
 if(!uv&&!account)return error('not_found',404);
 let command=null;
 if(action==='reinvite'){
  if(mode!=='field'||!account)return error('not_found',404);
  try{command=await smallJSON(req);}catch{return error('invalid_revision',400);}
  if(!Number.isSafeInteger(command?.revision)||command.revision<0)return error('invalid_revision',400);
 }
 if(action==='move'||action==='hint'){
  try{command=await smallJSON(req);}catch{return error('invalid_move',400);}
  if(!Number.isInteger(command?.turn)||command.turn<0||command.turn>=(mode==='field'?fieldLimit:20))return error('invalid_move',400);
  if(action==='hint'){
   if(mode!=='field'||!Number.isInteger(command.player)||!['pass','press'].includes(command.type))return error('invalid_hint',400);
  }else if(mode==='field'?!Number.isInteger(command.actor)||typeof command.action!=='string':!lanes.includes(command.lane))return error('invalid_move',400);
 }
 for(let retry=0;retry<5;retry++){
  const t=now(),row=await db.prepare('SELECT host_hash,guest_hash,expires,rev,state FROM football_duels WHERE id=? AND expires>?').bind(id,t).first();
  if(!row)return error('not_found',404);
  const z=JSON.parse(row.state);
  if((z.mode??'duel')!==mode)return error('not_found',404);
  let side=-1;
  if(z.accountHost){
   if(action==='join'&&row.guest_hash===uv){
    if(!account)return error('sign_in',401);
    if(z.accountHost===account)return error('distinct_accounts',403);
    if(z.accountGuest&&z.accountGuest!==account)return error('invite_claimed',409);
    side=1;
   }else if(account===z.accountHost)side=0;
   else if(account&&account===z.accountGuest)side=1;
  }else if(row.host_hash===uv)side=0;
  else if(row.guest_hash===uv)side=1;
  if(side<0)return error('not_found',404);
  const view=(revision=row.rev)=>projection(z,side,row.expires,revision);
  if(!action)return json(view());
  if(action==='reinvite'){
   if(!z.accountHost||account!==z.accountHost)return error('not_found',404);
   if(z.join||row.rev!==command.revision)return error('invite_changed',409);
   const guest=random(24);
   const changed=await db.prepare('UPDATE football_duels SET guest_hash=?, rev=rev+1 WHERE id=? AND expires>? AND rev=?').bind(await hash(guest),id,now(),row.rev).run();
   return changed.meta?.changes===1?json({guest,revision:row.rev+1}):error('invite_changed',409);
  }
  if(action==='join'){
   if(side!==1)return error('wrong_side',403);
   if(z.join)return json(view());
   z.join=true;if(z.accountHost)z.accountGuest=account;
  }else if(action==='hint'){if(!suggestOnlineField(z,side,command))return json({...view(),error:'stale_hint'},409);}
  else if(!(mode==='field'?submitOnlineField(z,side,command):submit(z,side,command.turn,command.lane)))return json({...view(),error:'stale_move'},409);
  const changed=await db.prepare('UPDATE football_duels SET state=?, rev=rev+1 WHERE id=? AND expires>? AND rev=?').bind(JSON.stringify(z),id,t,row.rev).run();
  if(changed.meta?.changes===1)return json(view(row.rev+1));
 }
 return error('retry',409);
}
