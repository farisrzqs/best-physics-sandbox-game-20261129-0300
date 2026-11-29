// Procedural workshop sounds built with WebAudio: wood knocks, metal
// clangs, rubber bounces and explosions. No audio files, and every voice
// is throttled so a collapsing tower stays readable instead of noisy.
// Each material family gets its own recipe and a little random detune so
// repeated hits never sound like the same sample twice.

export function createSound() {
  let context = null;
  let master = null;
  let enabled = true;
  const lastPlayed = new Map();

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    return true;
  }

  function throttled(key, gapMs) {
    const now = performance.now();
    const last = lastPlayed.get(key) || 0;
    if (now - last < gapMs) return true;
    lastPlayed.set(key, now);
    return false;
  }

  function noiseBurst(duration, filterFrequency, gainValue, type, sweepTo) {
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type || 'lowpass';
    filter.frequency.setValueAtTime(filterFrequency, context.currentTime);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(Math.max(30, sweepTo), context.currentTime + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(gainValue, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  function tone(frequency, endFrequency, duration, gainValue, type, delaySeconds) {
    const startAt = context.currentTime + (delaySeconds || 0);
    const oscillator = context.createOscillator();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), startAt + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(gainValue, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  function detune(base, spread) {
    return base * (1 + (Math.random() - 0.5) * spread);
  }

  function playImpact(kind, strength) {
    if (!enabled || !ensureContext()) return;
    const volume = Math.min(0.9, 0.15 + strength / 14000);
    if (kind === 'wood' || kind === 'woodDark') {
      if (throttled('wood', 55)) return;
      // Hollow knock: short bandpassed thock plus a woody body tone.
      noiseBurst(0.08, detune(950, 0.3), volume * 0.75, 'bandpass');
      tone(detune(165, 0.25), 82, 0.1, volume * 0.55, 'triangle');
      if (strength > 7000) tone(detune(96, 0.2), 58, 0.16, volume * 0.5, 'sine', 0.015);
    } else if (kind === 'steel' || kind === 'iron' || kind === 'barrel' || kind === 'explosive') {
      if (throttled('metal', 70)) return;
      // Clang: three inharmonic partials, detuned per hit.
      const base = detune(590, 0.3);
      tone(base, base * 0.68, 0.18, volume * 0.4, 'square');
      tone(base * 2.1, base * 1.5, 0.12, volume * 0.24, 'sine');
      tone(base * 3.4, base * 2.4, 0.07, volume * 0.14, 'sine');
      noiseBurst(0.05, 2800, volume * 0.28, 'highpass');
      if (kind === 'barrel' || kind === 'explosive') tone(detune(180, 0.2), 110, 0.14, volume * 0.35, 'triangle');
    } else if (kind === 'rubber') {
      if (throttled('rubber', 60)) return;
      // Boing with a little squeak on the way down.
      tone(detune(300, 0.15), 95, 0.16, volume * 0.6, 'sine');
      tone(detune(880, 0.2), 520, 0.07, volume * 0.12, 'sine', 0.01);
    } else if (kind === 'concrete') {
      if (throttled('concrete', 65)) return;
      noiseBurst(0.13, 480, volume * 0.85, 'lowpass', 220);
      tone(detune(92, 0.15), 52, 0.13, volume * 0.55, 'sine');
      if (strength > 8000) noiseBurst(0.2, 300, volume * 0.4, 'lowpass', 140);
    } else {
      if (throttled('generic', 60)) return;
      noiseBurst(0.08, 1100, volume * 0.6, 'bandpass');
    }
  }

  function playExplosion() {
    if (!enabled || !ensureContext()) return;
    // Crack, sub-bass drop, then a settling rumble with debris ticks.
    noiseBurst(0.12, 2400, 0.7, 'highpass');
    noiseBurst(0.55, 420, 1.0, 'lowpass', 120);
    tone(118, 30, 0.55, 0.95, 'sine');
    noiseBurst(0.9, 180, 0.35, 'lowpass', 70);
    tone(detune(420, 0.3), 300, 0.05, 0.12, 'square', 0.16);
    tone(detune(310, 0.3), 220, 0.05, 0.1, 'square', 0.3);
  }

  function playCannon() {
    if (!enabled || !ensureContext()) return;
    noiseBurst(0.18, 720, 0.75, 'lowpass', 260);
    tone(145, 58, 0.18, 0.65, 'triangle');
    noiseBurst(0.22, 1500, 0.18, 'bandpass', 500);
  }

  function playClick() {
    if (!enabled || !ensureContext()) return;
    if (throttled('click', 40)) return;
    tone(detune(740, 0.08), 630, 0.05, 0.18, 'sine');
  }

  function playFreeze() {
    if (!enabled || !ensureContext()) return;
    tone(1568, 1568, 0.14, 0.16, 'sine');
    tone(2093, 2093, 0.1, 0.1, 'sine', 0.04);
  }

  function playSuccess() {
    if (!enabled || !ensureContext()) return;
    tone(523, 523, 0.12, 0.3, 'triangle');
    tone(659, 659, 0.12, 0.3, 'triangle', 0.1);
    tone(784, 784, 0.22, 0.32, 'triangle', 0.2);
  }

  function setEnabled(next) {
    enabled = next;
    if (next) ensureContext();
    return enabled;
  }

  function unlock() {
    ensureContext();
  }

  return { playImpact, playExplosion, playCannon, playClick, playFreeze, playSuccess, setEnabled, unlock, isEnabled: () => enabled };
}
