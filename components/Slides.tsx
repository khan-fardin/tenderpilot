"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "./ui";

export function Slides({ label, slides }: { label: string; slides: { title: string; body: ReactNode }[] }) {
  const [i, setI] = useState(0), last = slides.length - 1;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea,[role=region]")) return;
      if (e.key === "ArrowRight") setI((x) => Math.min(last, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [last]);
  return (
    <section aria-roledescription="slide deck" aria-label={label}>
      <div className="min-h-[28rem] rounded-lg border border-line bg-card p-5 sm:p-10" aria-live="polite">
        <h2 className="mb-5 !text-3xl">{slides[i].title}</h2>
        <div className="grid gap-4 text-lg">{slides[i].body}</div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <Button kind="plain" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button>
        <span className="tabular-nums">Slide {i + 1} of {slides.length}</span>
        <Button disabled={i === last} onClick={() => setI(i + 1)}>Next</Button>
      </div>
    </section>
  );
}
