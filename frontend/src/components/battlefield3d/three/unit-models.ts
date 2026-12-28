import * as THREE from 'three';
import type { UnitSkillKind } from '../types';
import type { MaterialLibrary } from './materials';
import { getUnitModelKey, tryLoadCustomGlb } from './model-registry';

export interface ArticulatedParts {
  body?: THREE.Object3D;
  head?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  weapon?: THREE.Object3D;
  mount?: THREE.Object3D;
  barrel?: THREE.Object3D;
  parasol?: THREE.Object3D;
  torchFlame?: THREE.Object3D;
  wheels: THREE.Object3D[];
  banners: THREE.Mesh[];
  twins: Array<{
    group: THREE.Object3D;
    rightArm: THREE.Object3D;
  }>;
  trunk?: THREE.Object3D;
}

export interface UnitRig3D {
  root: THREE.Group;
  visual: THREE.Group;
  pedestal: THREE.Group;
  plaqueGroup: THREE.Group;
  plaqueMat: THREE.MeshStandardMaterial;
  hitCollider: THREE.Mesh;
  parts: ArticulatedParts;
  pieceCode: number;
  isRed: boolean;
  skill: UnitSkillKind;
  restVisualPos: THREE.Vector3;
  dispose: () => void;
}

interface FactionPalette {
  lacquer: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  darkArmor: THREE.MeshStandardMaterial;
  plume: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  horseCoat: THREE.MeshStandardMaterial;
  pedestalTop: THREE.MeshStandardMaterial;
  pedestalRim: THREE.MeshStandardMaterial;
  bannerTex: THREE.CanvasTexture;
}

function unitTypeFromCode(pieceCode: number): UnitSkillKind {
  const t = pieceCode <= 7 ? pieceCode : pieceCode - 7;
  switch (t) {
    case 1: return 'king';
    case 2: return 'advisor';
    case 3: return 'elephant';
    case 4: return 'horse';
    case 5: return 'chariot';
    case 6: return 'cannon';
    default: return 'soldier';
  }
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createSpokedWheel(
  radius: number,
  thickness: number,
  mats: MaterialLibrary,
  pal: FactionPalette,
): THREE.Group {
  const g = new THREE.Group();
  // Outer rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, thickness * 0.48, 8, 22),
    mats.woodDark,
  );
  rim.rotation.y = Math.PI / 2;
  g.add(rim);

  // Metal tire band
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(radius + thickness * 0.14, thickness * 0.18, 6, 22),
    pal.trim,
  );
  tire.rotation.y = Math.PI / 2;
  g.add(tire);

  // Hub
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.26, thickness * 1.65, 10),
    pal.trim,
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.16, thickness * 0.9, 8),
    pal.gold,
  );
  cap.rotation.z = -Math.PI / 2;
  cap.position.x = thickness * 1.1;
  g.add(cap);

  // 8 spokes
  const spokeGeo = new THREE.CylinderGeometry(thickness * 0.16, thickness * 0.16, radius * 1.9, 6);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, mats.woodWarm);
    spoke.rotation.x = (i * Math.PI) / 4;
    g.add(spoke);
  }

  return g;
}

