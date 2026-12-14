export const NOTES_PUBLIC = true;
export const NOTES_SCOPE_PUBLIC = {
  question: true,
  kb: true,
  table: true,
  free: true,
  highlight: false,
} as const;
export type NoteScope = keyof typeof NOTES_SCOPE_PUBLIC;
