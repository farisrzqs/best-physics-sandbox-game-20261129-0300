// Deterministic screenshot staging behind ?shot=collapse|build|flight|challenge.
// Each scene loads a real preset, runs the real physics for a fixed number
// of steps, freezes on the best moment and flags readiness for capture.
// Cameras sit low and close so the cover shot reads at thumbnail size:
// explosion flash mid-air, dust still flying, a cannon ball on its trail.
import * as THREE from 'three';
import { createPartMesh, partById } from './parts.js';

function stepMany(physics, effects, tools, steps) {
  for (let i = 0; i < steps; i += 1) {
    physics.step();
    tools.updateExplosions(1 / 60);
    effects.trackFastBodies(physics.records);
    effects.update(1 / 60);
  }
  physics.syncMeshes();
}

function findExplosive(physics) {
  for (const record of physics.records.values()) {
    if (record.explosive) return record;
  }
  return null;
}

export function stageShot(name, context) {
  const { physics, spawner, presets, tools, effects, cameraRig, challenges, scene, materials } = context;

  if (name === 'build') {
    const golden = presets.loadPreset('bridge');
    challenges.setGoldenRecord(golden);
    stepMany(physics, effects, tools, 40);
    spawner.spawnPart('crate', { x: -5.4, y: 0.5, z: 2.4 }, 0.3);
    spawner.spawnPart('crate', { x: -5.4, y: 1.52, z: 2.4 }, -0.15);
    spawner.spawnPart('plank', { x: -5.4, y: 2.18, z: 2.4 }, 0);
    spawner.spawnPart('rubber-ball', { x: -3.8, y: 0.5, z: 3.1 }, 0);
    // A crate pinned in mid-air shows the freeze tool at work.
    const floating = spawner.spawnPart('crate', { x: -5.4, y: 3.6, z: 2.4 }, 0.2);
    if (floating) tools.setFrozen(floating, true);
    stepMany(physics, effects, tools, 25);
    // The placement ghost, hovering where the next click would drop it.
    if (scene && materials) {
      const ghost = createPartMesh(partById('crate'), materials);
      ghost.material = materials.ghostOk;
      ghost.castShadow = false;
      ghost.receiveShadow = false;
      ghost.position.set(-3.9, 2.4, 2.4);
      ghost.rotation.y = 0.4;
      scene.add(ghost);
    }
    cameraRig.setView(new THREE.Vector3(-0.6, 1.5, 0.4), -0.82, 1.12, 15.5);
    return 'build';
  }

  if (name === 'flight') {
    spawner.clearAll();
    tools.resetShots();
    spawner.spawnPart('ramp', { x: -2.6, y: 0.75, z: 0 }, Math.PI);
    spawner.spawnPart('concrete-block', { x: -5.6, y: 0.3, z: 0 }, 0);
    spawner.spawnPart('concrete-block', { x: -5.6, y: 0.92, z: 0 }, 0);
    spawner.spawnPart('plank', { x: -4.6, y: 1.65, z: 0 }, 0);
    const wheelA = spawner.spawnPart('wheel', { x: -3.4, y: 2.35, z: -0.55 }, 0, { sleeping: false });
    const wheelB = spawner.spawnPart('wheel', { x: -3.4, y: 2.35, z: 0.55 }, 0, { sleeping: false });
    const deck = spawner.spawnPart('plank', { x: -3.4, y: 2.95, z: 0 }, 0, { sleeping: false });
    const cargo = spawner.spawnPart('crate', { x: -3.4, y: 3.58, z: 0 }, 0.15, { sleeping: false });
    for (const record of [wheelA, wheelB, deck, cargo]) {
      if (record) record.body.setLinvel({ x: 6.4, y: 2.6, z: 0 }, true);
    }
    spawner.spawnPart('crate', { x: 2.6, y: 0.5, z: 1.4 }, 0.4);
    spawner.spawnPart('crate', { x: 2.6, y: 1.52, z: 1.4 }, -0.2);
    spawner.spawnPart('barrel', { x: 3.8, y: 0.55, z: -1.2 }, 0);
    stepMany(physics, effects, tools, 20);
    cameraRig.setView(new THREE.Vector3(-1.2, 2.0, 0), -1.0, 1.16, 11);
    return 'flight';
  }

  if (name === 'challenge') {
    const golden = presets.loadPreset('castle');
    challenges.setGoldenRecord(golden);
    stepMany(physics, effects, tools, 30);
    const wallBarrel = spawner.spawnPart('explosive-barrel', { x: -1.2, y: 0.55, z: -1.1 }, 0);
    const frontBarrel = findExplosive(physics);
    if (wallBarrel) tools.explodeNow(wallBarrel);
    stepMany(physics, effects, tools, 40);
    if (frontBarrel && physics.records.has(frontBarrel.id)) tools.explodeNow(frontBarrel);
    const ball = spawner.spawnCannonBall({ x: -7, y: 4.6, z: 5 }, { x: 10, y: -0.6, z: -6 });
    if (ball) ball.body.setLinvel({ x: 10, y: -0.6, z: -6 }, true);
    stepMany(physics, effects, tools, 190);
    cameraRig.setView(new THREE.Vector3(0, 1.3, -0.6), -0.68, 1.12, 16.5);
    return 'challenge';
  }

  const golden = presets.loadPreset('castle');
  challenges.setGoldenRecord(golden);
  stepMany(physics, effects, tools, 30);
  const wallBarrel = spawner.spawnPart('explosive-barrel', { x: 1.1, y: 0.55, z: -1.15 }, 0);
  spawner.spawnPart('explosive-barrel', { x: -1.4, y: 0.55, z: -1.05 }, 0);
  if (wallBarrel) tools.explodeNow(wallBarrel);
  const ball = spawner.spawnCannonBall({ x: -7, y: 5.2, z: 5 }, { x: 9, y: -1.2, z: -5.5 });
  if (ball) ball.body.setLinvel({ x: 9, y: -1.2, z: -5.5 }, true);
  // Freeze mid-collapse: dust and smoke still in the air, towers coming
  // down, cannon ball riding its trail toward the wreckage.
  stepMany(physics, effects, tools, 24);
  cameraRig.setView(new THREE.Vector3(0, 1.7, -0.4), -0.6, 1.16, 15.5);
  return 'collapse';
}
