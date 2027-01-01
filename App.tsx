import { FormEvent, useEffect, useState } from "react";
import Galaxy from "./components/Galaxy";
import PhotoSetup from "./components/PhotoSetup";
import { findPhoto } from "./photo";

type Stage = "gate" | "intro" | "envelope" | "opening" | "letter" | "closing" | "galaxy";

const PASSWORD = "котик";

export default function App() {
  const [stage, setStage] = useState<Stage>("gate");
  const [word, setWord] = useState("");
  const [wrong, setWrong] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [setup, setSetup] = useState(false);

  useEffect(() => {
    findPhoto().then((p) => {
      setPhoto(p);
      setChecked(true);
    });
  }, []);

  useEffect(() => {
    const next: Partial<Record<Stage, [Stage, number]>> = {
      intro: ["envelope", 3200],
      opening: ["letter", 1300],
      closing: ["galaxy", 3000],
    };
    const step = next[stage];
    if (!step) return;
    const id = setTimeout(() => setStage(step[0]), step[1]);
    return () => clearTimeout(id);
  }, [stage]);

  const open = (e: FormEvent) => {
    e.preventDefault();
    const value = word.toLowerCase().replace(/[^а-яё]/g, "");
    if (value === PASSWORD) setStage("intro");
    else setWrong((n) => n + 1);
  };

  return (
    <main className="min-h-dvh overflow-x-hidden bg-[#170e16] text-[#f6edf0]">
      {stage === "gate" && (
        <section className="fade-in flex min-h-dvh flex-col items-center justify-center px-8 text-center">
          <h1 className="font-serif text-[1.9rem] leading-tight sm:text-4xl">Эта эмоция закрыта словом</h1>
          <p className="mt-4 font-hand text-[1.4rem] text-[#a98b99]">то, как я чаще всего тебя называю</p>
          <form key={wrong} onSubmit={open} className={`mt-8 flex w-full max-w-xs flex-col gap-3 ${wrong ? "shake" : ""}`}>
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="слово"
              aria-label="Секретное слово"
              autoComplete="off"
              className="rounded-full border border-white/10 bg-white/5 py-3.5 text-center text-base outline-none placeholder:text-white/35 focus:border-pink-300/50"
            />
            <button className="btn-pink py-3.5">Открыть</button>
          </form>
          <p className="mt-4 h-6 font-hand text-xl text-pink-300" role="status">
            {wrong > 2 ? "мяу… подумай о пушистом 🐾" : wrong > 0 ? "не то, попробуй ещё" : ""}
          </p>
          {checked && !photo && (
            <button className="absolute bottom-4 text-xs text-white/25 underline" onClick={() => setSetup(true)}>
              для автора: добавить фото
            </button>
          )}
        </section>
      )}

      {stage === "intro" && (
        <section className="intro flex min-h-dvh flex-col items-center justify-center">
          <p className="rise font-hand text-3xl text-[#b898a6]">Арина,</p>
          <p className="rise mt-2 font-serif text-4xl [animation-delay:.7s]">тебе письмо</p>
        </section>
      )}

      {(stage === "envelope" || stage === "opening") && (
        <section className="fade-in glow flex min-h-dvh flex-col items-center justify-center px-8">
          <button
            onClick={() => setStage("opening")}
            aria-label="Сломать печать"
            className={`envelope ${stage === "opening" ? "opening" : ""}`}
          >
            <Envelope />
          </button>
          <p className={`mt-12 font-hand text-2xl text-[#d8c3cc] ${stage === "opening" ? "opacity-0" : "pulse-soft"}`}>
            сломай печать
          </p>
        </section>
      )}

      {(stage === "letter" || stage === "closing") && (
        <section className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-8">
          <article className={`paper w-full max-w-md rounded-3xl px-7 py-9 text-[#2a1b22] ${stage === "closing" ? "fold" : "unfold"}`}>
            <p className="font-hand text-2xl text-[#b4415f]">это тебе, Арина</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">Моей любимой</h2>
            <div className="mt-5 space-y-4 font-hand text-[1.5rem] leading-snug">
              <p>Арина.</p>
              <p>
                Ты та, кого я назвать могу любимой, кого я хочу слышать каждый день, чьи прикосновения я мечтаю ощущать на своей
                коже каждый миг жизни.
              </p>
              <p>Очень люблю тебя, моя родная, моя единственная, моя необходимая.</p>
            </div>
            <p className="mt-8 text-right font-hand text-2xl text-[#7b6870]">навсегда твой 🤍</p>
          </article>
          <button
            onClick={() => setStage("closing")}
            disabled={stage === "closing"}
            className={`btn-pink mt-5 w-full max-w-md py-4 transition-opacity ${stage === "closing" ? "opacity-0" : ""}`}
          >
            нажми, там сюрприз 🤍
          </button>
          {stage === "closing" && (
            <div className="pointer-events-none fixed inset-0 flex items-center justify-center px-8">
              <div className="envelope flyaway">
                <Envelope />
              </div>
            </div>
          )}
        </section>
      )}

      {stage === "galaxy" && <Galaxy photo={photo} />}

      {stage === "galaxy" && !photo && (
        <button className="btn-dark fixed top-4 right-4 px-4 py-2 text-xs" onClick={() => setSetup(true)}>
          + фото Арины
        </button>
      )}

      {setup && <PhotoSetup onSave={setPhoto} onClose={() => setSetup(false)} />}
    </main>
  );
}

function Envelope() {
  return (
    <span className="env-body">
      <svg viewBox="0 0 300 204" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M0 10 L150 108 L0 196Z" fill="#d9d2d1" />
        <path d="M300 10 L150 108 L300 196Z" fill="#e5dfdc" />
        <path d="M4 204 L150 104 L296 204Z" fill="#f1ebe6" stroke="#cfc6c4" />
      </svg>
      <span className="env-flap" />
      <span className="env-seal font-serif">А</span>
      <span className="absolute inset-x-0 bottom-[10%] z-10 font-hand text-3xl text-[#3a2a31]">Арина</span>
      <span className="env-stamp">с любовью</span>
    </span>
  );
}
