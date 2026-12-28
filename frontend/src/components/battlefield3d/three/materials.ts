import * as THREE from 'three';

const HANZI_BY_CODE: Record<number, string> = {
  1: '帥',
  2: '仕',
  3: '相',
  4: '傌',
  5: '俥',
  6: '炮',
  7: '兵',
  8: '將',
  9: '士',
  10: '象',
  11: '馬',
  12: '車',
  13: '砲',
  14: '卒',
};

export interface TerrainTextureSet {
  diffuse: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

export interface MaterialLibrary {
  // Red faction
  redLacquer: THREE.MeshStandardMaterial;
  redCloth: THREE.MeshStandardMaterial;
  redGold: THREE.MeshStandardMaterial;
  redDarkArmor: THREE.MeshStandardMaterial;
  redPlume: THREE.MeshStandardMaterial;
  // Black (Royal Cobalt) faction
  blackLacquer: THREE.MeshStandardMaterial;
  blackCloth: THREE.MeshStandardMaterial;
  blackSteel: THREE.MeshStandardMaterial;
  blackGold: THREE.MeshStandardMaterial;
  blackDarkArmor: THREE.MeshStandardMaterial;
  blackPlume: THREE.MeshStandardMaterial;
  // Shared
  skin: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodRoof: THREE.MeshStandardMaterial;
  ivory: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  ironBlade: THREE.MeshStandardMaterial;
  elephantHide: THREE.MeshStandardMaterial;
  elephantEars: THREE.MeshStandardMaterial;
  horseRedCoat: THREE.MeshStandardMaterial;
  horseBlackCoat: THREE.MeshStandardMaterial;
  horseMane: THREE.MeshStandardMaterial;
  canvasTent: THREE.MeshStandardMaterial;
  stoneGranite: THREE.MeshStandardMaterial;
  stoneTerracotta: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  stoneBoulder: THREE.MeshStandardMaterial;
  pineLight: THREE.MeshStandardMaterial;
  pineDark: THREE.MeshStandardMaterial;
  reedMat: THREE.MeshStandardMaterial;
  meadowGround: THREE.MeshStandardMaterial;
  hillMat: THREE.MeshStandardMaterial;
  mountainNear: THREE.MeshStandardMaterial;
  mountainFar: THREE.MeshStandardMaterial;
  boatWood: THREE.MeshStandardMaterial;
  sailCanvas: THREE.MeshStandardMaterial;
  pedestalTopRed: THREE.MeshStandardMaterial;
  pedestalTopBlack: THREE.MeshStandardMaterial;
  pedestalTopGold: THREE.MeshStandardMaterial;
  pedestalBody: THREE.MeshStandardMaterial;
  pedestalRimRed: THREE.MeshStandardMaterial;
  pedestalRimBlack: THREE.MeshStandardMaterial;
  pedestalRimGold: THREE.MeshStandardMaterial;
  flameCore: THREE.MeshBasicMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  terrain: TerrainTextureSet;

