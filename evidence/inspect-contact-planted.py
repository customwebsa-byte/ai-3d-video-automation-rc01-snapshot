import av,numpy as np
from pathlib import Path
ev=Path(__file__).resolve().parent
file=ev.parent/"Studio/exports/platform-contact-planted.mp4"
with av.open(str(file)) as movie:
 frames=[]
 for i,f in enumerate(movie.decode(video=0)):
    if i%6==0 or i in [107,108,109,124,125,126]:
        frames.append((i,f.reformat(width=170,height=302,format="rgb24").to_ndarray()))
 np.savez_compressed(ev/"contact-planted-decoded.npz",indices=[i for i,_ in frames],frames=np.stack([f for _,f in frames]))
 print(i+1)
