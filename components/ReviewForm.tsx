"use client";

import { useState } from "react";
import { postJson } from "@/components/creator/ui";

export function ReviewForm({ token }: { token: string }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setMsg("Поставьте оценку");
    setBusy(true);
    const r = await postJson("/api/review", { token, rating, review: text });
    setBusy(false);
    if (r.ok) setDone(true);
    else setMsg(String(r.data.error ?? "Не получилось сохранить"));
  }
  if (done) return <div className="card p-6"><h2 className="text-2xl font-extrabold">Спасибо за отзыв!</h2><p className="mt-2 text-ink-muted">Он появится на карточке блогера.</p></div>;
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <div className="flex gap-2" role="radiogroup" aria-label="Оценка">
        {[1, 2, 3, 4, 5].map((x) => (
          <button key={x} type="button" role="radio" aria-checked={rating === x} aria-label={`${x} из 5`} onClick={() => setRating(x)}
            className={`h-12 w-12 rounded-full text-2xl transition-colors ${x <= rating ? "bg-[#FFE7A3] text-[#7A5200]" : "bg-[#F3EFE9] text-[#C9C2B5]"}`}>★</button>
        ))}
      </div>
      <label className="block">
        <span className="field-label">Пара слов о результате (по желанию)</span>
        <textarea className="input min-h-[90px]" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: после сторис пришло 15 новых гостей" />
      </label>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Сохраняем…" : "Отправить отзыв"}</button>
    </form>
  );
}
