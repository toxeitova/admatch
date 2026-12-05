// Отправка писем через Resend (https://resend.com). Только сервер.
import "server-only";

export function emailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
}

export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  if (!emailConfigured()) {
    console.warn("[email] RESEND_API_KEY or EMAIL_FROM is not set, email skipped");
    return false;
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html, text }),
    });
    if (!r.ok) console.error("[email] send failed", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) {
    console.error("[email] send error", e);
    return false;
  }
}
