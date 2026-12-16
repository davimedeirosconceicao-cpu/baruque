// Extração de paleta feita no navegador a partir dos pixels das imagens
// enviadas. É um cálculo real (quantização por k-means), não uma sugestão de IA.

export type RGB = [number, number, number];

export const toHex = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

export function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const dist2 = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** k-means determinístico (sementes por farthest-point) sobre uma amostra de cores. */
export function kmeans(pixels: RGB[], k: number, iterations = 12): { color: RGB; weight: number }[] {
  if (pixels.length === 0) return [];
  k = Math.min(k, pixels.length);
  const centers: RGB[] = [pixels[Math.floor(pixels.length / 2)]];
  while (centers.length < k) {
    let best = pixels[0];
    let bestD = -1;
    for (const p of pixels) {
      const d = Math.min(...centers.map((c) => dist2(p, c)));
      if (d > bestD) {
        bestD = d;
        best = p;
      }
    }
    centers.push(best);
  }
  let counts = new Array(k).fill(0);
  for (let it = 0; it < iterations; it++) {
    const sums = centers.map(() => [0, 0, 0]);
    counts = new Array(k).fill(0);
    for (const p of pixels) {
      let bi = 0;
      let bd = Infinity;
      for (let i = 0; i < k; i++) {
        const d = dist2(p, centers[i]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      sums[bi][0] += p[0];
      sums[bi][1] += p[1];
      sums[bi][2] += p[2];
      counts[bi]++;
    }
    for (let i = 0; i < k; i++) {
      if (counts[i]) centers[i] = [sums[i][0] / counts[i], sums[i][1] / counts[i], sums[i][2] / counts[i]];
    }
  }
  return centers
    .map((color, i) => ({ color, weight: counts[i] / pixels.length }))
    .filter((c) => c.weight > 0)
    .sort((a, b) => b.weight - a.weight);
}

/** Combina as cores de várias imagens numa paleta única de até n cores distintas. */
export function mergePalettes(hexes: string[], n = 6): string[] {
  if (hexes.length <= n) return Array.from(new Set(hexes.map((h) => h.toLowerCase())));
  return kmeans(hexes.map(hexToRgb), n).map((c) => toHex(c.color));
}

export async function extractColorsFromFile(file: Blob, k = 5): Promise<string[]> {
  const bitmap = await createImageBitmap(file);
  const size = 64;
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const pixels: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  return kmeans(pixels, k).map((c) => toHex(c.color));
}
