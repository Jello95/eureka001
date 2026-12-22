'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
const {handle}=require('../api/lib/http');
const {AppError}=require('../api/lib/model');
const root=path.resolve(__dirname,'../public');
const storeData=new Map();let sequence=0;
const store={read:async k=>structuredClone(storeData.get(k)||{value:null,version:null}),write:async(k,value,v)=>{if((storeData.get(k)?.version||null)!==v)throw new AppError(409,'conflict');const version='"'+(++sequence)+'"';storeData.set(k,{value:structuredClone(value),version});return version;},remove:async(k,v)=>{if(storeData.get(k)?.version!==v)throw new AppError(409,'conflict');storeData.delete(k);}};
const pilot={identityProvider:'aad',userId:'test-pilot',userRoles:['authenticated','pilot']};
async function page(url,profile=pilot,initialStorage={}){
 const u=new URL(url,'https://basepath.example'),file=path.join(root,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
 const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(fs.readFileSync(file,'utf8'),{url:u.href,runScripts:'outside-only',virtualConsole:vc});
 const w=dom.window;w.confirm=()=>true;w.alert=msg=>errors.push(msg);w.HTMLElement.prototype.scrollIntoView=()=>{};Object.defineProperty(w.crypto,'randomUUID',{value:crypto.randomUUID});
 Object.entries(initialStorage).forEach(([k,v])=>w.localStorage.setItem(k,v));
 w.fetch=async (url,options={})=>{
  if(url==='/.auth/me')return {ok:true,json:async()=>({clientPrincipal:profile})};
  const r=await handle(url.slice(5),{method:options.method||'GET',headers:{'content-type':'application/json','x-basepath-request':'1','sec-fetch-site':'same-origin',...(profile?{'x-ms-client-principal':Buffer.from(JSON.stringify(profile)).toString('base64')}: {})},body:options.body?JSON.parse(options.body):undefined},{},{store});
  return {ok:r.status<400,status:r.status,json:async()=>JSON.parse(r.body)};
 };
 for(const script of w.document.querySelectorAll('script[src]')){const p=path.join(root,new URL(script.src).pathname);w.eval(fs.readFileSync(p,'utf8'));}
 await w.Basepath.ready;await new Promise(r=>setTimeout(r,0));assert.deepEqual(errors,[]);
 return {w,d:w.document,errors,close:()=>dom.window.close()};
}
const event=(w,el,type)=>el.dispatchEvent(new w.Event(type,{bubbles:true}));
async function click(p,label){const b=[...p.d.querySelectorAll('button')].find(b=>b.textContent===label);assert.ok(b,label);b.click();await new Promise(r=>setTimeout(r,10));assert.deepEqual(p.errors,[]);}
test('original Trackstar views, integrated cloud saves, scenario links, restoration and Academy progress',async()=>{
 let p=await page('/trackstar/');assert.equal(p.d.querySelectorAll('#portfolio tr').length,25);
 await click(p,'Closing Season Planner');assert.equal(p.d.querySelector('#panel-planner').hidden,false);
 await click(p,'Save portfolio');assert.match(p.d.querySelector('.bp-controls .bp-status').textContent,/saved to your private/);
 const portfolio=p.w.Basepath.get().portfolio;assert.equal(portfolio.length,25);assert.equal(portfolio[0].tasks.length,20);p.close();
 p=await page('/polygov/');p.d.querySelector('[data-field=title]').value='Policy case';p.d.querySelector('[data-field=project]').value=portfolio[0].id;p.d.querySelector('#tax').value=123000;event(p.w,p.d.querySelector('#tax'),'input');
 await click(p,'Save scenario');assert.match(p.d.querySelector('.bp-controls .bp-status').textContent,/saved to your private/);const policy=p.w.Basepath.get().scenarios.polygov[0];assert.equal(policy.state.values.tax,123000);p.close();
 p=await page('/polygov/?scenario='+policy.id);assert.equal(p.d.querySelector('#tax').value,'123000');assert.equal(p.d.querySelector('[data-field=project]').value,portfolio[0].id);p.close();
 p=await page('/veritax/');p.d.querySelector('[data-field=title]').value='Program case';p.d.querySelector('[data-field=project]').value=portfolio[0].id;p.d.querySelector('#ny').click();p.d.querySelector('#c0').checked=true;event(p.w,p.d.querySelector('#c0'),'input');await click(p,'Save scenario');assert.match(p.d.querySelector('.bp-controls .bp-status').textContent,/saved to your private/);const program=p.w.Basepath.get().scenarios.veritax[0];assert.equal(program.state.region,'ny');p.close();
 p=await page('/veritax/?scenario='+program.id);assert.equal(p.d.querySelector('#c0').checked,true);assert.equal(p.d.querySelector('#ny').className,'active');p.close();
 p=await page('/academy/');p.d.querySelector('input[name=policy][value="1"]').checked=true;await click(p,'Check answer');assert.equal(p.d.querySelector('#progressText').textContent,'1 of 3');p.close();
 p=await page('/');assert.match(p.d.querySelector('#metrics').textContent,/Saved projects25/);assert.match(p.d.querySelector('#scenarios').textContent,/Policy case/);assert.match(p.d.querySelector('#scenarios').textContent,/Program case/);p.close();
 p=await page('/trackstar/?project='+portfolio[0].id);assert.equal(p.d.querySelector('#panel-tracker').hidden,false);assert.equal(p.d.querySelector('[data-key=name]').value,portfolio[0].name);p.close();
});
test('guest demo saves locally, restores independently, and cannot use AI',async()=>{
 let p=await page('/polygov/',null);p.d.querySelector('[data-field=title]').value='Demo';await click(p,'Save scenario');assert.match(p.d.querySelector('.bp-controls .bp-status').textContent,/saved in this browser/);
 const value=p.w.localStorage.getItem('basepath-demo-v2');const id=p.w.Basepath.get().scenarios.polygov[0].id;p.close();p=await page('/polygov/?scenario='+id,null,{'basepath-demo-v2':value});assert.equal(p.d.querySelector('[data-field=title]').value,'Demo');p.close();
 p=await page('/assistant/',null);assert.equal(p.d.querySelector('#send').disabled,true);assert.match(p.d.querySelector('#status').textContent,/requires an invited/);p.close();
});
test('original simulator arithmetic remains unchanged for default hypothetical scenarios',async()=>{
 let p=await page('/polygov/',null);assert.match(p.d.querySelector('#metrics').textContent,/Annual NOI\$344,400/);p.close();
 p=await page('/veritax/',null);assert.match(p.d.querySelector('#results').textContent,/Annual tax savings\$200,000/);assert.match(p.d.querySelector('#results').textContent,/Annual NOI change\$160,000/);p.close();
});
