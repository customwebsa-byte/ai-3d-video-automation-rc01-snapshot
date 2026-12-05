from pathlib import Path
import json,tempfile,wave,importlib.util,contextlib,io,re
r=Path(__file__).resolve().parents[2];e=r/'references/evaluation';results=[]
for folder in sorted((e/'runs').iterdir()):
 metadata=json.loads((folder/'metadata.json').read_text(encoding='utf-8-sig'));condition=metadata['condition'];case=metadata['case'];source=json.loads((folder/'direction.json').read_text(encoding='utf-8'))
 module_path=(r/'archives/c7c9ca5eb670' if condition=='archived' else r)/'scripts/lock-direction.py'
 spec=importlib.util.spec_from_file_location('test_'+folder.name.replace('-','_'),module_path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 def text(v):return v if isinstance(v,str) else ' '.join(text(x) for x in v) if isinstance(v,list) else ''
 spoken=source.get('narration') if isinstance(source.get('narration'),str) else ' '.join(text(b.get('narration','')) for b in source.get('beats',[]));words=spoken.split()
 with tempfile.TemporaryDirectory(prefix='plan-schema-') as tmp:
  p=Path(tmp);(p/'voice').mkdir();(p/'direction.json').write_text(json.dumps(source),encoding='utf-8')
  with wave.open(str(p/'voice/voice.wav'),'wb') as w:w.setparams((1,2,48000,0,'NONE','not compressed'));w.writeframes(b'\0\0'*48000*65)
  (p/'voice/words.json').write_text(json.dumps([{'w':word,'s':i*64/max(1,len(words)),'e':(i+.8)*64/max(1,len(words))} for i,word in enumerate(words)]))
  try:
   with contextlib.redirect_stdout(io.StringIO()):packet=m.lock(p)
   result={'condition':condition,'case':case,'compilerAccepted':True,'cameraMode':packet['plan'].get('cameraMode','legacy'),'beats':len(packet['plan']['beats'])}
  except Exception as error:result={'condition':condition,'case':case,'compilerAccepted':False,'error':type(error).__name__+': '+str(error)}
  results.append(result)
(e/'synthetic-schema-check.json').write_text(json.dumps({'scope':'Supplemental mechanical compiler test using 65-second synthetic silence and uniformly spaced words from complete top-level narration when provided, otherwise the concatenated beat narration. This does not test actual voice duration/alignment; timing failures can require relocking. It tests each output against its assigned condition compiler without changing the output.','results':results},indent=2)+'\n')
print(json.dumps(results,indent=2))

