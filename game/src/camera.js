// Orbit camera with damping, keyboard pan and wheel zoom. It never dips
// below the floor and keeps a sensible distance so builds stay framed.
import * as THREE from 'three';

export function createOrbitCamera(canvas) {
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 220);
  const target = new THREE.Vector3(0, 1.7, 0);
  const goalTarget = target.clone();
  let azimuth = -0.65;
  let polar = 1.04;
  let distance = 21.5;
  let goalAzimuth = azimuth;
  let goalPolar = polar;
  let goalDistance = distance;
  let orbiting = false;
  let lastX = 0;
  let lastY = 0;
  const keys = new Set();
  const shakeOffset = new THREE.Vector3();

  function applyPose() {
    const sinPolar = Math.sin(polar);
    camera.position.set(
      target.x + distance * sinPolar * Math.sin(azimuth),
      target.y + distance * Math.cos(polar),
      target.z + distance * sinPolar * Math.cos(azimuth),
    );
    camera.position.add(shakeOffset);
    camera.lookAt(target.x, target.y, target.z);
  }

  function setView(nextTarget, nextAzimuth, nextPolar, nextDistance) {
    goalTarget.copy(nextTarget);
    target.copy(nextTarget);
    goalAzimuth = azimuth = nextAzimuth;
    goalPolar = polar = nextPolar;
    goalDistance = distance = nextDistance;
    applyPose();
  }

  function onPointerDown(event) {
    if (event.button === 2 || event.button === 1) {
      orbiting = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    }
  }

  function onPointerMove(event) {
    if (!orbiting) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    goalAzimuth -= dx * 0.0052;
    goalPolar = Math.min(1.45, Math.max(0.18, goalPolar - dy * 0.0042));
  }

  function onPointerUp(event) {
    if (orbiting && (event.button === 2 || event.button === 1)) {
      orbiting = false;
      try { canvas.releasePointerCapture(event.pointerId); } catch { /* already released */ }
    }
  }

  function onWheel(event) {
    event.preventDefault();
    goalDistance = Math.min(42, Math.max(5, goalDistance * (event.deltaY > 0 ? 1.11 : 0.9)));
  }

  function onKeyDown(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onBlur() {
    keys.clear();
    orbiting = false;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);

  function update(dt, shake) {
    const panSpeed = 11 * dt;
    const forward = new THREE.Vector3(-Math.sin(azimuth), 0, -Math.cos(azimuth));
    const right = new THREE.Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
    if (keys.has('KeyW') || keys.has('ArrowUp')) goalTarget.addScaledVector(forward, panSpeed);
    if (keys.has('KeyS') || keys.has('ArrowDown')) goalTarget.addScaledVector(forward, -panSpeed);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) goalTarget.addScaledVector(right, -panSpeed);
    if (keys.has('KeyD') || keys.has('ArrowRight')) goalTarget.addScaledVector(right, panSpeed);
    if (keys.has('KeyQ')) goalTarget.y = Math.max(0.3, goalTarget.y - panSpeed * 0.6);
    if (keys.has('KeyE')) goalTarget.y = Math.min(12, goalTarget.y + panSpeed * 0.6);
    goalTarget.x = Math.min(17, Math.max(-17, goalTarget.x));
    goalTarget.z = Math.min(17, Math.max(-17, goalTarget.z));
    goalTarget.y = Math.min(12, Math.max(0.3, goalTarget.y));

    const blend = 1 - Math.exp(-dt * 9);
    target.lerp(goalTarget, blend);
    azimuth += (goalAzimuth - azimuth) * blend;
    polar += (goalPolar - polar) * blend;
    distance += (goalDistance - distance) * blend;

    if (shake > 0.001) {
      const amount = shake * shake * 0.55;
      shakeOffset.set(
        (Math.random() - 0.5) * amount,
        (Math.random() - 0.5) * amount * 0.7,
        (Math.random() - 0.5) * amount,
      );
    } else {
      shakeOffset.set(0, 0, 0);
    }
    applyPose();
  }

  applyPose();
  return { camera, target, setView, update, isOrbiting: () => orbiting };
}
