import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
function probePid(pid){
 if(!Number.isInteger(pid)||pid<=0)return 'UNRECORDED';
 try{process.kill(pid,0);return 'PRESENT';}
 catch(error){return error.code==='ESRCH'?'ABSENT':'UNVERIFIED';}
}
function alive(pid){return ['PRESENT','UNVERIFIED'].includes(probePid(pid));}
export function inspectHeavyJob(root){
 const file=path.join(fs.realpathSync(root),'10_Temporary','heavy-job.json');
 let record;
 try{record=JSON.parse(fs.readFileSync(file,'utf8'));}
 catch(error){return {status:error.code==='ENOENT'?'NO_LEASE':'LEASE_UNREADABLE'};}
 if(!record||record.schemaVersion!==1||!Number.isInteger(record.pid)||record.pid<=0||
    typeof record.operation!=='string'||!record.operation.trim())return {status:'LEASE_UNREADABLE'};
 const owner={pid:record.pid,status:probePid(record.pid)};
 const child=Number.isInteger(record.childPid)&&record.childPid>0?{pid:record.childPid,status:probePid(record.childPid)}:null;
 const observed=[owner.status,child?.status];
 let status='NO_RECORDED_PID_FOUND';
 if(record.cleanupRequired===true)status='CLEANUP_REQUIRED';
 else if(observed.includes('PRESENT'))status='PID_PRESENT';
 else if(observed.includes('UNVERIFIED'))status='PID_UNVERIFIED';
 return {status,operation:record.operation,owner,child,
   scope:'Recorded PID presence only. A reused PID or unrecorded browser child requires separate ownership verification.'};
}
export function acquireHeavyJob(root,operation){const directory=path.join(fs.realpathSync(root),'10_Temporary');fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'heavy-job.json');if(fs.existsSync(file)){const old=JSON.parse(fs.readFileSync(file,'utf8'));if(alive(old.pid)||alive(old.childPid))throw Error('Heavy operation already active: '+old.operation+' (pid '+old.pid+')');throw Error('Stale heavy-job record requires verified recovery before a new operation');}const token=crypto.randomUUID();const record={schemaVersion:1,pid:process.pid,childPid:null,operation,token,startedUTC:new Date().toISOString()};const fd=fs.openSync(file,'wx');try{fs.writeFileSync(fd,JSON.stringify(record,null,2));}finally{fs.closeSync(fd);}return {retainForCleanup(details){if(!fs.existsSync(file)||JSON.parse(fs.readFileSync(file,'utf8')).token!==token)throw Error('Heavy lease ownership changed');record.cleanupRequired=true;record.cleanupDetails=details;fs.writeFileSync(file,JSON.stringify(record,null,2));},updateChild(pid){if(!Number.isInteger(pid))return;record.childPid=pid;fs.writeFileSync(file,JSON.stringify(record,null,2));},release(){if(fs.existsSync(file)&&JSON.parse(fs.readFileSync(file,'utf8')).token===token)fs.unlinkSync(file);}};}
