import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const studio = path.join(root, "assets/voice/runtime");
const state = path.join(root, "runtime-state");
const profilePath = path.join(root, "assets/voice/sample-audio-narrator-v1.json");
const locks = read(path.join(root, "assets/voice/model-lock.json"));
const fastProfilePath = path.join(root, "assets/voice/sampleaudio-fast-short.json");
const fastProfile = read(fastProfilePath);
const loadStudio = relative => import(pathToFileURL(path.join(studio, "02_Source_Code", relative)));
const {inspectReferenceNarrator} = await loadStudio("Audio_Engine/reference-narration.mjs");
const {validateNarrationRequest, localAudioEnvironment, runLocal} = await loadStudio("Audio_Engine/voice.mjs");
const {fileHash, inspectWav} = await loadStudio("Audio_Engine/wav.mjs");
const {digest, containedPath} = await loadStudio("Shared_Utilities/contracts.mjs");

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
}

const local = relative => path.join(root, relative);
const python = local("Dependencies/QwenTTS/python.exe");
const auditPython = local("Dependencies/VideoAnalysis/python.exe");
const profileId = "05_Assets/Reusable_Audio/SampleAudio_Narrator_v1/profile.json";

function narrator() {
  const source = inspectReferenceNarrator(studio);
  if (source.identity.profile !== profileId || source.identity.profileSha256 !== fileHash(profilePath)) {
    throw Error("The shared selection differs from the 3D studio's pinned narrator. Review the profile change first.");
  }
  if (source.profile.model.repo !== locks.qwen.repo || source.profile.model.revision !== locks.qwen.revision) {
    throw Error("Model lock does not match the narrator");
  }
  return source;
}

function versions(executable, names) {
  return JSON.parse(execFileSync(executable, ["-c",
    "import importlib.metadata as m,json,sys;print(json.dumps({n:m.version(n) for n in sys.argv[1:]}))", ...names],
    {encoding: "utf8", windowsHide: true, timeout: 30000, stdio: ["ignore", "pipe", "pipe"]}));
}

function missingFiles(lock) {
  return lock.files.filter(file => {
    const name = local(path.join(lock.local, file.path));
    return !fs.existsSync(name) || fs.statSync(name).size !== file.size;
  }).map(file => path.join(lock.local, file.path));
}

async function verifyLockedFiles(lock) {
  const checked = [];
  for (const file of lock.files) {
    const absolute = local(path.join(lock.local, file.path));
    if (fs.statSync(absolute).size !== file.size) throw Error("Incorrect size for " + file.path);
    const sha = createHash("sha256");
    const git = file.gitBlob ? createHash("sha1").update("blob " + file.size + "\0") : null;
    for await (const chunk of fs.createReadStream(absolute)) { sha.update(chunk); git?.update(chunk); }
    const sha256 = sha.digest("hex");
    if ((file.sha256 && sha256 !== file.sha256) || (git && git.digest("hex") !== file.gitBlob)) {
      throw Error("Model file failed its pinned hash: " + file.path);
    }
    checked.push({path: file.path, sha256});
  }
  return checked;
}

function budget(seconds, maximum) {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > maximum) {
    throw Error("Measured narration duration " + seconds + " exceeds budget " + maximum + " or is invalid. Edit the script instead of changing speed.");
  }
}

function checkedTake(file, maximum) {
  const wav = inspectWav(file);
  budget(wav.seconds, maximum);
  if (wav.channels !== 1 || wav.sampleRate !== 48000 || wav.bits !== 16 || !wav.rms || wav.clippedSamples) {
    throw Error("Expected valid 48 kHz mono PCM16 with no clipped samples");
  }
  return wav;
}

