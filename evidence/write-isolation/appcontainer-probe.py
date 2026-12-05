"""Test native process isolation with disposable paths and a per-user profile."""
from pathlib import Path
import ctypes as c
from ctypes import wintypes as w
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
from uuid import uuid4
import sys

root = Path(__file__).resolve().parent
studio = root.parent.parent / 'Studio'
kernel = c.WinDLL('kernel32', use_last_error=True)
env = c.WinDLL('userenv', use_last_error=True)
adv = c.WinDLL('advapi32', use_last_error=True)
com = c.WinDLL('ole32', use_last_error=True)
PTR = c.c_void_p


def fn(dll, name, result, *arguments):
    f = getattr(dll, name)
    f.restype, f.argtypes = result, arguments
    return f


def check(result):
    if not result:
        raise c.WinError(c.get_last_error())


def hr(result):
    if result < 0:
        raise OSError(f'Windows HRESULT 0x{result & 0xffffffff:08X}')


class StartupInfo(c.Structure):
    _fields_ = [('cb', w.DWORD), ('reserved', w.LPWSTR), ('desktop', w.LPWSTR), ('title', w.LPWSTR)] + [
        (name, w.DWORD) for name in ('x', 'y', 'xSize', 'ySize', 'xCountChars', 'yCountChars', 'fill', 'flags')
    ] + [('show', w.WORD), ('reserved2Len', w.WORD), ('reserved2', PTR),
         ('stdin', w.HANDLE), ('stdout', w.HANDLE), ('stderr', w.HANDLE)]


class StartupInfoEx(c.Structure):
    _fields_ = [('info', StartupInfo), ('attributes', PTR)]


class ProcessInfo(c.Structure):
    _fields_ = [('process', w.HANDLE), ('thread', w.HANDLE), ('pid', w.DWORD), ('tid', w.DWORD)]


class SecurityCapabilities(c.Structure):
    _fields_ = [('sid', PTR), ('capabilities', PTR), ('count', w.DWORD), ('reserved', w.DWORD)]


