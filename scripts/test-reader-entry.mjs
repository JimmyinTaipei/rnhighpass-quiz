import test from "node:test";
import assert from "node:assert/strict";
import { chapterEntry, chapterEntryHref, resolveChapterReadingRoute } from "../src/lib/chapter-reading/policy.ts";

for (const [state, flags] of [["公開", [true,true]], ["部分", [true,false]], ["未放行", [false,false]]]) {
  test("94b 逐章分流 " + state, () => {
    flags.forEach((publicAvailable,i)=>{
      const id = i+1;
      const access = { chapterId:id, publicAvailable, hasPreviewArtifact:false, canShowPreviewEntry:false, chapterExists:true };
      const entry = chapterEntry(id,access);
      const href = chapterEntryHref(entry, "view=quiz&legacy=1&xchap=1&from=110-1&to=114-1&readFrom=9&reveal=1&focus=other&previewReading=1", "cr-intro");
      const path = "/chapters/"+id;
      assert.equal(entry.label,publicAvailable?"讀本章":"看考點");
      assert.equal(href,path+(publicAvailable?"?from=110-1&to=114-1&xchap=1#cr-intro":"?view=map&legacy=1&from=110-1&to=114-1&xchap=1"));
      const params=Object.fromEntries(new URL(href,"http://localhost").searchParams);
      assert.equal(resolveChapterReadingRoute(access,params).mode,publicAvailable?"public_reading":"legacy");
    });
  });
}
test("94b 有稿不代表放行，管理者保留停寫預覽",()=>{
  const access={ chapterId:1, chapterExists:true, publicAvailable:false, hasPreviewArtifact:true, canShowPreviewEntry:false };
  assert.equal(chapterEntry(1,access).readable,false);
  const admin={...access,canShowPreviewEntry:true};
  const entry=chapterEntry(1,admin);
  const params=Object.fromEntries(new URL(entry.href,"http://localhost").searchParams);
  assert.equal(resolveChapterReadingRoute(admin,params).disablePersonalWrites,true);
});

test("105a 收藏本保留整章、節點、原篇與失效目標", async () => {
  const { chapterSectionTarget, parseChapterSectionTarget, groupKnowledgeFavoritesWithLookup } =
    await import("../src/lib/knowledge-favorites.ts");
  const section = chapterSectionTarget(385, "t-5987");
  assert.deepEqual(parseChapterSectionTarget(section), { chapterId: 385, key: "t-5987" });
  assert.equal(parseChapterSectionTarget("chapter-385#x#y"), null);
  const rows = ["chapter-385", section, "sample#scope", "chapter-385#gone"].map(target => ({ target }));
  const result = groupKnowledgeFavoritesWithLookup(rows, {
    articles: { sample: { title: "測試" } },
    chapters: { "chapter-385": { href: "/chapters/385" }, [section]: { href: "/chapters/385#cr-385-section-t-5987" } },
    sectionOrder: [], hrefFor: slug => slug, previewFor: key => ({ key }),
  });
  assert.deepEqual(result.chapters.map(c => c.target), ["chapter-385", section]);
  assert.equal(result.groups[0].sections[0].key, "sample#scope");
  assert.deepEqual(result.missing, [{ target: "chapter-385#gone" }]);
});

test("105a 摘要依 ID 跳號，無摘要從一開始，子節、錨點與來源編號不變", async () => {
  const { registerHooks } = await import("node:module");
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "@/lib/topic-number") return {
        url: new URL("../src/lib/topic-number.ts", import.meta.url).href, shortCircuit: true,
      };
      return next(specifier, context);
    },
  });
  try {
    const { buildToc, displaySections } = await import("../src/components/learn/toc.ts");
    const section = (id, number, depth = 2) => ({ id, title: id, number, depth, children: [] });
    const first = { ...section("first", "二、"), children: [section("child", "(一)", 3)] };
    const sections = [section("summary", "一、"), first, section("next", "三、")];
    for (const render of [buildToc, displaySections]) {
      const result = render(sections);
      assert.deepEqual(result.map(s => s.number), ["", "一、", "二、"]);
      assert.deepEqual(result[1].children, first.children);
      assert.deepEqual(result.map(s => s.id), sections.map(s => s.id));
      assert.equal(render([first])[0].number, "一、");
      assert.equal(first.number, "二、");
    }
  } finally {
    hooks.deregister();
  }
});
