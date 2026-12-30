#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const md=fs.readFileSync(path.join(root,'SKILL.md'),'utf8');
const errors=[];
const front=md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
if(!front)errors.push('Missing frontmatter');
else{
 const name=front[1].match(/^name:\s*(.+)$/m)?.[1]?.trim();
 const desc=front[1].match(/^description:\s*(.+)$/m)?.[1]?.trim();
 if(!name||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)||name.length>64)errors.push('Invalid skill name');
 if(!desc||desc.length>1024)errors.push('Invalid description');
}
if(md.includes('TODO')||md.includes('[TODO'))errors.push('Unfinished scaffold marker');
const docs=['SKILL.md',...fs.readdirSync(path.join(root,'references')).filter(f=>f.endsWith('.md')).map(f=>'references/'+f)];
for(const f of docs){
 const txt=fs.readFileSync(path.join(root,f),'utf8');
 for(const m of txt.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)){
   const link=m[1];
   if(/^(https?:|#|mailto:)/.test(link))continue;
   const target=path.join(root,path.dirname(f),link.split('#')[0]);
   if(!fs.existsSync(target))errors.push(f+' -> missing '+link);
 }
}
for(const f of ['scripts/inspect-pack.mjs','scripts/inspect-pack.test.mjs','LICENSE','CREDITS.md','agents/openai.yaml','scripts/audit-vanilla.mjs','scripts/audit-vanilla.test.mjs','scripts/compare-runs.mjs','scripts/compare-runs.test.mjs'])if(!fs.existsSync(path.join(root,f)))errors.push('Missing '+f);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
else console.log('Skill frontmatter, '+docs.length+' canonical documents, links and tooling: PASS');
