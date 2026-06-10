"use client";

import { useState, useEffect, useRef } from "react";
import ProfileAvatar from "@/components/ProfileAvatar";
import { getDisplayName } from "@/lib/user";
import { useListCategoryOptional, type ListCategory } from "@/components/ListCategoryProvider";

interface MutualUser {
  id: string;
  name: string | null;
  username?: string | null;
  email: string | null;
  image: string | null;
}

interface AddToListDropdownProps {
  animeId: number;
  animeTitle: string;
  animeImage: string;
}

const SELF_CATEGORIES = [
  { value: "watching", label: "En cours" },
  { value: "completed", label: "Terminé" },
  { value: "plan_to_watch", label: "À voir" },
  { value: "on_hold", label: "En pause" },
  { value: "dropped", label: "Abandonné" },
];

const ALL_CATEGORIES = [
  ...SELF_CATEGORIES,
  { value: "recommendation", label: "Recommandation" },
];

export default function AddToListDropdown({
  animeId,
  animeTitle,
  animeImage,
}: AddToListDropdownProps) {
  const listCategoryCtx = useListCategoryOptional();
  const listCategory = listCategoryCtx?.listCategory ?? null;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"self" | "other">("self");
  const [category, setCategory] = useState("watching");
  const [mutualUsers, setMutualUsers] = useState<MutualUser[]>([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<
    (MutualUser & { isMutual: boolean })[]
  >([]);
  const [selectedUser, setSelectedUser] = useState<MutualUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listCategory) {
      setCategory(listCategory);
    }
  }, [listCategory]);

  useEffect(() => {
    if (open) {
      fetch("/api/mutual-followers")
        .then((r) => r.json())
        .then(setMutualUsers)
        .catch(() => setMutualUsers([]));
    }
  }, [open]);

  useEffect(() => {
    if (search.length < 1) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/users/search?q=${encodeURIComponent(search)}`)
        .then((r) => r.json())
        .then((users) => setSearchResults(users.filter((u: { isMutual: boolean }) => u.isMutual)))
        .catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleAdd() {
    setLoading(true);
    setMessage("");

    const effectiveCategory = mode === "other" ? "recommendation" : category;

    const body: Record<string, unknown> = {
      animeId,
      animeTitle,
      animeImage,
      category: effectiveCategory,
    };

    if (mode === "other" && selectedUser) {
      body.userId = selectedUser.id;
    }

    try {
      const res = await fetch("/api/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (mode === "self" && effectiveCategory !== "recommendation" && listCategoryCtx) {
        listCategoryCtx.setListCategory(effectiveCategory as ListCategory);
      }

      setMessage("Ajouté avec succès !");
      setTimeout(() => {
        setOpen(false);
        setMessage("");
      }, 1500);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  const displayUsers = search
    ? searchResults
    : mutualUsers;

  const currentLabel = listCategory
    ? ALL_CATEGORIES.find((cat) => cat.value === listCategory)?.label
    : null;

  function switchToSelf() {
    setMode("self");
    setSelectedUser(null);
    setCategory(listCategory ?? "watching");
  }

  function switchToOther() {
    setMode("other");
    setCategory("recommendation");
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
      >
        {currentLabel ? (
          <>
            <span className="w-2 h-2 rounded-full bg-navy/80" />
            {currentLabel}
          </>
        ) : (
          <>
            <span>+</span> Ajouter à ma liste
          </>
        )}
        <svg
          className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-navy-light/95 rounded-2xl card-glow p-4 z-50 space-y-4">
          <div className="flex gap-2">
            <button
              onClick={switchToSelf}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === "self"
                  ? "bg-navy text-white"
                  : "bg-sky/10 text-navy/70 dark:text-gray-300 hover:bg-sky/20 dark:hover:bg-sky/15"
              }`}
            >
              Ma liste
            </button>
            <button
              onClick={switchToOther}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === "other"
                  ? "bg-gold text-navy"
                  : "bg-sky/10 text-navy/70 dark:text-gray-300 hover:bg-sky/20 dark:hover:bg-sky/15"
              }`}
            >
              Recommander
            </button>
          </div>

          {mode === "other" && (
            <div className="space-y-2">
              <p className="text-xs text-navy/50 dark:text-gray-400">
                Uniquement vos amis
              </p>
              <input
                type="text"
                placeholder="Rechercher une personne..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50"
              />
              <div className="max-h-36 overflow-y-auto scrollbar-thin space-y-1">
                {displayUsers.length === 0 && (
                  <p className="text-xs text-navy/40 dark:text-gray-500 text-center py-2">
                    Aucun ami trouvé
                  </p>
                )}
                {displayUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                      selectedUser?.id === user.id
                        ? "bg-gold/20 ring-2 ring-gold"
                        : "hover:bg-sky/10 dark:hover:bg-white/5"
                    }`}
                  >
                    <ProfileAvatar
                      src={user.image}
                      name={getDisplayName(user)}
                      size={28}
                    />
                    <span className="font-medium text-navy dark:text-gray-100 truncate">
                      {getDisplayName(user)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "self" && (
            <div>
              <label className="text-xs font-medium text-navy/50 dark:text-gray-400 mb-1 block">
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-sky/30 dark:border-sky/20 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 bg-white dark:bg-navy/50 dark:text-gray-100"
              >
                {SELF_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={handleAdd}
            disabled={loading || (mode === "other" && !selectedUser)}
            className="w-full btn-secondary py-2.5 rounded-xl text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Ajout..." : mode === "other" ? "Recommander" : "Ajouter"}
          </button>

          {message && (
            <p className={`text-xs text-center ${message.includes("succès") ? "text-green-600" : "text-red-500"}`}>
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
