"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import ThemeToggle from "@/components/ThemeToggle";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session) router.replace("/home");
  }, [session, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="max-w-lg w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-gold via-gold-dark to-navy flex items-center justify-center shadow-lg shadow-gold/30">
            <span className="text-4xl font-black text-white">E</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-navy dark:text-gray-100 tracking-tight">
            Emina
          </h1>
          <p className="text-lg text-navy/60 dark:text-gray-400 max-w-md mx-auto">
            Gérez votre collection d&apos;anime, suivez vos amis et partagez vos
            recommandations entre abonnés mutuels.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-md mx-auto">
          <Feature
            icon="📺"
            title="Suivi"
            desc="Ne perdez plus le fil de vos animés"
          />
          <Feature
            icon="💛"
            title="Recommandations"
            desc="Partagez avec vos amis mutuels"
          />
          <Feature
            icon="📊"
            title="Collection"
            desc="Organisez par catégories"
          />
        </div>

        <button
          onClick={() => signIn("google", { callbackUrl: "/home" })}
          className="mx-auto flex items-center gap-3 bg-white dark:bg-navy-light/40 px-8 py-4 rounded-2xl card-glow hover:shadow-lg transition-all text-navy dark:text-gray-100 font-semibold"
        >
          <GoogleIcon />
          Continuer avec Google
        </button>

        <p className="text-xs text-navy/40 dark:text-gray-500">
          Inspiré par{" "}
          <a
            href="https://www.myutaku.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-navy/60"
          >
            Myutaku
          </a>
          , avec une direction artistique unique.
        </p>
      </div>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="bg-white/60 dark:bg-navy/50 backdrop-blur rounded-2xl p-4 card-glow">
      <div className="text-2xl mb-2">{icon}</div>
      <h3 className="font-bold text-navy dark:text-gray-100 text-sm">{title}</h3>
      <p className="text-xs text-navy/50 dark:text-gray-400 mt-1">{desc}</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
