/**
 * Every sound in SPARKDIVE is synthesized here with WebAudio oscillators and
 * generated noise: a slow D-minor arpeggio for the cavern, a bright ping for a
 * threaded ring, a rising chime for gold, a falling buzz for a miss and a
 * five-note wave call. No audio files and no network requests exist.
 */
export function createSoundEngine() {
  let context = null;
  let master = null;
  let musicBus = null;
  let musicTimer = null;
  let nextNoteTime = 0;
  let step = 0;
  let unlocked = false;

  const MUSIC_STEP_SECONDS = 0.26;
  const MUSIC_PATTERN = [0, 7, 12, 15, 19, 15, 12, 7];
  const ROOT_HZ = 73.42;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      context = new AudioContextClass();
    } catch {
      return false;
    }
    master = context.createGain();
    master.gain.value = 0.55;
    master.connect(context.destination);
    musicBus = context.createGain();
    musicBus.gain.value = 0.2;
    musicBus.connect(master);
    return true;
  }

  function tone(frequency, delay, duration, options = {}) {
    if (!context) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const target = options.bus === 'music' ? musicBus : master;
    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    if (options.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFrequency),
        start + duration,
      );
    }
    const volume = options.volume ?? 0.12;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + (options.attack ?? 0.012));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(target);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function noise(delay, duration, volume) {
    if (!context) return;
    const start = context.currentTime + delay;
    const frames = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      const falloff = 1 - i / frames;
      data[i] = (Math.random() * 2 - 1) * falloff * falloff;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function scheduleMusic() {
    if (!context || context.state !== 'running') return;
    if (nextNoteTime < context.currentTime) nextNoteTime = context.currentTime + 0.05;
    const horizon = context.currentTime + 0.35;
    while (nextNoteTime < horizon) {
      const offset = MUSIC_PATTERN[step % MUSIC_PATTERN.length];
      const frequency = ROOT_HZ * 2 * Math.pow(2, offset / 12);
      tone(frequency, nextNoteTime - context.currentTime, 0.34, {
        type: 'triangle',
        volume: 0.055,
        bus: 'music',
        attack: 0.008,
      });
      if (step % 8 === 0) {
        tone(ROOT_HZ, nextNoteTime - context.currentTime, 2.1, {
          type: 'sine',
          volume: 0.07,
          bus: 'music',
          attack: 0.25,
        });
      }
      if (step % 8 === 4) {
        tone(ROOT_HZ * 1.5, nextNoteTime - context.currentTime, 0.9, {
          type: 'sine',
          volume: 0.045,
          bus: 'music',
          attack: 0.12,
        });
      }
      nextNoteTime += MUSIC_STEP_SECONDS;
      step += 1;
    }
  }

  function startMusic() {
    if (!context || musicTimer !== null) return;
    nextNoteTime = context.currentTime + 0.08;
    step = 0;
    scheduleMusic();
    musicTimer = window.setInterval(scheduleMusic, 180);
  }

  function unlock() {
    if (!ensureContext()) return;
    unlocked = true;
    if (context.state === 'suspended') context.resume().catch(() => {});
    startMusic();
  }

  function playThread(gold) {
    if (!context) return;
    if (gold) {
      playGold();
      return;
    }
    tone(760, 0, 0.13, { type: 'sine', volume: 0.13, endFrequency: 1040 });
    tone(1140, 0.045, 0.12, { type: 'triangle', volume: 0.055 });
  }

  function playGold() {
    if (!context) return;
    tone(880, 0, 0.18, { type: 'triangle', volume: 0.11 });
    tone(1174.7, 0.07, 0.2, { type: 'triangle', volume: 0.1 });
    tone(1568, 0.14, 0.28, { type: 'sine', volume: 0.1 });
    tone(2093, 0.21, 0.24, { type: 'sine', volume: 0.045 });
  }

  function playMiss() {
    if (!context) return;
    tone(210, 0, 0.4, {
      type: 'sawtooth',
      volume: 0.15,
      endFrequency: 62,
      attack: 0.004,
    });
    noise(0, 0.22, 0.22);
  }

  function playWave() {
    if (!context) return;
    tone(392, 0, 0.22, { type: 'triangle', volume: 0.08 });
    tone(523.25, 0.1, 0.24, { type: 'triangle', volume: 0.08 });
    tone(659.25, 0.2, 0.32, { type: 'triangle', volume: 0.075 });
  }

  function playDive() {
    if (!context) return;
    noise(0, 0.16, 0.09);
    tone(180, 0, 0.18, { type: 'sine', volume: 0.05, endFrequency: 320 });
  }

  function playGameOver() {
    if (!context) return;
    tone(330, 0, 0.5, { type: 'sawtooth', volume: 0.09, endFrequency: 220 });
    tone(247, 0.18, 0.6, { type: 'triangle', volume: 0.08, endFrequency: 165 });
    tone(124, 0.42, 1.0, { type: 'sine', volume: 0.11, endFrequency: 62 });
  }

  return {
    unlock,
    playThread,
    playGold,
    playMiss,
    playWave,
    playDive,
    playGameOver,
    isUnlocked: () => unlocked,
  };
}
