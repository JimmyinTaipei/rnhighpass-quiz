// 只追蹤本文件內已看過的清單。重載文件已有新伺服器資料，不沿用其他分頁或 sessionStorage 的通知。
export type AnswerListPath = "/plan" | "/mistakes" | "/quiz";
type Visit = {
  owner: string;
  dirty: boolean;
  pending: number;
  refresh?: () => void;
};
const visits = new Map<AnswerListPath, Visit>();

export function watchAnswerReturn(
  path: AnswerListPath,
  owner: string,
  refresh: (claim: () => boolean) => void,
  setWaiting?: (waiting: boolean) => void,
) {
  let visit = visits.get(path);
  if (!visit || visit.owner !== owner) {
    visit = { owner, dirty: false, pending: 0 };
    visits.set(path, visit);
  }
  const current = visit;
  const check = () => {
    setWaiting?.(current.pending > 0 || current.dirty);
    if (!current.dirty || current.pending) return;
    // 返回的路由穩定後才領取。若在送出前就卸載，由下一次掛載接手。
    refresh(() => {
      if (current.refresh !== check || !current.dirty || current.pending) return false;
      current.dirty = false;
      setWaiting?.(false);
      return true;
    });
  };
  current.refresh = check;
  check();
  return () => {
    if (current.refresh !== check) return;
    current.refresh = undefined;
  };
}

// 送出當下記住已離開的頁面，讓「先返回、後收到回覆」也能更新。
// 等同時在途的答題都結束再合併刷新。原地作答、標記、刪除及跨分頁廣播不觸發。
export function beginAnswerWrite(owner: string) {
  const away = [...visits.values()].filter(v => v.owner === owner && !v.refresh);
  for (const v of away) v.pending++;
  return (written: boolean) => {
    for (const v of away) {
      v.pending--;
      if (written) v.dirty = true;
      v.refresh?.();
    }
  };
}
