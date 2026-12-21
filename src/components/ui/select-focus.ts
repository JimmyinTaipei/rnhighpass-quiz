// 觸控 Chrome 的原生選單在點按後仍可能符合 :focus-visible。
// 僅記住這次指標操作。離開、Tab 或用鍵盤操作時回到瀏覽器的焦點規則。
function reset(event: React.SyntheticEvent<HTMLElement>) {
  delete event.currentTarget.dataset.pointerSelect;
}

export const selectFocus = {
  onPointerDown(event: React.PointerEvent<HTMLElement>) {
    event.currentTarget.dataset.pointerSelect = "";
  },
  onBlur: reset,
  onKeyDown: reset,
};
