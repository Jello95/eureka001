'use strict';
const $=id=>document.getElementById(id);let records=[];
Basepath.ready.then(async()=>{
 const w=Basepath.get();records=['polygov','veritax'].flatMap(module=>w.scenarios[module].map(s=>({module,...s})));
 records.forEach((s,i)=>$('context').append(new Option(s.module+' · '+s.title,String(i))));
 (w.portfolio||[]).forEach(p=>{const tasks=p.tasks||[],active=tasks.filter(t=>!['Complete','Not applicable'].includes(t.status));const stats={totalTasks:tasks.length,complete:tasks.filter(t=>t.status==='Complete').length,blocked:tasks.filter(t=>t.status==='Blocked').length,unknownDurations:active.filter(t=>t.days===null).length,remainingDaysByProcess:Object.fromEntries([...new Set(tasks.map(t=>t.g))].map(g=>[g,active.filter(t=>t.g===g).reduce((sum,t)=>sum+(Number(t.days)||0),0)])),dependency:p.dependency,buffer:p.buffer};const i=records.length;records.push({module:'trackstar',state:stats});$('context').append(new Option('Trackstar · '+p.name,String(i)));});
 if(Basepath.mode()!=='cloud'||!Basepath.cloudReady()){Basepath.feedback($('status'),'AI requires an invited pilot account and working cloud storage.','error');return;}
 try{const info=await Basepath.api('status');if(!info.ai){Basepath.feedback($('status'),'Azure AI is not configured. Contact the pilot administrator.','error');return;}$('send').disabled=false;Basepath.feedback($('status'),'Ready. Daily limit: '+info.limits.user+' requests per invited user.','ok');}catch(err){Basepath.feedback($('status'),err.message,'error');}
});
$('ask').onsubmit=async e=>{
 e.preventDefault();if($('send').disabled)return;$('send').disabled=true;$('answer').textContent='Preparing response…';$('sources').replaceChildren();
 try{const r=$('context').value!==''?records[Number($('context').value)]:null;let context='';
 if(r){const st={...r.state};delete st.name;context=JSON.stringify({module:r.module,scenario:st});}
 const resp=await Basepath.api('assistant','POST',{question:$('question').value,context});$('answer').textContent=resp.answer;for(const s of resp.sources||[]){const p=document.createElement('p'),a=document.createElement('a');a.href=s.url;a.target='_blank';a.rel='noopener';a.textContent='['+s.id+'] '+s.title;p.append(a);$('sources').append(p);}Basepath.feedback($('status'),'Response received.','ok');
 }catch(err){$('answer').textContent='No response received.';Basepath.feedback($('status'),err.message,'error');}finally{$('send').disabled=false;}
};
