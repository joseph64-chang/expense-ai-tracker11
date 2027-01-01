// 帳目清單
import type { ExpenseItem } from "@/lib/types";
import { ICONS, money, TINTS } from "@/lib/format";

type Row = ExpenseItem & { id?: string; userName?: string; canEdit?: boolean };

// 有傳 onEdit、onDelete 且有權限（canEdit）時才顯示按鈕
type Props = {
  items: Row[];
  onEdit?: (item: Row) => void;
  onDelete?: (item: Row) => void;
};

export default function ItemList({ items, onEdit, onDelete }: Props) {
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={item.id ?? index} className="rounded-2xl bg-card p-3 shadow-card">
          <div className="flex items-center gap-3">
          <span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${TINTS[item.category] ?? "bg-slate-100"}`}>
            {ICONS[item.category] ?? "📌"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words font-medium">{item.description}</p>
            <p className="text-xs text-muted">{item.category}{item.userName && ` · ${item.userName} 記`}</p>
          </div>
          <p className={`whitespace-nowrap font-semibold tabular-nums ${item.type === "income" ? "text-income" : ""}`}>
            {item.type === "income" ? "+" : "-"}{money(item.amount, item.currency)}
          </p>
          </div>
          {onEdit && onDelete && item.canEdit && (
            <div className="mt-2 flex justify-end gap-1 border-t border-slate-100 pt-2 text-xs">
              <button type="button" onClick={() => onEdit(item)} aria-label={`編輯 ${item.description}`}
                className="min-h-10 rounded-full px-4 font-medium text-brand hover:bg-indigo-50">✏️ 編輯</button>
              <button type="button" onClick={() => onDelete(item)} aria-label={`刪除 ${item.description}`}
                className="min-h-10 rounded-full px-4 font-medium text-rose-600 hover:bg-rose-50">🗑️ 刪除</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
