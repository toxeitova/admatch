"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCopy, useLang } from "@/components/LangProvider";
import { getUtm, track } from "@/lib/analytics";
import { Field, NichePicker, postJson } from "./ui";

export function JoinForm() {
  const t = useCopy().join;
  const lang = useLang();
  const router = useRouter();
  const [f, setF] = useState({ email: "", password: "", handle: "", display_name: "", contact: "", tiktok_url: "", niches: [] as string[], consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: k === "consent" ? e.target.checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const r = await postJson("/api/creator/register", f);
    setBusy(false);
    if (r.ok) {
      track("creator_signup", { niches: f.niches, lang, ...getUtm() });
      return router.push("/creator?welcome=1");
    }
    setErrors((r.data.fields as Record<string, string>) ?? {});
    setMsg(typeof r.data.error === "string" && r.data.error !== "validation" ? r.data.error : t.checkFields);
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7" noValidate>
      <div>
        <div className="flex items-center justify-between text-sm font-bold">
          <span className="text-accent-ink">{t.step1}</span>
          <span className="text-ink-faint">50%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full w-1/2 rounded-full bg-accent-strong" />
        </div>
        <p className="mt-2 text-sm text-ink-muted">{t.step2}</p>
      </div>
      <Field label={t.handle} hint={t.handleHint} error={errors.handle}>
        <input className="input" value={f.handle} onChange={set("handle")} placeholder={t.handlePlaceholder} autoComplete="off" />
      </Field>
      <Field label={t.name} error={errors.display_name}>
        <input className="input" value={f.display_name} onChange={set("display_name")} autoComplete="name" />
      </Field>
      <NichePicker value={f.niches} onChange={(niches) => setF({ ...f, niches })} error={errors.niches} />
      <Field label={t.contact} hint={t.contactHint} error={errors.contact}>
        <input className="input" value={f.contact} onChange={set("contact")} placeholder={t.contactPlaceholder} />
      </Field>
      <Field label={t.tiktok} error={errors.tiktok_url}>
        <input className="input" value={f.tiktok_url} onChange={set("tiktok_url")} placeholder="https://tiktok.com/@..." />
      </Field>
      <Field label={t.email} error={errors.email}>
        <input className="input" type="email" value={f.email} onChange={set("email")} autoComplete="email" />
      </Field>
      <Field label={t.password} hint={t.passwordHint} error={errors.password}>
        <input className="input" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" />
      </Field>
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={f.consent} onChange={set("consent")} />
        <span className="text-sm leading-relaxed">
          {t.consent}{" "}
          <Link href="/terms" target="_blank" className="font-semibold underline">{t.consentLink}</Link>
        </span>
      </label>
      {errors.consent && <p className="field-error">{errors.consent}</p>}
      {msg && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? t.submitting : t.submit}</button>
      <p className="text-center text-sm text-ink-muted">
        {t.haveAccount} <Link href="/creator/login" className="font-bold text-accent-ink underline">{t.login}</Link>
      </p>
    </form>
  );
}
