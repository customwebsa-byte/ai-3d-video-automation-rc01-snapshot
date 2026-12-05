"""Run one isolated take from the existing Issue 02 comparison."""
import argparse
import ctypes as win
from datetime import datetime
from pathlib import Path
import hashlib
import json
import os
import subprocess
import time
from tempfile import TemporaryDirectory


class MemoryStatus(win.Structure):
    _fields_ = [('length', win.c_ulong), ('load', win.c_ulong)] + [
        (name, win.c_ulonglong) for name in (
            'total', 'available', 'page_total', 'page_available',
            'virtual_total', 'virtual_available', 'virtual_extended'
        )
    ]


class ProcessMemory(win.Structure):
    _fields_ = [('size', win.c_ulong), ('faults', win.c_ulong)] + [
        (name, win.c_size_t) for name in (
            'peak_working', 'working', 'peak_paged', 'paged', 'peak_nonpaged',
            'nonpaged', 'pagefile', 'peak_pagefile', 'private'
        )
    ]


def measured_memory(process):
    system = MemoryStatus()
    system.length = win.sizeof(system)
    if not win.windll.kernel32.GlobalMemoryStatusEx(win.byref(system)):
        raise win.WinError()
    counters = ProcessMemory()
    counters.size = win.sizeof(counters)
    sampled = win.windll.psapi.GetProcessMemoryInfo(
        win.c_void_p(int(process._handle)), win.byref(counters), counters.size
    )
    return {
        'systemRamAvailableBytes': system.available,
        'systemRamInUseBytes': system.total - system.available,
        'processWorkingSetBytes': counters.working if sampled else None,
        'processPeakWorkingSetBytes': counters.peak_working if sampled else None,
        'processPrivateBytes': counters.private if sampled else None,
    }


def gpu_memory():
    result = subprocess.run(
        ['nvidia-smi', '--query-gpu=memory.used,memory.total', '--format=csv,noheader,nounits'],
        text=True, capture_output=True, timeout=5,
    )
    if result.returncode:
        return None
    return int(result.stdout.split(',')[0].strip())


def save_json(path, value):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(path)


