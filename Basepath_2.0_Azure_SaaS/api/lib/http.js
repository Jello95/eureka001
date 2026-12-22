'use strict';
const {AppError,MAX_BYTES,blank,validateWorkspace,principal}=require('./model');
const {makeStore}=require('./storage');
const ai=require('./ai');
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(status,body)=>({status,headers,body:JSON.stringify(body)});
async function handle(route,req,context={},deps={}){
  try{
    const who=principal(req);
    if(!who)throw new AppError(401,'Sign in to use cloud features.');
    if(!who.pilot)throw new AppError(403,'Cloud features require an invitation to the pilot.');
    const method=String(req.method).toUpperCase();
    if(route==='status'&&method==='GET')return json(200,{storage:Boolean(process.env.BASEPATH_STORAGE_CONNECTION_STRING||deps.store),ai:ai.configured(),limits:ai.limits()});
    if(!['GET','PUT','DELETE','POST'].includes(method))throw new AppError(405,'Method not allowed.');
    if(method!=='GET'){
      if(req.headers?.['x-basepath-request']!=='1'||!String(req.headers?.['content-type']||'').startsWith('application/json'))throw new AppError(403,'Invalid request origin or content type.');
      if(req.headers?.['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')throw new AppError(403,'Cross-site writes are not allowed.');
      if(!req.body||Buffer.byteLength(JSON.stringify(req.body))>MAX_BYTES+500)throw new AppError(413,'Request too large.');
    }
    const store=deps.store||makeStore(),key='workspaces/'+who.key+'.json';
    if(route==='workspace'){
      if(method==='GET'){const r=await store.read(key);return json(200,{workspace:r.value||blank(),version:r.version});}
      if(method==='PUT'||method==='DELETE'){
        const version=req.body.version;if(!(version===null||typeof version==='string'&&version.length<150))throw new AppError(400,'Invalid workspace version.');
        const r=await store.read(key);
        if(r.version!==version)throw new AppError(409,'Workspace changed elsewhere. Reload before saving.');
        if(method==='DELETE'){await store.remove(key,version);return json(200,{workspace:blank(),version:null});}
        const w=validateWorkspace(req.body.workspace);
        return json(200,{workspace:w,version:await store.write(key,w,version)});
      }
    }
    if(route==='assistant'&&method==='POST')return json(200,await ai.answer(store,who,req.body,deps.fetcher));
    throw new AppError(405,'Method not allowed.');
  }catch(e){
    if(e instanceof AppError)return json(e.status,{error:e.message});
    context.log?.error?.('Basepath backend failed:',e.code||e.name||'unknown');
    return json(503,{error:'Service unavailable. Your changes were not confirmed; retry or contact the administrator.'});
  }
}
module.exports={handle};
