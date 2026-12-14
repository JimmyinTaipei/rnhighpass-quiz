export type Anchor = {
  slug: string;
  section_id: string;
  quote: string;
  prefix: string;
  suffix: string;
  start_offset: number;
  end_offset: number;
  content_hash: string;
};

export function normalizeText(raw: string) {
  return raw.replace(/\s+/gu, " ").trim();
}

// 位移和 DOM Range 一樣用 UTF-16，字數上限及上下文則以 Unicode 碼點計算。
export function sectionText(id: string, raw: string) {
  const text = normalizeText(raw);
  // 兩個 32-bit 累加器只用來加速，命中仍須核對原文與上下文。
  let a = 2166136261, b = 5381;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ text.charCodeAt(i);
  }
  const hash = [a, b].map(n => (n >>> 0).toString(16).padStart(8, "0")).join("");
  return { id, text, hash };
}
type Section = ReturnType<typeof sectionText>;

function context(text: string, start: number, end: number) {
  return {
    prefix: Array.from(text.slice(Math.max(0, start - 64), start)).slice(-32).join(""),
    suffix: Array.from(text.slice(end, end + 64)).slice(0, 32).join(""),
  };
}

export function createAnchor(slug: string, section: Section, start: number, end: number, endSection: string): Anchor | null {
  if (!slug || !section.id || endSection !== section.id || !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) || start < 0 || end > section.text.length || start >= end || end - start > 800) return null;
  const quote = section.text.slice(start, end);
  if (!quote.trim() || quote !== quote.trim() || Array.from(quote).length > 400 || /[\uD800-\uDFFF]/u.test(quote)) return null;
  return {
    slug, section_id: section.id, quote, ...context(section.text, start, end),
    start_offset: start, end_offset: end, content_hash: section.hash,
  };
}

// 只容忍全半形標點，不摺疊數字、單位、大小寫或醫學符號。
function punctuation(text: string) {
  return text.replace(/[，：；！？（）［］]/gu, c => c.normalize("NFKC"));
}

function adjacent(expected: string, actual: string, before: boolean) {
  const a = Array.from(punctuation(expected)), b = Array.from(punctuation(actual));
  if (before) { a.reverse(); b.reverse(); }
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return { matched: n, length: a.length };
}

type Hit = { section_id: string; start_offset: number; end_offset: number };
type Result = ({ kind: "located" } & Hit) | { kind: "orphan" };
const orphan = { kind: "orphan" } as const;

export function locateAnchor(anchor: Anchor, slug: string, sections: readonly Section[]): Result {
  if (anchor.slug !== slug || !anchor.quote || normalizeText(anchor.quote) !== anchor.quote) return orphan;
  const same = sections.filter(s => s.id === anchor.section_id);
  if (same.length > 1) return orphan;
  const { start_offset: start, end_offset: end, quote } = anchor;
  const original = same[0];
  if (original?.hash === anchor.content_hash) {
    const check = createAnchor(slug, original, start, end, original.id);
    return check && check.quote === quote && check.prefix === anchor.prefix && check.suffix === anchor.suffix
      ? { kind: "located", section_id: original.id, start_offset: start, end_offset: end } : orphan;
  }

  // 原段還在就不跨段猜測。掃描重疊出現的位置，位移永遠不作為平手裁決。
  let best: Hit | undefined;
  let high = -1, runnerUp = -1;
  const needle = punctuation(quote);
  for (const s of original ? same : sections) {
    const text = punctuation(s.text);
    for (let pos = text.indexOf(needle); pos >= 0; pos = text.indexOf(needle, pos + 1)) {
      const stop = pos + quote.length;
      const { prefix, suffix } = context(s.text, pos, stop);
      const left = adjacent(anchor.prefix, prefix, true);
      const right = adjacent(anchor.suffix, suffix, false);
      const total = left.length + right.length;
      const matched = left.matched + right.matched;
      const exact = s.text.slice(pos, stop) === quote;
      const score = total ? matched / total : Number(s.text === quote);
      // 改名或合併要求完整上下文；短詞不能只靠一兩字就跨段搬家。
      const strong = matched === total && (total >= 8 || (s.text === quote && Array.from(quote).length >= 8));
      const reliable = original && exact
        ? score >= 0.8 && (matched >= 6 || (matched === total && Array.from(quote).length >= 8)) &&
          [left, right].every(side => side.matched >= Math.min(side.length, 3))
        : strong && (original || exact);
      if (score > high) {
        runnerUp = high;
        high = score;
        best = reliable ? { section_id: s.id, start_offset: pos, end_offset: stop } : undefined;
      } else runnerUp = Math.max(runnerUp, score);
    }
  }
  return best && high - runnerUp >= 0.15 ? { kind: "located", ...best } : orphan;
}
