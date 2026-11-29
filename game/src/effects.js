// Dust, explosion flashes, camera shake and hit-stop. Particles are one
// pooled Points cloud so a collapse never allocates per frame.
import * as THREE from 'three';

const MAX_PARTICLES = 900;

export function createEffects(scene) {
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const velocities = new Float32Array(MAX_PARTICLES * 3);
  const lives = new Float32Array(MAX_PARTICLES);
  const maxLives = new Float32Array(MAX_PARTICLES);
  const sizes = new Float32Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i += 1) positions[i * 3 + 1] = -50;

  const dustCanvas = document.createElement('canvas');
  dustCanvas.width = 64;
  dustCanvas.height = 64;
  const dustCtx = dustCanvas.getContext('2d');
  const gradient = dustCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  dustCtx.fillStyle = gradient;
  dustCtx.fillRect(0, 0, 64, 64);
  const dustTexture = new THREE.CanvasTexture(dustCanvas);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xb8a888,
    size: 0.22,
    map: dustTexture,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const flashLight = new THREE.PointLight(0xffb056, 0, 18, 1.6);
  scene.add(flashLight);
  const flashSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0, depthWrite: false }),
  );
  flashSphere.visible = false;
  scene.add(flashSphere);

  let cursor = 0;
  let trauma = 0;
  let hitStopSeconds = 0;
  let flashLife = 0;
  let flashMaxLife = 0.28;

  function spawnDust(center, count, speed, lift) {
    for (let n = 0; n < count; n += 1) {
      const i = cursor;
      cursor = (cursor + 1) % MAX_PARTICLES;
      positions[i * 3] = center.x + (Math.random() - 0.5) * 0.5;
      positions[i * 3 + 1] = Math.max(0.06, center.y + (Math.random() - 0.5) * 0.4);
      positions[i * 3 + 2] = center.z + (Math.random() - 0.5) * 0.5;
      const angle = Math.random() * Math.PI * 2;
      const radial = speed * (0.3 + Math.random() * 0.9);
      velocities[i * 3] = Math.cos(angle) * radial;
      velocities[i * 3 + 1] = lift * (0.4 + Math.random());
      velocities[i * 3 + 2] = Math.sin(angle) * radial;
      maxLives[i] = 0.5 + Math.random() * 0.9;
      lives[i] = maxLives[i];
      sizes[i] = 0.1 + Math.random() * 0.22;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  function spawnImpactDust(center, strength) {
    const count = Math.min(26, Math.max(4, Math.floor(strength / 1400)));
    spawnDust(center, count, 1.1 + strength / 9000, 1.4);
  }

  function explodeVisual(center) {
    spawnDust(center, 70, 4.2, 3.4);
    flashLight.position.set(center.x, center.y + 0.6, center.z);
    flashLight.intensity = 260;
    flashSphere.position.set(center.x, center.y + 0.4, center.z);
    flashSphere.scale.setScalar(0.6);
    flashSphere.material.opacity = 0.85;
    flashSphere.visible = true;
    flashLife = flashMaxLife;
    trauma = Math.min(1, trauma + 0.65);
    hitStopSeconds = Math.max(hitStopSeconds, 0.07);
  }

  function addShake(amount) {
    trauma = Math.min(1, trauma + amount);
  }

  function update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      if (lives[i] <= 0) continue;
      lives[i] -= dt;
      if (lives[i] <= 0) {
        positions[i * 3 + 1] = -50;
        continue;
      }
      velocities[i * 3 + 1] -= 2.2 * dt;
      velocities[i * 3] *= 1 - dt * 1.4;
      velocities[i * 3 + 2] *= 1 - dt * 1.4;
      positions[i * 3] += velocities[i * 3] * dt;
      positions[i * 3 + 1] = Math.max(0.05, positions[i * 3 + 1] + velocities[i * 3 + 1] * dt);
      positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
    }
    geometry.attributes.position.needsUpdate = true;

    trauma = Math.max(0, trauma - dt * 1.7);
    if (flashLife > 0) {
      flashLife -= dt;
      const t = Math.max(0, flashLife / flashMaxLife);
      flashLight.intensity = 260 * t;
      flashSphere.scale.setScalar(0.6 + (1 - t) * 3.4);
      flashSphere.material.opacity = 0.85 * t;
      if (flashLife <= 0) {
        flashSphere.visible = false;
        flashLight.intensity = 0;
      }
    }
    if (hitStopSeconds > 0) hitStopSeconds = Math.max(0, hitStopSeconds - dt);
  }

  function timeScaleFactor() {
    return hitStopSeconds > 0 ? 0.12 : 1;
  }

  return { spawnImpactDust, explodeVisual, addShake, update, timeScaleFactor, shake: () => trauma };
}
