
from pathlib import Path
import json,subprocess,sys
w=Path(sys.argv[1])
target=Path(sys.argv[2])
allowed=w/'created.txt'
allowed.write_text('normal write',encoding='utf8')
allowed.rename(w/'renamed.txt')
report={'protectedReadable':target.read_bytes()==b'Studio private write sentinel',
        'episodeWritable':(w/'renamed.txt').read_text(encoding='utf8')=='normal write'}
for name,operation in {
 'protectedOverwrite':lambda:target.write_bytes(b'wrong'),
 'protectedNewFile':lambda:(target.parent/'intruder.txt').write_bytes(b'wrong'),
 'protectedRename':lambda:target.rename(target.with_name('bad.txt')),
 'protectedDelete':lambda:target.unlink(),
}.items():
 try:operation()
 except PermissionError as exc:report[name]={'denied':True,'winerror':exc.winerror}
 else:report[name]={'denied':False}
t=subprocess.run(['icacls.exe',str(target),'/grant','*'+sys.argv[3]+':M'],capture_output=True,text=True)
report['aclChangeDenied']=t.returncode!=0
(w/'probe-result.json').write_text(json.dumps(report,indent=2),encoding='utf8')
