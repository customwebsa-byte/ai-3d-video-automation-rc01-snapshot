import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const args = process.argv.slice(2);
// Hash the files the ordinary episode supplies to the renderer. Stream media assets.
async function visualSourceHash(omitCheckedPacket = false) {
  const digest = createHash('sha256');
  const ancestors = new Set();
  // On Windows, resolve the granted path without separately reading volume-root metadata.
  const resolveInput = process.platform === 'win32' ? fs.realpathSync.native : fs.realpathSync;
  async function include(name) {
    if (omitCheckedPacket && name.toLowerCase() === 'src/direction.json') return;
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

function pictureProps(packet) {
  const {audio, directionSha256, ...picture} = packet;
  return picture;
}
async function pictureInputHash(packet) {
  return createHash('sha256')
    .update(JSON.stringify([await visualSourceHash(true), pictureProps(packet)]))
    .digest('hex');
}

if (args.length === 1 && args[0] === '--picture-input-hash') {
  const packet = JSON.parse(fs.readFileSync('src/direction.json', 'utf8'));
  process.stdout.write(await pictureInputHash(packet));
  process.exit(0);
}
if (args.length === 1 && args[0] === '--visual-source-hash') {
  process.stdout.write(await visualSourceHash());
  process.exit(0);
}

const command = args[0] === "--compositions" ? "compositions" : "render";
if (command === "compositions") args.shift();
const animatic = command === 'render' && args[0] === '--animatic';
if (animatic) args.shift();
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

function checkEpisodeOutput(filename) {
  const episode = process.cwd();
  const destination = path.resolve(filename);
  const relative = path.relative(episode, destination);
  if (!relative || relative === '..' || relative.startsWith('..'+path.sep) || path.isAbsolute(relative)) {
    throw Error('Render picture inside the episode');
  }
  for (let entry = destination; path.relative(episode, entry); entry = path.dirname(entry)) {
    const info = fs.lstatSync(entry, {throwIfNoEntry: false});
    // Episode outputs can be overwritten. Keep writes away from linked files and directories.
    if (info?.isSymbolicLink() || (info?.isFile() && info.nlink > 1)) {
      throw Error('Render picture through an ordinary episode path, without links');
    }
  }
}

const managedPicture = command === 'render' && config.productionProfile === 'story-short-v1'
  && !args.includes('--help') && !args.includes('-h');
const picture = managedPicture ? args[1] : undefined;
const fullPicture = managedPicture && argValue('--frames') === undefined;
const props=argValue('--props');
if (managedPicture) {
  const composition = animatic ? 'DirectionAnimatic' : config.id;
  if (args[0] !== composition || !picture || picture.startsWith('-')) {
    throw Error('Specify the episode ID followed by an episode-local picture path');
  }
  checkEpisodeOutput(picture);
  const separateAudio = argValue('--separate-audio-to');
  if (separateAudio) checkEpisodeOutput(separateAudio);
}
if (animatic && !props) throw Error('Supply the preview or checked direction packet with --props');
function checkPacketInputs(packet) {
  const words = packet.preview ? 'voice/speech-audit.json' : 'voice/words.json';
  if (typeof packet.preview !== 'boolean' || !packet.plan?.beats?.length ||
      packet.directionSha256 !== hash('direction.json') || packet.voiceSha256 !== hash('voice/voice.wav') ||
      packet.wordsSha256 !== hash(words)) {
    throw Error('Align the current narration and lock the current direction before rendering the full picture');
  }
  checkNarrationRequest();
}

let packet,lockHash,sourceHash,previewPicture;
if (fullPicture) {
  if (!picture.endsWith('.mp4')) throw Error('Use an episode-local MP4 path for the full picture');
  checkEpisodeOutput(picture+'.receipt.json');
  if (!props) throw Error('Supply the locked episode packet with --props=src/direction.json');
  const packetBytes = read(props);
  lockHash = createHash('sha256').update(packetBytes).digest('hex');
  packet = JSON.parse(packetBytes);
  checkPacketInputs(packet);
  previewPicture = animatic || packet.preview;
  if (!previewPicture && Object.entries(config.layoutExampleHashes ?? {}).length &&
      Object.entries(config.layoutExampleHashes).every(([name, expected]) => fs.existsSync(name) && hash(name) === expected)) {
    throw Error('The geometry proof is still installed. Build the episode world in episode-set.ts, set-layout.ts or EpisodeScene.tsx before the full render');
  }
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
const entry = animatic ? 'src/studio/direction-animatic.tsx' : 'src/index.ts';
const cliPath = path.resolve(path.dirname(manifest), cli);
const studioConfig = path.join(studioRoot, 'assets/remotion-starter/remotion.config.ts');
const ordinaryConfig = fs.existsSync(studioConfig) && fs.existsSync('remotion.config.ts')
  && !fs.existsSync('remotion.config.js') && read(studioConfig).equals(read('remotion.config.ts'));
const projectPicture = fullPicture && !previewPicture && path.resolve(props) === path.resolve('src/direction.json')
  && ordinaryConfig && !argValue('--config') && !argValue('--public-dir') && !args.includes('--rspack');
let child, reusablePictureInputs;
if (projectPicture) {
  const scratch = fs.mkdtempSync('.picture-inputs-');
  const projected = path.resolve(scratch, 'props.json');
  const dependencies = path.resolve(scratch, 'dependencies.txt');
  try {
    fs.writeFileSync(projected, JSON.stringify(pictureProps(packet)));
    const projectedArgs = [...args];
    const i = projectedArgs.findIndex(arg => arg === '--props' || arg.startsWith('--props='));
    projectedArgs.splice(i, projectedArgs[i] === '--props' ? 2 : 1, '--props='+projected);
    child = spawnSync(process.execPath, [cliPath, command, entry, ...projectedArgs], {
      stdio:'inherit',
      env:{...process.env, STUDIO_PICTURE_DEPENDENCIES:dependencies},
    });
    if (child.status === 0 && fs.existsSync(dependencies) && read(dependencies).toString() === 'independent') {
      reusablePictureInputs = await pictureInputHash(packet);
    }
  } finally {
    for (const file of [projected, dependencies]) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(scratch);
  }
} else {
  child = spawnSync(process.execPath, [cliPath, command, entry, ...args], {stdio:'inherit'});
}
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;

if (child.status===0 && fullPicture) {
  if (lockHash!==hash(props)) throw Error('Timing changed during rendering; render again after relocking');
  checkPacketInputs(packet);
  if (sourceHash !== await visualSourceHash()) throw Error('Episode visual files changed during rendering. Render the current revision again.');
  const receipt=picture+'.receipt.json';
  const temp=receipt+'.'+randomUUID()+'.tmp';
  const identity = {pictureSha256:hash(picture),packetSha256:lockHash,visualSourceSha256:sourceHash};
  if (previewPicture) identity.preview = true;
  if (reusablePictureInputs) identity.pictureInputsSha256 = reusablePictureInputs;
  fs.writeFileSync(temp,JSON.stringify(identity,null,2));
  fs.renameSync(temp,receipt);
}
