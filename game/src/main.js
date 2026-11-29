// Boot and the main loop: loads Rapier, wires every module together,
// turns pointer and keyboard input into builds and tool actions, and
// advances physics in fixed 1/60 s steps whatever the display rate is.
import { createMaterials } from './materials.js';
import { createPhysicsWorld, STEP_SECONDS } from './physics-world.js';
import { createWorkshopScene, FLOOR_HALF_EXTENT } from './scene.js';
import { createOrbitCamera } from './camera.js';
import { createSpawner } from './spawner.js';
import { createBuilder } from './builder.js';
import { createTools, TOOL_DEFS } from './tools.js';
import { createPresets } from './presets.js';
import { createChallenges } from './challenges.js';
import { createEffects } from './effects.js';
import { createSound } from './sound.js';
import { createUI } from './ui.js';
import { stageShot } from './shots.js';
import { partById } from './parts.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const canvas = document.getElementById('view');
const loadingOverlay = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');
const helpOverlay = document.getElementById('help-overlay');

const PART_KEYS = { Digit1: 'crate', Digit2: 'plank', Digit3: 'beam', Digit4: 'barrel', Digit5: 'rubber-ball', Digit6: 'iron-ball', Digit7: 'concrete-block', Digit8: 'ramp', Digit9: 'wheel', Digit0: 'explosive-barrel' };
const TOOL_KEYS = { KeyG: 'grab', KeyC: 'cannon', KeyB: 'detonator', KeyF: 'freeze', KeyX: 'eraser' };

let selectedPartId = 'crate';
let selectedToolId = null;
let paused = false;
let slowMotion = false;
let allFrozen = false;
let accumulator = 0;
let lastFrameTime = performance.now();
let uiTimer = 0;

function hintForSelection() {
  if (selectedToolId) {
    const tool = TOOL_DEFS.find((entry) => entry.id === selectedToolId);
    return tool ? tool.hint : '';
  }
  const part = partById(selectedPartId);
  return `Placing: ${part.label}. Move the ghost, R to turn, click to drop it.`;
}

