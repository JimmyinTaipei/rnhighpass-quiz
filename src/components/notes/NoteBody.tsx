import { parseNote, type Color } from "@/lib/notes/format";

export const ink: Record<Color, string> = {
  紅: "text-note-red",
  藍: "text-note-blue",
  綠: "text-note-green",
};

export function updatedAt(ms: number) {
  const d = new Date(ms + 8 * 3600000);
  return "更新於 " + (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + d.toISOString().slice(11, 16);
}

export function NoteBody({ body }: { body: string }) {
  return (
    <div className="min-w-0 flex-1 whitespace-pre-wrap text-body text-ink [overflow-wrap:anywhere]">
      {parseNote(body).map(({ bullet, runs }, i) => (
        <div key={i} className={bullet ? "ml-5 list-item list-disc" : undefined}>
          {!runs.length && <br />}
          {runs.map(({ text, bold, color }, j) => (
            <span key={j} className={color && ink[color]}>
              {bold ? <strong>{text}</strong> : text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
