import { useEffect, useState } from 'react';

export const TERRAIN_IMAGE_URL = '/images/battlefield3d/camp-battlefield.jpg';

const PIECE_FILE_MAP: Record<number, string> = {
  1: 'red-king.jpg',
  2: 'red-advisor.jpg',
  3: 'red-elephant.jpg',
  4: 'red-horse.jpg',
  5: 'red-chariot.jpg',
  6: 'red-cannon.jpg',
  7: 'red-soldier.jpg',
  8: 'black-king.jpg',
  9: 'black-advisor.jpg',
  10: 'black-elephant.jpg',
  11: 'black-horse.jpg',
  12: 'black-chariot.jpg',
  13: 'black-cannon.jpg',
  14: 'black-soldier.jpg',
};

const spriteCache = new Map<number, string | null>();
const spriteInflight = new Map<number, Promise<string | null>>();

let terrainCache: HTMLImageElement | null | undefined = undefined;
let terrainInflight: Promise<HTMLImageElement | null> | null = null;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (h < 60) {
    rn = c; gn = x;
  } else if (h < 120) {
    rn = x; gn = c;
  } else if (h < 180) {
    gn = c; bn = x;
  } else if (h < 240) {
    gn = x; bn = c;
  } else if (h < 300) {
    rn = x; bn = c;
  } else {
    rn = c; bn = x;
  }
  return [
    Math.round((rn + m) * 255),
    Math.round((gn + m) * 255),
    Math.round((bn + m) * 255),
  ];
}

/**
 * Strips uniform bright `#00FF00` chroma-key background with feathered alpha ramp
 * + green-spill suppression, optionally recolors Imperial Crimson armor/banners
 * into Royal Cobalt Blue (for Black faction parity!), and tightly auto-crops.
 */
function chromaKeyToDataUrl(
  img: HTMLImageElement,
  recolorCrimsonToCobalt: boolean = false,
): string {
  const maxDim = 288;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img.src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = data[idx]!;
      let g = data[idx + 1]!;
      let b = data[idx + 2]!;
      const maxRB = Math.max(r, b);
      const gDom = g - maxRB;

      let alpha = 255;
      if (g > 72 && gDom > 44) {
        alpha = 0;
      } else if (g > 58 && gDom > 14) {
        alpha = Math.round(((44 - gDom) / 30) * 255);
        g = Math.min(g, Math.round(maxRB * 1.03));
      } else if (gDom > 8 && g > 85) {
        g = Math.min(g, Math.round(maxRB * 1.04));
      }

      // Faction Recolor Shader: turn Imperial Crimson armor/cloaks/flags -> Royal Cobalt Blue
      // while leaving gold, bronze, wood, ivory, steel, skin, and elephant hide completely untouched!
      if (recolorCrimsonToCobalt && alpha > 24 && r > 70 && r > g * 1.42 && r > b * 1.32) {
        const [hue, sat, lum] = rgbToHsl(r, g, b);
        if ((hue >= 336 || hue <= 18) && sat >= 0.28 && lum >= 0.12 && lum <= 0.72) {
          const [nr, ng, nb] = hslToRgb(216, Math.min(0.86, sat * 1.08), Math.min(0.68, lum * 1.06));
          r = nr;
          g = ng;
          b = nb;
        }
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = alpha;

      if (alpha > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return canvas.toDataURL('image/png');
  }

  const pad = 4;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  // Normalize onto a square canvas anchored bottom-center so units stand cleanly on exact ground level
  const side = Math.max(cw, ch);
  const out = document.createElement('canvas');
  out.width = side;
  out.height = side;
  const octx = out.getContext('2d');
  if (!octx) return canvas.toDataURL('image/png');

  const dx = Math.round((side - cw) / 2);
  const dy = side - ch;
  // Flip Black units horizontally when derived from Red so armies face each other dramatically!
  if (recolorCrimsonToCobalt) {
    octx.translate(side, 0);
    octx.scale(-1, 1);
  }
  octx.drawImage(canvas, cx, cy, cw, ch, dx, dy, cw, ch);

  return out.toDataURL('image/png');
}

function tryLoadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function loadChromaKeySprite(pieceCode: number): Promise<string | null> {
  if (spriteCache.has(pieceCode)) {
    return Promise.resolve(spriteCache.get(pieceCode) ?? null);
  }
  const existing = spriteInflight.get(pieceCode);
  if (existing) return existing;

  const file = PIECE_FILE_MAP[pieceCode];
  if (!file) return Promise.resolve(null);

  const p = (async () => {
    const direct = await tryLoadImage(`/images/battlefield3d/${file}`);
    if (direct) {
      const url = chromaKeyToDataUrl(direct, false);
      spriteCache.set(pieceCode, url);
      return url;
    }

    // If a Black unit sprite isn't on disk, derive a pixel-matched Royal Cobalt Blue version
    // directly from the corresponding Red sculpted 3D miniature!
    if (pieceCode >= 8 && pieceCode <= 14) {
      const redFile = PIECE_FILE_MAP[pieceCode - 7];
      if (redFile) {
        const redImg = await tryLoadImage(`/images/battlefield3d/${redFile}`);
        if (redImg) {
          const url = chromaKeyToDataUrl(redImg, true);
          spriteCache.set(pieceCode, url);
          return url;
        }
      }
    }

    spriteCache.set(pieceCode, null);
    return null;
  })();

  spriteInflight.set(pieceCode, p);
  return p;
}

export function loadTerrainImage(): Promise<HTMLImageElement | null> {
  if (terrainCache !== undefined) return Promise.resolve(terrainCache);
  if (terrainInflight) return terrainInflight;

  terrainInflight = tryLoadImage(TERRAIN_IMAGE_URL).then((img) => {
    terrainCache = img;
    return img;
  });

  return terrainInflight;
}

export interface BattlefieldSpritesState {
  sprites: Record<number, string>;
  terrainImg: HTMLImageElement | null;
  terrainMissing: boolean;
  spritesLoadedCount: number;
}

export function useBattlefieldSprites(): BattlefieldSpritesState {
  const [sprites, setSprites] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {};
    for (const [k, v] of spriteCache.entries()) {
      if (v) initial[k] = v;
    }
    return initial;
  });
  const [terrainImg, setTerrainImg] = useState<HTMLImageElement | null>(
    terrainCache ?? null,
  );
  const [terrainChecked, setTerrainChecked] = useState<boolean>(
    terrainCache !== undefined,
  );

  useEffect(() => {
    let alive = true;

    loadTerrainImage().then((img) => {
      if (!alive) return;
      setTerrainImg(img);
      setTerrainChecked(true);
    });

    const codes = Object.keys(PIECE_FILE_MAP).map(Number);
    for (const code of codes) {
      loadChromaKeySprite(code).then((url) => {
        if (!alive || !url) return;
        setSprites((prev) => (prev[code] === url ? prev : { ...prev, [code]: url }));
      });
    }

    return () => {
      alive = false;
    };
  }, []);

  return {
    sprites,
    terrainImg,
    terrainMissing: terrainChecked && !terrainImg,
    spritesLoadedCount: Object.keys(sprites).length,
  };
}
