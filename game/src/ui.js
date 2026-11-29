// Builds the toolbar, preset buttons and challenge cards from the part
// and challenge catalogues, and keeps the HUD numbers and hint line fresh.
import { PARTS } from './parts.js';
import { TOOL_DEFS } from './tools.js';
import { PRESET_DEFS } from './presets.js';
import { CHALLENGE_DEFS } from './challenges.js';

export function createUI(callbacks) {
  const partList = document.getElementById('part-list');
  const toolList = document.getElementById('tool-list');
  const presetList = document.getElementById('preset-list');
  const challengeList = document.getElementById('challenge-list');
  const hintBar = document.getElementById('hintbar');
  const toast = document.getElementById('toast');
  const statusLine = document.getElementById('status');
  const meterBodies = document.getElementById('meter-bodies');
  const meterHeight = document.getElementById('meter-height');
  const meterShots = document.getElementById('meter-shots');
  let toastTimer = 0;

  const partButtons = new Map();
  for (const part of PARTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'part-button';
    button.dataset.kind = part.material || part.kind;
    button.title = `${part.label} (${part.key})`;
    button.innerHTML = `${part.icon}<span>${part.label}</span><span class="key">${part.key}</span>`;
    button.addEventListener('click', () => callbacks.onSelectPart(part.id));
    partList.appendChild(button);
    partButtons.set(part.id, button);
  }

  const toolButtons = new Map();
  for (const tool of TOOL_DEFS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool-button';
    button.title = `${tool.label} (${tool.key})`;
    button.innerHTML = `${tool.icon}<span>${tool.label}</span><span class="key">${tool.key}</span>`;
    button.addEventListener('click', () => callbacks.onSelectTool(tool.id));
    toolList.appendChild(button);
    toolButtons.set(tool.id, button);
  }

  const presetButtons = new Map();
  for (const preset of PRESET_DEFS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preset-button';
    button.innerHTML = `<span>${preset.label}</span><small>${preset.detail}</small>`;
    button.addEventListener('click', () => callbacks.onLoadPreset(preset.id));
    presetList.appendChild(button);
    presetButtons.set(preset.id, button);
  }

  const challengeCards = new Map();
  for (const challenge of CHALLENGE_DEFS) {
    const card = document.createElement('div');
    card.className = 'challenge';
    card.innerHTML = `
      <div class="challenge-head"><span class="challenge-name">${challenge.name}</span><span class="challenge-stars">☆☆☆</span></div>
      <p class="challenge-goal">${challenge.goal}</p>
      <div class="challenge-progress"><div class="challenge-progress-bar"></div></div>
      <p class="challenge-status"></p>`;
    challengeList.appendChild(card);
    challengeCards.set(challenge.id, {
      card,
      stars: card.querySelector('.challenge-stars'),
      bar: card.querySelector('.challenge-progress-bar'),
      status: card.querySelector('.challenge-status'),
    });
  }

  function starText(count) {
    return '★'.repeat(count) + '☆'.repeat(3 - count);
  }

  function setSelection(partId, toolId) {
    for (const [id, button] of partButtons) button.classList.toggle('is-active', id === partId && !toolId);
    for (const [id, button] of toolButtons) button.classList.toggle('is-active', id === toolId);
  }

  function setActivePreset(presetId) {
    for (const [id, button] of presetButtons) button.classList.toggle('is-active', id === presetId);
  }

  function setHint(text) {
    hintBar.textContent = text;
  }

  function showToast(text, durationMs) {
    toast.textContent = text;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, durationMs || 4200);
  }

  function announce(text) {
    statusLine.textContent = text;
  }

  function updateMeters(bodies, height, shots) {
    meterBodies.textContent = String(bodies);
    meterHeight.textContent = `${height.toFixed(1)} m`;
    meterShots.textContent = String(shots);
  }

  function updateChallenges(results, starsFor) {
    for (const challenge of CHALLENGE_DEFS) {
      const elements = challengeCards.get(challenge.id);
      const result = results[challenge.id];
      if (!elements || !result) continue;
      elements.bar.style.width = `${Math.round(result.progress * 100)}%`;
      elements.status.textContent = result.status;
      const stars = starText(starsFor(challenge.id));
      if (elements.stars.textContent !== stars) {
        elements.stars.textContent = stars;
        elements.stars.classList.remove('star-pop');
        void elements.stars.offsetWidth;
        elements.stars.classList.add('star-pop');
      }
      elements.card.classList.toggle('is-done', result.done);
    }
  }

  return { setSelection, setActivePreset, setHint, showToast, announce, updateMeters, updateChallenges };
}
