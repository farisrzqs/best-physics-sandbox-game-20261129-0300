// Hand tools: grab-and-throw, cannon, detonator, freeze and eraser, plus
// the explosion itself with its chain reaction. Tools act on records, so
// they never touch raw physics handles outside this file.
import * as THREE from 'three';
import { frozenVariant } from './materials.js';
import { partMaterialKey } from './parts.js';

export const TOOL_DEFS = [
  { id: 'grab', label: 'Grab', key: 'G', hint: 'Hold a body to lift it. Move fast and release to throw.', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10m0-5.5v-1a1.5 1.5 0 0 1 3 0V10m0-6.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-5-3L4 13a1.6 1.6 0 0 1 2.6-1.6L7 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' },
  { id: 'cannon', label: 'Cannon', key: 'C', hint: 'Click anywhere to fire an iron ball at that point.', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18l9-9M10 6l8 2-2 8M6 20h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="18" cy="6" r="2" fill="currentColor"/></svg>' },
  { id: 'detonator', label: 'Detonate', key: 'B', hint: 'Click a red boom barrel to explode it. Nearby barrels chain.', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 7l5-3M5 21a7 7 0 1 0 14 0 7 7 0 0 0-14 0z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 14h6M12 11v6" stroke="currentColor" stroke-width="1.6"/></svg>' },
  { id: 'freeze', label: 'Freeze', key: 'F', hint: 'Click a body to pin it in mid-air. Click again to release it.', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M5 7l14 10M19 7L5 17M12 3l-2 3m2-3 2 3M12 21l-2-3m2 3 2-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' },
  { id: 'eraser', label: 'Eraser', key: 'X', hint: 'Click a body to remove it from the workshop.', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l9-9 5 5-7 7H7l-2-3zM7 21h13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' },
];

export function createTools(context) {
  const { physics, spawner, effects, sound, cameraRig, materials } = context;
  const { RAPIER } = physics;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let shotsFired = 0;
  let grabbed = null;
  let grabDepth = 0;
  let grabOffset = new THREE.Vector3();
  let grabVelocity = new THREE.Vector3();
  let lastGrabPoint = new THREE.Vector3();
  let lastGrabTime = 0;
  const pendingExplosions = [];

  function pointerRay(clientX, clientY) {
    pointer.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, cameraRig.camera);
    return raycaster.ray;
  }

  function pickRecord(clientX, clientY) {
    const ray = pointerRay(clientX, clientY);
    const hit = physics.raycast(
      { x: ray.origin.x, y: ray.origin.y, z: ray.origin.z },
      { x: ray.direction.x, y: ray.direction.y, z: ray.direction.z },
      90,
      null,
    );
    return hit;
  }

  function setFrozen(record, frozen) {
    record.frozen = frozen;
    if (frozen) {
      record.body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
      record.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      record.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      record.mesh.material = frozenVariant(record.mesh.material);
    } else {
      record.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      const part = record.part;
      const base = part && materials[partMaterialKey(part)] ? materials[partMaterialKey(part)] : materials.steel;
      record.mesh.material = base.clone();
      record.body.wakeUp();
    }
  }

  function toggleFreeze(record) {
    setFrozen(record, !record.frozen);
    if (record.frozen) sound.playFreeze();
    else sound.playClick();
    return record.frozen;
  }

  function freezeAll(frozen) {
    for (const record of physics.records.values()) {
      if (record.frozen !== frozen) setFrozen(record, frozen);
    }
  }

  function detonate(record, delaySeconds) {
    if (!record || !record.explosive) return false;
    if (delaySeconds && delaySeconds > 0) {
      pendingExplosions.push({ record, timer: delaySeconds });
      return true;
    }
    explodeNow(record);
    return true;
  }

  function explodeNow(record) {
    if (!physics.records.has(record.id)) return;
    const center = record.body.translation();
    const centerCopy = { x: center.x, y: center.y, z: center.z };
    const radius = 4.2;
    const affected = [];
    physics.bodiesNear(centerCopy, radius, (near) => affected.push(near));
    spawner.remove(record);
    for (const near of affected) {
      if (near.id === record.id) continue;
      if (!physics.records.has(near.id)) continue;
      const pos = near.body.translation();
      const dx = pos.x - centerCopy.x;
      const dy = pos.y - centerCopy.y;
      const dz = pos.z - centerCopy.z;
      const distance = Math.max(0.35, Math.sqrt(dx * dx + dy * dy + dz * dz));
      const falloff = Math.max(0, 1 - distance / (radius + 1.2));
      if (falloff <= 0) continue;
      const mass = Math.max(1, near.body.mass());
      // Impulse scales with mass so every body gets a similar velocity
      // kick: light crates fly, concrete blocks still lurch and topple.
      const deltaV = 7.5 * falloff;
      const impulse = {
        x: (dx / distance) * deltaV * mass,
        y: ((dy / distance) * deltaV * 0.45 + deltaV * 0.85) * mass,
        z: (dz / distance) * deltaV * mass,
      };
      if (near.frozen) setFrozen(near, false);
      near.body.wakeUp();
      near.body.applyImpulseAtPoint(impulse, { x: pos.x, y: pos.y, z: pos.z }, true);
      if (near.explosive) pendingExplosions.push({ record: near, timer: 0.12 + Math.random() * 0.14 });
    }
    effects.explodeVisual(centerCopy);
    sound.playExplosion();
  }

  function updateExplosions(dt) {
    for (let i = pendingExplosions.length - 1; i >= 0; i -= 1) {
      pendingExplosions[i].timer -= dt;
      if (pendingExplosions[i].timer <= 0) {
        const entry = pendingExplosions.splice(i, 1)[0];
        explodeNow(entry.record);
      }
    }
  }

  function fireCannon(clientX, clientY) {
    const ray = pointerRay(clientX, clientY);
    const origin = ray.origin.clone().addScaledVector(ray.direction, 1.2);
    const target = ray.origin.clone().addScaledVector(ray.direction, 26);
    const direction = target.clone().sub(origin).normalize();
    const velocity = direction.multiplyScalar(24);
    const record = spawner.spawnCannonBall({ x: origin.x, y: origin.y, z: origin.z }, velocity);
    if (record) {
      shotsFired += 1;
      sound.playCannon();
      effects.addShake(0.12);
    }
    return record;
  }

  function beginGrab(clientX, clientY) {
    const hit = pickRecord(clientX, clientY);
    if (!hit || !hit.record) return false;
    grabbed = hit.record;
    if (grabbed.frozen) setFrozen(grabbed, false);
    grabDepth = hit.distance;
    const bodyPos = grabbed.body.translation();
    grabOffset.set(bodyPos.x - hit.point.x, bodyPos.y - hit.point.y, bodyPos.z - hit.point.z);
    lastGrabPoint.set(bodyPos.x, bodyPos.y, bodyPos.z);
    lastGrabTime = performance.now();
    grabVelocity.set(0, 0, 0);
    grabbed.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    grabbed.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    grabbed.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    return true;
  }

  function moveGrab(clientX, clientY) {
    if (!grabbed) return;
    const ray = pointerRay(clientX, clientY);
    const point = ray.origin.clone().addScaledVector(ray.direction, grabDepth).add(grabOffset);
    point.y = Math.max(0.35, point.y);
    const now = performance.now();
    const dt = Math.max(0.001, (now - lastGrabTime) / 1000);
    const velocity = point.clone().sub(lastGrabPoint).divideScalar(dt);
    grabVelocity.lerp(velocity, 0.45);
    lastGrabPoint.copy(point);
    lastGrabTime = now;
    grabbed.body.setNextKinematicTranslation({ x: point.x, y: point.y, z: point.z });
  }

  function endGrab() {
    if (!grabbed) return;
    const record = grabbed;
    grabbed = null;
    record.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    const speed = grabVelocity.length();
    const clamped = speed > 16 ? grabVelocity.clone().multiplyScalar(16 / speed) : grabVelocity.clone();
    record.body.setLinvel({ x: clamped.x, y: clamped.y, z: clamped.z }, true);
    record.body.wakeUp();
  }

  function applyTool(toolId, clientX, clientY) {
    if (toolId === 'cannon') {
      fireCannon(clientX, clientY);
      return true;
    }
    const hit = pickRecord(clientX, clientY);
    if (!hit || !hit.record) return false;
    if (toolId === 'detonator') return detonate(hit.record, 0);
    if (toolId === 'freeze') {
      toggleFreeze(hit.record);
      return true;
    }
    if (toolId === 'eraser') {
      if (grabbed && grabbed.id === hit.record.id) grabbed = null;
      spawner.remove(hit.record);
      sound.playClick();
      return true;
    }
    return false;
  }

  function checkBarrelImpacts(contact) {
    if (!contact.record) return;
    // A barrel only cooks off on a genuinely hard hit: something arriving
    // faster than 6.5 m/s. Gentle placement drops stay safe, while cannon
    // balls, thrown barrels and long falls still set it off.
    const hardest = Math.max(contact.preSpeed || 0, contact.otherPreSpeed || 0);
    if (hardest < 6.5 || contact.magnitude < 3000) return;
    if (contact.record.explosive) {
      pendingExplosions.push({ record: contact.record, timer: 0.03 });
    }
    if (contact.other && contact.other.explosive) {
      pendingExplosions.push({ record: contact.other, timer: 0.03 });
    }
  }

  return {
    applyTool,
    beginGrab,
    moveGrab,
    endGrab,
    detonate,
    explodeNow,
    updateExplosions,
    checkBarrelImpacts,
    setFrozen,
    freezeAll,
    shots: () => shotsFired,
    resetShots: () => { shotsFired = 0; },
    isGrabbing: () => grabbed !== null,
  };
}
