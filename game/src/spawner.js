// Creates and removes workshop bodies. Every spawn pairs a mesh with a
// rigid body and registers both, so tools never handle raw handles.
import * as THREE from 'three';
import { createPartCollider, createPartMesh, createGoldenCrateMesh, partById } from './parts.js';
import { MAX_BODIES } from './physics-world.js';

export function createSpawner(physics, scene, materials, onLimit) {
  const { RAPIER, world } = physics;

  function spawnPart(partId, position, yawRadians, options = {}) {
    if (physics.count() >= MAX_BODIES) {
      onLimit();
      return null;
    }
    const part = partById(partId);
    const mesh = createPartMesh(part, materials);
    scene.add(mesh);
    const halfYaw = yawRadians / 2;
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) })
      .setLinearDamping(0.04)
      .setAngularDamping(0.12);
    if (options.ccd) desc.setCcdEnabled(true);
    if (options.sleeping !== false) desc.setSleeping(true);
    const body = world.createRigidBody(desc);
    const collider = world.createCollider(createPartCollider(RAPIER, part), body);
    const record = physics.register(body, collider, mesh, part, options);
    physics.syncMeshes();
    return record;
  }

  function spawnGoldenCrate(position) {
    if (physics.count() >= MAX_BODIES) {
      onLimit();
      return null;
    }
    const mesh = createGoldenCrateMesh(materials);
    scene.add(mesh);
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setLinearDamping(0.04)
      .setAngularDamping(0.12)
      .setSleeping(true);
    const body = world.createRigidBody(desc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(0.45, 0.45, 0.45)
      .setDensity(320)
      .setFriction(0.6)
      .setRestitution(0.08)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS);
    const collider = world.createCollider(colliderDesc, body);
    const goldenPart = { id: 'golden-crate', label: 'Golden crate', kind: 'gold', shape: 'box', size: [0.9, 0.9, 0.9] };
    const record = physics.register(body, collider, mesh, goldenPart, { golden: true });
    physics.syncMeshes();
    return record;
  }

  function spawnCannonBall(origin, velocity) {
    const record = spawnPart('iron-ball', origin, 0, { sleeping: false, ccd: true });
    if (!record) return null;
    record.body.setLinvel({ x: velocity.x, y: velocity.y, z: velocity.z }, true);
    return record;
  }

  function remove(record) {
    physics.removeRecord(record, scene);
  }

  function clearAll() {
    for (const record of [...physics.records.values()]) remove(record);
  }

  function quaternionFromYaw(yawRadians) {
    return new THREE.Quaternion(0, Math.sin(yawRadians / 2), 0, Math.cos(yawRadians / 2));
  }

  return { spawnPart, spawnGoldenCrate, spawnCannonBall, remove, clearAll, quaternionFromYaw };
}
