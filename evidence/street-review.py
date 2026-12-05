from pathlib import Path
import av, json, numpy as np
ev=Path(__file__).parent
out=ev.parent/'Studio/exports/platform-street-reverse.mp4'
indices=[14,52,68,69,78,108,123,155]
samples=[];total=0
with av.open(str(out)) as container:
    for i,frame in enumerate(container.decode(video=0)):
        total+=1
        if i in indices:
            samples.append(frame.reformat(width=216,height=384,format="rgb24").to_ndarray())
np.savez_compressed(ev/"street-samples.npz",frames=samples,indices=indices,total=total)
