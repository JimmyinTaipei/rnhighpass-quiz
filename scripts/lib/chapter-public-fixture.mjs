// 在獨立暫存目錄測已開章的實際路由。只取公開題庫，完全不讀 DEV 私稿。
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { placements } from "./chapter-placement.mjs";

export function createFixture() {
  mkdirSync(".review", { recursive:true });
  const dir = mkdtempSync(".review/r3-test-");
  const json = path => JSON.parse(readFileSync(path, "utf8"));
  const write = (path, v) => writeFileSync(join(dir,path), typeof v === "string" ? v : JSON.stringify(v));
  for (const path of ["package.json","tsconfig.json","postcss.config.mjs","src","public"]) {
    cpSync(path, join(dir,path), { recursive:true, filter: p=>!p.startsWith("src/lib/chapter-reading/generated") });
  }
  write("next.config.mjs", "export default {devIndicators:false,turbopack:{root:"+JSON.stringify(resolve("."))+"}};");
  mkdirSync(join(dir, "src/lib/chapter-reading/generated"), { recursive: true });
  write("src/lib/chapter-reading/generated/section-links.json", {});
  write("src/lib/chapter-reading/generated.ts", "export const privateChapters:Record<string,never> = {};");
  write("src/lib/chapter-reading/config.ts",readFileSync("src/lib/chapter-reading/config.ts","utf8")
    .replace("PUBLIC = false","PUBLIC = true").replace("RENDERER_READY = false","RENDERER_READY = true"));
  const chapters = {};
  for (const chapterId of [390,397,400]) {
    const data = json("public/content-data/chapters/"+chapterId+".json");
    const chapter = json("public/content-data/meta.json").chapters.find(c=>c.id===chapterId);
    const byTopic = placements(chapter,data.topics,data,json("src/data/cross-placement.json")[chapter.full_title] ?? {});
    const stamp = { chapterId, version:1, revision:"local", sourceDigest:"test-"+chapterId };
    const folder = "public/chapter-reading/"+chapterId+"/local/";
    mkdirSync(join(dir,folder),{ recursive:true });
    chapters[chapterId] = stamp;
    const sections = [];
    for (const top of data.topics.filter(t=>!t.parent_topic_id)) {
      const key = "topic-"+top.id;
      const rows = [top,...data.topics.filter(t=>t.parent_topic_id===top.id)].map(t=>{
        const practiceIds = t.id===7297 ? ["105-2_FA_012"] : [];
        sections.push({ ...byTopic.get(t.id), practiceIds, topicId:t.id, title:t.heading_text,
          group:key, key:"topic-"+t.id, parent:t===top ? null : key, id:"cr-"+chapterId+"-section-topic-"+t.id });
        return { key:"topic-"+t.id, transition:[], extensions:[], blocks:[] };
      });
      write(folder+key+".json",{...stamp,key,rows});
    }
    write(folder+"manifest.json",{...stamp,status:"approved",intro:[],sections,anchors:{}});
  }
  write("src/data/chapter-reading/index.json",{schemaVersion:1,chapters});
  return {dir, cleanup:()=>rmSync(dir,{recursive:true,force:true})};
}
