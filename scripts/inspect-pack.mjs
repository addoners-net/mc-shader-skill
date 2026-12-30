#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const EXTS = new Set(['.fsh','.vsh','.gsh','.csh','.tcs','.tes','.glsl','.vert','.frag']);
const STAGES = new Set(['.fsh','.vsh','.gsh','.csh','.tcs','.tes','.vert','.frag']);
const MAX_FILE = 4 * 1024 * 1024;
const MAX_FILES = 25000;
const slash = p => p.split(path.sep).join('/');
function walk(root) {
  const files = [];
  const queue = [root];
  while (queue.length) {
    const dir = queue.pop();
    for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
      if(e.isSymbolicLink() || e.name.startsWith('.') || ['node_modules','__pycache__'].includes(e.name)) continue;
      const p = path.join(dir,e.name);
      if(e.isDirectory()) queue.push(p);
      else if(e.isFile()) {
        if(files.length >= MAX_FILES) throw new Error('Too many files; point at the relevant pack directory');
        files.push(slash(path.relative(root,p)));
      }
    }
  }
  return files.sort();
}
const read = (root, rel) => {
  const p = path.join(root,rel);
  if(fs.statSync(p).size > MAX_FILE) throw new Error('Text file exceeds scan limit: '+rel);
  return fs.readFileSync(p,'utf8');
};
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\r\n]/g,' ')).replace(/\/\/[^\r\n]*/g,m=>' '.repeat(m.length));
const matches = (s,re) => [...s.matchAll(re)];
const unique = a => [...new Set(a)].sort();
export function inspect(input,{details=false}={}) {
  const abs = fs.realpathSync(input);
  if(!fs.statSync(abs).isDirectory()) throw new Error('Expected extracted directory, not an archive or file.');
  const isShadersDir = path.basename(abs).toLowerCase()==='shaders';
  const root = isShadersDir ? path.dirname(abs) : abs;
  const all = walk(root);
  const embeddedRoots = unique(all.filter(p=>/^shaders\/.+\/shaders\/shaders\.properties$/.test(p)).map(p=>p.slice(0,-'/shaders.properties'.length)));
  const shaderFiles = all.filter(p=>p.startsWith('shaders/') && EXTS.has(path.posix.extname(p).toLowerCase()) &&
    !embeddedRoots.some(nested=>p.startsWith(nested+'/')));
  const resourceFiles = all.filter(p=>/^assets\/[^/]+\/(?:shaders|post_effect)\//.test(p));
  const kind = shaderFiles.length && resourceFiles.length ? 'mixed' : shaderFiles.length ? 'shaderpack' : resourceFiles.length ? 'vanilla-resource-pack' : 'unknown';
  const relevant = [...shaderFiles,...resourceFiles.filter(p=>EXTS.has(path.posix.extname(p).toLowerCase()))].sort();
  const exact = new Set(all), lower = new Map();
  for(const p of all){const k=p.toLowerCase();if(!lower.has(k))lower.set(k,[]);lower.get(k).push(p)}
  const warnings=[], unresolved=[], caseMismatches=[], edges={}, units=[];
  for(const [k,v] of lower) if(v.length>1 && v.some(p=>relevant.includes(p))) warnings.push({kind:'case-collision',paths:v});
  for(const p of relevant){
    let raw;
    try{raw=read(root,p)}catch(e){warnings.push({kind:'read-failure',file:p,message:e.message});continue}
    const code=stripComments(raw), refs=[], dependencies=[];
    const dir=path.posix.dirname(p);
    for(const m of matches(code,/^\s*#\s*(include|moj_import)\s+["<]([^">\r\n]+)[">]/gm)){
      const line=code.slice(0,m.index).split('\n').length;
      const spec=m[2], type=m[1];
      if(type==='moj_import') {
        refs.push({type,spec,line,status:'vanilla-import-verify-against-target'});continue;
      }
      let target;
      if(spec.startsWith('/')){
        target=p.startsWith('shaders/') ? 'shaders/'+spec.slice(1) : spec.slice(1);
      }else target=path.posix.join(dir,spec);
      target=path.posix.normalize(target);
      let status='resolved';
      if(target.startsWith('../')||path.posix.isAbsolute(target)||
         (p.startsWith('shaders/')&&!target.startsWith('shaders/'))){
        status='outside-root'; unresolved.push({file:p,line,spec,target,status});
      }else if(!exact.has(target)){
        if(lower.has(target.toLowerCase())){
          status='case-mismatch';caseMismatches.push({file:p,line,spec,target,actual:lower.get(target.toLowerCase())});
        }else{status='unresolved';unresolved.push({file:p,line,spec,target,status})}
      }else dependencies.push(target);
      refs.push({type,spec,line,target,status});
    }
    edges[p]=unique(dependencies);
    const version=matches(code,/^\s*#\s*version\s+([^\r\n]+)/gm).map(m=>m[1].trim());
    const renderTargets=matches(raw,/\/\*\s*(DRAWBUFFERS|RENDERTARGETS)\s*:\s*([^*]+)\*\//g).map(m=>({directive:m[1],value:m[2].trim()}));
    const samplers=unique(matches(code,/\buniform\s+(?:(?:lowp|mediump|highp)\s+)?([iu]?sampler\w+|[iu]?image\w+)\s+([A-Za-z_]\w*)/g).map(m=>m[2]+':'+m[1]));
    const outputs=unique(matches(code,/\b(?:gl_FragData\s*\[\s*\d+\s*\]|gl_FragColor|gl_FragDepth)/g).map(m=>m[0].replace(/\s/g,'')));
    const stage=STAGES.has(path.posix.extname(p).toLowerCase());
    units.push({file:p,stage,version,renderTargets,samplers,outputs,includes:refs});
  }
  const cycles=[], seen=new Set(), active=new Set(), chain=[];
  function visit(p) {
    if(active.has(p)){cycles.push([...chain.slice(chain.indexOf(p)),p]);return}
    if(seen.has(p))return;
    active.add(p);chain.push(p);
    for(const n of edges[p]??[])if(n in edges)visit(n);
    chain.pop();active.delete(p);seen.add(p);
  }
  for(const p of Object.keys(edges))visit(p);
  const groups={};
  for(const u of units){
    if(!u.stage)continue;
    const key=u.file.slice(0,-path.posix.extname(u.file).length);
    (groups[key]??=[]).push(path.posix.extname(u.file).slice(1));
  }
  const programs=Object.entries(groups).map(([program,stages])=>({program,stages:unique(stages)}));
  const config={profiles:{},screens:{},programs:{},textureBindings:{},rendering:{},featureFlags:{},dimensions:{}};
  function loadProps(rel){
    if(!exact.has(rel))return;
    let value;
    try{value=read(root,rel)}catch(e){warnings.push({kind:'read-failure',file:rel,message:e.message});return}
    const lines=value.replace(/\\\r?\n[ \t]*/g,' ').split(/\r?\n/);
    for(const line of lines){
      const m=line.match(/^\s*([^#!\s][^=]*?)\s*=\s*(.*?)\s*$/);
      if(!m)continue;
      const key=m[1], val=m[2];
      const insert=(obj)=>{(obj[key]??=[]).push(val)};
      if(key.startsWith('profile.'))insert(config.profiles);
      else if(key==='screen'||key.startsWith('screen.')||key==='sliders')insert(config.screens);
      else if(key.startsWith('program.'))insert(config.programs);
      else if(/^(?:texture\.|customTexture\.|image\.)/.test(key))insert(config.textureBindings);
      else if(/^(?:flip\.|size\.|blend\.|alphaTest\.|depth\.|buffer\.)/.test(key))insert(config.rendering);
      else if(key.startsWith('iris.features.'))insert(config.featureFlags);
      else if(key.startsWith('dimension.'))insert(config.dimensions);
    }
  }
  loadProps('shaders/shaders.properties');loadProps('shaders/dimension.properties');
  const packMeta=exact.has('pack.mcmeta') ? 'present (inspect version schema)' : 'not found';
  if(kind==='unknown')warnings.push({kind:'no-recognized-pack-layout'});
  return {schemaVersion:1,kind,root,packMeta,counts:{files:all.length,shaderSources:units.length,programs:programs.length,resourceShaderFiles:resourceFiles.length},
    glslVersions:unique(units.flatMap(u=>u.version)),profiles:Object.keys(config.profiles),
    dimensionFolders:unique(shaderFiles.map(p=>p.split('/')[1]).filter(p=>/^world-?\d+$/.test(p))),
    embeddedShaderTreesExcluded:embeddedRoots,unresolvedIncludes:unresolved,caseMismatches,cycles,warnings,
    ...(details?{config,programs,units}:{}),
    limitations:['Static text scan only. Embedded packs with their own shaders.properties are excluded; inspect each separately. No preprocessor evaluation or active pass resolution. Conditional includes may be inactive; cycles can be guarded. Samplers/outputs are lexical declarations, not runtime binding proof. Vanilla imports require target client assets. No compiler, game or performance test.']};
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const p=process.argv.slice(2).find(a=>!a.startsWith('--'));
    if(!p)throw new Error('Usage: node inspect-pack.mjs <extracted-pack-directory> [--details] [--strict]');
    const result=inspect(p,{details:process.argv.includes('--details')});
    console.log(JSON.stringify(result,null,2));
    if(process.argv.includes('--strict') && (result.kind==='unknown'||result.unresolvedIncludes.length||result.caseMismatches.length||result.cycles.length||result.warnings.some(w=>w.kind==='read-failure'||w.kind==='case-collision')))process.exitCode=1;
  }catch(e){console.error(e.message);process.exitCode=2}
}
