import { resolveSource } from "@/lib/playback";
import { events } from "@/data/demo";
export function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("event");
  const known = events.find((e) => e.id === id);
  return Response.json(
    known ? resolveSource(process.env, known.id) : { mode: "offline" },
    { status: known ? 200 : 404, headers: { "Cache-Control": "no-store" } },
  );
}
