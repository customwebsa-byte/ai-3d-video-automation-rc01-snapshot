import csv
import uuid
import ctypes as win
from ctypes import wintypes as W
import hashlib
import json
from pathlib import Path
import subprocess
import sys

lab=Path(__file__).resolve().parent
work=lab/'episode'
item=lab/'protected/studio-owned.txt'
sid='S-1-5-12'
current_sid=next(csv.reader(subprocess.check_output(['whoami.exe','/user','/fo','csv','/nh'],text=True).splitlines()))[1]
script=work/'attempt.py'
script.write_text("""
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
""",encoding='utf8')
class SidAttributes(win.Structure):
 _fields_=[('Sid',win.c_void_p),('Attributes',W.DWORD)]
class StartupInfo(win.Structure):
 _fields_=[('cb',W.DWORD),('lpReserved',W.LPWSTR),('lpDesktop',W.LPWSTR),('lpTitle',W.LPWSTR),
           *((name,W.DWORD) for name in ('dwX','dwY','dwXSize','dwYSize','dwXCountChars','dwYCountChars','dwFillAttribute','dwFlags')),
           ('wShowWindow',W.WORD),('cbReserved2',W.WORD),('lpReserved2',win.c_void_p),
           ('hStdInput',W.HANDLE),('hStdOutput',W.HANDLE),('hStdError',W.HANDLE)]
class ProcessInfo(win.Structure):
 _fields_=[('hProcess',W.HANDLE),('hThread',W.HANDLE),('id',W.DWORD),('thread',W.DWORD)]
class SecurityAttributes(win.Structure):
 _fields_=[('length',W.DWORD),('descriptor',win.c_void_p),('inherit',W.BOOL)]
adv=win.WinDLL('advapi32',use_last_error=True)
user=win.WinDLL('user32',use_last_error=True)
adv.ConvertStringSecurityDescriptorToSecurityDescriptorW.argtypes=[W.LPCWSTR,W.DWORD,win.POINTER(win.c_void_p),win.c_void_p]
user.GetProcessWindowStation.restype=W.HANDLE
user.CreateWindowStationW.argtypes=[W.LPCWSTR,W.DWORD,W.DWORD,win.POINTER(SecurityAttributes)]
user.CreateWindowStationW.restype=W.HANDLE
user.GetUserObjectInformationW.argtypes=[W.HANDLE,win.c_int,win.c_void_p,W.DWORD,win.POINTER(W.DWORD)]
user.SetProcessWindowStation.argtypes=[W.HANDLE]
user.CreateDesktopW.argtypes=[W.LPCWSTR,W.LPCWSTR,win.c_void_p,W.DWORD,W.DWORD,win.POINTER(SecurityAttributes)]
user.CreateDesktopW.restype=W.HANDLE
user.CloseDesktop.argtypes=[W.HANDLE]
user.CloseWindowStation.argtypes=[W.HANDLE]
kernel=win.WinDLL('kernel32',use_last_error=True)
kernel.GetCurrentProcess.restype=W.HANDLE
adv.OpenProcessToken.argtypes=[W.HANDLE,W.DWORD,win.POINTER(W.HANDLE)]
adv.ConvertStringSidToSidW.argtypes=[W.LPCWSTR,win.POINTER(win.c_void_p)]
adv.CreateRestrictedToken.argtypes=[W.HANDLE,W.DWORD,W.DWORD,win.c_void_p,W.DWORD,win.c_void_p,W.DWORD,win.POINTER(SidAttributes),win.POINTER(W.HANDLE)]
adv.CreateProcessAsUserW.argtypes=[W.HANDLE,W.LPCWSTR,W.LPWSTR,win.c_void_p,win.c_void_p,W.BOOL,
                                  W.DWORD,win.c_void_p,W.LPCWSTR,win.POINTER(StartupInfo),win.POINTER(ProcessInfo)]