  getHanziTexture: (pieceCode: number) => THREE.CanvasTexture;
  getBannerTexture: (isRed: boolean, char: string) => THREE.CanvasTexture;
  getRiverLabelTexture: (text: string) => THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createHanziTexture(pieceCode: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;

  const isRed = pieceCode <= 7;
  const isKing = pieceCode === 1 || pieceCode === 8;
  const char = HANZI_BY_CODE[pieceCode] || '?';

  ctx.clearRect(0, 0, size, size);

  // Outer carved bevel disc
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const outerGrad = ctx.createRadialGradient(cx * 0.78, cy * 0.68, r * 0.08, cx, cy, r);
  if (isKing) {
    outerGrad.addColorStop(0, '#FFF1A6');
    outerGrad.addColorStop(0.55, '#E4AD2F');
    outerGrad.addColorStop(1, '#7C4B09');
  } else if (isRed) {
    outerGrad.addColorStop(0, '#DC3434');
    outerGrad.addColorStop(0.75, '#A01818');
    outerGrad.addColorStop(1, '#5B0B0B');
  } else {
    outerGrad.addColorStop(0, '#3668B8');
    outerGrad.addColorStop(0.75, '#1A4086');
    outerGrad.addColorStop(1, '#0B1F4A');
  }
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Inner luminous porcelain face
  const faceR = r * 0.84;
  ctx.beginPath();
  ctx.arc(cx, cy, faceR, 0, Math.PI * 2);
  const faceGrad = ctx.createRadialGradient(cx * 0.82, cy * 0.72, 10, cx, cy, faceR);
  if (isKing) {
    faceGrad.addColorStop(0, '#FFF5BE');
    faceGrad.addColorStop(0.65, '#E9B943');
    faceGrad.addColorStop(1, '#BE8217');
  } else if (isRed) {
    faceGrad.addColorStop(0, '#FFFDF7');
    faceGrad.addColorStop(0.78, '#F6EAD2');
    faceGrad.addColorStop(1, '#DFC8A2');
  } else {
    faceGrad.addColorStop(0, '#F7FBFF');
    faceGrad.addColorStop(0.78, '#E3ECF8');
    faceGrad.addColorStop(1, '#C2D1E8');
  }
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Engraved inner ring
  ctx.beginPath();
  ctx.arc(cx, cy, faceR * 0.88, 0, Math.PI * 2);
  ctx.strokeStyle = isKing ? '#693F06' : isRed ? '#A61919' : '#184086';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Subtle decorative hairline
  ctx.beginPath();
  ctx.arc(cx, cy, faceR * 0.81, 0, Math.PI * 2);
  ctx.strokeStyle = isKing ? 'rgba(92,50,5,0.45)' : isRed ? 'rgba(166,25,25,0.35)' : 'rgba(24,64,134,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crisp Hanzi calligraphy
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 138px "Songti SC", "STSong", "Noto Serif CJK SC", "Hiragino Mincho ProN", serif';
  ctx.fillStyle = isKing ? '#241404' : isRed ? '#9E1212' : '#10316E';
  ctx.shadowColor = isKing ? 'rgba(255,244,186,0.65)' : 'rgba(255,255,255,0.5)';
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 2;
  ctx.fillText(char, cx, cy + 7);

  // Subtle top specular sheen
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(cx, cy - faceR * 0.25, faceR * 0.68, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createBannerTexture(isRed: boolean, char: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 128, 256);
  if (isRed) {
    grad.addColorStop(0, '#C82222');
    grad.addColorStop(0.55, '#9F1414');
    grad.addColorStop(1, '#6C0D0D');
  } else {
    grad.addColorStop(0, '#2759B2');
    grad.addColorStop(0.55, '#193C82');
    grad.addColorStop(1, '#0F2554');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Woven silk stripes
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  // Ornate gold border
  ctx.strokeStyle = '#E8BE54';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 240);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 92, 220);

  // Calligraphy medallion
  ctx.beginPath();
  ctx.arc(64, 112, 36, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
  ctx.fill();
  ctx.strokeStyle = '#F3D278';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
  ctx.fillStyle = '#FFE490';
  ctx.fillText(char, 64, 116);

  // Bottom fringe teeth
  ctx.fillStyle = '#E8BE54';
  for (let x = 14; x < 118; x += 18) {
    ctx.fillRect(x, 232, 9, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRiverLabelTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 88px "Ma Shan Zheng", "Songti SC", "STSong", "Noto Serif CJK SC", serif';
  ctx.strokeStyle = 'rgba(10, 44, 52, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeText(text, 256, 84);
  ctx.fillStyle = 'rgba(235, 248, 245, 0.68)';
  ctx.fillText(text, 256, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTerrainTextures(): TerrainTextureSet {
  const size = 1024;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Warm sunlit golden-ochre packed earth battlefield base
  const baseGrad = dCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#8A7851');
  baseGrad.addColorStop(0.18, '#B89764');
  baseGrad.addColorStop(0.5, '#C8A56D');
  baseGrad.addColorStop(0.82, '#B6935E');
  baseGrad.addColorStop(1, '#85704A');
  dCtx.fillStyle = baseGrad;
  dCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#DEDEDE';
  rCtx.fillRect(0, 0, size, size);

  const rand = seededRand(20261228);

  // Soft sunlit sandbanks and earthy patches
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 28 + rand() * 110;
    const bright = rand() > 0.48;
    const g = dCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, bright ? 'rgba(222, 190, 128, 0.14)' : 'rgba(122, 92, 52, 0.14)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    dCtx.fillStyle = g;
    dCtx.beginPath();
    dCtx.arc(x, y, rad, 0, Math.PI * 2);
    dCtx.fill();

    const bg = bCtx.createRadialGradient(x, y, 2, x, y, rad);
    const bv = bright ? 165 : 95;
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.22)`);
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle green military-camp meadow fringe at outer edges
  const sideGrad = dCtx.createLinearGradient(0, 0, size, 0);
  sideGrad.addColorStop(0, 'rgba(64, 92, 48, 0.45)');
  sideGrad.addColorStop(0.11, 'rgba(64, 92, 48, 0)');
  sideGrad.addColorStop(0.89, 'rgba(64, 92, 48, 0)');
  sideGrad.addColorStop(1, 'rgba(64, 92, 48, 0.45)');
  dCtx.fillStyle = sideGrad;
  dCtx.fillRect(0, 0, size, size);

  const edgeVGrad = dCtx.createLinearGradient(0, 0, 0, size);
  edgeVGrad.addColorStop(0, 'rgba(58, 86, 46, 0.42)');
  edgeVGrad.addColorStop(0.1, 'rgba(58, 86, 46, 0)');
  edgeVGrad.addColorStop(0.9, 'rgba(58, 86, 46, 0)');
  edgeVGrad.addColorStop(1, 'rgba(58, 86, 46, 0.42)');
  dCtx.fillStyle = edgeVGrad;
  dCtx.fillRect(0, 0, size, size);

  // Fine wind-swept grain & pebbles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 1.5 + rand() * 5.5;
    const a = rand() * 0.16;
    dCtx.fillStyle = rand() > 0.5 ? `rgba(244, 224, 178, ${a})` : `rgba(88, 62, 34, ${a})`;
    dCtx.fillRect(x, y, len, 1.4);

    const b = rand() > 0.5 ? 185 : 70;
    bCtx.fillStyle = `rgba(${b},${b},${b},0.22)`;
    bCtx.fillRect(x, y, len, 1.6);
  }

  // Slight scattered tiny grass tufts near outer camp
  for (let i = 0; i < 180; i++) {
    const side = rand();
    const x = side < 0.5 ? rand() * size * 0.13 : size - rand() * size * 0.13;
    const y = rand() * size;
    dCtx.strokeStyle = rand() > 0.5 ? 'rgba(72, 108, 48, 0.5)' : 'rgba(104, 128, 56, 0.42)';
    dCtx.lineWidth = 2;
    dCtx.beginPath();
    dCtx.moveTo(x, y);
    dCtx.lineTo(x + (rand() - 0.5) * 10, y - 6 - rand() * 8);
    dCtx.stroke();
  }

  const diffuse = new THREE.CanvasTexture(diffCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.anisotropy = 8;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = 4;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = 4;

  return { diffuse, bump, roughness };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(18, 10, 4, 0.58)');
  g.addColorStop(0.55, 'rgba(18, 10, 4, 0.28)');
  g.addColorStop(1, 'rgba(18, 10, 4, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createMaterialLibrary(): MaterialLibrary {
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const hanziCache = new Map<number, THREE.CanvasTexture>();
  const bannerCache = new Map<string, THREE.CanvasTexture>();
  const riverLabelCache = new Map<string, THREE.CanvasTexture>();

  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const terrain = createTerrainTextures();
  trackTex(terrain.diffuse);
  trackTex(terrain.bump);
  trackTex(terrain.roughness);

  const shadowTex = trackTex(createContactShadowTexture());

  const lib: MaterialLibrary = {
    // Red Faction (Imperial Crimson & Burnished Gold)
    redLacquer: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbd2020, roughness: 0.34, metalness: 0.22 }),
    ),
    redCloth: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9b1818, roughness: 0.78, metalness: 0.05 }),
    ),
    redGold: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeac052, roughness: 0.24, metalness: 0.84 }),
    ),
    redDarkArmor: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x451c17, roughness: 0.45, metalness: 0.55 }),
    ),
    redPlume: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe62d2d, roughness: 0.65, metalness: 0.08 }),
    ),

    // Black Faction (Royal Cobalt & Polished Steel)
    blackLacquer: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e4ea3, roughness: 0.34, metalness: 0.26 }),
    ),
    blackCloth: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x163675, roughness: 0.78, metalness: 0.05 }),
    ),
    blackSteel: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd6e0ec, roughness: 0.22, metalness: 0.86 }),
    ),
    blackGold: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.30, metalness: 0.76 }),
    ),
    blackDarkArmor: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1c2638, roughness: 0.42, metalness: 0.60 }),
    ),
    blackPlume: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.65, metalness: 0.08 }),
    ),

    // Shared Materials
    skin: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe0b58d, roughness: 0.62, metalness: 0.02 }),
    ),
    woodWarm: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.74, metalness: 0.04 }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4c3119, roughness: 0.80, metalness: 0.06 }),
    ),
    woodRoof: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c3720, roughness: 0.68, metalness: 0.08 }),
    ),
    ivory: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4ead3, roughness: 0.36, metalness: 0.05 }),
    ),
    bronze: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6f532c, roughness: 0.34, metalness: 0.78 }),
    ),
    ironDark: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x323740, roughness: 0.44, metalness: 0.74 }),
    ),
    ironBlade: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.18, metalness: 0.90 }),
    ),
    elephantHide: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x737982, roughness: 0.84, metalness: 0.04 }),
    ),
    elephantEars: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x656870, roughness: 0.86, metalness: 0.02 }),
    ),
    horseRedCoat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x854321, roughness: 0.66, metalness: 0.04 }),
    ),
    horseBlackCoat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f3746, roughness: 0.58, metalness: 0.08 }),
    ),
    horseMane: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.82, metalness: 0.02 }),
    ),
    canvasTent: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6d6b5, roughness: 0.88, metalness: 0.02 }),
    ),
    stoneGranite: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.78, metalness: 0.08 }),
    ),
    stoneTerracotta: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa45e3c, roughness: 0.72, metalness: 0.10 }),
    ),
    stoneDark: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4b433b, roughness: 0.85, metalness: 0.08 }),
    ),
    stoneBoulder: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7d7668, roughness: 0.88, metalness: 0.04 }),
    ),
    pineLight: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.85, metalness: 0.02 }),
    ),
    pineDark: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x254c24, roughness: 0.88, metalness: 0.02 }),
    ),
    reedMat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x627c3a, roughness: 0.90, metalness: 0.01 }),
    ),
    meadowGround: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x766c44, roughness: 0.94, metalness: 0.01 }),
    ),
    hillMat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x52613a, roughness: 0.92, metalness: 0.02 }),
    ),
    mountainNear: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4c4640, roughness: 0.95, metalness: 0.02 }),
    ),
    mountainFar: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x423a3f, roughness: 0.97, metalness: 0.01 }),
    ),
    boatWood: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78, metalness: 0.04 }),
    ),
    sailCanvas: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide }),
    ),

    // Pedestals
    pedestalTopRed: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8d2b24, roughness: 0.52, metalness: 0.18 }),
    ),
    pedestalTopBlack: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x213d70, roughness: 0.52, metalness: 0.22 }),
    ),
    pedestalTopGold: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb9821a, roughness: 0.34, metalness: 0.74 }),
    ),
    pedestalBody: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3f342a, roughness: 0.62, metalness: 0.32 }),
    ),
    pedestalRimRed: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd93a32, roughness: 0.30, metalness: 0.55 }),
    ),
    pedestalRimBlack: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b78d6, roughness: 0.30, metalness: 0.58 }),
    ),
    pedestalRimGold: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4c84c, roughness: 0.22, metalness: 0.88 }),
    ),

    flameCore: trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.96 }),
    ),
    flameOuter: trackMat(
      new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.78 }),
    ),
    contactShadow: trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.82,
      }),
    ),
    terrain,

    getHanziTexture(pieceCode: number) {
      let tex = hanziCache.get(pieceCode);
      if (!tex) {
        tex = trackTex(createHanziTexture(pieceCode));
        hanziCache.set(pieceCode, tex);
      }
      return tex;
    },
    getBannerTexture(isRed: boolean, char: string) {
      const key = `${isRed ? 'r' : 'b'}-${char}`;
      let tex = bannerCache.get(key);
      if (!tex) {
        tex = trackTex(createBannerTexture(isRed, char));
        bannerCache.set(key, tex);
      }
      return tex;
    },
    getRiverLabelTexture(text: string) {
      let tex = riverLabelCache.get(text);
      if (!tex) {
        tex = trackTex(createRiverLabelTexture(text));
        riverLabelCache.set(text, tex);
      }
      return tex;
    },
    dispose() {
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };

  return lib;
}