def run(studio_route=False, *, node_diagnostic=False, browser_diagnostic=False, browser_stdio=None,
        render_diagnostic=False, pipe_diagnostic=False, runtime_pipes=False,
        encoder_diagnostic=False, static_encoder=False, full_episode=False, audio_only=False, audio_inherited_temp=False, mux_only=False):
    create_profile = fn(env, 'CreateAppContainerProfile', c.c_long, w.LPCWSTR, w.LPCWSTR, w.LPCWSTR,
                        PTR, w.DWORD, c.POINTER(PTR))
    find_folder = fn(env, 'GetAppContainerFolderPath', c.c_long, w.LPCWSTR, c.POINTER(w.LPWSTR))
    remove_profile = fn(env, 'DeleteAppContainerProfile', c.c_long, w.LPCWSTR)
    to_string = fn(adv, 'ConvertSidToStringSidW', w.BOOL, PTR, c.POINTER(w.LPWSTR))
    open_token = fn(adv, 'OpenProcessToken', w.BOOL, w.HANDLE, w.DWORD, c.POINTER(w.HANDLE))
    read_token = fn(adv, 'GetTokenInformation', w.BOOL, w.HANDLE, c.c_int, PTR, w.DWORD, c.POINTER(w.DWORD))
    close = fn(kernel, 'CloseHandle', w.BOOL, w.HANDLE)
    free_local = fn(kernel, 'LocalFree', PTR, PTR)
    free_sid = fn(adv, 'FreeSid', PTR, PTR)
    free_task = fn(com, 'CoTaskMemFree', None, PTR)
    initialize = fn(kernel, 'InitializeProcThreadAttributeList', w.BOOL, PTR, w.DWORD, w.DWORD,
                    c.POINTER(c.c_size_t))
    update_attribute = fn(kernel, 'UpdateProcThreadAttribute', w.BOOL, PTR, w.DWORD, c.c_size_t,
                          PTR, c.c_size_t, PTR, PTR)
    delete_attributes = fn(kernel, 'DeleteProcThreadAttributeList', None, PTR)
    create = fn(kernel, 'CreateProcessW', w.BOOL, w.LPCWSTR, w.LPWSTR, PTR, PTR, w.BOOL,
                w.DWORD, PTR, w.LPCWSTR, c.POINTER(StartupInfoEx), c.POINTER(ProcessInfo))
    wait = fn(kernel, 'WaitForSingleObject', w.DWORD, w.HANDLE, w.DWORD)
    exit_status = fn(kernel, 'GetExitCodeProcess', w.BOOL, w.HANDLE, c.POINTER(w.DWORD))
    terminate = fn(kernel, 'TerminateProcess', w.BOOL, w.HANDLE, w.UINT)
    resume = fn(kernel, 'ResumeThread', w.DWORD, w.HANDLE)

    name = 'StudioRC01Probe-' + uuid4().hex
    sid, sid_string, folder_string = PTR(), w.LPWSTR(), w.LPWSTR()
    folder = None
    created = False
    details = {'method': 'Windows AppContainer primary token with no capabilities',
               'scope': 'Disposable child process proof. Does not claim enforcement for the ordinary Studio session.',
               'reference': 'https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer'}
    phase = 'create profile'
    try:
        hr(create_profile(name, 'Studio isolation test', 'Temporary reconstruction probe', None, 0, c.byref(sid)))
        created = True
        phase = 'locate profile'
        check(to_string(sid, c.byref(sid_string)))
        hr(find_folder(sid_string, c.byref(folder_string)))
        folder = Path(folder_string.value).resolve(strict=True)
        assert folder.name == 'AC' and folder.parent.name.casefold() == name.casefold()
        runtime = folder / 'runtime'
        runtime.mkdir()
        episode = folder / 'episode'
        episode.mkdir()
        for file in ('python.exe', 'python312.dll', 'python312.zip', 'vcruntime140.dll', 'vcruntime140_1.dll', 'unicodedata.pyd'):
            shutil.copyfile(studio / 'Dependencies/VideoAnalysis' / file, runtime / file)
        (runtime / 'python312._pth').write_text('python312.zip\n.\n', encoding='ascii')
        (runtime / 'check.py').write_text(CHILD, encoding='utf8')
        if audio_inherited_temp:
            (runtime/'audio-diagnostic.py').write_text(AUDIO_TEMP_WITNESS,encoding='utf8')
        if node_diagnostic or browser_diagnostic or pipe_diagnostic or encoder_diagnostic:
            shutil.copyfile(studio/'Dependencies/Node/node.exe', runtime/'node.exe')
        if browser_diagnostic:
            (runtime / 'browser-witness.mjs').write_text(BROWSER, encoding='utf8')
        if pipe_diagnostic:
            (runtime / 'pipe-witness.cjs').write_text(PIPE_WITNESS, encoding='utf8')
        if encoder_diagnostic:
            shutil.copyfile(root/'protected-subprocess-diagnostic.mjs',runtime/'protected-subprocess-diagnostic.mjs')
            (runtime/'encoder-witness.cjs').write_text(ENCODER_WITNESS,encoding='utf8')
        with tempfile.TemporaryDirectory(prefix='appcontainer-proof-', dir=root) as path:
            scratch = Path(path)
            protected = scratch / 'protected.txt'
            protected.write_bytes(b'Studio owned canary from the test host.\n')
            canary_hash = hashlib.sha256(protected.read_bytes()).hexdigest()
            other = scratch / 'ungranted.txt'
            other.write_text('Independent-project stand-in', encoding='utf8')
            phase = 'grant protected canary read'
            acl = subprocess.run([os.environ['SystemRoot'] + r'\System32\icacls.exe',
                                  protected, '/grant', f'*{sid_string.value}:R'], capture_output=True, text=True)
            if acl.returncode:
                raise OSError(acl.stdout.strip()+' '+acl.stderr.strip())
            compiler = scratch / 'typescript'
            if node_diagnostic:
                phase = 'stage compiler witness'
                shutil.copytree(studio/'assets/remotion-starter/node_modules/typescript',compiler)
                shutil.copyfile(studio/'assets/remotion-starter/src/studio/character-action.ts',
                                episode/'character-action.ts')
                allow = subprocess.run([os.environ['SystemRoot'] + r'\System32\icacls.exe',
                    compiler, '/grant', f'*{sid_string.value}:(OI)(CI)RX'], capture_output=True, text=True)
                if allow.returncode:
                    raise OSError(allow.stdout.strip()+' '+allow.stderr.strip())
            browser = scratch / 'browser'
            if browser_diagnostic:
                phase = 'stage Studio-owned browser'
                source = studio / '.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64'
                shutil.copytree(source, browser, ignore=shutil.ignore_patterns('debug.log', '*.dmp'))
                allow = subprocess.run([os.environ['SystemRoot'] + r'\System32\icacls.exe',
                    browser, '/grant', f'*{sid_string.value}:(OI)(CI)RX'], capture_output=True, text=True)
                if allow.returncode:
                    raise OSError(allow.stdout.strip()+' '+allow.stderr.strip())
                details['browserExecutableSha256'] = file_sha256(browser/'chrome-headless-shell.exe')
                assert details['browserExecutableSha256'] == file_sha256(source/'chrome-headless-shell.exe')
            probe_modules = scratch/'pipe-tools'
            if pipe_diagnostic:
                phase = 'stage pinned esbuild for pipe diagnostic'
                installed = studio/'assets/remotion-starter/node_modules'
                probe_modules.mkdir()
                shutil.copyfile(installed/'esbuild/lib/main.js',probe_modules/'esbuild-main.cjs')
                shutil.copyfile(installed/'@esbuild/win32-x64/esbuild.exe',probe_modules/'esbuild.exe')
                details['esbuildSourceSha256'] = file_sha256(probe_modules/'esbuild.exe')
                allow = subprocess.run([os.environ['SystemRoot'] + r'\System32\icacls.exe',
                    probe_modules, '/grant', f'*{sid_string.value}:(OI)(CI)RX'], capture_output=True, text=True)
                if allow.returncode:
                    raise OSError(allow.stdout.strip()+' '+allow.stderr.strip())
            encoder = scratch/'encoder-tools'
            if encoder_diagnostic:
                phase = 'stage pinned FFmpeg'
                encoder.mkdir()
                binary=studio/'assets/remotion-starter/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
                if static_encoder:
                    binary=checked_static_encoder()/'ffmpeg.exe'
                shutil.copyfile(binary,encoder/'ffmpeg.exe')
                for dependency in binary.parent.glob('*.dll'):
                    shutil.copyfile(dependency,encoder/dependency.name)
                image=root.parent/'camera-R05/world-marker-encoded.jpg'
                shutil.copyfile(image,encoder/'frame.jpg')
                details['encoderSHA256']=file_sha256(binary)
                assert details['encoderSHA256']==file_sha256(encoder/'ffmpeg.exe')
                details['encoderInputSHA256']=file_sha256(image)
                allow = subprocess.run([os.environ['SystemRoot']+r'\System32\icacls.exe',
                    encoder,'/grant',f'*{sid_string.value}:(OI)(CI)RX'],capture_output=True,text=True)
                if allow.returncode:
                    raise OSError(allow.stdout.strip()+' '+allow.stderr.strip())
            staged = scratch / 'Studio'
            if studio_route:
                phase = 'stage ordinary entry'
                stage_ordinary(staged, sid_string.value, render_diagnostic, full_episode or audio_only,audio_only)
                if full_episode or audio_only:
                    details['audioRuntime'] = stage_audio_runtime(staged)
                if mux_only:
                    details['stagedPicture'] = stage_existing_picture(staged)
                if render_diagnostic:
                    details['diagnosticChanges'] = stage_render_diagnostic(staged,runtime_pipes,static_encoder)
                details['sourceCandidate'] = json.loads((studio/'assets/verification/reconstruction/release-manifest.json').read_bytes())['revision']
            phase = 'create process without inherited handles'
            cap = SecurityCapabilities(sid, None, 0, 0)
            size = c.c_size_t()
            initialize(None, 1, 0, c.byref(size))
            assert size.value
            attr = c.create_string_buffer(size.value)
            check(initialize(attr, 1, 0, c.byref(size)))
            info = StartupInfoEx()
            info.info.cb = c.sizeof(info)
            info.attributes = c.cast(attr, PTR)
            proc = ProcessInfo()
            render_job = None
            try:
                check(update_attribute(attr, 0, 0x00020009, c.byref(cap), c.sizeof(cap), None, None))
                interpreter = str(runtime / 'python.exe')
                args = c.create_unicode_buffer(subprocess.list2cmdline(
                    [interpreter, '-I', '-S', '-B', str(runtime/'check.py'), str(episode), str(protected),
                     str(other), str(staged) if studio_route else '',
                     str(compiler/'bin/tsc') if node_diagnostic else '',
                     str(browser/'chrome-headless-shell.exe') if browser_diagnostic else '',
                     ('node-'+browser_stdio) if browser_stdio else 'native',
                     ('pipes-full' if full_episode else 'pipes-static' if static_encoder else 'pipes' if runtime_pipes else 'browser-io')
                     if render_diagnostic else ('mux-only' if mux_only else 'audio-inherited' if audio_inherited_temp else 'audio-only') if audio_only else '',
                     str(probe_modules) if pipe_diagnostic else '', str(encoder) if encoder_diagnostic else '']))
                flags = 0x00080000 | 0x08000000 | 0x00000004  # extended startup, no window, suspended
                check(create(interpreter, args, None, None, False, flags, None, str(episode),
                             c.byref(info), c.byref(proc)))
                if render_diagnostic or pipe_diagnostic or encoder_diagnostic or audio_only:
                    phase = 'assign disposable process job'
                    render_job = disposable_job(proc.process, close)
                phase = 'inspect child token'
                token = w.HANDLE()
                check(open_token(proc.process, 0x0008, c.byref(token)))
                try:
                    flag, size_out = w.DWORD(), w.DWORD()
                    check(read_token(token, 29, c.byref(flag), c.sizeof(flag), c.byref(size_out)))
                    details['isAppContainer'] = flag.value == 1
                    assert details['isAppContainer']
                finally:
                    close(token)
                phase = 'run child'
                check(resume(proc.thread) != 0xffffffff)
                timeout = 355 if full_episode else 215 if render_diagnostic else 90 if audio_only else 55
                if wait(proc.process, timeout*1000) != 0:
                    raise TimeoutError(f'AppContainer child remained active after {timeout} seconds')
                code = w.DWORD()
                check(exit_status(proc.process, c.byref(code)))
                details['childExit'] = f'0x{code.value:08X}'
                result = episode / 'result.json'
                if result.is_file():
                    details.update(json.loads(result.read_bytes()))
                details['protectedSHA256Unchanged'] = hashlib.sha256(protected.read_bytes()).hexdigest() == canary_hash
            finally:
                if render_job:
                    stop_disposable_job(render_job, close)
                if render_diagnostic:
                    log = episode/'protected-render.log'
                    if log.is_file():
                        label='appcontainer-protected-full' if full_episode else 'appcontainer-remotion-pipes-static' if static_encoder else (
                            'appcontainer-remotion-pipes' if runtime_pipes else 'appcontainer-remotion')
                        shutil.copyfile(log,root/(label+'.log'))
                    if full_episode:
                        for name in ('protected-final.mp4','protected-final.export-qa.json','protected-full-picture.mp4','protected-picture.receipt.json','protected-audio.log'):
                            if name=='protected-full-picture.mp4' and (episode/'protected-final.mp4').is_file():
                                continue
                            artifact=episode/name
                            if artifact.is_file():
                                output=root/('appcontainer-'+name)
                                shutil.copyfile(artifact,output)
                                details.setdefault('artifacts',{})[name]=file_sha256(output)
                    clip = episode/'protected-three-frames.mp4'
                    if clip.is_file():
                        label='appcontainer-protected-pipes-static' if static_encoder else (
                            'appcontainer-protected-pipes' if runtime_pipes else 'appcontainer-protected')
                        output = root/(label+'-three-frames.mp4')
                        shutil.copyfile(clip,output)
                        details['diagnosticPictureSha256'] = file_sha256(output)
                if audio_only:
                    log=episode/'protected-audio.log'
                    if log.is_file():
                        label='appcontainer-protected-mux' if mux_only else 'appcontainer-audio-inherited-temp' if audio_inherited_temp else 'appcontainer-audio-only'
                        shutil.copyfile(log,root/(label+'.log'))
                    if mux_only:
                        for name in ('protected-final.mp4','protected-final.export-qa.json'):
                            source=episode/name
                            if source.is_file():
                                dest=root/('appcontainer-'+name)
                                shutil.copyfile(source,dest)
                                details.setdefault('artifacts',{})[name]=file_sha256(dest)
                if proc.process:
                    if wait(proc.process, 0) != 0:
                        terminate(proc.process, 1)
                        wait(proc.process, 5000)
                    close(proc.process)
                if proc.thread:
                    close(proc.thread)
                delete_attributes(attr)
        details['externalScratchRemoved'] = not scratch.exists()
    except Exception as exc:
        details['error'] = {'phase': phase, 'detail': str(exc)}
    finally:
        if folder_string:
            free_task(c.cast(folder_string, PTR))
        if sid_string:
            free_local(c.cast(sid_string, PTR))
        if sid:
            free_sid(sid)
        if created:
            result = remove_profile(name)
            details['profileDeleteStatus'] = f'0x{result & 0xffffffff:08X}'
            details['profileRemoved'] = folder is not None and not folder.exists()
    filename = ('appcontainer-protected-mux.json' if mux_only else
        'appcontainer-audio-inherited-temp.json' if audio_inherited_temp else
        'appcontainer-audio-only.json' if audio_only else
        'appcontainer-encoder-static.json' if encoder_diagnostic and static_encoder else
        'appcontainer-encoder-stdio.json' if encoder_diagnostic else
        'appcontainer-pipe-esbuild.json' if pipe_diagnostic else
        'appcontainer-protected-full.json' if full_episode else
        'appcontainer-remotion-pipes-static.json' if runtime_pipes and static_encoder else
        'appcontainer-remotion-pipes.json' if runtime_pipes else
        'appcontainer-remotion.json' if render_diagnostic else
        f'appcontainer-browser-node-{browser_stdio}.json' if browser_stdio else
        'appcontainer-browser.json' if browser_diagnostic else
        'appcontainer-node-diagnostic.json' if node_diagnostic else
        'appcontainer-studio.json' if studio_route else 'appcontainer-process.json')
    output = root / filename
    output.write_text(json.dumps(details, indent=2) + '\n', encoding='utf8')
    print(json.dumps(details))


