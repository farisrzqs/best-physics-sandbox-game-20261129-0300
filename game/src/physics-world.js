// The Rapier world and the registry that pairs every rigid body with its
// mesh. Stepping is fixed at 60 Hz; contact-force events are drained here
// and handed to the effects and sound layers through one callback.
import RAPIER from 'rapier';

export const STEP_SECONDS = 1 / 60;
export const MAX_BODIES = 220;

export async function createPhysicsWorld(onContactForce) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 });
  world.timestep = STEP_SECONDS;
  world.numSolverIterations = 6;
  const eventQueue = new RAPIER.EventQueue(true);

  const records = new Map();
  const byCollider = new Map();
  const byMesh = new Map();
  let nextId = 1;

  function addFloorAndWalls(halfExtent) {
    const floorBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfExtent, 0.5, halfExtent).setTranslation(0, -0.5, 0).setFriction(0.85).setRestitution(0.02),
      floorBody,
    );
    const wallHeight = 3;
    const wallThickness = 0.6;
    const sides = [
      { x: 0, z: -halfExtent - wallThickness / 2, hx: halfExtent, hz: wallThickness / 2 },
      { x: 0, z: halfExtent + wallThickness / 2, hx: halfExtent, hz: wallThickness / 2 },
      { x: -halfExtent - wallThickness / 2, z: 0, hx: wallThickness / 2, hz: halfExtent },
      { x: halfExtent + wallThickness / 2, z: 0, hx: wallThickness / 2, hz: halfExtent },
    ];
    for (const side of sides) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(side.hx, wallHeight / 2, side.hz).setTranslation(side.x, wallHeight / 2, side.z).setFriction(0.4),
        body,
      );
    }
  }

  function register(body, collider, mesh, part, options = {}) {
    const id = nextId;
    nextId += 1;
    const record = {
      id,
      body,
      collider,
      mesh,
      part,
      frozen: false,
      explosive: Boolean(part && part.explosive),
      golden: Boolean(options.golden),
      demolition: Boolean(options.demolition),
      startPosition: null,
      startQuaternion: null,
      bornAt: performance.now(),
    };
    if (record.demolition) {
      const t = body.translation();
      const r = body.rotation();
      record.startPosition = { x: t.x, y: t.y, z: t.z };
      record.startQuaternion = { x: r.x, y: r.y, z: r.z, w: r.w };
    }
    records.set(id, record);
    byCollider.set(collider.handle, record);
    byMesh.set(mesh, record);
    mesh.userData.recordId = id;
    return record;
  }

  function removeRecord(record, scene) {
    records.delete(record.id);
    byCollider.delete(record.collider.handle);
    byMesh.delete(record.mesh);
    scene.remove(record.mesh);
    record.mesh.geometry.dispose();
    if (record.mesh.material && record.mesh.material.dispose) record.mesh.material.dispose();
    world.removeRigidBody(record.body);
  }

  function step() {
    const preSpeeds = new Map();
    for (const record of records.values()) {
      const v = record.body.linvel();
      preSpeeds.set(record.id, Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z));
    }
    world.step(eventQueue);
    eventQueue.drainContactForceEvents((event) => {
      const magnitude = event.totalForceMagnitude();
      if (magnitude < 900) return;
      const first = byCollider.get(event.collider1());
      const second = byCollider.get(event.collider2());
      const record = first || second;
      if (!record) return;
      const other = record === first ? second : first;
      const position = record.body.translation();
      onContactForce({
        record,
        other,
        magnitude,
        preSpeed: preSpeeds.get(record.id) || 0,
        otherPreSpeed: other ? preSpeeds.get(other.id) || 0 : 0,
        position: { x: position.x, y: position.y, z: position.z },
      });
    });
  }

  function syncMeshes() {
    for (const record of records.values()) {
      const t = record.body.translation();
      const r = record.body.rotation();
      record.mesh.position.set(t.x, t.y, t.z);
      record.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }

  function highestPoint() {
    let highest = 0;
    for (const record of records.values()) {
      const t = record.body.translation();
      const top = t.y + (record.part ? 0.6 : 0.45);
      if (top > highest) highest = top;
    }
    return highest;
  }

  function setGravity(value) {
    world.gravity = { x: 0, y: -value, z: 0 };
    for (const record of records.values()) record.body.wakeUp();
  }

  function raycast(origin, direction, maxDistance, excludeBody) {
    const ray = new RAPIER.Ray(origin, direction);
    const hit = world.castRay(ray, maxDistance, true, undefined, undefined, undefined, excludeBody || undefined);
    if (!hit) return null;
    const record = byCollider.get(hit.collider.handle) || null;
    const point = ray.pointAt(hit.timeOfImpact);
    return { record, collider: hit.collider, distance: hit.timeOfImpact, point: { x: point.x, y: point.y, z: point.z } };
  }

  function bodiesNear(center, radius, callback) {
    const shape = new RAPIER.Ball(radius);
    world.intersectionsWithShape(center, { x: 0, y: 0, z: 0, w: 1 }, shape, (collider) => {
      const record = byCollider.get(collider.handle);
      if (record) callback(record);
      return true;
    });
  }

  return {
    RAPIER,
    world,
    records,
    addFloorAndWalls,
    register,
    removeRecord,
    step,
    syncMeshes,
    highestPoint,
    setGravity,
    raycast,
    bodiesNear,
    recordForMesh: (mesh) => byMesh.get(mesh) || null,
    count: () => records.size,
  };
}
