'use strict';
(function(){
 const key='basepath-demo-v2', blank=()=>({portfolio:null,seasonStart:'2027-01',scenarios:{polygov:[],veritax:[]},lessons:[]});
 let state=blank(),version=null,mode='loading',busy=false,dirty=false,profile=null,cloudReady=false;
 const $=id=>document.getElementById(id);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const path=location.pathname;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nav=[['/','Overview'],['/polygov/','Polygov'],['/veritax/','Veritax'],['/trackstar/','Trackstar'],['/academy/','Academy'],['/assistant/','AI assistant']];
 function shell(){
  const top=document.createElement('div');top.className='bp-top';
  top.innerHTML='<div class="bp-bar"><a class="bp-brand" href="/">Base<span>path</span></a><div class="bp-nav" role="navigation" aria-label="Main navigation">'+nav.map(([url,name])=>'<a href="'+url+'" '+((url==='/'?(path==='/'||path==='/index.html'):path.startsWith(url))?'aria-current="page"':'')+'>'+name+'</a>').join('')+'</div><div class="bp-account" id="bpAccount">Checking sign-in…</div></div>';
  document.body.prepend(top);
  const notice=document.createElement('div');notice.className='bp-notice';notice.id='bpNotice';notice.setAttribute('role','status');top.after(notice);
 }
 function notice(s){$('bpNotice').textContent=s;}
 async function api(route,method='GET',body){
  const res=await fetch('/api/'+route,{method,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Basepath-Request':'1'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  let data;try{data=await res.json()}catch{data={};}
  if(!res.ok){const err=new Error(data.error||({401:'Please sign in.',403:'Your account needs a pilot invitation.'}[res.status])||'Cloud request failed.');err.status=res.status;throw err;}
  return data;
 }
 function loadDemo(){
  try{const x=JSON.parse(localStorage.getItem(key));if(x&&x.scenarios&&Array.isArray(x.lessons))state=x;}catch{}
 }
 function account(){
  const a=$('bpAccount');a.replaceChildren();
  const t=document.createElement('span');t.textContent=mode==='cloud'?'Private pilot workspace':profile?'Signed in · demo only':'Guest demo · browser storage';a.append(t);
  const link=document.createElement('a');link.href=profile?'/.auth/logout?post_logout_redirect_uri=/':'/.auth/login/aad?post_login_redirect_uri='+encodeURIComponent(path);link.textContent=profile?'Sign out':'Pilot sign in';a.append(link);
 }
 async function init(){
  shell();
  try{const r=await fetch('/.auth/me',{cache:'no-store'});if(r.ok)profile=(await r.json()).clientPrincipal||null;}catch{}
  if(profile?.userRoles?.includes('pilot')){
   mode='cloud';
   try{const r=await api('workspace');state=r.workspace;version=r.version;cloudReady=true;notice('Private pilot workspace. Use fictional transactions and public information only. Save changes explicitly.');}
   catch(e){notice('Cloud workspace unavailable: '+e.message+' Saving is disabled until you reload successfully.');}
  }else{mode='demo';loadDemo();notice(profile?'Your account does not have the pilot role. You can explore a browser-local demo.':'Fictional-data demo. Changes stay in this browser; sign in with a pilot invitation for private cloud storage and AI.');}
  account();return copy(state);
 }
 const ready=init();
 function get(){return copy(state);}
 function setDirty(v=true){dirty=v;}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 async function mutate(change){
  await ready;if(busy)throw Error('A save is already running.');if(mode==='cloud'&&!cloudReady)throw Error('Cloud workspace is unavailable. Reload before saving.');
  busy=true;
  try{
   const draft=get();change(draft);
   if(mode==='cloud'){const r=await api('workspace','PUT',{workspace:draft,version});state=r.workspace;version=r.version;}
   else{localStorage.setItem(key,JSON.stringify(draft));state=draft;}
   dirty=false;return get();
  }finally{busy=false;}
 }
 async function reset(){
  await ready;if(busy)throw Error('A save is already running.');busy=true;
  try{if(mode==='cloud'){if(!cloudReady)throw Error('Cloud workspace unavailable.');const r=await api('workspace','DELETE',{version});state=r.workspace;version=r.version;}
  else{localStorage.removeItem(key);state=blank();}dirty=false;}finally{busy=false;}
 }
 function feedback(el,msg,kind=''){el.textContent=msg;el.className='bp-status '+kind;}
 function download(filename,content){const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function button(text,cb,cls=''){const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.onclick=cb;return b;}
 function controls(){
  const root=document.createElement('div');root.className='bp-controls';
  const moduleHeader=document.querySelector('header');(moduleHeader||$('bpNotice')).after(root);
  return root;
 }
 function portfolioControls(adapter){
  ready.then(()=>{
   const root=controls();root.innerHTML='<div class="bp-row"><strong>Portfolio workspace</strong><span class="bp-spacer"></span></div><p class="bp-status" role="status"></p>';
   const row=root.firstElementChild,stat=root.lastElementChild;
   const initially=get();
   if(initially.portfolio)adapter.restore(initially.portfolio,initially.seasonStart);
   row.append(button('Save portfolio',async e=>{const b=e.currentTarget;b.disabled=true;try{const p=adapter.capture();await mutate(w=>{w.portfolio=p.portfolio;w.seasonStart=p.seasonStart;const ids=new Set(p.portfolio.map(x=>x.id));for(const a of Object.values(w.scenarios))for(const s of a)if(s.projectId&&!ids.has(s.projectId))s.projectId=null;});feedback(stat,mode==='cloud'?'Portfolio saved to your private workspace.':'Portfolio saved in this browser.','ok');}catch(err){feedback(stat,err.message,'error');}finally{b.disabled=false;}}));
   row.append(button('Restore saved',()=>{if(dirty&&!confirm('Discard unsaved portfolio edits?'))return;const w=get();if(!w.portfolio){feedback(stat,'No saved portfolio yet.');return;}adapter.restore(w.portfolio,w.seasonStart);setDirty(false);feedback(stat,'Saved portfolio restored.','ok');},'secondary'));
   if(adapter.importLegacy)row.append(button('Import old browser portfolio',()=>{if(!confirm('Load the older browser-local portfolio into the current editor? It will not be uploaded until you save.'))return;try{adapter.importLegacy();setDirty();feedback(stat,'Legacy portfolio loaded in the editor. Review fictional data before saving.','ok');}catch(err){feedback(stat,err.message,'error');}},'secondary'));
   feedback(stat,initially.portfolio?'Saved portfolio loaded.':'The original 25-project fictional demo is ready. Save it to associate scenarios with projects.');
  });
 }
 function scenarioControls(module,adapter){
  ready.then(()=>{
   const root=controls();root.innerHTML='<div class="bp-row"><label>Saved scenario<select data-field="saved"><option value="">New scenario</option></select></label><label>Scenario name<input data-field="title" maxlength="120" placeholder="Fictional case"></label><label>Link to portfolio project<select data-field="project"><option value="">Unlinked</option></select></label><span class="bp-spacer"></span></div><p role="status" class="bp-status"></p>';
   const row=root.firstElementChild,stat=root.lastElementChild,saved=root.querySelector('[data-field=saved]'),title=root.querySelector('[data-field=title]'),project=root.querySelector('[data-field=project]');let current=null;
   const options=()=>{saved.replaceChildren(new Option('New scenario',''),...get().scenarios[module].map(s=>new Option(s.title,s.id)));saved.value=current||'';project.replaceChildren(new Option('Unlinked',''),...(get().portfolio||[]).map(p=>new Option(p.name,p.id)));};
   function load(id){const s=get().scenarios[module].find(a=>a.id===id);current=s?.id||null;options();title.value=s?.title||'';project.value=s?.projectId||'';if(s)adapter.restore(s.state);else adapter.reset();setDirty(false);feedback(stat,s?'Saved scenario loaded.':'New scenario. Edit assumptions and save a copy.');}
   saved.onchange=()=>{const id=saved.value;if(dirty&&!confirm('Discard unsaved scenario edits?')){saved.value=current||'';return;}load(id);};
   title.oninput=project.onchange=()=>setDirty();
   row.append(button('Save scenario',async e=>{const b=e.currentTarget;if(!title.value.trim()){feedback(stat,'Enter a scenario name.','error');return;}b.disabled=true;try{const id=current||crypto.randomUUID(),s={id,title:title.value.trim(),projectId:project.value||null,updatedAt:new Date().toISOString(),state:adapter.capture()};await mutate(w=>{const a=w.scenarios[module],i=a.findIndex(x=>x.id===id);if(i>=0)a[i]=s;else{if(a.length>=30)throw Error('Maximum 30 saved scenarios per tool. Delete one first.');a.push(s);}});current=id;options();project.value=s.projectId||'';feedback(stat,mode==='cloud'?'Scenario saved to your private workspace.':'Scenario saved in this browser.','ok');}catch(err){feedback(stat,err.message,'error');}finally{b.disabled=false;}}));
   row.append(button('Delete saved',async e=>{if(!current||!confirm('Delete this saved scenario?'))return;const b=e.currentTarget;b.disabled=true;try{await mutate(w=>w.scenarios[module]=w.scenarios[module].filter(s=>s.id!==current));load('');feedback(stat,'Scenario deleted.','ok');}catch(err){feedback(stat,err.message,'error');}finally{b.disabled=false;}},'secondary'));
   options();const query=new URLSearchParams(location.search).get('scenario');if(query&&get().scenarios[module].some(s=>s.id===query))load(query);else feedback(stat,'Name and save scenarios here. Save a Trackstar portfolio first to link a project.');
  });
 }
 window.Basepath={ready,get,mutate,reset,setDirty,feedback,download,button,esc,api,portfolioControls,scenarioControls,mode:()=>mode,cloudReady:()=>cloudReady};
})();
