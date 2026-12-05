from pathlib import Path
import json,shutil,subprocess
s=Path(r'F:\ToolResources\3D-Studio-Reconstruction\RC01\Studio')
v=s.parent/'evidence'
ep=s/'projects/awning-bell'
w=v/'awning-bell'
import sys,time,os,ctypes
from ctypes import wintypes
import csv
class Memory(ctypes.Structure):
    _fields_=[('length',wintypes.DWORD),('load',wintypes.DWORD)]+[(key,ctypes.c_ulonglong) for key in ('total','free','page','pageFree','virt','virtFree','ext')]
trials={}
for name in sys.argv[1:]:
    path=f'out/{name}.mp4'
    args=[str(s/'Dependencies/Node/node.exe'),'scripts/render-episode.mjs','AwningBell',path,
          '--props=src/direction.json' if name in ('full','revised') else '--props='+str(w/(name+'.json')),'--muted','--concurrency=1']
    if name not in ('full','revised'):args+=['--frames=0-50']
    t=time.monotonic(); samples=[]
    with (w/(name+'-render.log')).open('w',encoding='utf8') as out:
        proc=subprocess.Popen(args,cwd=ep,stdout=out,stderr=subprocess.STDOUT)
        while proc.poll() is None:
            mem=Memory(); mem.length=ctypes.sizeof(mem); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
            gpu=subprocess.run(['nvidia-smi','--query-gpu=memory.used,utilization.gpu','--format=csv,noheader,nounits'],capture_output=True,text=True)
            vals=[int(n.strip()) for n in gpu.stdout.strip().split(',')] if gpu.returncode==0 else [None,None]
            samples.append([round(time.monotonic()-t,2),round((mem.total-mem.free)/2**20),*vals])
            try:proc.wait(timeout=1)
            except subprocess.TimeoutExpired:pass
    trials[name]={'returncode':proc.returncode,'wallSeconds':round(time.monotonic()-t,2),'samples':samples,'columns':['elapsedSeconds','systemUsedMiB','deviceUsedMiB','deviceUtilizationPercent'],'scope':'System and device wide, includes other processes. Total time includes startup and bundling.'}
    with (w/(name+'-resource.json')).open('w',encoding='utf8') as outf:json.dump(trials[name],outf,indent=2)
    if proc.returncode:raise SystemExit(proc.returncode)
