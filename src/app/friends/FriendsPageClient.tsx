"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ProfileAvatar from "@/components/ProfileAvatar";
import FriendButton from "@/components/FriendButton";
import { getDisplayName } from "@/lib/user";
import type { FriendStatus } from "@/lib/friend-types";

interface UserResult {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
  friendStatus: FriendStatus;
  requestId: string | null;
}

interface RequestItem {
  id: string;
  user: {
    id: string;
    name: string | null;
    username: string | null;
    email: string | null;
    image: string | null;
  };
  createdAt: string;
}

interface FriendItem {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
}

export default function FriendsPageClient() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserResult[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<RequestItem[]>([]);
  const [outgoing, setOutgoing] = useState<RequestItem[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  async function loadFriendsData() {
    const [friendsRes, requestsRes] = await Promise.all([
      fetch("/api/friends"),
      fetch("/api/friends/requests"),
    ]);

    if (friendsRes.ok) {
      const data = await friendsRes.json();
      setFriends(data.friends);
    }

    if (requestsRes.ok) {
      const data = await requestsRes.json();
      setIncoming(data.incoming);
      setOutgoing(data.outgoing);
    }

    setLoadingData(false);
  }

  useEffect(() => {
    loadFriendsData();
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      setLoadingSearch(false);
      return;
    }

    const controller = new AbortController();
    setLoadingSearch(true);

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (!controller.signal.aborted) {
          setSearchResults(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSearch(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  async function refreshAll() {
    setLoadingData(true);
    await loadFriendsData();
    if (query.trim()) {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <section>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy dark:text-gray-100 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-9 bg-gold rounded-full" />
            Amis
          </h1>
          <p className="text-navy/50 dark:text-gray-400 ml-5">
            Ajoutez des amis pour partager vos recommandations d&apos;animés
          </p>
        </section>

        <section className="rounded-3xl bg-white/60 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20 p-6">
          <h2 className="font-bold text-navy dark:text-gray-100 mb-4">Rechercher un utilisateur</h2>
          <div className="relative mb-4">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Pseudo, nom ou e-mail..."
              className="w-full px-5 py-3 rounded-2xl border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gold/50"
            />
            {loadingSearch && (
              <div className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 border-2 border-sky/30 border-t-gold rounded-full animate-spin" />
            )}
          </div>

          {query.trim() && searchResults.length === 0 && !loadingSearch && (
            <p className="text-sm text-navy/40 dark:text-gray-500">Aucun utilisateur trouvé.</p>
          )}

          {searchResults.length > 0 && (
            <div className="space-y-3">
              {searchResults.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  onAction={refreshAll}
                  requestId={user.requestId}
                  friendStatus={user.friendStatus}
                />
              ))}
            </div>
          )}
        </section>

        {!loadingData && incoming.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-navy dark:text-gray-100 mb-4 flex items-center gap-2">
              <span className="w-1 h-6 bg-sky rounded-full" />
              Demandes reçues
              <span className="text-sm font-normal text-navy/40 dark:text-gray-500">
                ({incoming.length})
              </span>
            </h2>
            <div className="space-y-3">
              {incoming.map((request) => (
                <UserRow
                  key={request.id}
                  user={request.user}
                  onAction={refreshAll}
                  requestId={request.id}
                  friendStatus="pending_received"
                />
              ))}
            </div>
          </section>
        )}

        {!loadingData && outgoing.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-navy dark:text-gray-100 mb-4 flex items-center gap-2">
              <span className="w-1 h-6 bg-sky rounded-full" />
              Demandes envoyées
            </h2>
            <div className="space-y-3">
              {outgoing.map((request) => (
                <UserRow
                  key={request.id}
                  user={request.user}
                  onAction={refreshAll}
                  requestId={request.id}
                  friendStatus="pending_sent"
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xl font-bold text-navy dark:text-gray-100 mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gold rounded-full" />
            Mes amis
            {!loadingData && (
              <span className="text-sm font-normal text-navy/40 dark:text-gray-500">
                ({friends.length})
              </span>
            )}
          </h2>

          {loadingData ? (
            <p className="text-navy/40 dark:text-gray-500">Chargement...</p>
          ) : friends.length === 0 ? (
            <div className="text-center py-12 px-6 rounded-2xl bg-white/50 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20">
              <p className="text-3xl mb-3">👋</p>
              <p className="font-semibold text-navy dark:text-gray-100">Aucun ami pour le moment</p>
              <p className="text-sm text-navy/50 dark:text-gray-400 mt-1">
                Recherchez un utilisateur ci-dessus pour lui envoyer une demande d&apos;ami.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {friends.map((friend) => (
                <Link
                  key={friend.id}
                  href={`/profile/${friend.id}`}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-white/60 dark:bg-navy/50 card-glow border border-sky/10 dark:border-sky/20 hover:border-sky/30 transition-colors"
                >
                  <ProfileAvatar
                    src={friend.image}
                    name={getDisplayName(friend)}
                    size={48}
                    className="ring-2 ring-gold"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-navy dark:text-gray-100 truncate">
                      {getDisplayName(friend)}
                    </p>
                    <p className="text-xs text-navy/50 dark:text-gray-400">Voir le profil</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function UserRow({
  user,
  requestId,
  friendStatus,
  onAction,
}: {
  user: {
    id: string;
    name: string | null;
    username: string | null;
    email: string | null;
    image: string | null;
  };
  requestId: string | null;
  friendStatus: FriendStatus;
  onAction: () => Promise<void>;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl bg-white/80 dark:bg-navy/40 border border-sky/15 dark:border-sky/20">
      <Link href={`/profile/${user.id}`} className="flex items-center gap-3 min-w-0 flex-1">
        <ProfileAvatar src={user.image} name={getDisplayName(user)} size={44} />
        <div className="min-w-0">
          <p className="font-semibold text-navy dark:text-gray-100 truncate">
            {getDisplayName(user)}
          </p>
          {user.username && user.name && (
            <p className="text-xs text-navy/50 dark:text-gray-400 truncate">{user.name}</p>
          )}
        </div>
      </Link>
      <div className="shrink-0">
        <FriendButton
          userId={user.id}
          initialStatus={friendStatus}
          requestId={requestId}
          isSelf={false}
          onChanged={onAction}
        />
      </div>
    </div>
  );
}
