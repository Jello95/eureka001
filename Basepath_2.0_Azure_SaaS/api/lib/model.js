'use strict';
const crypto = require('node:crypto');
const MAX_BYTES = 300_000;
class AppError extends Error { constructor(status,message){super(message);this.status=status;} }
const invalid = () => {throw new AppError(400,'Invalid workspace data. Check field lengths, values and record limits.');};
const isObj = x=>x!==null && typeof x==='object' && !Array.isArray(x);
const str=(x,max=200)=>typeof x==='string'&&x.length<=max;
const num=(x,min=0,max=1e12)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const id=x=>str(x,80)&&/^[a-zA-Z0-9_-]+$/.test(x);
const date=x=>x===''||(str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x);
const statuses=['Not started','In progress','Drafted','Not scheduled','Complete','Blocked','Not applicable'];
const groups={HDFC:['Sponsor Review','Legal Review'],FMS:['Create an FMS ID'],OMB:['Certificate to Proceed','Program Review','External Review'],BLDS:['Pre Scoping','Design Consultation','DC Meeting'],eBLDS:['Environmental Submission','Environmental Review'],'C&U':['Credit Memo','Program Review','Underwriting Review','AC Level Review'],IRU:['Sponsor Review','Tax Memo'],Legal:['Regulatory Agreement','External Review','Program Documents']};
const expected=new Set(Object.entries(groups).flatMap(([g,ns])=>ns.map(n=>g+'\0'+n)));
const polyFields=['units','acq','rehab','closing','market','work','tax','expenses','vac','ltc','rate','dscr','coc','amort','reduction'];
const verFields=['units','tax','share','payment','rent','cost'];
function validatePortfolio(p){
  if(p===null)return;
  if(!Array.isArray(p)||p.length<1||p.length>75||new Set(p.map(x=>x?.id)).size!==p.length)invalid();
  for(const x of p){
    if(!isObj(x)||!id(x.id)||!str(x.name,150)||!str(x.pm,100)||!date(x.asof)||!x.asof||!date(x.target)||!date(x.works)||!num(x.buffer,0,3650)||typeof x.dependency!=='boolean'||!Array.isArray(x.tasks)||x.tasks.length!==expected.size)invalid();
    const seen=new Set();
    for(const t of x.tasks){
      if(!isObj(t)||!expected.has(t.g+'\0'+t.name)||seen.has(t.g+'\0'+t.name)||!statuses.includes(t.status)||!str(t.note,500)||!(t.days===null||num(t.days,0,3650)))invalid();
      seen.add(t.g+'\0'+t.name);
    }
  }
}
function validateScenario(s,module){
  if(!isObj(s)||!id(s.id)||!str(s.title,120)||!s.title.trim()||!(s.projectId===null||id(s.projectId))||!str(s.updatedAt,30)||!isObj(s.state))invalid();
  const st=s.state;
  if(module==='polygov'){
    if(![0,1,2].includes(st.region)||![0,1,2].includes(st.treatment)||!str(st.name,150)||!isObj(st.values)||Object.keys(st.values).length!==polyFields.length||!polyFields.every(k=>num(st.values[k],0,['vac','ltc','reduction'].includes(k)?100:1e12)))invalid();
  }else{
    if(!['ca','ny'].includes(st.region)||!isObj(st.values)||Object.keys(st.values).length!==verFields.length||!verFields.every(k=>num(st.values[k],0,k==='share'?100:1e12))||!Array.isArray(st.eligibility)||st.eligibility.length!==3||!st.eligibility.every(x=>['Not confirmed','Confirmed','No'].includes(x))||!Array.isArray(st.durations)||st.durations.length!==5||!st.durations.every(x=>num(x,1,18))||!Array.isArray(st.checks)||st.checks.length!==12||!st.checks.every(x=>typeof x==='boolean')||typeof st.overlap!=='boolean')invalid();
  }
}
function blank(){return {portfolio:null,seasonStart:'2027-01',scenarios:{polygov:[],veritax:[]},lessons:[]};}
function validateWorkspace(w){
  if(!isObj(w)||Buffer.byteLength(JSON.stringify(w))>MAX_BYTES||!str(w.seasonStart,7)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(w.seasonStart)||!isObj(w.scenarios)||!Array.isArray(w.lessons)||w.lessons.length>3||new Set(w.lessons).size!==w.lessons.length||!w.lessons.every(x=>['policy','readiness','closing'].includes(x)))invalid();
  validatePortfolio(w.portfolio);
  for(const m of ['polygov','veritax']){
    const a=w.scenarios[m];if(!Array.isArray(a)||a.length>30||new Set(a.map(x=>x?.id)).size!==a.length)invalid();
    for(const s of a)validateScenario(s,m);
  }
  return w;
}
function principal(req){
  try{
    const raw=req.headers?.['x-ms-client-principal'];if(!raw||raw.length>10000)return null;
    const p=JSON.parse(Buffer.from(raw,'base64').toString('utf8'));
    if(!str(p.userId,200)||!p.userId||!['aad','github'].includes(p.identityProvider)||!Array.isArray(p.userRoles)||!p.userRoles.includes('authenticated'))return null;
    return {key:crypto.createHash('sha256').update(p.identityProvider+'\0'+p.userId).digest('hex'),pilot:p.userRoles.includes('pilot')};
  }catch{return null;}
}
module.exports={AppError,MAX_BYTES,blank,validateWorkspace,validatePortfolio,principal};
