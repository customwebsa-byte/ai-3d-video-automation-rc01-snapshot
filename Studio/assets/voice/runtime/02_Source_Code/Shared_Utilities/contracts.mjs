import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const digest=value=>crypto.createHash('sha256').update(canonical(value)).digest('hex');
function canonical(value){
 if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 throw Error('Expected JSON data');
}
export function containedPath(root,relative){
 if(typeof relative!=='string'||!relative||relative.includes(':')||relative.includes('\0')||path.isAbsolute(relative))throw Error('Expected root-relative path');
 const base=fs.realpathSync(root), destination=path.resolve(base,relative), rel=path.relative(base,destination);
 if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('Path escapes root');
 let ancestor=destination;while(!fs.existsSync(ancestor)){const parent=path.dirname(ancestor);if(parent===ancestor)throw Error('Missing root');ancestor=parent;}
 const resolved=fs.realpathSync(ancestor), physical=path.relative(base,resolved);
 if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Link escapes root');
 return destination;
}
export function approvalGate(plan,prototype,receipt){
 if(!prototype||!/^[a-f0-9]{64}$/.test(prototype.sha256||''))return {allowed:false,reason:'Missing prototype hash'};
 if(prototype.planDigest!==digest(plan))return {allowed:false,reason:'Prototype is stale'};
 if(!receipt||receipt.decision!=='approved'||receipt.actor!=='human'||!receipt.messageReference?.trim())return {allowed:false,reason:'Explicit human approval record required'};
 if(receipt.planDigest!==digest(plan)||receipt.prototypeSha256!==prototype.sha256)return {allowed:false,reason:'Approval is stale'};
 return {allowed:true,reason:'Approval matches supplied content'};
}
// A gate validates evidence linkage, not the authenticity of a user message.
// Only the Codex orchestrator may record approval from a real user message; no auto-approve command exists.
export function validateProfile(p,mode){
 if(!['prototype','final'].includes(mode))throw Error('Unknown render mode');
 if(!Number.isInteger(p.width)||p.width<=0||!Number.isInteger(p.height)||p.height<=0||!Number.isInteger(p.fps)||p.fps<=0||!Number.isInteger(p.durationFrames)||p.durationFrames<=0)throw Error('Invalid dimensions or timing');
 const m=p[mode];if(!m||typeof m.subtitles!=='boolean'||typeof m.diagnostics!=='boolean'||!Number.isFinite(m.scale)||m.scale<=0||m.scale>1)throw Error('Invalid render options');
 if(mode==='final'&&(m.subtitles||m.diagnostics))throw Error('Final subtitles and diagnostics forbidden');
 if(mode==='prototype'&&!m.subtitles)throw Error('Prototype captions required');return true;
}
export function validateRegistry(registry){
 const valid=new Set(['PASS','FAIL','PARTIAL','BLOCKED','NOT TESTED']),ids=new Set();
 if(registry.schemaVersion!==1||!Array.isArray(registry.requirements)||!registry.requirements.length)throw Error('Invalid registry');
 for(const r of registry.requirements){if(!/^REQ-[A-Z]+-\d{3}$/.test(r.id)||ids.has(r.id))throw Error('Invalid or duplicate requirement ID');ids.add(r.id);if(!valid.has(r.status)||!r.description||!r.acceptance||!Number.isInteger(r.phase)||!Array.isArray(r.evidence))throw Error('Missing acceptance contract');if(!Array.isArray(r.sourceSections)||!r.sourceSections.length||r.sourceSections.some(s=>typeof s!=='string'||!s.trim()))throw Error('Missing source traceability');if(r.status==='PASS'&&!r.evidence.length)throw Error('PASS requires evidence');}return true;
}
export function verifyArchitectureSource(root,receipt){
 const precedence=['Direct latest user instructions','USER_OVERRIDES.md','MASTER_ARCHITECTURE_v1.md'];
 if(!Array.isArray(receipt?.precedence)||digest(receipt.precedence)!==digest(precedence)||
    !/^[a-f0-9]{64}$/.test(receipt.sha256??'')||!Number.isSafeInteger(receipt.bytes)||receipt.bytes<1){
  throw Error('Invalid architecture source receipt or precedence');
 }
 const file=containedPath(root,'00_Project_Control/Architecture/MASTER_ARCHITECTURE_v1.md');
 const bytes=fs.readFileSync(file);
 if(bytes.length!==receipt.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==receipt.sha256){
  throw Error('Archived master architecture differs from its source receipt');
 }
 return receipt.sha256;
}
export function verifyRegistryEvidence(root,registry){
 validateRegistry(registry);
 let checked=0;
 for(const requirement of registry.requirements){
   for(const evidence of requirement.evidence){
     if(!evidence||!['type','location','scope'].every(key=>typeof evidence[key]==='string'&&evidence[key].trim())){
       throw Error('Invalid evidence record: '+requirement.id);
     }
     const file=containedPath(root,evidence.location);
     if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
       throw Error('Missing evidence file for '+requirement.id+': '+evidence.location);
     }
     checked++;
   }
 }
 return checked;
}
export function verifyKnowledgePromotion(root,entry){
 const {tests,review,guideSha256}=entry.evidence??{};
 if(!Array.isArray(tests)||!tests.length||
    tests.some(test=>test.status!=='PASS'||!test.artifact||!test.command||!/^[a-f0-9]{64}$/.test(test.sha256??''))||
    review?.status!=='APPROVED'||review.independent!==true||!review.reviewerContext||!review.report||
    !/^[a-f0-9]{64}$/.test(review.sha256??'')||!/^[a-f0-9]{64}$/.test(guideSha256??'')){
   throw Error('Validated entry lacks promotion evidence: '+entry.id);
 }
 for(const test of tests){
   const file=containedPath(root,test.artifact);
   if(!fs.statSync(file).isFile()||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==test.sha256){
     throw Error('Evidence digest mismatch: '+test.artifact);
   }
 }
 for(const [relative,expected] of [[entry.path,guideSha256],[review.report,review.sha256]]){
   const file=containedPath(root,relative);
   if(!fs.statSync(file).isFile()||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==expected){
     throw Error('Guide or review digest mismatch: '+relative);
   }
 }
 return tests.length+2;
}
export function searchKnowledge(root,catalog,query,{includeCandidates=false}={}){
 const tokens=query.toLowerCase().split(/\s+/).filter(Boolean);if(!tokens.length)return [];
 const results=catalog.entries.filter(e=>e.status==='policy'||e.status==='validated'||(includeCandidates&&e.status==='candidate')).map(e=>{
 const body=fs.readFileSync(containedPath(root,e.path),'utf8').toLowerCase();
 const meta=(e.title+' '+e.tags.join(' ')).toLowerCase();const score=tokens.reduce((n,t)=>n+(meta.includes(t)?4:0)+(body.includes(t)?1:0),0);return {...e,score};
 }).filter(e=>e.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,6);
 for(const entry of results)if(entry.status==='validated')verifyKnowledgePromotion(root,entry);
 return results;
}
export function promoteEntry(entry,{tests,review,guideSha256}={}){
 if(entry.status!=='candidate')throw Error('Only candidates may be promoted');
 if(!Array.isArray(tests)||!tests.length||tests.some(t=>t.status!=='PASS'||!t.artifact||!t.sha256||!t.command))throw Error('Executed evidence required');
 if(!review||review.status!=='APPROVED'||review.independent!==true||!review.reviewerContext||!review.report||!/^[a-f0-9]{64}$/.test(review.sha256??''))throw Error('Independent review required');
 if(!/^[a-f0-9]{64}$/.test(guideSha256??''))throw Error('Exact guide digest required');
 return {...entry,status:'validated',evidence:{tests,review,guideSha256}};
}
