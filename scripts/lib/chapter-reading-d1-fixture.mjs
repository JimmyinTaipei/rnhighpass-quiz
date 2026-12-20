// 僅由 test-chapter-reading-http 的獨立 next start 子程序預載。
// 題組連結離開預覽後，舊版會讀取留言數與個人狀態，回空集合且拒絕所有異動。
if (process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:3581") throw new Error("非本機測試");
const db = {
  prepare(sql) {
    if (!/^\s*(SELECT|WITH)\b/i.test(sql) || /\b(UPDATE|DELETE|INSERT|REPLACE)\b/i.test(sql))
      throw new Error("唯讀替身不允許寫入");
    const limits = /note_settings/i.test(sql) ? { quota: 1048576, max: 8192 } : null;
    return {
      bind() { return this; },
      async all() { return { success: true, results: limits ? [limits] : [] }; },
      async first() { return limits; },
      async raw() { return []; },
    };
  },
  async batch(statements) { return Promise.all(statements.map(stmt => stmt.all())); },
};
globalThis[Symbol.for("__cloudflare-context__")] = { env: { NOTES_DB: db } };
