import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const path=new URL('../dist/server/index.js',import.meta.url);
const {default:worker}=await import('data:text/javascript;base64,'+readFileSync(path).toString('base64'));
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_duel.sql',import.meta.url),'utf8'));
const DB={prepare(text){return {bind(...args){const stmt=sql.prepare(text);return {first:async()=>stmt.get(...args),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}};}};
http.createServer(async(req,res)=>{
 try{
  const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})});
  const result=await worker.fetch(request,{DB});
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500).end();}
}).listen(Number(process.env.PORT??4173),'0.0.0.0');
