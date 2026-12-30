#!/usr/bin/env node
// Compare paired, warmed-up frame-time captures. No invented performance measurements.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const required=['minecraft','loader','backend','gpu','driver','resolution','scene','profile','settings','captureMethod'];
const percentile=(sorted,p)=>{const i=(sorted.length-1)*p, lo=Math.floor(i), hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo)};
const canonical=value=>Array.isArray(value)?'['+value.map(canonical).join(',')+']':value&&typeof value==='object'?'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}':JSON.stringify(value);
export function summarize(samples){
 if(!Array.isArray(samples)||samples.length<120||samples.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<=0))throw Error('Need at least 120 positive, finite millisecond samples per run');
 const s=[...samples].sort((a,b)=>a-b);
 return {frames:s.length,medianMs:percentile(s,.5),p95Ms:percentile(s,.95),p99Ms:percentile(s,.99)};
}
export function compare(base,candidate,{thresholdPercent=3}={}){
 if(!Number.isFinite(thresholdPercent)||thresholdPercent<0)throw Error('Invalid threshold');
 for(const key of required){
   if(base.environment?.[key]==null||candidate.environment?.[key]==null)throw Error('Missing environment field '+key);
   if(canonical(base.environment[key])!==canonical(candidate.environment[key]))throw Error('Non-comparable environment field '+key);
 }
 if(canonical(base.environment)!==canonical(candidate.environment))throw Error('Environment metadata differs');
 if(!Array.isArray(base.runs)||!Array.isArray(candidate.runs)||base.runs.length<3||base.runs.length!==candidate.runs.length)throw Error('Need at least 3 matching paired runs per build');
 const seen=new Set();
 const pairs=base.runs.map((b,i)=>{
   const c=candidate.runs[i];
   if(typeof b.id!=='string'||!b.id||b.id!==c.id||seen.has(b.id))throw Error('Run IDs must be unique and match in sequence');
   seen.add(b.id);
   if(b.warmedUp!==true||c.warmedUp!==true)throw Error('Both captures must be marked warmed up');
   const bStats=summarize(b.frameMs), cStats=summarize(c.frameMs);
   const delta=Object.fromEntries(['medianMs','p95Ms','p99Ms'].map(k=>[k,100*(cStats[k]-bStats[k])/bStats[k]]));
   return {id:b.id,baseline:bStats,candidate:cStats,deltaPercent:delta};
 });
 const metrics=['medianMs','p95Ms','p99Ms'];
 const aggregate=Object.fromEntries(metrics.map(k=>[k,percentile(pairs.map(r=>r.deltaPercent[k]).sort((a,b)=>a-b),.5)]));
 const classify=k=>pairs.every(p=>p.deltaPercent[k]<-thresholdPercent)?'consistent-improvement':pairs.every(p=>p.deltaPercent[k]>thresholdPercent)?'consistent-regression':'mixed-or-within-threshold';
 return {thresholdPercent,pairs,medianOfPairedPercentChanges:aggregate,consistency:Object.fromEntries(metrics.map(k=>[k,classify(k)])),
   limitations:['Descriptive paired comparison, not statistical significance.','Negative delta means lower frame time. No GPU vs CPU attribution, visual-quality judgment or claimed portability.','Metadata equality does not independently verify identical capture conditions.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const [a,b,t]=process.argv.slice(2);
  if(!a||!b)throw Error('Usage: node compare-runs.mjs baseline.json candidate.json [threshold-percent]');
  const load=p=>{if(fs.statSync(p).size>128*1024*1024)throw Error('Capture file too large');return JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))};
  console.log(JSON.stringify(compare(load(a),load(b),{thresholdPercent:t==null?3:Number(t)}),null,2));
 }catch(e){console.error(e.message);process.exitCode=2}
}