function cachedTake(source, segment) {
  const key = digest({text: segment.text, ...source.identity});
  const record = containedPath(studio, "05_Assets/Reusable_Audio/Voice_Cache/" + key + ".json");
  if (!fs.existsSync(record)) return null;
  const take = read(record);
  const file = containedPath(studio, take.path);
  const signal = checkedTake(file, 120);
  if (take.key !== key || take.text !== segment.text || digest(take.identity) !== digest(source.identity) ||
      take.sha256 !== signal.sha256 || take.seconds !== signal.seconds) {
    throw Error("Shared voice cache integrity failure");
  }
  return {file, signal, modelManifest: source.profile.model.manifestSha256};
}

async function generate(source, request, out) {
  const segment = request.segments[0];
  const final = path.join(out, "voice.wav");
  const receipt = path.join(out, "narration.json");
  if (fs.existsSync(final) || fs.existsSync(receipt)) throw Error("Choose an empty voice folder for the new take");
  fs.mkdirSync(out, {recursive: true});
  let take = cachedTake(source, segment);
  let origin = "verified-local-cache";
  if (!take) {
    const missing = missingFiles(locks.qwen);
    if (missing.length) throw Error("Missing model files. Run scripts/setup-voice.ps1 -Part qwen. " + missing.join(", "));
    if (!fs.existsSync(python)) throw Error("Run scripts/setup-voice.ps1 -Part runtime");
    if (digest(versions(python, Object.keys(source.profile.packages))) !== digest(source.profile.packages)) {
      throw Error("Qwen runtime packages differ from the studio profile");
    }
    const folder = fs.mkdtempSync(path.join(out, "take-"));
    const manifest = local(path.join(locks.qwen.local, "manifest.json"));
    const restored = fs.existsSync(manifest) && fileHash(manifest) === source.profile.model.manifestSha256;
    if (!restored) {
      const files = await verifyLockedFiles(locks.qwen);
      const rebuilt = JSON.stringify({repo: locks.qwen.repo, revision: locks.qwen.revision, files}, null, 2);
      if (fs.existsSync(manifest)) {
        if (fs.readFileSync(manifest, "utf8") !== rebuilt) throw Error("Existing Qwen manifest differs from the verified rebuild");
      } else throw Error("Restore the verified model manifest during Studio setup before generating a take");
    }
    const activeManifest = fileHash(manifest);
    origin = restored ? "local-qwen-original-manifest" : "local-qwen-rebuilt-manifest";
    const derived = {...source.profile, model: {...source.profile.model, manifestSha256: activeManifest}};
    const workerProfile = path.join(folder, "profile.json");
    const workerRequest = path.join(folder, "request.json");
    fs.writeFileSync(workerProfile, JSON.stringify(derived, null, 2));
    fs.writeFileSync(workerRequest, JSON.stringify({segments: [segment]}, null, 2));
    const paths = read(path.join(studio, "03_Configuration/Path_Registry/paths.json"));
    if (path.resolve(studio, paths.sharedVoiceRoot) !== path.resolve(root)) {
      throw Error("The shared worker is configured to a different 3D model root");
    }
    await runLocal(python, [path.join(studio, "02_Source_Code/Audio_Engine/reference_voice.py"),
      workerProfile, workerRequest, folder], {root: state, cwd: studio, logFile: path.join(folder, "synthesis.log")});
    const file = path.join(folder, segment.id + ".wav");
    take = {file, signal: checkedTake(file, request.maxAudioSeconds), modelManifest: activeManifest};
  }
  budget(take.signal.seconds, request.maxAudioSeconds);
  fs.copyFileSync(take.file, final, fs.constants.COPYFILE_EXCL);
  try {
    fs.writeFileSync(receipt, JSON.stringify({origin, identity: source.identity, model: source.profile.model,
      activeManifestSha256: take.modelManifest, generation: source.profile.generation, text: segment.text,
      signal: take.signal, source: take.file}, null, 2) + "\n", {flag: "wx"});
  } catch (error) {
    fs.unlinkSync(final);
    throw error;
  }
  console.log(JSON.stringify({origin, seconds: take.signal.seconds, audio: final, receipt}, null, 2));
}

