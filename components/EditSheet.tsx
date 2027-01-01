"use client";
// 編輯帳目的底部彈窗

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CATEGORIES, type ExpenseItem } from "@/lib/types";

type Props = {
  item: ExpenseItem;
  onSave: (next: ExpenseItem) => Promise<string | null>; // 回傳錯誤訊息
  onClose: () => void;
};

// 表單欄位共用樣式
const field = "mt-1 block h-12 w-full rounded-xl bg-card px-3 text-base shadow-card";

export default function EditSheet({ item, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // 金額用字串保存，方便輸入中途清空
  const [form, setForm] = useState({ ...item, amount: String(item.amount) });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // 元件出現時開啟彈窗
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  // 儲存：成功就關閉，失敗顯示錯誤
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const message = await onSave({ ...form, amount: Number(form.amount) });
    setSaving(false);
    if (message) setError(message);
    else onClose();
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-app p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-foreground backdrop:bg-black/50"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">編輯帳目</h2>
        <button type="button" onClick={onClose} className="p-2 text-muted">取消</button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <label className="block">
          項目
          <input required maxLength={100} value={form.description} className={field}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <label className="block">
          金額（{form.currency}）
          <input required type="number" inputMode="decimal" min="0" step="any" value={form.amount} className={field}
            onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            類型
            <select value={form.type} className={field}
              onChange={(e) => setForm({ ...form, type: e.target.value as ExpenseItem["type"] })}>
              <option value="expense">支出</option>
              <option value="income">收入</option>
            </select>
          </label>
          <label className="block">
            分類
            <select value={form.category} className={field}
              onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseItem["category"] })}>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
        </div>
        <label className="block">
          日期
          <input required type="date" value={form.date} className={field}
            onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </label>
        {error && <p role="alert" className="text-red-600">⚠️ {error}</p>}
        <button type="submit" disabled={saving}
          className="w-full rounded-2xl bg-hero py-3.5 shadow-lg shadow-indigo-500/30 text-base font-semibold text-white disabled:opacity-50">
          {saving ? "儲存中…" : "儲存變更"}
        </button>
      </form>
    </dialog>
  );
}
