import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const args = process.argv.slice(2);
// Hash the files the ordinary episode supplies to the renderer. Stream media assets.
async function visualSourceHash() {
  const digest = createHash('sha256');
  const ancestors = new Set();
  // On Windows, resolve the granted path without separately reading volume-root metadata.
  const resolveInput = process.platform === 'win32' ? fs.realpathSync.native : fs.realpathSync;
  async function include(name) {
    const location = resolveInput(name);
    if (fs.statSync(location).isDirectory()) {
      if (ancestors.has(location)) throw Error('Cycle in episode visual inputs: '+name);
      ancestors.add(location);
      for (const child of fs.readdirSync(name).sort()) await include(name+'/'+child);
      ancestors.delete(location);
      return;
    }
    const file = createHash('sha256');
    for await (const chunk of fs.createReadStream(name)) file.update(chunk);
    digest.update(JSON.stringify([name,file.digest('hex')])+'\n');
  }
  const configs = fs.readdirSync('.').filter(name => /^remotion\.config\./.test(name));
  for (const name of ['src','public','package.json','package-lock.json','tsconfig.json',...configs].sort()) {
    if (fs.existsSync(name)) await include(name);
  }
  return digest.digest('hex');
}

if (args.length === 1 && args[0] === '--visual-source-hash') {
  process.stdout.write(await visualSourceHash());
  process.exit(0);
}

const command = args[0] === "--compositions" ? "compositions" : "render";
if (command === "compositions") args.shift();
const config = JSON.parse(fs.readFileSync('src/episode.json', 'utf8'));
const read = name => fs.readFileSync(name);
const hash = name => createHash('sha256').update(read(name)).digest('hex');
const argValue = name => args.find(arg => arg.startsWith(name+'='))?.slice(name.length+1)
  ?? (args.includes(name) ? args[args.indexOf(name)+1] : undefined);

const studioRoot = path.resolve('../..');
const compiler = path.join(studioRoot, 'scripts', 'lock-direction.py');
const studioPython = path.join(studioRoot, 'Dependencies', 'QwenTTS', 'python.exe');
function checkNarrationRequest() {
  if (!fs.existsSync(compiler)) return;
  const check = spawnSync(studioPython, ['-B', compiler, process.cwd(), '--check-request'], {stdio: 'inherit'});
  if (check.error) throw check.error;
  if (check.status !== 0) throw Error('Check the current narration request before rendering');
}

// Full episode pictures carry the exact lock identity into the existing mux adapter.
const fullEpisode=command==='render' && args.includes(config.id) && config.productionProfile==='story-short-v1' && !argValue('--frames');
const props=argValue('--props');
let picture,lockHash,sourceHash;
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
  checkNarrationRequest();
  sourceHash = await visualSourceHash();
}
const require = createRequire(path.resolve('package.json'));
const manifest = require.resolve('@remotion/cli/package.json');
const cli = JSON.parse(read(manifest)).bin.remotion;
// Use the installed 3D-owned browser for a managed episode unless explicitly overridden.
if (!argValue('--browser-executable') && fs.existsSync(path.join(studioRoot,'scripts','create-episode.py'))) {
  const relative=path.join('.remotion','chrome-headless-shell','win64','chrome-headless-shell-win64','chrome-headless-shell.exe');
  const executable=[studioRoot,path.join(studioRoot,'assets','remotion-starter','node_modules')]
    .map(root=>path.join(root,relative)).find(file=>fs.existsSync(file));
  if (!executable) throw Error('Install the Studio-owned browser with scripts/setup-render.ps1');
  args.push('--browser-executable='+executable);
}
if (process.platform==='win32' && !argValue('--gl')) args.push('--gl=angle');
if (process.platform==='win32' && !argValue('--log')) args.push('--log=verbose');
const child = spawnSync(process.execPath, [path.resolve(path.dirname(manifest), cli), command, 'src/index.ts', ...args], {stdio:'inherit'});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;

if (child.status===0 && fullEpisode) {
  checkNarrationRequest();
  if (lockHash!==hash(props)) throw Error('Timing changed during rendering; render again after relocking');
  if (sourceHash !== await visualSourceHash()) throw Error('Episode visual files changed during rendering. Render the current revision again.');
  const receipt=picture+'.receipt.json';
  const temp=receipt+'.'+randomUUID()+'.tmp';
  fs.writeFileSync(temp,JSON.stringify({pictureSha256:hash(picture),packetSha256:lockHash,visualSourceSha256:sourceHash},null,2));
  fs.renameSync(temp,receipt);
}