async function verifySpeechAudit() {
  const missing = missingFiles(locks.whisper);
  if (missing.length || !fs.existsSync(auditPython)) {
    throw Error("Install the offline transcription model and runtime with scripts/setup-voice.ps1 -Part whisper,audit");
  }
  await verifyLockedFiles(locks.whisper);
}

async function align(requestPath, out, request) {
  await verifySpeechAudit();
  const audio = path.join(out, "voice.wav");
  checkedTake(audio, 120);
  const pacing = request.profile === fastProfile.id ? fastProfile.pacing : null;
  await runLocal(auditPython, ["-B", local("scripts/voice-align.py"), local(locks.whisper.local),
    requestPath, audio, out, JSON.stringify(pacing)], {root: state, cwd: studio, logFile: path.join(out, "alignment.log")});
  console.log(path.join(out, "words.json"));
}


function requireFields(value, allowed, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !allowed.includes(key))) {
    throw Error("Invalid " + label);
  }
}

function optionalText(value, maximum) {
  return value === undefined || (typeof value === "string" && value.trim() && value.length <= maximum);
}

function directedRequest(request) {
  requireFields(request, ["schemaVersion", "profile", "engine", "decoder", "speaker", "voiceDescription",
    "segments", "maxAudioSeconds", "outputSeconds", "endingRoomMs", "master", "reference"], "directed narration request");
  const useFastProfile = request.profile === fastProfile.id;
  if (request.profile !== undefined && !useFastProfile) throw Error("Unknown narration profile");
  const {engine = "base", decoder = "community", segments, maxAudioSeconds, outputSeconds,
    speaker, voiceDescription, master = useFastProfile ? fastProfile.master : {}, reference} = request;
  if (useFastProfile && (engine !== fastProfile.engine || decoder !== fastProfile.decoder ||
      reference !== undefined || digest(master) !== digest(fastProfile.master))) {
    throw Error("The fast-short profile uses the approved voice, decoder and mastering recipe. Use a separate audition request to compare new voice settings.");
  }
  if (!["base", "customVoice", "voiceDesign"].includes(engine) ||
      !["native", "community"].includes(decoder) ||
      (engine === "customVoice" ? !speaker || !optionalText(speaker, 40) : speaker !== undefined) ||
      (engine === "voiceDesign" ? !voiceDescription || !optionalText(voiceDescription, 700) : voiceDescription !== undefined)) {
    throw Error("Choose a supported voice engine and decoder with matching speaker settings");
  }
  if (reference !== undefined) {
    requireFields(reference, ["path", "transcript", "sha256"], "reference recording");
    if (engine !== "base" || typeof reference.path !== "string" || !reference.path ||
        path.isAbsolute(reference.path) || !reference.transcript || !optionalText(reference.transcript, 3000) ||
        typeof reference.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(reference.sha256)) {
      throw Error("A Base reference override needs a local path, exact transcript and SHA-256");
    }
  }
  const endingRoomMs = request.endingRoomMs ?? 0;
  if (!Number.isInteger(endingRoomMs) || endingRoomMs < 0 || endingRoomMs > 1500) {
    throw Error("endingRoomMs must be an integer from 0 to 1500");
  }
  if (!Number.isFinite(maxAudioSeconds) || maxAudioSeconds < 1 || maxAudioSeconds > 120 ||
      (outputSeconds !== undefined && (!Number.isFinite(outputSeconds) || outputSeconds < maxAudioSeconds || outputSeconds > 120))) {
    throw Error("Provide valid speech and output duration budgets up to 120 seconds");
  }
  if (!Array.isArray(segments) || !segments.length || segments.length > 32) {
    throw Error("Provide 1–32 ordered performance segments");
  }
  const ids = new Set();
  const normalized = segments.map((segment, index) => {
    requireFields(segment, ["id", "text", "delivery", "emphasis", "pronunciation",
      "pauseAfterMs", "pauseReason", "seeds", "takeSeed"], "performance segment");
    const {id, text, delivery, emphasis, pronunciation, pauseReason,
      pauseAfterMs = index < segments.length - 1 ? (useFastProfile ? fastProfile.joinPauseMs : 200) : 0,
      seeds = [1004], takeSeed = seeds?.[0]} = segment;
    if (typeof id !== "string" || !/^[a-z][a-z0-9_-]{0,47}$/.test(id) || ids.has(id) ||
        !text || !optionalText(text, 1500) || !optionalText(delivery, 700) ||
        !optionalText(pronunciation, 200) || !optionalText(pauseReason, 200) ||
        (emphasis !== undefined && (!Array.isArray(emphasis) || emphasis.length > 8 ||
          emphasis.some(word => !word || !optionalText(word, 80)))) ||
        !Number.isInteger(pauseAfterMs) || pauseAfterMs < 0 || pauseAfterMs > 2000 ||
        (index === segments.length - 1 && pauseAfterMs !== 0) ||
        !Array.isArray(seeds) || seeds.length < 1 || seeds.length > 6 ||
        new Set(seeds).size !== seeds.length || !seeds.includes(takeSeed) ||
        seeds.some(seed => !Number.isInteger(seed) || seed < 0 || seed > 2147483647)) {
      throw Error("Invalid text, directions, pause or take selection at segment " + (index + 1));
    }
    ids.add(id);
    return {...segment, text: text.trim(), seeds, takeSeed, pauseAfterMs};
  });
  const masterRanges = {highPassHz: [70, 90], mudCutDb: [0, 3], presenceDb: [0, 2],
    airDb: [0, 2], ceilingDb: [-3, -1]};
  requireFields(master, [...Object.keys(masterRanges), "compression", "deEss"], "mastering options");
  for (const [key, value] of Object.entries(master)) {
    const range = masterRanges[key];
    if (range ? !Number.isFinite(value) || value < range[0] || value > range[1] : typeof value !== "boolean") {
      throw Error("Invalid mastering option " + key);
    }
  }
  return {...request, engine, decoder, segments: normalized, master, endingRoomMs};
}

