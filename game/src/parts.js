// The ten workshop parts. Each entry carries its size in metres, its
// physics numbers (density, friction, bounce) and the two factories that
// turn it into a three.js mesh and a Rapier collider, so the catalogue is
// the single place a part is defined.
import * as THREE from 'three';

const ICONS = {
  crate: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="1.2"/></svg>',
  plank: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="10" width="20" height="4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  beam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18M3 15h18M7 9v6M17 9v6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  barrel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10M7 20h10M7 4c-1 5-1 11 0 16M17 4c1 5 1 11 0 16M6.5 9h11M6.5 15h11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  rubberBall: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6 8c3 2 9 2 12 0" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
  ironBall: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
  concrete: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10l2 2M15 13l2 2" stroke="currentColor" stroke-width="1.2"/></svg>',
  ramp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19h18L3 7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  wheel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 4v6M12 14v6M4 12h6M14 12h6" stroke="currentColor" stroke-width="1.2"/></svg>',
  explosive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10M7 20h10M7 4c-1 5-1 11 0 16M17 4c1 5 1 11 0 16" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 12h8" stroke="currentColor" stroke-width="2.4"/></svg>',
};

export const PARTS = [
  { id: 'crate', label: 'Crate', key: '1', kind: 'wood', shape: 'box', size: [1, 1, 1], density: 220, friction: 0.65, restitution: 0.08, icon: ICONS.crate },
  { id: 'plank', label: 'Plank', key: '2', kind: 'wood', shape: 'box', size: [3, 0.25, 1], density: 200, friction: 0.7, restitution: 0.05, icon: ICONS.plank },
  { id: 'beam', label: 'Beam', key: '3', kind: 'woodDark', shape: 'box', size: [4, 0.4, 0.4], density: 260, friction: 0.6, restitution: 0.05, icon: ICONS.beam },
  { id: 'barrel', label: 'Barrel', key: '4', kind: 'barrel', shape: 'cylinder', size: [0.45, 1.1], density: 420, friction: 0.35, restitution: 0.12, icon: ICONS.barrel },
  { id: 'rubber-ball', label: 'Rubber ball', key: '5', kind: 'rubber', shape: 'ball', size: [0.5], density: 140, friction: 0.55, restitution: 0.82, icon: ICONS.rubberBall },
  { id: 'iron-ball', label: 'Iron ball', key: '6', kind: 'iron', shape: 'ball', size: [0.4], density: 1400, friction: 0.3, restitution: 0.04, icon: ICONS.ironBall },
  { id: 'concrete-block', label: 'Concrete', key: '7', kind: 'concrete', shape: 'box', size: [1.2, 0.6, 1.2], density: 900, friction: 0.9, restitution: 0.02, icon: ICONS.concrete },
  { id: 'ramp', label: 'Ramp', key: '8', kind: 'steel', shape: 'ramp', size: [3, 1.5, 2], density: 350, friction: 0.5, restitution: 0.05, icon: ICONS.ramp },
  { id: 'wheel', label: 'Wheel', key: '9', kind: 'iron', shape: 'wheel', size: [0.5, 0.3], density: 500, friction: 0.45, restitution: 0.1, icon: ICONS.wheel },
  { id: 'explosive-barrel', label: 'Boom barrel', key: '0', kind: 'explosive', shape: 'cylinder', size: [0.45, 1.1], density: 300, friction: 0.4, restitution: 0.08, explosive: true, icon: ICONS.explosive },
];

export function partById(id) {
  return PARTS.find((part) => part.id === id) || PARTS[0];
}

export function partHalfHeight(part) {
  if (part.shape === 'box' || part.shape === 'ramp') return part.size[1] / 2;
  if (part.shape === 'cylinder') return part.size[1] / 2;
  if (part.shape === 'ball') return part.size[0];
  if (part.shape === 'wheel') return part.size[0];
  return 0.5;
}

function rampGeometry(width, height, depth) {
  const hw = width / 2;
  const hh = height / 2;
  const hd = depth / 2;
  const vertices = new Float32Array([
    -hw, -hh, -hd, hw, -hh, -hd, hw, -hh, hd, -hw, -hh, hd,
    -hw, hh, hd, hw, hh, hd,
  ]);
  const indices = [
    0, 2, 1, 0, 3, 2,
    3, 5, 2, 3, 4, 5,
    0, 1, 5, 0, 5, 4,
    0, 4, 3,
    1, 2, 5,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const uv = new Float32Array(vertices.length / 3 * 2);
  for (let i = 0; i < vertices.length / 3; i += 1) {
    uv[i * 2] = (vertices[i * 3] + hw) / width;
    uv[i * 2 + 1] = (vertices[i * 3 + 1] + hh) / height;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function createPartMesh(part, materials) {
  let geometry;
  if (part.shape === 'box') {
    geometry = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
  } else if (part.shape === 'cylinder') {
    geometry = new THREE.CylinderGeometry(part.size[0], part.size[0], part.size[1], 24);
  } else if (part.shape === 'ball') {
    geometry = new THREE.SphereGeometry(part.size[0], 28, 20);
  } else if (part.shape === 'ramp') {
    geometry = rampGeometry(part.size[0], part.size[1], part.size[2]);
  } else if (part.shape === 'wheel') {
    geometry = new THREE.CylinderGeometry(part.size[0], part.size[0], part.size[1], 28);
    geometry.rotateX(Math.PI / 2);
  } else {
    geometry = new THREE.BoxGeometry(1, 1, 1);
  }
  const mesh = new THREE.Mesh(geometry, materials[part.kind].clone());
  if (part.shape === 'ramp') mesh.material.side = THREE.DoubleSide;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createPartCollider(RAPIER, part) {
  let desc;
  if (part.shape === 'box') {
    desc = RAPIER.ColliderDesc.cuboid(part.size[0] / 2, part.size[1] / 2, part.size[2] / 2);
  } else if (part.shape === 'cylinder') {
    desc = RAPIER.ColliderDesc.cylinder(part.size[1] / 2, part.size[0]);
  } else if (part.shape === 'ball') {
    desc = RAPIER.ColliderDesc.ball(part.size[0]);
  } else if (part.shape === 'ramp') {
    const hw = part.size[0] / 2;
    const hh = part.size[1] / 2;
    const hd = part.size[2] / 2;
    const points = new Float32Array([
      -hw, -hh, -hd, hw, -hh, -hd, hw, -hh, hd, -hw, -hh, hd,
      -hw, hh, hd, hw, hh, hd,
    ]);
    desc = RAPIER.ColliderDesc.convexHull(points);
    if (!desc) desc = RAPIER.ColliderDesc.cuboid(hw, hh, hd);
  } else if (part.shape === 'wheel') {
    desc = RAPIER.ColliderDesc.cylinder(part.size[1] / 2, part.size[0]);
    desc.setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
  } else {
    desc = RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5);
  }
  desc.setDensity(part.density);
  desc.setFriction(part.friction);
  desc.setRestitution(part.restitution);
  desc.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS);
  return desc;
}

export function createGoldenCrateMesh(materials) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), materials.gold.clone());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
