export const NOTES_PUBLIC = false;
export const NOTES_SCOPE_PUBLIC = {
  question: false,
  kb: false,
  table: false,
  free: false,
  highlight: false,
} as const;
export type NoteScope = keyof typeof NOTES_SCOPE_PUBLIC;
