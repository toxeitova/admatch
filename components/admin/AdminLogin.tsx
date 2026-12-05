"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/components/creator/ui";

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await postJson("/api/admin/login", { password });
    if (r.ok) router.refresh();
    else setMsg(String(r.data.error ?? "Неверный пароль"));
  }
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-extrabold">Админка AdMatch</h1>
      <input className="input" type={show ? "text" : "password"} placeholder="Пароль" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <label className="flex items-center gap-2 text-sm text-ink-muted"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Показать пароль</label>
      {msg && <p className="field-error">{msg}</p>}
      <button className="btn-primary w-full">Войти</button>
    </form>
  );
}
