"use client";
// 記帳 App 主畫面：月份切換、日期列、明細／統計分頁與底部選單

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import AuthScreen from "@/components/AuthScreen";
import AddSheet from "@/components/AddSheet";
import DateStrip from "@/components/DateStrip";
import EditSheet from "@/components/EditSheet";
import ItemList from "@/components/ItemList";
import StatsView from "@/components/StatsView";
import type { CurrentUser, ExpenseItem } from "@/lib/types";
import { money, sumByCurrency } from "@/lib/format";

// 帳目加上後端給的 id、記帳人與權限
type Item = ExpenseItem & { id: string; userName: string; canEdit: boolean };
// 某段期間的讀取結果；period 為 "2026-12"（月）或 "2026"（年）
type PeriodData = { period: string; items: Item[]; error?: string };

// useSyncExternalStore 需要的訂閱函式；日期不需監聽，所以什麼都不做
const subscribe = () => () => {};
const getToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });

// 進入點：確認登入狀態後顯示登入畫面或帳本
export default function ExpenseApp() {
  // 日期只在瀏覽器端取得，避免預先產生的頁面寫死某一天
  const today = useSyncExternalStore(subscribe, getToday, () => "");
  // undefined=確認中、null=未登入
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => setUser(res.ok ? (await res.json()).user : null))
      .catch(() => setUser(null));
  }, [attempt]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAttempt((n) => n + 1); // 重新向伺服器確認登入狀態
  }

  if (!today || user === undefined) return <p className="p-10 text-center text-muted">載入中…</p>;
  if (!user) return <AuthScreen onSuccess={() => setAttempt((n) => n + 1)} />;
  return (
    <Ledger key={user.id} today={today} user={user} onLogout={logout} onExpired={() => setUser(null)} />
  );
}

// 帳本本體
type LedgerProps = {
  today: string;
  user: CurrentUser;
  onLogout: () => void;
  onExpired: () => void; // 登入失效時回到登入畫面
};

