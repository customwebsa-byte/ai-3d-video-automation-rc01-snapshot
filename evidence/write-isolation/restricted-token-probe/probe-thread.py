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
class SidAttributes(win.Structure):
 _fields_=[('Sid',win.c_void_p),('Attributes',W.DWORD)]
adv=win.WinDLL('advapi32',use_last_error=True)
kernel=win.WinDLL('kernel32',use_last_error=True)
kernel.GetCurrentProcess.restype=W.HANDLE
kernel.CloseHandle.argtypes=[W.HANDLE]
kernel.LocalFree.argtypes=[win.c_void_p]
adv.OpenProcessToken.argtypes=[W.HANDLE,W.DWORD,win.POINTER(W.HANDLE)]
adv.ConvertStringSidToSidW.argtypes=[W.LPCWSTR,win.POINTER(win.c_void_p)]
adv.CreateRestrictedToken.argtypes=[W.HANDLE,W.DWORD,W.DWORD,win.c_void_p,W.DWORD,win.c_void_p,W.DWORD,win.POINTER(SidAttributes),win.POINTER(W.HANDLE)]
adv.ImpersonateLoggedOnUser.argtypes=[W.HANDLE]
def check(result):
 if not result:raise win.WinError(win.get_last_error())
main=W.HANDLE()
restricted=W.HANDLE()
sid_buffer=win.c_void_p()
receipt={'method':'NTFS writes from a thread impersonating a WRITE_RESTRICTED token',
         'scope':'Kernel file-access proof. Host process is trusted and can revert impersonation.'}
try:
 check(adv.OpenProcessToken(kernel.GetCurrentProcess(),0x000a,win.byref(main)))
 check(adv.ConvertStringSidToSidW(sid,win.byref(sid_buffer)))
 attr=SidAttributes(sid_buffer,0)
 check(adv.CreateRestrictedToken(main,0x0009,0,None,0,None,1,win.byref(attr),win.byref(restricted)))
 check(adv.ImpersonateLoggedOnUser(restricted))
 try:
  try:
   new=work/'thread-output-02.txt'
   new.write_text('ordinary episode write',encoding='utf8')
   new.rename(work/'thread-renamed-02.txt')
   receipt['episodeWritable']=True
  except OSError as error:
   receipt['episodeWritable']=False
   receipt['episodeWriteError']=str(error)
  receipt['protectedReadable']=item.read_bytes()==b'Studio private write sentinel'
  for label,operation in {
    'protectedWrite':lambda:item.write_bytes(b'failed boundary'),
    'protectedCreate':lambda:(item.parent/'created-bad.txt').write_bytes(b'failed boundary'),
    'protectedRename':lambda:item.rename(item.with_name('renamed-bad.txt')),
    'throughJunction':lambda:(work/'protected-alias'/item.name).write_bytes(b'failed boundary'),
  }.items():
   try: operation()
   except OSError as error: receipt[label]={'denied':isinstance(error,PermissionError),'error':str(error)}
   else: receipt[label]={'denied':False}
 finally:
  check(adv.RevertToSelf())
except OSError as err:
 receipt['error']={'code':err.winerror,'detail':str(err)}
finally:
 for handle in (restricted,main):
  if handle:kernel.CloseHandle(handle)
 if sid_buffer:kernel.LocalFree(sid_buffer)
receipt['disposableFilesIntact']=item.exists() and item.read_bytes()==b'Studio private write sentinel'
(lab.parent/'restricted-ntfs-proof.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf8')
print(json.dumps(receipt))
