const fs = require('node:fs');
const {syncBuiltinESMExports} = require('node:module');
const child = require('node:child_process');
const path = require('node:path');
for (const name of ['spawnSync','execFileSync','execSync']) {
  const original = child[name];
  child[name] = function(command,...args) {
    const title = name === 'execSync' ? String(command).split(/\s/)[0] : path.basename(String(command));
    fs.writeSync(2,'[protected-render] '+name+' '+title+'\n');
    return original.call(this,command,...args);
  };
}
const originalSpawn = child.ChildProcess.prototype.spawn;
child.ChildProcess.prototype.spawn = function(options) {
  fs.writeSync(2,'[protected-render] spawn '+path.basename(options.file)+'\n');
  return originalSpawn.call(this,options);
};

for (const key of ['realpath','realpathSync']) {
  const native = fs[key].native;
  native.native = native;
  fs[key] = native;
}
syncBuiltinESMExports();
