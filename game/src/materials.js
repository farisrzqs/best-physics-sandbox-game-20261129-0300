// Procedural surface textures drawn on small canvases at boot, plus the
// three.js materials built from them. No image files: every grain, rivet
// and scuff is generated here so the game loads offline with zero requests.
// Each texture doubles as its own bump map so flat faces still catch light.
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
  texture.anisotropy = 8;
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

function paintWoodBase(ctx, w, h, rand, base, light, dark) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const planks = 4;
  for (let plank = 0; plank < planks; plank += 1) {
    const y = (plank * h) / planks;
    ctx.fillStyle = plank % 2 === 0 ? light : dark;
    ctx.fillRect(0, y, w, h / planks);
    ctx.fillStyle = 'rgba(46, 28, 12, 0.65)';
    ctx.fillRect(0, y, w, 3);
    ctx.fillStyle = 'rgba(255, 225, 170, 0.16)';
    ctx.fillRect(0, y + 3, w, 2);
  }
  ctx.strokeStyle = 'rgba(70, 44, 20, 0.38)';
  for (let i = 0; i < 110; i += 1) {
    const y = rand() * h;
    ctx.lineWidth = 0.6 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + (rand() - 0.5) * 5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(50, 32, 14, 0.55)';
  for (let i = 0; i < 8; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + rand() * 5, 2.5 + rand() * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 38, 18, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + rand() * 6, 4.5 + rand() * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Nail heads near the plank ends.
  ctx.fillStyle = 'rgba(38, 30, 24, 0.85)';
  for (let plank = 0; plank < planks; plank += 1) {
    const y = (plank * h) / planks + h / (planks * 2);
    for (const x of [14, w - 14]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function woodTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    paintWoodBase(ctx, w, h, seededRandom(1103), '#9a6b3f', '#a97a4b', '#8a5c34');
  });
}

function woodDarkTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    paintWoodBase(ctx, w, h, seededRandom(1109), '#6e4a2c', '#7a5333', '#5f3f24');
  });
}

function crateTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(1201);
    paintWoodBase(ctx, w, h, rand, '#a1703f', '#b07d49', '#916233');
    // Painted frame + diagonal brace shadow under the real frame beams.
    ctx.strokeStyle = 'rgba(56, 34, 14, 0.85)';
    ctx.lineWidth = 26;
    ctx.strokeRect(13, 13, w - 26, h - 26);
    ctx.strokeStyle = 'rgba(255, 228, 180, 0.2)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.strokeStyle = 'rgba(56, 34, 14, 0.75)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(30, h - 30);
    ctx.lineTo(w - 30, 30);
    ctx.stroke();
    // Stencil mark, worn paint.
    ctx.fillStyle = 'rgba(40, 26, 12, 0.55)';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TW-01', w / 2, h / 2 + 58);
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
    const rivets = [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18], [w / 2, 18], [w / 2, h - 18], [18, h / 2], [w - 18, h / 2]];
    for (const [x, y] of rivets) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b97a5';
      ctx.beginPath();
      ctx.arc(x - 1.5, y - 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#39424d';
    }
    ctx.strokeStyle = 'rgba(150, 162, 176, 0.28)';
    for (let i = 0; i < 14; i += 1) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x = rand() * w;
      const y = rand() * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 70, y + (rand() - 0.5) * 24);
      ctx.stroke();
    }
    // Faint rust weep under two rivets.
    ctx.fillStyle = 'rgba(122, 74, 40, 0.22)';
    ctx.fillRect(15, 24, 6, 34);
    ctx.fillRect(w - 21, 24, 6, 26);
  });
}

function diamondPlateTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(2311);
    ctx.fillStyle = '#59636e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i += 1) {
      const shade = 76 + Math.floor(rand() * 38);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 11})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    const step = 32;
    for (let row = 0; row < h / step; row += 1) {
      for (let col = 0; col < w / step; col += 1) {
        const cx = col * step + step / 2 + (row % 2 === 0 ? 0 : step / 2);
        const cy = row * step + step / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(row % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillStyle = 'rgba(28, 34, 42, 0.55)';
        ctx.fillRect(-9, -3, 18, 6);
        ctx.fillStyle = 'rgba(178, 190, 204, 0.75)';
        ctx.fillRect(-9, -4.5, 18, 3);
        ctx.restore();
      }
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
    // Formwork seam + tie holes.
    ctx.fillStyle = 'rgba(66, 66, 62, 0.55)';
    ctx.fillRect(0, h / 2 - 2, w, 4);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 200, 194, 0.5)';
      ctx.beginPath();
      ctx.arc(x - 2, y - 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(66, 66, 62, 0.55)';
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
    // Chipped corners.
    ctx.fillStyle = 'rgba(105, 105, 100, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, h);
    ctx.lineTo(w - 14, h);
    ctx.lineTo(w, h - 10);
    ctx.closePath();
    ctx.fill();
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
    const rand = seededRandom(4409);
    ctx.fillStyle = 'rgba(30, 28, 22, 0.18)';
    for (let i = 0; i < 260; i += 1) ctx.fillRect(rand() * w, rand() * h, 2, 2);
  });
}

function floorTexture() {
  // One tile covers 4 m x 4 m of workshop floor: 1 m grid, panel seams at
  // the tile edge, oil stains and scuffs so the slab reads as worked-on.
  const texture = makeCanvas(512, 512, (ctx, w, h) => {
    const rand = seededRandom(4417);
    ctx.fillStyle = '#3a4048';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i += 1) {
      const shade = 52 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.fillStyle = 'rgba(22, 25, 30, 0.32)';
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 16 + rand() * 42, 9 + rand() * 22, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // 1 m grid.
    ctx.strokeStyle = 'rgba(148, 162, 178, 0.20)';
    ctx.lineWidth = 2;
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
    // Panel seam at the tile edge.
    ctx.strokeStyle = 'rgba(14, 16, 20, 0.9)';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, w, h);
    // Scuff arcs from dragged loads.
    ctx.strokeStyle = 'rgba(170, 180, 194, 0.12)';
    for (let i = 0; i < 7; i += 1) {
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 24 + rand() * 70, rand() * 3, rand() * 3 + 1.2);
      ctx.stroke();
    }
  });
  texture.repeat.set(9, 9);
  return texture;
}

function outerGroundTexture() {
  const texture = makeCanvas(512, 512, (ctx, w, h) => {
    const rand = seededRandom(4523);
    ctx.fillStyle = '#2c2f2c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8000; i += 1) {
      const shade = 38 + Math.floor(rand() * 24);
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.fillStyle = 'rgba(18, 20, 18, 0.35)';
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, rand() * h, 20 + rand() * 50, 12 + rand() * 26, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  texture.repeat.set(24, 24);
  return texture;
}

function wallTexture() {
  const texture = makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(4637);
    ctx.fillStyle = '#39414c';
    ctx.fillRect(0, 0, w, h);
    // Corrugated ribs.
    for (let x = 0; x < w; x += 32) {
      const grad = ctx.createLinearGradient(x, 0, x + 32, 0);
      grad.addColorStop(0, 'rgba(12, 15, 19, 0.55)');
      grad.addColorStop(0.35, 'rgba(140, 154, 170, 0.28)');
      grad.addColorStop(0.6, 'rgba(70, 80, 92, 0.1)');
      grad.addColorStop(1, 'rgba(12, 15, 19, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 32, h);
    }
    for (let i = 0; i < 1500; i += 1) {
      const shade = 52 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 10})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.fillStyle = 'rgba(110, 66, 36, 0.20)';
    for (let i = 0; i < 8; i += 1) ctx.fillRect(rand() * w, rand() * h * 0.4, 5, 30 + rand() * 60);
  });
  texture.repeat.set(6, 1);
  return texture;
}

function barrelTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(5521);
    ctx.fillStyle = '#6d7a87';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i += 1) {
      const shade = 96 + Math.floor(rand() * 38);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 12})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    // Rolled ribs with a bright top edge each.
    for (const y of [52, 124, 196]) {
      ctx.fillStyle = 'rgba(22, 27, 34, 0.7)';
      ctx.fillRect(0, y, w, 9);
      ctx.fillStyle = 'rgba(190, 202, 216, 0.5)';
      ctx.fillRect(0, y + 9, w, 3);
    }
    // Weld seam.
    ctx.fillStyle = 'rgba(30, 36, 44, 0.5)';
    ctx.fillRect(126, 0, 4, h);
    ctx.fillStyle = 'rgba(160, 172, 186, 0.35)';
    ctx.fillRect(130, 0, 2, h);
    // Stencil band.
    ctx.fillStyle = 'rgba(232, 163, 61, 0.85)';
    ctx.fillRect(0, 86, w, 16);
    ctx.fillStyle = 'rgba(24, 18, 8, 0.8)';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STEEL 55 GAL', w / 2, 98);
  });
}

function explosiveTexture() {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const rand = seededRandom(6637);
    ctx.fillStyle = '#9c3229';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i += 1) {
      const shade = 118 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.37)}, ${Math.floor(shade * 0.31)})`;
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
    // Warning triangle with a burst mark, drawn twice around the drum.
    for (const cx of [64, 192]) {
      ctx.fillStyle = '#f2e7c9';
      ctx.beginPath();
      ctx.moveTo(cx, 14);
      ctx.lineTo(cx + 26, 60);
      ctx.lineTo(cx - 26, 60);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1c1e22';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#1c1e22';
      ctx.beginPath();
      ctx.moveTo(cx, 28);
      ctx.lineTo(cx + 5, 40);
      ctx.lineTo(cx + 14, 38);
      ctx.lineTo(cx + 6, 46);
      ctx.lineTo(cx + 10, 54);
      ctx.lineTo(cx, 48);
      ctx.lineTo(cx - 10, 54);
      ctx.lineTo(cx - 6, 46);
      ctx.lineTo(cx - 14, 38);
      ctx.lineTo(cx - 5, 40);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function rubberTexture() {
  return makeCanvas(256, 128, (ctx, w, h) => {
    const rand = seededRandom(6713);
    ctx.fillStyle = '#b83226';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const shade = 150 + Math.floor(rand() * 40);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.3)}, ${Math.floor(shade * 0.24)})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    // Equator band + dimples, like a playground ball.
    ctx.fillStyle = '#f0e6d2';
    ctx.fillRect(0, h / 2 - 9, w, 18);
    ctx.fillStyle = 'rgba(120, 30, 22, 0.5)';
    ctx.fillRect(0, h / 2 - 11, w, 2);
    ctx.fillRect(0, h / 2 + 9, w, 2);
    ctx.fillStyle = 'rgba(90, 22, 16, 0.45)';
    for (let x = 8; x < w; x += 24) {
      for (const y of [22, h - 22]) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function tireTexture() {
  return makeCanvas(256, 128, (ctx, w, h) => {
    const rand = seededRandom(6803);
    ctx.fillStyle = '#26282c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i += 1) {
      const shade = 32 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 3})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    // Tread blocks around the rolling band.
    ctx.fillStyle = 'rgba(12, 13, 15, 0.85)';
    for (let x = 0; x < w; x += 32) {
      ctx.fillRect(x + 4, 8, 10, h - 16);
      ctx.fillRect(x + 20, 8, 6, h - 16);
    }
    ctx.fillStyle = 'rgba(120, 126, 134, 0.35)';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x + 14, 8, 2, h - 16);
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
    ctx.strokeStyle = 'rgba(120, 84, 16, 0.85)';
    ctx.lineWidth = 7;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.strokeStyle = 'rgba(255, 232, 160, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    // Star stamp in the middle.
    ctx.fillStyle = 'rgba(120, 84, 16, 0.8)';
    ctx.beginPath();
    const cx = w / 2;
    const cy = h / 2;
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 44 : 18;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  });
}

function standardMaterial(options) {
  const material = new THREE.MeshStandardMaterial(options);
  if (options.map && options.bump) {
    material.bumpMap = options.map;
    material.bumpScale = options.bumpScale === undefined ? 0.6 : options.bumpScale;
  }
  return material;
}

export function createMaterials() {
  const wood = woodTexture();
  const woodDark = woodDarkTexture();
  const crate = crateTexture();
  const steel = steelTexture();
  const diamondPlate = diamondPlateTexture();
  const concrete = concreteTexture();
  const floor = floorTexture();
  const outerGround = outerGroundTexture();
  const wall = wallTexture();
  const barrel = barrelTexture();
  const explosive = explosiveTexture();
  const rubber = rubberTexture();
  const tire = tireTexture();
  const gold = goldTexture();
  const hazard = hazardTexture();
  hazard.repeat.set(8, 1);

  return {
    wood: standardMaterial({ bump: true, map: wood, roughness: 0.8, metalness: 0.0 }),
    woodDark: standardMaterial({ bump: true, map: woodDark, roughness: 0.84, metalness: 0.0 }),
    crate: standardMaterial({ bump: true, map: crate, roughness: 0.8, metalness: 0.0 }),
    steel: standardMaterial({ bump: true, map: steel, roughness: 0.42, metalness: 0.62, envMapIntensity: 0.9 }),
    diamondPlate: standardMaterial({ bump: true, map: diamondPlate, roughness: 0.46, metalness: 0.6, envMapIntensity: 0.9 }),
    iron: standardMaterial({ color: 0x565e68, roughness: 0.34, metalness: 0.88, envMapIntensity: 1.15 }),
    concrete: standardMaterial({ bump: true, map: concrete, roughness: 0.94, metalness: 0.0 }),
    rubber: standardMaterial({ map: rubber, roughness: 0.5, metalness: 0.0 }),
    tire: standardMaterial({ map: tire, roughness: 0.88, metalness: 0.05 }),
    barrel: standardMaterial({ bump: true, map: barrel, roughness: 0.44, metalness: 0.58, envMapIntensity: 0.95 }),
    explosive: standardMaterial({ bump: true, map: explosive, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.8 }),
    gold: standardMaterial({ bump: true, map: gold, color: 0xe8b84a, roughness: 0.34, metalness: 0.9, emissive: 0x2e1f00, envMapIntensity: 0.85 }),
    // No bump on the floor: it covers most of the screen and the painted
    // grid already carries the detail.
    floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.9, metalness: 0.06 }),
    outerGround: new THREE.MeshStandardMaterial({ map: outerGround, roughness: 0.98, metalness: 0.0 }),
    hazard: standardMaterial({ map: hazard, roughness: 0.78, metalness: 0.1 }),
    wall: standardMaterial({ map: wall, roughness: 0.72, metalness: 0.35, envMapIntensity: 0.6 }),
    wallCap: standardMaterial({ color: 0x8a94a0, roughness: 0.5, metalness: 0.5, envMapIntensity: 0.8 }),
    ghostOk: new THREE.MeshStandardMaterial({ color: 0x7fb069, transparent: true, opacity: 0.45, depthWrite: false }),
    ghostBad: new THREE.MeshStandardMaterial({ color: 0xd64541, transparent: true, opacity: 0.45, depthWrite: false }),
    ring: new THREE.MeshStandardMaterial({ color: 0xe8a33d, emissive: 0xa8660f, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.25 }),
  };
}

export function frozenVariant(material) {
  const clone = material.clone();
  if (clone.color) clone.color.lerp(new THREE.Color(0x8fb4c9), 0.45);
  clone.emissive = new THREE.Color(0x1d2f3d);
  return clone;
}
