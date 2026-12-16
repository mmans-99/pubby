/**
 * The theme music (PROJECT.md 12b, CODE.md 9br). The recorded tracks in src/pwa/music/<set>/<part>.mp3
 * (five sets, 9br), played as looping buffers with the loop points from src/audio/musicfiles.ts.
 *
 * While a file is not ready (first time, still downloading, or offline and never cached) nothing plays
 * (CODE.md 9br.I: never the old code-made piano). The file then starts with a fade-in (1.5 s after
 * silence, 0.05 s when it follows another file).
 *
 * `setTrack()` and `setMusicSet()` are called after every screen draw; they only change anything
 * when the wanted track or set changes (short fade out, then the new one).
 */

import { ctx, musicOut, onAudioReady, onAudioRunning, gain } from './engine.ts';
import { onSoundChange, soundSettings } from './settings.ts';
import { MUSIC_LOOPS, type LoopInfo } from './musicfiles.ts';
import type { MusicSet } from './musicset.ts';

export type Track = 'menu' | 'play' | 'ultimate' | 'results';

type Key = string;
const keyOf = (set: MusicSet, track: Track): Key => `${set}/${track}`;

interface Playing { key: Key; set: MusicSet; track: Track; bus: GainNode; src: AudioBufferSourceNode }

let playing: Playing | null = null;
/** The track the screen wants (null = silence), even before the sound has started. */
let wanted: Track | null = null;
/** The set the table style or Settings › Music picked (9br.C.2). */
let wantedSet: MusicSet = 'fireside';
/** Decoded files, at most two: the one playing and the last one (9br.C.5). */
const buffers = new Map<Key, AudioBuffer>();
let loadingKey: Key | null = null;
/** 9br.C.6: a file that failed is not fetched again until the set or track changes. */
let failedKey: Key | null = null;
let lastWantKey: Key | null = null;

/** Fades a bus out over 0.4 s, then disconnects it. */
function fadeOut(bus: GainNode): void {
  if (!ctx) return;
  const g = bus.gain; const t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.4);
  window.setTimeout(() => bus.disconnect(), 600);
}

function stopCurrent(): void {
  const p = playing;
  playing = null;
  if (!p || !ctx) return;
  fadeOut(p.bus);
  try { p.src.stop(ctx.currentTime + 0.45); } catch { /* already stopped */ }
}

/** 9br.C.3: a decoded file, looping between its loop points, through its own level (gainDb) into the music bus.
 *  9br.I.2: the bus fades in over `fadeIn` seconds (1.5 s after silence, 0.05 s after another file). */
function startFile(key: Key, buf: AudioBuffer, set: MusicSet, track: Track, fadeIn: number): void {
  if (!ctx) return;
  const c = ctx;
  const info: LoopInfo = MUSIC_LOOPS[set][track];
  const bus = gain(1); bus.connect(musicOut());
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(1, c.currentTime + fadeIn);
  const trim = gain(10 ** (info.gainDb / 20)); trim.connect(bus);
  const src = c.createBufferSource();
  src.buffer = buf; src.loop = true; src.loopStart = info.loopStart; src.loopEnd = info.loopEnd;
  src.connect(trim);
  src.start(c.currentTime, 0);
  playing = { key, set, track, bus, src };
}

/** 9br.C.4: the seam. Within the last 30 ms of the loop, the end fades into the audio just before the loop start,
 *  so the jump back to the loop start is smooth. Written in place (a decoded track is about 40 MB). */
function makeSeam(buf: AudioBuffer, info: LoopInfo): void {
  const sr = buf.sampleRate;
  const S = Math.round(info.loopStart * sr);
  const E = Math.round(info.loopEnd * sr);
  const X = Math.round(0.03 * sr);
  if (S < X || E > buf.length || E - X <= S) return;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < X; i++) {
      const w = i / X;
      const a = data[E - X + i]!;
      const b = data[S - X + i]!;
      data[E - X + i] = a * Math.cos((w * Math.PI) / 2) + b * Math.sin((w * Math.PI) / 2);
    }
  }
}

/** Keeps at most two decoded files: the one playing, and the last one loaded. */
function remember(key: Key, buf: AudioBuffer): void {
  buffers.delete(key);
  buffers.set(key, buf);
  for (const k of [...buffers.keys()]) {
    if (buffers.size <= 2) break;
    if (k !== playing?.key) buffers.delete(k);
  }
}

/** 9br.C.3, C.6: fetch and decode one file. A failure is remembered (sync() does not retry it). */
async function loadFile(key: Key, set: MusicSet, track: Track): Promise<void> {
  if (!ctx) return;
  loadingKey = key;
  try {
    const res = await fetch(`music/${set}/${track}.mp3`);
    if (!res.ok) throw new Error(`music file ${res.status}`);
    const audio = await ctx.decodeAudioData(await res.arrayBuffer());
    makeSeam(audio, MUSIC_LOOPS[set][track]);
    remember(key, audio);
  } catch {
    failedKey = key;
  } finally {
    if (loadingKey === key) loadingKey = null;
  }
  sync();
}

function musicAudible(): boolean {
  const s = soundSettings();
  return s.musicOn && s.musicVol > 0;
}

function sync(): void {
  if (!ctx) return;
  const want = musicAudible() ? wanted : null;
  const wantKey = want ? keyOf(wantedSet, want) : null;
  if (wantKey !== lastWantKey) { lastWantKey = wantKey; failedKey = null; }
  if (!want || !wantKey) { stopCurrent(); return; }
  if (playing?.key === wantKey) return;
  const buf = buffers.get(wantKey);
  if (buf) {
    // 5.2.0 (9bw.U.1): nothing starts while the context is suspended; onAudioRunning calls sync() again.
    if (ctx.state !== 'running') { stopCurrent(); return; }
    // 9br.I.2: after silence the file fades in over 1.5 s; straight from another file it keeps the quick start.
    const afterSilence = playing === null;
    stopCurrent();
    startFile(wantKey, buf, wantedSet, want, afterSilence ? 1.5 : 0.05);
    return;
  }
  // 9br.I.1: the file is not ready yet: play nothing, and fetch it (once).
  stopCurrent();
  if (failedKey !== wantKey && loadingKey !== wantKey) void loadFile(wantKey, wantedSet, want);
}

/**
 * 5.2.0 (9bw.U.1): fetches and decodes a track without starting it (used under the opening, so the menu's music is
 * ready when the opening ends). A file is never loaded twice.
 */
export function preloadTrack(set: MusicSet, track: Track): void {
  const key = keyOf(set, track);
  if (!ctx || buffers.has(key) || loadingKey === key || failedKey === key) return;
  void loadFile(key, set, track);
}

/** The track for the screen now on show (null = no music). */
export function setTrack(name: Track | null): void {
  wanted = name;
  sync();
}

/** 9br.C.2: the music set for the table style (or the one picked in Settings › Music). */
export function setMusicSet(set: MusicSet): void {
  if (set === wantedSet) return;
  wantedSet = set;
  sync();
}

/** For the automated checks: which track is playing. */
export function currentTrack(): Track | null {
  return playing?.track ?? null;
}

/** For the automated checks: which set is playing (or the set that is wanted). */
export function currentMusicSet(): MusicSet | null {
  return playing?.set ?? null;
}

onAudioReady(sync);
onAudioRunning(sync);
onSoundChange(sync);
