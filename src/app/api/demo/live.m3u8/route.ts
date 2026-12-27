import { playlist } from "@/lib/manifest";
export const dynamic = "force-dynamic";
export function GET() {
  if ((process.env.ARENA_SOURCE ?? "demo") !== "demo")
    return new Response(null, { status: 404 });
  return new Response(playlist(Date.now()), {
    headers: {
      "Content-Type": "application/vnd.apple.mpegurl",
      "Cache-Control": "no-store",
    },
  });
}
