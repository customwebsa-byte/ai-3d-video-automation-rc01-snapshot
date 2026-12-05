import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const args = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync('src/episode.json', 'utf8'));
const read = name => fs.readFileSync(name);
const hash = name => createHash('sha256').update(read(name)).digest('hex');
const argValue = name => args.find(arg => arg.startsWith(name+'='))?.slice(name.length+1)
  ?? (args.includes(name) ? args[args.indexOf(name)+1] : undefined);

// Partial frame tests and the retained BridgeShort have their documented independent routes.
if (args.includes(config.id) && config.productionProfile === 'story-short-v1' && !argValue('--frames')) {
  const props = argValue('--props');
  if (!props) throw Error('Supply the locked episode packet with --props=src/direction.json');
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
const child = spawnSync(process.execPath, [path.resolve(path.dirname(manifest), cli), 'render', 'src/index.ts', ...args], {stdio:'inherit'});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
