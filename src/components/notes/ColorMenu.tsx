import { useState } from "react";
import { Button, IconButton, TextField } from "@/components/ui/primitives";
import { colors, defaultHex, normalizeHex, type Color, type Hex } from "@/lib/notes/format";
import { ink } from "./NoteBody";

const key = "notes:recent-colors";
function recent(): Hex[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(saved))
      return saved.filter((v): v is Hex => typeof v === "string" && normalizeHex(v) === v).slice(0, 6);
  } catch {
    /* 裝置停用儲存時仍可選色 */
  }
  return [];
}

export function ColorMenu({ active, apply }: { active?: Color; apply: (color?: Color) => void }) {
  const [history] = useState(recent);
  const [custom, setCustom] = useState(false);
  const [value, setValue] = useState<string>(() => normalizeHex(active ?? "") ?? history[0] ?? defaultHex);
  const hex = normalizeHex(value);
  function choose(next: Hex) {
    try {
      localStorage.setItem(key, JSON.stringify([next, ...history.filter((h) => h !== next)].slice(0, 6)));
    } catch {
      /* 不影響套用 */
    }
    apply(next);
  }
  return (
    <div className="space-y-2 border-b border-line p-2">
      <div className="flex flex-wrap gap-y-3 py-1.5">
        <Button className="min-w-11 px-2" variant={!active ? "gray" : "plain"} onClick={() => apply()}>
          預設
        </Button>
        {colors.map((c) => (
          <Button
            key={c}
            variant={active === c ? "gray" : "plain"}
            className={"min-w-11 px-2 " + ink[c]}
            onClick={() => apply(c)}
          >
            {c}
          </Button>
        ))}
        <Button
          className="px-2"
          variant={custom ? "gray" : "plain"}
          aria-expanded={custom}
          onClick={() => setCustom(!custom)}
        >
          自訂…
        </Button>
      </div>
      {custom && (
        <div className="flex items-start gap-2">
          <input
            type="color"
            aria-label="色盤"
            className="size-(--tap) shrink-0 cursor-pointer"
            value={hex ?? defaultHex}
            onChange={(e) => setValue(e.target.value.toUpperCase())}
          />
          <TextField
            label="Hex 色碼"
            hideLabel
            className="min-w-0 max-w-44 flex-1"
            value={value}
            placeholder="#RRGGBB"
            autoComplete="off"
            spellCheck={false}
            error={value && !hex ? "請輸入 #RGB 或 #RRGGBB" : undefined}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hex) choose(hex);
            }}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button variant="gray" className="my-1.5" disabled={!hex} onClick={() => hex && choose(hex)}>
            套用
          </Button>
        </div>
      )}
      {history.length > 0 && (
        <div>
          <p className="px-1 text-meta text-ink-muted">最近用過</p>
          <div className="flex flex-wrap">
            {history.map((c) => (
              <IconButton
                key={c}
                label={c}
                pressed={active === c}
                className="size-11 after:inset-0"
                onClick={() => choose(c)}
              >
                <span
                  className="size-6 rounded-full border border-line-strong"
                  style={{ backgroundColor: c }}
                />
              </IconButton>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
