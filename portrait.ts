import { loadImage, PORTRAIT_H, PORTRAIT_W } from "./photo";

export type Tile = { sx: number; sy: number; sw: number; sh: number };

const WORD = "Арина ";
const LINE = 10;

/** Рисует портрет из слов «Арина»: яркость букв повторяет яркость фото */
export async function buildPortrait(photo: string | null) {
  await document.fonts.ready;
  const W = PORTRAIT_W;
  const H = PORTRAIT_H;

  const make = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };

  // источник яркости
  const src = make();
  const s = src.getContext("2d", { willReadFrequently: true })!;
  s.fillStyle = "#000";
  s.fillRect(0, 0, W, H);
  if (photo) {
    const img = await loadImage(photo);
    const k = Math.max(W / img.width, H / img.height);
    s.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  } else {
    // без фото — сердце
    s.translate(W / 2, H / 2);
    s.scale(23, 23);
    s.beginPath();
    for (let t = 0; t < Math.PI * 2; t += 0.05) {
      const x = 16 * Math.sin(t) ** 3;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      s.lineTo(x, y);
    }
    s.fillStyle = "#ddd";
    s.fill();
    s.setTransform(1, 0, 0, 1, 0, 0);
  }

  // авто-уровни, чтобы тёмное фото читалось
  const data = s.getImageData(0, 0, W, H);
  const px = data.data;
  const hist = new Array(256).fill(0);
  for (let i = 0; i < px.length; i += 4) {
    hist[Math.round(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114)]++;
  }
  const percentile = (p: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= W * H * p) return v;
    }
    return 255;
  };
  const lo = photo ? percentile(0.03) : 0;
  const hi = photo ? Math.max(percentile(0.98), lo + 40) : 255;
  for (let i = 0; i < px.length; i += 4) {
    const l = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
    let n = Math.max(0, Math.min(1, (l - lo) / (hi - lo)));
    n = Math.pow(n, 1.05);
    px[i] = 30 + n * 225;
    px[i + 1] = 12 + n * 220;
    px[i + 2] = 20 + n * 220;
  }
  s.putImageData(data, 0, 0);

  // слова
  const out = make();
  const o = out.getContext("2d")!;
  o.font = "800 10.5px Arial, sans-serif";
  o.textBaseline = "top";
  o.fillStyle = "#fff";
  const ww = o.measureText(WORD).width;
  const tiles: Tile[] = [];
  for (let row = 0, y = 0; y < H; row++, y += LINE) {
    for (let x = -((row * 13) % ww); x < W; x += ww) {
      o.fillText(WORD, x, y);
      const sx = Math.max(0, x);
      const sw = Math.min(W, x + ww) - sx;
      if (sw > 2) tiles.push({ sx, sy: y, sw, sh: LINE });
    }
  }
  o.globalCompositeOperation = "source-in";
  o.drawImage(src, 0, 0);

  // мягкая подложка фото под буквами — лицо узнаётся лучше
  o.globalCompositeOperation = "destination-over";
  o.globalAlpha = 0.38;
  o.drawImage(src, 0, 0);
  o.globalAlpha = 1;

  // растворяющиеся края
  o.globalCompositeOperation = "destination-in";
  const fade = (x0: number, y0: number, x1: number, y1: number, edge: number) => {
    const g = o.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(edge, "#000");
    g.addColorStop(1 - edge, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);
  };
  fade(0, 0, W, 0, 0.1);
  fade(0, 0, 0, H, 0.09);

  return { canvas: out, tiles };
}
