// Renderer, lights and the workshop set: floor slab, hazard border and low
// walls that match the physics colliders. The camera itself lives in
// camera.js; this file only builds what the camera looks at.
import * as THREE from 'three';

export const FLOOR_HALF_EXTENT = 18;

export function createWorkshopScene(canvas, materials) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1e24);
  scene.fog = new THREE.Fog(0x1a1e24, 42, 95);

  const hemisphere = new THREE.HemisphereLight(0xcfe4ff, 0x3a2f22, 0.85);
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  sun.position.set(14, 22, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x9db8d9, 0.5);
  fill.position.set(-12, 9, -10);
  scene.add(fill);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(FLOOR_HALF_EXTENT * 2, 1, FLOOR_HALF_EXTENT * 2),
    materials.floor,
  );
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  floor.name = 'workshop-floor';
  scene.add(floor);

  const borderThickness = 0.7;
  const borderHeight = 0.08;
  const borderGeometryLong = new THREE.BoxGeometry(FLOOR_HALF_EXTENT * 2 + borderThickness * 2, borderHeight, borderThickness);
  const borderGeometryShort = new THREE.BoxGeometry(borderThickness, borderHeight, FLOOR_HALF_EXTENT * 2);
  const borders = [
    { geometry: borderGeometryLong, x: 0, z: -FLOOR_HALF_EXTENT - borderThickness / 2 },
    { geometry: borderGeometryLong, x: 0, z: FLOOR_HALF_EXTENT + borderThickness / 2 },
    { geometry: borderGeometryShort, x: -FLOOR_HALF_EXTENT - borderThickness / 2, z: 0 },
    { geometry: borderGeometryShort, x: FLOOR_HALF_EXTENT + borderThickness / 2, z: 0 },
  ];
  for (const border of borders) {
    const mesh = new THREE.Mesh(border.geometry, materials.hazard);
    mesh.position.set(border.x, borderHeight / 2, border.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const wallHeight = 1.1;
  const wallGeometryLong = new THREE.BoxGeometry(FLOOR_HALF_EXTENT * 2 + 1.2, wallHeight, 0.6);
  const wallGeometryShort = new THREE.BoxGeometry(0.6, wallHeight, FLOOR_HALF_EXTENT * 2);
  const walls = [
    { geometry: wallGeometryLong, x: 0, z: -FLOOR_HALF_EXTENT - 0.3 },
    { geometry: wallGeometryLong, x: 0, z: FLOOR_HALF_EXTENT + 0.3 },
    { geometry: wallGeometryShort, x: -FLOOR_HALF_EXTENT - 0.3, z: 0 },
    { geometry: wallGeometryShort, x: FLOOR_HALF_EXTENT + 0.3, z: 0 },
  ];
  for (const wall of walls) {
    const mesh = new THREE.Mesh(wall.geometry, materials.wall);
    mesh.position.set(wall.x, wallHeight / 2, wall.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(26, 7, 0.4), materials.wall);
  backPanel.position.set(0, 3.5, -FLOOR_HALF_EXTENT - 4.5);
  backPanel.receiveShadow = true;
  scene.add(backPanel);

  const signTexture = (() => {
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 192;
    const ctx = signCanvas.getContext('2d');
    ctx.fillStyle = '#232830';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.fillStyle = '#e8a33d';
    ctx.font = 'bold 92px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOPPLEWORKS', 512, 82);
    ctx.fillStyle = '#9aa5b3';
    ctx.font = '34px Arial, sans-serif';
    ctx.fillText('BUILD IT. BREAK IT. BUILD IT BETTER.', 512, 148);
    const texture = new THREE.CanvasTexture(signCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  })();
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 2.44),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.7, metalness: 0.1 }),
  );
  sign.position.set(0, 3.6, -FLOOR_HALF_EXTENT - 4.28);
  scene.add(sign);

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  return { renderer, scene, sun };
}
