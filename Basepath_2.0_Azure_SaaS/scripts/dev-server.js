'use strict';
// Local-only HTTP preview. Never deploy this server. No authentication is simulated by default.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {handle}=require('../api/lib/http');
const {AppError}=require('../api/lib/model');
const root=path.resolve(__dirname,'../public');const mock=process.argv.includes('--mock-pilot'),data=new Map();
let seq=0;
const store={read:async key=>structuredClone(data.get(key)||{value:null,version:null}),write:async(key,value,version)=>{const old=data.get(key)?.version||null;if(old!==version)throw new AppError(409,'Workspace changed.');const v='"local-'+(++seq)+'"';data.set(key,{value:structuredClone(value),version:v});return v;},remove:async(key,v)=>{if(data.get(key)?.version!==v&&v!==null)throw new AppError(409,'Workspace changed.');data.delete(key);}};
const user={identityProvider:'aad',userId:'local-test-only',userRoles:['anonymous','authenticated','pilot'],userDetails:'local@example.invalid'};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
const config=JSON.parse(fs.readFileSync(path.join(root,'staticwebapp.config.json'),'utf8'));
const server=http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost');const pathname=decodeURIComponent(url.pathname);
 if(pathname==='/.auth/me'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({clientPrincipal:mock?user:null}));}
 if(pathname.startsWith('/.auth/')){res.writeHead(302,{Location:'/'});return res.end();}
 if(pathname.startsWith('/api/')){
  let body='';for await(const c of req){body+=c;if(body.length>310000){res.writeHead(413);return res.end();}}
  let parsed;try{parsed=body?JSON.parse(body):undefined;}catch{res.writeHead(400);return res.end();}
  const headers={...req.headers};delete headers['x-ms-client-principal'];if(mock)headers['x-ms-client-principal']=Buffer.from(JSON.stringify(user)).toString('base64');
  const r=await handle(pathname.slice(5),{method:req.method,headers,body:parsed},{},{store});
  res.writeHead(r.status,r.headers);return res.end(r.body);
 }
 let p=path.resolve(root,'.'+pathname);if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 if(!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end('Not found');}
 res.writeHead(200,{...config.globalHeaders,'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
 }catch{res.writeHead(500);res.end('Preview failed');}
});
server.listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log('Basepath local preview: http://127.0.0.1:'+server.address().port+(mock?' (mock invitation; in-memory data only)':' (guest demo)')));
