// Five ready-made builds. Each one clears the floor, then stacks sleeping
// parts at exact heights so the structure stands until the player acts.
// Castle parts are tagged for the demolition challenge.

export const PRESET_DEFS = [
  { id: 'tower', label: 'Tower', detail: '6 m stack' },
  { id: 'castle', label: 'Castle', detail: 'walls + bridge' },
  { id: 'pyramid', label: 'Pyramid', detail: 'stepped crates' },
  { id: 'bridge', label: 'Bridge', detail: 'cart crossing' },
  { id: 'domino', label: 'Domino run', detail: 'ready to fall' },
];

export function createPresets(spawner, tools) {
  function place(partId, x, y, z, yaw, options) {
    return spawner.spawnPart(partId, { x, y, z }, yaw || 0, options || {});
  }

  function buildTower() {
    spawner.clearAll();
    tools.resetShots();
    for (let level = 0; level < 6; level += 1) {
      const y = 0.5 + level * 1.25;
      place('crate', -0.55, y, 0, 0);
      place('crate', 0.55, y, 0, 0);
      if (level < 5) place('plank', 0, y + 0.625, 0, 0);
    }
    place('beam', 0, 7.45, 0, Math.PI / 2);
    place('barrel', 2.6, 0.55, 1.4, 0);
    place('explosive-barrel', -2.6, 0.55, -1.2, 0);
    place('rubber-ball', 1.8, 0.5, -2.2, 0);
    return spawner.spawnGoldenCrate({ x: 0, y: 8.1, z: 0 });
  }

  function buildCastle() {
    spawner.clearAll();
    tools.resetShots();
    const tag = { demolition: true };
    for (let i = -2; i <= 2; i += 1) {
      place('concrete-block', i * 1.25, 0.35, -2.2, 0, tag);
      place('concrete-block', i * 1.25, 1.0, -2.2, 0, tag);
      place('concrete-block', i * 1.25, 1.65, -2.2, 0, tag);
    }
    for (let level = 0; level < 4; level += 1) {
      const y = 0.55 + level * 1.05;
      place('crate', -3.75, y, -2.2, 0, tag);
      place('crate', 3.75, y, -2.2, 0, tag);
    }
    place('beam', -2.05, 4.45, -2.2, 0, tag);
    place('beam', 2.05, 4.45, -2.2, 0, tag);
    place('crate', -1.25, 0.55, 0.6, 0, tag);
    place('crate', 0, 0.55, 0.6, 0, tag);
    place('crate', 1.25, 0.55, 0.6, 0, tag);
    place('crate', -0.6, 1.60, 0.6, 0, tag);
    place('crate', 0.6, 1.60, 0.6, 0, tag);
    place('beam', 0, 2.35, 0.6, 0, tag);
    place('explosive-barrel', 0, 0.60, 2.6, 0);
    place('barrel', -2.4, 0.60, 2.2, 0);
    place('barrel', 2.4, 0.60, 2.2, 0);
    place('iron-ball', 0, 0.45, 4.2, 0);
    return spawner.spawnGoldenCrate({ x: 0, y: 5.15, z: -2.2 });
  }

  function buildPyramid() {
    spawner.clearAll();
    tools.resetShots();
    const rows = [5, 4, 3, 2, 1];
    rows.forEach((count, row) => {
      const y = 0.5 + row * 1.02;
      const startX = -((count - 1) * 1.06) / 2;
      for (let i = 0; i < count; i += 1) {
        place('crate', startX + i * 1.06, y, 0, 0);
      }
    });
    place('plank', 0, 5.21, 0, 0);
    place('rubber-ball', -3.4, 0.5, 1.8, 0);
    place('rubber-ball', 3.4, 0.5, 1.8, 0);
    place('explosive-barrel', 0, 0.55, 3.2, 0);
    return spawner.spawnGoldenCrate({ x: 0, y: 5.78, z: 0 });
  }

  function buildBridge() {
    spawner.clearAll();
    tools.resetShots();
    for (let level = 0; level < 3; level += 1) {
      const y = 0.35 + level * 0.65;
      place('concrete-block', -3.2, y, 0, 0);
      place('concrete-block', 3.2, y, 0, 0);
    }
    place('plank', -1.6, 2.125, 0, 0);
    place('plank', 1.6, 2.125, 0, 0);
    place('ramp', -6.4, 0.80, 0, Math.PI);
    place('wheel', -0.9, 2.80, -0.35, 0);
    place('wheel', -0.9, 2.80, 0.35, 0);
    place('wheel', 0.9, 2.80, -0.35, 0);
    place('wheel', 0.9, 2.80, 0.35, 0);
    place('plank', 0, 3.475, 0, 0);
    place('crate', 0, 4.15, 0, 0);
    place('barrel', 5.2, 0.60, 1.6, 0);
    place('explosive-barrel', 5.2, 0.60, -1.6, 0);
    return null;
  }

  function buildDomino() {
    spawner.clearAll();
    tools.resetShots();
    for (let i = 0; i < 9; i += 1) {
      const x = -4 + i * 1.0;
      const z = Math.sin(i * 0.55) * 1.1;
      const yaw = Math.cos(i * 0.55) * 0.5;
      const record = place('plank', x, 1.5, z, yaw);
      if (record) {
        // Stand the plank on its long edge: yaw around Y, then tip 88 degrees
        // around the local Z axis so the 3 m length points up with a slight
        // lean. The body stays asleep until something touches it.
        const halfYaw = yaw / 2;
        const lean = (88 * Math.PI) / 180;
        const halfLean = lean / 2;
        const qYaw = { x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) };
        const qLean = { x: 0, y: 0, z: Math.sin(halfLean), w: Math.cos(halfLean) };
        const upright = {
          x: qYaw.w * qLean.x + qYaw.x * qLean.w + qYaw.y * qLean.z - qYaw.z * qLean.y,
          y: qYaw.w * qLean.y - qYaw.x * qLean.z + qYaw.y * qLean.w + qYaw.z * qLean.x,
          z: qYaw.w * qLean.z + qYaw.x * qLean.y - qYaw.y * qLean.x + qYaw.z * qLean.w,
          w: qYaw.w * qLean.w - qYaw.x * qLean.x - qYaw.y * qLean.y - qYaw.z * qLean.z,
        };
        record.body.setRotation(upright, false);
        record.body.sleep();
      }
    }
    place('iron-ball', -5.6, 0.4, -0.4, 0);
    place('crate', 5.2, 0.5, 1.2, 0.4);
    place('crate', 5.2, 1.52, 1.2, -0.2);
    place('explosive-barrel', 6.4, 0.55, -0.8, 0);
    return null;
  }

  const builders = {
    tower: buildTower,
    castle: buildCastle,
    pyramid: buildPyramid,
    bridge: buildBridge,
    domino: buildDomino,
  };

  function loadPreset(id) {
    const builder = builders[id] || buildTower;
    return builder();
  }

  return { loadPreset };
}
