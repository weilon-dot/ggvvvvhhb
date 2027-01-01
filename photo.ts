declare global {
  interface Window {
    __ARINA_PHOTO__?: string;
  }
}

export type Crop = { zoom: number; x: number; y: number };

/** Кадр по умолчанию: лицо и плечи на фото в полный рост у зеркала */
export const DEFAULT_CROP: Crop = { zoom: 1.22, x: 0.43, y: 0.33 };

export const PORTRAIT_W = 900;
export const PORTRAIT_H = 1200;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function cropToDataUrl(img: HTMLImageElement, crop: Crop): string {
  const maxW = Math.min(img.width, img.height * 0.75);
  const w = maxW / crop.zoom;
  const h = w / 0.75;
  const x = Math.max(0, Math.min(img.width - w, img.width * crop.x - w / 2));
  const y = Math.max(0, Math.min(img.height - h, img.height * crop.y - h / 2));
  const c = document.createElement("canvas");
  c.width = PORTRAIT_W;
  c.height = PORTRAIT_H;
  c.getContext("2d")!.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.9);
}

/** Встроенное фото, либо файл public/arina.jpg рядом с сайтом */
export async function findPhoto(): Promise<string | null> {
  if (window.__ARINA_PHOTO__) return window.__ARINA_PHOTO__;
  try {
    const img = await loadImage("arina.jpg");
    return cropToDataUrl(img, DEFAULT_CROP);
  } catch {
    return null;
  }
}

/** Собирает один HTML-файл со всем сайтом и вшитым фото */
export function downloadSite(photo: string): boolean {
  const script = Array.from(document.querySelectorAll('script[type="module"]')).find(
    (s) => !s.getAttribute("src") && (s.textContent?.length ?? 0) > 1000,
  );
  if (!script) return false;
  const styles = Array.from(document.querySelectorAll("style"))
    .map((s) => `<style>${s.textContent}</style>`)
    .join("");
  const open = "<" + "script";
  const close = "<" + "/script>";
  const html =
    `<!doctype html><html lang="ru"><head><meta charset="UTF-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` +
    `<title>Арина, тебе письмо</title>${styles}</head><body><div id="root"></div>` +
    `${open}>window.__ARINA_PHOTO__=${JSON.stringify(photo)}${close}` +
    `${open} type="module">${script.textContent}${close}</body></html>`;
  downloadBlob(new Blob([html], { type: "text/html" }), "arina.html");
  return true;
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
