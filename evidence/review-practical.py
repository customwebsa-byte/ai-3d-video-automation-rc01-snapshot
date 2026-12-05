import av,numpy as np,json
from pathlib import Path
ev=Path(__file__).resolve().parent
st=ev.parent/"Studio"
clips={"day":(st/"exports/platform-contact-planted.mp4",70),"night":(st/"projects/lantern-walk-study/out/platform-night-practical.mp4",0)}
results={};samples={}
for shot,(path,start) in clips.items():
    frames=[]
    with av.open(str(path)) as container:
        for idx,frame in enumerate(container.decode(video=0)):
            local=idx-start
            if local<0:continue
            if local>=69:break
            rgb=frame.reformat(width=216,height=384,format="rgb24").to_ndarray()
            lum=rgb@np.array([.2126,.7152,.0722])
            frames.append([local+70,float(lum.mean()),float(np.mean(lum<6)),float(np.mean(lum>249))])
            if local in [0,20,38,63]:samples[shot+str(local)]=rgb
    results[shot]=frames
np.savez_compressed(ev/"night-practical-samples.npz",**samples)
(ev/"night-practical-luma.json").write_text(json.dumps({"fields":["frame","encoded luma mean","fraction below 6/255","fraction above 249/255"],"results":results},indent=2))
