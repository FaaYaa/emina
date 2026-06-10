"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import ProfileAvatar from "@/components/ProfileAvatar";
import ThemeToggle from "@/components/ThemeToggle";

export default function Navbar() {
  const { data: session } = useSession();

  if (!session) return null;

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-navy/80 border-b border-sky/20 dark:border-sky/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/home" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center font-bold text-navy text-lg">
                E
              </div>
              <span className="text-xl font-bold text-navy dark:text-gray-100 hidden sm:block">
                Emina
              </span>
            </Link>
            <div className="flex gap-1">
              <NavLink href="/home">Accueil</NavLink>
              <NavLink href="/search">Recherche</NavLink>
              <NavLink href="/friends">Amis</NavLink>
              <NavLink href={`/profile/${session.user.id}`}>Ma liste</NavLink>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ProfileAvatar
              src={session.user.image}
              name={session.user.name}
              size={36}
              className="ring-2 ring-gold"
            />
            <span className="text-sm text-navy/70 dark:text-gray-300 hidden md:block">
              {session.user.name}
            </span>
            <button
              onClick={() => signOut()}
              className="text-sm text-navy/60 dark:text-gray-400 hover:text-navy dark:hover:text-gray-100 transition-colors"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-4 py-2 rounded-lg text-sm font-medium text-navy/70 dark:text-gray-300 hover:text-navy dark:hover:text-gray-100 hover:bg-sky/10 dark:hover:bg-white/10 transition-all"
    >
      {children}
    </Link>
  );
}
