// Placement ghost: follows the pointer ray, snaps to a half-metre grid,
// turns with R, and reports where a click would drop the selected part.
import * as THREE from 'three';
import { createPartMesh, partById, partHalfHeight } from './parts.js';

export function createBuilder(scene, materials) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  let ghost = null;
  let ghostPartId = null;
  let yawRadians = 0;
  let snapEnabled = true;
  let placement = null;
  let placementValid = false;

  function ensureGhost(partId) {
    if (ghost && ghostPartId === partId) return;
    if (ghost) {
      scene.remove(ghost);
      ghost.geometry.dispose();
      ghost.material.dispose();
      ghost = null;
    }
    const part = partById(partId);
    ghost = createPartMesh(part, materials);
    ghost.material = materials.ghostOk;
    ghost.castShadow = false;
    ghost.receiveShadow = false;
    ghostPartId = partId;
    scene.add(ghost);
  }

  function hideGhost() {
    if (ghost) ghost.visible = false;
    placement = null;
    placementValid = false;
  }

  function rotateGhost(fine) {
    yawRadians += fine ? Math.PI / 12 : Math.PI / 4;
  }

  function setSnapEnabled(enabled) {
    snapEnabled = enabled;
  }

  function updateGhost(camera, clientX, clientY, partId, physicsRecords) {
    ensureGhost(partId);
    const part = partById(partId);
    pointer.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const meshes = [];
    for (const record of physicsRecords.values()) meshes.push(record.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    let baseY = 0;
    let found = false;
    if (hits.length > 0) {
      hitPoint.copy(hits[0].point);
      baseY = hits[0].point.y;
      found = true;
    } else if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
      baseY = 0;
      found = true;
    }
    if (!found) {
      hideGhost();
      return null;
    }
    let x = hitPoint.x;
    let z = hitPoint.z;
    if (snapEnabled) {
      x = Math.round(x * 2) / 2;
      z = Math.round(z * 2) / 2;
    }
    x = Math.min(17, Math.max(-17, x));
    z = Math.min(17, Math.max(-17, z));
    const y = baseY + partHalfHeight(part) + 0.02;
    placement = { x, y, z };
    placementValid = y < 14;
    ghost.visible = true;
    ghost.position.set(x, y, z);
    ghost.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawRadians);
    ghost.material = placementValid ? materials.ghostOk : materials.ghostBad;
    return placement;
  }

  function currentPlacement() {
    return placementValid && placement ? { ...placement, yaw: yawRadians } : null;
  }

  return { updateGhost, hideGhost, rotateGhost, setSnapEnabled, currentPlacement };
}
