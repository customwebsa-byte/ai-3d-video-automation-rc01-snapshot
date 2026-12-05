from pathlib import Path
import hashlib,json,subprocess
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
fish=Path(__file__).resolve().parent
rc=fish.parents[2]
st=rc/"Studio"
def digest(p):
    with p.open("rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
def read(p):return json.loads(p.read_text(encoding="utf-8-sig"))
folder=st/"fixtures/direction-regression/ocean"
meta=read(folder/"voice/narration.json")
qa=next(folder.rglob("shared-plan-captioned-preview.export-qa.json"))
receipt=read(qa)
movie=qa.with_name(qa.name.replace(".export-qa.json",".mp4"))
assert digest(movie)==receipt["artifactSha256"]
mix=next(p for p in folder.rglob("mix.wav") if digest(p)==receipt["mixSha256"])
dry=next(folder.rglob("narration-1004-community.wav"))
assert digest(dry)==meta["placements"][0]["sha256"]
premaster=folder/"voice/premaster.wav"
master=folder/"voice/voice.wav"
assert digest(premaster)==meta["premasterSha256"] and digest(master)==meta["audioSha256"]
ff=st/"assets/remotion-starter/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
tracks={"dry":dry,"premaster":premaster,"master":master,"mix":mix,"aac":movie}
signals={}
for name,path in tracks.items():
    if name=="aac":
        import tempfile
        with tempfile.TemporaryDirectory(dir=fish) as temp:
            decoded=Path(temp)/"decoded.wav"
            subprocess.run([str(ff),"-v","error","-y","-i",str(path),"-map","0:a:0","-ar","48000","-c:a","pcm_s24le",str(decoded)],check=True)
            signal,rate=sf.read(decoded,always_2d=True)
            signal=signal.mean(axis=1)
    else:
        signal,rate=sf.read(path,always_2d=True)
        assert rate==48000
        signal=signal.mean(axis=1)
    signals[name]=signal
records=[]
for start,end in [(26.16,26.24),(34.35,34.46),(57.79,57.89)]:
    item={"historicalWindowSeconds":[start,end],"stages":{}}
    for name,signal in signals.items():
        part=signal[int(48000*start):int(48000*end)]
        step=np.abs(np.diff(part))
        item["stages"][name]={"maxStep":float(step.max()),"timeOfMaxStep":start+int(step.argmax()+1)/48000,
            "rms":float(np.sqrt(np.mean(part**2))),"peak":float(np.max(abs(part)))}
    records.append(item)
common=min(len(signals["dry"]),len(signals["premaster"]))
delta=signals["dry"][:common]-signals["premaster"][:common]
out={"inputs":{k:{"file":str(v),"sha256":digest(v)} for k,v in tracks.items()},
     "sampleRate":48000,"windows":records,"placements":len(meta["placements"]),
     "dryPremasterMaxDifference":float(abs(delta).max()),"dryPremasterIdentical":bool(np.array_equal(signals["dry"],signals["premaster"])),
     "interpretation":"Single placement, same sample grid, downmixed to mono for comparison. Step magnitude can be an ordinary consonant. Listening annotations are required to call a defect and distinguish upstream reference/generation/decoding from mastering or encoding."}
(fish/"historical-ocean-chain.json").write_text(json.dumps(out,indent=2),encoding="utf-8")
print(out["dryPremasterIdentical"],[(x["stages"]["dry"]["timeOfMaxStep"],x["stages"]["aac"]["timeOfMaxStep"]) for x in records])
