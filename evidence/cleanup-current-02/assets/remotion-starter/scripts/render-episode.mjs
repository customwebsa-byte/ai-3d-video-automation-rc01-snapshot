import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const args = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync('src/episode.json', 'utf8'));
const read = name => fs.readFileSync(name);
const hash = name => createHash('sha256').update(read(name)).digest('hex');
const argValue = name => args.find(arg => arg.startsWith(name+'='))?.slice(name.length+1)
  ?? (args.includes(name) ? args[args.indexOf(name)+1] : undefined);

// Full episode pictures carry the exact lock identity into the existing mux adapter.
const fullEpisode=args.includes(config.id) && config.productionProfile==='story-short-v1' && !argValue('--frames');
const props=argValue('--props');
let picture,lockHash;
if (fullEpisode) {
  picture=args[args.indexOf(config.id)+1];
  if (!picture || picture.startsWith('--') || !picture.endsWith('.mp4')) throw Error('Specify the episode ID followed by an episode-local MP4 path');
  const relative=path.relative(process.cwd(),path.resolve(picture));
  if (relative==='..' || relative.startsWith('..'+path.sep) || path.isAbsolute(relative)) throw Error('Render picture inside the episode');
  if (!props) throw Error('Supply the locked episode packet with --props=src/direction.json');
  lockHash=hash(props);
  const packet = JSON.parse(read(props));
  if (packet.preview !== false || !packet.plan?.beats?.length ||
      packet.directionSha256 !== hash('direction.json') || packet.voiceSha256 !== hash('voice/voice.wav') ||
      packet.wordsSha256 !== hash('voice/words.json')) {
    throw Error('Align the current narration and lock the current direction before the full production render');
  }
  if (Object.entries(config.layoutExampleHashes ?? {}).length &&
      Object.entries(config.layoutExampleHashes).every(([name, expected]) => fs.existsSync(name) && hash(name) === expected)) {
    throw Error('The geometry proof is still installed. Build the episode world in episode-set.ts, set-layout.ts or EpisodeScene.tsx before the full render');
  }
}
const require = createRequire(import.meta.url);
const manifest = require.resolve('@remotion/cli/package.json');
const cli = JSON.parse(read(manifest)).bin.remotion;
// Use the installed 3D-owned browser for a managed episode unless explicitly overridden.
const studioRoot=path.resolve('../..');
if (!argValue('--browser-executable') && fs.existsSync(path.join(studioRoot,'scripts','create-episode.py'))) {
  const executable=path.join(studioRoot,'.remotion','chrome-headless-shell','win64','chrome-headless-shell-win64','chrome-headless-shell.exe');
  if (fs.existsSync(executable)) args.push('--browser-executable='+executable);
}
if (process.platform==='win32' && !argValue('--gl')) args.push('--gl=angle');
if (process.platform==='win32' && !argValue('--log')) args.push('--log=verbose');
const child = spawnSync(process.execPath, [path.resolve(path.dirname(manifest), cli), 'render', 'src/index.ts', ...args], {stdio:'inherit'});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;

if (child.status===0 && fullEpisode) {
  if (lockHash!==hash(props)) throw Error('Timing changed during rendering; render again after relocking');
  const receipt=picture+'.receipt.json';
  const temp=receipt+'.'+randomUUID()+'.tmp';
  fs.writeFileSync(temp,JSON.stringify({pictureSha256:hash(picture),packetSha256:lockHash},null,2));
  fs.renameSync(temp,receipt);
}