def command_for(args, checkpoint, reference, text, output):
    model = Path(checkpoint['path'])
    lab = model.parents[1]
    if args.config.startswith('drama'):
        backend = args.config.split('-')[1]
        cli = lab / 'engine' / f'audio-v0.9.6-bin-windows-x64-{backend}' / 'audiocpp_cli.exe'
        # Keep codec and most expert staging off VRAM on the 6 GiB comparison GPU.
        placement = (['--session-option', 'fish_drama3.codec_backend=cpu',
                      '--moe-expert-cache-size', '8', '--moe-cpu-expert-layers', '24']
                     if backend == 'vulkan' else
                     ['--moe-expert-cache-size', '32', '--moe-cpu-expert-layers', '0'])
        return [str(cli), '--task', 'clon', '--family', 'fish_drama3',
                '--backend', backend, '--mode', 'offline', '--model', str(model),
                '--voice-ref', reference['path'], '--request-option', 'reference_text=' + reference['transcript'],
                '--text', text, '--out', str(output), '--out-format', 'float32',
                '--threads', '4', '--max-tokens', str(args.max_tokens), '--seed', str(args.seed),
                '--request-option', 'text_chunk_size=512',
                '--moe-disk-experts', 'true', *placement, '--moe-disk-expert-read-threads', '2',
                '--metrics', '--log', '--load-progress', '1']
    backend = 'vulkan' if args.config.endswith('-vk') else 'cpu'
    cli = lab / f'build-{backend}' / 's2.exe'
    placement = ['--vulkan', '0', '--gpu-layers', str(args.gpu_layers)] if backend == 'vulkan' else ['--gpu-layers', '0']
    return [str(cli), '--model', str(model), '--tokenizer', str(model.parent / 'tokenizer.json'),
            '--text', text, '--prompt-audio', reference['path'], '--prompt-text', reference['transcript'],
            '--output', str(output), '--threads', '4', '--max-tokens', str(args.max_tokens),
            '--no-dynamic-normalize', '--no-trim-silence', '--no-normalize',
            '--codec-cpu', '--log-level', 'info', *placement]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('config', choices=(
        'drama-cpu', 'drama-vulkan', 's2-q8', 's2-q6', 's2-q4', 's2-f16',
        's2-q8-vk', 's2-q6-vk', 's2-q4-vk', 's2-f16-vk',
    ))
    parser.add_argument('trial_id')
    parser.add_argument('--passage', choices=('approved', 'tongaFull', 'ocean', 'oceanHistorical'), default='approved')
    parser.add_argument('--direction', help='Optional performance cue passed as an inline Fish tag')
    parser.add_argument('--conditioning', type=Path,
                        help='Use a checked same-source reference receipt from the comparison lab')
    parser.add_argument('--drama-weights', choices=('bf16-head', 'q8-head'), default='bf16-head',
                        help='Pinned Drama variant. Both retain the same codec and Q4 expert precision.')
    parser.add_argument('--seed', type=int, default=1006, help='Drama 3 native seed. S2 CLI does not expose a seed.')
    parser.add_argument('--max-tokens', type=int)
    parser.add_argument('--checkpoint-only', action='store_true', help='Save S2 output codes and free the GPU before decoding')
    parser.add_argument('--gpu-layers', type=int, default=12)
    parser.add_argument('--timeout', type=float, default=1200)
    args = parser.parse_args()
    if args.checkpoint_only and not (args.config.startswith('s2-') and args.config.endswith('-vk')):
        parser.error('--checkpoint-only uses the rebuilt S2 Vulkan lab engine')
    if not args.trial_id.isascii() or not args.trial_id.replace('-', '').isalnum():
        parser.error('Choose a unique trial identifier using letters, digits and hyphens')
    base = Path(__file__).resolve().parent
    benchmark = json.loads((base / 'benchmark.json').read_text(encoding='utf-8'))
    if benchmark.get('execution', {}).get('generationPaused'):
        parser.error('New narration trials are paused by the owner')
    if not benchmark['referenceReuse']['ownerConfirmed']:
        parser.error('The original reference clearance is missing')
    reference = benchmark['approved']['reference']
    conditioning = None
    if args.conditioning:
        receipt_path = args.conditioning.resolve()
        folders = (base / 'conditioning').resolve()
        if receipt_path.parent != folders or receipt_path.suffix != '.json':
            parser.error('Choose a reference receipt inside the comparison lab')
        receipt_bytes = receipt_path.read_bytes()
        candidate = json.loads(receipt_bytes)
        source_wav = Path(candidate['path']).resolve()
        if (candidate.get('originalApprovedSHA256') != reference['sha256'] or
                candidate.get('speechCheck', {}).get('normalizedWordsMatch') is not True or
                source_wav.parent != folders):
            parser.error('The reference receipt is not tied to the verified local narrator and transcript')
        reference = candidate
        conditioning = {'path': str(receipt_path), 'sha256': hashlib.sha256(receipt_bytes).hexdigest()}
    with Path(reference['path']).open('rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != reference['sha256']:
            parser.error('The original reference hash has changed')
    if args.passage == 'approved':
        script = benchmark['approved']['script']
    else:
        request = json.loads(Path(benchmark['comparisonScripts'][args.passage]).read_text(encoding='utf-8-sig'))
        script = ' '.join(row['text'] for row in request['segments'])
    if args.max_tokens is None:
        args.max_tokens = 320 if args.passage == 'approved' else 1000 if args.config.startswith('drama') else 2100
    downloads = json.loads((base / 'downloads.json').read_text(encoding='utf-8'))
    checkpoint_names = {'q8': 'q8_0', 'q6': 'q6_k', 'q4': 'q4_k_m', 'f16': 'f16'}
    if args.config.startswith('drama'):
        group = 'drama-q8-head' if args.drama_weights == 'q8-head' else 'drama'
        checkpoint = next(row for row in downloads if row['group'] == group and row['path'].endswith('.gguf'))
    else:
        name = f"s2-pro-{checkpoint_names[args.config.split('-')[1]]}.gguf"
        checkpoint = next(row for row in downloads if Path(row['path']).name == name)
    target = base / 'native-takes' / args.trial_id
    target.mkdir(parents=True, exist_ok=False)
    native = target / 'native.wav'
    model_input = f'[{args.direction.strip()}] {script}' if args.direction and args.direction.strip() else script
    command = command_for(args, checkpoint, reference, model_input, native)
    acoustic = target / 'acoustic.s2c'
    if args.checkpoint_only:
        command += ['--save-acoustic-codes', str(acoustic), '--checkpoint-only']
    if not Path(command[0]).is_file() or Path(checkpoint['path']).stat().st_size != checkpoint['size']:
        parser.error('The verified executable or checkpoint is absent or incomplete')

    record = {
        'id': args.trial_id, 'config': args.config, 'start': datetime.now().astimezone().isoformat(),
        'scope': 'Private local comparative evaluation', 'passage': args.passage,
        'referenceSha256': reference['sha256'],
        'checkpoint': checkpoint, 'script': script, 'modelInput': model_input,
        'command': command, 'state': 'starting',
        'deviceGpuBaselineMiB': gpu_memory(), 'deadlineSeconds': args.timeout,
    }
    if conditioning is not None:
        record['conditioningReceipt'] = conditioning
    if args.checkpoint_only:
        with Path(command[0]).open('rb') as engine:
            record['engineSha256'] = hashlib.file_digest(engine, 'sha256').hexdigest()
    with TemporaryDirectory(prefix='scratch-', dir=target) as scratch:
        environment = {**os.environ, 'HF_HUB_OFFLINE': '1', 'TRANSFORMERS_OFFLINE': '1',
                       'TEMP': scratch, 'TMP': scratch}
        record['childScratchPath'] = scratch
        if args.config.startswith('s2'):
            compiler_bin = Path(checkpoint['path']).parents[1] / 'compiler/llvm-mingw-20261117-ucrt-x86_64/bin'
            for dll in ('libc++.dll', 'libunwind.dll'):
                if not (compiler_bin / dll).is_file():
                    parser.error(f'Missing local S2 runtime: {dll}')
            environment['PATH'] = str(compiler_bin) + os.pathsep + environment['PATH']
            record['childRuntimePath'] = str(compiler_bin)
        save_json(target / 'run.json', record)
        started = time.monotonic()
        with (target / 'inference.log').open('wb') as trace, (target / 'resources.jsonl').open('w', encoding='utf-8') as resource_log:
            with subprocess.Popen(command, cwd=Path(command[0]).parent, stdout=trace,
                                  stderr=subprocess.STDOUT, env=environment, creationflags=subprocess.CREATE_NO_WINDOW | subprocess.BELOW_NORMAL_PRIORITY_CLASS) as process:
                record.update(pid=process.pid, state='running')
                save_json(target / 'run.json', record)
                timed_out = False
                max_resources = {}
                while process.poll() is None:
                    values = measured_memory(process)
                    try:
                        values['deviceGpuUsedMiB'] = gpu_memory()
                    except (OSError, subprocess.TimeoutExpired, ValueError):
                        values['deviceGpuUsedMiB'] = None
                    for field, value in values.items():
                        if value is not None and field != 'systemRamAvailableBytes':
                            max_resources[field] = max(value, max_resources.get(field, 0))
                    elapsed = time.monotonic() - started
                    resource_log.write(json.dumps({'seconds': round(elapsed, 3), **values}) + '\n')
                    resource_log.flush()
                    if elapsed >= args.timeout and process.poll() is None:
                        timed_out = True
                        process.kill()
                        break
                    time.sleep(1)
                exit_code = process.wait()
    record['processScratchRemoved'] = not Path(scratch).exists()
    state = 'timeout' if timed_out else 'failed'
    if acoustic.is_file():
        with acoustic.open('rb') as src:
            record['acousticCheckpoint'] = {'path': acoustic.name, 'sha256': hashlib.file_digest(src, 'sha256').hexdigest(),
                                            'bytes': acoustic.stat().st_size}
    if exit_code == 0:
        if args.checkpoint_only and acoustic.is_file():
            state = 'checkpoint ready'
        elif native.is_file():
            state = 'passed process'
    record.update(exitCode=exit_code, wallSeconds=round(time.monotonic() - started, 3),
                  peaks=max_resources, state=state)
    if native.is_file():
        with native.open('rb') as src:
            record['nativeSha256'] = hashlib.file_digest(src, 'sha256').hexdigest()
        record['nativeBytes'] = native.stat().st_size
    save_json(target / 'run.json', record)
    print(json.dumps({key: record[key] for key in ('id', 'state', 'exitCode', 'wallSeconds', 'peaks')}), flush=True)
    return 0 if state in ('passed process', 'checkpoint ready') else 1


if __name__ == '__main__':
    raise SystemExit(main())