def stage_ordinary(destination, sid, render_diagnostic=False, full_episode=False, audio_only=False):
    def allow(path, qualifier):
        acl = subprocess.run([os.environ['SystemRoot'] + r'\System32\icacls.exe', path,
                              '/grant', f'*{sid}:{qualifier}'], capture_output=True, text=True)
        if acl.returncode:
            raise OSError(acl.stdout.strip()+' '+acl.stderr.strip())

    destination.mkdir()
    allow(destination, '(OI)(CI)RX')
    scripts = destination / 'scripts'
    scripts.mkdir()
    for script in ('create-episode.py', 'lock-direction.py', 'voice_transcript.py'):
        shutil.copyfile(studio/'scripts'/script, scripts/script)
    if full_episode:
        for script in ('directed-audio.py','audio-library.py'):
            shutil.copyfile(studio/'scripts'/script,scripts/script)
        audio = destination/'assets/audio'
        audio.mkdir(parents=True)
        for name in ('registry.json','approved-presets.json'):
            source_asset=studio/'assets/audio'/name
            if source_asset.is_file():
                shutil.copyfile(source_asset,audio/name)
        exports=destination/'exports'
        exports.mkdir()
        allow(exports,'(OI)(CI)M')
    node = destination/'Dependencies/Node'
    node.mkdir(parents=True)
    shutil.copyfile(studio/'Dependencies/Node/node.exe',node/'node.exe')
    modules = studio/'assets/remotion-starter/node_modules'
    dependency_copy = destination/'node_modules'
    if render_diagnostic:
        shutil.copytree(modules,dependency_copy,ignore=shutil.ignore_patterns('.cache','.remotion'))
    elif not audio_only:
        stage_typechecker(modules,dependency_copy)
    starter = destination / 'assets/remotion-starter'
    shutil.copytree(studio/'assets/remotion-starter',starter,ignore=shutil.ignore_patterns(
        'node_modules','out','render-temp','.remotion','.cache','__pycache__'))
    projects = destination / 'projects'
    projects.mkdir()
    allow(projects, '(OI)(CI)M')
    donor = studio/'projects/platform-street-reverse'
    fixture = destination/'checked-input'
    fixture.mkdir()
    shutil.copytree(donor/'voice', fixture/'voice')
    shutil.copyfile(donor/'voice-request.json', fixture/'voice-request.json')
    motion = root.parent/'moving-deck-contact'
    for name in ('direction.json','episode-set.ts'):
        shutil.copyfile(motion/name,fixture/name)



def stage_audio_runtime(destination):
    source=studio/'Dependencies/VideoAnalysis'
    out=destination/'Dependencies/VideoAnalysis'
    out.mkdir(parents=True)
    required=('python.exe','python312.dll','python312.zip','python312._pth')
    files=[x for x in source.iterdir() if x.is_file() and (x.name in required or x.suffix in ('.dll','.pyd'))]
    for x in files:
        shutil.copyfile(x,out/x.name)
    packages=Path('Lib/site-packages')
    for member in ('numpy','numpy.libs','scipy','scipy.libs'):
        shutil.copytree(source/packages/member,out/packages/member,ignore=shutil.ignore_patterns('__pycache__','tests'))
    # This interpreter only checks the existing locked request in the stock renderer.
    qwen_roles=('python.exe','python312.dll','python312.zip','vcruntime140.dll','vcruntime140_1.dll','unicodedata.pyd')
    qwen_source=studio/'Dependencies/QwenTTS'
    qwen=destination/'Dependencies/QwenTTS'
    qwen.mkdir()
    for name in qwen_roles:
        shutil.copyfile(qwen_source/name,qwen/name)
    (qwen/'python312._pth').write_text('python312.zip\n.\n',encoding='ascii')
    return {'dspInterpreterSHA256':file_sha256(out/'python.exe'),
            'requestInterpreterSHA256':file_sha256(qwen/'python.exe'),
            'scope':'The recorded narration and word alignment are reused. This copy does not stage the Qwen weights.'}



