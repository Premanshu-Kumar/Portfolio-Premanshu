/** The site's own theme, composed in scripts/compose.py. Loops at a set volume. */

/** 1 is full volume. */
const VOLUME = 0.15;
/** Seconds. The file repeats a little music either side of the loop, so the padding MP3 adds is never heard. */
const LOOP = (16 * 4 * 60) / 74, START = 0.15;

let ctx: AudioContext | null = null, level: GainNode, wanted = false, ready: Promise<void> | null = null;

async function load(c: AudioContext) {
  const file = await fetch("/theme.mp3");
  if (!file.ok) throw new Error("theme.mp3: " + file.status);
  const source = c.createBufferSource();
  source.buffer = await c.decodeAudioData(await file.arrayBuffer());
  source.loop = true;
  source.loopStart = START;
  source.loopEnd = START + LOOP;
  source.connect(level);
  source.start(0, START);
}

/** Must first be called from a click or key press: browsers block sound until then. */
export function playMusic() {
  wanted = true;
  if (!ctx) {
    ctx = new AudioContext();
    level = ctx.createGain();
    level.gain.value = 0;
    level.connect(ctx.destination);
    document.addEventListener("visibilitychange", () => (document.hidden || !wanted ? ctx!.suspend() : ctx!.resume())); // quiet in a background tab
  }
  ctx.resume();
  ready ??= load(ctx);
  ready.then(() => { if (wanted) fade(VOLUME, 0.8); }, () => { ready = null; }); // a failed download is tried again next time
}

export function stopMusic() {
  wanted = false;
  if (!ctx) return;
  fade(0, 0.12);
  setTimeout(() => { if (!wanted) ctx!.suspend(); }, 700);
}

function fade(to: number, time: number) {
  const now = ctx!.currentTime;
  level.gain.cancelScheduledValues(now);
  level.gain.setValueAtTime(level.gain.value, now);
  level.gain.setTargetAtTime(to, now, time);
}
