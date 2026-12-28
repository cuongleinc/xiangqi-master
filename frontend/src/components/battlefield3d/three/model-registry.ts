import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Optional drop-in custom `.glb` model manifest.
 *
 * To upgrade any procedural unit to an external sculpted `.glb` model:
 * 1. Place the file at `frontend/public/models/battlefield3d/{red|black}-{unit}.glb`
 *    (where unit is `king | advisor | elephant | horse | chariot | cannon | soldier`).
 * 2. Add the entry below, e.g.:
 *      'red-king': '/models/battlefield3d/red-king.glb',
 *
 * Keeping this map empty by default guarantees zero 404 console errors while
 * preserving the full GLTFLoader hot-swap pipeline with bounding-box normalization
 * and automatic shadow casting.
 */
export const CUSTOM_GLB_MANIFEST: Partial<Record<string, string>> = {};

const gltfLoader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group | null>>();

export function getUnitModelKey(isRed: boolean, unitType: string): string {
  return `${isRed ? 'red' : 'black'}-${unitType}`;
}

export function tryLoadCustomGlb(unitKey: string): Promise<THREE.Group | null> {
  const url = CUSTOM_GLB_MANIFEST[unitKey];
  if (!url) return Promise.resolve(null);

  const existing = templateCache.get(unitKey);
  if (existing) {
    return existing.then((tpl) => (tpl ? tpl.clone(true) : null));
  }

  const loadPromise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const maxH = Math.max(size.y, 0.001);
        const targetH = unitKey.endsWith('-king') ? 1.38 : 1.12;
        const scale = targetH / maxH;
        root.scale.setScalar(scale);

        // Recenter XZ and seat base on y = 0
        const scaledBox = new THREE.Box3().setFromObject(root);
        const center = scaledBox.getCenter(new THREE.Vector3());
        root.position.set(-center.x, -scaledBox.min.y, -center.z);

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

  templateCache.set(unitKey, loadPromise);
  return loadPromise.then((tpl) => (tpl ? tpl.clone(true) : null));
}
