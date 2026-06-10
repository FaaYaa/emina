"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ListCategory =
  | "watching"
  | "completed"
  | "plan_to_watch"
  | "on_hold"
  | "dropped"
  | null;

const ListCategoryContext = createContext<{
  listCategory: ListCategory;
  setListCategory: (category: ListCategory) => void;
} | null>(null);

export function ListCategoryProvider({
  initialCategory,
  children,
}: {
  initialCategory: ListCategory;
  children: React.ReactNode;
}) {
  const [listCategory, setListCategory] = useState<ListCategory>(initialCategory);

  useEffect(() => {
    setListCategory(initialCategory);
  }, [initialCategory]);

  return (
    <ListCategoryContext.Provider value={{ listCategory, setListCategory }}>
      {children}
    </ListCategoryContext.Provider>
  );
}

export function useListCategoryOptional() {
  return useContext(ListCategoryContext);
}

export function useListCategory() {
  const context = useListCategoryOptional();
  if (!context) {
    throw new Error("useListCategory must be used within ListCategoryProvider");
  }
  return context;
}
