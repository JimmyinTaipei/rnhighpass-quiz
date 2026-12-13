export const noteTypes = ["question", "kb", "table", "free"] as const;
export type NoteType = typeof noteTypes[number];
export function isNoteType(value: unknown): value is NoteType {
  return noteTypes.some(type => type === value);
}

export const sourceLabels = { question: "題目", kb: "知識庫", table: "表格", free: "自由筆記" } as const;

export function noteSourceKey(type: NoteType, id: string) {
  return type + ":" + id;
}
