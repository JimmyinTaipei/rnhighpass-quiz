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
