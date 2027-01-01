import { useEffect, useRef, useState } from "react";
import { buildPortrait, Tile } from "../portrait";
import { downloadBlob, PORTRAIT_H, PORTRAIT_W } from "../photo";

type Star = {
  r: number;
  a: number;
  h: number;
  color: number;
  alpha: number;
  size: number;
  delay: number;
  tile: Tile;
};

const COLORS = ["#fff4f7", "#ffc2d4", "#ff86a8", "#c8a2b4"];

function makeSprite(color: string) {
  const c = document.createElement("canvas");
  c.width = 72;
  c.height = 24;
  const x = c.getContext("2d")!;
  x.font = "800 21px Arial, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = color;
  x.fillText("Арина", 36, 12);
  return c;
}

function makeStars(tiles: Tile[]): Star[] {
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  // перемешиваем, чтобы слова слетались со всех сторон
  const list = [...tiles].sort(() => Math.random() - 0.5);
  return list.map((tile, i) => {
    const kind = i % 20;
    const core = kind < 3;
    const arm = kind < 16;
    const r = core ? Math.abs(gauss()) * 0.17 : 0.12 + Math.pow(Math.random(), 0.8) * 0.88;
    const base = (i % 2) * Math.PI + r * 7.2;
    const a = arm && !core ? base + gauss() * 0.34 : Math.random() * Math.PI * 2;
    return {
      r,
      a,
      h: gauss() * (core ? 0.07 : 0.035),
      color: core ? 0 : Math.random() < 0.5 ? 1 : Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? 2 : 3,
      alpha: core ? 0.9 : arm ? 0.5 + Math.random() * 0.5 : 0.18 + Math.random() * 0.2,
      size: 0.6 + Math.random() * 0.7,
      delay: Math.random() * 0.4,
      tile,
    };
  });
}

