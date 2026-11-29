// Dust, smoke, embers, explosion flashes, shockwaves, scorch marks,
// cannon-ball trails, camera shake and hit-stop. Every system is a
// pre-allocated pool so a collapse never allocates per frame.
import * as THREE from 'three';

const MAX_DUST = 900;
const MAX_SMOKE = 240;
const MAX_EMBERS = 320;
const MAX_TRAIL = 260;

function softCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makePool(scene, count, material) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) positions[i * 3 + 1] = -50;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return {
    geometry,
    positions,
    colors,
    velocities: new Float32Array(count * 3),
    lives: new Float32Array(count),
    maxLives: new Float32Array(count),
    cursor: 0,
    count,
  };
}

function writeParticle(pool, x, y, z, vx, vy, vz, life, r, g, b) {
  const i = pool.cursor;
  pool.cursor = (pool.cursor + 1) % pool.count;
  pool.positions[i * 3] = x;
  pool.positions[i * 3 + 1] = y;
  pool.positions[i * 3 + 2] = z;
  pool.velocities[i * 3] = vx;
  pool.velocities[i * 3 + 1] = vy;
  pool.velocities[i * 3 + 2] = vz;
  pool.lives[i] = life;
  pool.maxLives[i] = life;
  pool.colors[i * 3] = r;
  pool.colors[i * 3 + 1] = g;
  pool.colors[i * 3 + 2] = b;
}