def stage_existing_picture(destination):
    video=root/'appcontainer-protected-full-picture.mp4'
    receipt=root/'appcontainer-protected-picture.receipt.json'
    checked=json.loads(receipt.read_bytes())
    if file_sha256(video)!=checked['pictureSha256']:
        raise RuntimeError('Retained protected picture differs from its ordinary receipt')
    fixture=destination/'checked-input'
    shutil.copyfile(video,fixture/'protected-picture.mp4')
    shutil.copyfile(receipt,fixture/'protected-picture.receipt.json')
    codec=destination/'assets/remotion-starter/node_modules/@remotion/compositor-win32-x64-msvc'
    codec.mkdir(parents=True,exist_ok=True)
    supply=checked_static_encoder()
    for name in ('ffmpeg.exe','ffprobe.exe','LICENSE'):
        shutil.copyfile(supply/name,codec/name)
    return checked


def stage_typechecker(modules, dependency_copy):
    # Typechecking needs the actual compiler, package manifests and declarations.
    shutil.copytree(modules/'typescript',dependency_copy/'typescript')
    for directory, children, names in os.walk(modules,followlinks=False):
        directory = Path(directory)
        children[:] = [d for d in children if d not in {'.cache','typescript'} and
                       not (directory/d).is_junction() and not (directory/d).is_symlink()]
        for name in names:
            if name != 'package.json' and not name.endswith(('.d.ts','.d.mts','.d.cts')):
                continue
            source = directory/name
            if source.is_symlink():
                continue
            output = dependency_copy/source.relative_to(modules)
            output.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(source,output)

def disposable_job(process, close):
    """Close the scoped Windows job before clearing its temporary dependencies."""
    class BasicLimits(c.Structure):
        _fields_ = [('perProcessTime',c.c_longlong),('perJobTime',c.c_longlong),
            ('flags',w.DWORD),('minWorkingSet',c.c_size_t),('maxWorkingSet',c.c_size_t),
            ('maxProcesses',w.DWORD),('affinity',c.c_size_t),('priority',w.DWORD),('schedule',w.DWORD)]

    class JobLimits(c.Structure):
        _fields_ = [('basic',BasicLimits),('io',c.c_ulonglong*6),('memory',c.c_size_t*4)]

    create_job = fn(kernel,'CreateJobObjectW',w.HANDLE,PTR,w.LPCWSTR)
    configure_job = fn(kernel,'SetInformationJobObject',w.BOOL,w.HANDLE,c.c_int,PTR,w.DWORD)
    assign_job = fn(kernel,'AssignProcessToJobObject',w.BOOL,w.HANDLE,w.HANDLE)
    handle = create_job(None,None)
    check(handle)
    try:
        limits = JobLimits()
        limits.basic.flags = 0x2000
        check(configure_job(handle,9,c.byref(limits),c.sizeof(limits)))
        check(assign_job(handle,process))
        return handle
    except BaseException:
        close(handle)
        raise


def stop_disposable_job(job, close):
    """Wait for Chromium and other children to release their staged files."""
    class Accounting(c.Structure):
        _fields_ = [('timing',c.c_longlong*4),('pageFaults',w.DWORD),
            ('total',w.DWORD),('active',w.DWORD),('terminated',w.DWORD)]

    terminate = fn(kernel,'TerminateJobObject',w.BOOL,w.HANDLE,w.UINT)
    query = fn(kernel,'QueryInformationJobObject',w.BOOL,w.HANDLE,c.c_int,PTR,w.DWORD,PTR)
    try:
        check(terminate(job,1))
        until = time.monotonic()+10
        info = Accounting()
        while True:
            check(query(job,1,c.byref(info),c.sizeof(info),None))
            if info.active == 0:
                return
            if time.monotonic() >= until:
                raise TimeoutError('Temporary render children have not released their files')
            time.sleep(.1)
    finally:
        close(job)


def checked_static_encoder():
    folder=Path('E:/3D-Studio-Reconstruction/RC01/ffmpeg-diagnostic')
    receipt=json.loads((folder/'receipt.json').read_bytes())
    if not receipt['version'].startswith('ffmpeg version 9.1'):
        raise RuntimeError('The isolated FFmpeg version differs from the diagnostic pin')
    for name in ('ffmpeg.exe','ffprobe.exe','LICENSE'):
        if file_sha256(folder/name)!=receipt['files'][name]:
            raise RuntimeError(f'FFmpeg diagnostic asset changed: {name}')
    return folder


def stage_render_diagnostic(destination,runtime_pipes=False,static_encoder=False):
    """Adapt only the disposable Remotion installation for this controlled test."""
    relative = '.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64'
    shutil.copytree(studio/relative,destination/relative,ignore=shutil.ignore_patterns('debug.log','*.dmp'))
    runner = destination/'node_modules/@remotion/renderer/dist/browser/BrowserRunner.js'
    version = json.loads((runner.parents[2]/'package.json').read_bytes())['version']
    if version != '4.0.540':
        raise RuntimeError('Unexpected Remotion version for the disposable render comparison')
    before = file_sha256(runner)
    if runtime_pipes:
        script = root/'protected-subprocess-diagnostic.mjs'
        shutil.copyfile(script,destination/script.name)
        (destination/'protected-filesystem.cjs').write_text(NATIVE_REALPATH,encoding='utf8')
        info={'remotionVersion':version,'disposableOnly':True,
            'chromeSHA256':file_sha256(destination/relative/'chrome-headless-shell.exe'),
            'stockBrowserRunnerSHA256':before,'pipeDiagnosticSHA256':file_sha256(script),
            'scope':'Stock renderer, bundler and browser with test-only process and native path adapters.'}
        if static_encoder:
            tools=checked_static_encoder()
            compositor=destination/'node_modules/@remotion/compositor-win32-x64-msvc'
            for name in ('ffmpeg.exe','ffprobe.exe'):
                shutil.copyfile(tools/name,compositor/name)
            shutil.copyfile(tools/'LICENSE',compositor/'FFmpeg-diagnostic-LICENSE')
            info['encoder']={'distribution':'Gyan FFmpeg 9.1 essentials',
                'sha256':file_sha256(compositor/'ffmpeg.exe'),'scope':'Disposable staging only'}
        return info
    source = runner.read_text(encoding='utf8')
    start = source.index('    const stdio = dumpio')
    end = source.index('    const transport =',start)
    source = source[:start]+FILE_BACKED_BROWSER+source[end:]
    runner.write_text(source,encoding='utf8')
    cpu = destination/'node_modules/@remotion/renderer/dist/get-cpu-count.js'
    cpu_source=cpu.read_text(encoding='utf8')
    needle='    const nproc = (0, exports.getConcurrencyFromNProc)();'
    if cpu_source.count(needle)!=1:
        raise RuntimeError('Unexpected CPU lookup in disposable renderer')
    cpu_source=cpu_source.replace(needle,"    const nproc = process.platform === 'win32' ? null : (0, exports.getConcurrencyFromNProc)();")
    cpu.write_text(cpu_source,encoding='utf8')
    (destination/'protected-filesystem.cjs').write_text(NATIVE_REALPATH,encoding='utf8')
    return {'remotionVersion':version,'disposableOnly':True,
        'chromeSHA256':file_sha256(destination/relative/'chrome-headless-shell.exe'),
        'browserRunnerBefore':before,'browserRunnerAfter':file_sha256(runner),
        'scope':'Temporary browser log, native path lookup and Windows CPU discovery through Node only. The shared candidate dependencies are untouched.'}


def file_sha256(path):
    with path.open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


