"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCopy } from "../LocaleProvider";
import { supportWhatsAppUrl } from "@/lib/env";
import { Field, postJson } from "./ui";

export function LoginForm() {
  const copy = useCopy();
  const t = copy.creator.login;
  const cm = copy.creator.common;
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await postJson("/api/creator/login", { email, password });
    setBusy(false);
    if (r.ok) return router.push("/creator");
    setMsg(typeof r.data.error === "string" ? r.data.error : t.failed);
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <Field label={cm.email}>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </Field>
      <Field label={cm.password}>
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </Field>
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? t.submitting : t.submit}</button>
      <p className="text-center text-sm text-ink-muted">
        <Link href="/creator/forgot" className="font-bold text-accent-ink underline">{t.forgot}</Link>
        {" "}{t.forgotNote}{" "}
        <a href={supportWhatsAppUrl(copy.support.whatsapp, cm.supportMessage)} target="_blank" rel="noopener noreferrer" className="underline">
          WhatsApp
        </a>
      </p>
      <p className="text-center text-sm text-ink-muted">
        {t.noAccount} <Link href="/creator/join" className="font-bold text-accent-ink underline">{t.register}</Link>
      </p>
    </form>
  );
}
