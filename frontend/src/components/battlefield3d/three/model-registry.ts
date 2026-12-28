import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Drop-in custom `.glb` model manifest.
 *
 * Each entry points to a local `.glb` asset under `frontend/public/models/battlefield3d/`.
 * Black-faction entries sharing a Red model are automatically recolored from crimson to
 * royal cobalt blue on an offscreen canvas so one Tripo generation serves both sides!
 */
export const CUSTOM_GLB_MANIFEST: Partial<Record<string, string>> = {
  'red-king': '/models/battlefield3d/king.glb',
  'black-king': '/models/battlefield3d/king.glb',
  'red-advisor': '/models/battlefield3d/advisor.glb',
  'black-advisor': '/models/battlefield3d/advisor.glb',
  'red-elephant': '/models/battlefield3d/elephant.glb',
  'black-elephant': '/models/battlefield3d/elephant.glb',
  'red-horse': '/models/battlefield3d/horse.glb',
  'black-horse': '/models/battlefield3d/horse.glb',
  'red-chariot': '/models/battlefield3d/chariot.glb',
  'black-chariot': '/models/battlefield3d/chariot.glb',
  'red-cannon': '/models/battlefield3d/cannon.glb',
  'black-cannon': '/models/battlefield3d/cannon.glb',
  'red-soldier': '/models/battlefield3d/soldier.glb',
  'black-soldier': '/models/battlefield3d/soldier.glb',
};

/**
 * Per-unit local Y rotation correction (radians) so EVERY Tripo model faces straight +Z
 * toward the opposing army (Black faces South +Z, Red faces North -Z).
 *
 * Tripo exports image-camera-facing front along +X (-Math.PI / 2 rotates +X -> +Z).
 */
const MODEL_Y_ROTATION: Partial<Record<string, number>> = {
  king: -Math.PI / 2 - 0.16,
  advisor: -Math.PI / 2 - 0.44,
  soldier: -Math.PI / 2,
  elephant: -Math.PI / 2 - 0.25,
  horse: -Math.PI / 2 - 1.52,
  chariot: -Math.PI / 2 - 0.15,
  cannon: -Math.PI / 2 + 1.34,
};

interface ModelScaleSpec {
  targetH: number;
  maxWidthX: number;
  maxLengthZ: number;
}

/**
 * Real-world proportional hierarchy with axis-aware clamping:
 * - `maxWidthX` keeps adjacent files (`CELL = 1.15`) cleanly separated.
 * - `maxLengthZ` lets long vehicles/mounts (Elephant, Chariot, Horse) stay heroically large.
 */
const MODEL_SCALE_SPEC: Partial<Record<string, ModelScaleSpec>> = {
  soldier: { targetH: 0.98, maxWidthX: 0.70, maxLengthZ: 0.72 },
  advisor: { targetH: 1.06, maxWidthX: 0.84, maxLengthZ: 0.80 },
  cannon: { targetH: 1.14, maxWidthX: 1.02, maxLengthZ: 1.20 },
  horse: { targetH: 1.36, maxWidthX: 0.88, maxLengthZ: 1.24 },
  chariot: { targetH: 1.62, maxWidthX: 1.06, maxLengthZ: 1.42 },
  elephant: { targetH: 1.72, maxWidthX: 1.08, maxLengthZ: 1.48 },
  king: { targetH: 1.84, maxWidthX: 1.02, maxLengthZ: 1.06 },
};

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const templateCache = new Map<string, Promise<THREE.Group | null>>();

export function getUnitModelKey(isRed: boolean, unitType: string): string {
  return `${isRed ? 'red' : 'black'}-${unitType}`;
}

/**
 * Create a royal-cobalt recolored clone of a diffuse texture by remapping crimson
 * pixels to sapphire/cobalt blue while leaving gold trim, bronze, skin,
 * dark leather, and neutral shading untouched.
 */