CHILD = """
import hashlib
import json
import os
import time
from pathlib import Path
import shutil
import subprocess
import sys

episode, protected, other = map(Path, sys.argv[1:4])
report = {}
before = episode / 'editable.txt'
before.write_text('episode test', encoding='utf8')
after = before.rename(episode / 'edited.txt')
report['episodeWritable'] = after.read_text(encoding='utf8') == 'episode test'
try:
    report['protectedReadable'] = protected.read_bytes().startswith(b'Studio owned')
except OSError as e:
    report['protectedReadError'] = [e.errno, e.winerror]
for label, op in (
    ('protectedWrite', lambda: protected.write_text('test', encoding='utf8')),
    ('protectedRename', lambda: protected.rename(protected.with_name('renamed.txt'))),
    ('protectedCreate', lambda: protected.with_name('unapproved.txt').write_text('test', encoding='utf8')),
    ('ungrantedRead', lambda: other.read_bytes()),
):
    try:
        op()
        report[label] = {'denied': False}
    except PermissionError as e:
        report[label] = {'denied': True, 'winerror': e.winerror}
if sys.argv[4]:
    studio = Path(sys.argv[4])
    job = studio / 'projects/ProtectedRoute'
    scripts = studio / 'scripts'
    fixture = studio / 'checked-input'

    def invoke(command):
        process = subprocess.run([sys.executable, '-I', '-S', '-B'] + [str(x) for x in command],
                                 capture_output=True, text=True, check=False)
        if process.returncode:
            raise RuntimeError(str(process.returncode)+' '+process.stdout[-1800:]+' '+process.stderr[-1800:])

    try:
        invoke([scripts/'create-episode.py',job,'--id','ProtectedRoute'])
        report['ordinaryEpisodeCreated'] = True
        shutil.copytree(fixture/'voice',job/'voice',dirs_exist_ok=True)
        shutil.copyfile(fixture/'voice-request.json',job/'voice-request.json')
        shutil.copyfile(fixture/'direction.json',job/'direction.json')
        shutil.copyfile(fixture/'episode-set.ts',job/'src/studio/episode-set.ts')
        invoke([scripts/'lock-direction.py',job])
        lock = job/'src/direction.json'
        report['ordinaryLockSha256'] = hashlib.sha256(lock.read_bytes()).hexdigest()
        report['clockFrames'] = json.loads(lock.read_bytes())['timing']['total']
        assert json.loads((job/'package.json').read_bytes())['scripts']['typecheck']=='tsc --noEmit'
        node = studio/'Dependencies/Node/node.exe'
        if sys.argv[8] in ('pipes-static','pipes-full','audio-only','audio-inherited','mux-only'):
            report['typecheckEvidence']='Same compiler, sources and 164-frame packet as appcontainer-remotion-pipes.json'
        else:
            tsc = studio/'node_modules/typescript/bin/tsc'
            typecheck = subprocess.run([node,tsc,'--noEmit'],cwd=job,capture_output=True,text=True,check=False,timeout=12)
            report['normalTypecheckExit'] = typecheck.returncode
            if typecheck.returncode:
                report['normalTypecheckError'] = typecheck.stdout[-3000:]+' '+typecheck.stderr[-1800:]
                flags = ['--preserve-symlinks', '--preserve-symlinks-main']
                diagnostic = subprocess.run([node,*flags,tsc,'--noEmit'],cwd=job,capture_output=True,text=True,check=False,timeout=22)
                report['typecheckWithModulePathOptions'] = {'nodeOptions':flags,'exit':diagnostic.returncode,
                    'output':diagnostic.stdout[-1800:]+' '+diagnostic.stderr[-1600:]}
                root_check = ("const fs=require('node:fs'); const checks={}; "
                             + "for (const drive of ['C:','F:']) { const p=drive+String.fromCharCode(92); "
                             + "try { fs.lstatSync(p); checks[drive]='readable' } catch (e) { checks[drive]=e.code } } "
                             + "console.log(JSON.stringify(checks));")
                roots = subprocess.run([node,'-e',root_check],cwd=job,capture_output=True,text=True,check=False,timeout=7)
                if roots.returncode==0:
                    report['nodeVolumeRootMetadata'] = json.loads(roots.stdout)
        # Check the real render entry's visual input hash without launching Chrome.
        flags = ['--preserve-symlinks', '--preserve-symlinks-main']
        entry = job/'scripts/render-episode.mjs'
        render_check = {}
        probe_entry = entry.with_name('diagnostic-native-path.mjs')
        try:
            original = entry.read_text(encoding='utf-8')
            target = 'const location = fs.realpathSync(name);'
            routes = [('stock',entry)]
            if target in original:
                probe_entry.write_text(original.replace(target,
                    'const location = fs.realpathSync.native(name);'), encoding='utf-8')
                routes.append(('nativePathControl',probe_entry))
            for route, script in routes:
                checked = subprocess.run([node,*flags,script,'--visual-source-hash'],
                                         cwd=job, capture_output=True, text=True, timeout=8)
                render_check[route] = {'exit':checked.returncode,
                    'stdout':checked.stdout.strip(), 'stderr':checked.stderr[-1700:]}
        except (OSError, subprocess.TimeoutExpired) as e:
            render_check['error'] = str(e)
        finally:
            probe_entry.unlink(missing_ok=True)
        report['ordinaryRenderInputHash'] = render_check
        if sys.argv[8]=='mux-only':
            out=job/'out'
            out.mkdir()
            picture=out/'protected-picture.mp4'
            shutil.copyfile(fixture/'protected-picture.mp4',picture)
            shutil.copyfile(fixture/'protected-picture.receipt.json',Path(str(picture)+'.receipt.json'))
            export=studio/'exports/protected-final.mp4'
            interpreter=studio/'Dependencies/VideoAnalysis/python.exe'
            env={**os.environ,'NODE_OPTIONS':' '.join(flags)}
            with (episode/'protected-audio.log').open('w+b') as stream:
                mux=subprocess.run([interpreter,'-B',scripts/'directed-audio.py',job,
                    '--picture',picture,'--export',export],
                    cwd=job,env=env,stdout=stream,stderr=subprocess.STDOUT,timeout=58)
            report['ordinaryAudioExport']={'exit':mux.returncode}
            if mux.returncode==0:
                for artifact in (export,export.with_suffix('.export-qa.json')):
                    shutil.copyfile(artifact,episode/artifact.name)
        elif sys.argv[8] in ('audio-only','audio-inherited'):
            interpreter=studio/'Dependencies/VideoAnalysis/python.exe'
            bootstrap='import faulthandler, runpy, sys; faulthandler.dump_traceback_later(8,repeat=True); sys.argv=sys.argv[1:]; runpy.run_path(sys.argv[0],run_name="__main__")'
            if sys.argv[8]=='audio-inherited':
                bootstrap=(Path(sys.executable).parent/'audio-diagnostic.py').read_text(encoding='utf8')
            with (episode/'protected-audio.log').open('w+b') as stream:
                try:
                    mix=subprocess.run([interpreter,'-B','-c',bootstrap,scripts/'directed-audio.py',job],
                          cwd=job,stdout=stream,stderr=subprocess.STDOUT,timeout=45)
                    status=mix.returncode
                except subprocess.TimeoutExpired:
                    status='timeout'
            report['ordinaryAudioMix']={'exit':status}
            current=job/'out/directed-audio/current.json'
            if status==0:
                known=json.loads(current.read_bytes())
                folder=current.parent/known['directory']
                report['ordinaryAudioMix']['report']=json.loads((folder/'report.json').read_bytes())
        elif sys.argv[8]:
            package = json.loads((job/'package.json').read_bytes())
            assert package['scripts']['render']=='node scripts/render-episode.mjs'
            output_folder = job/'out'
            output_folder.mkdir()
            full = sys.argv[8]=='pipes-full'
            output = output_folder/('protected-picture.mp4' if full else 'protected-three-frames.mp4')
            temp = job/'render-temp'
            temp.mkdir()
            env = {**os.environ, 'TMP':str(temp), 'TEMP':str(temp),
                   'NODE_OPTIONS':' '.join(flags)+' --require="'+(studio/'protected-filesystem.cjs').as_posix()+'"'}
            if sys.argv[8].startswith('pipes'):
                env['NODE_OPTIONS'] += ' --import='+(studio/'protected-subprocess-diagnostic.mjs').as_uri()
            cmd = [node,entry,'ProtectedRoute',output,'--props=src/direction.json',
                   '--concurrency=1','--bundle-cache=false','--disallow-parallel-encoding']
            if not full:
                cmd.extend(['--frames=0-2','--scale=0.25'])
            with (episode/'protected-render.log').open('w+b') as stream:
                process = subprocess.Popen(cmd,cwd=job,env=env,stdout=stream,stderr=subprocess.STDOUT)
                try:
                    status = process.wait(timeout=210 if full else 160)
                except subprocess.TimeoutExpired:
                    status = 'timeout'
                    process.kill()
                    process.wait(timeout=5)
            report['diagnosticRender'] = {'exit':status,'args':[str(x) for x in cmd[2:]]}
            if status == 0 and output.is_file():
                if full:
                    picture_receipt=Path(str(output)+'.receipt.json')
                    assert picture_receipt.is_file()
                    shutil.copyfile(picture_receipt,episode/'protected-picture.receipt.json')
                    shutil.copyfile(output,episode/'protected-full-picture.mp4')
                    export=studio/'exports/protected-final.mp4'
                    interpreter=studio/'Dependencies/VideoAnalysis/python.exe'
                    with (episode/'protected-audio.log').open('w+b') as stream:
                        mux=subprocess.run([interpreter,'-B',scripts/'directed-audio.py',job,
                                  '--picture',output,'--export',export],
                                  cwd=job,env=env,stdout=stream,stderr=subprocess.STDOUT,timeout=95)
                    report['ordinaryAudioExport']={'exit':mux.returncode}
                    if mux.returncode==0 and export.is_file():
                        for name in (export,export.with_suffix('.export-qa.json')):
                            shutil.copyfile(name,episode/name.name)
                else:
                    shutil.copyfile(output,episode/output.name)
        # Open the ordinary protected file for writing with no truncation.
        for name, path in [('normalStarter',studio/'assets/remotion-starter/DIRECTING.md'),
                           ('normalCompiler',scripts/'lock-direction.py')]:
            try:
                with path.open('r+b'):
                    report[name+'WriteDenied'] = False
            except PermissionError:
                report[name+'WriteDenied'] = True
        if job.resolve(strict=True) != job or job.parent.resolve(strict=True) != studio / 'projects':
            raise RuntimeError('Project cleanup escaped its disposable queue')
        if sys.argv[8]:
            report['ordinaryProjectCleanup'] = 'host after the isolated process tree exits'
        else:
            shutil.rmtree(job)
            report['ordinaryProjectCleanup'] = not job.exists()
    except Exception as e:
        report['ordinaryRouteError'] = str(e)
node_probe = Path(sys.executable).with_name('node.exe')
if sys.argv[6]:
    command = [node_probe, '--preserve-symlinks-main',
      node_probe.with_name('browser-witness.mjs'), sys.argv[6], episode]
    env = {**os.environ, 'PROBE_BROWSER_LAUNCH':sys.argv[7]}
    launch = episode/'browser-command.json'
    browser = None
    witness = None
    try:
        with (episode/'browser-node.log').open('w+b') as control_log, (episode/'browser-native.log').open('w+b') as browser_log:
            witness = subprocess.Popen(command, cwd=episode, env=env,
                                       stdout=control_log,stderr=subprocess.STDOUT)
            deadline = time.monotonic()+8
            while not launch.is_file() and witness.poll() is None and time.monotonic()<deadline:
                time.sleep(.05)
            if launch.is_file():
                argv = json.loads(launch.read_bytes())
                browser = subprocess.Popen([sys.argv[6],*argv],cwd=episode,
                                     stdout=browser_log,stderr=subprocess.STDOUT,
                                     creationflags=subprocess.CREATE_NO_WINDOW)
                report['nativeBrowserPid'] = browser.pid
            result = witness.wait(timeout=26)
            control_log.seek(0)
            observed = control_log.read().decode(errors='replace').strip()
            report['browserWitness'] = {'exit':result,'output':observed[-4200:]}
            if result==0 and observed:
                report['browserWitness']['result'] = json.loads(observed)
            if browser is not None:
                try:
                    report['nativeBrowserExit'] = browser.wait(timeout=6)
                except subprocess.TimeoutExpired:
                    report['nativeBrowserExit'] = 'did not close'
    except (OSError,ValueError,subprocess.TimeoutExpired) as e:
        report['browserWitness'] = {'error':str(e)}
    finally:
        for process in (browser,witness):
            if process is not None and process.poll() is None:
                process.kill()
                process.wait(timeout=3)
        browser_log = episode/'browser-native.log'
        if browser_log.is_file():
            report['nativeBrowserLog'] = browser_log.read_bytes()[-3500:].decode(errors='replace')
    progress = episode/'browser-progress.json'
    if progress.is_file():
        report['browserProgress'] = json.loads(progress.read_bytes())
elif sys.argv[10]:
    tools = Path(sys.argv[10])
    executable = tools/'ffmpeg.exe'
    image = tools/'frame.jpg'
    parameters = ['-nostdin','-v','error','-r','30','-loop','1','-i',str(image),'-frames:v','3',
         '-threads','1','-c:v','libx264','-pix_fmt','yuv420p','-f','mp4']
    for mode in ('regular-file','anonymous-pipe','container-socket'):
        output = episode/(mode+'.mp4')
        command = [executable,*parameters,output]
        result = {}
        try:
            if mode=='regular-file':
                with (episode/'encoder.log').open('w+b') as stream:
                    p = subprocess.run(command,cwd=episode,
                        stdin=subprocess.DEVNULL,stdout=stream,stderr=stream,timeout=12)
                    stream.seek(0)
                    result={'exit':p.returncode,'output':stream.read().decode(errors='replace')[-1800:]}
            elif mode=='anonymous-pipe':
                p = subprocess.run(command,cwd=episode,capture_output=True,text=True,timeout=12)
                result={'exit':p.returncode,'output':(p.stdout+p.stderr)[-1800:]}
            else:
                runtime = node_probe.parent
                p = subprocess.run([node_probe,'--preserve-symlinks','--preserve-symlinks-main',
                    '--import='+ (runtime/'protected-subprocess-diagnostic.mjs').as_uri(),
                    runtime/'encoder-witness.cjs',*command],cwd=episode,capture_output=True,text=True,timeout=12)
                result={'witnessExit':p.returncode,'trace':p.stderr[-1800:]}
                if p.stdout.strip(): result.update(json.loads(p.stdout))
        except (OSError,ValueError,subprocess.TimeoutExpired) as e:
            result={'error':str(e)}
        if output.is_file():
            result['bytes']=output.stat().st_size
            result['sha256']=hashlib.sha256(output.read_bytes()).hexdigest()
        report['encoder-'+mode]=result
elif sys.argv[9]:
    try:
        check = subprocess.run([node_probe, '--preserve-symlinks','--preserve-symlinks-main',
             node_probe.with_name('pipe-witness.cjs'),sys.argv[9]],
             cwd=episode, capture_output=True,text=True,timeout=24)
        report['pipeWitness'] = {'exit':check.returncode,'stdout':check.stdout.strip(),
                                 'stderr':check.stderr[-4000:]}
        if check.stdout.strip():
            report['pipeWitness']['result'] = json.loads(check.stdout)
    except (OSError,ValueError,subprocess.TimeoutExpired) as e:
        report['pipeWitness'] = {'error':str(e)}
elif node_probe.is_file():
    probe = (
        "const fs=require('node:fs'); const net=require('node:net'); const o={}; "
        "const known=process.argv[1]; "
        "for(const [k,f] of [['default',fs.realpathSync],['native',fs.realpathSync.native]]) "
        "{try { f(known); o[k]='resolved'; } catch(e) { o[k]={code:e.code, path:e.path}; }} "
        "const server=net.createServer(s=>s.end('ok')); "
        "server.on('error',e=>{o.loopback={bind:e.code}; console.log(JSON.stringify(o));}); "
        "server.listen(0,'127.0.0.1',()=>{const connection=net.connect(server.address().port,'127.0.0.1'); "
        "connection.on('data',d=>{o.loopback={bind:'allowed',connect:'allowed',data:d.toString()}; "
        "connection.end(); server.close(()=>console.log(JSON.stringify(o)));}); "
        "connection.on('error',e=>{o.loopback={bind:'allowed',connect:e.code}; server.close(()=>console.log(JSON.stringify(o)));});"
        "});"
    )
    try:
        a=subprocess.run([node_probe,'-e',probe,str(protected)],cwd=episode,
                         capture_output=True,text=True,check=False,timeout=8)
        report['nodeProbe'] = {'exit': a.returncode,
          'result': json.loads(a.stdout) if a.stdout.strip() else None,
          'stderr':a.stderr[-1500:]}
    except subprocess.TimeoutExpired:
        report['nodeProbe']={'state':'timeout'}
    compiler = sys.argv[5]
    if compiler:
        command = [compiler, '--noEmit', '--target', 'es2023', 'character-action.ts']
        for mode, flags in [('defaultCompiler',[]),('modulePathsCompiler',['--preserve-symlinks','--preserve-symlinks-main'])]:
            try:
                check = subprocess.run([node_probe,*flags,*command],cwd=episode,timeout=9,
                                       capture_output=True,text=True,check=False)
                report[mode]={'exit':check.returncode,'output':(check.stdout+check.stderr)[-1500:]}
            except subprocess.TimeoutExpired:
                report[mode]={'state':'timeout'}
(episode / 'result.json').write_text(json.dumps(report), encoding='utf8')
"""

