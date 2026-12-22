const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
for(const root of ['public','api','scripts','tests'])for(const f of fs.readdirSync(root,{recursive:true})){const p=path.join(root,f);if(p.endsWith('.js')&&!p.includes('node_modules'))execFileSync(process.execPath,['--check',p],{stdio:'inherit'});}
console.log('All application JavaScript syntax checks passed.');
