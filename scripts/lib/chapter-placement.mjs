import assert from "node:assert/strict";

// 同題只有一個題庫位置。編排的 sharedAt 不會建立第二個收題位置。
export function placements(chapter, topics, data, cross) {
  const label = chapter.full_title;
  assert.equal(data.chapter_id, chapter.id, label);
  const byKey = new Map(topics.map(t => [t.natural_key, t]));
  const byId = new Map(topics.map(t => [t.id, t]));
  assert(byKey.size === topics.length && byId.size === topics.length, label + " 重複 topic");
  assert.deepEqual([...data.topics].sort((a,b) => a.id-b.id), [...topics].sort((a,b) => a.id-b.id), label + " topics 不符");
  const positions = new Map();
  const counts = new Map(topics.map(t => [t.id, { main: [], cross: [] }]));
  function put(id, topic, kind) {
    assert(topic, label + " 題號找不到節 " + id);
    const location = kind + " " + topic.natural_key;
    assert(!positions.has(id), label + " 重複題 " + id + " " + positions.get(id) + " / " + location);
    positions.set(id, location);
    counts.get(topic.id)[kind].push(id);
  }
  for (const q of data.questions) put(q.id, byId.get(q.topic_id), "main");
  const remaining = new Set(data.cross_questions.map(q => q.id));
  assert.equal(remaining.size, data.cross_questions.length, label + " 跨章題庫重複");
  for (const [key, ids] of Object.entries(cross)) {
    assert(byKey.has(key), label + " 跨章節不存在 " + key);
    for (const id of ids) {
      put(id, byKey.get(key), "cross");
      assert(remaining.delete(id), label + " 缺跨章題 " + id + " " + key);
    }
  }
  assert(!remaining.size, label + " 跨章題未定位 " + [...remaining]);
  for (const t of topics) {
    if (t.parent_topic_id == null) continue;
    const parent = byId.get(t.parent_topic_id);
    assert(parent && parent.parent_topic_id === null, label + " 父節錯誤 " + t.natural_key);
    for (const kind of ["main", "cross"]) counts.get(parent.id)[kind].push(...counts.get(t.id)[kind]);
  }
  return counts;
}
