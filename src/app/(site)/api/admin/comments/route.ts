import { canModerate } from "@/lib/comments/access";
import { actions, subkinds, kinds, statuses, type Status } from "@/lib/comments/config";
import { banAuthor, moderate, reply, reviewPage } from "@/lib/comments/repo";
import { contactError } from "@/lib/comments/validation";
import { notesDb } from "@/lib/notes/db";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  if (!(await canModerate())) return json({ ok: false }, 403);
  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "hidden";
  const kind = params.get("kind") ?? "";
  const subkind = params.get("subkind") ?? "";
  if (subkind && (kind === "question" || !Object.hasOwn(subkinds, subkind))) return json({ ok: false }, 400);
  if (kind && !Object.hasOwn(kinds, kind)) return json({ ok: false }, 400);
  const action = params.get("action") ?? "";
  const day = params.get("day") ?? "";
  const start = day ? Date.parse(day + "T00:00:00+08:00") : undefined;
  if ((action && !Object.hasOwn(actions, action)) ||
      (day && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(start) ||
        new Date(day).toISOString().slice(0, 10) !== day))) return json({ ok: false }, 400);
  const search = params.get("q")?.trim() ?? "";
  const page = Number(params.get("page") ?? 0);
  if (!Object.hasOwn(statuses, status) || search.length > 80 ||
      !Number.isSafeInteger(page) || page < 0 || page > 100000) return json({ ok: false }, 400);
  return json(await reviewPage(notesDb(), status as Status, search, page, kind, subkind,
    params.get("unanswered") === "1", params.get("total") !== "0", action, start));
}

export async function POST(request: Request) {
  if (!(await canModerate())) return json({ ok: false }, 403);
  // Next 開發環境會把 127.0.0.1 正規化成 localhost，以瀏覽器送來的 Host 核對來源。
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}` ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return json({ ok: false }, 403);
  const { action, id, body, purge } = await request.json().catch(() => null) ?? {};
  if (typeof id !== "string" || (id.length !== 36 && !(action === "unban" && id.length === 32))) return json({ ok: false }, 400);
  if (action === "restore" || action === "pin" || action === "unpin" || action === "deleted" || action === "unban") {
    return json({ changed: await moderate(notesDb(), action, id) });
  }
  if (typeof body !== "string" || body.length > 2000 || contactError(body)) return json({ ok: false }, 400);
  if (action === "reply" && body.trim()) {
    return json({ changed: await reply(notesDb(), id, body.trim()) });
  }
  if (action === "ban" && typeof purge === "boolean" && body.length <= 200 && !/[\r\n]/.test(body)) {
    return json({ changed: await banAuthor(notesDb(), id, body.trim(), purge) });
  }
  return json({ ok: false }, 400);
}