function directedJob(source, request) {
  const lock = locks[request.engine === "base" ? "qwen" : request.engine];
  const modelPath = local(lock.local);
  const segments = request.segments.map(({id, text, delivery, emphasis, pronunciation, seeds}) =>
    Object.fromEntries(Object.entries({id, text, delivery, emphasis, pronunciation, seeds})
      .filter(([, value]) => value !== undefined)));
  const voice = {engine: request.engine, segments};
  if (request.speaker) voice.speaker = request.speaker;
  if (request.voiceDescription) voice.voiceDescription = request.voiceDescription;
  const decoders = {
    native: path.join(modelPath, "speech_tokenizer"),
    community: containedPath(studio, source.profile.decoder.path),
  };
  let reference = request.engine === "base" ? {
    ...source.profile.reference, path: containedPath(studio, source.profile.reference.path),
  } : null;
  if (request.reference) {
    reference = {...request.reference,
      path: containedPath(root, request.reference.path), sampleRateHz: 24000};
  }
  const generation = source.profile.generation;
  const identity = {
    model: {repo: lock.repo, revision: lock.revision, lockSha256: digest(lock)},
    nativeDecoderSha256: lock.files.find(file => file.path === "speech_tokenizer/model.safetensors").sha256,
    communityDecoderSha256: source.profile.decoder.weightsSha256,
    referenceSha256: reference?.sha256 ?? null,
    transcriptSha256: request.reference ? digest(reference.transcript) : reference ? source.identity.referenceTranscriptSha256 : null,
    generation, packages: source.profile.packages,
    workerSha256: fileHash(local("scripts/voice-takes.py")),
  };
  return {lock, identity, signature: digest({identity, voice}),
    worker: {request: voice, generation, reference, modelPath, decoders}};
}

