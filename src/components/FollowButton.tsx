"use client";

import { useState } from "react";

interface FollowButtonProps {
  userId: string;
  initialFollowing: boolean;
  isSelf: boolean;
}

export default function FollowButton({
  userId,
  initialFollowing,
  isSelf,
}: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  if (isSelf) return null;

  async function toggleFollow() {
    setLoading(true);
    try {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      setFollowing(data.following);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggleFollow}
      disabled={loading}
      className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 ${
        following
          ? "bg-sky/20 text-navy dark:text-gray-100 hover:bg-red-900/30 hover:text-red-400"
          : "btn-primary"
      }`}
    >
      {loading ? "..." : following ? "Ne plus suivre" : "Suivre"}
    </button>
  );
}