export default function Galaxy({ photo }: { photo: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const formed = useRef(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");
  const portraitRef = useRef<HTMLCanvasElement | null>(null);

  const toggle = (v: boolean) => {
    formed.current = v;
    setIsPortrait(v);
    if (!v) setDone(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sprites = COLORS.map(makeSprite);
    let stars: Star[] = [];
    let raf = 0;
    let alive = true;
    let W = 0;
    let H = 0;
    let progress = 0;
    let spin = 0;
    let yaw = 0;
    let tilt = 0.46;
    let velocity = 0;
    let grow = 0;
    let last = performance.now();
    let wasDone = false;
    let drag: { x: number; y: number; startX: number } | null = null;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      grow = Math.min(1, grow + dt / 2.2);
      progress = Math.max(0, Math.min(1, progress + (formed.current ? dt / 4 : -dt / 2)));
      spin += dt * 0.16;
      yaw += velocity;
      velocity *= 0.93;

      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H * 0.5;
      const R = Math.min(W * 0.47, H * 0.85, 520) * (1 - Math.pow(1 - grow, 3));
      const ph = Math.min(H * 0.98, (W * 0.96) / 0.75);
      const pw = ph * 0.75;
      const px = (W - pw) / 2;
      const py = (H - ph) / 2;
      const k = pw / PORTRAIT_W;
      const portrait = portraitRef.current;

      if (progress >= 1 && portrait) {
        ctx.drawImage(portrait, px, py, pw, ph);
        if (!wasDone) {
          wasDone = true;
          setDone(true);
        }
      } else {
        wasDone = false;
        // сияние ядра
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, R * 0.85));
        const g = 1 - progress;
        glow.addColorStop(0, `rgba(255,245,240,${0.95 * g})`);
        glow.addColorStop(0.07, `rgba(255,190,200,${0.6 * g})`);
        glow.addColorStop(0.3, `rgba(190,80,120,${0.16 * g})`);
        glow.addColorStop(1, "rgba(120,40,80,0)");
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.72);
        ctx.translate(-cx, -cy);
        ctx.fillStyle = glow;
        ctx.fillRect(0, cy - H, W, H * 2);
        ctx.restore();

        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);
        for (const s of stars) {
          const a = s.a - spin;
          const x = Math.cos(a) * s.r;
          const z = Math.sin(a) * s.r;
          const rx = x * cos - z * sin;
          const rz = x * sin + z * cos;
          const persp = 1 + rz * 0.22;
          const gx = cx + rx * R * persp;
          const gy = cy + (rz * tilt + s.h) * R * persp;

          let t = Math.max(0, Math.min(1, (progress - s.delay) / 0.6));
          t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const { sx, sy, sw, sh } = s.tile;
          const tx = px + (sx + sw / 2) * k;
          const ty = py + (sy + sh / 2) * k;
          const swirl = Math.sin(t * Math.PI) * 40;
          const x2 = gx + (tx - gx) * t + Math.cos(s.a) * swirl;
          const y2 = gy + (ty - gy) * t + Math.sin(s.a) * swirl;

          if (t < 1) {
            const w = R * 0.062 * s.size * persp;
            ctx.globalAlpha = s.alpha * (1 - t * t);
            ctx.drawImage(sprites[s.color], x2 - w / 2, y2 - w / 6, w, w / 3);
          }
          if (t > 0 && portrait) {
            const scale = k * (1 + (1 - t) * 0.6);
            ctx.globalAlpha = t;
            ctx.drawImage(portrait, sx, sy, sw, sh, x2 - (sw * scale) / 2, y2 - (sh * scale) / 2, sw * scale + 0.4, sh * scale + 0.4);
          }
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    };

    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX };
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      if (formed.current) {
        if (Math.abs(e.clientX - drag.startX) > 60) {
          velocity = (e.clientX > drag.startX ? 1 : -1) * 0.12;
          drag = null;
          toggle(false);
        }
        return;
      }
      velocity = (e.clientX - drag.x) * -0.006;
      tilt = Math.max(0.12, Math.min(0.95, tilt + (e.clientY - drag.y) * 0.003));
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const up = () => (drag = null);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    buildPortrait(photo).then(({ canvas: p, tiles }) => {
      if (!alive) return;
      portraitRef.current = p;
      stars = makeStars(tiles);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [photo]);

  const notify = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(""), 2500);
  };

  const share = async () => {
    const url = location.protocol.startsWith("http") ? location.href : undefined;
    try {
      if (navigator.share) await navigator.share({ title: "Арина", text: "Арина, я люблю тебя 🤍", url });
      else {
        await navigator.clipboard.writeText(url ?? "Арина, я люблю тебя 🤍");
        notify("скопировано 🤍");
      }
    } catch {
      /* пользователь закрыл окно */
    }
  };

  const save = () => {
    const p = portraitRef.current;
    if (!p) return;
    const c = document.createElement("canvas");
    c.width = PORTRAIT_W;
    c.height = PORTRAIT_H + 240;
    const x = c.getContext("2d")!;
    x.fillStyle = "#170e16";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(p, 0, 20);
    x.textAlign = "center";
    x.fillStyle = "#fff4f7";
    x.font = "600 110px Caveat";
    x.fillText("Арина", PORTRAIT_W / 2, PORTRAIT_H + 100);
    x.fillStyle = "#c8a2b4";
    x.font = "52px Caveat";
    x.fillText("я люблю тебя", PORTRAIT_W / 2, PORTRAIT_H + 180);
    c.toBlob((b) => b && downloadBlob(b, "arina.png"), "image/png");
  };

  return (
    <div className="fade-in flex h-dvh flex-col items-center px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <canvas ref={canvasRef} className="min-h-0 w-full flex-1 cursor-grab touch-none" aria-label="Галактика из имён Арина" />

      <div className="flex min-h-36 w-full max-w-sm flex-col items-center justify-center text-center">
        {!isPortrait ? (
          <>
            <p className="mb-3 text-sm text-white/40">покрути галактику</p>
            <button className="btn-pink px-10 py-4" onClick={() => toggle(true)}>
              Нажми!
            </button>
          </>
        ) : (
          done && (
            <div className="rise">
              <h2 className="font-hand text-6xl text-[#fff0f4] [text-shadow:0_0_24px_rgba(255,140,170,.45)]">Арина</h2>
              <p className="font-hand text-2xl text-[#c8a2b4]">я люблю тебя</p>
              <p className="mt-1 text-xs text-white/30">проведи пальцем вбок, и она снова станет звёздами</p>
            </div>
          )
        )}
      </div>

      <div className="flex w-full max-w-sm flex-col gap-2">
        <button className="btn-pink py-3.5" onClick={share}>
          Поделиться
        </button>
        <button className="btn-dark py-3" onClick={save}>
          Сохранить себе
        </button>
      </div>
      {toast && <div className="fixed top-6 rounded-full bg-white/10 px-5 py-2 text-sm">{toast}</div>}
    </div>
  );
}