async function makeTakes(source, job, folder, request, all) {
  const missing = missingFiles(job.lock);
  if (missing.length) {
    throw Error("Missing locked voice model files. Run scripts/setup-voice.ps1 -Part " +
      (request.engine === "base" ? "qwen" : request.engine));
  }
  if (!fs.existsSync(python) ||
      digest(versions(python, Object.keys(source.profile.packages))) !== digest(source.profile.packages)) {
    throw Error("Restore the locked Qwen runtime using scripts/setup-voice.ps1 -Part runtime");
  }
  await verifyLockedFiles(job.lock);
  const worker = {...job.worker};
  if (!all) {
    worker.request = {...worker.request, segments: worker.request.segments.map((segment, index) =>
      ({...segment, seeds: [request.segments[index].takeSeed]}))};
    worker.decoders = {[request.decoder]: worker.decoders[request.decoder]};
  }
  const jobFile = path.join(folder, "job.json");
  fs.writeFileSync(jobFile, JSON.stringify(worker, null, 2) + "\n", {flag: "wx"});
  await runLocal(python, ["-B", local("scripts/voice-takes.py"), jobFile, folder],
    {root: state, cwd: studio, logFile: path.join(folder, "synthesis.log")});
  fs.writeFileSync(path.join(folder, "identity.json"),
    JSON.stringify({signature: job.signature, identity: job.identity, completeAudition: all}, null, 2) + "\n",
    {flag: "wx"});
}

