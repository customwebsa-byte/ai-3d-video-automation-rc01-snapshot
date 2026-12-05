from pathlib import Path
import argparse, hashlib, json, os, shutil, subprocess, sys, tempfile, time

parser = argparse.ArgumentParser()
parser.add_argument('--render', action='store_true')
parser.add_argument('--frames', default='0-153')
parser.add_argument('--backend', default='angle')
args=parser.parse_args()

proof = Path(__file__).resolve().parent
studio = proof.parent.parent / 'Studio'
starter = studio / 'assets/remotion-starter'
donor = studio / 'projects/platform-street-reverse'
node = studio / 'Dependencies/Node'
env = {**os.environ, 'PATH': str(node) + os.pathsep + os.environ['PATH']}

def run(command, cwd, log):
    with (proof / log).open('wb') as output:
        subprocess.run([str(item) for item in command], cwd=cwd, env=env,
                       stdout=output, stderr=subprocess.STDOUT, check=True)

with tempfile.TemporaryDirectory(prefix='moving-deck-', dir=studio / 'projects') as path:
    episode = Path(path)
    episode.rmdir()
    run([sys.executable, '-B', studio / 'scripts/create-episode.py', episode,
         '--id', 'MovingDeck'], studio, 'create.log')
    shutil.copytree(donor / 'voice', episode / 'voice', dirs_exist_ok=True)
    shutil.copyfile(donor / 'voice-request.json', episode / 'voice-request.json')
    shutil.copyfile(proof / 'episode-set.ts', episode / 'src/studio/episode-set.ts')
    shutil.copyfile(proof / 'direction.json', episode / 'direction.json')
    run([sys.executable, '-B', studio / 'scripts/lock-direction.py', episode],
        studio, 'lock.log')
    run([node/'npm.cmd','run','typecheck'], episode, 'typecheck.log')
    packet = episode / 'src/direction.json'
    ordinary_scene = 'src/studio/EpisodeScene.tsx'
    assert (episode / ordinary_scene).read_bytes() == (starter / ordinary_scene).read_bytes()
    assert not (episode / 'node_modules').exists()
    shutil.copyfile(packet, proof / 'locked-direction.json')
    receipt = {'ordinarySceneByteIdentical': True,
               'usesParentNodeModules': True,
               'packetSha256': hashlib.sha256(packet.read_bytes()).hexdigest(),
               'pictureClockFrames': json.loads(packet.read_bytes())['timing']['total'],
               'sourceVoiceSha256': hashlib.sha256((episode/'voice/voice.wav').read_bytes()).hexdigest()}
    if args.render:
        start=time.monotonic()
        full = args.frames=='0-153'
        picture = proof / ('moving-deck.mp4' if full else 'preview.mp4')
        command = [node/'npm.cmd', 'run', 'render', '--', 'MovingDeck', picture,
                   '--props=src/direction.json', '--frames='+args.frames,
                   '--scale=0.5', '--image-format=png', '--concurrency=1',
                   '--gl='+args.backend, '--log=verbose']
        run(command, episode, 'render.log' if full else 'preview.log')
        receipt.update(renderSeconds=round(time.monotonic()-start, 2), backend=args.backend,
                       frameRange=[int(x) for x in args.frames.split('-')],
                       pictureSha256=hashlib.sha256(picture.read_bytes()).hexdigest())

        if full:
            preview = proof / 'follow-animatic.mp4'
            cli = starter / 'node_modules/@remotion/cli/remotion-cli.js'
            browser = studio / '.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe'
            run([node/'node.exe', cli, 'render', 'src/studio/direction-animatic.tsx', 'DirectionAnimatic',
                 preview, '--props=src/direction.json', '--frames=48-114', '--concurrency=1',
                 '--gl=angle', '--browser-executable='+str(browser), '--log=verbose'], episode, 'animatic.log')
            receipt['animatic']={'range':[48,114], 'sha256':hashlib.sha256(preview.read_bytes()).hexdigest()}

receipt['queueScratchRemoved'] = not episode.exists()
receipt_path = ('render.json' if args.frames=='0-153' else 'preview.json') if args.render else 'readiness.json'
(proof/receipt_path).write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf8')
print(json.dumps(receipt))
