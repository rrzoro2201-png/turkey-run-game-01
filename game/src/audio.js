// All of the game's sounds are synthesized with WebAudio — no audio files,
// no network. The context is created lazily on the first player gesture so
// the game never tries to play sound before the browser allows it.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** Create (or return) the audio context; call only from a user gesture. */
export function ensureAudio() {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  if (!context) {
    try {
      context = new window.AudioContext();
    } catch {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

function tone(freq, seconds, type, volume, slideTo) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function playJump() {
  tone(320, 0.16, 'sine', 0.12, 620);
}

export function playFlap() {
  tone(520, 0.1, 'triangle', 0.08, 760);
}

export function playCollect() {
  tone(880, 0.09, 'square', 0.06, 1320);
}

export function playGolden() {
  tone(660, 0.12, 'square', 0.08, 990);
  setTimeout(() => tone(990, 0.14, 'square', 0.08, 1480), 90);
}

export function playHit() {
  tone(180, 0.25, 'sawtooth', 0.14, 70);
}

export function playCaught() {
  tone(392, 0.22, 'sawtooth', 0.12, 196);
  setTimeout(() => tone(294, 0.3, 'sawtooth', 0.12, 98), 200);
}

export function playEscaped() {
  [523, 659, 784, 1047].forEach((freq, index) => {
    setTimeout(() => tone(freq, 0.22, 'triangle', 0.1), index * 130);
  });
}

export function playClick() {
  tone(700, 0.05, 'sine', 0.06);
}