async function runDirected(source, request, out, action) {
  const job = directedJob(source, request);
  fs.mkdirSync(out, {recursive: true});
  const auditionFolder = path.join(out, "takes");
  if (action === "review") {
    const plan = read(path.join(auditionFolder, "identity.json"));
    if (plan.signature !== job.signature || !plan.completeAudition) {
      throw Error("The audition does not match this script and voice profile");
    }
    await verifySpeechAudit();
    await runLocal(auditPython, ["-B", local("scripts/voice-review.py"), local(locks.whisper.local),
      auditionFolder, JSON.stringify(request.profile === fastProfile.id ? fastProfile.pacing : null)],
    {root: state, cwd: studio, logFile: path.join(auditionFolder, "review.log")});
    return;
  }
  if (action === "audition") {
    fs.mkdirSync(auditionFolder);
    await makeTakes(source, job, auditionFolder, request, true);
    return console.log(auditionFolder);
  }

  const names = ["voice.wav", "premaster.wav", "narration.json"];
  if (names.some(name => fs.existsSync(path.join(out, name)))) {
    throw Error("Choose a fresh episode folder for the revised narration");
  }
  const scratch = fs.mkdtempSync(path.join(out, "edit-"));
  const takeFolder = fs.existsSync(auditionFolder) ? auditionFolder : scratch;
  if (takeFolder === scratch) {
    await makeTakes(source, job, scratch, request, false);
  } else {
    const plan = read(path.join(takeFolder, "identity.json"));
    if (plan.signature !== job.signature || !plan.completeAudition) {
      throw Error("The audition does not match this script and voice profile. Use a fresh episode folder.");
    }
  }

  const candidates = read(path.join(takeFolder, "takes.json"));
  const takes = request.segments.map(segment => {
    const row = candidates.find(take => take.id === segment.id && take.seed === segment.takeSeed);
    const heard = row?.audio[request.decoder];
    if (!heard) throw Error("No selected take for " + segment.id);
    return {...heard, file: containedPath(takeFolder, heard.file), codesSha256: row.codesSha256};
  });
  const editFile = path.join(scratch, "edit-job.json");
  fs.writeFileSync(editFile, JSON.stringify({request, takes}, null, 2) + "\n", {flag: "wx"});
  await runLocal(python, ["-B", local("scripts/voice-edit.py"), editFile, scratch],
    {root: state, cwd: studio, logFile: path.join(scratch, "edit.log")});
  const outputFrames = request.outputSeconds === undefined ? null : Math.round(request.outputSeconds * 48000);
  const signal = checkedTake(path.join(scratch, "voice.wav"),
    outputFrames === null ? request.maxAudioSeconds : outputFrames / 48000);
  const edit = read(path.join(scratch, "edit.json"));
  if (signal.frames !== edit.frames ||
      (outputFrames !== null && signal.frames !== outputFrames) ||
      signal.sha256 !== edit.audioSha256 || fileHash(path.join(scratch, "premaster.wav")) !== edit.premasterSha256) {
    throw Error("Narration changed after assembly");
  }
  fs.writeFileSync(path.join(scratch, "narration.json"),
    JSON.stringify({origin: "directed-local-qwen", identity: job.identity,
      ...(request.profile ? {narrationProfileSha256: fileHash(fastProfilePath)} : {}),
      editWorkerSha256: fileHash(local("scripts/voice-edit.py")), request, signal, ...edit}, null, 2) + "\n",
    {flag: "wx"});
  const published = [];
  try {
    for (const name of names) {
      const dest = path.join(out, name);
      fs.copyFileSync(path.join(scratch, name), dest, fs.constants.COPYFILE_EXCL);
      published.push(dest);
    }
  } catch (error) {
    for (const file of published) fs.unlinkSync(file);
    throw error;
  }
  console.log(JSON.stringify({seconds: signal.seconds, audio: path.join(out, "voice.wav")}, null, 2));
}
try {
  const [action, requestPath, episodePath] = process.argv.slice(2);
  const source = narrator();
  if (action === "check") {
    const status = {
      narrator: source.profile.displayName, profileSha256: source.identity.profileSha256,
      fastShortProfile: fastProfile.id,
      approvedExampleVerified: fs.existsSync(local(fastProfile.approvedExample.path)) &&
        fileHash(local(fastProfile.approvedExample.path)) === fastProfile.approvedExample.sha256,
      referenceAndDecoderVerified: true, modelFilesMissing: missingFiles(locks.qwen),
      whisperFilesMissing: missingFiles(locks.whisper),
      optionalModelFilesMissing: Object.fromEntries(["customVoice", "voiceDesign"].map(
        name => [name, missingFiles(locks[name])])),
    };
    for (const [label, program, packages] of [
      ["qwenRuntime", python, Object.keys(source.profile.packages)], ["auditRuntime", auditPython, ["faster-whisper"]],
    ]) {
      try { status[label] = fs.existsSync(program) ? versions(program, packages) : "missing"; }
      catch (error) {
        status[label] = error.code === "ETIMEDOUT" ? "package version check timed out" : "package versions unavailable";
      }
    }
    console.log(JSON.stringify(status, null, 2));
  } else if (["generate", "align", "audition", "review"].includes(action) && requestPath && episodePath) {
    const queue = path.resolve(local("projects"));
    const episode = path.resolve(episodePath);
    if (path.relative(queue, path.dirname(episode)) ||
        path.relative(queue, fs.realpathSync.native(queue)) ||
        path.relative(episode, fs.realpathSync.native(episode)) ||
        !fs.statSync(episode).isDirectory()) {
      throw Error("Choose an existing episode directly inside the Studio projects folder, without links");
    }
    const input = read(requestPath);
    const directedMode = input.schemaVersion === 2;
    const request = directedMode ? directedRequest(input) : validateNarrationRequest(input);
    if (request.profile && source.profile.id !== fastProfile.voiceProfile) {
      throw Error("The fast-short profile requires the approved SampleAudio narrator");
    }
    if (!directedMode && request.segments.length !== 1) throw Error("Use one full-script segment for a version 1 request");
    if (["audition", "review"].includes(action) && !directedMode) throw Error("Audition review requires a version 2 request");
    // Model calls use the candidate's exclusive lease and offline environment.
    Object.assign(process.env, localAudioEnvironment(state));
    const output = containedPath(episode, "voice");
    if (action === "align") await align(path.resolve(requestPath), output, request);
    else if (directedMode) await runDirected(source, request, output, action);
    else await generate(source, request, output);
  } else {
    throw Error("Usage: node scripts/voice.mjs check | generate|audition|review|align <request.json> <episode-folder>");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
