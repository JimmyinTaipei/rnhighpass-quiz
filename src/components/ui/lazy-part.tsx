"use client";

import dynamic from "next/dynamic";
import { Component, useState, type ComponentType, type ReactNode } from "react";
import { Button, Notice } from "@/components/ui/primitives";
import { isChunkError } from "@/lib/chunk-error";

class ChunkBoundary extends Component<
  { children: ReactNode; onFail: () => void; onRetry: () => void },
  { error: unknown }
> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown) {
    if (isChunkError(error)) this.props.onFail();
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // 不是載入失敗就交給頁面的錯誤畫面
    if (!isChunkError(error)) throw error;
    return (
      <div role="alert">
        <Notice
          tone="warning"
          action={
            <Button
              variant="gray"
              onClick={() => {
                this.props.onRetry();
                this.setState({ error: null });
              }}
            >
              再試一次
            </Button>
          }
        >
          載入失敗，請確認網路後再試。仍無法開啟時，請重新整理頁面
        </Notice>
      </div>
    );
  }
}

/**
 * 按了才載入的區塊（留言、筆記、編輯器、回報表單）。
 * 斷網或網站剛更新時只在這一區顯示載入失敗，不會整頁換成錯誤畫面、弄丟作答與草稿。
 */
export function lazyPart<P extends object>(
  load: () => Promise<ComponentType<P>>,
  loading: ReactNode,
) {
  const create = () => dynamic<P>(load, { loading: () => loading });
  let latest = create();

  return function LazyPart(props: P) {
    const [Part, setPart] = useState(() => latest);
    return (
      <ChunkBoundary
        // 失敗的結果會被 React 記住，換一份新的才會再載入
        onFail={() => { if (latest === Part) latest = create(); }}
        onRetry={() => setPart(() => latest)}
      >
        <Part {...props} />
      </ChunkBoundary>
    );
  };
}
