from pathlib import Path
import sys,json,hashlib,importlib.util
import soundfile as sf,numpy as np
root=Path(__file__).resolve().parents[2]
studio=root/'Studio'; target=root/'auditions'; target.mkdir(exist_ok=True)
sys.path.insert(0,str(studio/'assets/remotion-starter/audio'))
import dsp
sp=importlib.util.spec_from_file_location('voice_edit',studio/'scripts/voice-edit.py')
worker=importlib.util.module_from_spec(sp);sp.loader.exec_module(worker)
def read(p):return json.loads(p.read_text(encoding='utf-8'))
connected=studio/'projects/lantern-walk-study';split=studio/'projects/pace-study'
configs=[('A',connected,[1006],[0],'community','Fastest connected take'),('B',connected,[1005],[0],'community','Connected delivery with its native phrasing'),('C',split,[1005,1004,1004],[160,240,0],'community','Separately performed phrases with a pause before the qualification'),('D',split,[1005,1005,1004],[60,100,0],'community','Short first phrase and longer ground phrase'),('E',connected,[1004],[0],'community','Longest connected take, for articulation comparison'),('decoder-native',connected,[1004],[0],'native','Native decoder control for sample E')]
renders=[];report=[]
for name,episode,seeds,pauses,decoder,intent in configs:
 folder=episode/'voice/takes';req=read(episode/'voice-request.json');rows=read(folder/'takes.json');screen=read(folder/'review.json');takes=[]
 for seg,seed,gap in zip(req['segments'],seeds,pauses):
  row=next(item for item in rows if item['id']==seg['id'] and item['seed']==seed)
  assert any(item['id']==seg['id'] and item['seed']==seed and item['decoder']==decoder and item['normalizedWordsMatch'] for item in screen)
  info=row['audio'][decoder]
  takes.append(dict(info,file=str(folder/info['file']),codesSha256=row['codesSha256']))
  seg.update(takeSeed=seed,pauseAfterMs=gap)
 signal,placements,hold=worker.assemble(dict(request=req,takes=takes))
 signal,_=worker.master(signal,read(studio/'assets/voice/sampleaudio-fast-short.json')['master'])
 renders.append(signal);words=sum(len(s['text'].split()) for s in req['segments'])
 report.append(dict(sample=name,intent=intent,words=words,seeds=seeds,decoder=decoder,placements=placements,addedPauseTargetsMs=pauses,tempoAdjustment='none',asr='exact normalized transcript for each selected take'))
common=min(-20.,min(float(dsp.integrated(dsp.st(s)))-float(dsp.true_peak(s))-2.1 for s in renders))
for signal,row in zip(renders,report):
 signal=signal*dsp.dbg(common-float(dsp.integrated(dsp.st(signal))))
 out=target/(row['sample']+'.wav');sf.write(out,signal,48000,subtype='PCM_24')
 pcm,sr=sf.read(out);hop=960
 blocks=np.pad(pcm,(0,(-len(pcm))%hop)).reshape(-1,hop);active=np.sqrt(np.mean(blocks**2,axis=1))>=10**(-45/20)
 quiet=np.flatnonzero(np.diff(np.r_[False,~active,False])).reshape(-1,2);duration=len(pcm)/sr
 active_seconds=sum(min(hop,len(pcm)-int(i)*hop)/sr for i in np.flatnonzero(active))
 row.update(seconds=duration,overallWPM=round(60*row['words']/duration,2),articulationWPM=round(60*row['words']/active_seconds,2),quietIntervalsSec=[[round(a*.02,3),round(min(duration,b*.02),3)] for a,b in quiet if (b-a)>=4],loudnessLUFS=round(float(dsp.integrated(dsp.st(pcm))),3),peakDBTP=round(float(dsp.true_peak(pcm)),3),sha256=hashlib.sha256(out.read_bytes()).hexdigest())
(target/'measurements.json').write_text(json.dumps(dict(samples=report,reference=read(studio/'assets/voice/sample-audio-narrator-v1.json'),passage=read(connected/'voice-request.json')['segments'][0]['text'],activityMethod='20 ms mono RMS windows above -45 dBFS in level-matched PCM. Quiet intervals of at least 80 ms listed; articulation estimate includes all active windows. Stereo dual-mono BS.1770 as implemented by Studio DSP.',ownerChoice='pending',sampleF='pending approved reference recording'),indent=2))
print([(r['sample'],r['seconds'],r['overallWPM']) for r in report])
