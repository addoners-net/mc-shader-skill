#!/usr/bin/env node
// Static vanilla asset inventory. Intentionally not a Minecraft schema validator or compiler.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const reShader=/^assets\/([^/]+)\/shaders\/(.+)$/;
const rePost=/^assets\/([^/]+)\/post_effect\/(.+\.json)$/;
const slash=s=>s.split(path.sep).join('/');
function inventory(input) {
  const root=fs.realpathSync(input), files=new Set(), queue=[root];
  if(!fs.statSync(root).isDirectory()) throw Error('Expected directory');
  while(queue.length){
    const dir=queue.pop();
    for(const f of fs.readdirSync(dir,{withFileTypes:true})){
      if(f.isSymbolicLink()||f.name.startsWith('.')) continue;
      const p=path.join(dir,f.name), rel=slash(path.relative(root,p));
      if(f.isDirectory()) {
        // Only scan the pack's relevant resource tree.
        if(rel==='assets'||rel.startsWith('assets/'))queue.push(p);
      } else if(f.isFile()){
        if(files.size>=100000)throw Error('Inventory exceeds 100,000 files');
        files.add(rel);
      }
    }
  }
  return {root,files};
}
function parseId(raw,defaultNs){
  if(typeof raw!=='string')return null;
  const parts=raw.split(':');
  const ns=parts.length===2?parts[0]:defaultNs, id=parts.at(-1);
  if(parts.length>2||!/^[a-z0-9_.-]+$/.test(ns)||!/^[a-z0-9_./-]+$/.test(id)||
      id.startsWith('/')||id.split('/').some(v=>v==='..'||v==='.'||!v))return null;
  return [ns,id];
}
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n\r]/g,' ')).replace(/\/\/[^\n\r]*/g,' ');
export function auditVanilla(input,{baseline}={}){
  const pack=inventory(input), base=baseline?inventory(baseline):null;
  if(base && ![...base.files].some(p=>reShader.test(p)))throw Error('Baseline must be an extracted client directory containing assets/<namespace>/shaders/');
  const issues=[], refs=[], documents=[], overrides=[], extra=[];
  const read=(tree,file)=>{
    const p=path.join(tree.root,file);
    if(fs.statSync(p).size>4*1024*1024)throw Error('Text file exceeds scan limit');
    return fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
  };
  const json=f=>{try{return JSON.parse(read(pack,f))}catch(e){issues.push({file:f,kind:'invalid-json',detail:e.message});return null}};
  const meta=pack.files.has('pack.mcmeta')?json('pack.mcmeta'):null;
  if(!pack.files.has('pack.mcmeta'))issues.push({file:'pack.mcmeta',kind:'metadata-missing'});
  if(meta && (typeof meta.pack!=='object'||!meta.pack||Array.isArray(meta.pack)))issues.push({file:'pack.mcmeta',kind:'missing-pack-object'});
  function ref(file,kind,value,candidates){
    if(!candidates.length){issues.push({file,kind:'invalid-reference',value});refs.push({file,kind,value,status:'invalid',candidates});return}
    const local=candidates.filter(c=>pack.files.has(c)), client=base?candidates.filter(c=>base.files.has(c)):[];
    const status=local.length?'local-candidate':client.length?'baseline-candidate':base?'not-found-in-inventory':'baseline-unavailable';
    refs.push({file,kind,value,status,candidates,local,client});
    if(base&&!local.length&&!client.length)issues.push({file,kind:'reference-not-found',value,candidates});
  }
  const files=[...pack.files].filter(p=>reShader.test(p)||rePost.test(p)).sort();
  for(const f of files){
    const match=f.match(reShader)||f.match(rePost), ns=match[1];
    if(base){(base.files.has(f)?overrides:extra).push(f)}
    if(/\.(fsh|vsh|glsl|gsh|csh)$/.test(f)){
      let code;try{code=strip(read(pack,f))}catch(e){issues.push({file:f,kind:'read-error',detail:e.message});continue}
      for(const m of code.matchAll(/^\s*#\s*moj_import\s+(?:<([^>\r\n]+)>|"([^"\r\n]+)")/gm)){
        const value=m[1]??m[2], id=parseId(value,ns);
        if(!id){ref(f,'moj_import',value,[]);continue}
        const [n,p]=id;
        const options=m[2]&&!value.includes(':')
          ?[path.posix.join(path.posix.dirname(f),p),'assets/'+n+'/shaders/include/'+p]
          :['assets/'+n+'/shaders/include/'+p];
        // Candidate resolution, not a promise of the client's preprocessor behavior.
        ref(f,'moj_import',value,[...new Set(options)]);
      }
      documents.push({file:f,type:'glsl',version:code.match(/^\s*#\s*version\s+([^\r\n]+)/m)?.[1]?.trim()??null,
        uniformBlocks:[...code.matchAll(/\buniform\s+([A-Za-z_]\w*)\s*\{/g)].map(m=>m[1])});
    }else if(f.endsWith('.json')){
      const obj=json(f);if(!obj||typeof obj!=='object'||Array.isArray(obj))continue;
      const keys=Object.keys(obj);
      const candidates=(value,ext)=>{
        const id=parseId(value,ns);if(!id)return [];
        const [n,p]=id, prefix='assets/'+n+'/shaders/', name=p.endsWith(ext)?p:p+ext;
        return [...new Set([prefix+name,prefix+'core/'+name,prefix+'program/'+name,prefix+'post/'+name])];
      };
      const scan=(o)=>{
        if(!o||typeof o!=='object')return;
        for(const [k,v] of Object.entries(o)){
          if(['vertex','vertex_shader','fragment','fragment_shader'].includes(k)&&typeof v==='string')
            ref(f,k,v,candidates(v,k.startsWith('vertex')?'.vsh':'.fsh'));
          if(k==='program'&&typeof v==='string')ref(f,k,v,candidates(v,'.json'));
          if(v&&typeof v==='object')scan(v);
        }
      };
      scan(obj);
      const targets=Array.isArray(obj.targets)?'array':obj.targets&&typeof obj.targets==='object'?'object':null;
      documents.push({file:f,type:'json',keys,targets,passes:Array.isArray(obj.passes)?obj.passes.length:null});
    }
  }
  return {schemaVersion:1,baselineSupplied:!!base,metadata:meta?.pack??null,overlays:meta?.overlays??null,
    counts:{shaderAssets:files.length,baselineOverrides:base?overrides.length:null,newAssets:base?extra.length:null},
    overrides,newAssets:extra,documents,references:refs,issues,
    limitations:['Only root assets are scanned. Overlay directories require a separately materialized active tree.','Candidates do not prove target-version import or JSON semantics. External mods/resource packs are not inspected.','No GLSL compilation, shader binding, runtime or performance verification.']};
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const args=process.argv.slice(2);
    if(!args[0]||args[0].startsWith('--'))throw Error('Usage: node audit-vanilla.mjs <pack-dir> [--baseline <client-dir>] [--strict]');
    const i=args.indexOf('--baseline');if(i!==-1&&(!args[i+1]||args[i+1].startsWith('--')))throw Error('Provide baseline directory');
    const result=auditVanilla(args[0],{baseline:i===-1?undefined:args[i+1]});
    console.log(JSON.stringify(result,null,2));
    if(args.includes('--strict')&&result.issues.length)process.exitCode=1;
  }catch(e){console.error(e.message);process.exitCode=2}
}