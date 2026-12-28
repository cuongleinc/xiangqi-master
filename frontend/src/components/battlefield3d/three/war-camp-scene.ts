import * as THREE from 'three';
import { Color } from '@repo/shared';
import type { HintArrow3D, LegalMoveTarget3D } from '../types';
import { BOARD_HALF_H, BOARD_HALF_W, CELL, RIVER_HALF_DEPTH, boardToWorld } from './coords';
import type { MaterialLibrary } from './materials';

export interface HighlightInput {
  selected: [number, number] | null;
  legalMoves: LegalMoveTarget3D[];
  lastMove: { from: [number, number]; to: [number, number] } | null;
  checkedKing: [number, number] | null;
  checkedColor: Color | null;
  hintArrow: HintArrow3D | null;
}

export interface WarCampSceneController {
  group: THREE.Group;
  groundPlane: THREE.Mesh;
  update: (elapsedSec: number, dt: number) => void;
  setHighlights: (input: HighlightInput) => void;
  dispose: () => void;
}

const RIVER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIVER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // Bank distance (0 at shores, 1 at deep river center)
    float bankDist = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.68, vUv.y);

    vec2 uvFlow1 = vec2(vUv.x * 16.0 - uTime * 0.48, vUv.y * 5.0);
    vec2 uvFlow2 = vec2(vUv.x * 24.0 - uTime * 0.72, vUv.y * 9.0 + sin(uTime * 0.6) * 0.25);

    float w1 = noise(uvFlow1);
    float w2 = noise(uvFlow2);
    float ripple = sin(vUv.x * 58.0 - uTime * 2.1 + w1 * 4.5) * 0.5 + 0.5;
    float glint = pow(max(0.0, w1 * w2 * 1.35 + ripple * 0.28 - 0.58), 2.5);

    vec3 shallowCol = vec3(0.32, 0.66, 0.64);
    vec3 deepCol = vec3(0.09, 0.39, 0.48);
    vec3 col = mix(shallowCol, deepCol, bankDist);

    // Subtle sunlit current streaks
    col += vec3(0.24, 0.44, 0.42) * smoothstep(0.45, 0.85, w1) * 0.22;
    // Golden afternoon sun glints
    col += vec3(1.0, 0.94, 0.74) * glint * 0.95;

    // Animated shoreline foam bands
    float shoreNoise = noise(vec2(vUv.x * 22.0 - uTime * 0.25, vUv.y * 3.0));
    float foamEdge = (1.0 - smoothstep(0.0, 0.13 + shoreNoise * 0.06, vUv.y)) +
                     (1.0 - smoothstep(0.0, 0.13 + shoreNoise * 0.06, 1.0 - vUv.y));
    col = mix(col, vec3(0.92, 0.97, 0.95), clamp(foamEdge * 0.68, 0.0, 0.78));

    gl_FragColor = vec4(col, 0.94);
  }
