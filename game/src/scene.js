// Renderer, lights and the workshop set: gradient sky with procedural
// clouds, a sun disc, the floor slab, hazard border, low walls that match
// the physics colliders, distant warehouse silhouettes and yard props.
// The camera itself lives in camera.js; this file only builds what the
// camera looks at. A PMREM environment built from the same sky gives the
// metal parts real reflections without any image files.
import * as THREE from 'three';

export const FLOOR_HALF_EXTENT = 18;

const SUN_DIRECTION = new THREE.Vector3(14, 22, 9).normalize();

function skyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#274a73');
  gradient.addColorStop(0.34, '#5d86b3');
  gradient.addColorStop(0.55, '#a8c2d8');
  gradient.addColorStop(0.68, '#f0cf9e');
  gradient.addColorStop(0.74, '#e8b57e');
  gradient.addColorStop(0.78, '#8a7a63');
  gradient.addColorStop(1, '#4c463c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft procedural clouds: layered translucent ellipses, warm-lit below.
  let state = 9137;
  const rand = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let cloud = 0; cloud < 26; cloud += 1) {
    const cx = rand() * 1024;
    const cy = 40 + rand() * 230;
    const scale = 0.5 + rand() * 1.1;
    const puffs = 5 + Math.floor(rand() * 5);
    for (let puff = 0; puff < puffs; puff += 1) {
      const px = cx + (rand() - 0.5) * 130 * scale;
      const py = cy + (rand() - 0.5) * 22 * scale;
      const rx = (26 + rand() * 44) * scale;
      const ry = rx * (0.32 + rand() * 0.14);
      const warm = py > 190;
      const blob = ctx.createRadialGradient(px, py, 2, px, py, rx);
      blob.addColorStop(0, warm ? 'rgba(255, 240, 218, 0.55)' : 'rgba(255, 255, 255, 0.6)');
      blob.addColorStop(0.6, warm ? 'rgba(250, 225, 195, 0.28)' : 'rgba(245, 250, 255, 0.3)');
      blob.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = blob;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

function sunSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  glow.addColorStop(0, 'rgba(255, 250, 230, 1)');
  glow.addColorStop(0.12, 'rgba(255, 236, 180, 0.95)');
  glow.addColorStop(0.3, 'rgba(255, 210, 130, 0.4)');
  glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWorkshopScene(canvas, materials) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd8bd97, 55, 150);

  const sky = skyTexture();
  scene.background = sky;

  // Image-based light so steel, iron and gold reflect. A small gradient
  // canvas keeps PMREM fast even on software renderers.
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 256;
  envCanvas.height = 128;
  const envCtx = envCanvas.getContext('2d');
  const envGradient = envCtx.createLinearGradient(0, 0, 0, 128);
  envGradient.addColorStop(0, '#3a5f8a');
  envGradient.addColorStop(0.45, '#9db9d4');
  envGradient.addColorStop(0.62, '#f0cf9e');
  envGradient.addColorStop(0.7, '#6b5f4c');
  envGradient.addColorStop(1, '#3c372e');
  envCtx.fillStyle = envGradient;
  envCtx.fillRect(0, 0, 256, 128);
  const envSun = envCtx.createRadialGradient(196, 52, 2, 196, 52, 34);
  envSun.addColorStop(0, 'rgba(255, 248, 225, 1)');
  envSun.addColorStop(1, 'rgba(255, 220, 150, 0)');
  envCtx.fillStyle = envSun;
  envCtx.fillRect(0, 0, 256, 128);
  const envTexture = new THREE.CanvasTexture(envCanvas);
  envTexture.colorSpace = THREE.SRGBColorSpace;
  envTexture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(envTexture);
  // Only the metal families sample the environment: wood, concrete and
  // rubber keep simple shaders, which keeps first-frame compile fast.
  for (const key of ['steel', 'diamondPlate', 'iron', 'barrel', 'explosive', 'gold', 'wall', 'wallCap']) {
    if (materials[key]) materials[key].envMap = environment.texture;
  }
  pmrem.dispose();
  envTexture.dispose();

  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunSpriteTexture(),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  sunSprite.position.copy(SUN_DIRECTION).multiplyScalar(130);
  sunSprite.scale.setScalar(46);
  scene.add(sunSprite);

  const hemisphere = new THREE.HemisphereLight(0xbcd4ee, 0x5a4a33, 0.65);
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(0xffe3b3, 2.9);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -23;
  sun.shadow.camera.right = 23;
  sun.shadow.camera.top = 23;
  sun.shadow.camera.bottom = -23;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x9db8d9, 0.4);
  fill.position.set(-12, 9, -10);
  scene.add(fill);

  // Yard apron so the slab sits in a world instead of floating in void.
  // Unlit material: it covers half the screen and never receives shadow.
  const apronMaterial = new THREE.MeshBasicMaterial({ map: materials.outerGround.map });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), apronMaterial);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.98;
  scene.add(apron);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(FLOOR_HALF_EXTENT * 2, 1, FLOOR_HALF_EXTENT * 2),
    materials.floor,
  );
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  floor.name = 'workshop-floor';
  scene.add(floor);

  // Painted centre ring on the slab.
  const centreRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.55, 48),
    new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  centreRing.rotation.x = -Math.PI / 2;
  centreRing.position.y = 0.015;
  scene.add(centreRing);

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
  const capGeometryLong = new THREE.BoxGeometry(FLOOR_HALF_EXTENT * 2 + 1.3, 0.12, 0.74);
  const capGeometryShort = new THREE.BoxGeometry(0.74, 0.12, FLOOR_HALF_EXTENT * 2 + 0.1);
  const walls = [
    { geometry: wallGeometryLong, cap: capGeometryLong, x: 0, z: -FLOOR_HALF_EXTENT - 0.3 },
    { geometry: wallGeometryLong, cap: capGeometryLong, x: 0, z: FLOOR_HALF_EXTENT + 0.3 },
    { geometry: wallGeometryShort, cap: capGeometryShort, x: -FLOOR_HALF_EXTENT - 0.3, z: 0 },
    { geometry: wallGeometryShort, cap: capGeometryShort, x: FLOOR_HALF_EXTENT + 0.3, z: 0 },
  ];
  for (const wall of walls) {
    const mesh = new THREE.Mesh(wall.geometry, materials.wall);
    mesh.position.set(wall.x, wallHeight / 2, wall.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    const cap = new THREE.Mesh(wall.cap, materials.wallCap);
    cap.position.set(wall.x, wallHeight + 0.06, wall.z);
    cap.castShadow = true;
    cap.receiveShadow = true;
    scene.add(cap);
  }

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(30, 7.5, 0.4), materials.wall);
  backPanel.position.set(0, 3.75, -FLOOR_HALF_EXTENT - 5);
  backPanel.receiveShadow = true;
  scene.add(backPanel);

  const signTexture = (() => {
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 192;
    const ctx = signCanvas.getContext('2d');
    ctx.fillStyle = '#232830';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 1004, 172);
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
    new THREE.PlaneGeometry(15, 2.8),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.6, metalness: 0.15 }),
  );
  sign.position.set(3.2, 4.4, -FLOOR_HALF_EXTENT - 4.78);
  scene.add(sign);

  // Yard lamps flanking the sign: emissive globes, no extra light cost.
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd9a0,
    emissive: 0xffb45e,
    emissiveIntensity: 1.6,
    roughness: 0.4,
  });
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.6, metalness: 0.5 });
  for (const x of [-13.5, 13.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 10), postMaterial);
    post.position.set(x, 2.3, -FLOOR_HALF_EXTENT - 3.4);
    post.castShadow = true;
    scene.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), lampMaterial);
    globe.position.set(x, 4.75, -FLOOR_HALF_EXTENT - 3.4);
    scene.add(globe);
  }

  // Distant warehouse silhouettes and two yard cranes, softened by fog.
  // Unlit with a window-grid texture: at that distance they read as a
  // neighbouring industrial block at dusk, not blank slabs.
  const facadeCanvas = document.createElement('canvas');
  facadeCanvas.width = 256;
  facadeCanvas.height = 256;
  const facadeCtx = facadeCanvas.getContext('2d');
  facadeCtx.fillStyle = '#46536a';
  facadeCtx.fillRect(0, 0, 256, 256);
  let facadeState = 5107;
  const facadeRand = () => {
    facadeState = (facadeState + 0x6d2b79f5) | 0;
    let t = Math.imul(facadeState ^ (facadeState >>> 15), 1 | facadeState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const lit = facadeRand() < 0.34;
      facadeCtx.fillStyle = lit ? '#e8c07a' : '#2e3947';
      facadeCtx.fillRect(10 + col * 25, 12 + row * 30, 13, 17);
    }
  }
  facadeCtx.fillStyle = 'rgba(20, 26, 34, 0.35)';
  facadeCtx.fillRect(0, 246, 256, 10);
  const facadeTexture = new THREE.CanvasTexture(facadeCanvas);
  facadeTexture.colorSpace = THREE.SRGBColorSpace;
  const silhouette = new THREE.MeshBasicMaterial({ map: facadeTexture });
  const buildings = [
    { x: -34, z: -52, w: 22, h: 9, d: 10 },
    { x: -6, z: -60, w: 30, h: 12, d: 12 },
    { x: 26, z: -54, w: 18, h: 8, d: 10 },
    { x: 48, z: -38, w: 16, h: 10, d: 12 },
    { x: -52, z: -30, w: 18, h: 7, d: 10 },
    { x: 58, z: 6, w: 14, h: 9, d: 14 },
    { x: -58, z: 14, w: 16, h: 8, d: 12 },
  ];
  const plainSilhouette = new THREE.MeshBasicMaterial({ color: 0x3d4a5e });
  for (const building of buildings) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(building.w, building.h, building.d), silhouette);
    mesh.position.set(building.x, building.h / 2 - 1, building.z);
    scene.add(mesh);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(building.w * 0.7, 1.2, building.d * 0.8), plainSilhouette);
    roof.position.set(building.x, building.h - 0.4, building.z);
    scene.add(roof);
  }
  for (const craneX of [-24, 38]) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 17, 1.1), plainSilhouette);
    mast.position.set(craneX, 7.5, -44);
    scene.add(mast);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(15, 0.8, 0.8), plainSilhouette);
    jib.position.set(craneX + 5, 15.6, -44);
    scene.add(jib);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6, 0.12), plainSilhouette);
    cable.position.set(craneX + 11, 12.4, -44);
    scene.add(cable);
  }

  // Static yard props outside the walls: spare crates, barrels, planks.
  const propCrates = [
    { x: -21.5, y: 0.5, z: -12, r: 0.3 },
    { x: -21.4, y: 1.5, z: -12.1, r: -0.15 },
    { x: -20.3, y: 0.5, z: -12.6, r: 0.7 },
    { x: 21.8, y: 0.5, z: -8, r: 0.5 },
    { x: 21.7, y: 1.5, z: -8.2, r: 0.1 },
  ];
  for (const prop of propCrates) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materials.crate);
    mesh.position.set(prop.x, prop.y, prop.z);
    mesh.rotation.y = prop.r;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  for (const prop of [{ x: -22.4, z: -9.8 }, { x: -21.5, z: -9.2 }, { x: 22.6, z: -6.4 }]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 20), materials.barrel);
    mesh.position.set(prop.x, 0.55, prop.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const plankPile = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 1.1), materials.wood);
  plankPile.position.set(22, 0.25, 3.5);
  plankPile.rotation.y = 0.4;
  plankPile.castShadow = true;
  plankPile.receiveShadow = true;
  scene.add(plankPile);

  let skyAngle = 0;
  function update(dt) {
    skyAngle += dt * 0.0035;
    scene.backgroundRotation = skyAngle;
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  return { renderer, scene, sun, update };
}
