"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Popover, useClosePopover } from "@/components/ui/overlays";
import { LINK_PILL } from "@/lib/ui";
import { FOCUS, buttonClass } from "@/components/ui/primitives";
import { loadDiseaseTagArticles, loadDiseaseTags } from "@/lib/disease-tag-index";
import { diseaseHistoryCountText } from "@/lib/question-sets";

export function DiseaseTagPopover({ tag }: { tag: string }) {
  return (
    <Popover
      label={tag}
      trigger={tag}
      triggerClassName={`${LINK_PILL} border border-line text-ink hover:bg-hover`}
    >
      <DiseaseTagDetails tag={tag} />
    </Popover>
  );
}

function DiseaseTagDetails({ tag }: { tag: string }) {
  const close = useClosePopover();
  const [count, setCount] = useState<number | null | undefined>(undefined);
  const [articles, setArticles] = useState<Awaited<ReturnType<typeof loadDiseaseTagArticles>> | null>(null);

  useEffect(() => {
    let active = true;
    void loadDiseaseTags().then(
      (rows) => { if (active) setCount(rows.find(([name]) => name === tag)?.[1] ?? null); },
      () => { if (active) setCount(null); },
    );
    void loadDiseaseTagArticles().then(
      (rows) => { if (active) setArticles(rows.filter(([, , tags]) => tags.includes(tag))); },
      () => { if (active) setArticles([]); },
    );
    return () => { active = false; };
  }, [tag]);

  return (
    <div className="grid gap-3">
      <div>
        <p className="text-ui font-semibold text-ink-strong">{tag}</p>
        <p className="text-meta text-ink-muted" role="status">
          {typeof count === "number" ? diseaseHistoryCountText(count) : count === null ? "暫時無法顯示題數" : "載入題數中…"}
        </p>
      </div>
      {articles && articles.length > 0 && (
        <ul className="grid gap-1">
          {articles.map(([slug, title]) => (
            <li key={slug}>
              <Link href={`/k/${slug}`} scroll={false} prefetch={false} onNavigate={close} className={`${FOCUS} inline-block rounded-chip py-1 text-ui font-medium text-blue-deep underline underline-offset-2`}>
                {title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/diseases/${encodeURIComponent(tag)}`} prefetch={false} onNavigate={close} className={buttonClass({ variant: "soft", block: true })}>
        看這個疾病的題目
      </Link>
    </div>
  );
}
