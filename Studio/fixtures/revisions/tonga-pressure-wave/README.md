# Tonga pressure wave · eruption revision

[Captioned master](out/tonga-pressure-wave-revised.mp4) · [Eruption comparison](out/eruption-comparison.jpg) · [Verification](out/revision-verification.json)

The opening uses a daylight grade, a shadow-casting crater, and a brief HDR burst with light spill on the rock and water. Spray rises close to the ignition, the surface rings spread, and the steam and ash plume continue through the pullback. The revised eruption’s lighting runs through the shared Portrait renderer. The new voice runs throughout the short.

The revision uses the approved SampleAudio fast-short profile with a single connected take. The [narration receipt](voice/narration.json), [pacing check](voice/pacing-audit.json), [word timing](voice/words.json) and [caption track](subtitles.ass) follow the actual WAV. The [event cue](cues.json) starts the effect at frame 43 and the recognized word “exploded” begins at 1.48 s. The glow peaks just after word onset at about 1.50 s. The globe cut moves one frame earlier to match the new take.

## Editable sources

- [Eruption world and daylight look](src/eruption.ts)
- [Composition and story world](src/index.tsx) · [Story and sources](SCRIPT.md)
- [Narration request](voice-request.json) · [Frame timeline](src/timing.json)

## Rebuild

Use the studio’s Remotion dependencies, Python with NumPy and SciPy, and FFmpeg with libass. From the studio root, use the placed voice and checked alignment.

~~~powershell
$episode = 'projects/revisions/tonga-pressure-wave'
python projects/shared-cartoon/finish.py lock $episode
& assets/remotion-starter/node_modules/.bin/remotion.cmd render "$episode/src/index.tsx" TongaPressureWave "$episode/out/picture.mp4" --codec=h264 --crf=17 --muted --gl=angle --concurrency=3
python projects/shared-cartoon/finish.py export $episode
python scripts/build-captions.py $episode "$episode/subtitles.ass"
Push-Location $episode
ffmpeg -i out/tonga-pressure-wave.mp4 -vf 'scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p,ass=subtitles.ass,sidedata=delete:type=ICC_PROFILE,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709' -map 0:v:0 -map 0:a:0 -c:v libx264 -preset fast -crf 15 -c:a copy -movflags +faststart+write_colr out/tonga-pressure-wave-revised.mp4
Pop-Location
~~~

The captioning command expects the full-range BT.601 matrix from this Remotion render. Check the rendered file’s matrix and range before reusing the command with a different renderer. The delivered master uses limited-range BT.709 at 1080×1920 and 30 fps with stereo AAC.

