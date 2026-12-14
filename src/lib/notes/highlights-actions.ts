"use server";

import { withNotes } from "./access";
import {
  insertHighlight, readHighlights, recolorHighlight, removeHighlight,
  type HighlightInput, type HighlightColor, type MarkRef,
} from "./highlights-repo";

export async function getArticleHighlights(slug: string, expectedUserId: string) {
  return withNotes("highlight", (db, user) => readHighlights(db, user, slug), false, expectedUserId ?? "");
}

export async function addHighlight(input: HighlightInput, expectedUserId: string) {
  return withNotes("highlight", (db, user) => insertHighlight(db, user, input), false, expectedUserId ?? "");
}

export async function changeHighlightColor(ref: MarkRef, color: HighlightColor, expectedUserId: string) {
  return withNotes("highlight", (db, user) => recolorHighlight(db, user, ref, color), false, expectedUserId ?? "");
}

export async function deleteHighlight(ref: MarkRef, expectedUserId: string) {
  return withNotes("highlight", (db, user) => removeHighlight(db, user, ref), false, expectedUserId ?? "");
}
