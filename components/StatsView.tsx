// 統計分頁：各類別支出（金額由大到小）；年統計另列各月支出。依幣別分開
import type { ExpenseItem } from "@/lib/types";
import { ICONS, money, sumByCurrency } from "@/lib/format";

type Props = {
  items: ExpenseItem[];
  year?: string; // 有值代表年統計
  onSelectMonth: (month: string) => void; // 參數格式 YYYY-MM
};

export default function StatsView({ items, year, onSelectMonth }: Props) {
  // 各幣別支出總額
  const totals = sumByCurrency(items, "expense");

  if (totals.length === 0) {
    return <p className="py-16 text-center text-muted">{year ? "這一年" : "這個月"}還沒有支出</p>;
  }

  return (
    <div className="space-y-4 px-4 py-4">
      {totals.map(([currency, total]) => {
        // 依類別加總
        const sums = new Map<ExpenseItem["category"], number>();
        for (const item of items) {
          if (item.type !== "expense" || item.currency !== currency) continue;
          sums.set(item.category, (sums.get(item.category) ?? 0) + item.amount);
        }
        const rows = [...sums].sort((a, b) => b[1] - a[1]);

        // 年統計：1 到 12 月各自的支出
        const months = year
          ? Array.from({ length: 12 }, (_, i) => {
              const month = `${year}-${String(i + 1).padStart(2, "0")}`;
              const sum = items
                .filter((item) => item.type === "expense" && item.currency === currency && item.date.startsWith(month))
                .reduce((acc, item) => acc + item.amount, 0);
              return { month, label: `${i + 1} 月`, sum };
            })
          : [];
        const monthMax = Math.max(...months.map((m) => m.sum), 1);

        return (
          <div key={currency} className="space-y-4">
          {year && (
            <section className="rounded-3xl bg-card p-5 shadow-card">
              <h2 className="font-semibold">各月支出{currency !== "TWD" && `（${currency}）`}</h2>
              <p className="text-sm text-muted">點月份看該月統計</p>
              <ul className="mt-2">
                {months.map(({ month, label, sum }) => (
                  <li key={month}>
                    <button type="button" onClick={() => onSelectMonth(month)}
                      className="flex min-h-10 w-full items-center gap-2 text-sm">
                      <span className="w-10 shrink-0 text-left">{label}</span>
                      <span aria-hidden className="h-2 flex-1 rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-bar" style={{ width: `${(sum / monthMax) * 100}%` }} />
                      </span>
                      <span className={`w-20 shrink-0 text-right tabular-nums ${sum ? "font-semibold" : "text-muted"}`}>
                        {money(sum, currency)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="rounded-3xl bg-card p-5 shadow-card">
            <h2 className="font-semibold">各類別支出{currency !== "TWD" && `（${currency}）`}</h2>
            <p className="text-sm text-muted">合計 {money(total, currency)}</p>
            <ul className="mt-4 space-y-4">
              {rows.map(([category, sum]) => (
                <li key={category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span><span aria-hidden>{ICONS[category]}</span> {category}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{money(sum, currency)}</span>
                      <span className="ml-2 inline-block w-10 text-right text-muted">
                        {total ? Math.round((sum / total) * 100) : 0}%
                      </span>
                    </span>
                  </div>
                  {/* 長度相對於最大類別 */}
                  <div aria-hidden className="mt-2 h-2 rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-bar" style={{ width: `${(sum / (rows[0][1] || 1)) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
          </div>
        );
      })}
    </div>
  );
}
