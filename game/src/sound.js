// Procedural workshop sounds built with WebAudio: wood knocks, metal
// clangs, rubber bounces and explosions. No audio files, and every voice
// is throttled so a collapsing tower stays readable instead of noisy.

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

  function noiseBurst(duration, filterFrequency, gainValue, type) {
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type || 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(gainValue, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  function tone(frequency, endFrequency, duration, gainValue, type) {
    const oscillator = context.createOscillator();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), context.currentTime + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(gainValue, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  }

  function playImpact(kind, strength) {
    if (!enabled || !ensureContext()) return;
    const volume = Math.min(0.9, 0.15 + strength / 14000);
    if (kind === 'wood' || kind === 'woodDark') {
      if (throttled('wood', 55)) return;
      noiseBurst(0.09, 900, volume * 0.8, 'bandpass');
      tone(150 + Math.random() * 60, 80, 0.09, volume * 0.5, 'triangle');
    } else if (kind === 'steel' || kind === 'iron' || kind === 'barrel' || kind === 'explosive') {
      if (throttled('metal', 70)) return;
      tone(620 + Math.random() * 240, 410, 0.16, volume * 0.45, 'square');
      tone(1240 + Math.random() * 300, 900, 0.1, volume * 0.25, 'sine');
      noiseBurst(0.06, 2600, volume * 0.3, 'highpass');
    } else if (kind === 'rubber') {
      if (throttled('rubber', 60)) return;
      tone(240, 90, 0.14, volume * 0.6, 'sine');
    } else if (kind === 'concrete') {
      if (throttled('concrete', 65)) return;
      noiseBurst(0.12, 520, volume * 0.85, 'lowpass');
      tone(95, 55, 0.12, volume * 0.55, 'sine');
    } else {
      if (throttled('generic', 60)) return;
      noiseBurst(0.08, 1100, volume * 0.6, 'bandpass');
    }
  }

  function playExplosion() {
    if (!enabled || !ensureContext()) return;
    noiseBurst(0.55, 420, 1.0, 'lowpass');
    noiseBurst(0.25, 1800, 0.5, 'bandpass');
    tone(110, 32, 0.5, 0.9, 'sine');
  }

  function playCannon() {
    if (!enabled || !ensureContext()) return;
    noiseBurst(0.16, 700, 0.7, 'lowpass');
    tone(140, 60, 0.16, 0.6, 'triangle');
  }

  function playClick() {
    if (!enabled || !ensureContext()) return;
    if (throttled('click', 40)) return;
    tone(720, 620, 0.05, 0.18, 'sine');
  }

  function playSuccess() {
    if (!enabled || !ensureContext()) return;
    tone(523, 523, 0.12, 0.3, 'triangle');
    setTimeout(() => { if (enabled && context) tone(784, 784, 0.18, 0.3, 'triangle'); }, 110);
  }

  function setEnabled(next) {
    enabled = next;
    if (next) ensureContext();
    return enabled;
  }

  function unlock() {
    ensureContext();
  }

  return { playImpact, playExplosion, playCannon, playClick, playSuccess, setEnabled, unlock, isEnabled: () => enabled };
}