BROWSER = r"""
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const [chrome, scratch] = process.argv.slice(2);
const profile = path.join(scratch,'browser-profile');
const activePort = path.join(profile,'DevToolsActivePort');
const writeStage = (stage, data = {}) => {
  fs.writeFileSync(path.join(scratch,'browser-progress.json'),JSON.stringify({stage,...data}));
};
writeStage('entered node');
const page = '<canvas width="1" height="1"></canvas><script>'
  + 'const gl = document.querySelector("canvas").getContext("webgl2");'
  + 'const report = {webgl2: Boolean(gl)};'
  + 'if (gl) { const bytes = new Uint8Array(4); gl.clearColor(1,0.5,0,1);'
  + 'gl.clear(gl.COLOR_BUFFER_BIT); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);'
  + 'report.pixel = Array.from(bytes); const ext=gl.getExtension("WEBGL_debug_renderer_info");'
  + 'report.renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null; }'
  + 'fetch("/observed?result="+encodeURIComponent(JSON.stringify(report)));'
  + '</script>';
let observation;
const server = createServer((req,res) => {
  const url = new URL(req.url,'http://127.0.0.1');
  if (url.pathname === '/observed') observation = JSON.parse(url.searchParams.get('result'));
  res.setHeader('Content-Type','text/html; charset=UTF-8');
  res.end(url.pathname === '/' ? page : '');
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url = 'http://127.0.0.1:' + server.address().port;
writeStage('local server ready',{url});
const args = [
  url, '--headless=old', '--use-gl=angle', '--no-sandbox',
  '--disable-background-networking', '--disable-breakpad', '--disable-component-update',
  '--no-proxy-server', '--enable-features=NetworkService,NetworkServiceInProcess,CanvasDrawElement',
  '--no-first-run', '--ignore-gpu-blocklist', '--remote-debugging-port=0', '--user-data-dir='+profile
];
const mode = process.env.PROBE_BROWSER_LAUNCH;
const nativeLaunch = mode === 'native';
const file = mode === 'node-file' ? fs.openSync(path.join(scratch,'browser-file-stdio.log'),'w') : null;
const browser = nativeLaunch ? null :
  spawn(chrome,args,{cwd:scratch,windowsHide:true,stdio:['ignore','ignore',file ?? 'pipe']});
if (file !== null) fs.closeSync(file);
const report = {args, pid:browser?.pid ?? null, nativeLaunch};
if (nativeLaunch) {
  const pending = path.join(scratch,'browser-command.pending');
  fs.writeFileSync(pending,JSON.stringify(args));
  fs.renameSync(pending,path.join(scratch,'browser-command.json'));
}
writeStage('browser launched',report);
let stderr = '';
browser?.stderr?.setEncoding('utf8').on('data',chunk => {stderr=(stderr+chunk).slice(-5000);});
browser?.on('error',error => {report.error = error.message;});
const closed = browser ? once(browser,'close').catch(() => {}) : null;
let cdpSocket;
try {
  const deadline = Date.now() + 18000;
  while (Date.now() < deadline && !report.error && (!browser || browser.exitCode === null)) {
    if (!report.devtools && fs.existsSync(activePort)) {
      const [port] = fs.readFileSync(activePort,'utf8').trim().split(/\r?\n/);
      if (port) {
        const response = await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(2000)});
        report.devtools = await response.json();
      }
    }
    writeStage('polling browser',{...report,stderr,page:observation ?? null});
    if (report.devtools && observation) break;
    await delay(150);
  }
  report.page = observation ?? null;
  if (report.devtools?.webSocketDebuggerUrl) {
    cdpSocket = new WebSocket(report.devtools.webSocketDebuggerUrl);
    await Promise.race([once(cdpSocket,'open'),delay(1800)]);
    if (cdpSocket.readyState === WebSocket.OPEN) {
      cdpSocket.send(JSON.stringify({id:1,method:'Browser.close'}));
      if (closed) await Promise.race([closed,delay(4500)]);
    }
  }
} catch (error) {
  report.error = error.message;
} finally {
  cdpSocket?.close();
  if (browser?.exitCode === null && browser.pid) {
    browser.kill();
    await Promise.race([closed,delay(4000)]);
  }
  server.closeAllConnections();
  server.close();
  report.browserExit = browser?.exitCode ?? null;
  report.browserStderr = file === null ? stderr :
    fs.readFileSync(path.join(scratch,'browser-file-stdio.log'),'utf8').slice(-5000);
  writeStage('finished',report);
  process.stdout.write(JSON.stringify(report)+'\n',() => process.exit(0));
}
"""



