// Four goals beyond free play, checked against live body positions.
// Stars persist in localStorage; progress is reported as a 0..1 fraction
// plus a short status line for the side panel.
import * as THREE from 'three';

const STORAGE_KEY = 'toppleworks.stars.v1';

export const CHALLENGE_DEFS = [
  { id: 'golden', name: 'Topple the Golden Crate', goal: 'Knock the golden crate down to the floor (under 1 m). Fewer cannon shots earn more stars.' },
  { id: 'demolition', name: 'Demolition Crew', goal: 'Load the Castle preset and knock at least 70% of its tagged blocks out of place.' },
  { id: 'skyhigh', name: 'Sky High', goal: 'Build at least 8 m tall and hold it for 3 seconds. Frozen parts count.' },
  { id: 'ringshot', name: 'Ring Shot', goal: 'Settle any ball inside the glowing floor ring for 1 second.' },
];

export function createChallenges(physics, scene, materials, onComplete) {
  let stars = loadStars();
  let skyHoldSeconds = 0;
  let ringHoldSeconds = 0;
  let goldenRecord = null;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 12, 40), materials.ring);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(6.5, 0.1, 5.5);
  scene.add(ring);
  const ringDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 36),
    new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.14, depthWrite: false }),
  );
  ringDisc.rotation.x = -Math.PI / 2;
  ringDisc.position.set(6.5, 0.03, 5.5);
  scene.add(ringDisc);

  function loadStars() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveStars() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stars));
    } catch {
      // Private windows may refuse storage; stars then last this visit.
    }
  }

  function award(id, earned) {
    const previous = stars[id] || 0;
    if (earned > previous) {
      stars[id] = earned;
      saveStars();
      onComplete(id, earned);
      return true;
    }
    return false;
  }

  function setGoldenRecord(record) {
    goldenRecord = record;
  }

  function demolitionStats() {
    let total = 0;
    let broken = 0;
    for (const record of physics.records.values()) {
      if (!record.demolition || !record.startPosition) continue;
      total += 1;
      const pos = record.body.translation();
      const rot = record.body.rotation();
      const dx = pos.x - record.startPosition.x;
      const dy = pos.y - record.startPosition.y;
      const dz = pos.z - record.startPosition.z;
      const moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const dot = Math.abs(
        rot.x * record.startQuaternion.x + rot.y * record.startQuaternion.y +
        rot.z * record.startQuaternion.z + rot.w * record.startQuaternion.w,
      );
      const tiltDegrees = (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
      if (moved > 1 || tiltDegrees > 40 || pos.y < record.startPosition.y - 1.4) broken += 1;
    }
    return { total, broken, fraction: total > 0 ? broken / total : 0 };
  }

  function evaluate(dt, shotsFired, highest) {
    const results = {};

    if (goldenRecord && physics.records.has(goldenRecord.id)) {
      const y = goldenRecord.body.translation().y;
      const done = y < 1;
      results.golden = {
        progress: done ? 1 : Math.min(0.95, Math.max(0, (7.5 - y) / 6.5)),
        status: done ? 'Golden crate is down.' : `Golden crate at ${y.toFixed(1)} m`,
        done,
      };
      if (done) award('golden', shotsFired <= 2 ? 3 : shotsFired <= 4 ? 2 : 1);
    } else {
      results.golden = { progress: 0, status: 'Load Tower, Castle or Pyramid.', done: false };
    }

    const demo = demolitionStats();
    if (demo.total > 0) {
      const done = demo.fraction >= 0.7;
      results.demolition = {
        progress: Math.min(1, demo.fraction / 0.7),
        status: `${demo.broken}/${demo.total} blocks down (${Math.round(demo.fraction * 100)}%)`,
        done,
      };
      if (done) award('demolition', shotsFired <= 3 ? 3 : shotsFired <= 6 ? 2 : 1);
    } else {
      results.demolition = { progress: 0, status: 'Load the Castle preset.', done: false };
    }

    if (highest >= 8) {
      skyHoldSeconds += dt;
    } else {
      skyHoldSeconds = Math.max(0, skyHoldSeconds - dt * 2);
    }
    const skyDone = skyHoldSeconds >= 3;
    results.skyhigh = {
      progress: Math.min(1, Math.max(highest / 8, skyHoldSeconds / 3)),
      status: highest >= 8 ? `Holding ${skyHoldSeconds.toFixed(1)}s at ${highest.toFixed(1)} m` : `Tallest point ${highest.toFixed(1)} m of 8 m`,
      done: skyDone,
    };
    if (skyDone) award('skyhigh', 3);

    let ballInRing = false;
    for (const record of physics.records.values()) {
      if (!record.part || record.part.shape !== 'ball') continue;
      const pos = record.body.translation();
      const dx = pos.x - 6.5;
      const dz = pos.z - 5.5;
      const speed = record.body.linvel();
      const speedValue = Math.sqrt(speed.x * speed.x + speed.y * speed.y + speed.z * speed.z);
      if (Math.sqrt(dx * dx + dz * dz) < 1.05 && pos.y < 1.1 && speedValue < 0.6) {
        ballInRing = true;
        break;
      }
    }
    if (ballInRing) ringHoldSeconds += dt;
    else ringHoldSeconds = 0;
    const ringDone = ringHoldSeconds >= 1;
    results.ringshot = {
      progress: Math.min(1, ringHoldSeconds),
      status: ballInRing ? `Settling… ${ringHoldSeconds.toFixed(1)}s` : 'Ring waits at the south-east corner.',
      done: ringDone,
    };
    if (ringDone) award('ringshot', 3);

    ring.rotation.z += dt * 0.6;
    return results;
  }

  function starsFor(id) {
    return stars[id] || 0;
  }

  return { evaluate, setGoldenRecord, starsFor, ringPosition: { x: 6.5, z: 5.5 } };
}
