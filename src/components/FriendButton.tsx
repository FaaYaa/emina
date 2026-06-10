"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FriendStatus } from "@/lib/friend-types";

interface FriendButtonProps {
  userId: string;
  initialStatus: FriendStatus;
  requestId?: string | null;
  isSelf: boolean;
  onChanged?: () => void;
}

export default function FriendButton({
  userId,
  initialStatus,
  requestId: initialRequestId = null,
  isSelf,
  onChanged,
}: FriendButtonProps) {
  const router = useRouter();
  const [status, setStatus] = useState<FriendStatus>(initialStatus);
  const [requestId, setRequestId] = useState<string | null>(initialRequestId);
  const [loading, setLoading] = useState(false);

  if (isSelf) return null;

  async function sendRequest() {
    setLoading(true);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus(data.status);
      if (data.request?.id) setRequestId(data.request.id);
      router.refresh();
      onChanged?.();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function patchRequest(action: "accept" | "reject" | "cancel" | "remove") {
    setLoading(true);
    try {
      const res = await fetch("/api/friends", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          requestId: requestId ?? undefined,
          userId: action === "remove" ? userId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus(data.status);
      if (action !== "accept") setRequestId(null);
      router.refresh();
      onChanged?.();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  if (status === "friends") {
    return (
      <button
        type="button"
        onClick={() => {
          if (confirm("Retirer cet ami de votre liste ?")) patchRequest("remove");
        }}
        disabled={loading}
        className="px-5 py-2 rounded-xl text-sm font-semibold bg-sky/20 text-navy dark:text-gray-100 hover:bg-red-900/30 hover:text-red-400 transition-all disabled:opacity-50"
      >
        {loading ? "..." : "Amis ✓"}
      </button>
    );
  }

  if (status === "pending_sent") {
    return (
      <button
        type="button"
        onClick={() => patchRequest("cancel")}
        disabled={loading || !requestId}
        className="px-5 py-2 rounded-xl text-sm font-semibold bg-navy/10 dark:bg-white/10 text-navy/70 dark:text-gray-300 hover:bg-red-900/20 hover:text-red-400 transition-all disabled:opacity-50"
      >
        {loading ? "..." : "Demande envoyée"}
      </button>
    );
  }

  if (status === "pending_received") {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => patchRequest("accept")}
          disabled={loading || !requestId}
          className="btn-primary px-5 py-2 rounded-xl text-sm disabled:opacity-50"
        >
          {loading ? "..." : "Accepter"}
        </button>
        <button
          type="button"
          onClick={() => patchRequest("reject")}
          disabled={loading || !requestId}
          className="px-5 py-2 rounded-xl text-sm font-semibold bg-navy/10 dark:bg-white/10 text-navy/70 dark:text-gray-300 hover:bg-red-900/20 hover:text-red-400 transition-all disabled:opacity-50"
        >
          Refuser
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={sendRequest}
      disabled={loading}
      className="btn-primary px-5 py-2 rounded-xl text-sm disabled:opacity-50"
    >
      {loading ? "..." : "Ajouter en ami"}
    </button>
  );
}