async function boot() {
  const materials = createMaterials();
  const workshop = createWorkshopScene(canvas, materials);
  const { renderer, scene } = workshop;
  const cameraRig = createOrbitCamera(canvas);
  const effects = createEffects(scene);
  const sound = createSound();

  let toolsRef = null;
  const physics = await createPhysicsWorld((contact) => {
    effects.spawnImpactDust(contact.position, contact.magnitude);
    const kind = contact.record && contact.record.part ? contact.record.part.kind : 'wood';
    if (kind === 'steel' || kind === 'iron' || kind === 'barrel' || kind === 'explosive') {
      effects.spawnImpactSparks(contact.position, contact.magnitude);
    }
    sound.playImpact(kind, contact.magnitude);
    if (contact.magnitude > 9000) effects.addShake(Math.min(0.3, contact.magnitude / 60000));
    if (toolsRef) toolsRef.checkBarrelImpacts(contact);
  });
  physics.addFloorAndWalls(FLOOR_HALF_EXTENT);

  const ui = createUI({
    onSelectPart: (partId) => selectPart(partId),
    onSelectTool: (toolId) => selectTool(toolId),
    onLoadPreset: (presetId) => loadPreset(presetId),
  });

  const spawner = createSpawner(physics, scene, materials, () => {
    ui.showToast('Workshop full — clear some bodies first.');
  });
  const builder = createBuilder(scene, materials);
  const tools = createTools({ physics, spawner, effects, sound, cameraRig, materials });
  toolsRef = tools;
  const presets = createPresets(spawner, tools);
  const challenges = createChallenges(physics, scene, materials, (id, earned) => {
    const names = { golden: 'Topple the Golden Crate', demolition: 'Demolition Crew', skyhigh: 'Sky High', ringshot: 'Ring Shot' };
    // Staged screenshots keep the toast only on the challenge shot, where
    // it tells the story; the cover stays clean.
    if (!shotName || shotName === 'challenge') {
      ui.showToast(`${names[id] || id} complete — ${earned} star${earned > 1 ? 's' : ''}!`, shotName ? 60000 : undefined);
    }
    ui.announce(`${names[id] || id} complete with ${earned} stars.`);
    sound.playSuccess();
  });

  function selectPart(partId) {
    selectedPartId = partId;
    selectedToolId = null;
    ui.setSelection(selectedPartId, selectedToolId);
    ui.setHint(hintForSelection());
    sound.playClick();
  }

  function selectTool(toolId) {
    selectedToolId = selectedToolId === toolId ? null : toolId;
    if (selectedToolId) builder.hideGhost();
    ui.setSelection(selectedPartId, selectedToolId);
    ui.setHint(hintForSelection());
    sound.playClick();
  }

  function loadPreset(presetId) {
    const golden = presets.loadPreset(presetId);
    challenges.setGoldenRecord(golden);
    ui.setActivePreset(presetId);
    ui.announce(`Preset ${presetId} loaded.`);
    sound.playClick();
  }

  function setPaused(next) {
    paused = next;
    document.getElementById('btn-pause').textContent = paused ? 'Resume' : 'Pause';
    document.getElementById('btn-pause').classList.toggle('is-active', paused);
  }

  function setSlowMotion(next) {
    slowMotion = next;
    document.getElementById('btn-slow').classList.toggle('is-active', slowMotion);
    document.body.classList.toggle('slowmo-on', slowMotion);
  }

  document.getElementById('gravity-range').addEventListener('input', (event) => {
    const value = Number(event.target.value);
    document.getElementById('gravity-value').textContent = value.toFixed(1);
    physics.setGravity(value);
  });
  document.getElementById('btn-pause').addEventListener('click', () => setPaused(!paused));
  document.getElementById('btn-slow').addEventListener('click', () => setSlowMotion(!slowMotion));
  document.getElementById('btn-freeze-all').addEventListener('click', (event) => {
    allFrozen = !allFrozen;
    tools.freezeAll(allFrozen);
    event.target.textContent = allFrozen ? 'Release all' : 'Freeze all';
    event.target.classList.toggle('is-active', allFrozen);
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    spawner.clearAll();
    tools.resetShots();
    challenges.setGoldenRecord(null);
    ui.setActivePreset(null);
    ui.showToast('Floor cleared. Build something new.');
  });
  document.getElementById('btn-sound').addEventListener('click', (event) => {
    const next = !sound.isEnabled();
    sound.setEnabled(next);
    event.target.textContent = next ? 'Sound on' : 'Sound off';
    event.target.setAttribute('aria-pressed', String(next));
  });
  document.getElementById('btn-help').addEventListener('click', () => { helpOverlay.hidden = false; });
  document.getElementById('btn-help-close').addEventListener('click', () => { helpOverlay.hidden = true; });
  document.getElementById('snap-toggle').addEventListener('change', (event) => builder.setSnapEnabled(event.target.checked));

  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  let pointerInside = false;

  canvas.addEventListener('pointermove', (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerInside = true;
    if (tools.isGrabbing()) tools.moveGrab(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    builder.hideGhost();
  });
  canvas.addEventListener('pointerdown', (event) => {
    sound.unlock();
    if (event.button !== 0) return;
    if (selectedToolId === 'grab') {
      tools.beginGrab(event.clientX, event.clientY);
      return;
    }
    if (selectedToolId) {
      tools.applyTool(selectedToolId, event.clientX, event.clientY);
      return;
    }
    const placement = builder.currentPlacement();
    if (placement) {
      spawner.spawnPart(selectedPartId, placement, placement.yaw);
      sound.playClick();
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button === 0 && tools.isGrabbing()) tools.endGrab();
  });

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    if (PART_KEYS[event.code]) {
      selectPart(PART_KEYS[event.code]);
    } else if (TOOL_KEYS[event.code]) {
      selectTool(TOOL_KEYS[event.code]);
    } else if (event.code === 'KeyR') {
      builder.rotateGhost(event.shiftKey);
    } else if (event.code === 'Space') {
      event.preventDefault();
      setPaused(!paused);
    } else if (event.code === 'KeyT') {
      setSlowMotion(!slowMotion);
    } else if (event.code === 'KeyH') {
      helpOverlay.hidden = !helpOverlay.hidden;
    } else if (event.code === 'Escape') {
      helpOverlay.hidden = true;
    }
  });

  function refreshUI(dt) {
    uiTimer += dt;
    if (uiTimer < 0.12) return;
    uiTimer = 0;
    const highest = physics.highestPoint();
    ui.updateMeters(physics.count(), highest, tools.shots());
    const results = challenges.evaluate(0.12, tools.shots(), highest);
    ui.updateChallenges(results, (id) => challenges.starsFor(id));
  }

  function physicsStepOnce() {
    physics.step();
    tools.updateExplosions(STEP_SECONDS);
  }

  window.__toppleworks = {
    physics,
    spawner,
    tools,
    presets,
    challenges,
    selectPart,
    selectTool,
    loadPreset,
    step: physicsStepOnce,
    state: () => ({
      bodies: physics.count(),
      height: physics.highestPoint(),
      shots: tools.shots(),
      selectedPartId,
      selectedToolId,
      paused,
      slowMotion,
    }),
  };
  window.renderer = renderer;
  window.scene = scene;
  window.render_game_to_text = () => {
    const state = window.__toppleworks.state();
    return `Toppleworks bodies=${state.bodies} height=${state.height.toFixed(2)} shots=${state.shots} part=${state.selectedPartId} tool=${state.selectedToolId || 'build'} paused=${state.paused}`;
  };
  window.advanceTime = (ms) => {
    const steps = Math.max(0, Math.round(ms / (STEP_SECONDS * 1000)));
    for (let i = 0; i < steps; i += 1) physicsStepOnce();
    physics.syncMeshes();
    effects.update(ms / 1000);
    renderer.render(scene, cameraRig.camera);
  };

  if (shotName) {
    stageShot(shotName, { physics, spawner, presets, tools, effects, cameraRig, challenges, scene, materials });
    loadingOverlay.hidden = true;
    let painted = 0;
    function paintShot() {
      renderer.render(scene, cameraRig.camera);
      painted += 1;
      if (painted < 3) {
        requestAnimationFrame(paintShot);
        return;
      }
      // Evaluate after the warm-up paints so a challenge toast is still
      // on screen when the capture happens.
      const highest = physics.highestPoint();
      ui.updateMeters(physics.count(), highest, tools.shots());
      ui.updateChallenges(challenges.evaluate(0, tools.shots(), highest), (id) => challenges.starsFor(id));
      ui.setHint(hintForSelection());
      renderer.render(scene, cameraRig.camera);
      window.__shotReady = true;
    }
    requestAnimationFrame(paintShot);
    return;
  }

  loadPreset('castle');
  ui.setSelection(selectedPartId, selectedToolId);
  ui.setHint(hintForSelection());
  loadingOverlay.hidden = true;

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    if (!paused) {
      const scale = (slowMotion ? 0.25 : 1) * effects.timeScaleFactor();
      accumulator += frameDt * scale;
      let steps = 0;
      while (accumulator >= STEP_SECONDS && steps < 4) {
        physicsStepOnce();
        accumulator -= STEP_SECONDS;
        steps += 1;
      }
      if (steps >= 4) accumulator = 0;
      physics.syncMeshes();
      effects.trackFastBodies(physics.records);
      effects.update(frameDt);
    }
    if (workshop.update) workshop.update(frameDt);
    if (!selectedToolId && pointerInside && !cameraRig.isOrbiting()) {
      builder.updateGhost(cameraRig.camera, pointerX, pointerY, selectedPartId, physics.records);
    } else if (selectedToolId) {
      builder.hideGhost();
    }
    cameraRig.update(frameDt, effects.shake());
    refreshUI(frameDt);
    renderer.render(scene, cameraRig.camera);
  }
  requestAnimationFrame(frame);
}

boot().catch((error) => {
  loadingText.textContent = `The workshop could not start: ${error && error.message ? error.message : error}`;
  window.__bootError = String(error && error.stack ? error.stack : error);
});