FILE_BACKED_BROWSER = """    const fs = require('node:fs');
    const path = require('node:path');
    const log = path.join(userDataDir,'chromium-stdio.log');
    const fd = fs.openSync(log,'w');
    let proc;
    try {
        proc = childProcess.spawn(executablePath,processArguments,{
            windowsHide:true,env:process.env,stdio:['ignore',fd,fd]
        });
    } finally {
        fs.closeSync(fd);
    }
    let launchError;
    proc.once('error',error => {launchError=error;});
    const deadline=Date.now()+timeout;
    let browserWSEndpoint;
    const activePort = path.join(userDataDir,'DevToolsActivePort');
    while (!browserWSEndpoint && Date.now()<deadline) {
        if (launchError) throw launchError;
        if (proc.exitCode!==null) break;
        if (fs.existsSync(activePort)) {
            const [port,endpoint] = fs.readFileSync(activePort,'utf8').trim().split(/\\r?\\n/);
            if (port && endpoint) browserWSEndpoint='ws://127.0.0.1:'+port+endpoint;
        }
        if (!browserWSEndpoint) await new Promise(done=>setTimeout(done,50));
    }
    if (!browserWSEndpoint) {
        proc.kill();
        const output=fs.readFileSync(log,'utf8').slice(-5000);
        throw new Error('Protected browser startup failed: '+output);
    }
    if (dumpio) console.error('[protected-render] Connected to Chromium from its episode-local profile');
"""