function recolorCrimsonTextureToCobalt(sourceTex: THREE.Texture): THREE.CanvasTexture | null {
  const img = sourceTex.image as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | undefined;
  if (!img) return null;

  const w = (img as { width?: number }).width ?? 0;
  const h = (img as { height?: number }).height ?? 0;
  if (w <= 0 || h <= 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  try {
    ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      const rbDiff = r - b;
      const gbDiff = g - b;
      // Only remap true crimson/red cloth & lacquer; preserve warm human skin, brown wood, and gold trim!
      if (r > 58 && rbDiff > 24 && r > g * 1.36 && r > b * 1.32 && gbDiff < rbDiff * 0.28) {
        const strength = Math.min(1, (r - Math.max(g, b)) / 70);
        const lum = 0.3 * r + 0.59 * g + 0.11 * b;
        const targetR = Math.min(255, Math.round(lum * 0.14 + 10));
        const targetG = Math.min(255, Math.round(lum * 0.5 + 22));
        const targetB = Math.min(255, Math.round(Math.max(r * 1.12, lum * 1.3) + 68));
        data[i] = Math.round(r + (targetR - r) * strength);
        data[i + 1] = Math.round(g + (targetG - g) * strength);
        data[i + 2] = Math.round(b + (targetB - b) * strength);
      }
    }

    ctx.putImageData(imageData, 0, 0);
  } catch {
    return null;
  }

  const out = new THREE.CanvasTexture(canvas);
  out.flipY = sourceTex.flipY;
  out.colorSpace = THREE.SRGBColorSpace;
  out.wrapS = sourceTex.wrapS;
  out.wrapT = sourceTex.wrapT;
  out.anisotropy = sourceTex.anisotropy;
  out.needsUpdate = true;
  return out;
}

function loadTemplateByUrl(url: string): Promise<THREE.Group | null> {
  const existing = templateCache.get(url);
  if (existing) return existing;

  const loadPromise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        resolve(root);
      },
      undefined,
      () => resolve(null),
    );
  });

  templateCache.set(url, loadPromise);
  return loadPromise;
}

export interface LoadedCustomModel {
  group: THREE.Group;
  dispose: () => void;
}

export async function tryLoadCustomGlb(unitKey: string): Promise<LoadedCustomModel | null> {
  const url = CUSTOM_GLB_MANIFEST[unitKey];
  if (!url) return null;

  const tpl = await loadTemplateByUrl(url);
  if (!tpl) return null;

  const clone = tpl.clone(true);
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];
  const isBlack = unitKey.startsWith('black-');
  const unitType = unitKey.replace(/^(red|black)-/, '');

  const rotY = MODEL_Y_ROTATION[unitType] ?? 0;
  if (rotY !== 0) clone.rotation.y = rotY;

  // Axis-aware proportional scaling & bottom-center grounding on pedestal top (y = 0)
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const spec = MODEL_SCALE_SPEC[unitType] ?? {
    targetH: 1.15,
    maxWidthX: 0.96,
    maxLengthZ: 1.05,
  };
  const scale = Math.min(
    spec.targetH / Math.max(size.y, 0.001),
    spec.maxWidthX / Math.max(size.x, 0.001),
    spec.maxLengthZ / Math.max(size.z, 0.001),
  );
  clone.scale.multiplyScalar(scale);

  clone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(clone);
  const center = scaledBox.getCenter(new THREE.Vector3());
  clone.position.set(-center.x, -scaledBox.min.y, -center.z);

  const recoloredMapCache = new Map<THREE.Texture, THREE.CanvasTexture>();

  clone.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const updatedMats = mats.map((m) => {
      if (!(m instanceof THREE.MeshStandardMaterial) && !(m instanceof THREE.MeshPhysicalMaterial)) {
        return m;
      }
      const mClone = m.clone();
      // Keep Tripo baked albedo vibrant under sunlit tabletop lighting
      mClone.metalness = Math.min(mClone.metalness, 0.36);
      mClone.roughness = Math.max(0.32, Math.min(mClone.roughness, 0.58));
      if (!isBlack) {
        mClone.color.multiply(new THREE.Color(0xfff2ec));
        mClone.emissive = new THREE.Color(0x3a0c06);
        mClone.emissiveIntensity = 0.22;
      } else {
        mClone.emissive = new THREE.Color(0x061a40);
        mClone.emissiveIntensity = 0.18;
      }
      if (isBlack && mClone.map) {
        let recolored = recoloredMapCache.get(mClone.map);
        if (!recolored) {
          const built = recolorCrimsonTextureToCobalt(mClone.map);
          if (built) {
            recolored = built;
            recoloredMapCache.set(mClone.map, built);
            ownedTextures.push(built);
          }
        }
        if (recolored) {
          mClone.map = recolored;
        } else {
          mClone.color.multiply(new THREE.Color(0x6d93d6));
        }
      }
      mClone.needsUpdate = true;
      ownedMaterials.push(mClone);
      return mClone;
    });

    obj.material = Array.isArray(obj.material) ? updatedMats : updatedMats[0]!;
  });

  const wrapper = new THREE.Group();
  wrapper.add(clone);

  return {
    group: wrapper,
    dispose() {
      for (const m of ownedMaterials) m.dispose();
      for (const t of ownedTextures) t.dispose();
    },
  };
}
