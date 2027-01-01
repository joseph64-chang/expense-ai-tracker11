"use client";
// 可左右滑動的日期列

import { useEffect, useRef } from "react";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

// selected：選取日期；marked：有記帳的日期
type Props = {
  selected: string; // YYYY-MM-DD
  today: string;
  marked: Set<string>;
  onSelect: (date: string) => void;
};

export default function DateStrip({ selected, today, marked, onSelect }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const [year, month] = selected.split("-").map(Number);
  // 當月天數（下個月的第 0 天就是本月最後一天）
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

  // 把選取的日期捲到中間
  useEffect(() => {
    const box = strip.current;
    const button = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !button) return;
    box.scrollTo({
      left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [selected]);

  return (
    <div ref={strip} className="relative flex snap-x gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
      {Array.from({ length: days }, (_, i) => {
        const date = `${selected.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
        const active = date === selected;
        return (
          <button
            key={date}
            type="button"
            aria-pressed={active}
            aria-label={`${date}${marked.has(date) ? "，有記帳" : ""}`}
            onClick={() => onSelect(date)}
            className={`flex w-12 shrink-0 snap-center flex-col items-center rounded-2xl py-2 transition-colors ${
              active ? "bg-hero text-white shadow-lg shadow-indigo-500/30" : "bg-card shadow-card"
            }`}
          >
            <span className="text-[11px] opacity-70">
              {date === today ? "今" : WEEKDAYS[new Date(date).getUTCDay()]}
            </span>
            <span className="text-lg font-semibold">{i + 1}</span>
            <span className={`size-1.5 rounded-full ${marked.has(date) ? (active ? "bg-white" : "bg-brand") : ""}`} />
          </button>
        );
      })}
    </div>
  );
}