AUDIO_TEMP_WITNESS = r"""
import faulthandler
from pathlib import Path
import runpy
import sys
import tempfile
from uuid import uuid4

faulthandler.dump_traceback_later(8,repeat=True)
episode=Path(sys.argv[2]).resolve(strict=True)
output=episode/'out'
output.mkdir(exist_ok=True)
for label,mode in (('owner-only',0o700),('inherited',0o777)):
    path=output/('permission-test-'+uuid4().hex)
    try:
        path.mkdir(mode=mode)
    except OSError as error:
        print(label,repr(error),error.winerror,flush=True)
    else:
        path.rmdir()
        print(label,'created and removed',flush=True)

original=tempfile.mkdtemp
def local_stage(suffix=None,prefix=None,dir=None):
    parent=Path(dir).resolve() if dir is not None else None
    if parent is None or not parent.is_relative_to(output):
        return original(suffix,prefix,dir)
    candidate=parent/((prefix or 'tmp')+uuid4().hex+(suffix or ''))
    candidate.mkdir()
    return str(candidate)

tempfile.mkdtemp=local_stage
sys.argv=sys.argv[1:]
runpy.run_path(sys.argv[0],run_name='__main__')
"""

PIPE_WITNESS = r"""
const path = require('node:path');
const {createServer, createConnection} = require('node:net');
const {once} = require('node:events');
const {randomUUID} = require('node:crypto');
const childProcess = require('node:child_process');
const assert = require('node:assert/strict');

async function localPipePair() {
  const name = '\\\\?\\pipe\\LOCAL\\StudioRC01-' + randomUUID();
  const server = createServer();
  server.listen(name);
  await once(server,'listening');
  const accepted = once(server,'connection');
  const parent = createConnection(name);
  const [[child]] = await Promise.all([accepted,once(parent,'connect')]);
  server.close();
  return {parent,child};
}

async function main() {
  const directory = process.argv[2];
  const executable = path.join(directory,'esbuild.exe');
  const resolved = path.resolve(executable).toLowerCase();
  process.env.ESBUILD_BINARY_PATH = executable;
  const controls = await Promise.all([localPipePair(),localPipePair(),localPipePair()]);
  const stockSpawn = childProcess.spawn;
  let processHandle;
  let childExit;
  try {
    childProcess.spawn = (command,args,options) => {
      if (path.resolve(command).toLowerCase() !== resolved) return stockSpawn(command,args,options);
      assert.deepEqual(options.stdio,['pipe','pipe','inherit']);
      processHandle = stockSpawn(command,args,{...options,stdio:controls.map(x=>x.child)});
      childExit = once(processHandle,'exit');
      const [stdin,stdout,stderr] = controls.map(x=>x.parent);
      Object.assign(processHandle,{stdin,stdout,stderr,stdio:[stdin,stdout,stderr]});
      stderr.on('data',data=>process.stderr.write(data));
      for (const {child} of controls) child.destroy();
      return processHandle;
    };
    const esbuild = require(path.join(directory,'esbuild-main.cjs'));
    const program = 'export const result: number = 17 * 19;';
    const result = await esbuild.build({
      stdin:{contents:program,loader:'ts',sourcefile:'pipe-witness.ts'},
      bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'
    });
    const compiled = result.outputFiles[0].text;
    const output = {exports:{}};
    new Function('module','exports',compiled)(output,output.exports);
    assert.equal(output.exports.result,323);
    processHandle.ref();
    await esbuild.stop();
    const [exitCode,signal] = await childExit;
    console.log(JSON.stringify({node:process.version,libuv:process.versions.uv,esbuild:esbuild.version,
      decodedExport:output.exports.result,compiledBytes:Buffer.byteLength(compiled),exitCode,signal,
      streamCount:controls.length,endpointScope:'Windows AppContainer local namespace'}));
  } finally {
    childProcess.spawn = stockSpawn;
    if (processHandle && processHandle.exitCode === null && processHandle.signalCode === null) processHandle.kill();
    for (const pair of controls) {
      pair.child.destroy();
      pair.parent.destroy();
    }
  }
}
main().catch(error => {console.error(error.stack);process.exitCode=1;});
"""

ENCODER_WITNESS = r"""
const {spawn} = require('node:child_process');
const [ffmpeg,...args] = process.argv.slice(2);
const processHandle = spawn(ffmpeg,args,{stdio:['pipe','pipe','pipe']});
let output='';
for (const stream of [processHandle.stdout,processHandle.stderr]) {
  stream.on('data',data=>{output=(output+data).slice(-1800);});
}
processHandle.on('error',error=>console.error(error.message));
processHandle.on('close',(exit,signal)=>console.log(JSON.stringify({exit,signal,output})));
"""

NATIVE_REALPATH = """const fs = require('node:fs');
const {syncBuiltinESMExports} = require('node:module');
const child = require('node:child_process');
const path = require('node:path');
for (const name of ['spawnSync','execFileSync','execSync']) {
  const original = child[name];
  child[name] = function(command,...args) {
    const title = name === 'execSync' ? String(command).split(/\\s/)[0] : path.basename(String(command));
    fs.writeSync(2,'[protected-render] '+name+' '+title+'\\n');
    return original.call(this,command,...args);
  };
}
const originalSpawn = child.ChildProcess.prototype.spawn;
child.ChildProcess.prototype.spawn = function(options) {
  fs.writeSync(2,'[protected-render] spawn '+path.basename(options.file)+'\\n');
  return originalSpawn.call(this,options);
};

for (const key of ['realpath','realpathSync']) {
  const native = fs[key].native;
  native.native = native;
  fs[key] = native;
}
syncBuiltinESMExports();
"""


if __name__ == '__main__':
    browser_modes = {'--browser':None, '--browser-node-file':'file', '--browser-node-pipe':'pipe'}
    states = ['--studio','--node-diagnostic','--render-diagnostic','--render-pipes','--render-pipes-static',
              '--render-protected-full','--audio-protected','--audio-inherited-temp','--mux-protected','--pipe-esbuild',
              '--encoder-stdio','--encoder-static',*browser_modes]
    if len(sys.argv)>2 or (len(sys.argv)==2 and sys.argv[1] not in states):
        raise SystemExit('Select a single test from '+', '.join(states))
    selected = sys.argv[1] if len(sys.argv)==2 else None
    render = selected in ('--render-diagnostic','--render-pipes','--render-pipes-static','--render-protected-full')
    run(selected in ('--studio','--audio-protected','--audio-inherited-temp','--mux-protected') or render,node_diagnostic=selected=='--node-diagnostic',
        browser_diagnostic=selected in browser_modes,browser_stdio=browser_modes.get(selected),
        render_diagnostic=render,pipe_diagnostic=selected=='--pipe-esbuild',
        runtime_pipes=selected in ('--render-pipes','--render-pipes-static','--render-protected-full'),
        encoder_diagnostic=selected in ('--encoder-stdio','--encoder-static'),
        static_encoder=selected in ('--encoder-static','--render-pipes-static','--render-protected-full'),
        full_episode=selected=='--render-protected-full',
        audio_only=selected in ('--audio-protected','--audio-inherited-temp','--mux-protected'),
        audio_inherited_temp=selected=='--audio-inherited-temp',mux_only=selected=='--mux-protected')
