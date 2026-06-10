"use client";

import { useListCategoryOptional } from "@/components/ListCategoryProvider";

const LABELS: Record<string, string> = {
  watching: "En cours",
  completed: "Terminé",
  plan_to_watch: "À voir",
  on_hold: "En pause",
  dropped: "Abandonné",
};

const COLORS: Record<string, string> = {
  watching: "bg-sky/20 text-navy dark:text-gray-100",
  completed: "bg-gold/20 text-navy dark:text-gray-900",
  plan_to_watch: "bg-navy/10 dark:bg-white/10 text-navy dark:text-gray-200",
  on_hold: "bg-navy/10 dark:bg-white/10 text-navy dark:text-gray-200",
  dropped: "bg-navy/10 dark:bg-white/10 text-navy dark:text-gray-200",
};

export default function UserListStatusBadge() {
  const ctx = useListCategoryOptional();
  const category = ctx?.listCategory;

  if (!category || !LABELS[category]) return null;

  return (
    <span
      className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${COLORS[category]}`}
    >
      {LABELS[category]}
    </span>
  );
}
