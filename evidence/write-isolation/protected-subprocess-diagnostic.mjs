
// Engineering probe for the pinned Windows Node runtime under AppContainer.
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
import {randomUUID} from 'node:crypto';
import {createServer, createConnection} from 'node:net';
import {once} from 'node:events';

function note(message) {
  fs.writeSync(2, '[local-subprocess] '+message+'\n');
}

async function localPipePair() {
  const name = '\\\\?\\pipe\\LOCAL\\StudioRC01-' + randomUUID();
  const server = createServer();
  server.listen(name);
  await once(server, 'listening');
  const accepted = once(server, 'connection');
  const owner = createConnection(name);
  const [[inherited]] = await Promise.all([accepted, once(owner, 'connect')]);
  server.close();
  owner.unref();
  inherited.unref();
  return {owner,inherited};
}

function descriptorList(value) {
  if (Array.isArray(value)) {
    return Array.from({length:Math.max(3,value.length)}, (_, index) =>
      value[index] ?? (index < 3 ? 'pipe' : 'ignore'));
  }
  return Array(3).fill(value || 'pipe');
}

const isPipe = descriptor => descriptor === 'pipe' || descriptor === 'overlapped';
const stockAsync = childProcess.ChildProcess.prototype.spawn;
const stockSync = childProcess.spawnSync;
const maxPool = 24;
const reserved = await Promise.all(Array.from({length:maxPool},localPipePair));

childProcess.ChildProcess.prototype.spawn = function(options) {
  const descriptors = descriptorList(options.stdio);
  if (descriptors.includes('ipc')) {
    throw new Error('Protected subprocess diagnostic does not supply Node IPC channels');
  }
  const count = descriptors.filter(isPipe).length;
  if (count===0) return stockAsync.call(this,options);
  if (count>reserved.length) throw new Error('Protected subprocess diagnostic socket pool exhausted');
  const entries = descriptors.map(value=>isPipe(value) ? reserved.pop() : null);
  let installed = false;
  try {
    const stdio = descriptors.map((value,index)=>entries[index]?.inherited ?? value);
    note(path.basename(options.file)+' using '+count+' local streams');
    const status = stockAsync.call(this,{...options,stdio});
    if (!this.pid) return status;
    entries.forEach((entry,index) => {
      if (!entry) return;
      const {owner} = entry;
      this.stdio[index]=owner;
      if (index===0) this.stdin=owner;
      if (index===1) this.stdout=owner;
      if (index===2) this.stderr=owner;
      owner.ref();
      if (index>0) {
        this._closesNeeded++;
        owner.once('close',()=>{
          this._closesGot++;
          if (this._closesGot===this._closesNeeded) this.emit('close',this.exitCode,this.signalCode);
        });
      }
    });
    installed = true;
    return status;
  } finally {
    for (const entry of entries) {
      entry?.inherited.destroy();
      if (!installed) entry?.owner.destroy();
    }
  }
};

function syncWithFiles(file,args=[],options={}) {
  if (!Array.isArray(args)) {
    options=args;
    args=[];
  }
  const descriptors = descriptorList(options.stdio);
  if (descriptors.includes('ipc')) throw new Error('Synchronous Node IPC is unsupported');
  if (!descriptors.some(isPipe)) return stockSync(file,args,options);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'rc01-subprocess-'));
  const streams = new Map();
  const {input,encoding,maxBuffer=1024*1024,...settings} = options;
  try {
    const stdio = descriptors.map((value,index) => {
      if (!isPipe(value)) return value;
      if (index===0 && input===undefined) return 'ignore';
      const source = path.join(temp,String(index));
      const fd = fs.openSync(source,index===0 ? 'w+' : 'w');
      streams.set(index,{fd,source});
      if (index===0 && input!==undefined) {
        fs.writeFileSync(source,input,{encoding:encoding==='buffer' ? undefined : encoding});
      }
      return fd;
    });
    const answer=stockSync(file,args,{...settings,stdio});
    const outputs=descriptors.map((_,index)=>{
      if (index===0 || !streams.has(index)) return null;
      const {source}=streams.get(index);
      if (fs.statSync(source).size>maxBuffer) {
        answer.error=Object.assign(new Error('Protected subprocess output exceeded maxBuffer'),{code:'ENOBUFS'});
        return null;
      }
      const data=fs.readFileSync(source);
      return encoding && encoding!=='buffer' ? data.toString(encoding) : data;
    });
    return {...answer,output:outputs,stdout:outputs[1],stderr:outputs[2]};
  } finally {
    for (const {fd,source} of streams.values()) {
      fs.closeSync(fd);
      fs.unlinkSync(source);
    }
    fs.rmdirSync(temp);
  }
}

function checked(result,file) {
  if (result.stderr?.length) process.stderr.write(result.stderr);
  if (result.error || result.signal || result.status!==0) {
    throw Object.assign(result.error ?? new Error('Command failed: '+file),result);
  }
  return result.stdout;
}

childProcess.spawnSync=syncWithFiles;
childProcess.execFileSync=(file,args,options)=>checked(syncWithFiles(file,args,options),file);
childProcess.execSync=(command,options={})=>checked(syncWithFiles(command,[],{...options,shell:options.shell||true}),command);
syncBuiltinESMExports();
note('diagnostic ready with '+maxPool+' local pipes');