`;

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    if (c instanceof THREE.Mesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function addLineSegment(
  parent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness: number,
  y: number,
  mat: THREE.Material,
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, thickness), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = -Math.atan2(dz, dx);
  mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  parent.add(mesh);
}

function buildXiangqiGrid(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const y = 0.014;
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0xf7e8c4,
    transparent: true,
    opacity: 0.88,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x3b2510,
    transparent: true,
    opacity: 0.36,
  });

  const minX = -BOARD_HALF_W;
  const maxX = BOARD_HALF_W;
  const minZ = -BOARD_HALF_H;
  const maxZ = BOARD_HALF_H;
  const riverTop = boardToWorld(5, 0).z;
  const riverBot = boardToWorld(4, 0).z;

  // Outer gilded double border
  const pad = 0.14;
  const borderEdges: Array<[number, number, number, number]> = [
    [minX - pad, minZ - pad, maxX + pad, minZ - pad],
    [minX - pad, maxZ + pad, maxX + pad, maxZ + pad],
    [minX - pad, minZ - pad, minX - pad, maxZ + pad],
    [maxX + pad, minZ - pad, maxX + pad, maxZ + pad],
  ];
  for (const [x1, z1, x2, z2] of borderEdges) {
    addLineSegment(g, x1, z1, x2, z2, 0.068, y - 0.002, glowMat);
    addLineSegment(g, x1, z1, x2, z2, 0.048, y, lineMat);
  }

  // Horizontal ranks (0..9)
  for (let r = 0; r < 10; r++) {
    const z = boardToWorld(r, 0).z;
    addLineSegment(g, minX, z, maxX, z, 0.056, y - 0.002, glowMat);
    addLineSegment(g, minX, z, maxX, z, 0.032, y, lineMat);
  }

  // Vertical files (0..8) — inner files broken across Chu-Han River
  for (let c = 0; c < 9; c++) {
    const x = boardToWorld(0, c).x;
    if (c === 0 || c === 8) {
      addLineSegment(g, x, minZ, x, maxZ, 0.056, y - 0.002, glowMat);
      addLineSegment(g, x, minZ, x, maxZ, 0.032, y, lineMat);
    } else {
      addLineSegment(g, x, minZ, x, riverTop, 0.056, y - 0.002, glowMat);
      addLineSegment(g, x, minZ, x, riverTop, 0.032, y, lineMat);
      addLineSegment(g, x, riverBot, x, maxZ, 0.056, y - 0.002, glowMat);
      addLineSegment(g, x, riverBot, x, maxZ, 0.032, y, lineMat);
    }
  }

  // Palace diagonals
  const palaces = [
    [0, 2],
    [7, 9],
  ] as const;
  for (const [rStart, rEnd] of palaces) {
    const pTL = boardToWorld(rStart, 3);
    const pBR = boardToWorld(rEnd, 5);
    const pTR = boardToWorld(rStart, 5);
    const pBL = boardToWorld(rEnd, 3);
    addLineSegment(g, pTL.x, pTL.z, pBR.x, pBR.z, 0.048, y - 0.002, glowMat);
    addLineSegment(g, pTL.x, pTL.z, pBR.x, pBR.z, 0.028, y, lineMat);
    addLineSegment(g, pTR.x, pTR.z, pBL.x, pBL.z, 0.048, y - 0.002, glowMat);
    addLineSegment(g, pTR.x, pTR.z, pBL.x, pBL.z, 0.028, y, lineMat);
  }

  // Ornate subtle double-ring intersection medallions
  const ringOuterGeo = new THREE.RingGeometry(0.16, 0.19, 18);
  const ringInnerGeo = new THREE.RingGeometry(0.08, 0.105, 16);
  const medMat = new THREE.MeshBasicMaterial({
    color: 0xf4e3b8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = boardToWorld(r, c);
      const outer = new THREE.Mesh(ringOuterGeo, medMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(p.x, y - 0.001, p.z);
      const inner = new THREE.Mesh(ringInnerGeo, medMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.set(p.x, y - 0.001, p.z);
      g.add(outer, inner);
    }
  }

  // Starting position L-brackets (Cannons & Soldiers)
  const postCoords: Array<[number, number]> = [
    [2, 1], [2, 7],
    [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
    [7, 1], [7, 7],
    [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
  ];
  const off = 0.095;
  const arm = 0.14;
  for (const [r, c] of postCoords) {
    const p = boardToWorld(r, c);
    const leftOk = c > 0;
    const rightOk = c < 8;
    for (const sz of [-1, 1]) {
      if (leftOk) {
        addLineSegment(g, p.x - off, p.z + sz * off, p.x - off - arm, p.z + sz * off, 0.026, y, lineMat);
        addLineSegment(g, p.x - off, p.z + sz * off, p.x - off, p.z + sz * (off + arm), 0.026, y, lineMat);
      }
      if (rightOk) {
        addLineSegment(g, p.x + off, p.z + sz * off, p.x + off + arm, p.z + sz * off, 0.026, y, lineMat);
        addLineSegment(g, p.x + off, p.z + sz * off, p.x + off, p.z + sz * (off + arm), 0.026, y, lineMat);
      }
    }
  }

  // River calligraphy decals floating gracefully above the flowing shader
  const chuTex = mats.getRiverLabelTexture('楚 河');
  const hanTex = mats.getRiverLabelTexture('漢 界');
  const labelMatL = new THREE.MeshBasicMaterial({ map: chuTex, transparent: true, depthWrite: false });
  const labelMatR = new THREE.MeshBasicMaterial({ map: hanTex, transparent: true, depthWrite: false });
  const chu = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), labelMatL);
  chu.rotation.x = -Math.PI / 2;
  chu.position.set(-2.3, -0.06, 0);
  const han = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), labelMatR);
  han.rotation.x = -Math.PI / 2;
  han.position.set(2.3, -0.06, 0);
  g.add(chu, han);

  return g;
}

function createMilitaryTent(
  isRed: boolean,
  mats: MaterialLibrary,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const trimMat = isRed ? mats.redLacquer : mats.blackLacquer;
  const goldMat = isRed ? mats.redGold : mats.blackGold;

  // Low timber wall base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.72, 0.34, 8),
    mats.canvasTent,
  );
  base.position.y = 0.17;
  g.add(base);

  // Conical pitched tent roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.72, 8), mats.canvasTent);
  roof.position.y = 0.68;
  g.add(roof);

  // Faction trim skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.79, 0.08, 8), trimMat);
  skirt.position.y = 0.35;
  g.add(skirt);

  // Door flap
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.06), trimMat);
  door.position.set(0, 0.16, 0.62);
  g.add(door);

  // Finial pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), goldMat);
  pole.position.y = 1.12;
  g.add(pole);

  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

function createWatchtower(isRed: boolean, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const trimMat = isRed ? mats.redLacquer : mats.blackLacquer;

  // 4 timber support stilts
  const postGeo = new THREE.CylinderGeometry(0.07, 0.09, 1.55, 8);
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.46, 0.46]) {
      const post = new THREE.Mesh(postGeo, mats.woodDark);
      post.position.set(sx, 0.76, sz);
      g.add(post);
    }
  }

  // Elevated platform deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 1.24), mats.woodWarm);
  deck.position.y = 1.48;
  g.add(deck);

  // Railing walls
  const rMat = trimMat;
  for (const s of [-0.56, 0.56]) {
    const railZ = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.08), rMat);
    railZ.position.set(0, 1.68, s);
    const railX = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 1.18), rMat);
    railX.position.set(s, 1.68, 0);
    g.add(railZ, railX);
  }

  // Corner roof pillars
  const roofPostGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.85, 6);
  for (const sx of [-0.48, 0.48]) {
    for (const sz of [-0.48, 0.48]) {
      const rp = new THREE.Mesh(roofPostGeo, mats.woodDark);
      rp.position.set(sx, 1.98, sz);
      g.add(rp);
    }
  }

  // Curved Asian pagoda roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.58, 4), mats.woodRoof);
  roof.position.y = 2.62;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), mats.redGold);
  finial.position.y = 2.98;
  g.add(finial);

  // Hanging lantern glowing warmly
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 10, 8),
    new THREE.MeshBasicMaterial({ color: isRed ? 0xffb84d : 0x7dd3fc }),
  );
  lantern.position.set(0, 2.18, 0.56);
  g.add(lantern);

  enableShadows(g);
  return g;
}

function createPineTree(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.72, 7), mats.woodDark);
  trunk.position.y = 0.36;
  g.add(trunk);

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.72, 7), mats.pineDark);
  c1.position.y = 0.78;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.64, 7), mats.pineLight);
  c2.position.y = 1.18;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 7), mats.pineLight);
  c3.position.y = 1.54;
  g.add(c1, c2, c3);

  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

function createPalisadeSegment(length: number, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const count = Math.max(3, Math.floor(length / 0.22));
  const step = length / count;
  const stakeGeo = new THREE.CylinderGeometry(0.068, 0.082, 0.85, 6);
  const tipGeo = new THREE.ConeGeometry(0.068, 0.22, 6);
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * step;
    const hVar = ((i * 37) % 10) * 0.025;
    const stake = new THREE.Mesh(stakeGeo, mats.woodDark);
    stake.position.set(x, 0.40 + hVar, 0);
    const tip = new THREE.Mesh(tipGeo, mats.woodWarm);
    tip.position.set(x, 0.92 + hVar, 0);
    g.add(stake, tip);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.08), mats.woodWarm);
  rail.position.y = 0.45;
  g.add(rail);
  enableShadows(g);
  return g;
}

function createImperialDais(isRed: boolean, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = isRed ? mats.stoneTerracotta : mats.stoneGranite;
  const trimMat = isRed ? mats.redGold : mats.blackSteel;

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.18, 0.22, 24), stoneMat);
  tier1.position.y = 0.09;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.18, 24), stoneMat);
  tier2.position.y = 0.26;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 8, 28), trimMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.20;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.026, 8, 24), trimMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.35;
  g.add(tier1, tier2, ring1, ring2);

  // Twin side braziers on the dais flanks
  for (const sx of [-1.25, 1.25]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.10, 0.18, 10), mats.bronze);
    bowl.position.set(sx, 0.24, 0);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.20, 8), mats.ironDark);
    stand.position.set(sx, 0.10, 0);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 7), mats.flameOuter);
    fire.position.set(sx, 0.42, 0);
    g.add(bowl, stand, fire);
  }

  enableShadows(g);
  return g;
}

export function createWarCampScene(mats: MaterialLibrary): WarCampSceneController {
  const group = new THREE.Group();
  const flickeringLights: Array<{ light: THREE.PointLight; baseInt: number; phase: number }> = [];
  const flames: Array<{ mesh: THREE.Mesh; baseScaleY: number; phase: number }> = [];
  const campFlags: THREE.Mesh[] = [];
  const emberParticles: Array<{ mesh: THREE.Mesh; origin: THREE.Vector3; speed: number; phase: number }> = [];

  // ── 1. Thick Beveled War-Table Plinth ──
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.0, 17.4), mats.stoneDark);
  plinth.position.y = -0.62;
  plinth.receiveShadow = true;
  group.add(plinth);

  const railGeoH = new THREE.BoxGeometry(16.1, 0.26, 0.42);
  const railGeoV = new THREE.BoxGeometry(0.42, 0.26, 17.4);
  for (const sz of [-8.65, 8.65]) {
    const r = new THREE.Mesh(railGeoH, mats.bronze);
    r.position.set(0, -0.05, sz);
    group.add(r);
  }
  for (const sx of [-7.95, 7.95]) {
    const r = new THREE.Mesh(railGeoV, mats.bronze);
    r.position.set(sx, -0.05, 0);
    group.add(r);
  }
  // Golden corner bosses
  for (const sx of [-7.95, 7.95]) {
    for (const sz of [-8.65, 8.65]) {
      const boss = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.54), mats.redGold);
      boss.position.set(sx, 0.0, sz);
      group.add(boss);
    }
  }

  // ── 2. North & South Sculpted Sandy Battlefield Banks ──
  const bankMat = new THREE.MeshStandardMaterial({
    map: mats.terrain.diffuse,
    bumpMap: mats.terrain.bump,
    bumpScale: 0.05,
    roughnessMap: mats.terrain.roughness,
    roughness: 0.90,
    metalness: 0.02,
  });

  const bankDepth = 8.4 - RIVER_HALF_DEPTH; // ~7.78
  const southBank = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.26, bankDepth), bankMat);
  southBank.position.set(0, -0.13, RIVER_HALF_DEPTH + bankDepth / 2);
  southBank.receiveShadow = true;

  const northBank = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.26, bankDepth), bankMat);
  northBank.position.set(0, -0.13, -(RIVER_HALF_DEPTH + bankDepth / 2));
  northBank.receiveShadow = true;
  group.add(southBank, northBank);

  // Dark sandy riverbed underneath water
  const riverBed = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, RIVER_HALF_DEPTH * 2 + 0.5),
    new THREE.MeshStandardMaterial({ color: 0x3b4840, roughness: 0.96 }),
  );
  riverBed.rotation.x = -Math.PI / 2;
  riverBed.position.y = -0.26;
  riverBed.receiveShadow = true;
  group.add(riverBed);

  // ── 3. Animated GLSL Chu-Han River Shader ──
  const riverUniforms = { uTime: { value: 0 } };
  const riverShaderMat = new THREE.ShaderMaterial({
    vertexShader: RIVER_VERTEX_SHADER,
    fragmentShader: RIVER_FRAGMENT_SHADER,
    uniforms: riverUniforms,
    transparent: true,
    depthWrite: false,
  });
  const riverMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(15.48, RIVER_HALF_DEPTH * 2 + 0.22, 1, 1),
    riverShaderMat,
  );
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.y = -0.095;
  group.add(riverMesh);

  // Invisible full-board click/raycast plane at y = 0
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_HALF_W * 2 + CELL * 1.4, BOARD_HALF_H * 2 + CELL * 1.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = 0;
  group.add(groundPlane);

  // ── 4. Luminous Etched Xiangqi Grid ──
  const grid = buildXiangqiGrid(mats);
  group.add(grid);

  // ── 5. Riverbank Boulders & Reeds ──
  const boulderSpots: Array<[number, number, number]> = [
    [-6.2, -0.78, 0.34], [-5.4, 0.78, 0.28], [5.5, -0.76, 0.36],
    [6.4, 0.80, 0.30], [-6.9, 0.86, 0.42], [6.9, -0.82, 0.40],
  ];
  for (const [bx, bz, s] of boulderSpots) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mats.stoneBoulder);
    rock.scale.set(1.25, 0.65, 0.92);
    rock.position.set(bx, 0.08, bz);
    rock.rotation.set(0.3, bx, 0.2);
    enableShadows(rock);
    group.add(rock);
  }
  const reedGeo = new THREE.CylinderGeometry(0.015, 0.024, 0.56, 5);
  for (const [rx, rz] of [
    [-5.85, -0.68], [-5.65, -0.72], [5.75, 0.70], [5.95, 0.64], [-5.25, 0.68], [5.25, -0.68],
  ] as const) {
    const reed = new THREE.Mesh(reedGeo, mats.reedMat);
    reed.position.set(rx, 0.22, rz);
    reed.rotation.z = (rx > 0 ? -1 : 1) * 0.16;
    group.add(reed);
  }

  // ── 6. Tiered Imperial Command Daises (North & South behind Palaces) ──
  const southDais = createImperialDais(true, mats);
  southDais.position.set(0, 0, 6.65);
  const northDais = createImperialDais(false, mats);
  northDais.position.set(0, 0, -6.65);
  group.add(southDais, northDais);

  // ── 7. Perimeter 3D War-Camp Diorama Props (strictly outside playable grid) ──
  // Watchtowers at outer corners
  const towers: Array<[number, number, boolean]> = [
    [-6.65, 7.05, true],
    [6.65, 7.05, true],
    [-6.65, -7.05, false],
    [6.65, -7.05, false],
  ];
  for (const [tx, tz, isRed] of towers) {
    const tower = createWatchtower(isRed, mats);
    tower.position.set(tx, 0, tz);
    group.add(tower);
  }

  // Pitched military canvas tents along East & West flanks
  const tentSpots: Array<[number, number, boolean, number, number]> = [
    [-6.55, 3.6, true, 0.96, 1.3],
    [6.55, 4.1, true, 0.92, -1.2],
    [-6.45, 2.0, true, 0.78, 1.6],
    [-6.55, -3.7, false, 0.96, 1.2],
    [6.55, -4.0, false, 0.94, -1.4],
    [6.45, -2.1, false, 0.76, -1.6],
  ];
  for (const [x, z, isRed, s, rotY] of tentSpots) {
    const tent = createMilitaryTent(isRed, mats, s);
    tent.position.set(x, 0, z);
    tent.rotation.y = rotY;
    group.add(tent);
  }

  // Timber palisade walls guarding camp flanks
  const palisadeConfigs: Array<[number, number, number, number]> = [
    [-3.85, 7.55, 3.2, 0],
    [3.85, 7.55, 3.2, 0],
    [-3.85, -7.55, 3.2, 0],
    [3.85, -7.55, 3.2, 0],
  ];
  for (const [px, pz, len, ry] of palisadeConfigs) {
    const seg = createPalisadeSegment(len, mats);
    seg.position.set(px, 0, pz);
    seg.rotation.y = ry;
    group.add(seg);
  }

  // Stylized pine trees outside the arena
  const pineSpots: Array<[number, number, number]> = [
    [-6.7, 5.4, 1.05], [6.7, 5.4, 0.92], [-6.8, -5.4, 0.98], [6.8, -5.4, 1.08],
    [-5.65, 6.9, 0.75], [5.65, 6.9, 0.78], [-5.65, -6.9, 0.80], [5.65, -6.9, 0.72],
    [6.85, 2.2, 0.84], [-6.85, -2.1, 0.86],
  ];
  for (const [x, z, s] of pineSpots) {
    const tree = createPineTree(mats, s);
    tree.position.set(x, 0, z);
    group.add(tree);
  }

  // Supply crates near tents
  const crateGeo = new THREE.BoxGeometry(0.38, 0.30, 0.38);
  for (const [cx, cz] of [
    [6.0, 2.85], [6.32, 2.65], [-5.95, -2.85], [-6.25, -2.55],
  ] as const) {
    const crate = new THREE.Mesh(crateGeo, mats.woodWarm);
    crate.position.set(cx, 0.15, cz);
    crate.rotation.y = cx * 0.4;
    enableShadows(crate);
    group.add(crate);
  }

  // Tall fluttering army camp banners
  const redBannerMat = new THREE.MeshStandardMaterial({
    map: mats.getBannerTexture(true, '漢'),
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const blueBannerMat = new THREE.MeshStandardMaterial({
    map: mats.getBannerTexture(false, '楚'),
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const flagPoles: Array<[number, number, boolean]> = [
    [-2.4, 6.85, true], [2.4, 6.85, true],
    [-2.4, -6.85, false], [2.4, -6.85, false],
  ];
  for (const [fx, fz, isRed] of flagPoles) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 2.25, 8), mats.woodDark);
    pole.position.set(fx, 1.12, fz);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), isRed ? mats.redGold : mats.blackSteel);
    fin.position.set(fx, 2.26, fz);
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 1.05, 6, 8),
      isRed ? redBannerMat : blueBannerMat,
    );
    cloth.position.set(fx + 0.28, 1.72, fz);
    cloth.userData.basePositions = new Float32Array(
      (cloth.geometry.attributes.position as THREE.BufferAttribute).array,
    );
    campFlags.push(cloth);
    enableShadows(pole);
    group.add(pole, fin, cloth);
  }

  // 4 Flickering 3D Campfires + Warm PointLights + Rising Embers
  const fireSpots: Array<[number, number, number]> = [
    [-5.85, 5.25, 0],
    [5.85, 5.25, 1.7],
    [-5.85, -5.25, 3.1],
    [5.85, -5.25, 4.4],
  ];
  const emberGeo = new THREE.SphereGeometry(0.032, 5, 5);
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xffd060 });

  for (const [fx, fz, phase] of fireSpots) {
    // Stone ring
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.stoneDark);
      st.position.set(fx + Math.cos(a) * 0.24, 0.05, fz + Math.sin(a) * 0.24);
      group.add(st);
    }
    // Crossed logs
    for (const rot of [0.3, -0.8]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.36, 6), mats.woodDark);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = rot;
      log.position.set(fx, 0.07, fz);
      group.add(log);
    }
    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), mats.flameOuter);
    outerFlame.position.set(fx, 0.24, fz);
    const coreFlame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), mats.flameCore);
    coreFlame.position.set(fx, 0.19, fz);
    flames.push({ mesh: outerFlame, baseScaleY: 1, phase });
    flames.push({ mesh: coreFlame, baseScaleY: 1, phase: phase + 0.8 });
    group.add(outerFlame, coreFlame);

    const light = new THREE.PointLight(0xff8c3a, 2.2, 5.2, 1.8);
    light.position.set(fx, 0.65, fz);
    flickeringLights.push({ light, baseInt: 2.2, phase });
    group.add(light);

    for (let e = 0; e < 3; e++) {
      const em = new THREE.Mesh(emberGeo, emberMat);
      const origin = new THREE.Vector3(fx, 0.35, fz);
      em.position.copy(origin);
      emberParticles.push({ mesh: em, origin, speed: 0.45 + e * 0.14, phase: phase + e * 2.1 });
      group.add(em);
    }
  }

  // ── 8. Interactive Tactical Overlays Group ──
  const overlayGroup = new THREE.Group();
  group.add(overlayGroup);

  const selectionGroup = new THREE.Group();
  const selRing1 = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
  );
  selRing1.rotation.x = -Math.PI / 2;
  const selRing2 = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.62, 12),
    new THREE.MeshBasicMaterial({ color: 0xffb703, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  selRing2.rotation.x = -Math.PI / 2;
  selectionGroup.add(selRing1, selRing2);
  selectionGroup.position.y = 0.032;
  selectionGroup.visible = false;
  overlayGroup.add(selectionGroup);

  const checkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.64, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2a2a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  checkRing.rotation.x = -Math.PI / 2;
  checkRing.position.y = 0.038;
  checkRing.visible = false;
  overlayGroup.add(checkRing);

  const lastMoveMat = new THREE.MeshBasicMaterial({
    color: 0xf4c95d,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.58,
  });
  const lastMoveFrom = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24), lastMoveMat);
  lastMoveFrom.rotation.x = -Math.PI / 2;
  lastMoveFrom.position.y = 0.025;
  lastMoveFrom.visible = false;
  const lastMoveTo = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.52, 24), lastMoveMat);
  lastMoveTo.rotation.x = -Math.PI / 2;
  lastMoveTo.position.y = 0.026;
  lastMoveTo.visible = false;
  overlayGroup.add(lastMoveFrom, lastMoveTo);

  const legalMovesGroup = new THREE.Group();
  overlayGroup.add(legalMovesGroup);
  const legalMoveGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.05, 16);
  const legalMoveMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.86,
  });
  const captureRingGeo = new THREE.RingGeometry(0.42, 0.54, 24);
  const captureRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });

  let hintArrowGroup: THREE.Group | null = null;
  const hintMat = new THREE.MeshStandardMaterial({
    color: 0xffd54a,
    emissive: 0xc97b08,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.72,
  });

  function clearGroup(target: THREE.Group): void {
    while (target.children.length > 0) {
      const child = target.children.pop()!;
      if (child instanceof THREE.Mesh && child.geometry !== legalMoveGeo && child.geometry !== captureRingGeo) {
        child.geometry.dispose();
      }
    }
  }

  return {
    group,
    groundPlane,
    update(elapsedSec: number) {
      riverUniforms.uTime.value = elapsedSec;

      for (const fl of flickeringLights) {
        fl.light.intensity =
          fl.baseInt + Math.sin(elapsedSec * 9.5 + fl.phase) * 0.45 + Math.cos(elapsedSec * 15.2 + fl.phase) * 0.22;
      }
      for (const fm of flames) {
        const pulse = 0.86 + Math.sin(elapsedSec * 12.0 + fm.phase) * 0.22;
        fm.mesh.scale.set(1 + (1 - pulse) * 0.25, fm.baseScaleY * pulse, 1 + (1 - pulse) * 0.25);
      }
      for (const em of emberParticles) {
        const cyc = (elapsedSec * em.speed + em.phase) % 1.0;
        em.mesh.position.set(
          em.origin.x + Math.sin(elapsedSec * 3.1 + em.phase) * 0.14,
          em.origin.y + cyc * 1.15,
          em.origin.z + Math.cos(elapsedSec * 2.6 + em.phase) * 0.14,
        );
        em.mesh.scale.setScalar(Math.max(0.1, 1 - cyc));
      }

      // Vertex-waved fluttering camp flags
      for (let f = 0; f < campFlags.length; f++) {
        const flag = campFlags[f]!;
        const pos = flag.geometry.attributes.position as THREE.BufferAttribute;
        const base = flag.userData.basePositions as Float32Array;
        for (let i = 0; i < pos.count; i++) {
          const bx = base[i * 3]!;
          const by = base[i * 3 + 1]!;
          // Attached edge at local x = -0.275
          const distFromPole = Math.max(0, (bx + 0.275) / 0.55);
          const wave = Math.sin(elapsedSec * 4.4 - distFromPole * 4.2 + f * 1.3 + by * 1.5) * 0.085 * distFromPole;
          pos.setZ(i, wave);
        }
        pos.needsUpdate = true;
      }

      if (selectionGroup.visible) {
        selRing2.rotation.z = elapsedSec * 1.2;
        const s = 1 + Math.sin(elapsedSec * 5.0) * 0.045;
        selRing1.scale.set(s, s, 1);
      }
      if (checkRing.visible) {
        const cs = 1 + Math.sin(elapsedSec * 7.5) * 0.11;
        checkRing.scale.set(cs, cs, 1);
      }
      if (hintArrowGroup) {
        hintArrowGroup.position.y = Math.sin(elapsedSec * 3.6) * 0.08;
      }
      for (const child of legalMovesGroup.children) {
        if (child.userData.isCapture) {
          child.rotation.z = elapsedSec * 1.6;
        } else {
          child.position.y = 0.055 + Math.sin(elapsedSec * 4.2 + child.position.x) * 0.025;
        }
      }
    },
    setHighlights(input: HighlightInput) {
      if (input.selected) {
        const p = boardToWorld(input.selected[0], input.selected[1]);
        selectionGroup.position.set(p.x, 0.032, p.z);
        selectionGroup.visible = true;
      } else {
        selectionGroup.visible = false;
      }

      if (input.lastMove) {
        const pf = boardToWorld(input.lastMove.from[0], input.lastMove.from[1]);
        const pt = boardToWorld(input.lastMove.to[0], input.lastMove.to[1]);
        lastMoveFrom.position.set(pf.x, 0.025, pf.z);
        lastMoveTo.position.set(pt.x, 0.026, pt.z);
        lastMoveFrom.visible = true;
        lastMoveTo.visible = true;
      } else {
        lastMoveFrom.visible = false;
        lastMoveTo.visible = false;
      }

      if (input.checkedKing) {
        const pk = boardToWorld(input.checkedKing[0], input.checkedKing[1]);
        checkRing.position.set(pk.x, 0.038, pk.z);
        checkRing.visible = true;
      } else {
        checkRing.visible = false;
      }

      clearGroup(legalMovesGroup);
      for (const mv of input.legalMoves) {
        const pm = boardToWorld(mv.row, mv.col);
        if (mv.isCapture) {
          const ring = new THREE.Mesh(captureRingGeo, captureRingMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pm.x, 0.036, pm.z);
          ring.userData.isCapture = true;
          legalMovesGroup.add(ring);
        } else {
          const dot = new THREE.Mesh(legalMoveGeo, legalMoveMat);
          dot.position.set(pm.x, 0.055, pm.z);
          legalMovesGroup.add(dot);
        }
      }

      if (hintArrowGroup) {
        hintArrowGroup.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
        overlayGroup.remove(hintArrowGroup);
        hintArrowGroup = null;
      }

      if (input.hintArrow) {
        const pFrom = boardToWorld(input.hintArrow.from[0], input.hintArrow.from[1], 0.45);
        const pTo = boardToWorld(input.hintArrow.to[0], input.hintArrow.to[1], 0.55);
        const dist = pFrom.distanceTo(pTo);
        const mid = pFrom.clone().lerp(pTo, 0.5);
        mid.y = 1.15 + Math.min(1.6, dist * 0.25);

        const curve = new THREE.QuadraticBezierCurve3(pFrom, mid, pTo);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.085, 8, false), hintMat);
        tube.castShadow = true;

        const tangent = curve.getTangent(0.98).normalize();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 10), hintMat);
        cone.position.copy(pTo);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);

        const startRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), hintMat);
        startRing.rotation.x = Math.PI / 2;
        startRing.position.set(pFrom.x, 0.08, pFrom.z);

        hintArrowGroup = new THREE.Group();
        hintArrowGroup.add(tube, cone, startRing);
        overlayGroup.add(hintArrowGroup);
      }
    },
    dispose() {
      clearGroup(legalMovesGroup);
      if (hintArrowGroup) {
        hintArrowGroup.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
      }
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      riverShaderMat.dispose();
      bankMat.dispose();
      redBannerMat.dispose();
      blueBannerMat.dispose();
      lastMoveMat.dispose();
      legalMoveMat.dispose();
      captureRingMat.dispose();
      hintMat.dispose();
    },
  };
}
