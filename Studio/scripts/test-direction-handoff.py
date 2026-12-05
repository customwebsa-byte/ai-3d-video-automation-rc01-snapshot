"""Exercise compiler acceptance and failed-lock preservation using synthetic contract-only audio."""
import contextlib,copy,importlib.util,io,json,tempfile,wave
from pathlib import Path

r=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('compiler',r/'scripts/lock-direction.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
report={'scope':'Synthetic silence tests format and atomic lock behavior only; no voice quality claim.','rejected':[]}
with tempfile.TemporaryDirectory(prefix='shorts-contract-') as tmp:
 p=Path(tmp);(p/'voice').mkdir()
 with wave.open(str(p/'voice/voice.wav'),'wb') as w:w.setparams((1,2,48000,0,'NONE','not compressed'));w.writeframes(b'\0\0'*48000*60)
 (p/'voice/words.json').write_text(json.dumps([{'s':0,'e':.4,'w':'Start'},{'s':4,'e':4.2,'w':'Change'}]))
 source=json.loads((r/'assets/remotion-starter/direction.example.json').read_text())
 def lock(s):
  (p/'direction.json').write_text(json.dumps(s))
  with contextlib.redirect_stdout(io.StringIO()):return m.lock(p)
 packet=lock(source);previous=(p/'src/direction.json').read_bytes()
 assert packet['plan']['cameraMode']=='inspection-v2'
 assert packet['plan']['beats'][-1]['camera']['departure']['frame']==1799
 legacy=copy.deepcopy(source);legacy['cameraMode']='inspection-v1'
 legacy_plan=lock(legacy)['plan']
 assert legacy_plan['cameraMode']=='inspection-v1' and legacy_plan['beats']==packet['plan']['beats']
 report['defaultAndLegacyCameraModesAccepted']=True
 lock(source);assert (p/'src/direction.json').read_bytes()==previous
 extended=copy.deepcopy(source)
 extended['events']['chimeDecay']={'phrase':'Change','offsetFrames':1700}
 extended['endEvent']='chimeDecay'
 longer=lock(extended)
 assert longer['timing']['total']==1821 and longer['plan']['beats'][-1]['camera']['departure']['frame']==1820
 extended['events']['chimeDecay']={'frame':28}
 assert lock(extended)['timing']['total']==1800
 lock(source)
 report['endingEventRetainsVoiceAndResolvesLastFrame']=True
 for name,change in [
  ('unknown ending event',lambda s:s.update(endEvent='undefined-event')),
  ('undeclared tail',lambda s:s['events'].update(unused={'frame':1800})),
  ('departure before arrival',lambda s:s['beats'][0]['camera']['departure'].update(at={'frame':0})),
  ('departure past next beat',lambda s:s['beats'][0]['camera']['departure'].update(at={'frame':361})),
  ('missing departure',lambda s:s['beats'][1]['camera'].pop('departure')),
  ('invalid pose',lambda s:s['beats'][0]['camera']['departure']['pose'].update(pos=[0,1])),
  ('bad final endpoint',lambda s:s['beats'][-1]['camera']['departure'].update(at={'frame':1798})),
  ('missing follow actor',lambda s:s['beats'][0]['camera'].update(followActor='missing')),
  ('unknown camera mode',lambda s:s.update(cameraMode='other')),
  ('missing event',lambda s:s['beats'][0]['camera']['departure'].update(at={'event':'missing'})),
  ('spot shadow invalid focus',lambda s:s.update(lighting={'practicals':{'lamp':{'intensity':1,'shadow':{'focus':1.2}}}})),
  ('spot shadow invalid map size',lambda s:s.update(lighting={'practicals':{'lamp':{'intensity':1,'shadow':{'mapSize':False}}}})),
  ('inverted fog range',lambda s:s.update(lighting={'fogRange':[15,8]})),
  ('nonfinite fog change',lambda s:s.update(lighting={'changes':[{'start':'contact','end':'effect','fogRange':[0,float('inf')]}]})),
  ('score missing event',lambda s:s.update(audio={'cues':[],'music':[{'startAt':{'event':'missing'}}]})),
  ('score mixed start forms',lambda s:s.update(audio={'cues':[],'music':[{'startFrame':0,'startAt':{'event':'contact'}}]})),
  ('score empty event interval',lambda s:s.update(audio={'cues':[],'music':[{'startAt':{'event':'contact'},'endAt':{'event':'contact'}}]})),
 ]:
  bad=copy.deepcopy(source);change(bad)
  try:lock(bad)
  except (ValueError,KeyError):report['rejected'].append(name)
  else:raise AssertionError(name)
  assert (p/'src/direction.json').read_bytes()==previous,'failed lock replaced usable packet'
 # Resolve event and phrase anchors; preserve exact source data on disk.
 good=copy.deepcopy(source);good['beats'][0]['camera']['departure']['at']={'event':'effect','offsetFrames':-22}
 assert lock(good)['plan']['beats'][0]['camera']['departure']['frame']==98
 good['beats'][0]['camera']['departure']['at']={'phrase':'Change','offsetFrames':-22}
 assert lock(good)['plan']['beats'][0]['camera']['departure']['frame']==98
 good['beats'][0]['camera']['worldStart']=copy.deepcopy(good['beats'][0]['camera']['world']);good['beats'][0]['camera']['openingArrivalFrames']=27
 assert lock(good)['plan']['beats'][0]['camera']['departure']['frame']==98
 light={'practicals':{'lamp':{'intensity':1,'shadow':{'mapSize':2048,'filterRadius':1.8,'focus':.7}}}}
 good['lighting']=light
 assert lock(good)['lighting']==light
 report['preservesNamedSpotlightSettings']=True
 good['lighting']={**light,'fogRange':[7,17],
                   'changes':[{'start':'contact','end':'effect','fogRange':[4.35,10]}]}
 assert lock(good)['lighting']==good['lighting']
 report['preservesStaticAndCueFogRanges']=True
 score=copy.deepcopy(source)
 score['audio']={'cues':[],'music':[{'identity':'window','startAt':{'event':'contact','offsetFrames':-2},
                                   'endAt':{'event':'effect','offsetFrames':2}},
                                  {'identity':'fixed','startFrame':5,'endFrame':None}]}
 resolved=lock(score)
 timing=resolved['timing']
 assert resolved['audio']['music']==[
   {'identity':'window','startFrame':timing['events']['contact']-2,'endFrame':timing['events']['effect']+2},
   {'identity':'fixed','startFrame':5,'endFrame':timing['total']}]
 report['scoreWindowsUseLockedEventsAndRetainFixedFrames']=True
 report.update(repeatedLockDeterministic=True,failedLocksPreservePacket=True,eventAndPhraseDepartures=True,openingAndFinal=True)
 supported=copy.deepcopy(source)
 supported['actions'][0]['motion']={'kind':'linear','from':[0,0,0],'to':[1,0,0]}
 supported['actions'].append({**supported['actions'][0], 'actor':'deck',
    'motion':{'kind':'linear','from':[0,.1,0],'to':[1,.6,0]}})
 supported['cast']={'operator':{'seed':1,'outfit':{'jacket':'#aa5030','pants':'#513e3c','boots':'#342928'}}}
 supported['supportMotion']={'actor':'deck','riders':['operator']}
 assert lock(supported)['supportMotion']==supported['supportMotion']
 supported_packet=(p/'src/direction.json').read_bytes()
 for label, change in [
  ('missing support actor',lambda d:d['supportMotion'].update(actor='absent')),
  ('missing rider',lambda d:d['supportMotion'].update(riders=['absent'])),
  ('duplicate rider',lambda d:d['supportMotion'].update(riders=['operator','operator'])),
  ('changing support yaw',lambda d:d['actions'][1]['motion'].update(toYaw=.25)),
 ]:
  bad=copy.deepcopy(supported);change(bad)
  try:lock(bad)
  except ValueError as error:assert 'supportMotion' in str(error)
  else:raise AssertionError(label)
  assert (p/'src/direction.json').read_bytes()==supported_packet
  report['rejected'].append(label)
 report['sharedSupportAccepted']=True

 reaction={'start':'reach','peak':'contact','end':'effect','kind':'relief'}
 supported['cast']['operator']['reaction']=reaction
 assert lock(supported)['cast']['operator']['reaction']==reaction
 reaction_packet=(p/'src/direction.json').read_bytes()
 for fields in [{'reaction':{**reaction,'kind':'unknown'}},{'expression':'stern'}]:
  bad=copy.deepcopy(supported)
  bad['cast']['operator'].update(fields)
  try:lock(bad)
  except ValueError as error:assert 'morph starts from a neutral expression' in str(error)
  else:raise AssertionError(fields)
  assert (p/'src/direction.json').read_bytes()==reaction_packet
 report['continuousReactionContractAccepted']=True
 (p/'src/episode.json').write_text(json.dumps({'productionProfile':'story-short-v1'}))
 staged=json.loads((r/'assets/remotion-starter/direction.story.example.json').read_text())
 staged['topic']='Production clock test'
 # The test voice is 60s. Place the worked 16 shots evenly on that clock.
 for i,b in enumerate(staged['beats']):
  b['frame']=round(i*1800/16)
  if i<15:b['camera']['departure']['at']={'frame':round((i+1)*1800/16)-22}
 audit={'sourceSha256':m.hashlib.sha256((p/'voice/voice.wav').read_bytes()).hexdigest(),'expected':'Start Change','validTimes':True}
 (p/'voice/speech-audit.json').write_text(json.dumps(audit))
 lock(staged)
 flexible=copy.deepcopy(staged)
 for beat in flexible['beats']:
  beat['stage'].update(zone='one room',move='continuous track')
 flexible['beats'][1]['frame']+=15
 packet=lock(flexible)
 assert 'captions' not in packet and 'captionY' not in packet
 report['singleLocationAndContinuousActionAccepted']=True
 # Recognizer output and authored text can use different apostrophe forms.
 audit['expected']="Start Don't change"
 (p/'voice/speech-audit.json').write_text(json.dumps(audit))
 words=[{'s':0,'e':.4,'w':'Start'},{'s':4,'e':4.2,'w':'Don\u2019t'},{'s':4.3,'e':4.5,'w':'change'}]
 (p/'voice/words.json').write_text(json.dumps(words))
 flexible['events']['reveal']={'phrase':"Don't change"}
 assert lock(flexible)['timing']['events']['reveal']==120
 report['apostropheAlignedTranscriptAndAnchor']=True
 request=p/'voice-request.json'
 request.write_text(json.dumps({'segments':[{'text':"Start Don't change"}]}))
 stable=lock(flexible)
 before=(p/'src/direction.json').read_bytes()
 request.write_text(json.dumps({'segments':[{'text':"Start, don\u2019t change."}]},indent=2))
 assert lock(flexible)==stable and (p/'src/direction.json').read_bytes()==before
 request.write_text(json.dumps({'segments':[{'text':"Start Don't stop"}]}))
 try:lock(flexible)
 except ValueError as error:assert 'script changed since alignment' in str(error)
 else:raise AssertionError('stale script passed the timing lock')
 assert (p/'src/direction.json').read_bytes()==before
 report['spokenScriptChangesInvalidateLock']=True
 report['punctuationOnlyRevisionsKeepLock']=True

print(json.dumps(report,indent=2))