export function createEffects(scene) {
  const puffTexture = softCircleTexture();

  const dust = makePool(scene, MAX_DUST, new THREE.PointsMaterial({
    size: 0.3,
    map: puffTexture,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    sizeAttenuation: true,
    vertexColors: true,
  }));

  const smoke = makePool(scene, MAX_SMOKE, new THREE.PointsMaterial({
    size: 1.7,
    map: puffTexture,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    sizeAttenuation: true,
    vertexColors: true,
  }));

  const embers = makePool(scene, MAX_EMBERS, new THREE.PointsMaterial({
    size: 0.1,
    map: puffTexture,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    sizeAttenuation: true,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
  }));

  const trail = makePool(scene, MAX_TRAIL, new THREE.PointsMaterial({
    size: 0.36,
    map: puffTexture,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    sizeAttenuation: true,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
  }));

  const flashLight = new THREE.PointLight(0xffb056, 0, 20, 1.6);
  scene.add(flashLight);
  const flashSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0, depthWrite: false }),
  );
  flashSphere.visible = false;
  scene.add(flashSphere);
  const flashCore = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  flashCore.visible = false;
  scene.add(flashCore);

  // Ground shockwave rings, pooled.
  const rings = [];
  for (let i = 0; i < 4; i += 1) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
    rings.push({ mesh: ring, life: 0, maxLife: 0.45 });
  }
  let ringCursor = 0;

  // Scorch decals that linger where a barrel went off.
  const scorches = [];
  for (let i = 0; i < 6; i += 1) {
    const scorch = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x14100c, transparent: true, opacity: 0, depthWrite: false }),
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.y = 0.02;
    scorch.visible = false;
    scene.add(scorch);
    scorches.push({ mesh: scorch, life: 0, maxLife: 16 });
  }
  let scorchCursor = 0;

  let trauma = 0;
  let hitStopSeconds = 0;
  let flashLife = 0;
  let flashMaxLife = 0.3;

  function spawnDust(center, count, speed, lift) {
    for (let n = 0; n < count; n += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radial = speed * (0.3 + Math.random() * 0.9);
      const shade = 0.62 + Math.random() * 0.25;
      writeParticle(
        dust,
        center.x + (Math.random() - 0.5) * 0.5,
        Math.max(0.06, center.y + (Math.random() - 0.5) * 0.4),
        center.z + (Math.random() - 0.5) * 0.5,
        Math.cos(angle) * radial,
        lift * (0.4 + Math.random()),
        Math.sin(angle) * radial,
        0.5 + Math.random() * 0.9,
        shade,
        shade * 0.88,
        shade * 0.7,
      );
    }
    dust.geometry.attributes.position.needsUpdate = true;
    dust.geometry.attributes.color.needsUpdate = true;
  }

  function spawnSmoke(center, count) {
    for (let n = 0; n < count; n += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radial = 0.5 + Math.random() * 1.4;
      const shade = 0.16 + Math.random() * 0.14;
      writeParticle(
        smoke,
        center.x + (Math.random() - 0.5) * 0.8,
        Math.max(0.3, center.y + (Math.random() - 0.5) * 0.5),
        center.z + (Math.random() - 0.5) * 0.8,
        Math.cos(angle) * radial,
        1.1 + Math.random() * 1.5,
        Math.sin(angle) * radial,
        1.5 + Math.random() * 1.3,
        shade,
        shade * 0.94,
        shade * 0.88,
      );
    }
    smoke.geometry.attributes.position.needsUpdate = true;
    smoke.geometry.attributes.color.needsUpdate = true;
  }

  function spawnEmbers(center, count, speed) {
    for (let n = 0; n < count; n += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radial = speed * (0.3 + Math.random());
      const heat = 0.7 + Math.random() * 0.3;
      writeParticle(
        embers,
        center.x + (Math.random() - 0.5) * 0.4,
        Math.max(0.1, center.y + (Math.random() - 0.5) * 0.3),
        center.z + (Math.random() - 0.5) * 0.4,
        Math.cos(angle) * radial,
        1.5 + Math.random() * 3.2,
        Math.sin(angle) * radial,
        0.35 + Math.random() * 0.55,
        heat,
        heat * (0.35 + Math.random() * 0.3),
        heat * 0.08,
      );
    }
    embers.geometry.attributes.position.needsUpdate = true;
    embers.geometry.attributes.color.needsUpdate = true;
  }

  function spawnImpactDust(center, strength) {
    const count = Math.min(26, Math.max(4, Math.floor(strength / 1400)));
    spawnDust(center, count, 1.1 + strength / 9000, 1.4);
  }

  function spawnImpactSparks(center, strength) {
    if (strength < 5000) return;
    const count = Math.min(14, Math.floor(strength / 1600));
    spawnEmbers(center, count, 1.6 + strength / 12000);
  }

  function dropTrailPoint(x, y, z) {
    writeParticle(trail, x, y, z, 0, 0.15, 0, 0.34, 0.72, 0.46, 0.18);
    trail.geometry.attributes.position.needsUpdate = true;
    trail.geometry.attributes.color.needsUpdate = true;
  }

  // Feeds the trail pool from every fast-moving body (cannon balls,
  // launched carts). Called once per rendered frame and per staged step.
  function trackFastBodies(records) {
    for (const record of records.values()) {
      const v = record.body.linvel();
      const speed = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      if (speed < 7.5) continue;
      const t = record.body.translation();
      dropTrailPoint(t.x, t.y, t.z);
    }
  }

  function explodeVisual(center) {
    spawnDust(center, 70, 4.2, 3.4);
    spawnSmoke(center, 26);
    spawnEmbers(center, 42, 3.4);
    flashLight.position.set(center.x, center.y + 0.6, center.z);
    flashLight.intensity = 300;
    flashSphere.position.set(center.x, center.y + 0.4, center.z);
    flashSphere.scale.setScalar(0.6);
    flashSphere.material.opacity = 0.8;
    flashSphere.visible = true;
    flashCore.position.copy(flashSphere.position);
    flashCore.scale.setScalar(0.22);
    flashCore.material.opacity = 0.8;
    flashCore.visible = true;
    flashLife = flashMaxLife;

    const ring = rings[ringCursor];
    ringCursor = (ringCursor + 1) % rings.length;
    ring.mesh.position.set(center.x, 0.06, center.z);
    ring.mesh.scale.setScalar(0.4);
    ring.mesh.material.opacity = 0.75;
    ring.mesh.visible = true;
    ring.life = ring.maxLife;

    const scorch = scorches[scorchCursor];
    scorchCursor = (scorchCursor + 1) % scorches.length;
    scorch.mesh.position.set(center.x, 0.02, center.z);
    scorch.mesh.scale.setScalar(0.8 + Math.random() * 0.5);
    scorch.mesh.material.opacity = 0.55;
    scorch.mesh.visible = true;
    scorch.life = scorch.maxLife;

    trauma = Math.min(1, trauma + 0.65);
    hitStopSeconds = Math.max(hitStopSeconds, 0.07);
  }

  function addShake(amount) {
    trauma = Math.min(1, trauma + amount);
  }

  function stepPool(pool, dt, gravity, drag, floorY) {
    for (let i = 0; i < pool.count; i += 1) {
      if (pool.lives[i] <= 0) continue;
      pool.lives[i] -= dt;
      if (pool.lives[i] <= 0) {
        pool.positions[i * 3 + 1] = -50;
        continue;
      }
      pool.velocities[i * 3 + 1] -= gravity * dt;
      const damp = 1 - dt * drag;
      pool.velocities[i * 3] *= damp;
      pool.velocities[i * 3 + 2] *= damp;
      pool.positions[i * 3] += pool.velocities[i * 3] * dt;
      pool.positions[i * 3 + 1] = Math.max(floorY, pool.positions[i * 3 + 1] + pool.velocities[i * 3 + 1] * dt);
      pool.positions[i * 3 + 2] += pool.velocities[i * 3 + 2] * dt;
    }
    pool.geometry.attributes.position.needsUpdate = true;
  }

  function fadeTrail(dt) {
    for (let i = 0; i < trail.count; i += 1) {
      if (trail.lives[i] <= 0) continue;
      const fade = Math.max(0, trail.lives[i] / trail.maxLives[i]);
      trail.colors[i * 3] = 0.72 * fade;
      trail.colors[i * 3 + 1] = 0.46 * fade;
      trail.colors[i * 3 + 2] = 0.18 * fade;
    }
    trail.geometry.attributes.color.needsUpdate = true;
  }

  function update(dt) {
    stepPool(dust, dt, 2.2, 1.4, 0.05);
    stepPool(smoke, dt, -0.35, 0.7, 0.2);
    stepPool(embers, dt, 6.5, 0.4, 0.04);
    stepPool(trail, dt, 0, 0, -50);
    fadeTrail(dt);

    trauma = Math.max(0, trauma - dt * 1.7);
    if (flashLife > 0) {
      flashLife -= dt;
      const t = Math.max(0, flashLife / flashMaxLife);
      flashLight.intensity = 300 * t;
      flashSphere.scale.setScalar(0.6 + (1 - t) * 3.6);
      flashSphere.material.opacity = 0.8 * t;
      flashCore.scale.setScalar(0.22 + (1 - t) * 0.85);
      flashCore.material.opacity = 0.8 * t;
      if (flashLife <= 0) {
        flashSphere.visible = false;
        flashCore.visible = false;
        flashLight.intensity = 0;
      }
    }
    for (const ring of rings) {
      if (ring.life <= 0) continue;
      ring.life -= dt;
      const t = Math.max(0, ring.life / ring.maxLife);
      ring.mesh.scale.setScalar(0.4 + (1 - t) * 4.6);
      ring.mesh.material.opacity = 0.75 * t;
      if (ring.life <= 0) ring.mesh.visible = false;
    }
    for (const scorch of scorches) {
      if (scorch.life <= 0) continue;
      scorch.life -= dt;
      const t = Math.max(0, scorch.life / scorch.maxLife);
      scorch.mesh.material.opacity = 0.55 * Math.min(1, t * 3);
      if (scorch.life <= 0) scorch.mesh.visible = false;
    }
    if (hitStopSeconds > 0) hitStopSeconds = Math.max(0, hitStopSeconds - dt);
  }

  function timeScaleFactor() {
    return hitStopSeconds > 0 ? 0.12 : 1;
  }

  return {
    spawnImpactDust,
    spawnImpactSparks,
    explodeVisual,
    addShake,
    update,
    timeScaleFactor,
    trackFastBodies,
    shake: () => trauma,
  };
}
