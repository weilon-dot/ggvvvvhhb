import { useEffect, useState } from "react";
import { Crop, cropToDataUrl, DEFAULT_CROP, downloadSite, loadImage } from "../photo";

/** Панель для автора подарка: выбрать фото, подогнать кадр, скачать готовый сайт */
export default function PhotoSetup({ onSave, onClose }: { onSave: (p: string) => void; onClose: () => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (img) setPreview(cropToDataUrl(img, crop));
  }, [img, crop]);

  const pick = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      loadImage(reader.result as string)
        .then(setImg)
        .catch(() => setMessage("Не получилось открыть фото, попробуй JPG или скриншот"));
    reader.readAsDataURL(file);
  };

  const sliders: [keyof Crop, string, number, number][] = [
    ["zoom", "приближение", 1, 3],
    ["x", "влево / вправо", 0, 1],
    ["y", "вверх / вниз", 0, 1],
  ];

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-[#170e16] px-6 py-8">
      <div className="mx-auto flex max-w-sm flex-col gap-4 text-center">
        <h2 className="font-serif text-3xl">Фото Арины</h2>
        <label className="btn-dark cursor-pointer py-3">
          {img ? "Выбрать другое" : "Выбрать фото из галереи"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>

        {preview && (
          <>
            <img src={preview} alt="Кадр для портрета" className="mx-auto w-56 rounded-2xl" />
            {sliders.map(([key, label, min, max]) => (
              <label key={key} className="text-sm text-white/50">
                {label}
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={0.01}
                  value={crop[key]}
                  onChange={(e) => setCrop({ ...crop, [key]: Number(e.target.value) })}
                  className="w-full accent-pink-400"
                />
              </label>
            ))}
            <button
              className="btn-pink py-3.5"
              onClick={() => {
                onSave(preview);
                setMessage(
                  downloadSite(preview)
                    ? "Готово! Файл arina.html скачан — фото уже внутри."
                    : "Фото добавлено, но скачать файл здесь не получилось. Открой опубликованную версию сайта.",
                );
              }}
            >
              Скачать готовый сайт с фото
            </button>
            <button
              className="btn-dark py-3"
              onClick={() => {
                onSave(preview);
                onClose();
              }}
            >
              Только посмотреть
            </button>
          </>
        )}
        {message && <p className="text-sm text-pink-200">{message}</p>}
        <button className="py-2 text-sm text-white/40" onClick={onClose}>
          закрыть
        </button>
      </div>
    </div>
  );
}
