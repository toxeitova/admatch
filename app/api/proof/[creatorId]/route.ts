import { proofScreenshot } from "@/lib/creatorData";

// Скриншот статистики блогера для бизнеса. Только с согласия блогера (show_proof).
export async function GET(_req: Request, { params }: { params: Promise<{ creatorId: string }> }) {
  const { creatorId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(creatorId)) return new Response("bad id", { status: 400 });
  const shot = await proofScreenshot(creatorId).catch(() => null);
  if (!shot) return new Response("not found", { status: 404 });
  return new Response(Buffer.from(shot.data, "base64"), {
    headers: {
      "Content-Type": ["image/jpeg", "image/png", "image/webp"].includes(shot.mime) ? shot.mime : "application/octet-stream",
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Robots-Tag": "noindex",
    },
  });
}
