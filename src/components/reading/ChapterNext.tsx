"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { LOCAL_ACTIVITY_CLEARED_EVENT } from "@/lib/logout-cleanup";
import { schoolSequence, schoolSequenceKey, subscribeSchoolSequence } from "@/lib/reading-position";

function subscribe(fn: () => void) {
  const unsubscribe = subscribeSchoolSequence(fn);
  window.addEventListener("pageshow", fn);
  window.addEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, fn);
  return () => {
    unsubscribe();
    window.removeEventListener("pageshow", fn);
    window.removeEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, fn);
  };
}
function current() {
  try { return sessionStorage.getItem(schoolSequenceKey); } catch { return null; }
}

export function ChapterNext({ ids, id, subject, query }: {
  ids: number[]; id: number; subject: string; query: string;
}) {
  const viewer = useViewer();
  const raw = useSyncExternalStore(subscribe, current, () => null);
  if (viewer.loading || viewer.authStatus === "unavailable") return null;
  const sequence = schoolSequence(raw, viewer.userId, viewer.activeSchoolPlans, subject, ids, id);
  const home = "/subjects/" + encodeURIComponent(subject);
  if (sequence.invalid) return <p className="my-6 text-ui">考試範圍已失效，<Link className="underline" href={home}>回科目</Link></p>;
  const next = sequence.next;
  const plan = sequence.plan;
  const href = next ? "/chapters/" + next + "?view=map" + (query && "&" + query)
    : plan ? "/plan?tab=school#school-plan-" + encodeURIComponent(plan.id) : home;
  return <div className="my-6 flex justify-end">
    <Link prefetch={false} href={href} className="py-2 font-semibold text-subj-deep hover:underline">
      {next ? plan ? "讀考試下一章" : "讀下一章" : plan ? "回到考試" : "回科目"} →
    </Link>
  </div>;
}
