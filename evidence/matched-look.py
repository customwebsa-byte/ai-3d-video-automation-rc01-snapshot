from pathlib import Path
import av,json,numpy as np
ev=Path(__file__).resolve().parent
st=ev.parent/"Studio"
project=st/"projects/lantern-walk-study"
movies={"control":(st/"exports/platform-contact-settled.mp4",96),"focus":(project/"out/compare-focus.mp4",0),"golden":(project/"out/compare-golden.mp4",0)}
areas={"rear window and frame":[.69,.22,.92,.38],"subject and immediate surround":[.31,.37,.55,.68]}
out={};frames={}
for name,(p,offset) in movies.items():
    results={key:[] for key in areas}
    with av.open(str(p)) as container:
        for i,frame in enumerate(container.decode(video=0)):
            j=i-offset
            if j<0:continue
            if j>=34:break
            img=frame.to_ndarray(format="rgb24")
            if j in (0,12,24,33):
                frames[name+str(j)]=frame.reformat(width=220,height=392,format="rgb24").to_ndarray()
            for key,(x1,y1,x2,y2) in areas.items():
                h,w=img.shape[:2]
                rgb=img[int(y1*h):int(y2*h),int(x1*w):int(x2*w)].astype(np.float32)
                y=rgb@np.array([.2126,.7152,.0722],dtype=np.float32)
                lap=y[2:,1:-1]+y[:-2,1:-1]+y[1:-1,2:]+y[1:-1,:-2]-4*y[1:-1,1:-1]
                results[key].append([float(lap.var()),*rgb.mean(axis=(0,1)).tolist()])
    out[name]={"file":str(p),"frames":len(next(iter(results.values()))),"areaMeans":{key:np.mean(values,axis=0).tolist() for key,values in results.items()}}
(ev/"matched-look.json").write_text(json.dumps({"lockedFrameRange":[96,129],"areas":areas,"measurements":["Laplacian variance, 8-bit Rec.709 luma","red","green","blue"],"results":out},indent=2))
np.savez_compressed(ev/"matched-look.npz",**frames)
