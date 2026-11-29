// Procedural surface textures drawn on small canvases at boot, plus the
// three.js materials built from them. No image files: every grain, rivet
// and scuff is generated here so the game loads offline with zero requests.
import * as THREE from 'three';

function makeCanvas(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function seededRandom(seed) {
  let state = seed | 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function woodTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(1103);
    ctx.fillStyle = '#9a6b3f';
    ctx.fillRect(0, 0, w, h);
    for (let plank = 0; plank < 4; plank += 1) {
      const y = plank * 64;
      ctx.fillStyle = plank % 2 === 0 ? '#a57647' : '#8f6238';
      ctx.fillRect(0, y, w, 64);
      ctx.fillStyle = 'rgba(60, 38, 18, 0.55)';
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = 'rgba(70, 44, 20, 0.35)';
    for (let i = 0; i < 90; i += 1) {
      const y = rand() * h;
      ctx.lineWidth = 0.6 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + (rand() - 0.5) * 5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(50, 32, 14, 0.5)';
    for (let i = 0; i < 7; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + rand() * 5, 2.5 + rand() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function steelTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(2207);
    ctx.fillStyle = '#5b6672';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i += 1) {
      const shade = 78 + Math.floor(rand() * 42);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 14})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(30, 36, 44, 0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#39424d';
    const rivets = [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18], [w / 2, 18], [w / 2, h - 18]];
    for (const [x, y] of rivets) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c8794';
      ctx.beginPath();
      ctx.arc(x - 1.5, y - 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#39424d';
    }
    ctx.strokeStyle = 'rgba(140, 152, 166, 0.25)';
    for (let i = 0; i < 12; i += 1) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x = rand() * w;
      const y = rand() * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 70, y + (rand() - 0.5) * 24);
      ctx.stroke();
    }
  });
}

function concreteTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(3311);
    ctx.fillStyle = '#8d8d89';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i += 1) {
      const shade = 118 + Math.floor(rand() * 48);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade - 4})`;
      ctx.fillRect(rand() * w, rand() * h, 1.6, 1.6);
    }
    ctx.fillStyle = 'rgba(90, 90, 86, 0.35)';
    for (let i = 0; i < 16; i += 1) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 8 + rand() * 22, 5 + rand() * 12, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(70, 70, 66, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i += 1) {
      let x = rand() * w;
      let y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s += 1) {
        x += (rand() - 0.5) * 46;
        y += rand() * 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

function hazardTexture() {
  return makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d9a521';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1e22';
    for (let x = -h; x < w + h; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 21, h);
      ctx.lineTo(x + 21 + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function floorTexture() {
  const texture = makeCanvas(512, 512, (ctx, w, h) => {
    const rand = seededRandom(4417);
    ctx.fillStyle = '#33383f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i += 1) {
      const shade = 46 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 7})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(16, 18, 22, 0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo((i * w) / 4, 0);
      ctx.lineTo((i * w) / 4, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (i * h) / 4);
      ctx.lineTo(w, (i * h) / 4);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(120, 130, 142, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo((i * w) / 8, 0);
      ctx.lineTo((i * w) / 8, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (i * h) / 8);
      ctx.lineTo(w, (i * h) / 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20, 22, 26, 0.35)';
    for (let i = 0; i < 10; i += 1) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 14 + rand() * 34, 8 + rand() * 18, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  texture.repeat.set(10, 10);
  return texture;
}

function barrelTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(5521);
    ctx.fillStyle = '#66727e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i += 1) {
      const shade = 88 + Math.floor(rand() * 36);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 10})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.fillStyle = 'rgba(24, 29, 36, 0.65)';
    ctx.fillRect(0, 52, w, 8);
    ctx.fillRect(0, 124, w, 8);
    ctx.fillRect(0, 196, w, 8);
    ctx.fillStyle = 'rgba(150, 162, 176, 0.35)';
    ctx.fillRect(0, 60, w, 2);
    ctx.fillRect(0, 132, w, 2);
    ctx.fillRect(0, 204, w, 2);
  });
}

function explosiveTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(6637);
    ctx.fillStyle = '#8e2f28';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i += 1) {
      const shade = 110 + Math.floor(rand() * 40);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.36)}, ${Math.floor(shade * 0.3)})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.fillStyle = '#1c1e22';
    ctx.fillRect(0, 96, w, 64);
    ctx.fillStyle = '#d9a521';
    for (let x = -64; x < w + 64; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 160);
      ctx.lineTo(x + 18, 160);
      ctx.lineTo(x + 18 + 64, 96);
      ctx.lineTo(x + 64, 96);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(24, 29, 36, 0.6)';
    ctx.fillRect(0, 40, w, 7);
    ctx.fillRect(0, 209, w, 7);
  });
}

function goldTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(7741);
    ctx.fillStyle = '#c9972f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i += 1) {
      const shade = 175 + Math.floor(rand() * 55);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.3)})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(120, 84, 16, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(w - 8, h - 8);
    ctx.moveTo(w - 8, 8);
    ctx.lineTo(8, h - 8);
    ctx.stroke();
  });
}

export function createMaterials() {
  const wood = woodTexture();
  const steel = steelTexture();
  const concrete = concreteTexture();
  const floor = floorTexture();
  const barrel = barrelTexture();
  const explosive = explosiveTexture();
  const gold = goldTexture();
  const hazard = hazardTexture();
  hazard.repeat.set(8, 1);

  return {
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.82, metalness: 0.0 }),
    woodDark: new THREE.MeshStandardMaterial({ map: wood, color: 0xb08a5e, roughness: 0.85, metalness: 0.0 }),
    steel: new THREE.MeshStandardMaterial({ map: steel, roughness: 0.48, metalness: 0.3 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x4a515c, roughness: 0.42, metalness: 0.4 }),
    concrete: new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.94, metalness: 0.0 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.55, metalness: 0.0 }),
    barrel: new THREE.MeshStandardMaterial({ map: barrel, roughness: 0.52, metalness: 0.3 }),
    explosive: new THREE.MeshStandardMaterial({ map: explosive, roughness: 0.55, metalness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ map: gold, roughness: 0.34, metalness: 0.5, emissive: 0x3a2800 }),
    floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.92, metalness: 0.05 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.8, metalness: 0.1 }),
    wall: new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.9, metalness: 0.1 }),
    ghostOk: new THREE.MeshStandardMaterial({ color: 0x7fb069, transparent: true, opacity: 0.45, depthWrite: false }),
    ghostBad: new THREE.MeshStandardMaterial({ color: 0xd64541, transparent: true, opacity: 0.45, depthWrite: false }),
    ring: new THREE.MeshStandardMaterial({ color: 0xe8a33d, emissive: 0x8a5a12, roughness: 0.4, metalness: 0.2 }),
  };
}

export function frozenVariant(material) {
  const clone = material.clone();
  if (clone.color) clone.color.lerp(new THREE.Color(0x8fb4c9), 0.45);
  clone.emissive = new THREE.Color(0x1d2f3d);
  return clone;
}
