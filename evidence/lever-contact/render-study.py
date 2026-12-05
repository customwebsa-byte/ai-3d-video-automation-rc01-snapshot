from pathlib import Path
import argparse, hashlib, json, os, shutil, subprocess, sys, tempfile, time

parser = argparse.ArgumentParser()
parser.add_argument('--render', action='store_true')
parser.add_argument('--linear', action='store_true')
parser.add_argument('--frames', default='0-149')
parser.add_argument('--backend', default='angle')
args=parser.parse_args()

proof = Path(__file__).resolve().parent
result_dir = proof / ('linear' if args.linear else 'pivot')
result_dir.mkdir(exist_ok=True)
studio = proof.parent.parent / 'Studio'
starter = studio / 'assets/remotion-starter'
donor = studio / 'projects/platform-street-reverse'
node = studio / 'Dependencies/Node'
env = {**os.environ, 'PATH': str(node) + os.pathsep + os.environ['PATH']}

def run(command, cwd, log):
    with (result_dir / log).open('wb') as output:
        subprocess.run([str(item) for item in command], cwd=cwd, env=env,
                       stdout=output, stderr=subprocess.STDOUT, check=True)

with tempfile.TemporaryDirectory(prefix='lever-contact-', dir=studio / 'projects') as path:
    episode = Path(path)
    episode.rmdir()
    run([sys.executable, '-B', studio / 'scripts/create-episode.py', episode,
         '--id', 'TideShed'], studio, 'create.log')
    shutil.copytree(donor / 'voice', episode / 'voice', dirs_exist_ok=True)
    shutil.copyfile(donor / 'voice-request.json', episode / 'voice-request.json')
    shutil.copyfile(proof / 'episode-set.ts', episode / 'src/studio/episode-set.ts')
    direction = json.loads((proof / 'direction.json').read_bytes())
    if args.linear:
        direction['cast']['operator']['reach'][1]['waypoints'][0].pop('pivot')
    (episode / 'direction.json').write_text(json.dumps(direction,indent=2)+'\n',encoding='utf8')

    run([sys.executable, '-B', studio / 'scripts/lock-direction.py', episode],
        studio, 'lock.log')
    run([node/'npm.cmd','run','typecheck'], episode, 'typecheck.log')
    packet = episode / 'src/direction.json'
    ordinary_scene = 'src/studio/EpisodeScene.tsx'
    assert (episode / ordinary_scene).read_bytes() == (starter / ordinary_scene).read_bytes()
    assert not (episode / 'node_modules').exists()
    shutil.copyfile(packet, result_dir / 'locked-direction.json')
    receipt = {'ordinarySceneByteIdentical': True,
               'usesParentNodeModules': True,
               'packetSha256': hashlib.sha256(packet.read_bytes()).hexdigest(),
               'pictureClockFrames': json.loads(packet.read_bytes())['timing']['total'],
               'sourceVoiceSha256': hashlib.sha256((episode/'voice/voice.wav').read_bytes()).hexdigest()}
    if args.render:
        start=time.monotonic()
        full = args.frames=='0-149'
        picture = result_dir / ('lever.mp4' if full else 'preview.mp4')
        command = [node/'npm.cmd', 'run', 'render', '--', 'TideShed', picture,
                   '--props=src/direction.json', '--frames='+args.frames,
                   '--scale=0.5', '--image-format=png', '--concurrency=1',
                   '--gl='+args.backend, '--log=verbose']
        run(command, episode, 'render.log' if full else 'preview.log')
        receipt.update(renderSeconds=round(time.monotonic()-start, 2), backend=args.backend,
                       frameRange=[int(x) for x in args.frames.split('-')],
                       pictureSha256=hashlib.sha256(picture.read_bytes()).hexdigest())

receipt['queueScratchRemoved'] = not episode.exists()
receipt_path = ('render.json' if args.frames=='0-149' else 'preview.json') if args.render else 'readiness.json'
(result_dir/receipt_path).write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf8')
print(json.dumps(receipt))