function createWarriorTorso(
  scale: number,
  mats: MaterialLibrary,
  pal: FactionPalette,
): { group: THREE.Group; head: THREE.Group; rightArm: THREE.Group; leftArm: THREE.Group } {
  const group = new THREE.Group();

  // Boots / stance legs
  const legGeo = new THREE.CylinderGeometry(0.055 * scale, 0.048 * scale, 0.28 * scale, 8);
  const legL = new THREE.Mesh(legGeo, pal.darkArmor);
  legL.position.set(-0.075 * scale, 0.14 * scale, 0);
  const legR = new THREE.Mesh(legGeo, pal.darkArmor);
  legR.position.set(0.075 * scale, 0.14 * scale, 0);
  group.add(legL, legR);

  // Flared lamellar battle skirt
  const skirtPoints = [
    new THREE.Vector2(0.18 * scale, 0.16 * scale),
    new THREE.Vector2(0.155 * scale, 0.30 * scale),
    new THREE.Vector2(0.12 * scale, 0.42 * scale),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPoints, 12), pal.cloth);
  group.add(skirt);

  // Gold belt sash
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132 * scale, 0.138 * scale, 0.06 * scale, 12),
    pal.trim,
  );
  belt.position.y = 0.42 * scale;
  group.add(belt);

  // Armor chest cuirass
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155 * scale, 0.128 * scale, 0.26 * scale, 10),
    pal.lacquer,
  );
  chest.position.y = 0.56 * scale;
  chest.scale.z = 0.78;
  group.add(chest);

  // Center chest medallion
  const mirror = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055 * scale, 0.055 * scale, 0.025 * scale, 12),
    pal.gold,
  );
  mirror.rotation.x = Math.PI / 2;
  mirror.position.set(0, 0.58 * scale, 0.118 * scale);
  group.add(mirror);

  // Layered shoulder pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.092 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const pL = new THREE.Mesh(pauldronGeo, pal.trim);
  pL.position.set(-0.175 * scale, 0.66 * scale, 0);
  pL.rotation.z = 0.38;
  const pR = new THREE.Mesh(pauldronGeo, pal.trim);
  pR.position.set(0.175 * scale, 0.66 * scale, 0);
  pR.rotation.z = -0.38;
  group.add(pL, pR);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.74 * scale, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105 * scale, 12, 10), mats.skin);
  skull.position.y = 0.06 * scale;
  head.add(skull);

  // Neck guard
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095 * scale, 0.125 * scale, 0.06 * scale, 10),
    pal.darkArmor,
  );
  collar.position.y = -0.02 * scale;
  head.add(collar);
  group.add(head);

  // Articulated Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.18 * scale, 0.64 * scale, 0);
  const lUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044 * scale, 0.038 * scale, 0.24 * scale, 8),
    pal.lacquer,
  );
  lUpper.position.set(0, -0.1 * scale, 0.04 * scale);
  lUpper.rotation.x = -0.4;
  leftArm.add(lUpper);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.04 * scale, 8, 8), mats.skin);
  lHand.position.set(0, -0.19 * scale, 0.09 * scale);
  leftArm.add(lHand);
  group.add(leftArm);

  // Articulated Right Arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.18 * scale, 0.64 * scale, 0);
  const rUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044 * scale, 0.038 * scale, 0.24 * scale, 8),
    pal.lacquer,
  );
  rUpper.position.set(0, -0.09 * scale, 0.06 * scale);
  rUpper.rotation.x = -0.65;
  rightArm.add(rUpper);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.04 * scale, 8, 8), mats.skin);
  rHand.position.set(0, -0.16 * scale, 0.14 * scale);
  rightArm.add(rHand);
  group.add(rightArm);

  return { group, head, rightArm, leftArm };
}

function createKingModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();

  const w = createWarriorTorso(1.12, mats, pal);
  parts.body = w.group;
  parts.head = w.head;
  parts.rightArm = w.rightArm;
  parts.leftArm = w.leftArm;
  g.add(w.group);

  // Flowing imperial cape
  const capeGeo = new THREE.CylinderGeometry(0.14, 0.29, 0.72, 10, 1, true, Math.PI * 0.65, Math.PI * 0.7);
  const cape = new THREE.Mesh(capeGeo, pal.cloth);
  cape.position.set(0, 0.44, -0.09);
  cape.rotation.x = 0.24;
  g.add(cape);

  // Imperial Dragon Crown Helmet
  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    pal.gold,
  );
  helm.position.y = 0.11;
  w.head.add(helm);

  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 18), pal.trim);
  crownBand.rotation.x = Math.PI / 2;
  crownBand.position.y = 0.095;
  w.head.add(crownBand);

  const crownTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.11, 8), pal.gold);
  crownTop.position.y = 0.22;
  w.head.add(crownTop);

  // Twin curved pheasant plumes
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, 0.24, 0),
      new THREE.Vector3(side * 0.16, 0.40, -0.09),
      new THREE.Vector3(side * 0.26, 0.34, -0.26),
    ]);
    const plume = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 6, false), pal.plume);
    w.head.add(plume);
  }

  // Beard / goatee for dignified emperor silhouette
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 8), mats.horseMane);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.04, 0.10);
  w.head.add(beard);

  // Gilded Han Jian command sword in right hand
  const sword = new THREE.Group();
  sword.position.set(0, -0.17, 0.16);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 6), pal.gold);
  hilt.rotation.x = 0.45;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.025, 0.03), pal.gold);
  guard.position.set(0, 0.06, 0.035);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.48, 0.012), mats.ironBlade);
  blade.position.set(0, 0.29, 0.13);
  blade.rotation.x = 0.42;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 4), mats.ironBlade);
  tip.position.set(0, 0.54, 0.24);
  tip.rotation.x = 0.42;
  tip.rotation.y = Math.PI / 4;
  sword.add(hilt, guard, blade, tip);
  w.rightArm.add(sword);
  parts.weapon = sword;

  // Ornate Tiered Golden Imperial Parasol Canopy behind King
  const parasol = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.38, 8), pal.gold);
  pole.position.set(-0.08, 0.69, -0.20);
  parasol.add(pole);

  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(-0.02, 1.36, -0.08);
  const lowerCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.18, 12), pal.cloth);
  const upperCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.14, 12), pal.gold);
  upperCanopy.position.y = 0.11;
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 6, 16), pal.gold);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = -0.08;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), pal.gold);
  finial.position.y = 0.20;
  canopyGroup.add(lowerCanopy, upperCanopy, goldTrim, finial);

  // Hanging golden fringe beads
  const beadGeo = new THREE.CylinderGeometry(0.01, 0.016, 0.08, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, pal.gold);
    bead.position.set(Math.cos(a) * 0.40, -0.13, Math.sin(a) * 0.40);
    canopyGroup.add(bead);
  }
  parasol.add(canopyGroup);
  parts.parasol = parasol;
  g.add(parasol);

  return g;
}

function createAdvisorModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();
  const w = createWarriorTorso(0.98, mats, pal);
  parts.body = w.group;
  parts.head = w.head;
  parts.rightArm = w.rightArm;
  parts.leftArm = w.leftArm;
  g.add(w.group);

  // Royal Guard Winged Helmet / Cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.125, 0.11, 10),
    pal.darkArmor,
  );
  cap.position.y = 0.12;
  w.head.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.025, 0.05), pal.gold);
  brim.position.set(0, 0.10, -0.04);
  w.head.add(brim);
  const topKnot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pal.plume);
  topKnot.position.y = 0.21;
  w.head.add(topKnot);

  // Embossed round buckler shield on left arm
  const shield = new THREE.Group();
  shield.position.set(-0.08, -0.12, 0.14);
  shield.rotation.y = -0.5;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.04, 16), pal.lacquer);
  disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.02, 6, 16), pal.trim);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), pal.gold);
  boss.scale.z = 0.65;
  boss.position.z = 0.025;
  shield.add(disc, rim, boss);
  w.leftArm.add(shield);

  // Sculpted curved Chinese Dao broadsword in right arm
  const dao = new THREE.Group();
  dao.position.set(0, -0.16, 0.14);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 6), mats.woodDark);
  hilt.rotation.x = 0.55;
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10), pal.gold);
  guard.position.set(0, 0.06, 0.04);
  guard.rotation.x = 0.55;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.03, 0.22, 0.085, 0.44);
  bladeShape.lineTo(0.01, 0.47);
  bladeShape.quadraticCurveTo(-0.02, 0.26, -0.02, 0);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  const blade = new THREE.Mesh(bladeGeo, mats.ironBlade);
  blade.position.set(0, 0.07, 0.04);
  blade.rotation.x = 0.35;
  blade.rotation.y = Math.PI / 2;

  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), pal.plume);
  tassel.position.set(0, -0.09, -0.04);
  tassel.rotation.x = Math.PI;
  dao.add(hilt, guard, blade, tassel);
  w.rightArm.add(dao);
  parts.weapon = dao;

  return g;
}

function createElephantModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();
  const mount = new THREE.Group();
  parts.mount = mount;
  g.add(mount);

  // Pillar legs (4)
  const legGeo = new THREE.CylinderGeometry(0.085, 0.072, 0.32, 10);
  const legCoords: Array<[number, number, number]> = [
    [-0.17, 0.16, 0.17],
    [0.17, 0.16, 0.17],
    [-0.17, 0.16, -0.17],
    [0.17, 0.16, -0.17],
  ];
  for (const [lx, ly, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, mats.elephantHide);
    leg.position.set(lx, ly, lz);
    mount.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.05, 10), pal.trim);
    hoof.position.set(lx, 0.03, lz);
    mount.add(hoof);
  }

  // Barrel body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mats.elephantHide);
  body.scale.set(0.95, 0.88, 1.18);
  body.position.set(0, 0.42, -0.02);
  mount.add(body);

  // Embroidered faction caparison blanket
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.24, 0.44),
    pal.cloth,
  );
  blanket.position.set(0, 0.47, -0.02);
  mount.add(blanket);
  const blanketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.045, 0.46), pal.gold);
  blanketTrim.position.set(0, 0.35, -0.02);
  mount.add(blanketTrim);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), mats.elephantHide);
  head.position.set(0, 0.56, 0.29);
  mount.add(head);

  // Forehead armor plate
  const browPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.05), pal.gold);
  browPlate.position.set(0, 0.61, 0.46);
  browPlate.rotation.x = -0.25;
  mount.add(browPlate);

  // Flared ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.035, 12), mats.elephantEars);
    ear.position.set(side * 0.20, 0.56, 0.22);
    ear.rotation.z = Math.PI / 2;
    ear.rotation.y = side * -0.52;
    mount.add(ear);
  }

  // Curved articulated trunk
  const trunkGroup = new THREE.Group();
  trunkGroup.position.set(0, 0.49, 0.43);
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.14, 0.13),
    new THREE.Vector3(0, -0.32, 0.10),
    new THREE.Vector3(0, -0.26, 0.22),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.055, 8, false), mats.elephantHide);
  trunkGroup.add(trunk);
  parts.trunk = trunkGroup;
  mount.add(trunkGroup);

  // Curved ivory tusks with gold bands
  for (const side of [-1, 1]) {
    const tuskCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.46, 0.41),
      new THREE.Vector3(side * 0.14, 0.43, 0.56),
      new THREE.Vector3(side * 0.12, 0.55, 0.66),
    ]);
    const tusk = new THREE.Mesh(new THREE.TubeGeometry(tuskCurve, 10, 0.026, 8, false), mats.ivory);
    mount.add(tusk);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 10), pal.gold);
    band.position.set(side * 0.135, 0.44, 0.52);
    band.rotation.y = 0.2;
    mount.add(band);
  }

  // Battle howdah turret on back
  const howdah = new THREE.Group();
  howdah.position.set(0, 0.66, -0.05);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.38), mats.woodWarm);
  howdah.add(deck);
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.045), pal.lacquer);
  railFront.position.set(0, 0.11, 0.17);
  const railBack = railFront.clone();
  railBack.position.z = -0.17;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.34), pal.lacquer);
  railL.position.set(-0.19, 0.11, 0);
  const railR = railL.clone();
  railR.position.x = 0.19;
  const cornerGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6);
  for (const sx of [-0.19, 0.19]) {
    for (const sz of [-0.17, 0.17]) {
      const post = new THREE.Mesh(cornerGeo, pal.gold);
      post.position.set(sx, 0.14, sz);
      howdah.add(post);
    }
  }
  howdah.add(railFront, railBack, railL, railR);

  // Rider bust inside howdah
  const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.22, 8), pal.lacquer);
  rider.position.set(0, 0.16, 0.02);
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mats.skin);
  rHead.position.set(0, 0.31, 0.02);
  const rHelm = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.09, 8), pal.gold);
  rHelm.position.set(0, 0.38, 0.02);
  howdah.add(rider, rHead, rHelm);

  // Pennant flag on howdah
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), mats.woodDark);
  pole.position.set(-0.18, 0.44, -0.15);
  howdah.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.14, 4, 2),
    pal.plume,
  );
  flag.material = new THREE.MeshStandardMaterial({
    color: pal.plume.color,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  flag.position.set(-0.06, 0.62, -0.15);
  parts.banners.push(flag);
  howdah.add(flag);

  mount.add(howdah);
  parts.body = howdah;

  return g;
}

function createHorseModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();
  const mount = new THREE.Group();
  parts.mount = mount;
  g.add(mount);

  // Prancing armored warhorse torso
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.48, 12), pal.horseCoat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.40, 0);
  mount.add(body);
  const chestSphere = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), pal.horseCoat);
  chestSphere.position.set(0, 0.41, 0.22);
  const rumpSphere = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), pal.horseCoat);
  rumpSphere.position.set(0, 0.40, -0.22);
  mount.add(chestSphere, rumpSphere);

  // Armored barding blanket
  const barding = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.34), pal.lacquer);
  barding.position.set(0, 0.41, 0);
  mount.add(barding);
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.36), pal.gold);
  bTrim.position.set(0, 0.32, 0);
  mount.add(bTrim);

  // 4 legs in dynamic stride
  const legGeo = new THREE.CylinderGeometry(0.042, 0.032, 0.32, 8);
  const legs = [
    { x: -0.10, y: 0.20, z: 0.20, rx: -0.28 },
    { x: 0.10, y: 0.22, z: 0.23, rx: -0.58 },
    { x: -0.10, y: 0.18, z: -0.20, rx: 0.18 },
    { x: 0.10, y: 0.18, z: -0.20, rx: 0.30 },
  ];
  for (const l of legs) {
    const leg = new THREE.Mesh(legGeo, pal.horseCoat);
    leg.position.set(l.x, l.y, l.z);
    leg.rotation.x = l.rx;
    mount.add(leg);
  }

  // Arched neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.30, 10), pal.horseCoat);
  neck.position.set(0, 0.56, 0.28);
  neck.rotation.x = 0.42;
  mount.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.25), pal.horseCoat);
  head.position.set(0, 0.67, 0.40);
  head.rotation.x = 0.32;
  mount.add(head);

  // Metallic chamfron armor plate on snout
  const chamfron = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.025, 0.21), pal.trim);
  chamfron.position.set(0, 0.72, 0.41);
  chamfron.rotation.x = 0.32;
  mount.add(chamfron);

  // Mane & flowing tail
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.08), mats.horseMane);
  mane.position.set(0, 0.60, 0.22);
  mane.rotation.x = 0.42;
  mount.add(mane);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 7), mats.horseMane);
  tail.position.set(0, 0.34, -0.37);
  tail.rotation.x = 0.62;
  mount.add(tail);

  // Mounted lancer knight
  const rider = createWarriorTorso(0.72, mats, pal);
  rider.group.position.set(0, 0.46, -0.02);
  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.12, 10), pal.trim);
  helm.position.y = 0.14;
  rider.head.add(helm);
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), pal.plume);
  plume.position.set(0, 0.22, -0.04);
  plume.rotation.x = -0.5;
  rider.head.add(plume);

  // Long angled cavalry spear with fluttering pennant
  const lance = new THREE.Group();
  lance.position.set(0.02, -0.10, 0.10);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 1.32, 6), mats.woodDark);
  shaft.rotation.x = Math.PI / 2 - 0.18;
  shaft.position.set(0, 0.06, 0.30);
  const spearHead = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.22, 6), mats.ironBlade);
  spearHead.rotation.x = Math.PI / 2 - 0.18;
  spearHead.position.set(0, 0.19, 1.00);
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.10, 3, 2),
    new THREE.MeshStandardMaterial({ color: pal.plume.color, side: THREE.DoubleSide, roughness: 0.7 }),
  );
  pennant.position.set(0.0, 0.12, 0.78);
  pennant.rotation.y = Math.PI / 2;
  parts.banners.push(pennant);
  lance.add(shaft, spearHead, pennant);
  rider.rightArm.add(lance);

  parts.body = rider.group;
  parts.rightArm = rider.rightArm;
  parts.weapon = lance;
  mount.add(rider.group);

  return g;
}

function createChariotModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();

  // Heavy chassis deck
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.62), mats.woodDark);
  chassis.position.set(0, 0.26, 0);
  g.add(chassis);

  // Armored lacquered war cabin walls
  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.06), pal.lacquer);
  wallFront.position.set(0, 0.44, 0.28);
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.56), pal.lacquer);
  wallL.position.set(-0.22, 0.42, 0);
  const wallR = wallL.clone();
  wallR.position.x = 0.22;
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.055, 0.07), pal.gold);
  trimFront.position.set(0, 0.60, 0.28);
  g.add(wallFront, wallL, wallR, trimFront);

  // Front bronze ramming blades
  for (const sx of [-0.14, 0, 0.14]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 5), pal.trim);
    spike.rotation.x = Math.PI / 2;
    spike.position.set(sx, 0.28, 0.39);
    g.add(spike);
  }

  // Axle + twin large rotating 8-spoke wheels
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.80, 8), pal.trim);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.26, -0.02);
  g.add(axle);

  const wL = createSpokedWheel(0.26, 0.05, mats, pal);
  wL.position.set(-0.34, 0.26, -0.02);
  const wR = createSpokedWheel(0.26, 0.05, mats, pal);
  wR.position.set(0.34, 0.26, -0.02);
  wR.rotation.y = Math.PI;
  parts.wheels.push(wL, wR);
  g.add(wL, wR);

  // Charioteer standing inside
  const crew = createWarriorTorso(0.76, mats, pal);
  crew.group.position.set(0, 0.30, 0.04);
  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.11, 8), pal.trim);
  helm.position.y = 0.13;
  crew.head.add(helm);
  parts.body = crew.group;
  g.add(crew.group);

  // Twin tall vertical war banners at rear corners
  const bannerMat = new THREE.MeshStandardMaterial({
    map: pal.bannerTex,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.05,
  });
  for (const sx of [-0.21, 0.21]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 1.05, 6), mats.woodDark);
    pole.position.set(sx, 0.80, -0.24);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 6), pal.gold);
    finial.position.set(sx, 1.34, -0.24);
    g.add(pole, finial);

    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.50, 4, 6), bannerMat);
    cloth.position.set(sx + (sx > 0 ? 0.11 : -0.11), 1.06, -0.24);
    parts.banners.push(cloth);
    g.add(cloth);
  }

  return g;
}

function createCannonModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();

  // Heavy iron-strapped wooden siege carriage
  const carriage = new THREE.Group();
  const baseBeamL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.62), mats.woodDark);
  baseBeamL.position.set(-0.14, 0.22, -0.02);
  const baseBeamR = baseBeamL.clone();
  baseBeamR.position.x = 0.14;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.34), mats.woodWarm);
  cross.position.set(0, 0.20, 0.06);
  carriage.add(baseBeamL, baseBeamR, cross);

  // Rotating spoked wheels
  const wL = createSpokedWheel(0.21, 0.048, mats, pal);
  wL.position.set(-0.27, 0.21, 0.08);
  const wR = createSpokedWheel(0.21, 0.048, mats, pal);
  wR.position.set(0.27, 0.21, 0.08);
  wR.rotation.y = Math.PI;
  parts.wheels.push(wL, wR);
  carriage.add(wL, wR);

  // Stacked pyramid of 3 iron cannonballs
  const ballGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const b1 = new THREE.Mesh(ballGeo, mats.ironDark);
  b1.position.set(-0.20, 0.08, -0.24);
  const b2 = new THREE.Mesh(ballGeo, mats.ironDark);
  b2.position.set(-0.09, 0.08, -0.24);
  const b3 = new THREE.Mesh(ballGeo, mats.ironDark);
  b3.position.set(-0.145, 0.16, -0.24);
  carriage.add(b1, b2, b3);
  g.add(carriage);

  // Flared lathed dark-bronze siege barrel (pivots for recoil!)
  const barrelPivot = new THREE.Group();
  barrelPivot.position.set(0, 0.36, 0.06);
  const barrelProfile = [
    new THREE.Vector2(0.0, -0.28),
    new THREE.Vector2(0.09, -0.28),
    new THREE.Vector2(0.115, -0.20),
    new THREE.Vector2(0.105, -0.02),
    new THREE.Vector2(0.088, 0.22),
    new THREE.Vector2(0.11, 0.38),
    new THREE.Vector2(0.095, 0.42),
    new THREE.Vector2(0.055, 0.42),
    new THREE.Vector2(0.055, 0.30),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelProfile, 18);
  barrelGeo.rotateX(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeo, mats.ironDark);
  barrelPivot.add(barrelMesh);

  // Brass reinforcement rings
  for (const [rz, rr] of [
    [-0.18, 0.118],
    [0.02, 0.104],
    [0.24, 0.094],
    [0.37, 0.112],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.016, 6, 18), pal.gold);
    ring.position.z = rz;
    barrelPivot.add(ring);
  }
  const breechKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), pal.gold);
  breechKnob.position.z = -0.31;
  barrelPivot.add(breechKnob);
  barrelPivot.rotation.x = -0.18;
  parts.barrel = barrelPivot;
  g.add(barrelPivot);

  // Armored artillery gunner beside carriage holding lit torch
  const gunner = createWarriorTorso(0.68, mats, pal);
  gunner.group.position.set(0.24, 0.03, -0.20);
  const gHelm = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.085, 10), pal.darkArmor);
  gHelm.position.y = 0.13;
  gunner.head.add(gHelm);
  const torchStick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 6), mats.woodDark);
  torchStick.position.set(0, -0.08, 0.15);
  torchStick.rotation.x = -0.35;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 7), mats.flameOuter);
  flame.position.set(0, 0.07, 0.19);
  parts.torchFlame = flame;
  gunner.rightArm.add(torchStick, flame);
  g.add(gunner.group);

  return g;
}

