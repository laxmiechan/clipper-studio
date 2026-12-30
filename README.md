# Clipper Studio ✂️

An experimental, browser-first open-source clip editor. No paid AI keys, no account, no server storing your footage.

**[Open the public beta](https://laxmiechan.github.io/clipper-studio/)**

## Features
- Import your own video (MP4 H.264 recommended). A 32-second original synthetic demo is included.
- Local multilingual Whisper speech recognition (including Indonesian) via Transformers.js.
- Transcript-based highlight suggestions with a transparent heuristic fit score. It estimates hooks, topic matches, coherent boundaries and speech density; it is not a learned virality predictor or guarantee of views.
- Review transcript, select clips, adjust start/end, crop position, and caption style. Import SRT/VTT instead of running Whisper, or create a manual clip.
- MP4 H.264/AAC exports at 720×1280, 720×720 or 1280×720 with optional word-highlighted subtitles in three styles; SRT download.
- All media processing runs on the visitor's device. Initial downloads of third-party model and WebAssembly files require internet access. It does not send your media or transcript to an external AI API.

## Run locally (developers)
Requires Node.js 22 or newer.
```sh
npm ci
npm test
npm run dev
```
Production build: `npm run build`. The project publishes on every push to main with GitHub Actions. The static output also works with Cloudflare Pages (`dist`).

## Beta limitations
The app is intended as a noncommercial project demo. It is not a paid SaaS, distributed rendering service, or shared team workspace. Video limit: 250 MB / 30 minutes, but recommend 1–5 minute files on desktop Chrome first; memory and speed depend on the device. The initial model and video engine download may take time. Whisper accuracy, particularly Indonesian slang, names and noisy audio, needs human review. Imported subtitle word timing is estimated. Framing is a manual crop or full-frame fit, not active speaker tracking. No YouTube URL import, account login, shared projects, scheduling or automatic social publishing. Export only footage you have permission to use.

## Engines & credits
- [Transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0) and [Xenova Whisper Tiny](https://huggingface.co/Xenova/whisper-tiny) multilingual model.
- [FFmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) wrapper; the FFmpeg core and linked codec libraries have their own licences (including GPL components). The runtime core is requested from jsDelivr.
- DejaVu Sans font, licence included in `public/assets/DejaVuSans-LICENSE.txt`.
- Demo is an original, short synthetic speech and title-card video created for this project.

MIT licence for original app code; third-party components retain their respective licences.