function Ledger({ today, user, onLogout, onExpired }: LedgerProps) {
  // 目前選取的日期
  const [selected, setSelected] = useState(today);
  // 目前分頁
  const [tab, setTab] = useState<"list" | "stats">("list");
  // 統計分頁的範圍：月或年
  const [range, setRange] = useState<"month" | "year">("month");
  // 目前期間的資料
  const [data, setData] = useState<PeriodData | null>(null);
  // 數字加一就會重新讀取資料
  const [version, setVersion] = useState(0);
  // 正在編輯的帳目，null 代表沒有
  const [editing, setEditing] = useState<Item | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const month = selected.slice(0, 7);
  const yearly = tab === "stats" && range === "year";
  const period = yearly ? month.slice(0, 4) : month;
  const periodLabel = yearly ? `${period} 年` : `${Number(month.slice(5))} 月`;

  // 期間改變或資料異動時重新讀取；切換時取消上一個請求
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/expenses?${yearly ? "year" : "month"}=${period}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 401) return onExpired();
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setData({ period, items: json.items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setData({ period, items: [], error: "讀取失敗" });
      });
    return () => controller.abort();
    // onExpired 每次重繪都是新函式，不列入相依，避免重複讀取
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, yearly, version]);

  // 手上的資料不是目前期間，就視為載入中
  const loading = data?.period !== period;
  const items = loading ? [] : data.items;
  const dayItems = items.filter((item) => item.date === selected);
  const expense = sumByCurrency(items, "expense");
  const income = sumByCurrency(items, "income");
  const dayExpense = sumByCurrency(dayItems, "expense");
  // 多幣別時用 + 串接顯示
  const format = (sums: [string, number][]) =>
    sums.length ? sums.map(([c, v]) => money(v, c)).join(" + ") : "$0";

  // 修改或刪除一筆，成功回傳 null，失敗回傳錯誤訊息
  async function send(item: Item, next?: ExpenseItem) {
    const { id, ...before } = item;
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: next ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ before, item: next }),
      });
      // 資料已在別處變動時也要重新讀取
      if (res.ok || res.status === 409) setVersion((v) => v + 1);
      return res.ok ? null : ((await res.json()).error as string);
    } catch {
      return "連線失敗，請稍後再試";
    }
  }

  // 刪除前先請使用者確認
  async function remove(item: Item) {
    if (!window.confirm(`確定刪除「${item.description}」${money(item.amount, item.currency)}？刪除後無法復原。`)) return;
    const message = await send(item);
    if (message) window.alert(message);
  }

  // 切換月份：回到本月時選今天，其他月份選 1 號
  function changeMonth(step: number) {
    const [y, m] = month.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1 + step, 1)).toISOString().slice(0, 7);
    setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col bg-app">
      {/* 頂部：月份切換與本月合計 */}
      <header className="px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-hero font-bold text-white">
            {[...user.name][0]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-xs text-muted">{user.role === "admin" ? "管理員" : "成員"}</p>
          </div>
          <button type="button" onClick={onLogout} className="min-h-10 rounded-full bg-card px-4 text-sm text-muted shadow-card">登出</button>
        </div>
        <div className="mt-3 rounded-3xl bg-hero px-4 pb-4 pt-2 text-white shadow-xl shadow-indigo-500/25">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => changeMonth(yearly ? -12 : -1)} aria-label={yearly ? "上一年" : "上個月"} className="size-10 rounded-full bg-white/15 text-2xl">‹</button>
          <h1 className="font-semibold">{yearly ? periodLabel : `${month.replace("-", " 年 ")} 月`}</h1>
          <button type="button" onClick={() => changeMonth(yearly ? 12 : 1)} aria-label={yearly ? "下一年" : "下個月"} className="size-10 rounded-full bg-white/15 text-2xl">›</button>
        </div>
        <p className="mt-2 text-sm text-white/85">{periodLabel}支出</p>
        <p className="text-4xl font-bold tracking-tight tabular-nums">{loading ? "…" : format(expense)}</p>
        <p className="mt-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm">{periodLabel}收入 {loading ? "…" : format(income)}</p>
        </div>
      </header>

      {/* 中間可捲動的內容區 */}
      <main className="flex-1 overflow-y-auto">
        {data?.error && !loading && (
          <p className="p-4 text-center text-red-600">
            {data.error}{" "}
            <button type="button" className="underline" onClick={() => setVersion((v) => v + 1)}>重試</button>
          </p>
        )}
        {tab === "stats" && (
          <div className="mx-4 mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-card p-1 shadow-card">
            {(["month", "year"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={range === key}
                onClick={() => setRange(key)}
                className={`min-h-10 rounded-xl text-sm ${range === key ? "bg-hero font-bold text-white" : "text-muted"}`}
              >
                {key === "month" ? "月統計" : "年統計"}
              </button>
            ))}
          </div>
        )}
        {tab === "list" ? (
          <>
            <DateStrip
              selected={selected}
              today={today}
              marked={new Set(items.map((item) => item.date))}
              onSelect={setSelected}
            />
            <section className="px-4 pb-4">
              <div className="mb-2 flex justify-between text-sm text-muted">
                <h2>{Number(selected.slice(5, 7))} 月 {Number(selected.slice(8))} 日</h2>
                <p>支出 {format(dayExpense)}</p>
              </div>
              {loading ? (
                <p className="py-10 text-center text-muted">載入中…</p>
              ) : dayItems.length ? (
                <ItemList
                  items={dayItems}
                  onEdit={(item) => setEditing(item as Item)}
                  onDelete={(item) => remove(item as Item)}
                />
              ) : (
                <p className="py-10 text-center text-muted">這天沒有記帳</p>
              )}
            </section>
          </>
        ) : loading ? (
          <p className="py-10 text-center text-muted">載入中…</p>
        ) : (
          <StatsView
            items={items}
            year={yearly ? period : undefined}
            onSelectMonth={(picked) => {
              setSelected(picked === today.slice(0, 7) ? today : `${picked}-01`);
              setRange("month");
            }}
          />
        )}
      </main>

      {/* 底部選單：明細、記一筆、統計 */}
      <nav className="grid grid-cols-3 items-center rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(30_35_90/0.18)]">
        {(["list", "add", "stats"] as const).map((key) =>
          key === "add" ? (
            <button
              key={key}
              type="button"
              onClick={() => sheet.current?.showModal()}
              aria-label="記一筆"
              className="-mt-7 size-16 justify-self-center rounded-full border-4 border-app bg-hero text-3xl text-white shadow-lg shadow-indigo-500/40"
            >
              +
            </button>
          ) : (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-current={tab === key ? "page" : undefined}
              className={`py-3 text-sm ${tab === key ? "font-bold text-brand" : "text-muted"}`}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="mx-auto mb-1 size-6 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
                <path d={key === "list" ? "M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" : "M5 20v-8M12 20V4M19 20v-11"} />
              </svg>
              {key === "list" ? "明細" : "統計"}
            </button>
          ),
        )}
      </nav>

      {editing && (
        <EditSheet
          key={editing.id}
          item={editing}
          onClose={() => setEditing(null)}
          onSave={async (next) => {
            const message = await send(editing, next);
            if (!message) setSelected(next.date); // 跳到修改後的日期
            return message;
          }}
        />
      )}

      {/* 新增帳目彈窗 */}
      <AddSheet
        ref={sheet}
        onSaved={(saved) => {
          if (saved[0]) setSelected(saved[0].date);
          setVersion((v) => v + 1);
          // 儲存前的舊資料先清掉，重新讀取
          setData(null);
        }}
      />
    </div>
  );
}