function createSoldierModel(mats: MaterialLibrary, pal: FactionPalette, parts: ArticulatedParts): THREE.Group {
  const g = new THREE.Group();

  // Single armored vanguard warrior gripping tall Ji halberd (戟)
  const w = createWarriorTorso(0.92, mats, pal);
  w.group.position.set(0, 0, 0);

  const helm = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.12, 10), pal.darkArmor);
  helm.position.y = 0.135;
  w.head.add(helm);
  const helmRim = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.015, 6, 12), pal.trim);
  helmRim.rotation.x = Math.PI / 2;
  helmRim.position.y = 0.08;
  w.head.add(helmRim);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), pal.plume);
  tassel.position.y = 0.22;
  w.head.add(tassel);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.15, 6), mats.woodDark);
  pole.position.set(0, 0.1, 0.17);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.2, 4), mats.ironBlade);
  blade.position.set(0, 0.72, 0.17);
  const crescent = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.014), mats.ironBlade);
  crescent.position.set(0.045, 0.61, 0.17);
  const pFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.09, 3, 2),
    new THREE.MeshStandardMaterial({ color: pal.plume.color, side: THREE.DoubleSide, roughness: 0.72 }),
  );
  pFlag.position.set(-0.08, 0.52, 0.17);
  parts.banners.push(pFlag);

  w.rightArm.add(pole, blade, crescent, pFlag);
  parts.body = w.group;
  parts.rightArm = w.rightArm;
  parts.twins.push({ group: w.group, rightArm: w.rightArm });
  g.add(w.group);

  return g;
}

