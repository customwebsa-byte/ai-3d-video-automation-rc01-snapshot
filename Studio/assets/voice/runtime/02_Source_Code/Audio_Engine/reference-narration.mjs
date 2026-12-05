import fs from 'node:fs';
import path from 'node:path';
import { containedPath, digest } from '../Shared_Utilities/contracts.mjs';
import { fileHash, inspectWav } from './wav.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const selector = '03_Configuration/Voice/default-narrator.json';
const worker = '02_Source_Code/Audio_Engine/reference_voice.py';

export function inspectReferenceNarrator(root, profileRelative) {
  const selection = profileRelative ? null : read(containedPath(root, selector));
  const relative = profileRelative ?? selection.profile;
  const file = containedPath(root, relative);
  const profile = read(file);
  const profileSha256 = fileHash(file);
  if (selection && selection.sha256 !== profileSha256) throw Error('Default narrator profile changed');
  if (profile.schemaVersion !== 1 || !profile.reference?.transcript?.trim() ||
      profile.decoder?.sampleRateHz !== 48000) throw Error('Invalid narrator profile');
  const pinned = [
    [profile.reference.path, profile.reference.sha256],
    [profile.corpus.path, profile.corpus.sha256],
    [worker, profile.workerSha256],
    ...Object.entries(profile.decoder.files).map(([name, sha]) => [profile.decoder.path + '/' + name, sha]),
  ];
  for (const [name, sha] of pinned) {
    if (fileHash(containedPath(root, name)) !== sha) throw Error('Voice dependency changed: ' + name);
  }
  return { file, profile, identity: {
    route: 'local-qwen-reference-48k', profile: relative, profileSha256, voiceId: profile.id,
    referenceSha256: profile.reference.sha256, referenceTranscriptSha256: digest(profile.reference.transcript),
    sampleRate: profile.decoder.sampleRateHz,
  }};
}

