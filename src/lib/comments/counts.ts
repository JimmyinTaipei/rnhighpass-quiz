"use server";

import { notesDb } from "../notes/db";
import { createClient } from "../supabase-server";
import { canModerate } from "./access";
import { reviewCount } from "./repo";

export async function getReviewCounts() {
  if (!(await canModerate())) return null;
  const supabase = await createClient();
  const [reports, comments] = await Promise.allSettled([
    supabase.from("error_reports").select("id", { count: "exact", head: true }).eq("status", "new"),
    reviewCount(notesDb()),
  ]);
  return {
    "/admin/reports": reports.status === "fulfilled" ? reports.value.count : null,
    "/admin/comments": comments.status === "fulfilled" ? comments.value : null,
  };
}