export function createUnitRig(pieceCode: number, mats: MaterialLibrary): UnitRig3D {
  const isRed = pieceCode <= 7;
  const skill = unitTypeFromCode(pieceCode);
  const isKing = skill === 'king';

  const pal: FactionPalette = isRed
    ? {
        lacquer: mats.redLacquer,
        cloth: mats.redCloth,
        trim: mats.redGold,
        darkArmor: mats.redDarkArmor,
        plume: mats.redPlume,
        gold: mats.redGold,
        horseCoat: mats.horseRedCoat,
        pedestalTop: mats.pedestalTopRed,
        pedestalRim: mats.pedestalRimRed,
        bannerTex: mats.getBannerTexture(true, '漢'),
      }
    : {
        lacquer: mats.blackLacquer,
        cloth: mats.blackCloth,
        trim: mats.blackSteel,
        darkArmor: mats.blackDarkArmor,
        plume: mats.blackPlume,
        gold: mats.blackGold,
        horseCoat: mats.horseBlackCoat,
        pedestalTop: mats.pedestalTopBlack,
        pedestalRim: mats.pedestalRimBlack,
        bannerTex: mats.getBannerTexture(false, '楚'),
      };

  const root = new THREE.Group();
  const visual = new THREE.Group();
  const pedestal = new THREE.Group();
  const parts: ArticulatedParts = { wheels: [], banners: [], twins: [] };

  // Soft grounded contact shadow decal
  const shadowDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), mats.contactShadow);
  shadowDecal.rotation.x = -Math.PI / 2;
  shadowDecal.position.y = 0.015;
  root.add(shadowDecal);

  // Two-tier ornate beveled pedestal base (subtle weight-based diameter hierarchy)
  const pedestalScale =
    skill === 'soldier'
      ? 0.86
      : skill === 'advisor'
        ? 0.94
        : skill === 'king' || skill === 'chariot' || skill === 'elephant'
          ? 1.06
          : 1.0;
  const baseLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.075, 24),
    mats.pedestalBody,
  );
  baseLower.position.y = 0.038;
  const baseUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.42, 0.045, 24),
    isKing ? mats.pedestalTopGold : pal.pedestalTop,
  );
  baseUpper.position.y = 0.095;
  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.415, 0.02, 8, 28),
    isKing ? mats.pedestalRimGold : pal.pedestalRim,
  );
  accentRing.rotation.x = Math.PI / 2;
  accentRing.position.y = 0.075;
  pedestal.add(baseLower, baseUpper, accentRing);
  pedestal.scale.set(pedestalScale, 1, pedestalScale);
  enableShadows(pedestal);
  root.add(pedestal);

  // Build articulated procedural 3D figurine
  let figurine: THREE.Group;
  switch (skill) {
    case 'king':
      figurine = createKingModel(mats, pal, parts);
      break;
    case 'advisor':
      figurine = createAdvisorModel(mats, pal, parts);
      break;
    case 'elephant':
      figurine = createElephantModel(mats, pal, parts);
      break;
    case 'horse':
      figurine = createHorseModel(mats, pal, parts);
      break;
    case 'chariot':
      figurine = createChariotModel(mats, pal, parts);
      break;
    case 'cannon':
      figurine = createCannonModel(mats, pal, parts);
      break;
    case 'soldier':
    default:
      figurine = createSoldierModel(mats, pal, parts);
      break;
  }
  figurine.position.y = 0.115;
  enableShadows(figurine);
  visual.add(figurine);
  root.add(visual);

  // Optional drop-in GLB hot-swap (zero overhead when manifest is empty)
  let customGlbDispose: (() => void) | null = null;
  let disposed = false;
  const modelKey = getUnitModelKey(isRed, skill);
  tryLoadCustomGlb(modelKey).then((loaded) => {
    if (!loaded) return;
    if (disposed || !visual.parent) {
      loaded.dispose();
      return;
    }
    visual.remove(figurine);
    loaded.group.position.y = 0.115;
    visual.add(loaded.group);
    customGlbDispose = loaded.dispose;
  });

  // Camera-facing Hanzi Medallion Plaque on pedestal rim for effortless readability from any 360° angle
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.y = 0.12;

  const plaqueMat = new THREE.MeshStandardMaterial({
    map: mats.getHanziTexture(pieceCode),
    roughness: 0.34,
    metalness: isKing ? 0.35 : 0.08,
  });
  const coinBodyMat = isKing ? mats.pedestalRimGold : pal.pedestalRim;

  const plaqueHolder = new THREE.Group();
  plaqueHolder.position.set(0, 0.13, 0.46 * pedestalScale);
  plaqueHolder.rotation.x = -0.64; // tilted gently upward & flush with pedestal rim

  const coinBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.25, 0.036, 24),
    coinBodyMat,
  );
  coinBack.rotation.x = Math.PI / 2;
  const coinFace = new THREE.Mesh(new THREE.CircleGeometry(0.232, 24), plaqueMat);
  coinFace.position.z = 0.02;

  plaqueHolder.add(coinBack, coinFace);
  enableShadows(plaqueHolder);
  plaqueGroup.add(plaqueHolder);
  root.add(plaqueGroup);

  // Invisible generous raycast collider covering pedestal + torso
  const hitCollider = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, isKing ? 1.5 : 1.15, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitCollider.position.y = isKing ? 0.75 : 0.58;
  root.add(hitCollider);

  const localMaterials: THREE.Material[] = [plaqueMat, hitCollider.material as THREE.Material];
  const geometries = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geometries.add(obj.geometry);
    }
  });

  // Track dynamic banner vertices for fluttering wave animation
  for (const banner of parts.banners) {
    banner.userData.basePositions = new Float32Array(
      (banner.geometry.attributes.position as THREE.BufferAttribute).array,
    );
  }

  return {
    root,
    visual,
    pedestal,
    plaqueGroup,
    plaqueMat,
    hitCollider,
    parts,
    pieceCode,
    isRed,
    skill,
    restVisualPos: visual.position.clone(),
    dispose() {
      disposed = true;
      if (customGlbDispose) {
        customGlbDispose();
        customGlbDispose = null;
      }
      geometries.forEach((geo) => geo.dispose());
      localMaterials.forEach((m) => m.dispose());
      for (const b of parts.banners) {
        if (b.material instanceof THREE.Material && !Object.values(mats).includes(b.material as never)) {
          b.material.dispose();
        }
      }
    },
  };
}
