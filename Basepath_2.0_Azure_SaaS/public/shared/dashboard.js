'use strict';
const $=id=>document.getElementById(id), e=Basepath.esc;
function render(){
 const w=Basepath.get(),portfolio=w.portfolio||[],a=w.scenarios.polygov,b=w.scenarios.veritax;
 const linked=[...a,...b].filter(s=>s.projectId&&portfolio.some(p=>p.id===s.projectId)).length;
 $('metrics').innerHTML=[['Saved projects',portfolio.length],['Saved scenarios',a.length+b.length],['Linked scenarios',linked],['Academy progress',w.lessons.length+'/3']].map(([n,v])=>'<div class="bp-card"><span class="bp-muted">'+n+'</span><strong class="bp-value">'+v+'</strong></div>').join('');
 $('projects').innerHTML=portfolio.length?portfolio.slice(0,8).map(p=>'<li><div><strong>'+e(p.name)+'</strong><div class="bp-muted">'+e(p.pm)+' · '+[...a,...b].filter(x=>x.projectId===p.id).length+' linked scenario(s)</div></div><a href="/trackstar/?project='+encodeURIComponent(p.id)+'">Open ↗</a></li>').join(''):'<li><span class="bp-muted">No saved portfolio. Trackstar includes a ready-to-use 25-project demo.</span><a href="/trackstar/">Open Trackstar</a></li>';
 if(portfolio.length>8)$('projects').insertAdjacentHTML('beforeend','<li><a href="/trackstar/">View all '+portfolio.length+' projects</a></li>');
 const s=[...a.map(x=>({...x,module:'polygov'})),...b.map(x=>({...x,module:'veritax'}))].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 $('scenarios').innerHTML=s.length?s.slice(0,12).map(x=>'<li><div><strong>'+e(x.title)+'</strong><div class="bp-muted">'+e(x.module==='polygov'?'Polygov':'Veritax')+' · '+e(portfolio.find(p=>p.id===x.projectId)?.name||'Unlinked')+'</div></div><a href="/'+x.module+'/?scenario='+encodeURIComponent(x.id)+'">Open ↗</a></li>').join(''):'<li class="bp-muted">No saved scenarios. Open Polygov or Veritax and save your first model.</li>';
}
Basepath.ready.then(()=>{render();$('export').onclick=()=>Basepath.download('basepath-workspace.json',Basepath.get());$('delete').onclick=async()=>{if(!confirm('Permanently delete saved workspace data? Export a backup first.'))return;$('delete').disabled=true;try{await Basepath.reset();render();Basepath.feedback($('status'),'Saved workspace deleted.','ok');}catch(err){Basepath.feedback($('status'),err.message,'error');}finally{$('delete').disabled=false;}};});
