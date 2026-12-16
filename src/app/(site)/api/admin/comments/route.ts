import { canModerate } from "@/lib/comments/access";
import { PAGE_SIZE, kinds, statuses, type Status } from "@/lib/comments/config";
import { managePublished, moderate, reply, reviewPage } from "@/lib/comments/repo";
import { notesDb } from "@/lib/notes/db";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  if (!(await canModerate())) return json({ ok: false }, 403);
  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "pending";
  const kind = params.get("kind") ?? "";
  if (kind && !Object.hasOwn(kinds, kind)) return json({ ok: false }, 400);
  const search = params.get("q")?.trim() ?? "";
  const page = Number(params.get("page") ?? 0);
  if (!Object.hasOwn(statuses, status) || search.length > 80 ||
      !Number.isSafeInteger(page) || page < 0 || page > 100000) return json({ ok: false }, 400);
  return json(await reviewPage(notesDb(), status as Status, search, page, kind, params.get("unanswered") === "1"));
}

export async function POST(request: Request) {
  if (!(await canModerate())) return json({ ok: false }, 403);
  // Next 開發環境會把 127.0.0.1 正規化成 localhost，以瀏覽器送來的 Host 核對來源。
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}` ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return json({ ok: false }, 403);
  const { action, ids, body } = await request.json().catch(() => null) ?? {};
  if (!Array.isArray(ids) || !ids.length || ids.length > PAGE_SIZE || new Set(ids).size !== ids.length ||
      ids.some(id => typeof id !== "string" || id.length !== 36)) return json({ ok: false }, 400);
  if (ids.length === 1 && (action === "keep" || action === "pin" || action === "unpin")) {
    return json({ changed: await managePublished(notesDb(), action, ids[0]) });
  }
  if (action === "reply" && ids.length === 1 && typeof body === "string" && body.trim() && body.length <= 2000) {
    return json({ changed: await reply(notesDb(), ids[0], body.trim()) });
  }
  if (action === "approved" || action === "rejected" || (action === "deleted" && ids.length === 1)) {
    return json({ changed: await moderate(notesDb(), action, ids) });
  }
  return json({ ok: false }, 400);
}
