"use client";

import { Flame, Swords, User } from "lucide-react";
import { triggerHapticSelection } from "@/lib/telegram";
import type { TabId } from "@/lib/types";

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Flame }[] = [
  { id: "home", label: "Главная", icon: Flame },
  { id: "duels", label: "Дуэли", icon: Swords },
  { id: "profile", label: "Профиль", icon: User },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Нижняя навигация"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0e0e10]/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 px-3 py-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (activeTab !== id) {
                  triggerHapticSelection();
                  onChange(id);
                }
              }}
              className={`group flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-all active:scale-95 ${
                isActive
                  ? "bg-white/[0.06] text-orange-400"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-transform duration-200 ${
                  isActive ? "scale-110 stroke-[2.25]" : "stroke-[1.8]"
                }`}
              />
              <span className="text-[11px] font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
