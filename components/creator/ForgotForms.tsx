"use client";

import Link from "next/link";
import { useState } from "react";
import { useCopy } from "../LocaleProvider";
import { supportWhatsAppUrl } from "@/lib/env";
import { Field, postJson } from "./ui";

export function ForgotForm() {
  const copy = useCopy();
  const t = copy.creator.forgot;
  const cm = copy.creator.common;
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
    setMsg(typeof r.data.error === "string" ? r.data.error : cm.sendFailed);
  }
  if (sent)
    return (
      <div className="card space-y-3 p-5 sm:p-7">
        <p className="font-semibold">{t.sent}</p>
        <p className="text-sm text-ink-muted">{t.sentNote}</p>
        <Link href="/creator/login" className="btn-secondary inline-flex">{t.back}</Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <Field label={t.emailLabel}>
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </Field>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? cm.sending : t.submit}</button>
      <p className="text-center text-sm text-ink-muted">
        {t.trouble}{" "}
        <a href={supportWhatsAppUrl(copy.support.whatsapp, cm.supportMessage)} target="_blank" rel="noopener noreferrer" className="font-bold text-accent-ink underline">{t.whatsapp}</a>
      </p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const copy = useCopy();
  const t = copy.creator.reset;
  const cm = copy.creator.common;
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== again) return setMsg(t.mismatch);
    setBusy(true);
    const r = await postJson("/api/creator/reset", { token, password });
    setBusy(false);
    if (r.ok) return setDone(true);
    setMsg(typeof r.data.error === "string" ? r.data.error : t.failed);
  }
  if (done)
    return (
      <div className="card space-y-3 p-5 sm:p-7">
        <p className="font-semibold">{t.done}</p>
        <Link href="/creator/login" className="btn-primary inline-flex">{t.login}</Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <Field label={t.newLabel}>
        <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field label={t.repeatLabel}>
        <input className="input" type="password" required minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
      </Field>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? cm.saving : t.submit}</button>
    </form>
  );
}
