"use client";

import Link from "next/link";
import { useState } from "react";
import { copy } from "@/lib/copy.ru";
import { supportWhatsAppUrl } from "@/lib/env";
import { Field, postJson } from "./ui";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await postJson("/api/creator/forgot", { email });
    setBusy(false);
    if (r.ok) return setSent(true);
    setMsg(typeof r.data.error === "string" ? r.data.error : "Не получилось отправить");
  }
  if (sent)
    return (
      <div className="card space-y-3 p-5 sm:p-7">
        <p className="font-semibold">Если такой email есть в AdMatch, мы отправили на него ссылку для нового пароля.</p>
        <p className="text-sm text-ink-muted">Ссылка работает 1 час. Проверьте папку «Спам».</p>
        <Link href="/creator/login" className="btn-secondary inline-flex">Вернуться ко входу</Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <Field label="Email, с которым вы регистрировались">
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </Field>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Отправляем…" : "Прислать ссылку"}</button>
      <p className="text-center text-sm text-ink-muted">
        Не получается?{" "}
        <a href={supportWhatsAppUrl(copy.support.whatsapp, "Здравствуйте! Не могу восстановить пароль от кабинета блогера AdMatch, мой ник: @")} target="_blank" rel="noopener noreferrer" className="font-bold text-accent-ink underline">Напишите в WhatsApp</a>
      </p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== again) return setMsg("Пароли не совпадают");
    setBusy(true);
    const r = await postJson("/api/creator/reset", { token, password });
    setBusy(false);
    if (r.ok) return setDone(true);
    setMsg(typeof r.data.error === "string" ? r.data.error : "Не получилось сменить пароль");
  }
  if (done)
    return (
      <div className="card space-y-3 p-5 sm:p-7">
        <p className="font-semibold">Пароль изменён.</p>
        <Link href="/creator/login" className="btn-primary inline-flex">Войти</Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <Field label="Новый пароль (минимум 8 символов)">
        <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field label="Повторите пароль">
        <input className="input" type="password" required minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
      </Field>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Сохраняем…" : "Сохранить пароль"}</button>
    </form>
  );
}
