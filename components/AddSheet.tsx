"use client";
// 「記一筆」底部彈窗：輸入文字交給 AI 分析

import { useState, type FormEvent, type RefObject } from "react";
import ItemList from "@/components/ItemList";
import type { ExpenseItem } from "@/lib/types";

// /api/analyze 的回應
type Result = { items?: ExpenseItem[]; saved?: boolean; error?: string };

// ref 讓主畫面開啟彈窗；onSaved 在儲存成功後通知主畫面
type Props = {
  ref: RefObject<HTMLDialogElement | null>;
  onSaved: (items: ExpenseItem[]) => void;
};

export default function AddSheet({ ref, onSaved }: Props) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  // 送出分析
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data: Result = await res.json();
      setResult(data);
      if (data.saved && data.items) {
        setText(""); // 清空，避免重複送出
        onSaved(data.items);
      }
    } catch {
      setResult({ error: "連線失敗，請稍後再試" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={() => setResult(null)}
      className="mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-app p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-foreground backdrop:bg-black/50"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">記一筆</h2>
        <button type="button" onClick={() => ref.current?.close()} className="p-2 text-muted">關閉</button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="記帳內容"
          placeholder="例如：昨天午餐 120 元，搭計程車 250"
          rows={3}
          maxLength={1000}
          className="w-full rounded-2xl bg-card p-4 text-base shadow-card"
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="w-full rounded-2xl bg-hero py-3.5 shadow-lg shadow-indigo-500/30 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "AI 分析中…" : "分析並儲存"}
        </button>
      </form>

      {/* 分析結果與提示 */}
      <div aria-live="polite" className="mt-3 space-y-3">
        {result?.error && <p className="text-red-600">⚠️ {result.error}</p>}
        {result?.saved && <p className="text-income">✅ 已儲存 {result.items?.length} 筆</p>}
        {result && !result.error && !result.saved && <p className="text-muted">沒有找到記帳內容，因此未儲存。</p>}
        {result?.saved && result.items && <ItemList items={result.items} />}
      </div>
    </dialog>
  );
}
