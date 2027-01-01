"use client";

// 登入前的 landing page：產品介紹 + 登入／註冊表單
import { useRef, useState, type FormEvent } from "react";

type Mode = "login" | "register";

const field =
  "mt-1 block h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-indigo-100";

// 功能介紹卡片
const FEATURES = [
  { icon: "✨", tint: "bg-violet-100", title: "一句話記帳", text: "打一句話，AI 自動拆出項目、金額、分類和日期。" },
  { icon: "👨‍👩‍👧", tint: "bg-orange-100", title: "全家一本帳", text: "大家共同記錄，每一筆都看得到是誰記的。" },
  { icon: "📊", tint: "bg-sky-100", title: "月、年統計", text: "各類別花了多少、哪個月花最多，一眼看清楚。" },
  { icon: "✏️", tint: "bg-emerald-100", title: "隨時修正", text: "AI 看錯也沒關係，自己記的帳可以編輯或刪除。" },
];

const STEPS = ["用驗證碼註冊帳號", "輸入「午餐 120、停車 60」", "AI 整理好，全家一起看"];

// 示意畫面裡的範例帳目
const SAMPLES = [
  { icon: "🍱", tint: "bg-orange-100", name: "午餐", who: "爸爸", amount: "-$120" },
  { icon: "🚗", tint: "bg-sky-100", name: "停車費", who: "媽媽", amount: "-$60" },
  { icon: "🛍️", tint: "bg-pink-100", name: "日用品", who: "小明", amount: "-$350" },
];

export default function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", code: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const register = mode === "register";

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
  }

  // 頁面上的按鈕：切換模式並捲到表單
  function goToForm(next: Mode) {
    switchMode(next);
    panel.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) return onSuccess();
      setError((await res.json()).error);
    } catch {
      setError("連線失敗，請稍後再試");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip bg-app">
      {/* 背景柔光 */}
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-indigo-300/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-32 top-40 size-96 rounded-full bg-fuchsia-300/30 blur-3xl" />

      {/* 頂部導覽 */}
      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <p className="flex items-center gap-2 font-bold">
          <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-hero text-lg">📒</span>
          Meng的AI家庭記帳本
        </p>
        <button type="button" onClick={() => goToForm("login")}
          className="min-h-10 rounded-full bg-card px-5 text-sm font-semibold text-brand shadow-card">
          登入
        </button>
      </header>

      <main className="relative mx-auto grid max-w-5xl gap-14 px-5 pb-16 pt-6 lg:grid-cols-[1fr_24rem] lg:items-start">
        {/* 左欄：介紹內容（手機版在表單上方） */}
        <div className="space-y-14">
          <section className="text-center lg:text-left">
            <p className="inline-block rounded-full bg-card px-4 py-1.5 text-xs font-semibold text-brand shadow-card">
              多人共享 · AI 自動分類
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              記帳，
              <br />
              <span className="bg-hero bg-clip-text text-transparent">說一句話就好</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-muted lg:mx-0">
              不用選分類、不用填表格。把花費打成一句話，AI 幫你整理，全家的帳記在同一本。
            </p>
            <div className="mt-7 flex justify-center gap-3 lg:justify-start">
              <button type="button" onClick={() => goToForm("register")}
                className="min-h-12 rounded-full bg-hero px-7 font-semibold text-white shadow-lg shadow-indigo-500/30">
                免費開始使用
              </button>
              <a href="#features" className="grid min-h-12 place-items-center rounded-full px-5 font-semibold text-muted">
                了解功能 ↓
              </a>
            </div>
          </section>

          {/* 產品畫面示意 */}
          <figure aria-label="畫面示意" className="mx-auto max-w-sm rounded-[2rem] bg-card p-4 shadow-2xl shadow-indigo-500/20 lg:mx-0">
            <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-hero px-4 py-2.5 text-sm text-white">
              午餐 120、停車費 60、日用品 350
            </p>
            <p className="my-3 text-xs text-muted">✨ AI 已整理成 3 筆</p>
            <ul className="space-y-2">
              {SAMPLES.map((s) => (
                <li key={s.name} className="flex items-center gap-3 rounded-2xl bg-app p-3">
                  <span aria-hidden className={`grid size-10 place-items-center rounded-xl text-xl ${s.tint}`}>{s.icon}</span>
                  <span className="flex-1 text-sm font-medium">
                    {s.name}
                    <span className="block text-xs font-normal text-muted">{s.who} 記</span>
                  </span>
                  <span className="font-semibold tabular-nums">{s.amount}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-3 text-center text-xs text-muted">畫面示意，非實際資料</figcaption>
          </figure>

          <section id="features" className="scroll-mt-6">
            <h2 className="text-center text-2xl font-bold lg:text-left">為家庭記帳而做</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-3xl bg-card p-5 shadow-card">
                  <span aria-hidden className={`grid size-12 place-items-center rounded-2xl text-2xl ${f.tint}`}>{f.icon}</span>
                  <h3 className="mt-3 font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted">{f.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-center text-2xl font-bold lg:text-left">三步驟開始</h2>
            <ol className="mt-6 space-y-3">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-card">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-hero font-bold text-white">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* 右欄：登入／註冊表單（電腦版固定在畫面上） */}
        <div ref={panel} className="rounded-[2rem] bg-card p-6 shadow-2xl shadow-indigo-500/15 lg:sticky lg:top-6">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-app p-1">
            {(["login", "register"] as const).map((key) => (
              <button key={key} type="button" aria-pressed={mode === key} onClick={() => switchMode(key)}
                className={`min-h-10 rounded-xl text-sm font-semibold ${mode === key ? "bg-card text-brand shadow-card" : "text-muted"}`}>
                {key === "login" ? "登入" : "註冊"}
              </button>
            ))}
          </div>
          <h2 className="mt-5 text-xl font-bold">{register ? "建立新帳號" : "歡迎回來"}</h2>
          <p className="text-sm text-muted">{register ? "需要驗證碼才能加入帳本" : "登入後繼續記帳"}</p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm font-medium">
            {register && (
              <label className="block">
                名稱
                <input required maxLength={30} autoComplete="name" value={form.name} className={field}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
            )}
            <label className="block">
              Email
              <input required type="email" autoComplete="email" value={form.email} className={field}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="block">
              密碼{register && "（至少 8 個字元）"}
              <input required type="password" minLength={register ? 8 : undefined} maxLength={128}
                autoComplete={register ? "new-password" : "current-password"} value={form.password} className={field}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            {register && (
              <label className="block">
                驗證碼
                <input required autoComplete="off" autoCapitalize="none" value={form.code} className={field}
                  onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
            )}
            {error && <p role="alert" className="text-red-600">⚠️ {error}</p>}
            <button type="submit" disabled={loading}
              className="w-full rounded-2xl bg-hero py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 disabled:opacity-50">
              {loading ? "處理中…" : register ? "註冊" : "登入"}
            </button>
          </form>
        </div>
      </main>

      <footer className="relative pb-8 text-center text-xs text-muted">Meng的AI家庭記帳本 · 全家一起記</footer>
    </div>
  );
}
