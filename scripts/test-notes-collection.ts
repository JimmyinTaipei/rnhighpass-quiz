import assert from "node:assert/strict";
import { clearMyNotes, notesDb } from "../src/lib/notes/db";
import { gzip, readNotes, readUsage, type Note } from "../src/lib/notes/repo";
import { notePage } from "../src/lib/notes/collection";
import { exportNotes, markdownBody } from "../src/lib/notes/export";
import { estimate } from "../src/lib/notes/quota";

export async function testCollection(sample: Note[]) {
  if (process.env.NODE_ENV !== "development") throw Error("local only");
  const user = "test-" + crypto.randomUUID();
  const db = notesDb();
  const times: number[] = [];
  try {
    const inserts = await Promise.all(
      Array.from({ length: 300 }, async (_, i) => {
        const n = sample[i % sample.length];
        const body = await gzip((i === 0 ? "唯一" : "") + n.body.repeat(10) + i);
        return db
          .prepare(
            "INSERT INTO notes(id,user_id,target_type,target_id,subject,body_gz,body_bytes,created_at,updated_at) VALUES (?,?,'question',?,?,?,?,?,?)",
          )
          .bind(crypto.randomUUID(), user, n.target_id, n.subject, body, body.byteLength, i, i);
      }),
    );
    for (let i = 0; i < 300; i += 50) await db.batch(inserts.slice(i, i + 50));
    const usage = await readUsage(db, user);
    assert.equal(usage.count, 300);
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      const result = notePage(await readNotes(db, user), { subject: "", text: "唯一", page: 1 });
      assert.equal(result.total, 1);
      JSON.stringify(result);
      times.push(Math.round(performance.now() - start));
    }
    const notes = await readNotes(db, user);
    const first = notePage(notes, { subject: "", text: "", page: 1 });
    assert.equal(first.rows.length, 20);
    assert.equal(first.rows[0].updated, 299);
    assert.equal(notePage(notes, { subject: "", text: "", page: 2 }).rows.length, 5);
    assert.equal(notePage(notes, { subject: "", text: "不存在", page: 1 }).total, 0);
    assert.equal(notePage(notes, { subject: "01_生解", text: "", page: 1 }).total, 1);
    assert(!markdownBody("<script>alert(1)</script> ![x](x)").includes("<script>"));
    assert.equal(estimate({ ...usage, quota: 0 }).remaining, 0);
    const file = await exportNotes(sample);
    assert.equal(file.markdown.match(/建立於/g)?.length, sample.length);
    assert.equal(file.markdown.match(/https:\/\/quiz.rnhighpass.com/g)?.length, 25);
    return { times, usage, file };
  } finally {
    await clearMyNotes(user);
  }
}
