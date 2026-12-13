import assert from "node:assert/strict";
import { notesDb, clearMyNotes } from "../src/lib/notes/db";
import { save, remove, readUsage, readNotes, gzip } from "../src/lib/notes/repo";
import * as actions from "../src/lib/notes/actions";

export async function testNotes() {
  if (process.env.NODE_ENV !== "development") throw Error("local only");
  const output: string[] = [];
  const user = "test-" + crypto.randomUUID(), other = "test-" + crypto.randomUUID();
  const q = "105-1_BM_001";
  const db = notesDb();
  async function verify(count: number) {
    const u = await readUsage(db,user);
    const total = await db.prepare("SELECT count(*) AS n, coalesce(sum(length(body_gz)),0) AS b FROM notes WHERE user_id = ?")
      .bind(user).first<{n:number;b:number}>();
    assert.deepEqual(total,{n:count,b:u.bytes});
    assert.equal(u.count,count);
    output.push("count="+count+" bytes="+u.bytes+" OK");
  }
  const disabled = await Promise.all([actions.getMyNotedQuestionIds(),actions.getTargetNotes("question",q),actions.saveNote("question",q,"x"),actions.deleteNote("question","x"),actions.getNoteUsage()]);
  assert(disabled.every(r => !r.ok && r.reason==="not_allowed"));
  output.push("5 actions: not_allowed");
  try {
    const added = await save(db,user,q,"記得再複習");
    assert(added.ok);
    await verify(1);
    const id = added.note.id;
    assert.equal((await readNotes(db,user,q))[0].body,"記得再複習");
    await verify(1);
    assert.deepEqual(await readNotes(db,other,q),[]);
    assert.equal((await save(db,other,q,"修改",id)).ok,false);
    await remove(db,other,id);
    assert.equal((await readNotes(db,user,q))[0].body,"記得再複習");
    output.push("cross-user read/edit/delete blocked");
    assert((await save(db,user,q,"**記得**再複習，補充第二次的錯題",id)).ok);
    await verify(1);
    await remove(db,user,id);
    await verify(0);
    const limit = async (n:number) => db.prepare("INSERT OR REPLACE INTO note_quota_overrides VALUES (?,?)").bind(user,n).run();
    await limit(40);
    const both = await Promise.all([save(db,user,q,"abcdef"),save(db,user,q,"abcdef")]);
    assert.equal(both.filter(r=>r.ok).length,1);
    await verify(1);
    const existing = (await readNotes(db,user))[0];
    await limit(1);
    for (const [result,reason] of [
      [await save(db,user,q,"字".repeat(2731)),"too_long"],
      [await save(db,user,"nonexistent","a"),"bad_target"],
      [await save(db,user,q,"a"),"quota"],
      [await save(db,user,q,"字".repeat(100),existing.id),"quota"]
    ] as const) {
      assert(!result.ok && result.reason===reason);
      output.push(reason);
    }
    assert((await save(db,user,q,"a",existing.id)).ok);
    await verify(1);
    assert((await clearMyNotes(user)).ok);
    await verify(0);
    assert.equal((await readUsage(db,user)).quota,1048576);
    assert((await clearMyNotes(user,()=>undefined as unknown as D1Database)).ok);
    assert(!(await clearMyNotes(user,()=>({} as D1Database))).ok);
    output.push("clear 3 tables / missing binding / error OK");
    const sample = "這一題做錯是因為沒有先找出題幹中的關鍵詞，看到選項就急著作答。\n- **第一次**先把問法圈起來，注意是正確或錯誤\n- {藍|第二次}把每個選項的理由寫出來，對照詳解確認理解\n- 最後再回到課本，整理類似的觀念，看看是否可以用自己的話說清楚。下週複習時，記得先遮住答案，試著回想上次的思路，把還不熟悉的地方重新標記，並比較相近的題目。";
    output.push("sample "+new Blob([sample]).size+" -> "+(await gzip(sample)).byteLength);
    return output;
  } finally {
    await clearMyNotes(user);
    await clearMyNotes(other);
  }
}