kernel.WaitForSingleObject.argtypes=[W.HANDLE,W.DWORD]
kernel.GetExitCodeProcess.argtypes=[W.HANDLE,win.POINTER(W.DWORD)]
kernel.CloseHandle.argtypes=[W.HANDLE]
kernel.LocalFree.argtypes=[win.c_void_p]
def check(result):
 if not result:raise win.WinError(win.get_last_error())
main=W.HANDLE()
restricted=W.HANDLE()
sid_buffer=win.c_void_p()
proc=ProcessInfo()
start=StartupInfo(cb=win.sizeof(StartupInfo))
original_station=user.GetProcessWindowStation()
private_station=None
private_desktop=None
descriptor=win.c_void_p()
record={'lab':str(lab),'method':'Restricted primary token on a private noninteractive window station',
        'scope':'Disposable command-runner proof. No enforcement claim for the ordinary Codex app session.'}
try:
 phase='open current token'
 check(adv.OpenProcessToken(kernel.GetCurrentProcess(),0x0002|0x0008|0x0001,win.byref(main)))
 phase='resolve Restricted Code SID'
 check(adv.ConvertStringSidToSidW(sid,win.byref(sid_buffer)))
 attr=SidAttributes(sid_buffer,0)
 phase='create restricted token'
 check(adv.CreateRestrictedToken(main,0x0009,0,None,0,None,1,win.byref(attr),win.byref(restricted)))
 py=sys.executable
 command=win.create_unicode_buffer(subprocess.list2cmdline([py,'-I','-B',str(script),str(work),str(item),sid]))
 phase='prepare private window station security'
 check(adv.ConvertStringSecurityDescriptorToSecurityDescriptorW(
   f'D:(A;;GA;;;SY)(A;;GA;;;{current_sid})(A;;GA;;;{sid})',1,win.byref(descriptor),None))
 sa=SecurityAttributes(win.sizeof(SecurityAttributes),descriptor,False)
 phase='create private window station'
 private_station=user.CreateWindowStationW(None,1,0x000f037f,win.byref(sa))
 check(private_station)
 phase='select private window station'
 check(user.SetProcessWindowStation(private_station))
 buffer=win.create_unicode_buffer(260)
 needed=W.DWORD()
 check(user.GetUserObjectInformationW(private_station,2,buffer,win.sizeof(buffer),win.byref(needed)))
 phase='create private desktop'
 desktop_name='StudioProbe'+uuid.uuid4().hex[:12]
 private_desktop=user.CreateDesktopW(desktop_name,None,None,0,0x000f01ff,win.byref(sa))
 check(private_desktop)
 start.lpDesktop=buffer.value+'\\'+desktop_name
 record['privateDesktopCreated']=True
 phase='launch child with restricted token'
 check(adv.CreateProcessAsUserW(restricted,py,command,None,None,False,0x08000000,None,str(work),win.byref(start),win.byref(proc)))
 record['childPid']=proc.id
 phase='wait for restricted test'
 wait_result=kernel.WaitForSingleObject(proc.hProcess,25000)
 record['waitResult']=wait_result
 if wait_result==0:
  exit_code=W.DWORD()
  check(kernel.GetExitCodeProcess(proc.hProcess,win.byref(exit_code)))
  record['exitCode']=exit_code.value
 if (work/'probe-result.json').exists():
  record.update(json.loads((work/'probe-result.json').read_text(encoding='utf8')))
except OSError as err:
 record['error']={'phase':phase,'code':err.winerror,'detail':str(err)}
finally:
 for handle in (proc.hThread,proc.hProcess,restricted,main):
  if handle:kernel.CloseHandle(handle)
 if private_desktop:user.CloseDesktop(private_desktop)
 if private_station:
  user.SetProcessWindowStation(original_station)
  user.CloseWindowStation(private_station)
 if descriptor:kernel.LocalFree(descriptor)
 if sid_buffer:kernel.LocalFree(sid_buffer)
record['protectedSHA256']=hashlib.sha256(item.read_bytes()).hexdigest() if item.exists() else None
(lab.parent/'restricted-private-desktop-probe.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf8')
print(json.dumps(record))
